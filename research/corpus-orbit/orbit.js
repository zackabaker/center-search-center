"use strict";
const $=id=>document.getElementById(id), canvas=$("canvas"), ctx=canvas.getContext("2d");
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(label,fn,cls="pill")=>{const b=node("button",label,cls);b.type="button";b.onclick=fn;return b};
const months="Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const dateName=m=>months[m%12]+" "+Math.floor(m/12), fmt=n=>n.toLocaleString("en-US");
const lightTones=[[27,79,110],[19,110,103],[97,77,150],[176,88,51],[74,113,62],[157,61,103],[58,106,155],[154,118,42]];
const nightTones=[[134,184,214],[99,202,180],[184,160,222],[233,161,111],[160,196,132],[225,144,177],[135,172,229],[217,194,121]];
let tones, ink, secondaryInk, paper, accent, accentRGB;
function readPalette() {
 const root = document.documentElement;
 const theme = getComputedStyle(root);
 const value = key => theme.getPropertyValue(key).trim();
 ink=value('--foreground'); secondaryInk=value('--ink-2'); paper=value('--background'); accent=value('--accent');
 tones=root.dataset.readingMode==='night'?nightTones:lightTones;
 accentRGB=tones[0];
 if(C)requestDraw();
}
function matchReadingMode(){
 const root=document.documentElement, mode=$('reading-mode');
 if(root.classList.contains('embedded')){
  const outer=parent.document.documentElement;
  const sync=()=>{root.dataset.readingMode=outer.dataset.readingMode||'normal';
   const theme=parent.getComputedStyle(outer);
   for(const key of ['--background','--foreground','--accent','--hairline','--ink-2'])root.style.setProperty(key,theme.getPropertyValue(key));
   readPalette()};
  new MutationObserver(sync).observe(outer,{attributes:true,attributeFilter:['class','data-reading-mode','style']});
  sync();
 }else{
  mode.value=root.dataset.readingMode||'normal';
  mode.onchange=()=>{root.dataset.readingMode=mode.value;try{localStorage.setItem('csc-reading-mode',mode.value)}catch{}readPalette()};
  readPalette();
 }
}
const rgb=(c,a=1)=>"rgba("+c.join(",")+","+a+")";
let D,C,T,S,E,first,last,cut,full,byText,citesIn,citesOut,series=[],counts=[],rank=[],scope="all",layer="both";
const pinned=new Set();let panX=0,panY=0;
let focusMonth=null,selected=-1,doc=-1,tab="uses",page=0,filterDoc=-1,undated=false,inspectorOpen=false;
let yaw=-.50,tilt=.88,roll=-.13,zoom=1,W=1,H=1,cx,cy,scale,ratio,dirty=true,frame=0,playing=false,clock=0;
let geometry="tides";
let centerId=-1,spinning=false,lastMotion=0,handles=[],coreHit=null,tug=null;
let labelRank=[];let projected=[],pickGrid=new Map(),named=[],hit=null,sourceFocus=-1,focusedEvidence=null;
const okDoc=i=>scope==="all"||T[i].katz;
const inTime=i=>okDoc(i)&&(T[i].month<0?undated:T[i].month<=cut);
const labelFor=(c)=>C[c].name;
function rawSpan(s){return Array.from(T[s[0]].p[s[1]]).slice(s[2],s[3]).join("")}
function urlAt(i,p){return "https://center.study/post/"+encodeURIComponent(T[i].slug)+"#p-"+(p+1)}
function addSet(map,k,v){if(!map.has(k))map.set(k,new Set());map.get(k).add(v)}
function initIndexes(){
 centerId=C.findIndex(c=>c.id==="the-center");if(centerId<0)throw Error("Missing The Center in this edition");
  byText=T.map(()=>new Map());full=C.map(()=>new Map());counts=C.map(()=>[0,0]);citesIn=T.map(()=>[]);citesOut=T.map(()=>[]);
  function increase(ci,di,kind,n=1){let m=full[ci].get(di);if(!m){m=[0,0];full[ci].set(di,m);byText[di].set(ci,m)}m[kind]+=n;counts[ci][kind]+=n}
  C.forEach((c,i)=>{for(const [d] of c.literal)increase(i,d,0);for(const [sid] of c.mapped)increase(i,S[sid][0],1);
    for(const e of c.edges)increase(i,S[E[e][2]][0],1);
    c.tone=Math.floor(c.seed*tones.length)%tones.length;
    c.find=[c.name,...c.aliases].join(" ").toLowerCase()});
  labelRank=C.map((_,i)=>i).filter(i=>C[i].kind==="concept").sort((a,b)=>counts[b][1]-counts[a][1]);
 for(const link of D.cross){citesOut[link[0]].push(link);if(link[1]>=0)citesIn[link[1]].push(link)}
}
function elevation(u){return .80*(u-.43)}
function timeX(m){return 2.58*((m-first)/(last-first)-.5)}
function position(i,m){
 if(geometry==="tides"){
  if(i===centerId)return [timeX(m),0,0];
  const e=series[i].byMonth.get(m);
  // Every relation and text mark is also indexed as a dated use.
  return e.xyz
 }
 return spiralPosition(i,m)
}
function spiralPosition(i,m){
 const c=C[i],u=Math.max(0,Math.min(1,(m-first)/(last-first)));
 if(i===centerId)return [0,0,elevation(u)];
 const r=.14+.86*u,angle=c.angle+(c.seed-.5)*.76+5.48*u+.16*Math.sin(6.5*u+c.seed*4.7);
 const relief=.23*Math.sin(angle*2+c.seed*3.1)+.12*Math.sin(angle-5*c.seed);
 return [r*Math.cos(angle),r*Math.sin(angle),elevation(u)+r*relief]
}
function setGeometry(){
 geometry=$("geometry").value;
 $("geometry-note").textContent=geometry==="tides"?"Time runs along the spine. Reach shows the share of recent texts using a concept.":"Time spirals outward. Select a thread to read its passages.";
 rebuild();if(inspectorOpen)detail()
}
function setSpin(on){
 spinning=on;lastMotion=0;$("spin").setAttribute("aria-pressed",String(on));$("spin").textContent=on?"Pause rotation":"Rotate";requestDraw()
}
function applyAngle(mode){
 setSpin(false);yaw=-.5;roll=-.13;tilt={orbit:.88,top:0,side:1.48}[mode]??tilt;
 $("angle").value=mode;requestDraw()
}
function returnToArchive(){
 finishOpening();tracingSince=null;stop();setSpin(false);pinned.clear();pinButtons();clearFocus();undated=false;closeSearch();$("query").value="";
 if(scope!=="all"||layer!=="both"){scope="all";layer="both";$("scope").value=scope;$("layer").value=layer;rebuild()}
 reset();setCut(last);$("home").focus({preventScroll:true})
}
function centerNeighbors(){
 const out=new Set();
 for(const eid of C[centerId].edges){const e=E[eid];if(inTime(S[e[2]][0]))out.add(e[0]===centerId?e[1]:e[0])}
 out.delete(centerId);return out
}
function drawCore(proj,labels){
 const events=series[centerId].events.filter(e=>e.m<=cut),[x,y]=proj([0,0,0]);
 ctx.save();
 // The center is a fine, dated thread on the time axis. Its label shares the map lettering.
 if(events.length){
  ctx.beginPath();for(const [k,e] of events.entries()){const q=proj(e.xyz);if(k&&(geometry!=="tides"||e.m-events[k-1].m<12))ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1])}
  ctx.lineWidth=.8;ctx.strokeStyle=rgb(tones[C[centerId].tone],.66);ctx.stroke();
 }
 ctx.fillStyle=accent;ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill();
 ctx.font='600 14px Archivo, Arial, sans-serif';ctx.lineWidth=3.2;ctx.strokeStyle=paper;ctx.strokeText("The Center",x+12,y-6);ctx.fillStyle=ink;ctx.fillText("The Center",x+12,y-6);
 const w=ctx.measureText("The Center").width;labels.push([x+12,y-6,w]);coreHit={x,y,w};ctx.restore()
}
function drawEnds(proj,labels){
 handles=[];const focused=selected>=0||doc>=0||pinned.size>0;
 const candidates=focused?[...new Set([selected,...pinned])]:labelRank;
 for(const i of candidates){if(i<0||(!focused&&i===centerId))continue;
  const seq=series[i].events;let k=seq.length-1;while(k>=0&&seq[k].m>cut)k--;if(k<0)continue;
  const [x,y]=proj(seq[k].xyz);if(x<8||x>W-8||y<14||y>H-24)continue;
  let dx=x-cx,dy=y-cy;const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
  const hx=x+dx*(W<=720?14:23),hy=y+dy*(W<=720?14:23);
  if(!focused&&(hx<8||hx>W-10||hy<16||hy>H-38||handles.some(h=>Math.hypot(h.x-hx,h.y-hy)<(W<=720?31:47))))continue;
  const h={ci:i,x:hx,y:hy,m:seq[k].m,k};handles.push(h);
  ctx.save();ctx.strokeStyle=focused?accent:secondaryInk;ctx.fillStyle=paper;ctx.lineWidth=1.3;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(hx,hy);ctx.stroke();ctx.beginPath();ctx.moveTo(hx,hy-4);ctx.lineTo(hx+4,hy);ctx.lineTo(hx,hy+4);ctx.lineTo(hx-4,hy);ctx.closePath();ctx.fill();ctx.stroke();
  if(i===selected){const a=proj(seq[0].xyz);ctx.beginPath();ctx.arc(a[0],a[1],4.7,0,Math.PI*2);ctx.strokeStyle=accent;ctx.stroke();
    ctx.font="13px "+getComputedStyle(document.body).fontFamily;ctx.lineWidth=3;ctx.strokeStyle=paper;const text=dateName(seq[0].m);ctx.strokeText(text,a[0]+7,a[1]+13);ctx.fillStyle=ink;ctx.fillText(text,a[0]+7,a[1]+13);
    if(k>0){const t=dateName(seq[k].m);ctx.strokeText(t,hx+8,hy+3);ctx.fillStyle=ink;ctx.fillText(t,hx+8,hy+3)}
  }
  ctx.restore();if(!focused&&handles.length>=(W<=720?5:11))break
 }
}
function handleAt(x,y){return handles.find(h=>Math.hypot(h.x-x,h.y-y)<(W<=720?11:9))}
function tugUpdate(x,y){
 if(!tug)return;
 const seq=series[tug.ci].events,dist=Math.hypot(x-tug.sx,y-tug.sy);
 tug.x=x;tug.y=y;tug.moved=tug.moved||dist>5;
 const reach=Math.max(85,Math.min(W,H)*.35);
 tug.index=Math.max(0,tug.k-Math.round(Math.min(1,dist/reach)*tug.k));requestDraw()
}
function drawTug(proj){
 if(!tug?.moved)return;
 const seq=series[tug.ci].events,e=seq[tug.index],q=proj(e.xyz);
 ctx.save();ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.quadraticCurveTo(tug.x,q[1],tug.x,tug.y);ctx.stroke();ctx.setLineDash([]);
 ctx.beginPath();ctx.arc(q[0],q[1],6,0,Math.PI*2);ctx.stroke();ctx.restore();
 const tip=$("hover");tip.textContent=C[tug.ci].name+" · "+dateName(e.m)+" · release to read";tip.style.left=Math.max(4,Math.min(W-200,tug.x+12))+"px";tip.style.top=Math.max(4,tug.y-35)+"px";tip.hidden=false
}
function rebuild(){
 const published=new Uint32Array(last-first+2);
 for(let di=0;di<T.length;di++){
  const month=T[di].month;
  if(okDoc(di)&&month>=first)published[month-first+1]++;
 }
 for(let j=1;j<published.length;j++)published[j]+=published[j-1];
 series=C.map((c,i)=>{
  const times=new Map();let docs=0;
  for(const [di,amount] of full[i]){
   const m=T[di].month;if(!okDoc(di)||m<first)continue;
   const l=layer==="mapped"?0:amount[0],n=layer==="literal"?0:amount[1];if(!l&&!n)continue;
   docs++;
   let e=times.get(m);
   if(!e){e={m,l:0,n:0,texts:[],sx:0,sy:0,located:0};times.set(m,e)}
   e.l+=l;e.n+=n;e.texts.push(di);
   const xy=T[di].mapXY;
   if(xy){e.sx+=xy[0];e.sy+=xy[1];e.located++}
  }
  const events=[...times.values()].sort((a,b)=>a.m-b.m),trail=[];
  let start=0,total=0,located=0,sx=0,sy=0,previous=null;
  for(const e of events){
   total+=e.texts.length;located+=e.located;sx+=e.sx;sy+=e.sy;
   while(events[start].m<e.m-11){
    const old=events[start++];total-=old.texts.length;located-=old.located;sx-=old.sx;sy-=old.sy;
   }
   const publishedCount=published[e.m-first+1]-published[Math.max(0,e.m-11-first)];
   e.windowCount=total;e.published=publishedCount;e.windowLocated=located;
   if(geometry==="tides"){
    // Similarity-map direction and text prevalence are independent measurements.
    const heading=located&&Math.hypot(sx,sy)>1e-8?Math.atan2(sy,sx):c.angle;
    const radius=i===centerId?0:.94*Math.sqrt(total/publishedCount);
    e.xyz=[timeX(e.m),radius*Math.cos(heading),radius*Math.sin(heading)];
    const gap=previous!==null&&e.m-previous>=12;
    trail.push([e.m,...e.xyz,gap])
   }else{
    if(previous!==null)for(let m=previous+5;m<e.m;m+=5)trail.push([m,...spiralPosition(i,m)]);
    e.xyz=spiralPosition(i,e.m);trail.push([e.m,...e.xyz])
   }
   previous=e.m
  }
  return {events,byMonth:times,trail,docs}
 });
 rank=C.map((_,i)=>i).sort((a,b)=>series[b].docs-series[a].docs||C[a].id.localeCompare(C[b].id));
 requestDraw()
}
function camera(){
 const narrow=W<=720,open=inspectorOpen&&!narrow;
 cx=(open?(W-Math.min(320,W*.33)-38)*.50:W*.51)+panX;
 // The raised later threads extend farther above the axis in the oblique view.
 cy=H*(inspectorOpen&&narrow?.34:geometry==="tides"?.51:.635)+panY;
 scale=Math.min((open?W-Math.min(320,W*.33)-62:W)*.395,H*(narrow?.46:.47))*zoom;
 let screenRoll=roll;
 if(geometry==="tides"){
  const availableWidth=open?W-Math.min(320,W*.33)-62:W;
  const upright=narrow&&!inspectorOpen;
  screenRoll+=upright?-.96:.16;
  scale=Math.min(availableWidth*(upright?.46:.32),H*(upright?.32:.45))*zoom;
 }
 const a=Math.cos(yaw),b=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),cr=Math.cos(screenRoll),sr=Math.sin(screenRoll);
 return ([x,y,z])=>{let u=x*a-y*b,v=x*b+y*a;let h=v*ct-z*st,depth=v*st+z*ct,p=1/(1-.23*depth);
  return [cx+(u*cr-h*sr)*scale*p,cy+(u*sr+h*cr)*scale*p,depth]}
}
function gridKey(x,y){return (x>>4)+","+(y>>4)}
function registerPoint(x,y,i,m,bias=0){if(x<0||x>W||y<0||y>H)return;const key=gridKey(x,y);
 const bucket=pickGrid.get(key)||[];bucket.push([x,y,i,m,bias]);pickGrid.set(key,bucket)}
