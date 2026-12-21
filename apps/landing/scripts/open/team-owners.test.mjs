import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = path.dirname(fileURLToPath(import.meta.url));
const teamJsonPath = path.resolve(here, '../../public/open/team/team.json');
const teamHtmlPath = path.resolve(here, '../../public/open/team/index.html');
const builderPath = path.resolve(here, 'build_team_owners.py');

test('only aggregate stage counts and observation dates are public', async () => {
  const data = JSON.parse(readFileSync(teamJsonPath));
  assert.deepEqual(Object.keys(data).sort(), ['built_at', 'days']);
  const code = readFileSync(teamHtmlPath, 'utf8').split('<script>')[1].split('</script>')[0];
  const show = async (stamp, ok=true) => {
    const nodes = {};
    vm.runInNewContext(code, {
      document:{getElementById:id=>nodes[id] ||= {}},
      Date:class extends Date {static now(){return Date.parse('2025-01-01T10:00:00+09:00')}},
      fetch:async()=>({ok,json:async()=>({built_at:stamp,owners:['PRIVATE'],days:{'2025-01-01':{verified:3,PRIVATE:1}}})}),
      setTimeout:()=>{}
    });
    await new Promise(resolve=>setImmediate(resolve));
    const result = JSON.stringify(nodes);
    assert.doesNotMatch(result,/PRIVATE|RUNNING|undefined/);
    return result;
  };
  assert.match(await show('2025-01-01 07:59 JST'), /STALE/);
  assert.match(await show('2025-01-01 10:01 JST'), /Unknown/);
  assert.match(await show(null,false), /Unknown/);
  assert.match(await show('2025-01-01 09:01 JST'), /3/);
});

test('builder keeps unrelated loops/accounts and refuses invented current tasks', t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'team-owners-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const tmp = path.join(dir, 'team-owners-out.json');
  // Seed with loops so merge preserves them
  const seed = {
    built_at: 'seed',
    right_now: [],
    loops: [{ id: 1, loop: 'x', owner: '参謀', schedule: '3h', times: ['09:00'] }],
    accounts: [{ platform: 'X', account: '@diceai0', poster: '参謀', followers: 1, followers_7d: 0, posts_7d: 0, views_7d: 0, er_7d: 0, avg_views_last5: '未取得', last_post: 'unknown', winner: '未取得' }],
    seo: ['seed seo'],
  };
  writeFileSync(tmp, JSON.stringify(seed));
  const teamRoot = process.env.TEAM_ROOT || '/workspace/team';
  const run = spawnSync('python3', [builderPath, teamRoot, tmp], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const data = JSON.parse(readFileSync(tmp, 'utf8'));
  assert.equal(data.loops.length, 1);
  assert.equal(data.accounts.length, 1);
  assert.equal(data.seo[0], 'seed seo');
  assert.ok(data.owners.length >= 16);
  assert.ok(data.owners.every(o => o.current_task.text === 'unknown'));
});
