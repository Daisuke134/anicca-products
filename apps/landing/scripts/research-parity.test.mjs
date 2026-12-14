import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, unlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { verify, articles, dashboards } from './research-parity.mjs';

test('a green home page cannot hide lost article content, illustrations or dashboards', t => {
  const root = mkdtempSync(join(tmpdir(), 'article-export-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const put = (file, contents) => {
    mkdirSync(dirname(join(root,file)),{recursive:true});
    writeFileSync(join(root,file),contents);
  };
  put('index.html','Home');
  assert.throws(()=>verify(root));
  const image='/assets/research/sample.svg';
  const visible='<article><h2>Expected section</h2>'+ 'a'.repeat(1600) + '</article>';
  for (const slug of articles) {
    put('data/research/'+slug+'.json',JSON.stringify({slug,markdown:'## Expected section\n![a]('+image+')'}));
    put('out/blog/'+slug+'.html', visible);
  }
  for (const id of dashboards) put('out/open/'+id+'.json','{"available":true}');
  put('public'+image,'<svg/>');
  assert.throws(()=>verify(root));
  put('out'+image,'<svg/>');
  assert.deepEqual(verify(root), {articles:4,assets:1,dashboards:7});
  put('out'+image,'different');
  assert.throws(()=>verify(root));
  put('out'+image,'<svg/>');
  const post='out/blog/'+articles[0]+'.html';
  put(post,'<script>'+visible+'</script>');
  assert.throws(()=>verify(root));
  put(post,visible);
  const snapshot='out/open/'+dashboards[0]+'.json';
  put(snapshot,'{}');
  assert.throws(()=>verify(root));
  unlinkSync(join(root,snapshot));
  assert.throws(()=>verify(root));
});