function pick(x,y){let best=null,distance=160;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=((x>>4)+a)+","+((y>>4)+b);
 for(const p of pickGrid.get(k)||[]){const d=(x-p[0])**2+(y-p[1])**2-p[4];if(d<distance){best=p;distance=d}}}return best}
function size(){
 const rect=canvas.getBoundingClientRect();W=rect.width;H=rect.height;ratio=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);requestDraw()
}
const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
const openingDuration=8000;
let openingSince=null, tracingSince=null, publicationOrder=[];
function finishOpening(showAll=true){
 if(openingSince===null)return;
 openingSince=null;
 $("arrival").hidden=true;$("opening-control").textContent="Replay opening";
 if(showAll)setCut(last);
}
function startOpening(){
 if(!C)return;
 if(inspectorOpen||pinned.size||scope!=="all"||layer!=="both")returnToArchive();
 stop();setSpin(false);
 openingSince=performance.now();
 $("arrival").hidden=false;$("opening-control").textContent="Skip opening";
 setCut(first);
}
function advanceOpening(now){
 const progress=Math.min(1,(now-openingSince)/openingDuration);
 const m=Math.round(first+(last-first)*progress);
 if(m!==cut)setCut(m,false);
 const recent=publicationOrder.filter(di=>T[di].month<=cut);
 const di=recent.at(-1);
 if(di!==undefined){
  $("arrival-date").textContent=dateName(cut)+"  /  "+fmt(recent.length)+" dated texts";
  $("arrival-title").textContent=T[di].title;
 }
 if(progress>=1)finishOpening();
}
function drawTrace(proj, now){
 if(tracingSince===null||selected<0)return;
 const trail=series[selected].trail.filter(p=>p[0]<=cut);
 const elapsed=(now-tracingSince)/1650;
 if(!trail.length||elapsed>=1){tracingSince=null;return}
 const n=Math.floor((trail.length-1)*Math.max(0,elapsed));
 ctx.save();ctx.lineWidth=2.7;ctx.strokeStyle=rgb(tones[C[selected].tone]);
 ctx.beginPath();let end;
 for(let i=0;i<=n;i++){
  const p=trail[i];end=proj([p[1],p[2],p[3]]);if(i&&!p[4])ctx.lineTo(end[0],end[1]);else ctx.moveTo(end[0],end[1])
 }
 ctx.stroke();ctx.beginPath();ctx.arc(end[0],end[1],4,0,Math.PI*2);ctx.fillStyle=paper;ctx.fill();ctx.stroke();
 const stamp=dateName(trail[n][0]);ctx.font="500 13px Archivo, Arial, sans-serif";ctx.lineWidth=4;ctx.strokeStyle=paper;ctx.strokeText(stamp,end[0]+8,end[1]-9);ctx.fillStyle=ink;ctx.fillText(stamp,end[0]+8,end[1]-9);ctx.restore();
}

