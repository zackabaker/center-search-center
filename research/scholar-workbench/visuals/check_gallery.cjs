const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function main() {
  const [source, output] = process.argv.slice(2);
  fs.mkdirSync(output, {recursive: true});
  const urls = ['origins', 'neighbors', 'voices', 'echoes', 'anatomy', 'arguments'];
  const browser = await chromium.launch({headless:true, executablePath:process.env.BROWSER_EXECUTABLE || undefined, args:['--no-sandbox']});
  const results = [];
  const screenshots = [];
  try {
    for (const [device,width,height] of [['desktop',1400,950], ['mobile',390,844]]) {
      const context = await browser.newContext({viewport:{width,height},offline:true,acceptDownloads:true});
      const page = await context.newPage();
      page.setDefaultTimeout(14000);
      page.on('pageerror', error => console.error('Browser error', error.message));
      await page.goto(pathToFileURL(path.resolve(source)).href);
      for (const [index,id] of urls.entries()) {
        console.log('Checking', device, id);
        const nav = page.locator('#views button').nth(index);
        if (device === 'mobile') {
          await page.locator('#mobile-view').selectOption(id);
        } else {
          await nav.click();
        }
        await page.waitForFunction(chosen => document.querySelector('#panel').dataset.ready === chosen, id).catch(async err => { throw new Error('Could not open '+id+' on '+device+': '+await page.locator('#panel').getAttribute('data-ready')+' '+page.url()+' '+await page.locator('#description').textContent()+' / '+err.message); });
        const inner = page.frameLocator('#panel');
        const demo = inner.locator('html[data-visual-study='+id+'] [data-demo]:visible').first();
        await demo.waitFor();
        const dimensions = await inner.locator('html').evaluate(el => [window.innerWidth, el.scrollWidth]);
        if (dimensions[1] > dimensions[0] + 3) throw Error(id+' overflows '+device+': '+dimensions.join('/'));
        if(device==='desktop') {
          await page.locator('#panel').scrollIntoViewIfNeeded();
          const png=path.join(output,id+'.png');
          await page.locator('#panel').screenshot({path:png});
          screenshots.push({id,label:await nav.textContent(),png});
        } else if(id==='origins') {
          await page.evaluate(()=>window.scrollTo(0,0));
          await page.screenshot({path:path.join(output,'mobile.png')});
        }
        await demo.click();
        const pin=inner.locator('[data-pin]:visible').first();
        await pin.waitFor();
        await pin.click();
        await page.waitForFunction(label=>Array.from(document.querySelectorAll('#pins strong')).some(n=>n.textContent.startsWith(label)),await nav.textContent());
        results.push({id,device,viewport:dimensions[0],content:dimensions[1],passageSaved:true});
      }
      await page.locator('#shelf').click();
      await page.locator('#notes').fill('Compare the passages in my reading.');
      const pending = page.waitForEvent('download');
      await page.locator('#download').click();
      const download = await pending;
      const md=fs.readFileSync(await download.path(),'utf8');
      if(!md.includes('Compare the passages') || !md.includes('https://center.study/post/'))throw Error('Draft export lacks sources or note');
      await page.reload();
      if(!await page.locator('#pins li').count())throw Error('Saved citations missing after reload');
      await context.close();
    }
    const sheet = await browser.newPage({viewport:{width:1680,height:1550},deviceScaleFactor:1});
    const cards=screenshots.map((s,i)=>'<article><h2>'+s.label+'</h2><img src="data:image/png;base64,'+fs.readFileSync(s.png).toString('base64')+'" alt=""></article>').join('');
    await sheet.setContent('<style>*{box-sizing:border-box}html{background:#eeeae1}body{margin:0;padding:32px 36px;font:19px Arial;color:#233f50}header{border-top:4px solid #173b51;padding-top:14px;margin-bottom:18px}h1{font:normal 42px Georgia;margin:5px 0}main{display:grid;grid-template-columns:1fr 1fr;gap:16px}article{background:#fffdf8;border:1px solid #c3c7be;padding:13px;overflow:hidden}h2{font:normal 25px Georgia;margin:0 0 7px}img{width:100%;display:block}</style><header>Center Study<h1>Six visual studies of the Katz corpus</h1></header><main>'+cards+'</main>');
    await sheet.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
    await sheet.locator('body').screenshot({path:path.join(output,'six-studies.png')});
    fs.writeFileSync(path.join(output,'browser-check.json'),JSON.stringify({browser:browser.version(),checks:results,exportAndReload:true},null,2)+'\n');
  } finally { await browser.close(); }
}
main().catch(err=>{console.error(err);process.exitCode=1});
