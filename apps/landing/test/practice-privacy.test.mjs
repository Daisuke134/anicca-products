import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const copy = {
  ja: {
    referral: 'アプリを知ったきっかけ',
    dates: ['指定日', '最新の記録日'],
    notifications: ['通知の受信', '開封', '識別子'],
    analytics: ['1.15.5', 'Mixpanel', 'ミリ秒', '未回答', '守れた数'],
    sync: ['1.15.31', 'ゲストID', '日誌', '記録時刻', '完了', '中断', '先押し', '未回答', '本人用', '実践の記録をサーバーに保存', 'モデルの学習にも使う', '初期設定でオフ', '削除'],
    research: 'モデル学習',
    conflict: 'どの戒が難しかったかは送信しません。',
  },
  en: {
    referral: 'how you heard about Anicca',
    dates: ['requested date', 'most recent record'],
    notifications: ['notification receipt', 'opens', 'identifiers'],
    analytics: ['1.15.5', 'Mixpanel', 'milliseconds', 'missed', 'how many'],
    sync: ['1.15.31', 'guest ID', 'journal', 'time of entry', 'completed', 'interrupted', 'early taps', 'missed', 'personal summary', 'Save practice records to server', 'Allow use for model training', 'off by default', 'delete'],
    research: 'model training',
    conflict: 'We do not send which precept you found hard.',
  },
};

for (const [lang, expected] of Object.entries(copy)) {
  test(lang + ' distinguishes product analytics, practice sync and earlier research', () => {
    const page = readFileSync(new URL('../app/privacy/' + lang + '/page.tsx', import.meta.url), 'utf8');
    const section = n => page.split('>' + n + '. ')[1].split('<h2')[0];
    const [sync, checkins, analytics] = section(3).split('<h3').reverse();
    assert.ok(checkins.includes('Mixpanel'));
    for (const term of expected.analytics) assert.ok(analytics.includes(term), term);
    for (const term of expected.sync) assert.ok(sync.includes(term), term);
    assert.ok(section(7).includes(expected.research));
    assert.ok(!page.includes(expected.conflict));
  });

  test(lang + ' scopes attribution, notification analytics and summary dates', () => {
    const page = readFileSync(new URL('../app/privacy/' + lang + '/page.tsx', import.meta.url), 'utf8');
    const collection = page.split('>3. ')[1].split('<h2')[0];
    const providers = page.split('>6. ')[1].split('<h2')[0];
    for (const term of [expected.referral, ...expected.dates]) assert.ok(collection.includes(term), term);
    for (const term of ['PostHog', ...expected.notifications, 'Singular', '1.12.9']) assert.ok(providers.includes(term), term);
    assert.ok(!providers.includes('Superwall'));
    if (lang === 'en') assert.equal(page.match(/dateModified: '([^']+)'/)[1], page.match(/dateTime="([^"]+)"/)[1]);
  });
}
