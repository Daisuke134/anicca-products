(() => {
const stamp = document.getElementById('stamp');
const counts = document.getElementById('counts');
const stages = {received:'Received', monitored:'Monitoring', reported:'Self-reports', implemented:'Implementation',
  verified:'Verification', integrated:'Integration', distributed:'Distribution', measured:'Measurement'};
fetch('/open/team/team.json', {cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
  const match = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d) JST$/.exec(data?.built_at);
  const at = match ? Date.parse(match[1]+'T'+match[2]+':00+09:00') : NaN;
  const days = Object.keys(data?.days || {}).sort();
  if (!Number.isFinite(at) || at>Date.now() || !days.length || days.length>2 ||
      days.some(day=>!/^\d{4}-\d\d-\d\d$/.test(day))) throw Error();
  const summary = document.getElementById('team-summary');
  const latest = data.days[match[1]];
  const records = Object.entries(stages).filter(([key]) =>
    Number.isSafeInteger(latest?.[key]) && latest[key] > 0);
  if (!records.length) throw Error();
  if (summary) summary.textContent = records.map(([key,label]) => label+' '+latest[key]).join(' · ');
  const mark = () => {
    const left = at+7200000-Date.now();
    stamp.textContent = (left<0?'STALE · ':'')+'Last record '+data.built_at;
    if(left>=0) setTimeout(mark,left+1);
  };
  mark();
  if (!counts) return;
  const head = days.map(day=>'<th>'+day+'</th>').join('');
  counts.innerHTML = '<thead><tr><th>Stage</th>'+head+'</tr></thead><tbody>'+
    Object.entries(stages).map(([key,label])=>'<tr><th>'+label+'</th>'+days.map(day=>{
      const n = data.days[day]?.[key];
      return '<td>'+(Number.isSafeInteger(n)&&n>0?n:'—')+'</td>';
    }).join('')+'</tr>').join('')+'</tbody>';
}).catch(()=>{stamp.textContent='Unknown · records unavailable';});
})();
