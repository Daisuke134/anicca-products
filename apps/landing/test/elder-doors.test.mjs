import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the pages search engines already visit link to the elder stories', () => {
  assert.match(read('app/affirmation-app/page.tsx'), /href="\/affirmation-app\/elder\/"/);
  assert.match(read('app/affirmation-app/ja/page.tsx'), /href="\/ja\/affirmation-app\/elder\/"/);
  assert.match(read('app/blog/[slug]/page.tsx'), /"\/ja\/affirmation-app\/elder\/" : "\/affirmation-app\/elder\/"/);
});

test('the app pages do not send people to a marketplace', () => {
  for (const path of ['app/affirmation-app/page.tsx', 'app/affirmation-app/ja/page.tsx']) {
    assert.doesNotMatch(read(path), /from=elder/);
    assert.doesNotMatch(read(path), /capafy\.ai|whop\.com/);
  }
});
