import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as jsxRuntime from 'react/jsx-runtime';
import { withIncomingCampaign, withLocaleCampaignQuery } from '../lib/affirmation-campaign.mjs';

// Source-contract checks for the homepage CTA. No browser, install, or App Store
// analytics claim is made here: the contract is the destination URL and the
// incoming ?ct= pass-through, not measured campaign performance.
const ROOT = new URL('../', import.meta.url);
const homeLinks = readFileSync(
  process.env.HOME_CAMPAIGN_LINKS_SOURCE ||
    new URL('components/site/HomeCampaignLinks.tsx', ROOT),
  'utf8',
);
const managerHome = readFileSync(
  process.env.MANAGER_HOME_SOURCE || new URL('components/site/ManagerHome.tsx', ROOT),
  'utf8',
);

function storeUrl(region) {
  const declaration = new RegExp(
    `const APP_STORE_URL_${region} =\\s*((["'])[^"']+\\2);`,
  ).exec(homeLinks);
  assert.ok(declaration, `${region} must have one literal App Store destination`);
  return new URL(runInNewContext(declaration[1]));
}

for (const { region, locale, ct } of [
  { region: 'EN', locale: 'en', ct: 'home_en' },
  { region: 'JA', locale: 'ja', ct: 'home_ja' },
]) {
  test(`${locale} homepage App Store URL keeps its provider token and own campaign`, () => {
    const url = storeUrl(region);
    assert.equal(url.origin, 'https://apps.apple.com');
    assert.equal(url.pathname, '/app/id6755129214');
    assert.equal(url.hash, '');
    assert.deepEqual([...url.searchParams.entries()].sort(), [
      ['ct', ct],
      ['mt', '8'],
      ['pt', '93486075'],
    ]);
  });
}

test('homepage locales use distinct campaign names within Apple\'s 30-character limit', () => {
  const campaigns = ['EN', 'JA'].map((region) => storeUrl(region).searchParams.get('ct'));
  assert.notEqual(campaigns[0], campaigns[1]);
  for (const campaign of campaigns) {
    assert.match(campaign, /^home_(en|ja)$/);
    assert.ok(campaign.length <= 30);
  }
});

test('homepage App Store link reads the incoming ct client-side', () => {
  // The deployed chunk must contain this exact query read and an App Store host;
  // team/scripts/ct_probe.py treats that pair as the client-side rewrite.
  assert.match(
    homeLinks,
    /new URLSearchParams\(window\.location\.search\)\.get\((?:"|')ct(?:"|')\)/,
  );
  assert.match(homeLinks, /apps\.apple\.com/);
  assert.match(
    homeLinks,
    /withIncomingCampaign\(\s*baseUrl\s*,\s*incomingCt\s*\)/,
    'the CTA must apply the incoming ct through withIncomingCampaign',
  );
  assert.match(homeLinks, /withLocaleCampaignQuery\(\s*to\s*,\s*incomingCt\s*\)/);
});

// Render the shared component for each locale. The old source regex expected
// separate literal EN and JA branches and missed locale={locale} / to={other}.
function campaignProps(locale) {
  const links = { HomeAppStoreCta() {}, HomeLocaleLink() {} };
  const { outputText } = ts.transpileModule(managerHome, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  const imports = new Map([
    ['react/jsx-runtime', jsxRuntime], ['./HomeCampaignLinks', links],
    ['./manager-home.css', {}], ['./OntologyLive', {default() {}}],
  ]);
  runInNewContext(outputText, { exports, require(name) {
    assert.ok(imports.has(name), 'unexpected ManagerHome import ' + name);
    return imports.get(name);
  } });
  const ctas = [], targets = [];
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node?.props) return;
    if (node.type === links.HomeAppStoreCta) ctas.push(node.props.locale);
    if (node.type === links.HomeLocaleLink) targets.push(node.props.to);
    if (node.type === 'a') {
      assert.doesNotMatch(node.props.href ?? '', /^https?:\/\/apps\.apple\.com|^\/(en|ja)(?:[?#/]|$)/,
        'no direct store or locale links may bypass the campaign component');
    }
    visit(node.props.children);
  }
  visit(exports.default({locale}));
  return {ctas, targets};
}

for (const locale of ['en', 'ja']) {
  test(locale + ' ManagerHome sends both store links and both language links through campaign components', () => {
    const {ctas, targets} = campaignProps(locale);
    const other = locale === 'en' ? '/ja' : '/en';
    assert.deepEqual(ctas, [locale, locale]);
    assert.deepEqual(targets, [other, other]);
  });
}

test('incoming ct overrides the homepage campaign while preserving pt and mt', () => {
  const EN = storeUrl('EN').href;
  const JA = storeUrl('JA').href;

  assert.equal(withIncomingCampaign(EN, null), EN);
  assert.equal(withIncomingCampaign(JA, ''), JA);
  assert.equal(withIncomingCampaign(JA, '   '), JA);

  for (const ct of [
    'probe-0745',
    'ig_en',
    'youtube_aniccaffirmations_bio',
    'a b',
    'stall-probe-20261114',
  ]) {
    for (const base of [EN, JA]) {
      const updated = new URL(withIncomingCampaign(base, ct));
      assert.equal(updated.searchParams.get('ct'), ct);
      assert.equal(updated.searchParams.get('pt'), '93486075');
      assert.equal(updated.searchParams.get('mt'), '8');
    }
  }
});

test('EN ↔ JA homepage switch preserves the incoming ct', () => {
  assert.equal(withLocaleCampaignQuery('/ja', null), '/ja');
  assert.equal(withLocaleCampaignQuery('/ja', 'ig_en'), '/ja?ct=ig_en');
  assert.equal(withLocaleCampaignQuery('/en', 'a b'), '/en?ct=a+b');
});
