"""Build the source-grounded paired ego graph from a complete scholar-desk edition."""
import argparse
import base64
import gzip
import json
import re
from pathlib import Path


def compile_panel(desk, output):
    match = re.search(r'<script id="payload" type="application/octet-stream">([^<]+)</script>', desk.read_text())
    if not match:
        raise ValueError("Expected a scholar-desk HTML edition with an embedded payload")
    data = json.loads(gzip.decompress(base64.b64decode(match[1])))
    names = {c["id"]: c["name"] for c in data["concepts"]}
    works, indices = [], {}
    for t in data["texts"].values():
        if not t.get("matrixEligible") or not t.get("verifiedBody"):
            continue
        year = re.search(r"\b(?:19|20)\d{2}\b", str(t.get("date", "")))
        if not year:
            continue
        indices[t["slug"]] = len(works)
        months = "jan feb mar apr may jun jul aug sep oct nov dec".split()
        first = t["date"].split()[0][:3].lower()
        month = months.index(first)+1 if first in months else 0
        day = re.search(r"\s(\d{1,2}),",t["date"])
        works.append({"slug": t["slug"], "title": t["title"], "year": int(year[0]), "source": t["source"], "date": t["date"],
                      "sort": int(year[0])*10000+month*100+(int(day[1]) if day else 0), "work": t["bodyHash"] or t["slug"]})
    ties = {}
    n = 0
    for link in data["links"]:
        e = data["evidence"][link["sid"]]
        if e["slug"] not in indices or not e.get("paragraph") or link["a"]==link["b"]:
            continue
        review = link.get("review") or {}
        if review.get("verdict") in {"rejected","uncertain"}:
            continue
        key = (link["a"],link["kind"],link["b"])
        row = {"doc":indices[e["slug"]], "para":e["paragraph"],"quote":e["quote"]}
        if review: row.update(verdict=review["verdict"],reason=review.get("reason",""))
        if link.get("supplement"): row["extension"]=True
        if link.get("qualification"): row["reason"]=link["qualification"]
        ties.setdefault(key,[]).append(row)
        n+=1
    used = {node for a,k,b in ties for node in (a,b)}
    payload={"names":{k:names[k] for k in sorted(used)},"works":works,"evidenceCount":n,"edition":"Center Study archive map "+data.get("mapDate","")+" with the December extension",
             "ties":[{"a":a,"kind":k,"b":b,"key":str(i),"rows":rows} for i,((a,k,b),rows) in enumerate(sorted(ties.items()))]}
    packed=base64.b64encode(gzip.compress(json.dumps(payload,ensure_ascii=False,separators=(",",":")).encode(),mtime=0)).decode("ascii")
    output.write_text(TEMPLATE.replace("__NEIGHBORS_DATA__",packed))
    print(f"{len(works)} works, {len(used)} focal concepts, {len(ties)} ordered predicates, {n} verified records, {output.stat().st_size} bytes")