function requestDraw(){dirty=true;if(!frame)frame=requestAnimationFrame(render)}
function render(now){frame=0;
 if(openingSince!==null)advanceOpening(now);
 if(tracingSince!==null)dirty=true;
 if(spinning){if(lastMotion)yaw+=Math.min(now-lastMotion,100)*.00019;lastMotion=now;dirty=true}
 if(playing){if(clock&&now-clock>=120/Number($("speed").value)){const step=Math.max(1,Math.floor((now-clock)*Number($("speed").value)/120));setCut(Math.min(last,cut+step),false);clock=now;if(cut>=last)stop()}else if(!clock)clock=now}
 if(dirty){dirty=false;draw()}if((playing||spinning||openingSince!==null||tracingSince!==null)&&!frame)frame=requestAnimationFrame(render)
}
function drawTimeSpine(proj){
 ctx.save();ctx.lineWidth=.8;ctx.strokeStyle=rgb(accentRGB,.28);
 const a=proj([timeX(first),0,0]),b=proj([timeX(last),0,0]);
 ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
 ctx.font="12px Archivo, sans-serif";ctx.fillStyle=secondaryInk;
 for(const year of axisYears()){
  const m=Math.max(first,Math.min(last,year*12)),q=proj([timeX(m),0,0]);
  ctx.beginPath();ctx.moveTo(q[0]-3*nx,q[1]-3*ny);ctx.lineTo(q[0]+5*nx,q[1]+5*ny);ctx.stroke();
  if(length>190||year===axisYears()[0]||year===axisYears().at(-1))ctx.fillText(year,q[0]+10*nx,q[1]+15*ny);
 }
 ctx.restore()
}
function draw(){
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);const proj=camera();pickGrid.clear();named=[];projected=[];
 ctx.font="13px "+getComputedStyle(document.body).fontFamily;
 // The rings share the radial publication-time scale of every thread.
 if(geometry==="tides")drawTimeSpine(proj);
 else for(const year of axisYears()){const m=Math.max(first,Math.min(last,year*12)),u=(m-first)/(last-first),r=.14+.86*u;ctx.beginPath();
  for(let j=0;j<=120;j++){const a=j*Math.PI/60,p=proj([r*Math.cos(a),r*Math.sin(a),elevation(u)]);if(j)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1])}
  ctx.strokeStyle=rgb(accentRGB,.2);ctx.lineWidth=.65;ctx.stroke();
  const p=proj([r*Math.cos(2.3-yaw),r*Math.sin(2.3-yaw),elevation(u)]);ctx.fillStyle=secondaryInk;if(W>600||year===Math.floor(first/12)||year===Math.floor(last/12))ctx.fillText(year,p[0]-12,p[1]+12)}
 const threshold=cut-first;const batch=new Map(),stars=new Map(),focused=selected>=0||doc>=0||pinned.size>0;
 const docset=doc>=0?new Set([...byText[doc]].filter(([,v])=>layer==="both"||(layer==="literal"?v[0]:v[1])).map(([i])=>i)):null;
 const peers=new Set();if(selected>=0&&layer!=="literal")for(const eid of C[selected].edges){const e=E[eid];if(inTime(S[e[2]][0]))peers.add(e[0]===selected?e[1]:e[0])}
 let visible=0;
 function pathBucket(key,col,width){if(!batch.has(key))batch.set(key,{path:new Path2D(),col,width});return batch.get(key).path}
 function spots(key,col){if(!stars.has(key))stars.set(key,{path:new Path2D(),col});return stars.get(key).path}
 function arc(path,x,y,r){path.moveTo(x+r,y);path.arc(x,y,r,0,Math.PI*2)}
 for(const i of rank){const v=series[i];if(!v.events.length||v.events[0].m>cut)continue;visible++;
 const c=C[i],isFocus=i===selected||pinned.has(i)||docset?.has(i),isPeer=peers.has(i),tier=isFocus?4:isPeer?3:v.docs>=34?2:v.docs>=5?1:0;
 const alpha=focused?(isFocus?(i===selected&&tracingSince!==null?.28:.95):isPeer?.25:.055):[.12,.21,.44][tier];
 const color=tones[c.tone], key=color.join()+":"+tier;
 let lastP=null,prevBand=-1;
 for(const p of v.trail){if(p[0]>cut)break;const q=proj([p[1],p[2],p[3]]);
  const band=Math.max(0,Math.min(4,Math.floor((q[2]+1)*2.5)));
  const trail=pathBucket(band+"/"+key,rgb(color,Math.min(1,alpha*(.54+.19*band))),(isFocus?2.4:isPeer?1.12:tier===2?.95:.64)*(.77+.10*band));
  if(lastP&&!p[4]){if(prevBand!==band)trail.moveTo(lastP[0],lastP[1]);trail.lineTo(q[0],q[1])}else trail.moveTo(q[0],q[1]);lastP=q;prevBand=band}
 let lastMark=null;
 for(const e of v.events){if(e.m>cut)break;const p=proj(e.xyz);lastMark=[...p,e.m];const mapped=e.n>0;
  const a=focused?(isFocus?1:isPeer?.54:.085):(mapped?(tier===2?.78:.61):.22);
  const r=((isFocus?2.4:mapped?1.02:.65)+Math.min(.95,Math.log1p(mapped?e.n:e.l)*.18))*(.96+.18*p[2]);
  const dots=spots(key+":"+mapped,rgb(color,a));arc(dots,p[0],p[1],r);
  registerPoint(p[0],p[1],i,e.m,isFocus?45:mapped?10:0);
 }
 if(lastMark)projected[i]=lastMark;
 }
 for(const [,s] of [...batch].reverse().sort(([a],[b])=>Number(a[0])-Number(b[0]))){ctx.strokeStyle=s.col;ctx.lineWidth=s.width;ctx.stroke(s.path)}
 for(const [key,s] of [...stars].reverse()){if(key.endsWith(":true")){ctx.fillStyle=s.col;ctx.fill(s.path)}else{ctx.strokeStyle=s.col;ctx.lineWidth=.7;ctx.stroke(s.path)}}
 function bridge(i,j,m,otherMonth,color,width,bend){
  const p=proj(position(i,m)),q=proj(position(j,otherMonth)),dx=q[0]-p[0],dy=q[1]-p[1];
  ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.quadraticCurveTo((p[0]+q[0])/2-dy*bend,(p[1]+q[1])/2+dx*bend,q[0],q[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 if(layer!=="literal"){
  ctx.setLineDash([4,3]);
  // Keep every dated relation addressable. The overview uses a faint stroke.
  for(let k=0;k<E.length;k++){const e=E[k],di=S[e[2]][0],m=T[di].month;if(m<0||m>cut||!okDoc(di))continue;
   const hot=selected>=0&&(e[0]===selected||e[1]===selected)||doc===di||pinned.has(e[0])&&pinned.has(e[1]);
   if(focused&&!hot)continue;
   bridge(e[0],e[1],m,m,hot?rgb(accentRGB,.68):rgb(accentRGB,.05),hot?1.15:.62,.15)
  }
 }
 ctx.setLineDash([]);
 if(selected>=0&&layer!=="literal"){
  ctx.setLineDash([1,3]);
  for(const link of D.cross){const [from,to]=link;if(to<0||!inTime(from)||!inTime(to)||T[from].month<0||T[to].month<0)continue;
   if((layer==="both"?full[selected].has(from)&&full[selected].has(to):full[selected].get(from)?.[1]&&full[selected].get(to)?.[1]))bridge(selected,selected,T[from].month,T[to].month,secondaryInk,1.5,-.32)}
 }
 ctx.setLineDash([]);
 if(doc>=0&&T[doc].month>=0&&inTime(doc))for(const i of docset){const q=proj(position(i,T[doc].month));ctx.beginPath();ctx.arc(q[0],q[1],3.1,0,Math.PI*2);ctx.strokeStyle=accent;ctx.stroke()}
 ctx.font='500 13px Archivo, Arial, sans-serif' ;
 const labels=[],limit=focused?Math.ceil(6*zoom):Math.ceil((W<600?5:14)*Math.max(1,zoom));
 drawCore(proj,labels);
 const priority=[selected,...pinned,...(peers.size?[...peers].sort((a,b)=>series[b].docs-series[a].docs):[]),...labelRank];
 const unique=new Set();for(const i of priority){if(i<0||i===centerId||unique.has(i))continue;unique.add(i);let p=projected[i];if(!p||labels.length>=limit)continue;
  if(!focused){const active=series[i].events.filter(e=>e.m<=cut&&e.n);if(active.length){const e=active[Math.floor((.28+.65*C[i].seed)*(active.length-1))];p=[...proj(e.xyz),e.m]}}
  if(focused&&i!==selected&&!pinned.has(i)&&!peers.has(i)&&!docset?.has(i))continue;
  const name=C[i].name;if(name.length>32&&i!==selected)continue;
  const x=p[0]+7,y=p[1]-5,width=ctx.measureText(name).width+6;
  if((x<6||x+width>W-4||y<18||y>H-22)||(x<110&&y<32)||(inspectorOpen&&W>720&&x>W-Math.min(320,W*.33)-60))continue;
  if(labels.some(b=>x<b[0]+b[2]&&x+width>b[0]&&Math.abs(y-b[1])<16))continue;
  labels.push([x,y,width]);named.push([x,y,width,i,p[3]]);
  ctx.lineWidth=4;ctx.strokeStyle=paper;ctx.strokeText(name,x,y);ctx.fillStyle=i===selected?accent:ink;ctx.fillText(name,x,y)
 }
 // At close scale the same geometry carries publication titles next to actual uses.
 if(zoom>1.28){
  const threads=selected>=0?[selected,...pinned]:rank.slice(0,18),used=new Set();let textLabels=0;
  ctx.font='italic 13px "Source Serif 4", Georgia, serif' ;
  for(const ci of threads){for(const [di,amount] of full[ci]){const t=T[di];if(used.has(di)||!inTime(di)||t.month<0||(layer!=="both"&&!amount[layer==="literal"?0:1])||(!amount[1]&&selected<0))continue;
    const q=proj(position(ci,t.month)),x=q[0]+7,y=q[1]+13;if(x<15||x>W-150||y<35||y>H-35||(inspectorOpen&&W>720&&x>W-Math.min(320,W*.33)-75))continue;
    const short=t.title.length>30?t.title.slice(0,29)+"…":t.title,tag=short+" · "+Math.floor(t.month/12),w=ctx.measureText(tag).width;
    if(x+w>W||labels.some(b=>x<b[0]+b[2]+5&&x+w>b[0]&&Math.abs(y-b[1])<22))continue;
    ctx.strokeStyle=paper;ctx.lineWidth=3;ctx.strokeText(tag,x,y);ctx.fillStyle=secondaryInk;ctx.fillText(tag,x,y);labels.push([x,y,w]);named.push([x,y,w,ci,t.month,di]);used.add(di);
    if(++textLabels>=Math.ceil(zoom*(W<600?2:5)))break
  }if(textLabels>=Math.ceil(zoom*(W<600?2:5)))break}
 }
 if(focusedEvidence&&inTime(focusedEvidence.di)&&T[focusedEvidence.di].month>=0){
  const q=proj(position(focusedEvidence.ci,T[focusedEvidence.di].month));ctx.beginPath();ctx.arc(q[0],q[1],6,0,Math.PI*2);ctx.strokeStyle=accent;ctx.lineWidth=1.9;ctx.stroke()
 }
 drawEnds(proj,labels);drawTrace(proj,performance.now());drawTug(proj);
 $("mapstatus").textContent=fmt(visible)+" active threads · "+(W<650?"Drag to turn":"Drag to rotate · Scroll to zoom")
}
function stop(){playing=false;clock=0;$("play").textContent="▶";$("play").setAttribute("aria-label","Play time lapse")}
function setCut(m,refresh=true){
 if(historyYear!==null&&historyYear>Math.floor(m/12))historyYear=null;
 cut=Math.min(last,Math.max(first,Math.round(m)));$("time").value=cut;$("cutdate").textContent=dateName(cut);$("time").setAttribute("aria-valuetext",dateName(cut));
 if(playing&&selected>=0&&tab==="uses"){const current=series[selected].events.filter(e=>e.m<=cut).pop();focusMonth=current?.m??null;filterDoc=-1}
 else if(focusMonth!==null&&focusMonth>cut)focusMonth=null;
 if(filterDoc>=0&&!inTime(filterDoc))filterDoc=-1;
 if(refresh){page=0;if(inspectorOpen)detail()}else if(inspectorOpen&&(!playing||nowPanelReady()))detail();requestDraw()
}
let lastPanel=0;function nowPanelReady(){if(performance.now()-lastPanel>500){lastPanel=performance.now();return true}return false}
function play(){if(openingSince!==null){finishOpening(false);return}if(playing){stop();return}if(cut>=last)setCut(selected>=0?(series[selected].events[0]?.m??first):first);playing=true;clock=0;$("play").textContent="Ⅱ";$("play").setAttribute("aria-label","Pause time lapse");requestDraw()}
function changeScope(){finishOpening();focusedEvidence=null;historyYear=null;relationPeer=null;scope=$("scope").value;layer=$("layer").value;filterDoc=-1;page=0;
 if(doc>=0&&!okDoc(doc))clearFocus();rebuild();if(inspectorOpen)detail()}
function openPanel(){setSpin(false);$("detail").scrollTop=0;inspectorOpen=true;$("detail").hidden=false;$("intro").classList.add("compact");requestDraw()}
function clearFocus(){tracingSince=null;focusMonth=null;selected=-1;doc=-1;focusedEvidence=null;filterDoc=-1;inspectorOpen=false;page=0;$("detail").hidden=true;$("intro").classList.remove("compact");requestDraw()}
function closeSearch(){$("hits").hidden=true}
let historyYear=null,relationPeer=null;
function chooseConcept(ci,di=-1,atMonth=null){
 finishOpening();historyYear=null;relationPeer=null;tracingSince=reducedMotion.matches?null:performance.now();
 focusMonth=atMonth;
 stop();selected=ci;doc=-1;tab=di>=0?"uses":"history";page=0;filterDoc=di;focusedEvidence=di>=0?{ci,di}:null;
 if(di>=0&&T[di].month<0)undated=true;
 let earliest=series[ci].events[0]?.m;if(earliest!==undefined&&earliest>cut)setCut(earliest,false);
 closeSearch();$("query").value="";openPanel();detail()
}
function chooseText(di){
 finishOpening();tracingSince=null;historyYear=null;relationPeer=null;
 focusMonth=null;
 stop();if(!okDoc(di)){scope="all";$("scope").value="all";rebuild()}
 if(T[di].month>cut)setCut(T[di].month,false);if(T[di].month<0)undated=true;
 doc=di;selected=-1;filterDoc=-1;focusedEvidence=null;tab="text";page=0;closeSearch();$("query").value="";openPanel();detail()
}
function search(){
 const term=$("query").value.trim().toLowerCase(),box=$("hits");box.replaceChildren();
 const firstC=rank.filter(i=>term?C[i].find.includes(term):C[i].kind==="concept").sort((a,b)=>(C[b].name.toLowerCase()===term)-(C[a].name.toLowerCase()===term)||(C[b].name.toLowerCase().startsWith(term))-(C[a].name.toLowerCase().startsWith(term))).slice(0,term?24:8);
 const texts=term?T.map((t,i)=>[t,i]).filter(([t])=>t.title.toLowerCase().includes(term)).sort(([a],[b])=>(b.title.toLowerCase()===term)-(a.title.toLowerCase()===term)).slice(0,12):[];
 for(const i of firstC){const b=button("",()=>chooseConcept(i),"hit");b.append(node("span",C[i].name),node("small",C[i].kind));box.append(b)}
 for(const [t,i] of texts){const b=button("",()=>chooseText(i),"hit");b.append(node("span",t.title),node("small","Text"));box.append(b)}
 if(!box.childElementCount)box.append(node("small","No matching entry or title."));box.hidden=false
}
function titleLine(box,title,kind){const close=button("×",returnToArchive,"close");close.setAttribute("aria-label","Return to all concepts");box.append(close,button("← All concepts",returnToArchive,"backlink"),node("div",kind,"kicker"),node("h2",title))}
function tabs(box,options){const row=node("div",undefined,"tabbar");for(const [key,label] of options){const b=button(label,()=>{tab=key;historyYear=null;relationPeer=null;page=0;filterDoc=-1;detail();$("detail").scrollTop=0},"");b.setAttribute("aria-pressed",String(tab===key));row.append(b)}box.append(row)}
function article(box,di,s,label){
 const t=T[di],part=node("article",undefined,"card");part.append(node("div",(t.date||"Undated")+" · "+label,"minor"));
 part.append(button(t.title,()=>chooseText(di),"titlebtn"));
 const raw=t.p[s[1]],chars=Array.from(raw),pad=145;let quote;
 if(label.startsWith("Wording")){quote=(s[2]>pad?"…":"")+chars.slice(Math.max(0,s[2]-pad),Math.min(chars.length,s[3]+pad)).join("")+(chars.length>s[3]+pad?"…":"")}
 else quote=rawSpan(s);
 part.append(node("blockquote",quote));const link=node("a","Read ¶"+(s[1]+1)+" ↗","source");link.href=urlAt(di,s[1]);link.target="_blank";link.rel="noopener";part.append(link);
 if(selected>=0&&t.month>=0)part.append(button("Locate mark",()=>{focusedEvidence={ci:selected,di};tab="uses";historyYear=null;focusMonth=T[di].month;filterDoc=di;page=0;detail();$("detail").scrollTop=0;requestDraw()}));
 box.append(part)
}
function paged(box,items,render,max=8){
 for(const item of items.slice(page*max,(page+1)*max))render(item);
 if(items.length>max){const bar=node("div");if(page>0)bar.append(button("Previous",()=>{page--;detail()}));bar.append(node("small", (page+1)+" / "+Math.ceil(items.length/max)));if((page+1)*max<items.length)bar.append(button("Next",()=>{page++;detail()}));box.append(bar)}
 if(!items.length)box.append(node("p","No evidence in this selection.","muted"))
}
function textOrder(a,b){return (T[a].month<0?1e7:T[a].month)-(T[b].month<0?1e7:T[b].month)||T[a].slug.localeCompare(T[b].slug)}
function pinButtons(){const box=$("pins");box.replaceChildren();for(const i of pinned){const b=button(C[i].name+" ×",()=>{pinned.delete(i);pinButtons();detail();requestDraw()},"");b.setAttribute("aria-label","Unpin "+C[i].name);box.append(b)}box.hidden=!pinned.size}
function goToMark(m){tab="uses";historyYear=null;stop();filterDoc=-1;focusMonth=m;const di=[...full[selected]].find(([di,v])=>okDoc(di)&&T[di].month===m&&(layer==="both"||v[layer==="literal"?0:1]));focusedEvidence=di?{ci:selected,di:di[0]}:null;setCut(m)}
function historyPanel(box, docs, seq) {
 const c=C[selected], tint=rgb(tones[c.tone]);
 const view=node("section",undefined,"history");
 view.style.setProperty("--thread",tint);
 box.append(view);
 const years=new Map();
 let hits=0;
 for(const di of docs){
  hits+=full[selected].get(di)[layer==="mapped"?1:0];
  if(T[di].month<0)continue;
  const year=Math.floor(T[di].month/12);
  years.set(year,(years.get(year)||0)+1);
 }
 const ties=layer==="literal"?[]:c.edges.map(id=>E[id]).filter(e=>inTime(S[e[2]][0]));
 const peers=new Map();
 for(const e of ties){
  const other=e[0]===selected?e[1]:e[0];
  if(other!==selected)peers.set(other,(peers.get(other)||0)+1);
 }
 const metrics=node("dl",undefined,"metrics");
 for(const [number,label] of [[docs.length,"texts"],[hits,layer==="mapped"?"mapped records":"wording hits"],[peers.size,"linked entries"]]){
  const cell=node("div");cell.append(node("dt",label),node("dd",fmt(number)));metrics.append(cell)
 }
 view.append(metrics);
 if(geometry==="tides"){
  const e=series[selected].byMonth.get(focusMonth)??seq.filter(event=>event.m<=cut).at(-1);
  if(e){
   const window=node("details",undefined,"window-evidence");
   const range=dateName(Math.max(first,e.m-11))+" – "+dateName(e.m);
   const heading=node("summary");
   heading.append(node("span",range),node("strong",e.windowCount+" of "+e.published+" texts · "+fmt(Math.round(100*e.windowCount/e.published))+"%"));
   window.append(heading);
   window.ontoggle=()=>{
    if(!window.open||window.childElementCount>1)return;
    window.append(node("p",e.windowLocated+" of these "+e.windowCount+" texts have positions on the archive’s similarity map.","minor"));
    for(const mark of seq.filter(row=>row.m>=e.m-11&&row.m<=e.m)){
     for(const di of mark.texts)window.append(button((T[di].date||dateName(mark.m))+" · "+T[di].title,()=>chooseConcept(selected,di,mark.m),"window-text"))
    }
   };
   view.append(window)
  }
 }
 if(seq.length>1)view.append(button("Trace thread",()=>{tracingSince=performance.now();requestDraw()},"trace-button"));
 if(years.size){
  const firstYear=Math.floor(first/12),lastYear=Math.floor(cut/12),peak=Math.max(...years.values());
  const chart=node("div",undefined,"year-bars");chart.setAttribute("role","group");chart.setAttribute("aria-label","Distinct texts by year");
  const info=node("div",undefined,"year-info");
  const peakYears=[...years].filter(([,count])=>count===peak).map(([year])=>year).sort((a,b)=>a-b);
  info.textContent=peak+" "+(peak===1?"text":"texts")+" at peak · "+peakYears.join(", ");
  for(let year=firstYear;year<=lastYear;year++){
   const count=years.get(year)||0;
   const label=year+" · "+count+(count===1?" text":" texts");
   const bar=button("",()=>{historyYear=year;focusMonth=null;filterDoc=-1;tab="uses";page=0;detail();$("detail").scrollTop=0},"year-bar");
   bar.title=label;bar.setAttribute("aria-label",label);bar.disabled=count===0;
   bar.style.setProperty("--bar",count?Math.max(5,100*count/peak)+"%":"0%");
   bar.onmouseenter=bar.onfocus=()=>{info.textContent=label};bar.append(node("i"));chart.append(bar)
  }
  const scale=node("div",undefined,"year-scale");scale.append(node("span",String(firstYear)),node("span",String(lastYear)));
  view.append(node("h3","Texts per year"),chart,scale,info)
 }
 const spanForMonth=m=>{
  const mapped=c.mapped.filter(([sid])=>T[S[sid][0]].month===m&&inTime(S[sid][0]));
  const entry=mapped.find(([,r])=>/defin|revis|coins|sets aside/i.test(r))||mapped[0];
  if(entry&&layer!=="literal")return [S[entry[0]],entry[1]];
  const edge=ties.find(e=>T[S[e[2]][0]].month===m);
  if(edge&&layer!=="literal")return [S[edge[2]],C[edge[0]].name+" "+edge[3]+" "+C[edge[1]].name];
  const literal=c.literal.find(s=>T[s[0]].month===m&&inTime(s[0]));
  return literal&&layer!=="mapped"?[literal,"Wording · "+rawSpan(literal)]:null
 };
 const marks=seq.filter(e=>e.m<=cut);
 const range=node("div",undefined,"focus-range");
 for(const [caption,e] of [["Earliest mark",marks[0]],["Latest mark",marks.at(-1)]]){
  if(!e)continue;
  const b=button("",()=>goToMark(e.m),"");b.setAttribute("aria-label",caption);b.append(node("small",caption),node("strong",dateName(e.m)));range.append(b)
 }
 view.append(range);
 if(peers.size){
  view.append(node("h3","Direct relationships"));
  const row=node("div",undefined,"neighbor-list");
  for(const [other,n] of [...peers].sort((a,b)=>b[1]-a[1]||C[a[0]].name.localeCompare(C[b[0]].name)).slice(0,4)){
   const b=button(C[other].name+" · "+n,()=>{relationPeer=other;tab="ties";page=0;detail();$("detail").scrollTop=0},"neighbor");b.title="Read the relationship evidence for "+C[other].name;row.append(b)
  }
  view.append(row)
 }
 const dated=ties.filter(e=>T[S[e[2]][0]].month>=0).sort((a,b)=>textOrder(S[a[2]][0],S[b[2]][0]));
 if(dated.length>1){
  const yearsWithLinks=new Set(dated.map(e=>Math.floor(T[S[e[2]][0]].month/12)));
  if(yearsWithLinks.size>1){
   view.append(node("h3","Relationships across the years"));
   const samples=[dated[0],dated[Math.floor((dated.length-1)/2)],dated.at(-1)];
   const used=new Set();
   for(const edge of samples){
    const span=S[edge[2]],di=span[0];
    if(used.has(di))continue;
    used.add(di);
    const entry=node("details",undefined,"relation-year");
    const heading=node("summary");heading.append(node("small",T[di].date+" · "),node("span",C[edge[0]].name+" "+edge[3]+" "+C[edge[1]].name));entry.append(heading);
    entry.ontoggle=()=>{if(entry.open&&!entry.querySelector("article"))article(entry,di,span,edge[4])};view.append(entry)
   }
  }
 }
 const seen=new Set();
 function excerpt(s,role,caption){
  if(!s||seen.has(s.join(",")))return;
  seen.add(s.join(","));view.append(node("h3",caption));article(view,s[0],s,role)
 }
 if(focusMonth!==null){const chosen=spanForMonth(focusMonth);if(chosen)excerpt(...chosen,"Selected mark · "+dateName(focusMonth))}
 if(c.definition!=null&&layer!=="literal"&&inTime(S[c.definition][0]))excerpt(S[c.definition],"Recorded definition","Definition in the text");
 if(marks.length){
  const early=spanForMonth(marks[0].m);if(early)excerpt(...early,"Earliest dated evidence");
  const revision=c.mapped.find(([sid,r])=>/revis|sets aside/i.test(r)&&inTime(S[sid][0])&&!seen.has(S[sid].join(",")));
  if(revision&&layer!=="literal")excerpt(S[revision[0]],revision[1],"A change in use");
  const late=spanForMonth(marks.at(-1).m);if(late)excerpt(...late,"Latest dated evidence")
 } else if(!seen.size&&docs.length){
  const undatedEntry=spanForMonth(-1);if(undatedEntry)excerpt(...undatedEntry,"Undated evidence")
 }
}

function conceptPanel(box){
 const c=C[selected],allDocs=[...full[selected]].filter(([di,v])=>okDoc(di)&&(layer==="both"||v[layer==="literal"?0:1]>0)).map(([di])=>di),docs=allDocs.filter(inTime).sort(textOrder);
 const seq=series[selected].events;titleLine(box,c.name,c.kind);
 const sections=[["history","History"],["uses","Passages"],["ties","Concept links"],["returns","Text returns"]];
 if(selected!==centerId&&c.edges.some(id=>E[id][0]===centerId||E[id][1]===centerId))sections.push(["axis","With The Center"]);
 tabs(box,sections);
 const keep=button(pinned.has(selected)?"Unpin thread":"Pin thread",()=>{if(pinned.has(selected))pinned.delete(selected);else pinned.add(selected);pinButtons();detail()});box.append(keep);
 if(pinned.size>1||pinned.size===1&&!pinned.has(selected)){const shared=docs.filter(di=>[...pinned].every(i=>{const v=full[i].get(di);return v&&(layer==="both"||v[layer==="literal"?0:1])}));box.append(node("div",shared.length+" texts shared with all pinned threads","minor"));if(shared.length){const choose=node("select");choose.setAttribute("aria-label","Open a shared text");const start=node("option","Browse shared texts…");start.value="";choose.append(start);for(const di of shared){const opt=node("option",(T[di].date||"Undated")+" · "+T[di].title);opt.value=di;choose.append(opt)}choose.onchange=()=>{if(choose.value!=="")chooseText(Number(choose.value))};box.append(choose)}}
 const nUndated=allDocs.filter(di=>T[di].month<0).length;
 if(tab==="history"){
  historyPanel(box,docs,seq);
  if(nUndated)box.append(button((undated?"Hide":"Include")+" undated ("+nUndated+")",()=>{undated=!undated;detail()}));
  return
 }
 box.append(node("p",fmt(docs.length)+" texts in view"+(seq.length?" · "+dateName(seq[0].m)+" onward":""),"minor"));
 if(seq.length){
  const endpoints=node("div",undefined,"focus-range");
  for(const [caption,e] of [["Earliest mark",seq[0]],["Latest mark",seq[seq.length-1]]]){
   const b=button("",()=>goToMark(e.m),"");b.setAttribute("aria-label",caption);b.append(node("small",caption),node("strong",dateName(e.m)));endpoints.append(b)
  }
  box.append(endpoints);
  const row=node("div");row.append(button("‹ Earlier",()=>{const q=seq.filter(e=>e.m<(focusMonth??cut)).pop();if(q)goToMark(q.m)}),button("Later ›",()=>{const q=seq.find(e=>e.m>(focusMonth??cut));if(q)goToMark(q.m)}));box.append(row)
 }
 if(selected===centerId)box.append(node("p",centerNeighbors().size+" directly linked entries in the current date and corpus selection.","minor"));
 if(nUndated){const b=button((undated?"Hide":"Include")+" undated ("+nUndated+")",()=>{undated=!undated;page=0;detail()});box.append(b)}
 if(tab==="uses"){
  if(historyYear!==null)box.append(node("div","Texts from "+historyYear,"yearmark"),button("Show all years",()=>{historyYear=null;filterDoc=-1;page=0;detail()}));
  if(focusMonth!==null){box.append(node("div","Selected mark · "+dateName(focusMonth),"yearmark"),button("Show all dates",()=>{focusMonth=null;filterDoc=-1;page=0;detail()}))}
  const options=node("select");options.setAttribute("aria-label","Filter passages by text");const any=node("option","All texts in view");any.value="-1";options.append(any);
  for(const di of docs.filter(di=>(historyYear===null||Math.floor(T[di].month/12)===historyYear)&&(focusMonth===null||T[di].month===focusMonth))){const o=node("option",(T[di].date||"Undated")+" · "+T[di].title);o.value=di;options.append(o)}options.value=filterDoc;options.onchange=()=>{filterDoc=Number(options.value);page=0;focusedEvidence=filterDoc>=0?{ci:selected,di:filterDoc}:null;detail();requestDraw()};box.append(options);
  const entries=[],seen=new Set();function add(s,role){if(!inTime(s[0])||(historyYear!==null&&Math.floor(T[s[0]].month/12)!==historyYear)||(focusMonth!==null&&T[s[0]].month!==focusMonth)||(filterDoc>=0&&s[0]!==filterDoc))return;const k=s.join()+role;if(!seen.has(k)){seen.add(k);entries.push([s,role])}}
  if(layer!=="literal"){for(const [sid,r,v] of c.mapped)add(S[sid],r+(v?" · "+v:""));for(const eid of c.edges){const e=E[eid];add(S[e[2]],C[e[0]].name+" "+e[3]+" "+C[e[1]].name)}}
  if(layer!=="mapped")for(const h of c.literal)add(h,"Wording · "+rawSpan(h));
  entries.sort(([a],[b])=>textOrder(a[0],b[0])||a[1]-b[1]||a[2]-b[2]);box.append(node("h3",fmt(entries.length)+" passage records"));paged(box,entries,([s,role])=>article(box,s[0],s,role))
 }else if(tab==="ties"||tab==="axis"){
  const ties=c.edges.map(k=>E[k]).filter(e=>inTime(S[e[2]][0])&&(relationPeer===null||e[0]===relationPeer||e[1]===relationPeer)&&(tab!=="axis"||e[0]===centerId||e[1]===centerId)).sort((a,b)=>textOrder(S[a[2]][0],S[b[2]][0]));
  if(relationPeer!==null)box.append(button("Show all connections",()=>{relationPeer=null;page=0;detail()}));
  box.append(node("p","Each connection has a cited passage. Follow a neighbor to change the highlighted thread.","minor"));
  paged(box,ties,e=>{const other=e[0]===selected?e[1]:e[0];const row=node("div");row.append(node("h3",C[e[0]].name+" "+e[3]+" "+C[e[1]].name),button("Follow "+C[other].name,()=>chooseConcept(other)));box.append(row);article(box,S[e[2]][0],S[e[2]],e[4]+(e[5]?" · "+e[5]:""))},5)
 }else{
  const set=new Set(docs);const returns=D.cross.filter(([a,b])=>b>=0&&set.has(a)&&set.has(b));box.append(node("p","A return joins two texts on this thread when the map records a reference from one to the other. Dotted arcs locate dated returns.","minor"));paged(box,returns,c=>citationCard(box,c),5)
 }
}
function citationCard(box,c){
 const [from,to,slug,kind,sid]=c;
 const row=node("div",undefined,"card");row.append(button(T[from].title,()=>chooseText(from),"linkbtn"),node("span"," "+kind+" ","minor"));
 if(to>=0){row.append(button(T[to].title,()=>chooseText(to),"linkbtn"))}else{const a=node("a",slug.split("-").join(" "),"source");a.href="https://center.study/post/"+encodeURIComponent(slug);a.target="_blank";a.rel="noopener";row.append(a)}
 box.append(row);article(box,S[sid][0],S[sid],"Source of the reference")
}
function textPanel(box){
 const t=T[doc];titleLine(box,t.title,"Text");box.append(node("p",[t.date||"Undated",t.source,t.author].join(" · "),"minor"));const related=[...byText[doc]].filter(([,v])=>layer==="both"||v[layer==="literal"?0:1]).sort((a,b)=>b[1][1]-a[1][1]||b[1][0]-a[1][0]);
 tabs(box,[["text","Concepts"],["citations","References"]]);if(tab==="text"){
  box.append(node("div",fmt(related.length)+" entries in this text. Choose a thread to read it here.","minor"));paged(box,related,([i,n])=>{const a=node("div",undefined,"card");a.append(button(C[i].name,()=>chooseConcept(i,doc),"titlebtn"),node("div",fmt(n[0])+" wording hits · "+fmt(n[1])+" mapped records","minor"));box.append(a)},15)
 }else{
  const incoming=citesIn[doc].filter(c=>inTime(c[0])),outgoing=citesOut[doc].filter(c=>c[1]<0||inTime(c[1]));box.append(node("p",outgoing.length+" outgoing · "+incoming.length+" incoming in this time window.","minor"));paged(box,[...outgoing,...incoming],c=>citationCard(box,c),5)
 }
}
function detail(){if(!inspectorOpen)return;const box=$("detail"),scroll=box.scrollTop;box.replaceChildren();if(selected>=0)conceptPanel(box);else if(doc>=0)textPanel(box);box.scrollTop=scroll;requestDraw()}
const pointers=new Map();let dragged=false,pinch=0;
function loc(ev){const r=canvas.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top]}
function pointAt(x,y){if(coreHit&&(Math.hypot(x-coreHit.x,y-coreHit.y)<9||(x>coreHit.x+10&&x<coreHit.x+15+coreHit.w&&y>coreHit.y-22&&y<coreHit.y-3)))return [x,y,centerId,null,0];
 const label=named.find(n=>x>=n[0]-2&&x<=n[0]+n[2]&&Math.abs(y-n[1]+4)<9);return label?[x,y,label[3],label[4],0,label[5]]:pick(x,y)}
function zoomBy(f,x=cx,y=cy){const old=zoom;zoom=Math.min(5.6,Math.max(.47,zoom*f));const k=zoom/old;panX+=(x-cx)*(1-k);panY+=(y-cy)*(1-k);requestDraw()}
function reset(){panX=0;panY=0;zoom=1;applyAngle("orbit")}
canvas.onpointerdown=e=>{const [x,y]=loc(e);setSpin(false);
 const h=handleAt(x,y);if(h&&!pointers.size){stop();tug={...h,sx:x,sy:y,x,y,index:h.k,moved:false}}else if(pointers.size)tug=null;
 pointers.set(e.pointerId,{x,y,sx:x,sy:y});canvas.setPointerCapture(e.pointerId);if(pointers.size===1)dragged=false;else{dragged=true;const [a,b]=[...pointers.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}$("hover").hidden=true};
canvas.onpointermove=e=>{const [x,y]=loc(e),p=pointers.get(e.pointerId);if(!p){const edge=handleAt(x,y);if(edge){const tip=$("hover");tip.textContent=C[edge.ci].name+" · pull to trace";tip.style.left=Math.max(3,Math.min(W-175,x+11))+"px";tip.style.top=Math.max(4,y-30)+"px";tip.hidden=false;canvas.style.cursor="grab";return}const h=pointAt(x,y);if(h){const tip=$("hover");tip.textContent=C[h[2]].name+(h[3]===null?" · explore axis":" · "+dateName(h[3]));tip.style.left=Math.max(2,Math.min(W-164,x+12))+"px";tip.style.top=Math.max(3,y-29)+"px";tip.hidden=false;canvas.style.cursor="pointer"}else{$("hover").hidden=true;canvas.style.cursor="grab"}return}
 const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;if(tug){tugUpdate(x,y);return}
 if(pointers.size>1){const [a,b]=[...pointers.values()];const dist=Math.hypot(a.x-b.x,a.y-b.y);if(pinch>0&&dist>0)zoomBy(dist/pinch,(a.x+b.x)/2,(a.y+b.y)/2);panX+=dx/2;panY+=dy/2;pinch=dist;dragged=true}
 else if(dragged||Math.abs(x-p.sx)+Math.abs(y-p.sy)>4){dragged=true;if(e.shiftKey){panX+=dx;panY+=dy}else{$("angle").value="free";yaw+=dx*.008;tilt+=dy*.008}requestDraw()}
};
canvas.onpointerup=e=>{const [x,y]=loc(e);pointers.delete(e.pointerId);if(tug){const held=tug;tug=null;$("hover").hidden=true;const m=series[held.ci].events[held.index].m;chooseConcept(held.ci,-1,m);requestDraw();return}
 if(!dragged&&!pointers.size){const h=pointAt(x,y);if(!h&&inspectorOpen){returnToArchive();return}if(h){const ci=h[2],m=h[3];if(m===null){chooseConcept(ci);return}if(h[5]!==undefined){chooseConcept(ci,h[5],m);return}chooseConcept(ci,-1,m);const ds=[...full[ci]].filter(([di,v])=>T[di].month===m&&okDoc(di)&&(layer==="both"||v[layer==="literal"?0:1]));if(ds.length===1){filterDoc=ds[0][0];focusedEvidence={ci,di:filterDoc};detail()}else if(ds.length){focusedEvidence={ci,di:ds[0][0]};requestDraw()}}}
};canvas.onpointercancel=e=>{pointers.delete(e.pointerId);tug=null;dragged=true;$("hover").hidden=true;requestDraw()};canvas.onpointerleave=()=>{$("hover").hidden=true};
canvas.addEventListener("wheel",e=>{e.preventDefault();zoomBy(Math.exp(-.0014*e.deltaY),...loc(e))},{passive:false});
canvas.onkeydown=e=>{const dir={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]}[e.key];if(dir){e.preventDefault();setSpin(false);$("angle").value="free";yaw+=dir[0];tilt+=dir[1];requestDraw()}else if(e.key==="+"||e.key==="=")zoomBy(1.2);else if(e.key==="-")zoomBy(1/1.2);else if(e.key===" "){e.preventDefault();play()}};
$("opening-control").onclick=()=>openingSince!==null?finishOpening():startOpening();
document.addEventListener("pointerdown",e=>{if(openingSince!==null&&!e.target.closest("#opening-control,#play,#time,canvas"))finishOpening()},true);
$("query").oninput=search;$("query").onfocus=()=>{if(C)search()};$("query").onkeydown=e=>{if(e.key==="Escape"){closeSearch();$("query").blur()}if(e.key==="ArrowDown"){$("hits").querySelector("button")?.focus();e.preventDefault()}if(e.key==="Enter"){$("hits").querySelector("button")?.click()}};
document.addEventListener("pointerdown",e=>{if(!e.target.closest(".searchbox"))closeSearch()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("guide").open){returnToArchive()}});
$("home").onclick=returnToArchive;$("core").onclick=()=>{if(centerId>=0)chooseConcept(centerId)};
$("geometry").onchange=setGeometry;
$("angle").onchange=()=>applyAngle($("angle").value);$("spin").onclick=()=>setSpin(!spinning);
$("more").onclick=()=>zoomBy(1.28);$("less").onclick=()=>zoomBy(1/1.28);$("reset").onclick=reset;$("help").onclick=()=>{$("guide").showModal()};$("dismiss").onclick=()=>$("guide").close();
$("time").oninput=()=>{finishOpening(false);stop();setCut(Number($("time").value))};$("play").onclick=play;$("scope").onchange=changeScope;$("layer").onchange=changeScope;
function axisYears(){const years=[Math.floor(first/12)];for(let y=Math.ceil((years[0]+1)/5)*5;y<Math.floor(last/12)-1;y+=5)years.push(y);if(years[0]!==Math.floor(last/12))years.push(Math.floor(last/12));return years}
async function main(){
 matchReadingMode();
 const bytes=Uint8Array.from(atob($("packed").textContent.trim()),c=>c.charCodeAt(0));D=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
 C=D.concepts;T=D.docs;S=D.spans;E=D.edges;const dates=T.map(t=>t.month).filter(d=>d>=0);first=Math.min(...dates);last=Math.max(...dates);cut=last;
 $("time").min=first;$("time").max=last;$("time").value=last;$("cutdate").textContent=dateName(last);$("time").setAttribute("aria-valuetext",dateName(last));
 document.querySelector("#intro .kicker").textContent=Math.floor(first/12)+" — "+Math.floor(last/12);for(const y of axisYears())$("ticks").append(node("span",String(y)));
 await Promise.all([document.fonts.load('14px Archivo'),document.fonts.load('14px "Source Serif 4"')]);
 initIndexes();rebuild();$("scopeNote").textContent=fmt(C.length)+" catalog entries in "+T.length+" texts. "+(T.length-dates.length)+" undated texts remain searchable and available from each thread. Coarse dates retain their source labels; a year-only or season-only date is placed at January for plotting. Wording matches whole tokens, ignoring case and spacing. Bibliographic references, citations and reviewed concepts retain their source wording.";
 $("loading").hidden=true;new ResizeObserver(size).observe(canvas);size();publicationOrder=T.map((_,i)=>i).filter(i=>T[i].month>=0).sort(textOrder);
 if(!reducedMotion.matches)startOpening();
 document.body.dataset.ready="true";
}
main().catch(err=>{$("loading").textContent="The archive could not open in this browser. Open the HTML in a current browser.";console.error(err)});
