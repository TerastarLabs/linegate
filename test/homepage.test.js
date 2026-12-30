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

test('the app navigation matches the Terastar Labs directory and marks Linegate as current', async () => {
  const response = await worker.fetch(new Request('https://linegate.example/'));
  const html = await response.text();
  const family = html.match(/<div class="family">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(family);
  assert.match(family, /Terastar Labs\s*<svg\b[^>]*aria-hidden="true"[^>]*>\s*<path\b/);
  assert.deepEqual([...family.matchAll(/href="([^"]+)"/g)].map(match => match[1]), [
    'https://terastar.net/',
    'https://focusvigil.com/',
    'https://labelgate.terastar.net/',
    'https://ownergate.terastar.net/',
    'https://linegate.terastar.net/',
  ]);
  assert.equal(family.match(/aria-current=/g)?.length, 1);
  assert.match(family, /aria-current="page">Linegate</);
  assert.match(html, /--linegate:#c8afff/);
  assert.match(html, /--accent:var\(--linegate\)/);
  assert.match(html, /fill%3D%22%23c8afff%22/);
});
