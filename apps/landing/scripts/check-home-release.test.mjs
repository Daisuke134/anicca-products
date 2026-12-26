import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const checker = fileURLToPath(new URL('./check-home-release.mjs', import.meta.url));
const combo = '<figure data-combo="sample"></figure>'.repeat(3);
const home = name => {
  const ja = name === 'ja';
  return '<nav id="pathway"><a href="#model">Manager</a><a id="leaderboard" href="' +
    (ja ? '/managerbench/ja' : '/managerbench') + '">ManagerBench ' +
    (ja ? 'モデルを比較する' : 'Explore ManagerBench') +
    '</a><a href="#surfaces">Anicca</a></nav><div id="surfaces"></div><div id="model"></div>';
};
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

test('rejects an embedded comparison even when the card is present', t => {
  const result = fixture(t)('ja', common);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ja.html still contains comparison details/);
});

test('only the pinned rollback revision may use the previous comparison layout', t => {
  const prior = '0638a5c485ee1074d516d29231a71bade1c248d4';
  const previous = () => '<nav id="pathway"></nav><div id="leaderboard"></div><div id="surfaces"></div>' + common;
  const check = fixture(t, previous, ['--prior-revision', prior]);
  assert.equal(check('en', '').status, 0);
  assert.equal(check('ja', '<div id="survey"></div>').status, 1);
  assert.equal(fixture(t, previous)('ja', '').status, 1);
  assert.equal(fixture(t, previous, ['--prior-revision', 'a'.repeat(40)])('ja', '').status, 1);
  assert.equal(fixture(t, home, ['--prior-revision', 'a'.repeat(40)])('ja', '').status, 0);
});
