import { parse } from 'yaml';
import { homepage } from './homepage.js';
import { appJwt, client, verifySignature } from './github.js';
import { defaults, evaluate, validateConfig, matches, isSoftBudget } from './budget.js';

const context = 'Line budget';
const configPath = '.github/linegate.yaml';
const decode = b64 => new TextDecoder('utf-8', {fatal: true}).decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));

export async function check(api, repo, sha, baseSha) {
  const root = `/repos/${repo}`;
  const commit = await api('GET', `${root}/git/commits/${sha}`);
  const tree = await api('GET', `${root}/git/trees/${commit.tree.sha}?recursive=1`);
  if (tree.truncated) throw new Error('repository tree is truncated; cannot check all files');
  const entry = tree.tree.find(e => e.path === configPath);
  let config = defaults;
  if (entry) {
    if (entry.type !== 'blob' || entry.mode !== '100644' && entry.mode !== '100755') throw new Error('config must be a regular file');
    const blob = await api('GET', `${root}/git/blobs/${entry.sha}`);
    config = validateConfig(parse(decode(blob.content), { maxAliasCount: 0 }));
  }
  const readFiles = async (tree, groups) => {
    const files = [];
    const paths = tree.tree.filter(e => e.type !== 'tree' && groups.some(g => g.paths.some(p => matches(e.path, p))));
    for (const item of paths) {
      if (item.type !== 'blob' || !['100644', '100755'].includes(item.mode)) throw new Error(`${item.path}: expected a regular file`);
      if (item.size > 1000000) throw new Error(`${item.path}: file exceeds 1 MB`);
      const blob = await api('GET', `${root}/git/blobs/${item.sha}`);
      files.push({path: item.path, text: decode(blob.content)});
    }
    return files;
  };
  const softGroups = config.groups.filter(g => isSoftBudget(g.lines) || isSoftBudget(g.mermaid));
  let baseFiles;
  if (softGroups.length) {
    if (!baseSha) throw new Error('soft/hard budgets require a PR base SHA');
    const comparison = await api('GET', `${root}/compare/${baseSha}...${sha}?per_page=1`);
    const base = await api('GET', `${root}/git/commits/${comparison.merge_base_commit.sha}`);
    const baseTree = await api('GET', `${root}/git/trees/${base.tree.sha}?recursive=1`);
    if (baseTree.truncated) throw new Error('base repository tree is truncated; cannot compare all files');
    baseFiles = await readFiles(baseTree, softGroups);
  }
  return evaluate(config, await readFiles(tree, config.groups), baseFiles);
}

export function statusDescription(result) {
  if (!result.errors.length) return 'All line budgets passed';
  const prefix = result.errors.length > 1 ? `${result.errors.length} errors: ` : '';
  const description = prefix + result.errors[0];
  return description.length > 140 ? description.slice(0, 139) + '…' : description;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/' && ['GET', 'HEAD'].includes(req.method)) return new Response(req.method === 'HEAD' ? null : homepage, {headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      'x-content-type-options': 'nosniff'
    }});
    if (url.pathname !== '/webhook' || req.method !== 'POST') return new Response('Not found', {status: 404});
    const body = await req.text();
    if (!await verifySignature(env.WEBHOOK_SECRET, body, req.headers.get('x-hub-signature-256'))) return new Response('Bad signature', {status: 401});
    const event = req.headers.get('x-github-event');
    const payload = JSON.parse(body);
    if (event !== 'pull_request' || !['opened', 'reopened', 'synchronize', 'ready_for_review', 'edited'].includes(payload.action)) return new Response('Ignored', {status: 202});
    if (payload.action === 'edited' && !payload.changes?.base) return new Response('Ignored', {status: 202});
    const app = client(await appJwt(env.APP_ID, env.PRIVATE_KEY));
    const {token} = await app('POST', `/app/installations/${payload.installation.id}/access_tokens`);
    const api = client(token);
    const repo = payload.repository.full_name, sha = payload.pull_request.head.sha;
    let result;
    try { result = await check(api, repo, sha, payload.pull_request.base.sha); }
    catch (error) { result = {errors: [`Unable to check: ${error.message}`], report: []}; }
    const description = statusDescription(result);
    await api('POST', `/repos/${repo}/statuses/${sha}`, {state: result.errors.length ? 'failure' : 'success', context, description});
    return new Response([...result.report, ...result.errors].join('\n') || description);
  }
};
