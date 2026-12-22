import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const lang of ['en', 'ja']) {
  const page = name => readFileSync(new URL(`../app/${name}/${lang}/page.tsx`, import.meta.url), 'utf8');
  const privacy = page('privacy');
  const terms = page('terms');
  const ja = lang === 'ja';

  test(`${lang} privacy distinguishes call consent, research records and deletion`, () => {
    const copy = privacy.split('<main')[1].replace(/\s+/g, ' ');
    for (const phrase of ja
      ? ['直近の会話', 'OpenAI', 'マイク', '音声送信への同意を取り消す', '初期設定ではオフ', '返信しない', '気持ちの変化', '送信待ち', '削除を請求']
      : ['recent conversation', 'OpenAI', 'microphone', 'Withdraw live-audio consent', 'off by default', 'stay silent', 'how you felt', 'queues', 'request deletion']) {
      assert.ok(copy.includes(phrase), phrase);
    }
    assert.ok(ja ? /一部のバージョン.{0,80}目標.{0,60}ハッシュ/.test(copy)
      : /some versions.{0,100}goal.{0,60}hash/i.test(copy));
    assert.ok(ja ? copy.includes('自動的には削除されません') : copy.includes('does not automatically delete'));
    assert.doesNotMatch(copy, /選択肢だけ|完全に匿名|only choice IDs|fully anonymous/i);
  });

  test(`${lang} terms explain guest chat and call requirements and link to the matching policy`, () => {
    assert.ok(terms.includes(`href="/privacy/${lang}"`));
    for (const phrase of ja ? ['サインインなし', 'Apple', 'マイク', '研究', '緊急'] :
      ['without signing in', 'Apple', 'microphone', 'research', 'emergency']) assert.ok(terms.includes(phrase), phrase);
    for (const source of [privacy, terms]) {
      assert.ok(source.includes('export const metadata'));
      const date = source.match(/<time dateTime="([\d-]+)">/)?.[1];
      assert.ok(date);
      if (!ja) assert.ok(source.includes(`dateModified: '${date}'`));
    }
  });
}
