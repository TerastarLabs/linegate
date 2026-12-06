import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../src/budget.js';
import {check} from '../src/index.js';

const group = {name:'Specs', paths:['specs/**/*.md'], lines:{soft:5, hard:10}};
const file = (lines, path='specs/a.md', prefix='x') => ({path, text:(prefix+'\n').repeat(lines)});

test('soft/hard policy: unchanged, cleanup, growth and inclusive boundaries', () => {
  for (const [before, after, changed, fail] of [
    [12,12,false,false], // Unrelated PR must pass even with a pre-existing hard overage.
    [7,7,true,false], [7,6,true,false], [7,5,true,false],
    [7,8,true,true], [4,5,true,false], [4,6,true,true],
    [10,10,true,false], [11,10,true,false], [12,11,true,true]
  ]) {
    const result=evaluate({groups:[group]},[file(after, undefined, changed?'y':'x')],[file(before)]);
    assert.equal(result.errors.length>0, fail, `${before} -> ${after}, changed=${changed}`);
  }
});

test('aggregate compares whole group, including additions, deletions and renames', () => {
  assert.deepEqual(evaluate({groups:[group]}, [file(4),file(2,'specs/b.md')], [file(8)]).errors, []);
  assert.equal(evaluate({groups:[group]}, [file(4),file(2,'specs/b.md')], [file(4)]).errors.length, 1);
  // A rename is a change; an unchanged hard overage must now fail.
  assert.equal(evaluate({groups:[group]}, [file(12,'specs/b.md')], [file(12)]).errors.length, 1);
  assert.equal(evaluate({groups:[group]}, [file(6)], []).errors.length, 1);
  assert.deepEqual(evaluate({groups:[group]}, [file(5)], []).errors, []);
});

test('per-file policies allow untouched overages while enforcing changed files', () => {
  const config={groups:[{...group,perFile:true}]};
  const base=[file(12), file(3,'specs/b.md')];
  assert.deepEqual(evaluate(config,[file(12),file(5,'specs/b.md')],base).errors, []);
  assert.equal(evaluate(config,[file(12),file(6,'specs/b.md')],base).errors.length, 1);
});

test('Mermaid has its own soft/hard comparison and prose excludes Mermaid', () => {
  const config={groups:[{...group,lines:1,mermaid:{soft:3,hard:5}}]};
  const md=n=>({path:'specs/a.md',text:'prose\n```mermaid\n'+'a\n'.repeat(n)+'```\n'});
  assert.deepEqual(evaluate(config,[md(2)],[md(3)]).errors, []);
  assert.match(evaluate(config,[md(3)],[md(2)]).errors[0], /Mermaid grew/);
  assert.match(evaluate(config,[md(4)],[md(3)]).errors[0], /hard limit/);
});

test('invalid and mixed limits fail; base comparison is mandatory', () => {
  for (const lines of [{soft:5}, {hard:10}, {soft:11,hard:10}, {soft:-1,hard:10}, {soft:5.5,hard:10}, {soft:5,hard:10,max:10}])
    assert.throws(()=>evaluate({groups:[{...group,lines}]},[],[]));
  assert.throws(()=>evaluate({groups:[group]},[file(1)]), /base comparison/);
});

test('check loads YAML policy and compares to merge base rather than latest target', async () => {
  const blobs={
    config:'groups:\n  - name: Specs\n    paths: ["specs/**/*.md"]\n    lines: {soft: 5, hard: 10}\n',
    head:file(7,undefined,'y').text, old:file(8).text
  };
  const tree=sha=>({tree:[{path:'.github/linegate.yaml',type:'blob',mode:'100644',sha:'config'}, {path:'specs/a.md',type:'blob',mode:'100644',sha}]});
  const data={
    '/git/commits/head':{tree:{sha:'head-tree'}}, '/git/trees/head-tree?recursive=1':tree('head'),
    '/compare/target...head?per_page=1':{merge_base_commit:{sha:'ancestor'}},
    '/git/commits/ancestor':{tree:{sha:'old-tree'}}, '/git/trees/old-tree?recursive=1':tree('old')
  };
  const api=async(_,path)=>{
    path=path.replace('/repos/o/r','');
    if(path.startsWith('/git/blobs/')) { const text=blobs[path.split('/').at(-1)]; assert.notEqual(text,undefined); return {content:btoa(text)}; }
    assert.ok(data[path],path); return data[path];
  };
  assert.deepEqual((await check(api,'o/r','head','target')).errors,[]);
  await assert.rejects(check(api,'o/r','head'), /base SHA/);
  data['/git/trees/old-tree?recursive=1'].truncated=true;
  await assert.rejects(check(api,'o/r','head','target'), /base repository tree is truncated/);
});
