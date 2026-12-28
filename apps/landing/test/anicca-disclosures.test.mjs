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
    for (const phrase of ja
      ? ['メッセージ、言語、直近の会話', 'プロフィールは別途同期', '同じ端末の別のアカウント', 'この端末での通話がすぐに止まります', 'アカウントへの反映には通信が必要']
      : ['message, language and recent conversation', 'profile syncs separately', 'other accounts on this device', 'stops the call on this device', 'connection to update your account']) {
      assert.ok(copy.includes(phrase), phrase);
    }
  });

  test(`${lang} check-ins distinguish local use, two sharing choices and deletion`, () => {
    const copy = privacy.split('<main')[1].replace(/\s+/g, ' ');
    for (const phrase of ja
      ? ['7日目と30日目', '通常版と一般のTestFlight', '表示記録も回答もMixpanelに送りません',
         '本人と検証環境を確認できた場合に限り', '確認できない場合は端末内だけ', '回答を見送っても', '利用者ID、利用セッション、アプリの版、言語、地域', '回答の共有は別に選べます。毎回オフ', '「重くなった」を選ぶと', 'Mixpanelに送った記録は削除されません']
      : ['day 7 and day 30', 'regular releases and general TestFlight builds', 'sends neither the view nor your answer to Mixpanel',
         'verify your signed-in account and the test environment', 'If verification fails, the check-in stays on your device', 'even if you skip', 'user ID, session, app version, language and region', 'Sharing your answer is a separate choice. The answer sharing switch is off by default', 'If you choose “More”', 'does not delete records already sent to Mixpanel']) {
      assert.ok(copy.includes(phrase), phrase);
    }
  });

  test(`${lang} terms explain guest chat and call requirements and link to the matching policy`, () => {
    assert.ok(terms.includes(`href="/privacy/${lang}"`));
    for (const phrase of ja ? ['サインインなし', 'Apple', 'マイク', '研究', '緊急'] :
      ['without signing in', 'Apple', 'microphone', 'research', 'emergency']) assert.ok(terms.includes(phrase), phrase);
    for (const source of [privacy, terms]) {
      assert.ok(source.includes(ja ? 'AIチャットへの同意に加え' : 'In addition to consent for AI chat'));
      assert.ok(source.includes(ja ? 'プロフィールを利用する機能では' : 'Features that use your profile'));
      assert.ok(source.includes('export const metadata'));
      const date = source.match(/<time dateTime="([\d-]+)">/)?.[1];
      assert.ok(date);
      if (!ja) assert.ok(source.includes(`dateModified: '${date}'`));
    }
  });
}
