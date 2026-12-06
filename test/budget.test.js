import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matches, countLines, evaluate, defaults} from '../src/budget.js';
import {check} from '../src/index.js';

test('globs match root and nested files', () => {
  assert.equal(matches('AGENTS.md', '**/AGENTS.md'), true);
  assert.equal(matches('x/AGENTS.md', '**/AGENTS.md'), true);
  assert.equal(matches('specs/x/y.md', 'specs/**/*.md'), true);
  assert.equal(matches('specs/x/a.txt', 'specs/**/*.md'), false);
});
test('defaults apply per file and permit missing files', () => {
  assert.deepEqual(evaluate(defaults, []).errors, []);
  const result = evaluate(defaults, [{path:'x/AGENTS.md', text:'x\n'.repeat(51)}, {path:'CLAUDE.md', text:'a\nb'}]);
  assert.equal(result.errors.length, 2);
});
test('separate Mermaid budgets count fences and reject unclosed blocks', () => {
  assert.deepEqual(countLines('hi\n> ```mermaid\n> a-->b\n> ```\n'), {total: 4, mermaid: 3});
  assert.throws(() => countLines('> ```mermaid\n> a\noutside\n'), /unclosed/);
  assert.deepEqual(countLines('````text\n```mermaid\n```\n````'), {total:4, mermaid:0});
  const config = {groups:[{name:'spec', paths:['specs/**/*.md'], lines:1, mermaid:2}]};
  assert.equal(evaluate(config, [{path:'specs/x.md', text:'hi\n```mermaid\na-->b\n```\n'}]).errors.length, 1);
});
test('group budgets aggregate and boundary passes', () => {
  const config = {groups:[{name:'spec', paths:['specs/**/*.md'], lines:3, mermaid:null}]};
  const files = [{path:'specs/a.md', text:'one\ntwo\n'}, {path:'specs/b.md', text:'three\n```mermaid\na\n```\n'}];
  assert.deepEqual(evaluate(config, files).errors, []);
  files[1].text += 'four\n';
  assert.equal(evaluate(config, files).errors.length, 1);
});
test('check reads files at the commit and rejects incomplete tree', async () => {
  const data = {'/repos/o/r/git/commits/abc':{tree:{sha:'tree'}}, '/repos/o/r/git/trees/tree?recursive=1':{tree:[{path:'AGENTS.md', type:'blob', mode:'100644', sha:'b', size:4}]}, '/repos/o/r/git/blobs/b':{content:btoa('one\n')}};
  const api = async (_, path) => { assert.ok(data[path], path); return data[path]; };
  assert.deepEqual((await check(api, 'o/r', 'abc')).errors, []);
  data['/repos/o/r/git/trees/tree?recursive=1'].truncated = true;
  await assert.rejects(check(api, 'o/r', 'abc'), /truncated/);
});

test('YAML config supports comments and separate Mermaid budgets; invalid YAML fails', async () => {
  let config = '# Shared spec budget\ngroups:\n  - name: Specs\n    paths: ["specs/**/*.md"]\n    lines: 1\n    mermaid: null\n';
  const api = async (_, path) => {
    if (path.endsWith('/git/commits/head')) return {tree: {sha: 'tree'}};
    if (path.endsWith('/git/trees/tree?recursive=1')) return {tree: [
      {path: '.github/linegate.yaml', type: 'blob', mode: '100644', sha: 'config'},
      {path: 'specs/a.md', type: 'blob', mode: '100644', sha: 'spec'}
    ]};
    if (path.endsWith('/git/blobs/config')) return {content: btoa(config)};
    if (path.endsWith('/git/blobs/spec')) return {content: btoa('hello\n```mermaid\na-->b\n```\n')};
    assert.fail(path);
  };
  assert.deepEqual((await check(api, 'o/r', 'head')).errors, []);
  config = 'groups: [broken';
  await assert.rejects(check(api, 'o/r', 'head'));
});
