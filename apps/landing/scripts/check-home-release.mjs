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
const previous = process.argv[3] === '--prior-revision';
for (const file of ['index.html','en.html','ja.html','managerbench.html','managerbench/ja.html']) {
  const page=readFileSync(join(out,file),'utf8');
  const home=!file.startsWith('managerbench');
  // The rollback target is the release that is live right now. Since the
  // 2026-12-26 app-first home it is either that layout (app/buddhism/reviews/faq)
  // or the transitional layout served by the previous marketing pin
  // (app/reviews/pathway/leaderboard/surfaces). Both are accepted only for the
  // rollback check; the build being published must match the current layout.
  const currentHome=['app','buddhism','reviews','faq'];
  const transitionalHome=['app','reviews','pathway','leaderboard','surfaces'];
  if (home && previous) {
    // The rollback target is whatever is live right now: the current home or
    // the transitional one the previous marketing pin served.
    const shape=[currentHome,transitionalHome].find(ids=>ids.every(id=>page.includes('id="'+id+'"')));
    assert.ok(shape,file+' is neither the current nor the transitional home');
  } else {
    const required=home?currentHome:['matched-pilot','countries','compare'];
    for (const id of required) assert.ok(page.includes('id="'+id+'"'),file+' lacks #'+id);
  }
  if (home) assert.ok(!containsRetiredSurvey(page),file+' contains a retired survey');
  if (!home) {
    assert.equal(page.match(/data-combo="/g)?.length,3,file+' missing comparison');
    continue;
  }
  if (previous) continue;
  assert.doesNotMatch(page, /\bid\s*=\s*["']version-note["']/i, file+' still has the prerelease version-note');
  // App-first home (2026-12-26 founder directive): one install CTA, real
  // screens first, no dashboard/contract/comedy/game links in the main flow.
  assert.doesNotMatch(page,/data-bench=|data-combo=|aria-controls="home-|id="matched-pilot"/,file+' still contains comparison details');
  assert.ok(page.includes('class="store"'),file+' lacks install CTA');
  assert.doesNotMatch(page,/Explore our work|Play Let Go|intervention dashboard|From chat to live comedy|data-hero-contract/,file+' still carries scattered home links');
}
console.log('Both home locales and both ManagerBench pages passed the publication check.');
