import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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

test('shared links show a preview image that exists, and the footer links to the privacy policy', async () => {
  const html = await (await worker.fetch(new Request('https://linegate.example/'))).text();
  assert.match(html, /<meta property="og:title" content="Linegate[^"]+"/);
  assert.match(html, /<meta property="og:description" content="[^"]+"/);
  assert.match(html, /<meta property="og:url" content="https:\/\/linegate\.terastar\.net\/"/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
  assert.match(html, /<meta property="og:image" content="https:\/\/linegate\.terastar\.net\/social\.png"/);
  assert.match(html, /<footer>[\s\S]*href="https:\/\/terastar\.net\/linegate\/privacy"/);
  const image = readFileSync(new URL('../public/social.png', import.meta.url));
  assert.equal(image.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1200, 630]);
});
