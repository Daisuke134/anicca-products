(() => {
const stamp = document.getElementById('stamp');
const counts = document.getElementById('counts');
const stages = {received:'Received', monitored:'Monitoring', reported:'Self-reports', implemented:'Implementation',
  verified:'Verification', integrated:'Integration', distributed:'Distribution', measured:'Measurement'};
const summary = document.getElementById('team-summary');
const source = document.getElementById('source');
// Stable sorting keeps the refreshed calendar days from open-data on timestamp ties.
const sources = ['https://raw.githubusercontent.com/Daisuke134/anicca-products/open-data/team.json', '/open/team/team.json'];
let timer, displayed, request = 0, paused = false;

async function read(url) {
  try {
    const response = await fetch(url, {cache:'no-store', signal:AbortSignal.timeout(8000)});
    if (!response.ok) return;
    const data = await response.json();
    const match = /^(\d{4}-\d\d-\d\d) ((?:[01]\d|2[0-3]):[0-5]\d) JST$/.exec(data?.built_at);
    if (!match || Object.keys(data).length !== 2) return;
    const at = Date.parse(match[1]+'T'+match[2]+':00+09:00');
    const days = Object.keys(data.days).sort();
    if (!Number.isFinite(at) || at>Date.now() || !days.length || days.length>2) return;
    for (const day of days) {
      const row = data.days[day];
      if (!/^\d{4}-\d\d-\d\d$/.test(day) || new Date(day).toISOString().slice(0,10)!==day ||
          Date.parse(day+'T00:00:00+09:00')>Date.now() || !row || typeof row !== 'object' || Array.isArray(row)) return;
      for (const [key,n] of Object.entries(row)) {
        if (day>match[1] || !Object.hasOwn(stages,key) || !Number.isSafeInteger(n) || n<=0) return;
      }
    }
    const latest = data.days[match[1]];
    if (!latest || !Object.keys(latest).length) return;
    return {url,data,at,days,latest};
  } catch {
    // The other source can still provide a valid observation.
  }
}

function render({url,data,at,days,latest}) {
  if (source) {
    source.href = url;
    source.hidden = false;
  }
  const records = Object.entries(stages).filter(([key]) => latest[key]);
  if (summary) summary.textContent = records.map(([key,label]) => label+' '+latest[key]).join(' · ');
  const mark = () => {
    const left = at+7200000-Date.now();
    stamp.textContent = (left<0?'STALE · ':'')+'Last record '+data.built_at;
    if(left>=0) timer = setTimeout(mark,left+1);
  };
  mark();
  if (!counts) return;
  const head = days.map(day=>'<th>'+day+'</th>').join('');
  counts.innerHTML = '<thead><tr><th>Stage</th>'+head+'</tr></thead><tbody>'+
    Object.entries(stages).map(([key,label])=>'<tr><th>'+label+'</th>'+days.map(day=>{
      const n = data.days[day]?.[key];
      return '<td>'+(Number.isSafeInteger(n)&&n>0?n:'—')+'</td>';
    }).join('')+'</tr>').join('')+'</tbody>';
}

async function refresh() {
  const current = ++request;
  if (timer !== undefined) clearTimeout(timer);
  stamp.textContent = 'Loading…';
  const observations = await Promise.all(sources.map(read));
  if (current !== request) return;
  const [newest] = observations.filter(Boolean).sort((a,b)=>b.at-a.at);
  if (newest) {
    if (!displayed || newest.at >= displayed.at) displayed = newest;
    render(displayed);
  } else {
    displayed = undefined;
    if (source) {
      source.hidden = true;
      source.removeAttribute('href');
    }
    stamp.textContent = 'Unknown · records unavailable';
    if (summary) summary.textContent = '';
    if (counts) counts.innerHTML = '';
  }
}

// A single return can fire both visibilitychange and pageshow.
function resume() {
  if (!paused || document.hidden) return;
  paused = false;
  refresh();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) paused = true;
  else resume();
});
addEventListener('pagehide', () => {paused = true;});
addEventListener('pageshow', resume);
refresh();
})();
