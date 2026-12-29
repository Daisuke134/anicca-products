import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflows = ['landing-pr-build', 'netlify-deploy'].map(name =>
  readFileSync(new URL('../../../.github/workflows/' + name + '.yml', import.meta.url), 'utf8'));
const raw = 'https://raw.githubusercontent.com/Daisuke134/life-manager/' + 'a'.repeat(40) + '/module.mjs';

test('the blog installer recovers a pinned 503 without replaying unrelated requests', async t => {
  const waits = [];
  t.mock.method(globalThis, 'setTimeout', (done, ms) => { waits.push(ms); done(); });
  let calls = 0;
  let status = 503;
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: ++calls === 2 ? 200 : status }));
  await import('./retry-raw.mjs');
  assert.equal((await fetch(raw)).status, 200);
  assert.deepEqual(waits, [15000]);
  waits.length = 0;
  assert.equal((await fetch(raw)).status, 503);
  assert.deepEqual(waits, [15000, 30000, 45000, 60000, 75000, 90000, 105000]);
  const before = calls;
  await fetch(raw, { method: 'POST' });
  await fetch(raw.replace('a'.repeat(40), 'main'));
  await fetch(raw.replace('life-manager', 'other'));
  status = 404;
  await fetch(raw);
  assert.equal(calls - before, 4);
});

test('only the four pinned asset steps opt in, with no outer retry loop', () => {
  for (const workflow of workflows) {
    const commands = [...workflow.matchAll(/node --import \.\/scripts\/retry-raw\.mjs (.+)/g)];
    assert.deepEqual(commands.map(m => m[1]), [
      '/tmp/manager-publish-overlay.mjs --stage', '/tmp/manager-blog-install.mjs',
      '/tmp/manager-publish-overlay.mjs', 'scripts/apply-products-overlay.mjs',
    ]);
    assert.ok(!workflow.includes('for attempt in 1 2 3 4 5 6 7 8'));
  }
});
