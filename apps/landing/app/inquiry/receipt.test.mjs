import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inquiryOrigin, trackReceipt } from './receipt.ts';

test('the public demo links to a diagnostic without transferring inputs', () => {
  const html = readFileSync(new URL('../../public/twin-enterprise.html', import.meta.url), 'utf8');
  const links = [...html.matchAll(/<a\s[^>]*href="([^"]+)"/g)];
  assert.deepEqual(links.map(match => match[1]), ['/inquiry?offer=diagnostic#twin_enterprise']);
});

test('the demo has its own fixed origin only after storage', () => {
  const calls = [];
  const browser = { gtag: (...args) => calls.push(args) };
  const origin = inquiryOrigin('#twin_enterprise');
  assert.equal(origin, 'twin_enterprise');
  assert.equal(inquiryOrigin('#twin_enterprise?extra'), 'unknown');
  trackReceipt(browser, { ok: true }, 'diagnostic', origin);
  trackReceipt(browser, { ok: true, stored: true }, 'diagnostic', origin);
  assert.deepEqual(calls.map(c => c[2].inquiry_origin), ['twin_enterprise']);
});

test('one event per stored quote, even if notification failed, without arbitrary data', () => {
  const calls = [];
  const browser = { location: { hash: '#gh_main', search: '?email=private' }, gtag: (...a) => calls.push(a) };
  const saved = { ok: true, stored: true, email: 'error', intervention_id: 'private' };
  const sentOrigin = inquiryOrigin(browser.location.hash);
  browser.location.hash = '#gh_bench'; // Navigation while the POST is pending.
  trackReceipt(browser, saved, 'diagnostic', sentOrigin);
  assert.deepEqual(calls, [['event', 'inquiry_stored', {
    inquiry_origin: 'gh_main', inquiry_offer: 'diagnostic',
    page_location: 'https://aniccaai.com/inquiry', page_referrer: ''
  }]]);
  for (const hash of ['#gh_bench', '#arbitrary', '']) {
    browser.location.hash = hash;
    trackReceipt(browser, { ok: true, stored: true }, 'comparison', inquiryOrigin(hash));
  }
  assert.deepEqual(calls.slice(1).map(c => c[2].inquiry_origin), ['gh_bench', 'unknown', 'unknown']);
  for (const response of [{ ok: true, ignored: true }, { ok: false }, { ok: true, stored: 'true' }]) {
    trackReceipt(browser, response, 'diagnostic', sentOrigin);
  }
  trackReceipt(browser, saved, 'private', sentOrigin);
  assert.equal(calls.length, 4);
  trackReceipt(browser, saved, 'diagnostic', 'arbitrary');
  assert.equal(calls[4][2].inquiry_origin, 'unknown');
  for (const gtag of [undefined, () => { throw Error('blocked'); }]) {
    assert.doesNotThrow(() => trackReceipt({ ...browser, gtag }, saved, 'diagnostic', sentOrigin));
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
    trackReceipt(browser, data, offer, 'unknown');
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

test('the form and analytics share a fixed origin without arbitrary fragment data', () => {
  assert.deepEqual(['#gh_main', '#gh_bench', '#gh_main?other', ''].map(inquiryOrigin),
    ['gh_main', 'gh_bench', 'unknown', 'unknown']);
});