TEMPLATE = r"""
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Changing neighbors · Center Study</title><style>
:root{color-scheme:light;--paper:#fffdf8;--ink:#262922;--blue:#204960;--rust:#a25733;--muted:#62685f;--line:#d4d3c6;--faint:#eeeee4;--serif:Georgia,"Times New Roman",serif;--sans:system-ui,-apple-system,"Segoe UI",sans-serif}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.5 var(--sans)}main{max-width:1170px;margin:auto;padding:clamp(10px,2vw,24px)}h2,h3,h4,p,figure{margin:0}h2,h3,h4{font:normal 30px/1.12 var(--serif);letter-spacing:-.035em}h2{font-size:clamp(27px,3.3vw,42px)}h3{font-size:24px}h4{font-size:19px}.intro{max-width:860px;margin:5px 0 12px;color:#53594f}.controls{display:grid;grid-template-columns:1.15fr 1.4fr 1fr auto;gap:9px;align-items:end;padding:10px 0;border-block:1px solid var(--line)}label{display:grid;gap:3px;font-size:12px;color:#53594f;font-weight:600}select,button,input{font:inherit;color:var(--ink)}select,input{max-width:100%;width:100%;min-width:0;font-size:14px;background:#fffdf8;border:1px solid #a7aa9c;border-radius:3px;padding:7px 8px;min-height:35px}button,select,summary{cursor:pointer}button,a,summary,select,input{touch-action:manipulation}button:focus-visible,a:focus-visible,summary:focus-visible,select:focus-visible,input:focus-visible,[role=button]:focus-visible{outline:3px solid var(--rust);outline-offset:2px}button{border:1px solid #acafa4;background:var(--paper);border-radius:3px;padding:5px 9px;font-size:13px}button:hover{background:#f1f2e8}a{color:var(--blue);text-underline-offset:3px}.note,.small,.legend,.totals,.guide{font-size:12px;color:var(--muted)}.legend{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:11px 0 7px}.legend span{display:inline-flex;align-items:center;gap:4px}.line{display:inline-block;width:20px;height:3px;background:var(--blue)}.line.rust{background:var(--rust)}.line.ghost{height:0;border-top:1px dashed #aeb1a6;background:none}.graphs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.graph{min-width:0;border:1px solid var(--line);border-radius:3px;background:linear-gradient(#fffdf8,#faf9f1);overflow:hidden}.graph figcaption{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:9px 12px 0}.graph figcaption strong{font:normal 24px/1.15 var(--serif);color:var(--blue)}.graph svg{display:block;width:100%;height:auto;max-height:310px}.guide{margin:6px 0 13px}.node-label{font-family:var(--serif);fill:var(--ink);font-size:15px}.node-dim{fill:#767a70}.focal-label{fill:var(--paper);font-family:var(--serif);font-size:16px}.glyph{font:600 10px var(--sans);letter-spacing:.02em}.edgehit{cursor:pointer}.edgehit:focus-visible .hit-mark{stroke:var(--rust);stroke-width:2px}.lists{display:grid;grid-template-columns:minmax(0,1.03fr) minmax(0,.97fr);gap:clamp(13px,2.8vw,35px);margin-top:15px}.top{display:flex;justify-content:space-between;gap:7px;align-items:baseline}.ties{margin:8px 0}.tie{display:grid;grid-template-columns:19px minmax(0,1fr) 47px 47px;gap:7px;align-items:center;width:100%;text-align:left;border:0;border-top:1px solid var(--line);border-radius:0;background:transparent;padding:7px 5px;font:14px/1.25 var(--sans)}.tie[aria-pressed=true]{background:#e3eced;box-shadow:inset 3px 0 var(--blue)}.tag{display:inline-flex;align-items:center;justify-content:center;height:18px;width:18px;border:1px solid #b0b9b4;border-radius:50%;font:600 10px var(--sans);color:var(--blue)}.tie .count{text-align:right;font-size:13px;font-variant-numeric:tabular-nums}.headrow{background:none;cursor:default;color:var(--muted);font-size:11px}.count.zero{color:#7e8279}.proof{border-left:1px solid var(--line);padding-left:clamp(12px,2vw,25px);min-width:0}.predicate{font:normal clamp(20px,2.2vw,28px)/1.18 var(--serif);letter-spacing:-.02em;margin:5px 0}.witness{padding:12px 0;border-top:1px solid var(--line)}blockquote{margin:6px 0;font:17px/1.46 var(--serif);overflow-wrap:anywhere}.by{font-weight:650;color:var(--blue);font-size:12px}.source{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px}.save{padding:3px 7px;min-height:29px;color:var(--blue);font-size:12px}.empty{font-size:14px;color:var(--muted);margin:9px 0}.limits{margin:16px 0 0;padding:9px 0;border-top:1px solid var(--line);font-size:13px;color:var(--muted)}.limits p{margin:6px 0;max-width:100ch}.limits summary{color:var(--blue)}.feedback{font-size:12px;color:var(--blue);min-height:1.3em}.filterlink{width:100%;text-align:left;padding:6px 8px}#remaining{margin:10px 0}#remaining input{margin:5px 0}#remainingRows{max-height:255px;overflow:auto}.limitmsg{padding:4px 0}.source.hidden{display:none}[hidden]{display:none!important}
@media(max-width:800px){.controls{grid-template-columns:1fr 1fr}.lists{grid-template-columns:repeat(2,minmax(0,1fr))}.tie{grid-template-columns:17px minmax(0,1fr) 32px 32px;gap:4px}.graphs{gap:6px}.graph figcaption{display:block}.graph figcaption span{display:block}}
@media(max-width:640px){.graphs,.lists{grid-template-columns:1fr}.graph figcaption{display:flex;align-items:baseline}.graphs{gap:8px}.graph svg{max-height:235px}.proof{border-left:0;border-top:1px solid var(--line);padding:12px 0 0}.limits{margin-top:10px}.controls{gap:6px}.controls label:first-child{grid-column:1/-1}.controls label:nth-child(2){grid-column:1/-1}.controls label:nth-child(3){min-width:0}.tie{min-height:39px}.legend{gap:7px}.intro{font-size:14px}.graph figcaption strong{font-size:20px}.graph figcaption span{font-size:11px}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style></head><body><main><h2>Changing neighbors</h2><p class="intro">Compare the relationships recorded around one concept. The arrows preserve the map’s predicates and point from the subject to the object of each claim.</p>
<div class="controls"><label>Focal concept<select id="focus" aria-label="Focal concept"></select></label><label>Compare periods<select id="period" aria-label="Compare periods"></select></label><label>Predicate<select id="kind" aria-label="Predicate"></select></label><button id="reset" type="button">Reset</button></div>
<div class="legend"><span><i class="line"></i>Same predicate in both</span><span><i class="line rust"></i>In one period</span><span><i class="line ghost"></i>No matching claim</span></div>
<div class="graphs" id="graphs"></div><p class="guide" id="guide" aria-live="polite">Opening source data…</p>
<div class="lists"><section><div class="top"><h3>Mapped predicates</h3><span class="small">Distinct works</span></div><div id="ties" class="ties"></div><details id="remaining"><summary>Browse all predicates for these periods</summary><input id="search" type="search" aria-label="Filter predicate list" placeholder="Filter by neighbor or predicate"><div id="remainingRows"></div></details></section><section class="proof" id="proof" aria-label="Passage evidence" tabindex="-1"></section></div>
<p class="feedback" id="feedback" role="status"></p>
<details class="limits"><summary>How to read this comparison</summary><p>The two panels have the same node positions. They show up to five neighbors and one predicate per neighbor. Open the full predicate list to select another claim, including a second predicate about the same neighbor. Blue indicates the exact same ordered pair and predicate in both periods. Rust marks a claim recorded in only one. Width grows with the number of distinct supporting works.</p><p>The cohort includes dated GABlog posts with Katz’s raw byline and posts attributed to the Dennis Bouvard Substack publication. Work identity uses the archived body hash. Only claims with a verified source paragraph enter the graphs. Individually rejected and uncertain claims are excluded. Qualified claims and extension candidates carry their labels beside the relevant passages. A missing connection can reflect a change of venue, sparse tagging or an unexamined essay.</p><p id="edition"></p></details>
</main><script id="payload" type="application/octet-stream">__NEIGHBORS_DATA__</script><script>
"use strict";
const $=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg";
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const svg=(tag,attributes={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attributes))n.setAttribute(k,String(v));return n};
function option(value,label){const n=make("option","",label);n.value=value;return n}
const count=n=>n+" "+(n===1?"work":"works");
const menus=[{name:"2006–2019 and 2020–2026",p:[[2006,2019],[2020,2026]]},{name:"Early and late GABlog years",p:[[2006,2012],[2013,2019]]},{name:"2015–2019 and 2020–2024",p:[[2015,2019],[2020,2024]]},{name:"2020–2023 and 2024–2026",p:[[2020,2023],[2024,2026]]}];
const periodLabel=([a,b])=>a+"–"+b;
const states={focus:"imperative",period:0,kind:"",chosen:"",search:""};
let D, eligible,byId,relationIndex,names,chosen,visible,all,populations,available;
function cmp(x,y){return Number(Boolean(y.L&&y.R))-Number(Boolean(x.L&&x.R))||Math.max(y.L,y.R)-Math.max(x.L,x.R)||y.L+y.R-x.L-x.R||wording(x).localeCompare(wording(y))}
function wording(t){return names[t.a]+" "+t.kind+" "+names[t.b]}
function other(t){return t.a===states.focus?t.b:t.a}
function active(t,p){const docs=new Set(t.rows.filter(r=>{const y=byId[r.doc].year;return y>=p[0]&&y<=p[1]}).map(r=>byId[r.doc].work));return docs.size}
function resetView(){states.focus=names.imperative?"imperative":Object.keys(relationIndex)[0];states.kind="";states.period=0;states.chosen="";states.search="";$("focus").value=states.focus;$("period").value="0";$("kind").value="";$("search").value="";render()}
function select(key,jump){
 states.chosen=key;render();
 if(jump){$("proof").focus({preventScroll:true});$("proof").scrollIntoView({behavior:"auto",block:"nearest"})}
}
function selectNeighbors(list){
 const out=[],seen=new Set();
 function add(t){if(t&&!seen.has(other(t))&&out.length<5){out.push(t);seen.add(other(t))}}
 for(const cut of [t=>t.L&&t.R,t=>t.L&&!t.R,t=>t.R&&!t.L])add(list.find(cut));
 for(const t of list)add(t);
 if(chosen&&!out.includes(chosen)){const same=out.findIndex(t=>other(t)===other(chosen));if(same>=0)out[same]=chosen;else if(out.length<5)out.push(chosen);else out[out.length-1]=chosen}
 return out;
}
function render(){
 const periods=menus[states.period].p;
 all=(relationIndex[states.focus]||[]).filter(t=>!states.kind||t.kind===states.kind).map(t=>({...t,L:active(t,periods[0]),R:active(t,periods[1])})).filter(t=>t.L||t.R).sort(cmp);
 populations=periods.map(p=>new Set(eligible.filter(t=>t.year>=p[0]&&t.year<=p[1]).map(t=>t.work)).size);
 if(!states.chosen&&states.focus==="imperative"){const preferred=all.find(t=>t.a==="imperative"&&t.b==="ostensive"&&t.kind==="follows from");states.chosen=preferred?.key||""}
 chosen=all.find(t=>t.key===states.chosen)||all[0];states.chosen=chosen?.key||"";visible=selectNeighbors(all);
 $("graphs").replaceChildren(...periods.map((p,i)=>graph(p,i)));
 $("guide").textContent=visible.length?visible.length+" of "+new Set(all.map(other)).size+" neighbors shown · "+all.length+" ordered predicates available. Letters link the same claim across panels.":"No verified relationship meets these filters. Change the period or choose another predicate.";
 const ties=$("ties");ties.replaceChildren();const head=make("div","tie headrow");head.append(make("span"),make("span","","Subject → predicate → object"),make("span","count","Earlier"),make("span","count","Later"));ties.append(head);
 visible.forEach((t,i)=>ties.append(tieRow(t,i,i===visible.findIndex(e=>e.key!==states.chosen))));
 $("remaining").hidden=!all.length;drawAll();showProof();
}
function tieRow(t,i,demo=false){
 const row=make("button","tie");row.type="button";row.setAttribute("aria-pressed",String(chosen?.key===t.key));row.setAttribute("aria-label",wording(t)+" · earlier "+count(t.L)+", later "+count(t.R));if(demo)row.dataset.demo="";
 const badge=make("span",i>=0?"tag":"",i>=0?String.fromCharCode(65+i):"");const text=make("span");text.append(document.createTextNode(names[t.a]+" "),make("em","",t.kind),document.createTextNode(" "+names[t.b]));
 row.append(badge,text,make("span","count"+(!t.L?" zero":""),t.L),make("span","count"+(!t.R?" zero":""),t.R));
 row.onclick=()=>select(t.key,true);return row;
}
function drawAll(){const filtered=all.filter(t=>wording(t).toLowerCase().includes(states.search.trim().toLowerCase()));const root=$("remainingRows");root.replaceChildren(...filtered.slice(0,120).map(t=>tieRow(t,visible.findIndex(e=>e.key===t.key))));if(!filtered.length)root.append(make("p","empty","No matching relationship."));if(filtered.length>120)root.append(make("p","note","Refine your search to see the remaining relationships."))}
const spots=[[86,49],[319,48],[351,152],[249,234],[73,205]],center={x:206,y:131};
const palette={blue:"#204960",rust:"#a25733",muted:"#c4c5b9"};
function wrap(str,max){
 const lines=[];let current="";
 for(const word of str.split(/\s+/)){if(current&&(current+" "+word).length>max){lines.push(current);current=word}else current=current?current+" "+word:word}
 if(current)lines.push(current);return lines.slice(0,2).map((s,i)=>s.length>max||i===1&&lines.length>2?s.slice(0,max-1)+"…":s);
}
function wordsAt(root,x,y,lines,cls){const txt=svg("text",{x,y:y-(lines.length-1)*7+5,"text-anchor":"middle","class":cls});lines.forEach((line,i)=>{const span=svg("tspan",{x,dy:i?15:0});span.textContent=line;txt.append(span)});root.append(txt)}
function graph(p,index){
 const fig=make("figure","graph");const caption=make("figcaption");caption.append(make("strong","",periodLabel(p)),make("span","totals",count(populations[index])+" in cohort"));fig.append(caption);
 const picture=svg("svg",{viewBox:"0 0 425 269",role:"group","aria-label":names[states.focus]+" mapped neighbors, "+periodLabel(p)});fig.append(picture);
 const defs=svg("defs");for(const k of ["blue","rust"]){const marker=svg("marker",{id:"arr-"+index+"-"+k,viewBox:"0 0 9 9",refX:8,refY:4.5,markerWidth:6,markerHeight:6,orient:"auto-start-reverse",markerUnits:"userSpaceOnUse"});marker.append(svg("path",{d:"M0 0 L9 4.5 L0 9 Z",fill:palette[k]}));defs.append(marker)}picture.append(defs);
 if(!visible.length){const txt=svg("text",{x:212,y:128,"text-anchor":"middle","class":"node-label node-dim"});txt.textContent="No matching claims";picture.append(txt);return fig}
 const nodeLayer=svg("g");visible.forEach((t,i)=>{
  const [x,y]=spots[i],n=index?t.R:t.L,dx=x-center.x,dy=y-center.y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
  const fc=1/Math.sqrt(ux*ux/(57*57)+uy*uy/(24*24))+3, nc=Math.min(49/Math.max(.001,Math.abs(ux)),20/Math.max(.001,Math.abs(uy)))+3;
  const fx=center.x+ux*fc,fy=center.y+uy*fc,nx=x-ux*nc,ny=y-uy*nc;const forward=t.a===states.focus;
  const color=t.L&&t.R?"blue":"rust";const group=svg("g",{"class":"edgehit","aria-label":wording(t)+", "+count(n)+" in "+periodLabel(p),role:"button",tabindex:0});
  const title=svg("title");title.textContent=wording(t)+" · "+count(n);group.append(title);
  const path=svg("path",{d:"M"+fx+","+fy+" L"+nx+","+ny,stroke:n?palette[color]:palette.muted,"stroke-width":n?1.4+1.15*Math.log2(n+1):1.1,fill:"none"});
  if(n)path.setAttribute(forward?"marker-end":"marker-start","url(#arr-"+index+"-"+color+")");else path.setAttribute("stroke-dasharray","3 4");
  group.append(path,svg("path",{d:path.getAttribute("d"),stroke:"transparent","stroke-width":16,fill:"none"}));
  const mx=fx*.52+nx*.48,my=fy*.52+ny*.48;const chip=svg("rect",{x:mx-14,y:my-8,width:28,height:16,rx:7,fill:"#fffdf8",stroke:n?palette[color]:palette.muted,"stroke-width":chosen?.key===t.key?1.4:.55,"class":"hit-mark"});group.append(chip);
  const mark=svg("text",{x:mx,y:my+3.4,"text-anchor":"middle","class":"glyph",fill:n?palette[color]:"#73776b"});mark.textContent=String.fromCharCode(65+i)+"·"+n;group.append(mark);
  group.onclick=()=>select(t.key,true);group.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(t.key,true)}};picture.append(group);
  const lab=svg("g",{"pointer-events":"none"});lab.append(svg("rect",{x:x-48,y:y-19,width:96,height:38,rx:3,fill:n?"#fffdf8":"#f3f3ea",stroke:n?palette[color]:"#dddcd1","stroke-width":chosen?.key===t.key?1.5:.8}));
  const nameTitle=svg("title");nameTitle.textContent=names[other(t)];lab.append(nameTitle);wordsAt(lab,x,y,wrap(names[other(t)],14),"node-label"+(n?"":" node-dim"));nodeLayer.append(lab);
 });picture.append(nodeLayer,svg("ellipse",{cx:center.x,cy:center.y,rx:57,ry:24,fill:palette.blue}));wordsAt(picture,center.x,center.y,wrap(names[states.focus],15),"focal-label");return fig;
}
function ask(t){
 if(states.focus==="imperative")return "Reading question · When Katz writes about the imperative, does this predicate describe the emergence of a sentence form, or the ordering of an exchange?";
 if(states.focus==="succession")return "Reading question · Does succession refer here to choosing an occupant, preserving an office, or assigning credit for a future change?";
 if(states.focus==="the-center")return "Reading question · In each passage, is the center an object of attention, a position someone occupies, or the source of a command?";
 if(states.focus==="deferral")return "Reading question · In each passage, what is being deferred, and what becomes possible during the delay?";
 return "Reading question · What work does “"+t.kind+"” do in the source passage? Compare its force with the second period before treating the map label as a stable definition.";
}
function save(w){
 const rec={type:"center-study-pin",title:w.title,url:w.url,quote:w.quote};
 window.parent.postMessage(rec,"*");if(window.parent===window){try{const k="center-study.neighbor-notes.v1",old=JSON.parse(localStorage.getItem(k)||"[]");if(!old.some(p=>p.url===rec.url&&p.quote===rec.quote)){old.push(rec);localStorage.setItem(k,JSON.stringify(old))}$("feedback").textContent="Saved passage to writing notes in this browser."}catch{$("feedback").textContent="Browser storage is unavailable in this standalone view."}}else $("feedback").textContent="Sent passage to writing notes.";
}
function witness(r){
 const t=byId[r.doc],p=make("article","witness"),url="https://center.study/post/"+encodeURIComponent(t.slug)+"#p-"+r.para;
 p.append(make("p","by",t.date+" · "+(t.source==="gablog"?"GABlog":"Substack")),make("h4","",t.title),make("blockquote","",r.quote));
 if(r.verdict||r.extension)p.append(make("p","note",r.verdict?("Claim review · "+r.verdict+(r.reason?" · "+r.reason:"")):"Extension reading · editorial review pending"));
 const ctl=make("div","source"),a=make("a","","Read ¶"+r.para);a.href=url;a.target="_blank";a.rel="noopener";
 const b=make("button","save","Save passage to writing notes");b.type="button";b.dataset.pin="";b.onclick=()=>save({title:t.title,url,quote:r.quote});ctl.append(a,b);p.append(ctl);return p;
}
function showProof(){
 const host=$("proof");host.replaceChildren();if(!chosen){host.append(make("p","empty","Select a period or predicate with a recorded relationship to inspect its passages."));return}
 host.append(make("h3","","Passage evidence"),make("p","predicate",wording(chosen)),make("p","small",ask(chosen)));
 const periods=menus[states.period].p;periods.forEach((p,i)=>{
  const allRows=chosen.rows.filter(r=>{const y=byId[r.doc].year;return y>=p[0]&&y<=p[1]}).sort((a,b)=>byId[a.doc].sort-byId[b.doc].sort||a.para-b.para);
  const label=make("div","by");label.style.marginTop="12px";label.textContent=periodLabel(p)+" · "+count(i?chosen.R:chosen.L);host.append(label);
  if(!allRows.length){host.append(make("p","empty","This predicate was not recorded in the selected period."));return}
  host.append(witness(allRows[0]));if(allRows.length>1){const d=make("details","limits");d.style.marginTop="0";d.append(make("summary","","Read "+(allRows.length-1)+" further passage"+(allRows.length===2?"":"s")));for(const r of allRows.slice(1))d.append(witness(r));host.append(d)}
 });
}
async function start(){
 const encoded=Uint8Array.from(atob($("payload").textContent.trim()),c=>c.charCodeAt(0));D=await new Response(new Blob([encoded]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
 eligible=D.works;byId=eligible;names=D.names;relationIndex={};for(const t of D.ties){(relationIndex[t.a]??=[]).push(t);if(t.b!==t.a)(relationIndex[t.b]??=[]).push(t)}
 available=Object.keys(relationIndex).sort((a,b)=>names[a].localeCompare(names[b]));
 $("focus").replaceChildren(...available.map(id=>option(id,names[id])));$("period").replaceChildren(...menus.map((m,i)=>option(i,m.name)));
 $("kind").replaceChildren(option("","All predicates"),...[...new Set(D.ties.map(t=>t.kind))].sort().map(k=>option(k,k)));
 $("focus").onchange=()=>{states.focus=$("focus").value;states.chosen="";render()};$("period").onchange=()=>{states.period=+$("period").value;states.chosen="";render()};$("kind").onchange=()=>{states.kind=$("kind").value;states.chosen="";render()};$("search").oninput=()=>{states.search=$("search").value;drawAll()};$("reset").onclick=resetView;
 $("edition").textContent=D.edition+" · "+eligible.length+" eligible works · "+D.ties.length+" distinct ordered predicates · "+D.evidenceCount+" checked passage records.";
 resetView();
}
start().catch(e=>{$("guide").textContent="Could not open the embedded archive. Use a current browser with gzip stream support. "+String(e.message||e)});
</script></body></html>
"""

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--desk",type=Path,required=True)
    parser.add_argument("--out",type=Path,required=True)
    args=parser.parse_args()
    compile_panel(args.desk,args.out)
