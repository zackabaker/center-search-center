const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {gunzipSync}=require('node:zlib');
async function main(){
 const [file,out,desk]=process.argv.slice(2);
 const packed=fs.readFileSync(desk,'utf8').match(/<script id="payload"[^>]*>(.*?)<\/script>/s)[1];
 const source=JSON.parse(gunzipSync(Buffer.from(packed,'base64')));
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:['--no-sandbox'],headless:true});
 try{
 for(const [name,width,height] of [['desktop',1440,940],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},offline:true,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(file)).href);
  await page.waitForSelector('body[data-ready="true"]');await page.waitForFunction(()=>document.querySelector('#mapstatus').textContent.includes('active'));
  if(name==='desktop'){
   await page.waitForFunction(()=>openingSince!==null&&cut>first&&cut<last);
   await page.waitForFunction(()=>openingSince===null&&cut===last,{},{timeout:16000});
  }else{
   await page.getByRole('button',{name:'Skip opening'}).click();
   await page.waitForFunction(()=>openingSince===null&&cut===last);
  }
  for(const [mode,paperColor] of [['night','#111110'],['sepia','#f7f3ea'],['normal','#f8f8f5']]){
   await page.locator('#reading-mode').selectOption(mode);
   await page.waitForFunction(value=>paper===value&&!dirty,paperColor);
  }
  if(!await page.evaluate(()=>document.fonts.check('16px Archivo')&&document.fonts.check('16px "Source Serif 4"')))throw Error('Reading fonts missing');
  await page.screenshot({path:path.join(out,name+'.png')});
  const overview=await page.evaluate(()=>({catalog:C.length,texts:T.length,count:series.filter(x=>x.docs).length,edge:E.length,word:C.reduce((n,c)=>n+c.literal.length,0)}));console.log(name,overview);
  if(overview.catalog!==source.concepts.length||overview.texts!==Object.keys(source.texts).length||overview.word<=0)throw Error('Corpus count mismatch');
  const cv=page.locator('#canvas');const bb=await cv.boundingBox();const x=bb.x+bb.width*.53,y=bb.y+bb.height*.52;
  const visibleLabel=await page.evaluate(()=>named.find(p=>p[0]>12&&p[0]+p[2]<W-8&&p[1]>105&&p[1]<H-65));
  if(!visibleLabel)throw Error('No concept can be selected by its visible label');
  await page.mouse.click(bb.x+visibleLabel[0]+2,bb.y+visibleLabel[1]-3);
  await page.waitForFunction(ci=>selected===ci,visibleLabel[3]);
  if(!await page.locator('#detail').getByText(/Selected mark/).count())throw Error('Selection did not open the clicked month');
  await page.locator('#detail .close').click();
  const old=await page.evaluate(()=>yaw);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+55,y+24,{steps:4});await page.mouse.up();
  if(await page.evaluate(()=>yaw)===old)throw Error('Rotation failed');
  await page.locator('#more').click();if(await page.evaluate(()=>zoom)<=1)throw Error('Zoom failed');await page.locator('#reset').click();
  await page.locator('#play').click();await page.waitForFunction(()=>cut>first&&cut<last);await page.locator('#play').click();
  await page.locator('#time').focus();await page.keyboard.press('End');await page.waitForFunction(()=>cut===last);
  const select=async(s)=>{await page.locator('#query').fill(s);await page.locator('#query').press('Enter');await page.getByRole('heading',{name:s,exact:true}).waitFor()};
  await select('Succession');
  await page.getByRole('group',{name:'Distinct texts by year'}).waitFor();
  const observed=await page.locator('#detail .metrics dd').first().textContent();
  const expected=await page.evaluate(()=>[...full[selected]].filter(([di])=>inTime(di)).length);
  if(Number(observed.replaceAll(',',''))!==expected)throw Error('Wrong document frequency');
  const valid=await page.evaluate(()=>{
   const seq=series[selected].events;
   return seq.every(e=>{
    const within=di=>okDoc(di)&&T[di].month>=e.m-11&&T[di].month<=e.m;
    const numerator=[...full[selected].keys()].filter(within).length;
    const denominator=T.filter((_,di)=>within(di)).length;
    return e.windowCount===numerator&&e.published===denominator&&Math.abs((Math.hypot(e.xyz[1],e.xyz[2])/.94)**2-numerator/denominator)<1e-8;
   })
  });
  if(!valid)throw Error('Radius or dated rolling window diverged from archive texts');
  await page.locator('.window-evidence summary').click();
  await page.locator('.window-text').first().waitFor();
  await page.locator('.window-text').first().click();
  await page.locator('#detail a.source').first().waitFor();
  await page.getByRole('button',{name:'History',exact:true}).click();
  const preserved=await page.evaluate(()=>[selected,cut]);
  await page.locator('#geometry').selectOption('spiral');
  await page.waitForFunction(()=>geometry==='spiral'&&!dirty);
  if(name==='desktop')await page.screenshot({path:path.join(out,'spiral-comparison.png')});
  await page.locator('#geometry').selectOption('tides');
  await page.waitForFunction(([ci,m])=>geometry==='tides'&&!dirty&&selected===ci&&cut===m,preserved);
  const datedRelation=page.locator('.relation-year').first();
  await datedRelation.locator('summary').click();
  await datedRelation.locator('blockquote').waitFor();
  if(!await datedRelation.locator('a.source').isVisible())throw Error('Historical relation has no source');
  await page.locator('.year-bar:enabled').first().click();
  await page.locator('#detail .source').first().waitFor();
  if(!await page.evaluate(()=>historyYear!==null&&tab==='uses'))throw Error('Year did not return passages');
  await page.getByRole('button',{name:'History',exact:true}).click();
  await page.locator('.neighbor').first().click();await page.locator('#detail .source').first().waitFor();
  if(!await page.evaluate(()=>relationPeer!==null&&tab==='ties'))throw Error('Neighbor did not return evidence');
  await page.getByRole('button',{name:'History',exact:true}).click();
  await page.screenshot({path:path.join(out,name+'-focus.png')});
  await page.getByRole('button',{name:'Pin thread',exact:true}).click();
  await page.getByRole('button',{name:'Concept links',exact:true}).click();if(!await page.locator('#detail a.source').count())throw Error('Relationship evidence missing');
  await select('Deferral');await page.getByRole('button',{name:'Pin thread',exact:true}).click();if(await page.locator('#pins button').count()!==2)throw Error('Multi-selection failed');
  await page.locator('#detail .source').first().waitFor();if(!/center\.study\/post\/.+#p-\d+/.test(await page.locator('#detail .source').first().getAttribute('href')))throw Error('Invalid paragraph target');
  await page.locator('#layer').selectOption('literal');await page.locator('#scope').selectOption('katz');await page.getByRole('button',{name:'Earliest mark'}).click();if(await page.evaluate(()=>cut===last))throw Error('Earliest use navigation failed');
  await page.locator('#home').click();
  await page.waitForFunction(()=>!inspectorOpen&&selected===-1&&pinned.size===0&&cut===last&&scope==='all'&&layer==='both'&&zoom===1);
  await page.locator('#core').click();
  await page.getByRole('heading',{name:'The Center',exact:true}).waitFor();
  if(!await page.evaluate(()=>position(centerId,first)[2]===0&&position(centerId,last)[1]===0&&position(centerId,last)[0]>position(centerId,first)[0]&&centerNeighbors().size>0))throw Error('Center axis or evidence missing');
  await page.getByRole('button',{name:'Latest mark',exact:true}).click();
  await page.locator('#detail a.source').first().waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#angle').selectOption('side');await page.waitForFunction(()=>tilt>1.4);
  const rotationStart=await page.evaluate(()=>yaw);
  await page.locator('#spin').click();await page.waitForFunction(start=>Math.abs(yaw-start)>.008,rotationStart);await page.locator('#spin').click();
  await page.locator('#home').click();
  await page.waitForFunction(()=>!dirty&&!spinning&&!inspectorOpen&&zoom===1);
  const bounds=await cv.boundingBox();
  const endpoint=await page.evaluate(()=>{const r=canvas.getBoundingClientRect();return handles.find(h=>h.k>4&&h.y>45&&h.y<H-40&&h.x>20&&h.x<W-20&&document.elementFromPoint(r.left+h.x,r.top+h.y)===canvas)});
  if(!endpoint)throw Error('No visible thread end to pull');
  await page.mouse.move(bounds.x+endpoint.x,bounds.y+endpoint.y);await page.mouse.down();
  await page.mouse.move(bounds.x+endpoint.x+(endpoint.x>bounds.width/2?-74:74),bounds.y+endpoint.y,{steps:6});
  const drawn=await page.evaluate(()=>tug&&tug.moved&&tug.index<tug.k);if(!drawn)throw Error('Pull failed '+JSON.stringify({endpoint,bounds,state:await page.evaluate(()=>({tug,dragged,pointers:pointers.size,yaw,tilt,handles:handles.slice(0,2)}))}));
  await page.mouse.up();await page.waitForFunction(id=>selected===id,endpoint.ci);
  if(await page.evaluate(()=>focusMonth) >= endpoint.m)throw Error('Tug did not open earlier source');
  await page.locator('#detail a.source').first().waitFor();
  await page.getByRole('button',{name:'Return to all concepts'}).click();await page.waitForFunction(()=>!inspectorOpen&&pinned.size===0);
  const dimensions=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);if(dimensions[1]>dimensions[0]+1||errors.length)throw Error(JSON.stringify({dimensions,errors}));
  await page.close();
 }
 const embed=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const origin='https://atlas.test';
 const figure=fs.readFileSync(file,'utf8');
 await embed.route(origin+'/**',route=>{
  const parentPage='<html data-reading-mode="normal" style="--background:#f8f8f5;--foreground:#141414;--ink-2:#4f4f4b;--accent:#1b4f6e;--hairline:#d8d8d4"><body><iframe title="Corpus map" style="width:100%;height:700px;border:0" src="/figure"></iframe></body></html>';
  return route.fulfill({contentType:'text/html',body:route.request().url()===origin+'/figure'?figure:parentPage});
 });
 await embed.goto(origin+'/map');
 const paperFrame=embed.frameLocator('iframe');
 await paperFrame.getByText(/active threads/).waitFor();
 if(!await embed.frames()[1].evaluate(()=>openingSince===null&&cut===last))throw Error('Opening ignored reduced motion');
 if(await paperFrame.locator('.site-top').isVisible())throw Error('Duplicate masthead in the site layout');
 await embed.evaluate(()=>{document.documentElement.style.setProperty('--background','#111110');document.documentElement.dataset.readingMode='night'});
 await embed.frames()[1].waitForFunction(()=>paper==='#111110'&&tones===nightTones);
 await paperFrame.getByRole('button',{name:'The Center',exact:true}).click();
 await paperFrame.getByRole('heading',{name:'The Center'}).waitFor();
 await embed.close();
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
