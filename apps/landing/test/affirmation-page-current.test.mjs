import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const component = read('components/affirmation/AffirmationLanding.tsx');

test('the page describes the elder app, not the retired affirmation app', () => {
  for (const source of [component, read('app/affirmation-app/page.tsx'), read('app/affirmation-app/ja/page.tsx')]) {
    assert.doesNotMatch(source, /simulation|シミュレーション|Choose your topics|short card|Anicca Premium/i);
    assert.match(source, /AI elder|AIの長老/);
  }
});

test('visible questions and structured data say the same thing', () => {
  for (const path of ['app/affirmation-app/page.tsx', 'app/affirmation-app/ja/page.tsx']) {
    const pairs = [...read(path).matchAll(/name: (".*?"), acceptedAnswer: \{ '@type': 'Answer', text: (".*?") \} \}/g)];
    assert.equal(pairs.length, 8);
    for (const [, question, answer] of pairs) assert.ok(component.includes(`{ q: ${question}, a: ${answer} }`), question);
  }
});
