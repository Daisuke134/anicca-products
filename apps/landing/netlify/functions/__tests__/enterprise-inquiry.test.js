const { test } = require('node:test');
const assert = require('node:assert/strict');
const { handle, normalize, messageText, OFFERS } = require('../enterprise-inquiry.js');

function memoryStore() {
  const store = require('../_lib/__tests__/memory-store')();
  const data = new Map();
  return {
    ...store,
    async setJSON(key, value, opts) {
      const result = await store.setJSON(key, value, opts);
      if (result.modified) data.set(key, structuredClone(value));
      return result;
    },
    async list({ prefix }) {
      return { blobs: [...data.keys()].filter(key => key.startsWith(prefix)).map(key => ({ key })) };
    },
    entries() { return Array.from(data.entries()); },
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
      const res = await handle(post({ ...GOOD, website: '', inquiry_origin: 'gh_bench' }), {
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

      assert.doesNotMatch(JSON.stringify(calls.map(c => c.body)), /gh_bench|inquiry_origin/);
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
      trial: 'Four-Week Trial Request',
      contract_entry: 'Contract Work Request: Entry',
      contract_build: 'Contract Work Request: Build',
      contract_support: 'Contract Work Request: Monthly Support',
      contract_option: 'Contract Work Request: Option',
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

test('general contract-work offers are accepted, stored with their own subjects, and the count stays PII-free', async () => {
  const expected = {
    contract_entry: 'Contract Work Request: Entry',
    contract_build: 'Contract Work Request: Build',
    contract_support: 'Contract Work Request: Monthly Support',
    contract_option: 'Contract Work Request: Option',
  };
  const store = memoryStore();
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return { ok: true, status: 200 };
  };
  await withEnv({ RESEND_API_KEY: 're_test', RESEND_FROM_EMAIL: 'Anicca <hello@example.test>', SLACK_BOT_TOKEN: '' }, async () => {
    for (const [offer, subject] of Object.entries(expected)) {
      assert.equal(OFFERS[offer].subject, subject);
      const res = await handle(
        post({ ...GOOD, offer, question: 'INTERNAL UNIT TEST: automate invoice transcription', website: '' }),
        { getStore: () => store, connectLambda: () => {}, fetch: fakeFetch },
      );
      assert.equal(res.statusCode, 200, offer);
      const body = JSON.parse(res.body);
      assert.equal(body.subject, subject);
      assert.equal(body.stored, true);
    }
    const stored = store.entries().filter(([key]) => key.startsWith('inquiries/')).map(([, v]) => v);
    assert.equal(stored.length, 4);
    assert.ok(stored.every((r) => r.source === 'aniccaai.com/contract'));
    const mails = calls.filter((c) => c.url === 'https://api.resend.com/emails').map((c) => c.body.subject);
    assert.deepEqual(mails.sort(), Object.values(expected).sort());

    const count = await handle(
      { httpMethod: 'GET', queryStringParameters: { action: 'count' } },
      { getStore: () => store, connectLambda: () => {} },
    );
    assert.deepEqual(JSON.parse(count.body), { ok: true, count: 4 });
  });
});

test('existing diagnostic offers keep their source and subjects', () => {
  const { record } = normalize(GOOD);
  assert.equal(record.source, 'aniccaai.com/inquiry');
  assert.equal(record.subject, 'Paid Simulation Diagnostic');
});

function fixture(store) {
  const deps = { getStore: () => store, connectLambda() {}, fetch: async () => ({ ok: false }) };
  return {
    submit: origin => handle(post({ ...GOOD, inquiry_origin: origin }), deps),
    async count() {
      const result = await handle({ httpMethod: 'GET', queryStringParameters: { action: 'count', by: 'origin' } }, deps);
      return JSON.parse(result.body);
    },
  };
}

test('parallel saves retain all origins, past and untrusted input stay unknown', async () => {
  const store = memoryStore();
  await store.setJSON('inquiries/ent-0000000000000000.json', {});
  await store.setJSON('index/summary.json', { count: 99 });
  const { submit, count } = fixture(store);
  const saves = await Promise.all([submit('gh_main'), submit('gh_bench'), submit('twin_enterprise')]);
  assert.ok(saves.every(res => res.statusCode === 200));
  for (const value of ['https://invalid.test/private', ['gh_main'], 'unknown']) await submit(value);
  assert.deepEqual(await count(), { ok: true, count: 7, by_origin: { gh_main: 1, gh_bench: 1, twin_enterprise: 1, unknown: 4 } });
  for (const [key, row] of store.entries()) {
    if (key.startsWith('inquiries/')) assert.doesNotMatch(JSON.stringify(row), /gh_main|gh_bench|twin_enterprise|inquiry_origin|invalid.test/);
    else assert.doesNotMatch(JSON.stringify(row), /ent-|invalid.test|@|question/);
  }
});

test('a legacy index preserves prior totals and a corrupt demo count is unavailable', async () => {
  const store = memoryStore();
  const { count, submit } = fixture(store);
  await store.setJSON('inquiries/ent-0000000000000000.json', {});
  await store.setJSON('index/origins.json', { gh_main: 1, gh_bench: 0 });
  await submit('twin_enterprise');
  assert.deepEqual(await count(), { ok: true, count: 2, by_origin: { gh_main: 1, gh_bench: 0, twin_enterprise: 1, unknown: 0 } });
  await store.setJSON('index/origins.json', { gh_main: 1, gh_bench: 0, twin_enterprise: null });
  assert.deepEqual(await count(), { ok: true, count: 2, by_origin: null });
});

test('counter failure never rejects a saved inquiry and missing attribution stays unknown', async () => {
  const store = memoryStore();
  const write = store.setJSON;
  store.setJSON = (key, ...args) => {
    if (!key.startsWith('inquiries/')) throw Error('index down');
    return write(key, ...args);
  };
  const { submit, count } = fixture(store);
  const res = await submit('gh_main');
  assert.equal(JSON.parse(res.body).stored, true);
  assert.deepEqual(await count(), { ok: true, count: 1, by_origin: { gh_main: 0, gh_bench: 0, twin_enterprise: 0, unknown: 1 } });
});

test('unavailable or impossible attribution preserves total, list failure never reports zero', async () => {
  const store = memoryStore();
  const { submit, count } = fixture(store);
  await submit('gh_main');
  const read = store.get;
  store.get = async () => undefined;
  assert.deepEqual(await count(), { ok: true, count: 1, by_origin: null });
  store.get = read;
  store.list = async () => ({ blobs: [] });
  assert.deepEqual(await count(), { ok: true, count: 0, by_origin: null });
  store.get = async () => { throw Error('read failed'); };
  store.list = async () => ({ blobs: [{ key: 'inquiries/ent-0000000000000000.json' }] });
  assert.deepEqual(await count(), { ok: true, count: 1, by_origin: null });
  store.list = async () => { throw Error('list failed'); };
  assert.equal((await count()).ok, false);
});

const mailCount = async store => JSON.parse((await handle(
  { httpMethod: 'GET', queryStringParameters: { action: 'count', by: 'email' } },
  { getStore: () => store, connectLambda() {} },
)).body);

test('invalid reply addresses cannot reach storage or either notification', async () => {
  let calls = 0;
  const deps = { getStore() { calls++; throw Error(); }, connectLambda() {}, fetch() { calls++; } };
  for (const email of ['x,y@example.com', 'name..two@example.com', 'x@-one.test', 'x\n@example.com',
    'x@y.com\n', 'a\0b@example.com', 'X <a@b.test>', ['x@y.test'], { toString: 'not callable' }, 'a'.repeat(65) + '@example.com']) {
    const res = await handle(post({ ...GOOD, email }), deps);
    assert.equal(res.statusCode, 400);
    assert.equal(JSON.parse(res.body).error, 'invalid_email');
  }
  assert.equal(calls, 0);
  assert.equal(normalize({ ...GOOD, email: 'name+work@dept.example.org' }).ok, true);
});

test('saved requests remain successful on notification errors and only counts are public', async () => {
  const store = memoryStore();
  await store.setJSON('inquiries/ent-0000000000000000.json', {});
  const env = { RESEND_API_KEY: 'test', RESEND_FROM_EMAIL: 'from@example.org', SLACK_BOT_TOKEN: '' };
  let calls = 0;
  for (const [status, failed] of [['sent', false], ['error', true], ['unknown', null], ['not_configured', true]]) {
    const res = await withEnv({ ...env, RESEND_API_KEY: status === 'not_configured' ? '' : 'test' }, () =>
      handle(post(GOOD), { getStore: () => store, connectLambda() {}, async fetch() {
        calls++;
        if (status === 'unknown') throw Error('lost response');
        return { ok: status === 'sent' };
      } }));
    const data = JSON.parse(res.body);
    assert.equal(res.statusCode, 200);
    assert.equal(data.ok && data.stored, true);
    assert.equal(data.email, status);
    assert.equal(data.email_failed, failed);
    assert.equal(data.email_recorded, true);
  }
  assert.equal(calls, 3);
  store.get = store.getWithMetadata = () => assert.fail('must not read individual records');
  assert.deepEqual(await mailCount(store), { ok: true, count: 5,
    by_email: { sent: 1, error: 1, unknown: 1, not_configured: 1, unverified: 1, failed_24h: 2 } });
});

test('lost receipt write never rejects or replays a saved request', async () => {
  const store = memoryStore();
  const write = store.setJSON;
  store.setJSON = async (key, row) => {
    if (!key.startsWith('inquiries/')) throw Error('private message');
    return write(key, row);
  };
  const res = await withEnv({ RESEND_API_KEY: '', SLACK_BOT_TOKEN: '' }, () => fixture(store).submit());
  assert.equal(JSON.parse(res.body).stored, true);
  assert.equal(JSON.parse(res.body).email_recorded, false);
  assert.equal((await mailCount(store)).by_email.unverified, 1);
});

test('expired failures stay in totals, inconsistent or unavailable receipts are unmeasured', async () => {
  const store = memoryStore();
  const id = 'ent-0123456789abcdef.json';
  await store.setJSON('inquiries/' + id, {});
  await store.setJSON('mail/1700000000000/error/' + id, {});
  const data = (await mailCount(store)).by_email;
  assert.equal(data.error, 1);
  assert.equal(data.failed_24h, 0);
  await store.setJSON('mail/1700000000001/sent/' + id, {});
  assert.deepEqual(await mailCount(store), { ok: true, count: 1, by_email: null });
  const list = store.list;
  store.list = opts => opts.prefix === 'mail/' ? Promise.reject(Error('private')) : list(opts);
  assert.deepEqual(await mailCount(store), { ok: true, count: 1, by_email: null });
});

test('reply addresses accept a punycode top-level domain', () => {
  assert.equal(normalize({ ...GOOD, email: 'user@example.xn--q9jyb4c' }).ok, true);
});

for (const stalled of ['origin', 'mail', 'slack', 'receipt']) {
  test('a stalled ' + stalled + ' cannot hold a saved response past the shared deadline', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const store = memoryStore();
    const wait = new Promise(() => {});
    const write = store.setJSON;
    let receipts = 0;
    store.setJSON = async (key, ...args) => {
      if (key.startsWith('mail/')) {
        receipts++;
        if (stalled === 'receipt') return wait;
      }
      if (key.startsWith('index/') && stalled === 'origin') return wait;
      return write(key, ...args);
    };
    const sends = [];
    const env = { RESEND_API_KEY: 'fixture', RESEND_FROM_EMAIL: 'from@example.org', SLACK_BOT_TOKEN: 'fixture' };
    await withEnv(env, async () => {
      const result = handle(post({ ...GOOD, inquiry_origin: 'gh_main' }), {
        getStore: () => store, connectLambda() {},
        async fetch(url) {
          const channel = url.includes('resend.com') ? 'mail' : 'slack';
          sends.push(channel);
          return stalled === channel ? wait : { ok: true };
        },
      });
      await new Promise(resolve => setImmediate(resolve));
      t.mock.timers.tick(3000);
      const res = await Promise.race([result, new Promise(resolve => setImmediate(() => resolve({})))]);
      assert.equal(res.statusCode, 200);
      const data = JSON.parse(res.body);
      assert.equal(data.ok && data.stored, true);
      assert.equal(data.email, stalled === 'mail' ? 'unknown' : 'sent');
      assert.equal(data.email_recorded, !['mail', 'receipt'].includes(stalled));
      assert.equal(data.slack, stalled === 'slack' ? 'unknown' : 'sent');
      assert.deepEqual(sends.sort(), ['mail', 'slack']);
      assert.equal(receipts, stalled === 'mail' ? 0 : 1);
    });
  });
}
