import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../lib/site-hit.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const { trackEvent, isAppStoreLink, ctFromHref, storeAppId } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);

test('trackEvent forwards source, medium, and campaign from the page URL', async () => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const oldFetch = globalThis.fetch;
  let payload;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      location: {
        pathname: '/monk',
        search: '?utm_source=x&utm_medium=social&utm_campaign=ai_monk_launch&ct=test_codex_1027',
      },
    },
  });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  globalThis.fetch = async (_url, options) => {
    payload = JSON.parse(options.body);
    return { ok: true };
  };

  try {
    trackEvent('paywall_shown');
    await Promise.resolve();
    assert.equal(payload.utm_source, 'x');
    assert.equal(payload.utm_medium, 'social');
    assert.equal(payload.utm_campaign, 'ai_monk_launch');
    assert.equal(payload.ct, 'test_codex_1027');
  } finally {
    globalThis.fetch = oldFetch;
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else delete globalThis.window;
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator);
    else delete globalThis.navigator;
  }
});

test('checkout clicks keep page UTMs and use the edition checkout ct', async () => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const oldFetch = globalThis.fetch;
  let payload;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      location: {
        pathname: '/the-art-of-ai-monks',
        search: '?utm_source=instagram&utm_medium=social&utm_campaign=ai_monk_book',
      },
    },
  });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  globalThis.fetch = async (_url, options) => {
    payload = JSON.parse(options.body);
    return { ok: true };
  };

  try {
    trackEvent('checkout_click', { ct: 'ai_monk_book_en_checkout' });
    await Promise.resolve();
    assert.equal(payload.event, 'checkout_click');
    assert.equal(payload.ct, 'ai_monk_book_en_checkout');
    assert.equal(payload.utm_source, 'instagram');
    assert.equal(payload.utm_medium, 'social');
    assert.equal(payload.utm_campaign, 'ai_monk_book');
    assert.equal(payload.path, '/the-art-of-ai-monks');
  } finally {
    globalThis.fetch = oldFetch;
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else delete globalThis.window;
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator);
    else delete globalThis.navigator;
  }
});

test('the destination, not the campaign, identifies taps on the production site', t => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const location = {origin:'https://aniccaai.com', search:''};
  Object.defineProperty(globalThis, 'window', {configurable:true, value:{location}});
  t.after(() => old ? Object.defineProperty(globalThis,'window',old) : delete globalThis.window);
  assert.equal(storeAppId('/go/anicca/?ct=site_honne',true), '6755129214');
  assert.equal(storeAppId('https://apps.apple.com/jp/app/honne/id6759667221?ct=anicca',true),'6759667221');
  assert.equal(storeAppId('https://apps.apple.com/app/id6759514159/',true),'6759514159');
  for(const bad of ['https://example.org/go/anicca', '/go/anicca/fake', 'https://apps.apple.com/?id6759514159', 'https://apps.apple.com/app/id6759514159/ratings']) {
    assert.equal(storeAppId(bad,true),undefined);
  }
  assert.equal(storeAppId('/go/anicca',false),undefined);
  location.search='?diagnostic=1';
  assert.equal(storeAppId('/go/anicca',true),undefined);
  location.search='';
  location.origin='https://preview.example';
  assert.equal(storeAppId('https://apps.apple.com/app/id6759514159',true),undefined);
});

test('App Store taps include local Anicca redirects and reject links that just look similar', () => {
  for (const href of [
    'https://apps.apple.com/us/app/id6755129214?ct=fashion_elder_en',
    '/go/anicca?ct=uses_morning-anxiety',
    'https://aniccaai.com/go/anicca/?ct=alt_freedom',
  ]) assert.equal(isAppStoreLink(href), true, href);
  assert.equal(ctFromHref('/go/anicca?ct=alt_freedom'), 'alt_freedom');
  for (const href of [
    '/go/anicca-plus', '/go/anicca/more', '/go/other?ct=alt_freedom',
    'https://example.org/go/anicca?ct=alt_freedom',
    'https://example.org/?to=https://apps.apple.com/app/id6755129214',
    'https://apps.apple.com.example.org/', 'https://[', '',
  ]) assert.equal(isAppStoreLink(href), false, href);
});

test('only real support mail clicks are counted and support traffic omits attribution', async (t) => {
  const location = {pathname: '/support/en/', search: '?ct=private&utm_source=private&ref=private'};
  const requests = [];
  const old = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {configurable: true, value: {location}});
  t.after(() => old ? Object.defineProperty(globalThis, 'window', old) : delete globalThis.window);
  t.mock.method(globalThis, 'fetch', async (_, opts) => {
    assert.equal(opts.referrerPolicy, 'no-referrer');
    requests.push(JSON.parse(opts.body));
  });
  const {trackPageview, trackSupportEmail} = await import(
    'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
  );
  trackPageview();
  assert.deepEqual(requests, [{t: 'pageview', path: '/support/en'}]);
  trackSupportEmail('mailto:example@example.invalid?subject=private', true);
  trackSupportEmail('mailto:example@example.invalid', false);
  trackSupportEmail('https://example.invalid', true);
  location.pathname = '/other';
  trackSupportEmail('mailto:example@example.invalid', true);
  location.pathname = '/support/ja';
  location.search = '?diagnostic=1';
  trackPageview();
  trackSupportEmail('mailto:example@example.invalid', true);
  location.search = '';
  trackSupportEmail('mailto:example@example.invalid', true);
  assert.deepEqual(requests.slice(1), [
    {t: 'event', event: 'support_email_click', path: '/support/en'},
    {t: 'event', event: 'support_email_click', path: '/support/ja'},
  ]);
});
