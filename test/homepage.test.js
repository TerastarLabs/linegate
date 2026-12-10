import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

test('the worker serves the TSX homepage as HTML and handles HEAD', async () => {
  const response = await worker.fetch(new Request('https://linegate.example/'));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.match(response.headers.get('content-security-policy'), /default-src 'none'/);
  const html = await response.text();
  assert.match(html, /^<!doctype html>/);
  assert.match(html, /<h1>Keep agent docs on a budget\.<\/h1>/);
  assert.match(html, /<style>[^<]*:root/);
  assert.match(html, /href="https:\/\/github.com\/apps\/terastarlabs-linegate\/installations\/new"/);
  const head = await worker.fetch(new Request('https://linegate.example/', {method: 'HEAD'}));
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});
