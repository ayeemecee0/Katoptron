'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.KATOPTRON_SMOKE_BASE||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  fs.mkdirSync(path.resolve('artifacts'),{recursive:true});
  for(const width of [1365,390])for(const filename of ['index.html','agency-xray.html','research-workspace.html']){
   await page.setViewportSize({width,height:900});
   const response=await page.goto(new URL(filename,base).href,{waitUntil:'domcontentloaded'});
   assert.equal(response.status(),200);
   await page.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{});
   assert.deepEqual(await page.locator('nav[aria-label="Main navigation"] a').allTextContents(),['Map','Agencies','Transparency','Research']);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),filename+' overflows at '+width);
   if(filename==='index.html'){
    assert.equal(await page.locator('#mapOptions').getAttribute('open'),null);
    assert.equal(await page.locator('#routeTools').getAttribute('open'),null);
    assert.ok(await page.locator('#mapSearch').isVisible());
    assert.ok(await page.locator('.transparency-callout').isVisible());
   }
   if(filename==='agency-xray.html')assert.equal(await page.locator('#verifiedOriginals').getAttribute('open'),null);
   await page.screenshot({path:path.resolve('artifacts',filename.replace('.html','')+'-'+width+'.png'),fullPage:true});
  }
  console.log('SIMPLE_PAGES_BROWSER_PASS: four core workflows, collapsed advanced tools, mobile/desktop overflow and screenshots');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
