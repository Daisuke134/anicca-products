import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compiled } from './helpers/render-module.mjs';

const guides = await import(compiled(new URL('../lib/ja-affirmation-problems.ts', import.meta.url)));
const page = readFileSync(new URL('../app/affirmation-app/ja/a/[slug]/page.tsx', import.meta.url), 'utf8');

test('Japanese guides describe the elder and retain free words and individual Apple links', () => {
  const campaigns = new Set();
  assert.ok(guides.getJaAffirmationProblem('affirmations-for-anxiety-relief'));
  for (const guide of guides.JA_AFFIRMATION_PROBLEMS) {
    const faq = guides.jaAffirmationFaq(guide);
    assert.ok(faq.some(({ a }) => /AI長老/.test(a) && /無料/.test(a) && /アプリ内購入/.test(a)), guide.slug);
    assert.doesNotMatch(JSON.stringify(guide), /一行を届け|一行が毎日届く|ストリークはありま|連続記録はなく|ストリークはなく/);
    assert.ok(guide.affirmations.length > 0);
    const url = new URL(guides.jaAffirmationAppStoreUrl(guide.slug));
    assert.equal(url.origin + url.pathname, 'https://apps.apple.com/jp/app/id6755129214');
    assert.equal(url.searchParams.get('utm_content'), guide.slug);
    assert.equal(url.searchParams.get('mt'), '8');
    assert.equal(url.searchParams.get('pt'), '93486075');
    const ct = url.searchParams.get('ct');
    assert.ok(ct && ct.length <= 30 && !campaigns.has(ct));
    campaigns.add(ct);
    if (guide.slug === 'affirmations-for-anxiety-relief') {
      assert.equal(ct, 'seo_ja_affirm-5eee0bacc3dba313');
      assert.equal(guide.affirmations.length, 10);
      assert.match(guide.directAnswer.join(''), /ひと呼吸/);
    }
  }
});

test('visible download and structured data use the same current iPhone app', () => {
  assert.ok(page.includes("name: 'アニッチャ 仏教のAI長老（Anicca）'"));
  assert.ok(page.includes("operatingSystem: 'iOS 16.6以降'"));
  assert.equal(page.match(/iOS 16\.6以降/g)?.length, 2);
  assert.ok(page.includes('録音') && page.includes('ダウンロードは無料'));
  assert.ok(page.includes('アプリなしでも無料') && page.includes('href={storeUrl}'));
  assert.ok(page.includes('mainEntity: faqItems.map') && page.includes('faqItems.map((item)'));
  assert.ok(!/iOS 15|Daily Affirmations - Anicca|一行が届く/.test(page));
});
