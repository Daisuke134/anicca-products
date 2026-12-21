import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('Aside has one bilingual policy covering local answers and site analytics', () => {
  const page = read('../public/aside/privacy/index.html');
  assert.match(page, /rel="canonical" href="https:\/\/aniccaai\.com\/aside\/privacy\/"/);
  for (const text of ['lang="ja"', 'lang="en"', 'sidePanel', 'Uncheck', 'チェックを外す', 'Google Analytics', 'anicca-agent@inkboxmail.com']) {
    assert.ok(page.includes(text), text);
  }
});

for (const path of ['../netlify.toml', '../../../netlify.toml']) {
  test('Aside listing redirects to the policy in ' + path, () => {
    const entries = read(path).split(/^\[\[redirects\]\]/m).slice(1);
    const rule = entries.find(entry => /from = "\/anicca-aside\/privacy"/.test(entry));
    assert.ok(rule);
    assert.match(rule, /to = "\/aside\/privacy\/"/);
    assert.match(rule, /status = 301\b/);
  });
}
