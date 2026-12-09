/** Exercise the offline release, including a persistent notebook in a clean browser profile. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const [html, directory, blind] = process.argv.slice(2);
if (!html || !directory) throw new Error('Usage: node check_workbench.cjs workbench.html output-directory');

async function downloadText(page, button) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', {name:button, exact:true}).click();
  const download = await pending;
  return fs.readFile(await download.path(), 'utf8');
}

async function exercise(browser, mobile) {
  const name = mobile ? 'mobile' : 'desktop';
  const viewport = mobile ? {width:390,height:844} : {width:1440,height:1000};
  const context = await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,
    acceptDownloads:true,reducedMotion:'reduce',offline:true});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror',error=>errors.push(String(error)));
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(path.resolve(html)).href);
  await page.getByRole('heading',{name:'Deferral',exact:true}).waitFor();
  let overflow = await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
  assert.equal(overflow,false,name+' reader has horizontal overflow');
  await page.screenshot({path:path.join(directory,name+'.png'),animations:'disabled'});
  await page.locator('#tab-period').click();
  await page.locator('#periodMatrix').waitFor();
  assert.match(await page.locator('#periodStats').innerText(),/611 eligible works/);
  assert.match(await page.locator('#periodLiteral').textContent(),/17 of 47.*while 0 have/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false,name+' heatmap overflows page');
  await page.screenshot({path:path.join(directory,name+'-matrix.png'),animations:'disabled'});
  await page.locator('#periodSearch').fill('succession');
  const heatCell=page.locator('#periodMatrix button[data-concept="succession"][data-total="175"]');
  assert.equal(await heatCell.getAttribute('data-count'),'46');
  assert.equal(await heatCell.innerText(),'26.3%');
  await heatCell.click();
  assert.match(await page.locator('#periodDetail').innerText(),/46 of 175 eligible works/);
  assert(await page.locator('#periodDetail a[href*="#p-"]').count()>0);
  await page.getByRole('button',{name:'Open concept reader',exact:true}).click();
  if (mobile) {
    await page.locator('#railToggle').click();
    assert.equal(await page.locator('#railToggle').getAttribute('aria-expanded'),'true');
  }
  await page.locator('#search').fill('Succession');
  await page.locator('#index').getByRole('button',{name:'Succession',exact:true}).click();
  await page.getByRole('heading',{name:'Succession',exact:true}).first().waitFor();
  if(mobile) assert.equal(await page.locator('#railToggle').getAttribute('aria-expanded'),'false');
  await page.locator('#reader .controls select').filter({has:page.locator('option[value="substack"]')}).selectOption('substack');
  const cards=page.locator('#reader .witness:visible');
  await cards.first().waitFor();
  assert((await cards.count())>=2,'Expected at least two succession passages in Substack');
  await cards.first().getByText('Read the whole paragraph',{exact:false}).click();
  const visibleSource=cards.first().locator('a[href*="#p-"]').first();
  assert.match(await visibleSource.getAttribute('href'),/^https:\/\/center\.study\/post\/.+#p-\d+$/);
  for(let i=0;i<2;i++) await page.locator('#reader').getByRole('button',{name:'Pin passage',exact:true}).first().click();
  await page.locator('#tab-cases').click();
  await page.getByRole('button',{name:'Open reading sequence',exact:true}).click();
  assert.match(await page.locator('#cases h1').innerText(),/succession|successor/i);
  await page.locator('#cases').getByRole('button',{name:/All research cases/}).click();
  await page.getByRole('button',{name:'Examine evidence',exact:true}).first().click();
  await page.getByRole('heading',{name:'Competing reading',exact:true}).waitFor();
  await page.locator('#tab-notes').click();
  await page.getByLabel('Your reading notes',{exact:true}).fill('Research desk persistence check.');
  await page.getByLabel('Your annotation for passage 1',{exact:true}).fill('Compare the holder and the office.');
  let saved = JSON.parse(await downloadText(page,'Export JSON'));
  assert.equal(saved.pins.length,2);
  assert.notEqual(saved.pins[0].sourceId,saved.pins[1].sourceId);
  for(const p of saved.pins) {
    assert.match(p.bodySha256,/^[a-f0-9]{64}$/);
    assert(p.quotation.length && p.end>p.start && p.paragraph>0);
  }
  assert.equal(saved.pins[0].annotation,'Compare the holder and the office.');
  const markdown=await downloadText(page,'Export Markdown');
  assert(markdown.includes(saved.pins[0].url) && markdown.includes(saved.pins[1].bodySha256));
  await page.reload(); await page.locator('#reader h1').waitFor();
  await page.locator('#tab-notes').click();
  assert.equal(await page.getByLabel('Your reading notes',{exact:true}).inputValue(),'Research desk persistence check.');
  assert.notEqual(await page.locator('#notes .compare select').nth(0).inputValue(),await page.locator('#notes .compare select').nth(1).inputValue());
  overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
  assert.equal(overflow,false,name+' notebook has horizontal overflow');
  if(blind) {
    await page.goto(pathToFileURL(path.resolve(blind)).href);
    const revealed=page.locator('.witnesses a[href*="#p-"]');
    assert.equal(await revealed.count(),0);
    await page.getByRole('radio').nth(2).check();
    await page.getByRole('button',{name:'Record and reveal',exact:true}).click();
    assert.equal(await revealed.count(),2);
    for(const link of await revealed.all()) assert.match(await link.innerText(),/\d{4}.*¶\d+/);
  }
  assert.deepEqual(errors,[]);
  await context.close();
  return {device:name,viewport,offline:true,checks:['period denominator and share','literal-vs-coded calibration','matrix drill-through and source link','concept index','source filter','paragraph expansion','two distinct source pins','reading sequence','competing interpretation','JSON and Markdown downloads','notebook persistence','comparison','horizontal layout','no JavaScript exceptions',...(blind?['blind rating before dated-source reveal']:[])]};
}
(async()=>{
  await fs.mkdir(directory,{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
  try {
    const results=[];
    for(const mobile of [false,true]) results.push(await exercise(browser,mobile));
    const manifest={browser:'Chromium '+browser.version(),sourceCommit:process.env.GITHUB_SHA||null,results};
    await fs.writeFile(path.join(directory,'browser-qa.json'),JSON.stringify(manifest,null,2)+'\n');
    console.log(JSON.stringify(manifest));
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
