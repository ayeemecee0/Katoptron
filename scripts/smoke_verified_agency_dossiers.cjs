'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const base=process.env.KATOPTRON_SMOKE_BASE||'http://127.0.0.1:8765/';
  // Keep locality UI checks deterministic; the original-document checks below
  // still load the repository's reviewed government manifests unchanged.
  const localityFixtures=['Folsom','Anaheim','Bakersfield','Carlsbad','Davis',
   'Elk Grove','Fremont','Irvine','Napa','Oakland'].map(city=>({
    jurisdiction_label:city+', CA',event_type:'published_policy',
    title:'Locality navigation test fixture',summary:'Synthetic UI test record',
    event_date:'2026-01-01',source_url:'https://example.gov/source'
   }));
  await page.route(/\/rest\/v1\//,route=>{
   const table=new URL(route.request().url()).pathname.split('/').pop();
   return route.fulfill({status:200,contentType:'application/json',
    headers:{'access-control-allow-origin':'*'},
    body:JSON.stringify(table==='flock_accountability_events'?localityFixtures:[])});
  });
  const res=await page.goto(new URL('agency-xray.html',base).href,{waitUntil:'domcontentloaded',timeout:25000});
  assert.equal(res.status(),200);
  await page.waitForFunction(()=>document.querySelector('#status')?.textContent?.includes('10 source-backed localities indexed'));
  assert.equal(await page.locator('#query').isVisible(),true);
  assert.equal(await page.locator('#list button').count(),8);
  assert.equal(await page.locator('#verifiedOriginals').evaluate(e=>e.open),false);
  assert.equal(await page.locator('#governmentDocket').evaluate(e=>e.open),false);
  assert.equal(await page.locator('#municipalSources').evaluate(e=>e.open),false);
  assert.ok(await page.locator('#profile').evaluate(e=>Boolean(
   e.compareDocumentPosition(document.querySelector('#verifiedOriginals'))&Node.DOCUMENT_POSITION_FOLLOWING)),
   'Locality profiles must precede the specialist source collections');
  await page.locator('#query').fill('Folsom');
  await page.locator('#list button').click();
  assert.equal(await page.locator('#profile').isVisible(),true);
  assert.equal(await page.locator('#gaps').isVisible(),true);
  assert.equal(await page.locator('#profileSources').evaluate(e=>e.open),false);
  assert.match(await page.locator('#profileTitle').textContent(),/Folsom/);
  await page.locator('#query').fill('No such locality');
  assert.match(await page.locator('#list').textContent(),/does not establish that surveillance is absent/);
  await page.locator('#clear').click();
  await page.waitForFunction(()=>document.querySelector('#originalStatus')?.textContent?.includes('18 source-identified agency dossiers'),
   null,{timeout:18000});
  assert.equal(await page.locator('#originalList button').count(),18);
  assert.match(await page.locator('#originalStatus').textContent(),/25 original-page-reviewed documents/);
  assert.match(await page.locator('#verifiedOriginals').textContent(),/not live camera verification/);
  await page.locator('#verifiedOriginals > summary').click();
  await page.locator('#originalSearch').fill('Oklahoma City');
  assert.equal(await page.locator('#originalList button').count(),1);
  await page.locator('#originalList button').first().click();
  assert.equal(await page.locator('#originalDossier').getAttribute('hidden'),null);
  assert.match(await page.locator('#originalTitle').textContent(),/Oklahoma City · OK/);
  assert.equal(await page.locator('#originalDocuments article').count(),4);
  assert.match(await page.locator('#originalDocuments').textContent(),/executed 2026 federal-access amendment/);
  assert.match(await page.locator('#originalDocuments').textContent(),/not a final vote/);
  assert.match(await page.locator('#originalDocuments').textContent(),/not proof that \$270,000 was spent/);
  assert.match(await page.locator('#originalDocuments').textContent(),/109 partner organizations/);
  assert.match(page.url(),/original=oklahoma-city-ok/);
  const urls=await page.locator('#originalDocuments a').evaluateAll(as=>as.map(a=>a.href));
  assert.ok(urls.length>=7);
  assert.ok(urls.every(x=>x.startsWith('https://www.okc.gov/')&&/#page=\d+/.test(x)));
  await page.locator('#originalSearch').fill('Kittitas');
  assert.equal(await page.locator('#originalList button').count(),1);
  await page.locator('#originalList button').first().click();
  assert.equal(await page.locator('#originalDocuments article').count(),1);
  assert.match(await page.locator('#originalDocuments').textContent(),/DRAFT/);
  assert.match(await page.locator('#originalDocuments').textContent(),/Neither the draft nor its training reference verifies/i);
  assert.match(await page.locator('#originalSummary').textContent(),/not live device timestamps/);
  await page.locator('#originalSearch').fill('Moline');
  await page.locator('#originalList button').first().click();
  assert.equal(await page.locator('#originalDocuments article').count(),2);
  assert.match(await page.locator('#originalDocuments').textContent(),/signed contract pause/i);
  assert.match(await page.locator('#originalDocuments').textContent(),/not proof that the devices were actually removed/i);
  await page.locator('#originalSearch').fill('Dakota County');
  await page.locator('#originalList button').first().click();
  assert.equal(await page.locator('#originalDocuments article').count(),1);
  assert.match(await page.locator('#originalDocuments').textContent(),/43 NCIC confirmed matches/);
  assert.match(await page.locator('#originalDocuments').textContent(),/not independently audited arrests/);
  await page.locator('#originalSearch').fill('Providence');
  await page.locator('#originalList button').first().click();
  assert.match(await page.locator('#originalDocuments').textContent(),/General Order 350.05/);
  await page.locator('#originalSearch').fill('Brookings');
  await page.locator('#originalList button').first().click();
  assert.match(await page.locator('#originalDocuments').textContent(),/Policy 13D1/);
  assert.match(await page.locator('#waOriginalExtensionStatus').textContent(),/11 additional Washington agency-authored original policies/);
  assert.match(await page.locator('#waOriginalExtensionStatus').textContent(),/Sultan attribution mismatch remains held/);
  await page.locator('#originalSearch').fill('Federal Way');
  assert.equal(await page.locator('#originalList button').count(),1);
  await page.locator('#originalList button').first().click();
  const fed=await page.locator('#originalDocuments').textContent();
  assert.match(fed,/historical and proposed equipment statements/);
  assert.match(fed,/four fixed cameras/);
  assert.match(fed,/proposed/);
  assert.match(fed,/not proof any individual camera is active today/);
  const fa=await page.locator('#originalDocuments a').evaluateAll(as=>as.map(a=>a.href));
  assert.ok(fa.every(url=>url.includes('VersionId=JcuQlvcVLto6Q5fk_OmaJyS6wRaFqqW.')));
  await page.locator('#originalSearch').fill('Mukilteo');
  await page.locator('#originalList button').first().click();
  assert.match(await page.locator('#originalDocuments').textContent(),/attorney general registration date not policy date/);
  await page.locator('#originalSearch').fill('Black Diamond');
  await page.locator('#originalList button').first().click();
  assert.match(await page.locator('#originalDocuments').textContent(),/Original state-linked ALPR department policy document/);
  await page.locator('#originalSearch').fill('Green Bay');
  assert.equal(await page.locator('#originalList button').count(),1);
  await page.locator('#originalList button').first().click();
  assert.equal(await page.locator('#originalDocuments article').count(),4);
  const gb=await page.locator('#originalDocuments').textContent();
  assert.match(gb,/443,664 unique plate reads/);
  assert.match(gb,/30-day maximum/);
  assert.match(gb,/proposes reducing ordinary ALPR plate-read retention to seven days/);
  assert.match(gb,/Original date unverified/);
  assert.match(gb,/not independently confirmed/);
  assert.match(gb,/not known to be adopted/);
  assert.ok((await page.locator('#originalDocuments a').evaluateAll(as=>as.map(a=>a.href)))
   .every(url=>url.startsWith('https://www.greenbaywi.gov/')&&/#page=\d+/.test(url)));
  await page.locator('#originalSearch').fill('Sultan');
  assert.equal(await page.locator('#originalList button').count(),0);
  assert.match(await page.locator('#originalList').textContent(),/Unknown is not zero cameras/);
  await page.locator('#originalClear').click();
  assert.equal(await page.locator('#originalList button').count(),18);
  assert.equal(await page.locator('#originalDossier').getAttribute('hidden'),'');
  assert.ok(!page.url().includes('original='));
  assert.equal(errors.length,0,errors.join('; '));
  await page.goto(new URL('agency-xray.html?original=moline-police-il',base).href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#originalTitle')?.textContent?.includes('Moline Police Department'),null,{timeout:18000});
  assert.equal(await page.locator('#verifiedOriginals').evaluate(e=>e.open),true);
  assert.equal(await page.locator('#originalDossier').isVisible(),true);
  assert.equal(await page.locator('#originalDocuments article').count(),2);
  await page.goto(new URL('agency-xray.html?place=folsom%7CCA#portals',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#profile:not([hidden])').waitFor();
  assert.match(await page.locator('#profileTitle').textContent(),/Folsom/);
  assert.equal(await page.locator('#profileSources').evaluate(e=>e.open),true);
  assert.equal(await page.locator('#portals').isVisible(),true);
  await page.goto(new URL('agency-xray.html#governmentDocketSearch',base).href,{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#governmentDocketSearch').isVisible(),true);
  await page.evaluate(()=>{location.hash='#originalSearch';});
  await page.locator('#originalSearch').waitFor({state:'visible'});
  assert.equal(await page.locator('#verifiedOriginals').evaluate(e=>e.open),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+3),false);
  assert.deepEqual(errors,[]);
  console.log('AGENCY X-RAY ORIGINAL DOSSIERS CHROMIUM PASS: locality-first search, visible evidence gaps, collapsed collections, direct-link and hash expansion; 18 independently typed agency profiles, 25 sources, historical/proposed/other policy tiers and source links');
 }finally{await browser.close();}
})().catch(e=>{console.error('AGENCY X-RAY ORIGINAL DOSSIERS FAILED',e);process.exit(1);});
