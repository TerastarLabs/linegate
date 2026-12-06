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

test('inclusive ranges enforce lower and upper bounds on combined files', () => {
  const config = {groups: [{name: 'docs', paths: ['*.md'], lines: {min: 2, max: 3}}]};
  for (const [count, failures] of [[0, 1], [1, 1], [2, 0], [3, 0], [4, 1]]) {
    const files = [{path: 'a.md', text: 'x\n'.repeat(count)}];
    assert.equal(evaluate(config, files).errors.length, failures, String(count));
  }
  assert.deepEqual(evaluate(config, [{path:'a.md', text:'a'}, {path:'b.md', text:'b'}]).errors, []);
  config.groups[0].perFile = true;
  assert.equal(evaluate(config, [{path:'a.md', text:'a'}, {path:'b.md', text:'b'}]).errors.length, 2);
});

test('open ranges, Mermaid ranges and invalid bounds', () => {
  const group = {name:'docs', paths:['*.md'], lines:{min:1}, mermaid:{min:3, max:3}};
  const files = [{path:'a.md', text:'hello\n```mermaid\na-->b\n```\n'}];
  assert.deepEqual(evaluate({groups:[group]}, files).errors, []);
  group.mermaid = {min:4};
  assert.match(evaluate({groups:[group]}, files).errors[0], /Mermaid budget below minimum/);
  group.mermaid = {max:2};
  assert.match(evaluate({groups:[group]}, files).errors[0], /Mermaid budget exceeded/);
  for (const lines of [{}, {min:3,max:2}, {min:-1}, {max:1.5}, {min:'1'}, {max:null}, {other:1}, []]) {
    assert.throws(() => evaluate({groups:[{...group, lines}]}, files));
  }
});

test('documented glob edges and literal unsupported syntax', () => {
  for (const [path, glob, expected] of [
    ['file.md', '**/**', true], ['a/b/file.md', '**/**', true],
    ['file.md', '**', true], ['a/b/file.md', '**', true],
    ['specs/file.md', 'specs/**', true], ['other/file.md', 'specs/**', false],
    ['a.md', '?.md', true], ['ab.md', '?.md', false],
    ['aXmd', '*.md', false], ['a.md', '*.md', true],
    ['a.md', '[ab].md', false], ['[ab].md', '[ab].md', true],
    ['a.md', '{a,b}.md', false], ['{a,b}.md', '{a,b}.md', true]
  ]) assert.equal(matches(path, glob), expected, `${path} / ${glob}`);
});
