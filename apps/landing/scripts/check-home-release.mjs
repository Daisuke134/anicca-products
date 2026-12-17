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
const previous = process.argv[3] === '--prior-revision' &&
  process.argv[4] === '0638a5c485ee1074d516d29231a71bade1c248d4';
for (const file of ['index.html','en.html','ja.html','managerbench.html','managerbench/ja.html']) {
  const page=readFileSync(join(out,file),'utf8');
  const home=!file.startsWith('managerbench');
  const required=home?['pathway','leaderboard','surfaces',previous ? 'matched-pilot' : 'model']:['matched-pilot','countries','compare'];
  for (const id of required) assert.ok(page.includes('id="'+id+'"'),file+' lacks #'+id);
  if (home) assert.ok(!containsRetiredSurvey(page),file+' contains a retired survey');
  if (!home || previous) {
    assert.equal(page.match(/data-combo="/g)?.length,3,file+' missing comparison');
    continue;
  }
  const route=file==='ja.html'?'/managerbench/ja':'/managerbench';
  const pathway=page.match(/<nav\b[^>]*\sid="pathway"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
  const cards=[...pathway.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
  assert.deepEqual(cards.map(c=>c[1].match(/\shref="([^"]+)"/)?.[1]),['#model',route,'#surfaces'],file+' wrong card links');
  assert.match(cards[1][1],/\sid="leaderboard"/,file+' missing comparison anchor');
  assert.ok(cards[1][2].includes('ManagerBench') && cards[1][2].includes(file==='ja.html'?'モデルを比較する':'Explore ManagerBench'), file+' missing comparison label');
  assert.doesNotMatch(page,/data-bench=|data-combo=|aria-controls="home-|id="matched-pilot"/,file+' still contains comparison details');
}
console.log('Both home locales and both ManagerBench pages passed the publication check.');
