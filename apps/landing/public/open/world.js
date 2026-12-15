/* The two arms share one layout. Motion changes presentation only. */
export { decode, layout, coverage };
function decode(d) {
  function check(ok) { if (!ok) throw new Error("Inconsistent simulation record"); }
  const n = d.network.n, start = d.intervention.step_from;
  const id = i => Number.isInteger(i) && i >= 0 && i < n;
  check(d.format === "anicca-society-sim-run/v1" && d.scenario_id === "health-app-diffusion-jev-001");
  check(d.engine.decision_model === "typesafe/jev-1.14" && n === 36 && start === 3);
  check(d.agents.length === n && d.agents.every((a,i)=>a.id === i));
  check(Number.isFinite(Date.parse(d.generated_at)));
  const edges = d.network.edges.map(([a,b])=>{
    check(id(a) && id(b) && a !== b);
    return [Math.min(a,b),Math.max(a,b)];
  });
  check(edges.length===72 && new Set(edges.map(e=>e.join("-"))).size===edges.length);
  function steps(arm) {
    const rows = d.arms[arm].steps;
    check(rows.length === 6);
    return rows.map(({step,adopted,adoption_rate},i)=>{
      check(i===step && Array.isArray(adopted) && adopted.every(id));
      check(new Set(adopted).size===adopted.length && (!i || rows[i-1].adopted.every(x=>adopted.includes(x))));
      check(Number.isFinite(adoption_rate) && Math.abs(adoption_rate-adopted.length/n)<1e-8);
      return [...adopted].sort((a,b)=>a-b);
    });
  }
  const control = steps("control"), intervention = steps("intervention");
  check(control.slice(0,start).every((v,i)=>v.join() === intervention[i].join()));
  return {n,start,edges,control,intervention,date:d.generated_at};
}
// Ring initialization preserves local neighbourhoods. Separate close vertices after relaxing.
function layout({n,edges}) {
  const p = Array.from({length:n},(_,i)=>{
    const a = i*2*Math.PI/n-.4, r = 95+37*Math.cos(i*2.92);
    return [r*Math.cos(a),r*Math.sin(a)];
  });
  for (let k=0;k<180;k++) {
    const delta=p.map(([x,y])=>[-.012*x,-.012*y]);
    function pair(i,j,link) {
      const x=p[i][0]-p[j][0], y=p[i][1]-p[j][1], d=Math.hypot(x,y)||.001;
      const f=link ? -.032*(d-44) : Math.max(0,39-d)*.18+145/(d*d);
      for(const [axis,amount] of [x,y].entries()){
        delta[i][axis]+=amount*f/d;
        delta[j][axis]-=amount*f/d;
      }
    }
    for (let i=0;i<n;i++) for(let j=0;j<i;j++) pair(i,j,false);
    for (const [i,j] of edges) pair(i,j,true);
    for (let i=0;i<n;i++) {
      const a=p[i], v=delta[i];
      a[0]+=v[0];a[1]+=v[1];
      const r=Math.max(1,Math.hypot(...a)/142);
      a[0]/=r;a[1]/=r;
    }
  }
  return p;
}
function coverage({audit,interventions,updated_at}) {
  const date=Date.parse(updated_at);
  const total=audit.twin_preregistrations, resolved=audit.resolved_with_actual;
  if(!Number.isInteger(total)||!Number.isInteger(resolved)||resolved<0||resolved>total||
     !Number.isFinite(date)||!Array.isArray(interventions)||interventions.length!==total||
     new Set(interventions.map(row=>row.intervention_id)).size!==total||
     interventions.some(r=>typeof r.surface!=="string"||!r.surface.trim()||
       typeof r.intervention_id!=="string"||!r.intervention_id.trim()))throw Error("Invalid coverage");
  // The source audit counts all calibration IDs, including any not in this registry.
  const measured=interventions.filter(r=>r.status==="resolved"&&Number.isFinite(r.actual));
  if(measured.length!==resolved||interventions.some(r=>r.status==="resolved"?
    !Number.isFinite(r.actual):r.status!=="preregistered_actual_unmeasured"||r.actual!==null)){
    throw Error("Outcomes do not match the registration records");
  }
  return {total,resolved,surfaces:new Set(interventions.map(r=>r.surface)).size,date};
}
if (typeof document!=="undefined") {
  const root=document.getElementById("world");
  const find=id=>root.querySelector("#w-"+id);
  const tr=(en,ja)=>root.lang==="ja"?ja:en;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let run,step=0,timer=null;
  const charts=[];
  function svg(type,attrs,parent) {
    const el=document.createElementNS("http://www.w3.org/2000/svg",type);
    for(const [name,value] of Object.entries(attrs)) el.setAttribute(name,value);
    parent.append(el);
    return el;
  }
  function chart(arm,points){
    const host=find(arm), graph=host.querySelector("svg");
    for (const r of [74,116,155]) svg("circle",{cx:0,cy:0,r,class:"orbit"},graph);
    for(let i=0;i<60;i++){
      svg("path",{d:"M0 -155v"+(i%5?3:7),transform:"rotate("+i*6+")",class:"tick"},graph);
    }
    const edges=run.edges.map(([a,b])=>{
      const [x,y]=points[a], [u,v]=points[b];
      const d="M"+x+" "+y+" Q"+((x+u)*.45)+" "+((y+v)*.45)+" "+u+" "+v;
      return svg("path",{d,class:"tie"},graph);
    });
    const nodes=points.map(([x,y],i)=>{
      const g=svg("g",{transform:"translate("+x+" "+y+")"},graph);
      svg("circle",{r:11,class:"halo"},g);
      svg("circle",{r:5.3,class:"point"},g);
      return g;
    });
    return () => {
      const active=new Set(run[arm][step]);
      host.querySelector("output").textContent=active.size;
      nodes.forEach((g,i)=>{
        const on=active.has(i);
        const fresh=on&&!g.classList.contains("on");
        g.classList.toggle("on",on);
        if(fresh&&!reduced.matches && g.animate){
          g.firstChild.animate([{r:"5px",opacity:1},{r:"22px",opacity:0}],{duration:850,delay:(i%5)*65});
        }
      });
      edges.forEach((el,i)=>el.classList.toggle("on",run.edges[i].every(v=>active.has(v))));
    };
  }
  function paint(){
    find("play").textContent=timer?tr("Pause","停止"):step===5?tr("Replay","もう一度"):tr("Play","再生");
    if(!run)return;
    for(const draw of charts)draw();
    const diff=run.intervention[step].length-run.control[step].length;
    find("delta").textContent=(diff>0?"+":"")+diff;
    find("event").textContent=step<run.start ? tr("Before the invitation","招待前"):
      step===run.start ? tr("Friends send an invitation","友人からの招待"):
      step===5 ? tr("At the end","最終結果"):tr("After the invitation","招待後");
    find("when").textContent=tr("Step ","ステップ ")+step+" / 5";
    find("time").value=step;
    find("time").setAttribute("aria-valuetext",find("when").textContent+" · "+find("event").textContent);
    find("time").style.setProperty("--fraction",step*20+"%");
  }
  function stop(){clearInterval(timer);timer=null;paint();}
  function play(){
    if(step===5) step=0;
    timer=setInterval(()=>{step++;if(step===5)stop();else paint();},1650);
    paint();
  }
  find("play").onclick=()=>timer?stop():play();
  find("time").oninput=e=>{step=Number(e.target.value);stop();};
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
  reduced.addEventListener("change",stop);
  const observer=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop();});
  observer.observe(root);
  let latest=null,failed=false,busy=false;
  function showCoverage(){
    const status=find("last");
    if(!latest) {
      status.textContent=failed?tr("Source unavailable","取得できません"):tr("Checking…","確認中…");
      return;
    }
    const {total,resolved,surfaces,date}=latest;
    find("registered").textContent=total;
    find("surfaces").textContent=surfaces;
    find("resolved").textContent=resolved;
    const stale=Date.now()-date>86400000;
    const stamp=new Date(date+9*3600000).toISOString().slice(0,16).replace("T"," ")+" JST";
    status.textContent=(failed?tr("Refresh failed · Last record ","更新失敗 · 前回の記録 "):
      stale?tr("Over 24h old · ","24時間以上前の記録 · "):tr("Recorded ","記録時刻 "))+stamp;
    status.classList.toggle("aged",failed||stale);
  }
  async function watch(){
    if(busy||document.hidden)return;
    busy=true;
    try {
      const res=await fetch("/open/simulation-explainability.json",{cache:"no-cache",signal:AbortSignal.timeout(12000)});
      if(!res.ok)throw Error();
      const data=coverage(await res.json());
      if(data.date>Date.now()+300000||(latest&&data.date<latest.date))throw Error();
      latest=data;
      failed=false;
    } catch {failed=true;}
    finally {busy=false;showCoverage();}
  }
  document.addEventListener("visibilitychange",watch);
  document.addEventListener("world-language",showCoverage);
  watch();
  setInterval(watch,60000);
  function language(lang){
    root.lang=lang;
    root.querySelectorAll("[data-ja]").forEach(el=>{el.textContent=el.dataset[lang];});
    find("lang").textContent=tr("日本語","English");
    paint();
    document.dispatchEvent(new CustomEvent("world-language"));
  }
  find("lang").onclick=()=>language(tr("ja","en"));
  language((navigator.language||"").startsWith("ja")?"ja":"en");
  fetch("/society-sim/run.json",{signal:AbortSignal.timeout(15000)})
    .then(r=>{if(!r.ok)throw Error();return r.json();})
    .then(data=>{
      run=decode(data);
      const points=layout(run);
      for (const arm of ["control","intervention"])charts.push(chart(arm,points));
      find("date").textContent= new Date(run.date).toISOString().slice(0,10);
      find("play").disabled=find("time").disabled=false;
      if(reduced.matches||document.hidden||root.getBoundingClientRect().bottom<0){step=5;paint();}
      else play();
    }).catch(()=>{
      find("scene").hidden=true;
      find("missing").hidden=false;
    });
}
