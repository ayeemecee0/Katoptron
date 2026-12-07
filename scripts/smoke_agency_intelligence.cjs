const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const problems=[];page.on('pageerror',e=>problems.push(e.message));
 const base=process.env.KATOPTRON_SMOKE_BASE||'http://127.0.0.1:8765/';
 try{
  let r=await page.goto(new URL('agency-xray.html',base).href,
    {waitUntil:'domcontentloaded',timeout:40000});
  assert.equal(r.status(),200);
  await page.waitForFunction(()=>document.querySelector('#status')
    ?.textContent?.includes('localities indexed'),null,{timeout:40000});
  await page.locator('#query').fill('Folsom');
  await page.locator('#list button').first().click();
  assert.ok((await page.locator('#profileTitle').textContent()).includes('Folsom'));
  await page.locator('#profileSources > summary').click();
  assert.equal(await page.locator('#metrics').isVisible(),true);
  const metrics=await page.locator('#metrics').textContent();
  assert.ok(metrics.includes('Government source-mapped positions'));
  assert.ok(metrics.includes('Flock vendor snapshots'));
  assert.ok((await page.locator('#portals').textContent()).includes('Vendor-reported cameras'));
  assert.ok((await page.locator('#identityMatches').textContent()).includes(
    'Exact original Flock transparency portal URL identifier'),
    'Original Flock portal exact-identity crosswalk missing from Folsom dossier');
  assert.ok((await page.locator('#identityMatches a').first().getAttribute('href'))
    .startsWith('https://transparency.flocksafety.com/'),
    'Crosswalk must cite the original Flock vendor portal URL');

  // Original vendor numbers may be unpublished: no implied zero counts.
  assert.ok((await page.locator('#unknowns').textContent()).includes('unknown'));
  await page.locator('#follow').click();
  await page.waitForURL(/government-watch\.html/, {timeout:16000});
  await page.waitForFunction(()=>document.querySelector('#status')
     ?.textContent?.includes('localities loaded'),null,{timeout:40000});
  await page.waitForFunction(()=>window.KatoptronWatchMail &&
     (document.querySelector('#watchAuthStatus')?.textContent?.includes('Sign in')||
      document.querySelector('#watchAuthStatus')?.textContent?.includes('Authenticated')),
     null,{timeout:40000});
  assert.equal(await page.locator('#watchSubscribe').isDisabled(),true,
    'Anonymous visitors cannot subscribe to government watch email');

  assert.ok((await page.locator('#cities').textContent()).includes('Folsom'));
  assert.ok((await page.locator('#updates').textContent()).includes('Vendor disclosure'));
  await page.locator('#review').click();
  assert.ok((await page.locator('#cities').textContent()).includes('0 unread'));
  // Confirm follow/unfollow doesn't require login or send private watch lists.
  const storage=await page.evaluate(()=>Object.keys(localStorage));
  assert.ok(storage.includes('katoptron-city-watch-v1'));
  r=await page.goto(new URL('sharing-explorer.html',base).href,
    {waitUntil:'domcontentloaded',timeout:16000});
  assert.equal(r.status(),200);
  await page.waitForFunction(()=>{
    const s=document.querySelector('#status')?.textContent||'';
    return s.includes('directional published links')||
           s.includes('source network unavailable')||
           s.includes('Verified external sharing dataset unavailable');
  },null,{timeout:60000});
  const sharingStatus=await page.locator('#status').textContent();
  assert.ok(sharingStatus.includes('directional published links'),sharingStatus);
  assert.ok((await page.locator('main').textContent()).includes('does not demonstrate'));
  await page.locator('#filter').fill('Portage IN PD');
  await page.locator('#cards button').first().click();
  await page.waitForFunction(()=>document.querySelector('#originalSummary')?.textContent?.includes('7 publisher-listed outbound'),
    null,{timeout:25000});
  assert.ok((await page.locator('#originalOutbound').textContent()).includes('U.S. Marshals'));
  assert.ok((await page.locator('#originalOutbound').textContent()).includes('Original government-published named access'));
  assert.ok((await page.locator('#originalOutbound a').first().getAttribute('href'))
    .includes('portagein.gov/547/Flock-Information-Center'));
  await page.locator('#filter').fill('Folsom CA PD');
  await page.locator('#cards button').first().click();
  assert.ok((await page.locator('#selectedName').textContent()).includes('Folsom'));
  assert.ok((await page.locator('#selectedContext').textContent()).includes('snapshot'));
  assert.ok((await page.locator('#outcount').textContent()).includes('directed outgoing'));
  assert.ok((await page.locator('#incount').textContent()).includes('incoming'));
  // Government-authenticated sharing is separate from the secondary graph.
  await page.locator('#filter').fill('Elk Grove CA PD');
  await page.locator('#cards button').first().click();
  await page.waitForFunction(()=>
   document.querySelector('#originalSummary')?.textContent?.includes('publisher-listed outbound'),
    null,{timeout:25000});
  assert.ok((await page.locator('#originalSummary').textContent()).includes('65 publisher-listed outbound'),
   'Elk Grove original government page must list 65 source-qualified recipients');
  assert.ok((await page.locator('#originalOutbound').textContent()).includes('Folsom CA PD'));
  assert.ok((await page.locator('#originalOutbound').textContent()).includes('Original government-published named access'));
  assert.ok((await page.locator('#originalOutbound a').first().getAttribute('href'))
   .startsWith('https://elkgrove.gov/'));
  await page.locator('#filter').fill('Folsom CA PD');
  await page.locator('#cards button').first().click();
  assert.ok((await page.locator('#originalInbound').textContent()).includes('Elk Grove Police Department'),
    'A recipient should see source-cited inbound government sharing without inventing reciprocal access');

  assert.deepEqual(problems,[]);
  console.log('AGENCY INTELLIGENCE PASS: live sourced X-Ray dossier, local watch persistence and reviewed-state, secondary access explorer');
 }catch(e){console.error('AGENCY INTELLIGENCE FAILED:',e.stack||e);console.error(problems.slice(0,5));process.exitCode=1}
 finally{await browser.close()}
})().catch(e=>{console.error('Agency browser test failed:',e.stack||e);process.exitCode=1});
