// NETLIFY-FUNCTIONS-100 (2026-12-21): guards the 125,000/month Free function
// invocation allowance. anicca2 hit 126,170/125,000 on 2026-12-21 because the
// every-minute monk-factory-tick schedule, the */10 rapidapi-apple-rss-warm
// schedule, and the homepage's function-backed rewrites burned invocations.
import test from 'node:test';
import * as homepage from '../netlify/edge-functions/markdown-home.js';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const REPO = new URL('../../../', import.meta.url);
const LANDING = new URL('../', import.meta.url);
const configs = [
  ['repo root', readFileSync(new URL('netlify.toml', REPO), 'utf8')],
  ['landing deploy cwd', readFileSync(new URL('netlify.toml', LANDING), 'utf8')],
];

function sections(toml) {
  return toml.split(/\n(?=\[)/).map((body) => ({ header: body.split('\n', 1)[0].trim(), body }));
}

function redirectTarget(toml, route) {
  const from = new RegExp(`from = "${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`);
  const block = sections(toml).find((s) => s.header === '[[redirects]]' && from.test(s.body));
  return block && (/to = "([^"]+)"/.exec(block.body) || [])[1];
}

test('declare each homepage route only in TOML, with HTML passing through unchanged', async () => {
  assert.equal(homepage.config?.path, undefined);
  for (const path of ['/', '/en', '/ja']) {
    const url = 'https://aniccaai.com' + path;
    const html = new Response('static');
    assert.equal(await homepage.default(new Request(url), { next: () => html }), html);
    const res = await homepage.default(new Request(url, { headers: { Accept: 'text/markdown' } }));
    assert.match(res.headers.get('content-type'), /^text\/markdown/);
    assert.ok((await res.text()).length > 0);
  }
});

for (const [name, toml] of configs) {
  test(`${name}: no Netlify function schedule burns the allowance`, () => {
    for (const s of sections(toml)) {
      assert.doesNotMatch(s.body, /^\s*schedule\s*=/m, `${name}: ${s.header} is scheduled`);
    }
  });

  test(`${name}: homepage HTML routes do not invoke serverless functions`, () => {
    for (const route of ['/', '/en', '/ja']) {
      const target = redirectTarget(toml, route);
      if (target) assert.doesNotMatch(target, /\/\.netlify\/functions\//, `${name}: ${route} routes to ${target}`);
    }
    assert.equal(redirectTarget(toml, '/'), '/en.html');
  });

  test(`${name}: markdown negotiation stays on the Edge Function quota`, () => {
    const paths = sections(toml)
      .filter((s) => s.header === '[[edge_functions]]' && /function = "markdown-home"/.test(s.body))
      .map((s) => (/path = "([^"]+)"/.exec(s.body) || [])[1])
      .sort();
    assert.deepEqual(paths, ['/', '/en', '/ja']);
  });
}

test('rapidapi-apple-rss-warm is gone from the scheduled deploy', () => {
  assert.equal(existsSync(new URL('netlify/functions/rapidapi-apple-rss-warm.mjs', LANDING)), false);
});

test('dashboard polling is hidden-tab guarded and at least 60s', () => {
  for (const rel of ['app/dashboard/page.tsx', 'app/[id]/AgentClient.tsx']) {
    const src = readFileSync(new URL(rel, LANDING), 'utf8');
    assert.match(src, /visibilityState/, `${rel} polls while hidden`);
    const interval = /setInterval\(load, (\d+)\)/.exec(src);
    assert.ok(interval && Number(interval[1]) >= 60000, `${rel} polls dashboard-sync too often`);
  }
});
