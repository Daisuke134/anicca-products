(() => {
  'use strict';
  const host = document.getElementById('world-signals');
  if (!host) return;
  const platforms = new Map([
    ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'],
    ['linkedin', 'LinkedIn'], ['linkedin-page', 'LinkedIn Page'], ['facebook', 'Facebook'],
    ['threads', 'Threads'], ['x', 'X'], ['twitter', 'X'], ['bluesky', 'Bluesky'],
    ['reddit', 'Reddit'], ['pinterest', 'Pinterest'], ['mastodon', 'Mastodon']
  ]);
  const count = n => Number.isSafeInteger(n) && n >= 0 ? n : null;
  const date = s => typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(s) &&
    Number.isFinite(Date.parse(s)) ? Date.parse(s) : null;
  const fmt = n => n === null ? '—' : n.toLocaleString('en-US');
  const stamp = t => t === null ? '—' :
    new Date(t + 9 * 3600000).toISOString().slice(0,16).replace('T', ' ') + ' JST';
  const node = (tag, cls, text) => {
    const e = document.createElement(tag);
    e.className = 'ws-' + cls;
    if (text != null) e.textContent = text;
    return e;
  };

  // Copy only the public sample fields. Do not retain account data, captions or raw labels.
  function sample(d) {
    if (!Array.isArray(d?.platforms) || d.status === 'unavailable') return null;
    if (!d.platforms.length && d.status !== 'observed_empty') return null;
    const rows = [];
    for (const p of d.platforms) {
      const name = typeof p?.platform === 'string' && platforms.get(p.platform.toLowerCase());
      if (!name) continue;
      const v = p.metrics?.views;
      const total = count(p.sampled_posts);
      const known = count(v?.posts_with_value);
      const reported = count(v?.posts_missing_value);
      const sum = count(v?.sample_sum);
      const valid = known !== null && (total === null || (known <= total &&
        (reported === null || known + reported === total))) && (known === 0 || sum !== null);
      rows.push({name, total, known:valid ? known : null,
        views:valid && known > 0 ? sum : null});
    }
    if (!rows.length && d.platforms.length) return null;
    rows.sort((a,b) => (b.views ?? -1) - (a.views ?? -1));
    const total = count(d.coverage?.sampled_posts);
    const complete = rows.length === d.platforms.length && total !== null &&
      rows.every(r => r.total !== null && r.known !== null) &&
      rows.reduce((n,r) => n+r.total,0) === total;
    const known = complete ? rows.reduce((n,r) => n+r.known,0) : null;
    const views = rows.some(r => r.views !== null) ?
      count(rows.reduce((n,r) => r.views === null ? n : n+r.views,0)) : null;
    return {rows, total, known, views, partial:d.status === 'partial' || !complete || known < total,
      measured:date(d.observed_at_range?.to), collected:date(d.observed_at),
      from:date(d.query_window?.from), to:date(d.query_window?.to)};
  }

  let last, failed = false;
  function render() {
    const ja = document.querySelector('#world')?.lang === 'ja';
    const t = (en,jp) => ja ? jp : en;
    host.lang = t('en','ja');
    const panel = node('section','panel');
    const head = node('div','head');
    head.append(node('h2','title',t('Social views','SNSの再生・表示回数')));
    panel.append(head);
    host.replaceChildren(panel);
    if (failed) {
      const alert = node('p','alert', last ?
        t('Update failed. Showing the previous sample.','更新できなかったため、前回の集計を表示しています。') :
        t('Post metrics unavailable.','投稿の集計を取得できません。'));
      alert.setAttribute('role','status');
      panel.append(alert);
    }
    if (!last) {
      if (!failed) panel.append(node('p','note',t('Loading post metrics…','投稿を集計中…')));
      return;
    }
    const {rows,known,total,views,partial,measured,collected,from,to} = last;
    if (rows.length) {
      head.append(node('span',partial?'partial':'sample',partial ?
        t('Partial sample','一部未取得') : t('Sample','抽出分')));
      const split = node('div','split');
      const summary = node('div','summary');
      summary.append(node('div','label',t('Observed views','取得できた合計回数')),
        node('div','total',fmt(views)));
      const coverage = node('div','coverage');
      coverage.append(node('strong','ratio',fmt(known)+' / '+fmt(total)),
        node('span','unit',t('posts measured','投稿を集計')));
      summary.append(coverage);
      const missing = (n,den) => n === null || den === null ? t('Coverage unknown','取得率不明') :
        t(fmt(den-n)+' missing',fmt(den-n)+'件未取得');
      summary.append(node('div','missing',missing(known,total)));
      const chart = node('ul','chart');
      chart.setAttribute('aria-label',t('Views and posts measured by platform','媒体別の回数と集計投稿数'));
      const max = rows[0].views;
      for (const [i,r] of rows.entries()) {
        const li = node('li','row');
        const detail = fmt(r.known)+' / '+fmt(r.total);
        const caption = node('span','caption',detail+((r.known === null || r.total !== r.known) ?
          ' · '+missing(r.known,r.total) : ''));
        const track = node('div','track');
        track.setAttribute('aria-hidden','true');
        if (r.views === null) track.classList.add('ws-empty');
        else if (r.views > 0) {
          const fill = node('span','fill');
          fill.style.width = 100*r.views/max+'%';
          fill.style.animationDelay = i*65+'ms';
          track.append(fill);
        }
        li.append(node('strong','name',r.name),caption,
          node('strong','value',r.views === null ? t('Unknown','未取得') : fmt(r.views)),track);
        chart.append(li);
      }
      split.append(summary,chart);
      panel.append(split);
    } else panel.append(node('p','note',t('No eligible posts in this window.','対象期間に該当する投稿はありません。')));
    const foot = node('div','foot');
    const dates = node('div','dates');
    dates.append(node('span','date',t('Last observation ','最終観測 ')+stamp(measured)),
      node('span','date',t('Collected ','集計 ')+stamp(collected)));
    if (from !== null && to !== null) dates.append(node('span','date',
      t('Post window ','投稿対象期間 ')+stamp(from).slice(0,10)+' – '+stamp(to).slice(0,10)+' JST'));
    foot.append(dates,node('p','note',t(
      'Postiz sample of published posts. View definitions vary by platform. Counts exclude missing data and do not measure the impact of an intervention.',
      'Postizから抽出した公開投稿の集計です。再生・表示の定義は媒体ごとに異なります。未取得分は合計から除外し、介入効果は測定していません。')));
    panel.append(foot);
  }
  document.addEventListener('anicca-signals', event => {
    const next = sample(event.detail);
    failed = next === null;
    if (next) last = next;
    render();
  });
  document.addEventListener('world-language', render);
  render();
})();
