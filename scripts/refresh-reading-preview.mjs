// Run from the linked project via vercel env run -e production -- node <path>.
// Only public post slugs and daily non-owner read counts reach the local file.
// No raw searches, visitor identifiers or live credentials go to the app.
import { mkdir, writeFile, rename } from 'node:fs/promises';
const key = process.env.STUDY_KEY;
if (!key) throw Error('Use the analytics owner environment for this read-only export.');
const root = new URL('../.local-preview/',import.meta.url);
const DAY = 86400000;
const now = Date.now();
const day = n => new Date(now - n*DAY).toISOString().slice(0,10);
async function report(path) {
  const response = await fetch('https://center.study/api/'+path, {
    headers: {cookie:'csc-study='+key}, redirect:'error', signal:AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error('Analytics read failed, HTTP ' + response.status);
  return response.json();
}
const rows = [];
for(let i=1; i<=28; i++) {
  const {fields} = await report('analytics/peek?k=activity&day='+day(i));
  const counts = {};
  for(const k of Object.keys(fields)) {
    if(!/^r:\/post\/[a-z0-9-]+$/.test(k)) continue;
    const reads = Number(fields[k])-Number(fields['rm:'+k.slice(2)] ?? 0);
    if (Number.isSafeInteger(reads) && reads>0) counts[k]=reads;
  }
  console.log(day(i), Object.keys(counts).length, 'titles,',Object.values(counts).reduce((a,b)=>a+b,0),'reads');
  rows.push({day:day(i),counts});
}
if (!rows.some(r=>Object.keys(r.counts).length)) throw Error('No recorded reads. Keeping the previous snapshot.');
await mkdir(root,{recursive:true,mode:0o700});
const target = new URL('recent-reading.json',root);
const temp = new URL('recent-reading.tmp',root);
await writeFile(temp,JSON.stringify({asOf:new Date(now).toISOString(),rows}),{mode:0o600});
await rename(temp,target);
