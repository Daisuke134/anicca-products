import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('preview and production stage and install one immutable marketing revision', () => {
  const pins = [];
  for (const name of ['landing-pr-build', 'netlify-deploy']) {
    const file = new URL('../../../.github/workflows/' + name + '.yml', import.meta.url);
    const workflow = readFileSync(file, 'utf8');
    const revisions = [...workflow.matchAll(/^ +MANAGER_MARKETING_REVISION: ([a-f0-9]{40})$/gm)];
    assert.equal(revisions.length, 2, name);
    pins.push(...revisions.map(m => m[1]));
  }
  assert.equal(new Set(pins).size, 1, 'Marketing revision differs between stages or workflows');
});

test('preview, production and live checks compare all six screenshots and the theme except on rollback', () => {
  const github = new URL('../../../.github/', import.meta.url);
  const loop = 'for file in home/app-1130-{ja,en}-{1,2,3}.webp assets/buddhism/anicca-web.tokens.css; do';
  for (const name of ['landing-pr-build', 'netlify-deploy']) {
    const workflow = readFileSync(new URL('workflows/' + name + '.yml', github), 'utf8');
    const steps = workflow.split('node scripts/check-home-release.mjs')[1]?.trim().split(/\s*\n\s*/);
    assert.deepEqual(steps?.slice(0, 3), [loop, 'cmp "public/$file" "out/$file"', 'done'], name);
  }
  const live = readFileSync(new URL('scripts/verify-live-home.sh', github), 'utf8');
  const current = live.split('if (( $# == 0 )); then')[1]?.split('\nfi')[0];
  assert.ok(current?.includes(loop));
  assert.match(current, /fetch "\/\$file" home-file\s+cmp "apps\/landing\/public\/\$file" "\$work\/home-file"/);
});
