import test from 'node:test';
import assert from 'node:assert/strict';
import { trackReceipt } from './receipt.ts';

test('one event per stored quote, even if notification failed, without arbitrary data', () => {
  const calls = [];
  const browser = { location: { hash: '#gh_main', search: '?email=private' }, gtag: (...a) => calls.push(a) };
  const saved = { ok: true, stored: true, email: 'error', intervention_id: 'private' };
  trackReceipt(browser, saved, 'diagnostic');
  assert.deepEqual(calls, [['event', 'inquiry_stored', {
    inquiry_origin: 'gh_main', inquiry_offer: 'diagnostic',
    page_location: 'https://aniccaai.com/inquiry', page_referrer: ''
  }]]);
  for (const hash of ['#gh_bench', '#arbitrary', '']) {
    browser.location.hash = hash;
    trackReceipt(browser, { ok: true, stored: true }, 'comparison');
  }
  assert.deepEqual(calls.slice(1).map(c => c[2].inquiry_origin), ['gh_bench', 'unknown', 'unknown']);
  for (const response of [{ ok: true, ignored: true }, { ok: false }, { ok: true, stored: 'true' }]) {
    trackReceipt(browser, response, 'diagnostic');
  }
  trackReceipt(browser, saved, 'private');
  assert.equal(calls.length, 4);
  for (const gtag of [undefined, () => { throw Error('blocked'); }]) {
    assert.doesNotThrow(() => trackReceipt({ ...browser, gtag }, saved, 'diagnostic'));
  }
});

test('the real handler counts a saved quote with failed email but no spam or failed storage', async (t) => {
  const { handle } = await import('../../netlify/functions/enterprise-inquiry.js');
  const previous = process.env;
  process.env = { RESEND_API_KEY: 'test', RESEND_FROM_EMAIL: 'test@example.org' };
  t.after(() => { process.env = previous; });
  let events = 0;
  const browser = { location: { hash: '' }, gtag: () => events++ };
  const offer = 'comparison';
  async function submit(website, store) {
    const body = JSON.stringify({ offer, email: 'test@example.org', question: 'Which option?', website });
    const res = await handle({ httpMethod: 'POST', body }, {
      connectLambda() {}, getStore: () => store, fetch: async () => ({ ok: false })
    });
    const data = JSON.parse(res.body);
    trackReceipt(browser, data, offer);
    return data;
  }
  assert.equal((await submit('bot', null)).ignored, true);
  assert.equal((await submit('', null)).error, 'store_unavailable');
  assert.equal(events, 0);
  const saved = await submit('', { async setJSON() {}, async get() { return null; } });
  assert.equal(saved.email, 'error');
  assert.equal(saved.stored, true);
  assert.equal(events, 1);
});

test('the form and analytics share a fixed origin without arbitrary fragment data', async () => {
  const { inquiryOrigin } = await import('./receipt.ts');
  assert.deepEqual(['#gh_main', '#gh_bench', '#gh_main?other', ''].map(inquiryOrigin),
    ['gh_main', 'gh_bench', 'unknown', 'unknown']);
});
