// node --experimental-test-module-mocks --test tests-standalone/appleAuthLogging.check.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { format } from 'node:util';

test('Apple sign-in keeps database details out of production logs', async t => {
  process.env.NODE_ENV = 'production';
  process.env.PROXY_BASE_URL = 'https://example.invalid';
  process.env.PROXY_AUTH_JWT_SECRET = randomUUID();
  const verify = t.mock.fn(() => ({ userId: 'fixture-member' }));
  const persist = t.mock.fn();
  t.mock.module('../src/services/auth/appleService.js', {
    namedExports: { verifyIdentityToken: verify, warmAppleKeys: async () => {} },
  });
  t.mock.module('../src/services/auth/refreshStore.js', {
    namedExports: { upsertRefreshToken: persist },
  });
  const { default: router } = await import('../src/routes/auth/apple.js');
  const logs = t.mock.method(console, 'error', () => {});

  for (const [operation, code, category, error] of [
    [verify, '23505', 'unique_violation', 'internal_error'],
    [persist, '23502', 'not_null_violation', 'failed_to_issue_token'],
    [verify, 'fixture-member', 'other', 'internal_error'],
  ]) {
    await t.test(category, async () => {
      logs.mock.resetCalls();
      operation.mock.mockImplementationOnce(() => {
        throw Object.assign(new Error('fixture-member'), { code, detail: 'SELECT fixture_column' });
      });
      const req = { method: 'POST', url: '/', get: () => undefined,
        body: { identity_token: 'fixture', nonce: 'fixture', user_id: 'fixture-member' } };
      const result = await new Promise((resolve, reject) => {
        router.handle(req, {
          status(status) { return { json: body => resolve({ status, body }) }; },
        }, reject);
      });
      assert.deepEqual(result, { status: 500, body: { error } });
      assert.equal(logs.mock.callCount(), 1);
      const args = logs.mock.calls[0].arguments;
      assert.equal(args.length, 2);
      assert.match(args[0], operation === verify ? /Apple auth error$/ : /Failed to persist refresh token$/);
      assert.ok(!/fixture-member|SELECT fixture_column/.test(format(...args)));
      assert.ok(args[1] === category);
    });
  }
});
