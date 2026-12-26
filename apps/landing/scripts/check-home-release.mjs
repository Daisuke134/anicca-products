// Regression from 2026-12-15. Both publishers serve the same site, even on article-only changes.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

// D09 applies to the home overlay only. The research pages cite real surveys.
function containsRetiredSurvey(page) {
  const html = page.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const tags = /<[a-z][\w:-]*(?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
  for (const [tag] of html.matchAll(tags)) {
    const attrs = /\s([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
    for (const [, key, quoted, single, plain] of tag.matchAll(attrs)) {
      const name = key.toLowerCase();
      const value = (quoted ?? single ?? plain).trim().toLowerCase();
      if (name === 'id' && value === 'survey') return true;
      if (name === 'class' && value.split(/\s+/).includes('question')) return true;
      if (name === 'href' && value.endsWith('#survey')) return true;
    }
  }
  const copy = html.replace(tags, ' ').replace(/&nbsp;|\s+/gi, ' ');
  return /利用者アンケートの設計|質問票の見本|利用\s*7\s*日後に聞く\s*3\s*問|Questionnaire preview only|Did it feel right for you\?|Preview the questionnaire|Three optional questions after seven days/i.test(copy);
}

const out=process.argv[2] || 'out';
// verify-live-home.sh verifies the live revision before checking a rollback target.
const rollback = process.argv[3] === '--prior-revision';
const current = ['buddhism', 'faq'];
const transitional = ['pathway', 'leaderboard', 'surfaces'];
let firstLegacy;
for (const file of ['index.html','en.html','ja.html','managerbench.html','managerbench/ja.html']) {
  const page=readFileSync(join(out,file),'utf8');
  const hasId = id => page.includes('id="'+id+'"');
  if (file.startsWith('managerbench')) {
    for (const id of ['matched-pilot','countries','compare']) assert.ok(hasId(id),file+' lacks #'+id);
    assert.equal(page.match(/data-combo="/g)?.length,3,file+' missing comparison');
    continue;
  }
  assert.ok(!containsRetiredSurvey(page),file+' contains a retired survey');
  // Both supported layouts now keep comparisons on ManagerBench. No older SHA is exempt.
  assert.doesNotMatch(page,/data-bench=|data-combo=|aria-controls="home-|id="matched-pilot"/,file+' still contains comparison details');
  const legacy = rollback && transitional.some(hasId);
  const required = legacy ? transitional : current;
  const excluded = legacy ? current : transitional;
  for (const id of ['app','reviews',...required]) assert.ok(hasId(id),file+' lacks #'+id);
  assert.ok(!excluded.some(hasId),file+' mixes home layouts');
  firstLegacy ??= legacy;
  assert.equal(firstLegacy,legacy,file+' differs from the other home pages');
  if (legacy) continue;
  assert.match(page,/<a\b[^>]*\sclass="store"[^>]*>/i,file+' lacks install CTA');
  assert.doesNotMatch(page,/Explore our work|Play Let Go|intervention dashboard|From chat to live comedy|data-hero-contract/,file+' still carries scattered home links');
}
console.log('Both home locales and both ManagerBench pages passed the publication check.');
