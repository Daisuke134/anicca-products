import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

for (const route of ['', 'apps/', 'capafy/', 'payments/', 'platforms/', 'rankings/', 'social/']) {
  test(`/open/${route} shows social totals and account coverage without individual rows`, () => {
    const html = readFileSync(new URL(`../../public/open/${route}index.html`, import.meta.url), 'utf8');
    assert.ok(!/social_accounts|chart-soc-fol|Followers by account|latest_post|per-account detail/.test(html));
    assert.ok(html.includes('renderSocialSummary(d.social_summary)'));
    const nodes = { soc: {}, 'idx-stat-social': {} };
    const source = html.match(/const renderSocialSummary=.*?\n};/s)[0];
    const render = vm.runInNewContext(`${html.match(/const NN=.*?;/)[0]}\n${source}\nrenderSocialSummary`, {
      $: id => nodes[id],
    });
    render({
      accounts: 68, followers: { total: 1234, measured: 18 }, likes: { total: 0, measured: 3 },
      comments: { total: null, measured: 0 }, posts: { total: 95, measured: 68 },
      impressions_7d: { total: 7, measured: 1 }, private: 'DO_NOT_DISPLAY',
    });
    const rows = nodes.soc.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(rows, /Followers 1,234 18\/68/);
    assert.match(rows, /Likes 0 3\/68/);
    assert.match(rows, /Comments — 0\/68/);
    assert.match(rows, /Posts 95 68\/68/);
    assert.match(rows, /Impressions .*7 days.* 7 1\/68/);
    assert.doesNotMatch(rows, /DO_NOT_DISPLAY/);
    assert.match(nodes['idx-stat-social'].textContent, /1,234 followers.*18\/68/);
    render(undefined);
    assert.match(nodes.soc.innerHTML, /unavailable/i);
    assert.match(nodes['idx-stat-social'].textContent, /unavailable/i);
  });
}
