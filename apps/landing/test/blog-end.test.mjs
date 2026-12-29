import {test} from 'node:test';
import assert from 'node:assert/strict';
import counter from '../netlify/functions/_lib/site-hit-store.js';
import {watchArticleEnd} from '../lib/blog-end.ts';

const slug = 'ebook-en-2026-12-29-04';
const path = '/blog/' + slug;
const hit = {t:'event', event:'blog_end', path, type:'end'};

test('only named outcomes on the two reviewed paths without any attributes', () => {
  const state = counter.emptyState();
  for (const patch of [{path:'/blog/other'}, {type:'open'}, {path:path+'?preview'}, {ref:'x'}, {diagnostic:true}])
    assert.equal(counter.normalizeHit({...hit,...patch}), null);
  for (const type of ['end','exit','exit']) counter.applyHit(state, counter.normalizeHit({...hit,type}));
  const stats = counter.publicStats(state);
  const day = new Date().toISOString().slice(0,10);
  assert.deepEqual(stats.blog_end[day], {[slug+':end']:1, [slug+':exit']:2});
  assert.equal(stats.total_pageviews,0);
  assert.deepEqual(stats.events,{});
});

function setup(start, extra={}) {
  const w = new EventTarget();
  Object.assign(w,{top:w,location:{href:'https://aniccaai.com'+path},innerHeight:600,scrollY:0,
    requestAnimationFrame: fn => {w.ready=fn;return 1}, cancelAnimationFrame(){}, ...extra});
  globalThis.window=w;
  globalThis.document={visibilityState:'visible'};
  const sent=[];
  globalThis.fetch=async (url,opts)=>sent.push({url,...opts});
  const stop=watchArticleEnd({getBoundingClientRect:()=>({top:start-w.scrollY})},slug);
  w.ready?.();
  return {w,stop,sent};
}

test('one terminal count despite repeated scrolling, pagehide and unmount', () => {
  const {w,stop,sent}=setup(1000);
  w.scrollY=450;
  for (const ev of ['scroll','scroll','pagehide']) w.dispatchEvent(new Event(ev));
  stop();
  assert.equal(sent.length,1);
  assert.deepEqual(JSON.parse(sent[0].body),hit);
  assert.equal(sent[0].credentials,'omit');
  assert.equal(sent[0].referrerPolicy,'no-referrer');
});
test('leave before reaching end, first paint, diagnostics and short pages', () => {
  for (const [top,extra] of [[599,{}],[600,{}],[1000,{scrollY:120}],
      [1000,{location:{href:'https://aniccaai.com'+path+'?check'}}],
      [1000,{location:{href:'https://demo.netlify.app'+path}}]]) {
    const {w,stop,sent}=setup(top,extra);
    w.dispatchEvent(new Event('pagehide'));stop?.();
    assert.equal(sent.length,0);
  }
  const {stop,sent}=setup(1000);
  stop();stop();
  assert.equal(sent.length,1);
  assert.equal(JSON.parse(sent[0].body).type,'exit');
});
