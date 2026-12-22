function auditRatio(totals) {
  const a = totals?.fully_connected_surfaces, b = totals?.denominator_surfaces;
  return Number.isSafeInteger(a) && Number.isSafeInteger(b) && a >= 0 && a <= b && b > 0
    ? a + '/' + b + ' (' + Math.round(100*a/b) + '%)' : '—';
}
function measure(row, key) {
  const total = row.sampled_posts, metric = row.metrics?.[key];
  const n = metric?.posts_with_value, sum = metric?.sample_sum;
  const valid = Number.isSafeInteger(n) && Number.isSafeInteger(total) && total > 0 && n >= 0 && n <= total;
  return {percent: valid ? 100*n/total : null,
    count: valid ? n+'/'+total : '—',
    sum: valid && n > 0 && Number.isFinite(sum) && sum >= 0 ? sum : null};
}
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
  const byId = id => document.getElementById(id);
  if (!byId('channel-chart')) return;
  const format = value => Number.isSafeInteger(value) && value >= 0 ? value.toLocaleString('en-US') : '—';
  const day = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0,10) : 'date unknown';
  const load = (file, render) => fetch('/open/'+file+'.json',{cache:'no-cache'})
    .then(r=>r.ok?r.json():null).then(render).catch(()=>render(null));
  function refresh() {
    load('ontology-graph', d => {
      byId('audit-value').textContent = auditRatio(d?.totals);
      byId('audit-date').textContent = day(d?.updated_at_iso);
    });
    load('intervention-loop', d => {
      const sample = d?.jetstream_sample;
      byId('sky-value').textContent = format(sample?.posts_seen)+' public posts sampled in '+format(sample?.window_seconds)+'s · '+day(sample?.sampled_at_jst);
    });
    load('oogiri', d => {
      const site = d?.sites?.find(row=>row.site==='jigokuhen.jp');
      byId('comedy-value').textContent = format(site?.results_measured)+' results read · '+format(site?.answers_total)+' answers on Jigokuhen · '+day(site?.answers_total_read_at);
    });
  }
  refresh();
  setInterval(refresh, 15*60*1000);
});
function channelLabels(rows) {
  const names = {instagram:'Instagram',tiktok:'TikTok',x:'X',youtube:'YouTube',linkedin:'LinkedIn','linkedin-page':'LinkedIn Page',bluesky:'Bluesky',twitch:'Twitch'};
  const labels = new Map(Object.entries(names));
  for (const {platform} of rows) {
    if (typeof platform === 'string' && platform.trim() && !labels.has(platform.toLowerCase()))
      labels.set(platform.toLowerCase(), platform);
  }
  return labels;
}
function drawChannels(feed) {
  const chart = document.getElementById('channel-chart');
  const select = document.getElementById('channel-key');
  const rows = Array.isArray(feed?.platforms) ? feed.platforms : [];
  const names = channelLabels(rows);
  const data = new Map(rows.map(r=>[String(r.platform).toLowerCase(),r]));
  document.getElementById('channel-time').textContent = feed?.observed_at || 'No sample timestamp';
  function draw() {
    chart.replaceChildren();
    for (const [id,name] of names) {
      const result = measure(data.get(id)||{},select.value);
      const line = document.createElement('div');
      line.className = 'ch-row';
      const label = document.createElement('span'), bar = document.createElement('div');
      const fill = document.createElement('i'), count = document.createElement('span'), total = document.createElement('strong');
      label.textContent = name;
      bar.className = 'ch-track';
      if (result.percent == null) bar.classList.add('ch-unknown');
      else fill.style.width = result.percent+'%';
      bar.append(fill);
      count.textContent = result.count;
      total.textContent = result.sum == null ? '—' : result.sum.toLocaleString('en-US');
      line.append(label,bar,count,total);
      chart.append(line);
    }
  }
  select.onchange = draw;
  draw();
}
