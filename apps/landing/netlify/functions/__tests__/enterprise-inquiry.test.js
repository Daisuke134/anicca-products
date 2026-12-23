const { test } = require('node:test');
const assert = require('node:assert/strict');
const { handle, normalize, messageText, OFFERS } = require('../enterprise-inquiry.js');

function memoryStore() {
  const data = new Map();
  return {
    async setJSON(key, value) {
      data.set(key, structuredClone(value));
    },
    async get(key, opts) {
      if (!data.has(key)) return null;
      const value = data.get(key);
      return opts && opts.type === 'json' ? structuredClone(value) : value;
    },
    entries() {
      return Array.from(data.entries());
    },
  };
}

function post(body) {
  return { httpMethod: 'POST', body: JSON.stringify(body) };
}

const GOOD = {
  offer: 'diagnostic',
  email: 'Buyer@Example.com',
  company: 'Example Inc / Growth',
  contact: 'Alex',
  channel: 'email onboarding',
  question: 'Which of two onboarding messages gets more replies?',
  locale: 'en',
};

function withEnv(overrides, fn) {
  const saved = {};
  for (const key of Object.keys(overrides)) {
    saved[key] = process.env[key];
    process.env[key] = overrides[key];
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const key of Object.keys(overrides)) {
        if (saved[key] === undefined) delete process.env[key];
        else process.env[key] = saved[key];
      }
    });
}

test('normalize accepts the four quote offers and makes one intervention id', () => {
  for (const offer of Object.keys(OFFERS)) {
    const result = normalize({ ...GOOD, offer });
    assert.equal(result.ok, true, offer);
    assert.equal(result.record.offer, offer);
    assert.equal(result.record.subject, OFFERS[offer].subject);
    assert.match(result.record.intervention_id, /^ent-[0-9a-f]{16}$/);
    assert.equal(result.record.email, 'buyer@example.com');
    assert.notEqual(result.record.intervention_id, normalize({ ...GOOD, offer }).record.intervention_id);
  }
});

test('normalize rejects a bad offer, email or short question', () => {
  assert.deepEqual(normalize({ ...GOOD, offer: 'free-money' }), { ok: false, error: 'invalid_offer' });
  assert.deepEqual(normalize({ ...GOOD, email: 'nope' }), { ok: false, error: 'invalid_email' });
  assert.deepEqual(normalize({ ...GOOD, question: ' x ' }), { ok: false, error: 'invalid_question' });
});

test('the message carries the intervention id, the subject and the buyer reply-to address', () => {
  const { record } = normalize(GOOD);
  const text = messageText(record);
  assert.ok(text.includes('Intervention ID: ' + record.intervention_id));
  assert.ok(text.includes('Subject: Paid Simulation Diagnostic'));
  assert.ok(text.includes('Reply-to: buyer@example.com'));
  assert.ok(text.includes('Which of two onboarding messages gets more replies?'));
});

test('POST stores the inquiry and sends the exact counter subject to the company inbox', async () => {
  const store = memoryStore();
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), headers: init.headers });
    return { ok: true, status: 200 };
  };
  await withEnv(
    { RESEND_API_KEY: 're_test', RESEND_FROM_EMAIL: 'Anicca <hello@example.test>', SLACK_BOT_TOKEN: 'xoxb-test' },
    async () => {
      const res = await handle(post({ ...GOOD, website: '' }), {
        getStore: () => store,
        connectLambda: () => {},
        fetch: fakeFetch,
      });
      assert.equal(res.statusCode, 200);
      const body = JSON.parse(res.body);
      assert.equal(body.ok, true);
      assert.match(body.intervention_id, /^ent-/);
      assert.equal(body.email, 'sent');
      assert.equal(body.slack, 'sent');

      const mail = calls.find((c) => c.url === 'https://api.resend.com/emails');
      assert.ok(mail);
      assert.deepEqual(mail.body.to, ['anicca-agent@inkboxmail.com']);
      assert.equal(mail.body.subject, 'Paid Simulation Diagnostic');
      assert.equal(mail.body.reply_to, 'buyer@example.com');
      assert.ok(mail.body.text.includes(body.intervention_id));

      const stored = store.entries().find(([key]) => key.startsWith('inquiries/'));
      assert.ok(stored);
      assert.equal(stored[1].intervention_id, body.intervention_id);
      assert.equal(stored[1].email, 'buyer@example.com');
    },
  );
});

test('each offer maps to the subject the company inquiry counter reads', () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(OFFERS).map(([k, v]) => [k, v.subject])),
    {
      diagnostic: 'Paid Simulation Diagnostic',
      intervention: 'Paid Intervention Inquiry',
      pilot: 'ManagerBench Enterprise Pilot',
      comparison: 'ManagerBench Paid Comparison',
    },
  );
});

test('honeypot answers 200 without storing or sending; GET count reports the stored count', async () => {
  const store = memoryStore();
  const fakeFetch = async () => {
    throw new Error('must not be called');
  };
  const first = await handle(post({ ...GOOD, website: 'http://spam.example' }), {
    getStore: () => store,
    connectLambda: () => {},
    fetch: fakeFetch,
  });
  assert.equal(first.statusCode, 200);
  assert.equal(store.entries().length, 0);

  await withEnv({ RESEND_API_KEY: '', RESEND_FROM_EMAIL: '', SLACK_BOT_TOKEN: '' }, async () => {
    const res = await handle(post(GOOD), { getStore: () => store, connectLambda: () => {}, fetch: fakeFetch });
    assert.equal(res.statusCode, 200);
    const count = await handle(
      { httpMethod: 'GET', queryStringParameters: { action: 'count' } },
      { getStore: () => store, connectLambda: () => {} },
    );
    assert.deepEqual(JSON.parse(count.body), { ok: true, count: 1 });
  });
});

test('an inquiry is refused when storage is unavailable and only POST/GET count are exposed', async () => {
  const broken = {
    getStore: () => {
      throw new Error('no store');
    },
    connectLambda: () => {},
  };
  const res = await handle(post(GOOD), broken);
  assert.equal(res.statusCode, 503);
  assert.equal((await handle({ httpMethod: 'DELETE' })).statusCode, 405);
  assert.equal((await handle({ httpMethod: 'GET', queryStringParameters: {} })).statusCode, 400);
});
