import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const checker = fileURLToPath(new URL('./check-home-release.mjs', import.meta.url));
const combo = '<figure data-combo="sample"></figure>'.repeat(3);
const shared = '<div id="app"></div><div id="reviews"></div>';
const current = '<div id="buddhism"></div><div id="faq"></div>';
const prior = '<nav id="pathway"></nav><div id="leaderboard"></div><div id="surfaces"></div>';
const home = () => shared + current + '<a class="store" href="https://apps.apple.com/app/id6755129214">Install</a>';
const transitional = () => shared + prior;
const rollback = ['--prior-revision', 'a'.repeat(40)];
const common = '<div id="matched-pilot"></div>' + combo;
const article = '<div id="countries"></div><div id="compare"></div>';

function fixture(t, render = home, args = []) {
  const dir = mkdtempSync(join(tmpdir(), 'home-check-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  mkdirSync(join(dir,'managerbench'));
  for (const name of ['index','en','ja','managerbench','managerbench/ja']) {
    writeFileSync(join(dir,name+'.html'), name.startsWith('managerbench') ? common + article : render(name));
  }
  return (name, extra) => {
    writeFileSync(join(dir,name+'.html'), render(name) + extra);
    return spawnSync(process.execPath,[checker,dir,...args],{encoding:'utf8'});
  };
}

for (const [page, label, fragment] of [
  ['index','survey section',"<section id='survey'></section>"],
  ['ja','question row','<details class="panel question" open><summary>気分は？</summary></details>'],
  ['en','survey link','<a href="/en#survey">Tell us</a>'],
  ['ja','survey announcement','<p>利用7日後に聞く3問（任意）</p>'],
  ['en','survey announcement','<p>Three optional questions after seven days</p>'],
  ['index','future questionnaire','<p>Preview the questionnaire</p>'],
  ['ja','old heading','<h2>利用者アンケートの設計</h2>'],
]) {
  test(page + ' rejects the retired ' + label, t => {
    const result = fixture(t)(page, fragment);
    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stderr.includes(page+'.html contains a retired survey'), result.stderr);
  });
}

test('keeps research, reviews and unrelated fragments accessible', t => {
  const result = fixture(t)('en', '<a href="#survey-methods">World Values Survey</a>' +
    '<div class="questionnaire-methods">Seven days of data</div>' +
    '<style>#survey {color: red}</style><!-- id="survey" --><p>App Store · JPN</p>');
  assert.equal(result.status, 0, result.stderr);
});

test('rejects an embedded comparison on a complete home', t => {
  const result = fixture(t)('ja', common);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ja.html still contains comparison details/);
});

test('rollback accepts either complete layout and publication only accepts current', t => {
  for (const render of [home, transitional]) {
    const check = fixture(t, render, rollback);
    const result = check('en', '');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(check('ja', '<div id="survey"></div>').status, 1);
    assert.equal(check('ja', common).status, 1);
  }
  assert.equal(fixture(t, transitional)('ja', '').status, 1);
});

test('rollback rejects incomplete or mixed layouts within and across pages', t => {
  for (const render of [
    () => home().replace('id="faq"', ''),
    () => shared + current + '<div class="store"></div>',
    () => transitional().replace('id="app"', ''),
    () => transitional() + current,
    () => home() + '<nav id="pathway"></nav>',
    name => name === 'ja' ? transitional() : home(),
  ]) assert.equal(fixture(t, render, rollback)('en', '').status, 1);
});

test('a retired comparison revision cannot re-enable embedded comparisons', t => {
  const args = ['--prior-revision', '0638a5c485ee1074d516d29231a71bade1c248d4'];
  assert.equal(fixture(t, transitional, args)('ja', common).status, 1);
});

test('rollback still requires complete ManagerBench details', t => {
  const result = fixture(t, home, rollback)('managerbench/ja', '');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /managerbench\/ja.html lacks #matched-pilot/);
});
