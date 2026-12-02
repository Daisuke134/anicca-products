'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { _test } = require('../mobile-sim.js');

const ev = (body, extra = {}) => ({ httpMethod: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '1.2.3.4' }, body: JSON.stringify(body), ...extra });
const answers = { uid: 'user_12345678', desiredState: 'calm', painPointIds: ['stress'], struggleFrequency: 'daily', timezone: 'Asia/Tokyo' };
const decision = { category: 'calm', first_line: 'Take one slow breath.', delivery_window: 'evening', delivery_at_local: '20:30', nudges_per_day: 2, predicted_daily_response_probability: 0.31 };

test('maps answers, calls Maritime /chat with a hashed person id, returns the decision', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, init }; return { ok: true, json: async () => ({ simulation: { decision } }) }; };
  const r = await _test.run(ev(answers), { env: { MARITIME_API_KEY: 'mk_testkey1234' }, fetchImpl });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(JSON.parse(r.body).decision, decision);
  assert.match(seen.url, /api\.maritime\.sh\/api\/agents\/0ed049f0-.*\/chat$/);
  const sent = JSON.parse(seen.init.body);
  assert.match(sent.sim.person_id, /^ios_[0-9a-f]{32}$/);
  assert.ok(!seen.init.body.includes('user_12345678'));
  assert.equal(sent.sim.profile.pain_point, 'stress');
});

test('approximates iOS-only values and reports it', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ simulation: { decision } }) });
  const r = await _test.run(ev({ ...answers, uid: 'user_abcdefgh', desiredState: 'self_love', painPointIds: ['procrastination'] }), { env: { MARITIME_API_KEY: 'mk_testkey1234' }, fetchImpl });
  const b = JSON.parse(r.body);
  assert.equal(b.ok, true);
  assert.equal(b.approximated.length, 2);
});

test('rejects bad method, bad uid, missing key', async () => {
  assert.equal((await _test.run({ httpMethod: 'GET', headers: {} })).statusCode, 405);
  assert.equal(JSON.parse((await _test.run(ev({ ...answers, uid: 'x' }))).body).error, 'uid_invalid');
  const r = await _test.run(ev({ ...answers, uid: 'user_noKey123' }), { env: {} });
  assert.equal(JSON.parse(r.body).error, 'sim_unavailable');
});

test('Maritime reachable but no decision in response', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ response: 'hi' }) });
  const r = await _test.run(ev({ ...answers, uid: 'user_nodec1234' }), { env: { MARITIME_API_KEY: 'mk_testkey1234' }, fetchImpl });
  const b = JSON.parse(r.body);
  assert.equal(b.error, 'sim_no_decision');
  assert.equal(b.maritime_called, true);
});
