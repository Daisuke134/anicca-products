import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { GET } from './route.ts';

test('calculator gives one free score handoff before the explanation', async () => {
  const html = await GET().text();
  const links = [...html.matchAll(/href="(https:\/\/apps\.apple\.com[^"]+)"/g)];
  assert.deepEqual(links.map(link => link[1]), [
    'https://apps.apple.com/app/id6762143790?pt=93486075&ct=web_tool_sjl&mt=8',
  ]);
  const end = html.lastIndexOf('</fieldset>');
  assert.ok(end > 0 && end < links[0].index && links[0].index < html.indexOf('<h2>How it works'),
    'show the store link after both calculators and before How it works');
  const offer = html.slice(end, links[0].index);
  assert.match(offer, /free sleep reset score/i);
  assert.match(offer, /paid subscription/i);
});

for (const config of ['../../../netlify.toml', '../../../../../netlify.toml']) {
  test(config + ' serves the extensionless calculator as HTML', () => {
    const rules = readFileSync(new URL(config, import.meta.url), 'utf8').split('[[headers]]');
    const calculator = rules.filter(rule => rule.includes('for = "/tools/social-jet-lag-calculator"'));
    assert.equal(calculator.length, 1);
    assert.match(calculator[0], /\[headers\.values\]\s+Content-Type = "text\/html; charset=UTF-8"/);
  });
}
