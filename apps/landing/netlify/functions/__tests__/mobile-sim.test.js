'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { _test } = require('../mobile-sim.js');

const ev = (body) => ({ httpMethod: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '1.2.3.4' }, body: JSON.stringify(body) });
const answers = { uid: 'user_12345678', desiredState: 'calm', painPointIds: ['stress'], struggleFrequency: 'daily', timezone: 'Asia/Tokyo' };
const good = { category: 'calm', first_line: 'Take one slow breath.', delivery_window: 'evening', delivery_at_local: '20:30', nudges_per_day: 2, predicted_daily_response_probability: 0.31 };
const env = { OPENROUTER_API_KEY: 'sk-or-test', MARITIME_API_KEY: 'mk_testkey1234' };

function router(llm, maritime) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push(url);
    if (url.includes('openrouter')) return llm(init);
    return maritime(init);
  };
  return { fetchImpl, calls };
}

test('model decision is returned and Maritime is called as a side call with a hashed id', async () => {
  let sent;
  const { fetchImpl, calls } = router(
    () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(good) } }] }) }),
    (init) => { sent = JSON.parse(init.body); return { ok: true, json: async () => ({ response: 'hi' }) }; },
  );
  const r = await _test.run(ev(answers), { env, fetchImpl });
  const b = JSON.parse(r.body);
  assert.equal(b.ok, true);
  assert.equal(b.source, 'model');
  assert.deepEqual(b.decision, good);
  assert.equal(calls.length, 2);
  assert.match(sent.sim.person_id, /^ios_[0-9a-f]{32}$/);
  assert.ok(!JSON.stringify(sent).includes('user_12345678'));
});

test('fallback decision when the model fails, Maritime down too: still ok:true', async () => {
  const { fetchImpl } = router(() => ({ ok: false, status: 500 }), () => { throw new Error('down'); });
  const b = JSON.parse((await _test.run(ev({ ...answers, uid: 'user_fallback1' }), { env, fetchImpl })).body);
  assert.equal(b.ok, true);
  assert.equal(b.source, 'fallback');
  assert.equal(b.fallback_reason, 'llm_http_500');
  assert.deepEqual(_test.sanitizeDecision(b.decision), b.decision);
});

test('invalid model output (bad time) falls back', async () => {
  const bad = { ...good, delivery_at_local: '25:99' };
  const { fetchImpl } = router(() => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(bad) } }] }) }), () => ({ ok: true, json: async () => ({}) }));
  const b = JSON.parse((await _test.run(ev({ ...answers, uid: 'user_badtime01' }), { env, fetchImpl })).body);
  assert.equal(b.source, 'fallback');
});

test('sanitize clamps values', () => {
  const d = _test.sanitizeDecision({ ...good, nudges_per_day: 9, predicted_daily_response_probability: 7 });
  assert.equal(d.nudges_per_day, 3);
  assert.equal(d.predicted_daily_response_probability, 1);
});

test('approximates iOS-only values and reports it', async () => {
  const { fetchImpl } = router(() => ({ ok: false, status: 500 }), () => ({ ok: false, status: 500 }));
  const b = JSON.parse((await _test.run(ev({ ...answers, uid: 'user_abcdefgh', desiredState: 'self_love', painPointIds: ['procrastination'] }), { env, fetchImpl })).body);
  assert.equal(b.approximated.length, 2);
});

test('rejects bad method and bad uid', async () => {
  assert.equal((await _test.run({ httpMethod: 'GET', headers: {} })).statusCode, 405);
  assert.equal(JSON.parse((await _test.run(ev({ ...answers, uid: 'x' }))).body).error, 'uid_invalid');
});

test('maps iOS app values (self_loathing, several_times_week)', async () => {
  const { fetchImpl } = router(() => ({ ok: false, status: 500 }), () => ({ ok: false, status: 500 }));
  const b = JSON.parse((await _test.run(ev({ ...answers, uid: 'user_iosvals01', painPointIds: ['self_loathing'], struggleFrequency: 'several_times_week' }), { env, fetchImpl })).body);
  assert.equal(b.ok, true);
  assert.ok(b.approximated.some((a) => a.field === 'struggle_frequency'));
});
