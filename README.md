# Linegate

Linegate is a GitHub App running on Cloudflare Workers. It checks configured line budgets on pull request commits and publishes a `Line budget` commit status. It reads repository files through GitHub's API; it never executes pull request code.

## Configuration

Without `.github/linegate.yaml`, each `CLAUDE.md` has a one-line limit and each `AGENTS.md` has a 50-line limit, at any depth. Missing files are allowed. A config replaces these defaults entirely:

```yaml
groups:
  - name: instructions
    paths: ["**/AGENTS.md"]
    lines: 50
    perFile: true
    optional: true
  - name: specs
    paths: ["specs/**/*.md"]
    lines: {min: 500, max: 2500}
    mermaid: {min: 0, max: 500}
```

Each group's paths are repository-relative, case-sensitive globs: `*` matches within one path component, `**` matches across components, and `?` matches one character. Other glob syntax, including character classes, brace expansion, and backslash escapes, is not supported; those characters match literally. Matching files are counted together unless `perFile` is true. Groups may overlap and are evaluated independently. By default an empty group fails; set `optional` to true to allow it.

Budgets accept a number (a maximum) or an inclusive range such as `lines: {min: 500, max: 1000}`. Either bound can be omitted: `{min: 500}` has no maximum, and `{max: 1000}` has a minimum of zero. Bounds must be nonnegative integers, with `min <= max`. Ranges apply to the group's combined count, or to each matched file when `perFile` is true. Optional groups with no matching files are skipped even when a minimum is configured.

### Soft and hard limits

Use a soft/hard policy to allow existing overages without allowing them to grow:

```yaml
groups:
  - name: Specifications
    paths: ["specs/**/*.md"]
    lines: {soft: 2500, hard: 2550}
    mermaid: null
```

For that budget:

- Files in the group are unchanged: pass, even if already above the hard limit.
- Changed files total at most 2,500 lines: pass.
- Changed files total 2,501–2,550 lines: pass only if the group's count has not grown.
- Changed files total more than 2,550 lines: fail, even if the PR shrinks the group.

The baseline is the merge base of the PR head and target branch, so unrelated changes to the target branch do not count as PR edits. Additions, deletions, and renames within a group count as edits. For `perFile` groups, compare each matched file separately; a new or renamed file has a baseline of zero. As with other budgets, nonoptional groups with no files fail, and optional empty groups are skipped.

Both `soft` and `hard` are required nonnegative integers, with `soft <= hard`. The same syntax works for `mermaid`. Each soft/hard budget is independent of any absolute budget in that group; ordinary numeric and min/max budgets still apply even to untouched files. This policy stores no history: a previous PR revision exceeding the hard limit creates no lasting cleanup obligation.

`lines` counts all lines unless `mermaid` is present. With `mermaid`, fenced Mermaid blocks, including their fences, are counted separately against that limit. Set `mermaid` to `null` for an unlimited Mermaid budget. Blank lines count, and a final newline does not add a line. When Mermaid is counted separately, unclosed fenced blocks fail the check. Files must be UTF-8 regular files and at most 1 MB each. The check fails if GitHub returns an incomplete repository tree.

Config and files are read from the PR head commit. Consequently, a PR can propose a budget change alongside its content; review config changes accordingly. The status is associated with the commit, and multiple PRs sharing that commit also share its status. Soft/hard results depend on the PR merge base; if such PRs target different baselines, the latest delivery determines their shared status.

## Deploy and install

The TerastarLabs Worker is deployed at **https://linegate.terastar.net/**, with webhook **https://linegate.terastar.net/webhook**. Install [TerastarLabs Linegate](https://github.com/apps/terastarlabs-linegate/installations/new) on the repositories you want to check, then require **Line budget** from that app in your ruleset. Open or update a PR to trigger its first status.

1. Register a GitHub App with **Contents: read**, **Commit statuses: read and write**, and the **Pull request** event. Set its webhook to `https://YOUR-WORKER/webhook` and create a random webhook secret. Install it on the repositories to check.
2. Convert the app's private key to PKCS#8 (`openssl pkcs8 -topk8 -nocrypt -in downloaded.pem -out app.pkcs8.pem`). Keep the key and secret outside the repository.
3. The checked-in `wrangler.jsonc` targets the TerastarLabs account and `linegate.terastar.net`. For a separate instance, replace the account ID and route before deploying. Deploy with `npm run deploy`, then set `APP_ID`, `PRIVATE_KEY` and `WEBHOOK_SECRET` with `npx wrangler secret put`.
4. Open or update a pull request and verify the **Line budget** status. Require that status from the Linegate app in a ruleset if it should block merges.

A failing commit status shows the number of errors and the first error, limited to 140 characters. The complete per-group report is available in the webhook delivery response in the app’s Advanced settings. Redelivering an event re-evaluates the same commit and posts another status.

A failed webhook delivery is visible in the app's Advanced settings and can be redelivered. The Worker checks synchronously; large repositories may exceed Cloudflare's request limits because it fetches each matched file separately. Keep an existing check in place until Linegate is deployed, installed, and verified on the target repository.

## Development

Requires Node.js 24 or later. Run `npm ci`, then `npm test`. Tests use fake GitHub responses and do not replace an end-to-end check with an installed app.
