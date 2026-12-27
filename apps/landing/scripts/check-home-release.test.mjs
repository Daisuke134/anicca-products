import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const checker = fileURLToPath(new URL('./check-home-release.mjs', import.meta.url));
const combo = '<figure data-combo="sample"></figure>'.repeat(3);
const home = () => '<main id="app"><a class="store" href="https://apps.apple.com/app/id6755129214">Anicca</a></main>' +
  '<section id="buddhism"></section><section id="reviews"></section><section id="faq"></section>';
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

test('old App Store notice is accepted only when verifying a rollback target', t => {
  const note = '<p class="sub" id="version-note">Preview of Anicca 1.13.0.</p>';
  const check = fixture(t);
  const result = check('ja', note);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /ja.html.*version-note/);
  const prior = fixture(t, home, ['--prior-revision'])('ja', note);
  assert.equal(prior.status, 0, prior.stderr);
});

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

test('only rollback may use the transitional home and neither version may contain the survey', t => {
  // verify-live-home.sh binds the actual revision before calling the page checker.
  const prior = ['--prior-revision', 'a'.repeat(40)];
  const previous = () => '<main id="app"></main><section id="reviews"></section>' +
    '<nav id="pathway"></nav><div id="leaderboard"></div><div id="surfaces"></div>';
  const check = fixture(t, previous, prior);
  assert.equal(check('en', '').status, 0);
  assert.equal(check('ja', '<div id="survey"></div>').status, 1);
  assert.equal(fixture(t, previous)('ja', '').status, 1);
  assert.equal(fixture(t, home, prior)('ja', '').status, 0);
  const obsolete = () => '<nav id="pathway"></nav><div id="leaderboard"></div><div id="surfaces"></div>' + common;
  assert.equal(fixture(t, obsolete, prior)('ja', '').status, 1);
});

test('never accept a missing app link on the new home', t => {
  const check = fixture(t, () => home().replace('class="store"', ''));
  assert.match(check('en', '').stderr, /index.html lacks install CTA/);
});
