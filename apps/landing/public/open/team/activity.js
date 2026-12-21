(() => {
const stamp = document.getElementById('stamp');
const counts = document.getElementById('counts');
const stages = {received:'Received', monitored:'Monitoring', reported:'Self-reports', implemented:'Implementation',
  verified:'Verification', integrated:'Integration', distributed:'Distribution', measured:'Measurement'};
const summary = document.getElementById('team-summary');
let timer, request = 0, paused = false;

function render(data) {
  const match = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d) JST$/.exec(data?.built_at);
  const at = match ? Date.parse(match[1]+'T'+match[2]+':00+09:00') : NaN;
  const days = Object.keys(data?.days || {}).sort();
  if (!Number.isFinite(at) || at>Date.now() || !days.length || days.length>2 ||
      days.some(day=>!/^\d{4}-\d\d-\d\d$/.test(day))) throw Error();
  const latest = data.days[match[1]];
  const records = Object.entries(stages).filter(([key]) =>
    Number.isSafeInteger(latest?.[key]) && latest[key] > 0);
  if (!records.length) throw Error();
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
  try {
    const response = await fetch('/open/team/team.json', {cache:'no-store'});
    if (!response.ok) throw Error();
    const data = await response.json();
    if (current === request) render(data);
  } catch {
    if (current !== request) return;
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
