"use strict";
const $=id=>document.getElementById(id), canvas=$("canvas"), ctx=canvas.getContext("2d");
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(label,fn,cls="pill")=>{const b=node("button",label,cls);b.type="button";b.onclick=fn;return b};
const months="Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const dateName=m=>months[m%12]+" "+Math.floor(m/12), fmt=n=>n.toLocaleString("en-US");
const colors=[[124,217,207],[128,189,224],[168,163,228],[214,148,169],[231,178,121],[197,196,148],[100,199,184],[137,200,218]];
const rgb=(c,a=1)=>"rgba("+c.join(",")+","+a+")";
let D,C,T,S,E,first,last,cut,full,byText,citesIn,citesOut,series=[],counts=[],rank=[],scope="all",layer="both";
const pinned=new Set();let panX=0,panY=0;
let focusMonth=null,selected=-1,doc=-1,tab="uses",page=0,filterDoc=-1,undated=false,inspectorOpen=false;
let yaw=-.50,tilt=.86,roll=-.17,zoom=1,W=1,H=1,cx,cy,scale,ratio,dirty=true,frame=0,playing=false,clock=0;
let labelRank=[];let projected=[],pickGrid=new Map(),named=[],hit=null,sourceFocus=-1,focusedEvidence=null;
const okDoc=i=>scope==="all"||T[i].katz;
const inTime=i=>okDoc(i)&&(T[i].month<0?undated:T[i].month<=cut);
const labelFor=(c)=>C[c].name;
function rawSpan(s){return Array.from(T[s[0]].p[s[1]]).slice(s[2],s[3]).join("")}
function urlAt(i,p){return "https://center.study/post/"+encodeURIComponent(T[i].slug)+"#p-"+(p+1)}
function addSet(map,k,v){if(!map.has(k))map.set(k,new Set());map.get(k).add(v)}
function initIndexes(){
  byText=T.map(()=>new Map());full=C.map(()=>new Map());counts=C.map(()=>[0,0]);citesIn=T.map(()=>[]);citesOut=T.map(()=>[]);
  function increase(ci,di,kind,n=1){let m=full[ci].get(di);if(!m){m=[0,0];full[ci].set(di,m);byText[di].set(ci,m)}m[kind]+=n;counts[ci][kind]+=n}
  C.forEach((c,i)=>{for(const [d] of c.literal)increase(i,d,0);for(const [sid] of c.mapped)increase(i,S[sid][0],1);
    for(const e of c.edges)increase(i,S[E[e][2]][0],1);
    c.tint=colors[Math.floor((((c.angle/Math.PI/2+1.5)%1)*colors.length))%colors.length];
    c.find=[c.name,...c.aliases].join(" ").toLowerCase()});
  labelRank=C.map((_,i)=>i).filter(i=>C[i].kind==="concept").sort((a,b)=>counts[b][1]-counts[a][1]);
 for(const link of D.cross){citesOut[link[0]].push(link);if(link[1]>=0)citesIn[link[1]].push(link)}
}
function position(i,m){
 const c=C[i],u=Math.max(0,Math.min(1,(m-first)/(last-first))),r=.055+.945*u;
 const angle=c.angle+(c.seed-.5)*.76+5.48*u+.16*Math.sin(6.5*u+c.seed*4.7);
 return [r*Math.cos(angle),r*Math.sin(angle),r*(.11*Math.sin(c.seed*6.28+1.4*u)+.056*Math.sin(2*angle+u))+.11*(u-.5)];
}
function rebuild(){
 series=C.map((c,i)=>{const times=new Map();let docs=0;
  for(const [di,amount] of full[i]){if(!okDoc(di)||T[di].month<0)continue;const l=layer==="mapped"?0:amount[0],m=layer==="literal"?0:amount[1];if(!l&&!m)continue;
   docs++;const t=T[di].month;let row=times.get(t);if(!row){row={m:t,l:0,n:0};times.set(t,row)}row.l+=l;row.n+=m}
  const events=[...times.values()].sort((a,b)=>a.m-b.m),trail=[];let prev=null;
  for(const e of events){if(prev!==null){for(let k=prev+5;k<e.m;k+=5)trail.push([k,...position(i,k)])}e.xyz=position(i,e.m);trail.push([e.m,...e.xyz]);prev=e.m}
  return {events,trail,docs}});
 rank=C.map((_,i)=>i).sort((a,b)=>series[b].docs-series[a].docs||C[a].id.localeCompare(C[b].id));
 requestDraw()
}
function camera(){
 const narrow=W<=720,open=inspectorOpen&&!narrow;
 cx=(open?(W-Math.min(320,W*.33)-38)*.50:W*.51)+panX;
 cy=H*(narrow?(inspectorOpen?.43:.57):.53)+panY;
 scale=Math.min((open?W-Math.min(320,W*.33)-62:W)*.445,H*(narrow?.62:.61))*zoom;
 const a=Math.cos(yaw),b=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),cr=Math.cos(roll),sr=Math.sin(roll);
 return ([x,y,z])=>{let u=x*a-y*b,v=x*b+y*a;let h=v*ct-z*st,depth=v*st+z*ct,p=1/(1-.12*depth);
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
function requestDraw(){dirty=true;if(!frame)frame=requestAnimationFrame(render)}
function render(now){frame=0;
 if(playing){if(clock&&now-clock>=120/Number($("speed").value)){const step=Math.max(1,Math.floor((now-clock)*Number($("speed").value)/120));setCut(Math.min(last,cut+step),false);clock=now;if(cut>=last)stop()}else if(!clock)clock=now}
 if(dirty){dirty=false;draw()}if(playing&&!frame)frame=requestAnimationFrame(render)
}
function draw(){
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);const proj=camera();pickGrid.clear();named=[];projected=[];
 const night="#91a9b6";ctx.font="10px "+getComputedStyle(document.body).fontFamily;
 // The rings share the radial publication-time scale of every thread.
 for(const year of axisYears()){const m=Math.max(first,Math.min(last,year*12)),u=(m-first)/(last-first),r=.055+.945*u;ctx.beginPath();
  for(let j=0;j<=120;j++){const a=j*Math.PI/60,p=proj([r*Math.cos(a),r*Math.sin(a),.11*(u-.5)]);if(j)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1])}
  ctx.strokeStyle="rgba(137,164,186,.13)";ctx.lineWidth=.65;ctx.stroke();
  const p=proj([r*Math.cos(2.3-yaw),r*Math.sin(2.3-yaw),.11*(u-.5)]);ctx.fillStyle="rgba(162,181,194,.65)";if(W>600||year===Math.floor(first/12)||year===Math.floor(last/12))ctx.fillText(year,p[0]-12,p[1]+12)}
 const threshold=cut-first;const batch=new Map(),stars=new Map(),focused=selected>=0||doc>=0||pinned.size>0;
 const docset=doc>=0?new Set([...byText[doc]].filter(([,v])=>layer==="both"||(layer==="literal"?v[0]:v[1])).map(([i])=>i)):null;
 const peers=new Set();if(selected>=0&&layer!=="literal")for(const eid of C[selected].edges){const e=E[eid];if(inTime(S[e[2]][0]))peers.add(e[0]===selected?e[1]:e[0])}
 let visible=0;
 function pathBucket(key,col,width){if(!batch.has(key))batch.set(key,{path:new Path2D(),col,width});return batch.get(key).path}
 function spots(key,col){if(!stars.has(key))stars.set(key,{path:new Path2D(),col});return stars.get(key).path}
 function arc(path,x,y,r){path.moveTo(x+r,y);path.arc(x,y,r,0,Math.PI*2)}
 for(const i of rank){const v=series[i];if(!v.events.length||v.events[0].m>cut)continue;visible++;
 const c=C[i],isFocus=i===selected||pinned.has(i)||docset?.has(i),isPeer=peers.has(i),tier=isFocus?4:isPeer?3:v.docs>=34?2:v.docs>=5?1:0;
 const alpha=focused?(isFocus?.95:isPeer?.25:.055):[.12,.21,.44][tier];
 const color= i===selected?[174,246,222]:c.tint, key=color.join()+":"+tier;
 const trail=pathBucket(key,rgb(color,alpha),isFocus?2.4:isPeer?1.12:tier===2?.95:.64);let lastP=null;
 for(const p of v.trail){if(p[0]>cut)break;const q=proj([p[1],p[2],p[3]]);
  if(!lastP)trail.moveTo(q[0],q[1]);else trail.lineTo(q[0],q[1]);lastP=q}
 let lastMark=null;
 for(const e of v.events){if(e.m>cut)break;const p=proj(e.xyz);lastMark=[...p,e.m];const mapped=e.n>0;
  const a=focused?(isFocus?1:isPeer?.54:.085):(mapped?(tier===2?.78:.61):.22);
  const r=(isFocus?2.4:mapped?1.02:.65)+Math.min(.95,Math.log1p(mapped?e.n:e.l)*.18);
  const dots=spots(key+":"+mapped,rgb(color,a));arc(dots,p[0],p[1],r);
  registerPoint(p[0],p[1],i,e.m,isFocus?45:mapped?10:0);
 }
 if(lastMark)projected[i]=lastMark;
 }
 for(const s of [...batch.values()].reverse()){ctx.strokeStyle=s.col;ctx.lineWidth=s.width;ctx.stroke(s.path)}
 for(const s of [...stars.values()].reverse()){ctx.fillStyle=s.col;ctx.fill(s.path)}
 function bridge(i,j,m,otherMonth,color,width,bend){
  const p=proj(position(i,m)),q=proj(position(j,otherMonth)),dx=q[0]-p[0],dy=q[1]-p[1];
  ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.quadraticCurveTo((p[0]+q[0])/2-dy*bend,(p[1]+q[1])/2+dx*bend,q[0],q[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 if(layer!=="literal"){
  // Keep every dated relation addressable. The overview uses a faint stroke.
  for(let k=0;k<E.length;k++){const e=E[k],di=S[e[2]][0],m=T[di].month;if(m<0||m>cut||!okDoc(di))continue;
   const hot=selected>=0&&(e[0]===selected||e[1]===selected)||doc===di||pinned.has(e[0])&&pinned.has(e[1]);
   if(focused&&!hot)continue;
   bridge(e[0],e[1],m,m,hot?"rgba(243,186,112,.53)":"rgba(228,179,116,.049)",hot?1.15:.62,.15)
  }
 }
 if(selected>=0&&layer!=="literal"){
  for(const link of D.cross){const [from,to]=link;if(to<0||!inTime(from)||!inTime(to)||T[from].month<0||T[to].month<0)continue;
   if(full[selected].has(from)&&full[selected].has(to))bridge(selected,selected,T[from].month,T[to].month,"rgba(193,162,243,.8)",1.5,-.32)}
 }
 if(doc>=0&&T[doc].month>=0&&inTime(doc))for(const i of docset){const q=proj(position(i,T[doc].month));ctx.beginPath();ctx.arc(q[0],q[1],3.1,0,Math.PI*2);ctx.strokeStyle="#ffcf91";ctx.stroke()}
 ctx.font=(W<600?"11px":"13px")+" Georgia";
 const labels=[],limit=focused?Math.ceil(6*zoom):Math.ceil((W<600?5:14)*Math.max(1,zoom));
 const priority=[selected,...pinned,...(peers.size?[...peers].sort((a,b)=>series[b].docs-series[a].docs):[]),...labelRank];
 const unique=new Set();for(const i of priority){if(i<0||unique.has(i))continue;unique.add(i);let p=projected[i];if(!p||labels.length>=limit)continue;
  if(!focused){const active=series[i].events.filter(e=>e.m<=cut&&e.n);if(active.length){const e=active[Math.floor((.28+.65*C[i].seed)*(active.length-1))];p=[...proj(e.xyz),e.m]}}
  if(focused&&i!==selected&&!pinned.has(i)&&!peers.has(i)&&!docset?.has(i))continue;
  const name=C[i].name;if(name.length>32&&i!==selected)continue;
  const x=p[0]+7,y=p[1]-5,width=ctx.measureText(name).width+6;
  if((x<6||x+width>W-4||y<18||y>H-22)||(x<Math.min(300,W*.65)&&y<98)||(inspectorOpen&&W>720&&x>W-Math.min(320,W*.33)-60))continue;
  if(labels.some(b=>x<b[0]+b[2]&&x+width>b[0]&&Math.abs(y-b[1])<16))continue;
  labels.push([x,y,width]);named.push([x,y,width,i,p[3]]);
  ctx.lineWidth=4;ctx.strokeStyle="rgba(6,13,21,.95)";ctx.strokeText(name,x,y);ctx.fillStyle=i===selected?"#d1ffef":"#d6e0dc";ctx.fillText(name,x,y)
 }
 // At close scale the same geometry carries publication titles next to actual uses.
 if(zoom>1.28){
  const threads=selected>=0?[selected,...pinned]:rank.slice(0,18),used=new Set();let textLabels=0;
  ctx.font="italic 12px Georgia";
  for(const ci of threads){for(const [di,amount] of full[ci]){const t=T[di];if(used.has(di)||!inTime(di)||t.month<0||(!amount[1]&&selected<0))continue;
    const q=proj(position(ci,t.month)),x=q[0]+7,y=q[1]+13;if(x<15||x>W-150||y<108||y>H-35||(inspectorOpen&&W>720&&x>W-Math.min(320,W*.33)-75))continue;
    const short=t.title.length>30?t.title.slice(0,29)+"…":t.title,tag=short+" · "+Math.floor(t.month/12),w=ctx.measureText(tag).width;
    if(x+w>W||labels.some(b=>x<b[0]+b[2]+5&&x+w>b[0]&&Math.abs(y-b[1])<22))continue;
    ctx.strokeStyle="rgba(5,10,16,.95)";ctx.lineWidth=3;ctx.strokeText(tag,x,y);ctx.fillStyle="#b5c5c9";ctx.fillText(tag,x,y);labels.push([x,y,w]);named.push([x,y,w,ci,t.month,di]);used.add(di);
    if(++textLabels>=Math.ceil(zoom*(W<600?2:5)))break
  }if(textLabels>=Math.ceil(zoom*(W<600?2:5)))break}
 }
 if(focusedEvidence&&inTime(focusedEvidence.di)&&T[focusedEvidence.di].month>=0){
  const q=proj(position(focusedEvidence.ci,T[focusedEvidence.di].month));ctx.beginPath();ctx.arc(q[0],q[1],6,0,Math.PI*2);ctx.strokeStyle="#fff1c4";ctx.lineWidth=1.9;ctx.stroke()
 }
 $("mapstatus").textContent=fmt(visible)+" active threads · "+(W<650?"Drag to turn":"Drag to rotate · Scroll to zoom")
}
function stop(){playing=false;clock=0;$("play").textContent="▶";$("play").setAttribute("aria-label","Play time lapse")}
function setCut(m,refresh=true){
 cut=Math.min(last,Math.max(first,Math.round(m)));$("time").value=cut;$("cutdate").textContent=dateName(cut);$("time").setAttribute("aria-valuetext",dateName(cut));
 if(playing&&selected>=0&&tab==="uses"){const current=series[selected].events.filter(e=>e.m<=cut).pop();focusMonth=current?.m??null;filterDoc=-1}
 else if(focusMonth!==null&&focusMonth>cut)focusMonth=null;
 if(filterDoc>=0&&!inTime(filterDoc))filterDoc=-1;
 if(refresh){page=0;if(inspectorOpen)detail()}else if(inspectorOpen&&(!playing||nowPanelReady()))detail();requestDraw()
}
let lastPanel=0;function nowPanelReady(){if(performance.now()-lastPanel>500){lastPanel=performance.now();return true}return false}
function play(){if(playing){stop();return}if(cut>=last)setCut(selected>=0?(series[selected].events[0]?.m??first):first);playing=true;clock=0;$("play").textContent="Ⅱ";$("play").setAttribute("aria-label","Pause time lapse");requestDraw()}
function changeScope(){scope=$("scope").value;layer=$("layer").value;filterDoc=-1;page=0;
 if(doc>=0&&!okDoc(doc))clearFocus();rebuild();if(inspectorOpen)detail()}
function openPanel(){inspectorOpen=true;$("detail").hidden=false;$("intro").classList.add("compact");requestDraw()}
function clearFocus(){focusMonth=null;selected=-1;doc=-1;focusedEvidence=null;filterDoc=-1;inspectorOpen=false;page=0;$("detail").hidden=true;$("intro").classList.remove("compact");requestDraw()}
function closeSearch(){$("hits").hidden=true}
function chooseConcept(ci,di=-1,atMonth=null){
 focusMonth=atMonth;
 stop();selected=ci;doc=-1;tab="uses";page=0;filterDoc=di;focusedEvidence=di>=0?{ci,di}:null;
 if(di>=0&&T[di].month<0)undated=true;
 let earliest=series[ci].events[0]?.m;if(earliest!==undefined&&earliest>cut)setCut(earliest,false);
 closeSearch();$("query").value="";openPanel();detail()
}
function chooseText(di){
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
function titleLine(box,title,kind){box.append(button("×",clearFocus,"close"),node("div",kind,"kicker"),node("h2",title))}
function tabs(box,options){const row=node("div",undefined,"tabbar");for(const [key,label] of options){const b=button(label,()=>{tab=key;page=0;filterDoc=-1;detail()},"");b.setAttribute("aria-pressed",String(tab===key));row.append(b)}box.append(row)}
function article(box,di,s,label){
 const t=T[di],part=node("article",undefined,"card");part.append(node("div",(t.date||"Undated")+" · "+label,"minor"));
 part.append(button(t.title,()=>chooseText(di),"titlebtn"));
 const raw=t.p[s[1]],chars=Array.from(raw),pad=145;let quote;
 if(label.startsWith("Wording")){quote=(s[2]>pad?"…":"")+chars.slice(Math.max(0,s[2]-pad),Math.min(chars.length,s[3]+pad)).join("")+(chars.length>s[3]+pad?"…":"")}
 else quote=rawSpan(s);
 part.append(node("blockquote",quote));const link=node("a","Read ¶"+(s[1]+1)+" ↗","source");link.href=urlAt(di,s[1]);link.target="_blank";link.rel="noopener";part.append(link);
 if(selected>=0&&t.month>=0)part.append(button("Locate mark",()=>{focusedEvidence={ci:selected,di};filterDoc=di;page=0;detail();requestDraw()}));
 box.append(part)
}
function paged(box,items,render,max=8){
 for(const item of items.slice(page*max,(page+1)*max))render(item);
 if(items.length>max){const bar=node("div");if(page>0)bar.append(button("Previous",()=>{page--;detail()}));bar.append(node("small", (page+1)+" / "+Math.ceil(items.length/max)));if((page+1)*max<items.length)bar.append(button("Next",()=>{page++;detail()}));box.append(bar)}
 if(!items.length)box.append(node("p","No evidence in this selection.","muted"))
}
function textOrder(a,b){return (T[a].month<0?1e7:T[a].month)-(T[b].month<0?1e7:T[b].month)||T[a].slug.localeCompare(T[b].slug)}
function pinButtons(){const box=$("pins");box.replaceChildren();for(const i of pinned){const b=button(C[i].name+" ×",()=>{pinned.delete(i);pinButtons();detail();requestDraw()},"");b.setAttribute("aria-label","Unpin "+C[i].name);box.append(b)}box.hidden=!pinned.size}
function goToMark(m){stop();filterDoc=-1;focusMonth=m;const di=[...full[selected]].find(([di,v])=>okDoc(di)&&T[di].month===m&&(layer==="both"||v[layer==="literal"?0:1]));focusedEvidence=di?{ci:selected,di:di[0]}:null;setCut(m)}
function conceptPanel(box){
 const c=C[selected],allDocs=[...full[selected]].filter(([di,v])=>okDoc(di)&&(layer==="both"||v[layer==="literal"?0:1]>0)).map(([di])=>di),docs=allDocs.filter(inTime).sort(textOrder);
 const seq=series[selected].events;titleLine(box,c.name,c.kind);
 const keep=button(pinned.has(selected)?"Unpin thread":"Pin thread",()=>{if(pinned.has(selected))pinned.delete(selected);else pinned.add(selected);pinButtons();detail()});box.append(keep);
 if(pinned.size>1||pinned.size===1&&!pinned.has(selected)){const shared=docs.filter(di=>[...pinned].every(i=>{const v=full[i].get(di);return v&&(layer==="both"||v[layer==="literal"?0:1])}));box.append(node("div",shared.length+" texts shared with all pinned threads","minor"));if(shared.length>0&&pinned.size>1)box.append(button("Open shared text",()=>chooseText(shared[0])))}
 const nUndated=allDocs.filter(di=>T[di].month<0).length;
 box.append(node("p",fmt(docs.length)+" texts in view"+(seq.length?" · "+dateName(seq[0].m)+" onward":""),"minor"));
 if(seq.length){const row=node("div");row.append(button("Earliest mark",()=>goToMark(seq[0].m)),button("‹ Earlier",()=>{const q=seq.filter(e=>e.m<cut).pop();if(q)goToMark(q.m)}),button("Later ›",()=>{const q=seq.find(e=>e.m>cut);if(q)goToMark(q.m)}));box.append(row)}
 if(nUndated){const b=button((undated?"Hide":"Include")+" undated ("+nUndated+")",()=>{undated=!undated;page=0;detail()});box.append(b)}
 tabs(box,[["uses","Passages"],["ties","Concept links"],["returns","Text returns"]]);
 if(tab==="uses"){
  if(focusMonth!==null){box.append(node("div","Selected mark · "+dateName(focusMonth),"yearmark"),button("Show all dates",()=>{focusMonth=null;filterDoc=-1;page=0;detail()}))}
  const options=node("select");options.setAttribute("aria-label","Filter passages by text");const any=node("option","All texts in view");any.value="-1";options.append(any);
  for(const di of docs.filter(di=>focusMonth===null||T[di].month===focusMonth)){const o=node("option",(T[di].date||"Undated")+" · "+T[di].title);o.value=di;options.append(o)}options.value=filterDoc;options.onchange=()=>{filterDoc=Number(options.value);page=0;focusedEvidence=filterDoc>=0?{ci:selected,di:filterDoc}:null;detail();requestDraw()};box.append(options);
  const entries=[],seen=new Set();function add(s,role){if(!inTime(s[0])||(focusMonth!==null&&T[s[0]].month!==focusMonth)||(filterDoc>=0&&s[0]!==filterDoc))return;const k=s.join()+role;if(!seen.has(k)){seen.add(k);entries.push([s,role])}}
  if(layer!=="literal"){for(const [sid,r,v] of c.mapped)add(S[sid],r+(v?" · "+v:""));for(const eid of c.edges){const e=E[eid];add(S[e[2]],C[e[0]].name+" "+e[3]+" "+C[e[1]].name)}}
  if(layer!=="mapped")for(const h of c.literal)add(h,"Wording · "+rawSpan(h));
  entries.sort(([a],[b])=>textOrder(a[0],b[0])||a[1]-b[1]||a[2]-b[2]);box.append(node("h3",fmt(entries.length)+" passage records"));paged(box,entries,([s,role])=>article(box,s[0],s,role))
 }else if(tab==="ties"){
  const ties=c.edges.map(k=>E[k]).filter(e=>inTime(S[e[2]][0])).sort((a,b)=>textOrder(S[a[2]][0],S[b[2]][0]));
  box.append(node("p","Each connection has a cited passage. Follow a neighbor to change the highlighted thread.","minor"));
  paged(box,ties,e=>{const other=e[0]===selected?e[1]:e[0];const row=node("div");row.append(node("h3",C[e[0]].name+" "+e[3]+" "+C[e[1]].name),button("Follow "+C[other].name,()=>chooseConcept(other)));box.append(row);article(box,S[e[2]][0],S[e[2]],e[4]+(e[5]?" · "+e[5]:""))},5)
 }else{
  const set=new Set(docs);const returns=D.cross.filter(([a,b])=>b>=0&&set.has(a)&&set.has(b));box.append(node("p","A return joins two texts on this thread when the map records a reference from one to the other. Violet arcs locate dated returns.","minor"));paged(box,returns,c=>citationCard(box,c),5)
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
function pointAt(x,y){const label=named.find(n=>x>=n[0]-2&&x<=n[0]+n[2]&&Math.abs(y-n[1]+4)<9);return label?[x,y,label[3],label[4],0,label[5]]:pick(x,y)}
function zoomBy(f,x=cx,y=cy){const old=zoom;zoom=Math.min(5.6,Math.max(.47,zoom*f));const k=zoom/old;panX+=(x-cx)*(1-k);panY+=(y-cy)*(1-k);requestDraw()}
function reset(){panX=0;panY=0;zoom=1;yaw=-.5;tilt=.86;requestDraw()}
canvas.onpointerdown=e=>{const [x,y]=loc(e);pointers.set(e.pointerId,{x,y,sx:x,sy:y});canvas.setPointerCapture(e.pointerId);if(pointers.size===1)dragged=false;else{dragged=true;const [a,b]=[...pointers.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}$("hover").hidden=true};
canvas.onpointermove=e=>{const [x,y]=loc(e),p=pointers.get(e.pointerId);if(!p){const h=pointAt(x,y);if(h){const tip=$("hover");tip.textContent=C[h[2]].name+" · "+dateName(h[3]);tip.style.left=Math.max(2,Math.min(W-164,x+12))+"px";tip.style.top=Math.max(3,y-29)+"px";tip.hidden=false;canvas.style.cursor="pointer"}else{$("hover").hidden=true;canvas.style.cursor="grab"}return}
 const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
 if(pointers.size>1){const [a,b]=[...pointers.values()];const dist=Math.hypot(a.x-b.x,a.y-b.y);if(pinch>0&&dist>0)zoomBy(dist/pinch,(a.x+b.x)/2,(a.y+b.y)/2);panX+=dx/2;panY+=dy/2;pinch=dist;dragged=true}
 else if(dragged||Math.abs(x-p.sx)+Math.abs(y-p.sy)>4){dragged=true;if(e.shiftKey){panX+=dx;panY+=dy}else{yaw+=dx*.007;tilt=Math.max(-1.45,Math.min(1.45,tilt+dy*.007))}requestDraw()}
};
canvas.onpointerup=e=>{const [x,y]=loc(e);pointers.delete(e.pointerId);if(!dragged&&!pointers.size){const h=pointAt(x,y);if(h){const ci=h[2],m=h[3];if(h[5]!==undefined){chooseConcept(ci,h[5],m);return}chooseConcept(ci,-1,m);const ds=[...full[ci]].filter(([di,v])=>T[di].month===m&&okDoc(di)&&(layer==="both"||v[layer==="literal"?0:1]));if(ds.length===1){filterDoc=ds[0][0];focusedEvidence={ci,di:filterDoc};detail()}else if(ds.length){focusedEvidence={ci,di:ds[0][0]};requestDraw()}}}
};canvas.onpointercancel=e=>{pointers.delete(e.pointerId);dragged=true};canvas.onpointerleave=()=>{$("hover").hidden=true};
canvas.addEventListener("wheel",e=>{e.preventDefault();zoomBy(Math.exp(-.0014*e.deltaY),...loc(e))},{passive:false});
canvas.onkeydown=e=>{const dir={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]}[e.key];if(dir){e.preventDefault();yaw+=dir[0];tilt=Math.max(-1.45,Math.min(1.45,tilt+dir[1]));requestDraw()}else if(e.key==="+"||e.key==="=")zoomBy(1.2);else if(e.key==="-")zoomBy(1/1.2);else if(e.key===" "){e.preventDefault();play()}};
$("query").oninput=search;$("query").onfocus=()=>{if(C)search()};$("query").onkeydown=e=>{if(e.key==="Escape"){closeSearch();$("query").blur()}if(e.key==="ArrowDown"){$("hits").querySelector("button")?.focus();e.preventDefault()}if(e.key==="Enter"){$("hits").querySelector("button")?.click()}};
document.addEventListener("pointerdown",e=>{if(!e.target.closest(".searchbox"))closeSearch()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("guide").open){closeSearch();clearFocus()}});
$("more").onclick=()=>zoomBy(1.28);$("less").onclick=()=>zoomBy(1/1.28);$("reset").onclick=reset;$("help").onclick=()=>{$("guide").showModal()};$("dismiss").onclick=()=>$("guide").close();
$("time").oninput=()=>{stop();setCut(Number($("time").value))};$("play").onclick=play;$("scope").onchange=changeScope;$("layer").onchange=changeScope;
function axisYears(){const years=[Math.floor(first/12)];for(let y=Math.ceil((years[0]+1)/5)*5;y<Math.floor(last/12)-1;y+=5)years.push(y);if(years[0]!==Math.floor(last/12))years.push(Math.floor(last/12));return years}
async function main(){
 const bytes=Uint8Array.from(atob($("packed").textContent.trim()),c=>c.charCodeAt(0));D=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
 C=D.concepts;T=D.docs;S=D.spans;E=D.edges;const dates=T.map(t=>t.month).filter(d=>d>=0);first=Math.min(...dates);last=Math.max(...dates);cut=last;
 $("time").min=first;$("time").max=last;$("time").value=last;$("cutdate").textContent=dateName(last);$("time").setAttribute("aria-valuetext",dateName(last));
 document.querySelector("#intro .kicker").textContent=Math.floor(first/12)+" — "+Math.floor(last/12);for(const y of axisYears())$("ticks").append(node("span",String(y)));
 initIndexes();rebuild();$("scopeNote").textContent=fmt(C.length)+" catalog entries in "+T.length+" texts. "+(T.length-dates.length)+" undated texts remain searchable and available from each thread. Coarse dates retain their source labels; a year-only or season-only date is placed at January for plotting. Wording matches whole tokens, ignoring case and spacing. Bibliographic references, citations and reviewed concepts retain their source wording.";
 $("loading").hidden=true;new ResizeObserver(size).observe(canvas);size();document.body.dataset.ready="true";
}
main().catch(err=>{$("loading").textContent="The archive could not open in this browser. Open the HTML in a current browser.";console.error(err)});
