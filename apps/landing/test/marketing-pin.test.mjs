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
