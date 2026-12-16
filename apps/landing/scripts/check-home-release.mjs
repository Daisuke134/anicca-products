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
for (const file of ['index.html','en.html','ja.html','managerbench.html','managerbench/ja.html']) {
  const page=readFileSync(join(out,file),'utf8');
  const home=!file.startsWith('managerbench');
  const required=home?['pathway','leaderboard','surfaces','matched-pilot']:['matched-pilot','countries','compare'];
  for (const id of required) assert.ok(page.includes('id="'+id+'"'),file+' lacks #'+id);
  assert.equal(page.match(/data-combo="/g)?.length,3,file+' missing comparison');
  if (home) assert.ok(!containsRetiredSurvey(page),file+' contains a retired survey');
}
console.log('Both home locales and both ManagerBench pages passed the publication check.');
