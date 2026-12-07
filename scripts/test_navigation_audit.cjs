'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const core=['./index.html','./agency-xray.html','./records.html#transparency','./research-workspace.html'];
for(const filename of ['index.html','agency-xray.html','records.html','research-workspace.html']){
 const html=fs.readFileSync(path.join(root,filename),'utf8');
 const nav=html.match(/<nav\b[^>]*aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
 assert.ok(nav,filename+' must have primary navigation');
 const links=[...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(links,core,filename+' must offer the same four main workflows');
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const archive=html.match(/<section\b[^>]*id="research-library"[\s\S]*?<\/section>/)?.[0];
assert.ok(archive&&/<details\b/.test(archive),'Specialist tools remain reachable in an expandable section');
for(const filename of ['professional-intelligence.html','government-watch.html','submit.html',
 'community-map.html','nearby.html','records.html','portals.html',
 'accountability.html','agency-intelligence-hub.html','pilot-research.html','pilot-dossiers.html',
 'research-plans.html','nationwide-policy.html','nationwide-source-monitor.html',
 'nationwide-research-leads.html','nationwide-document-review.html','agency-evidence-conversion.html',
 'new-state-policy-originals.html','agency-audit.html','mn-alpr-audits.html',
 'original-acquisition.html','sharing-explorer.html','analytics.html','research-acquisition.html']){
 assert.ok(archive.includes('href="./'+filename+'"'),'Specialist route preserved: '+filename);
 assert.ok(fs.existsSync(path.join(root,filename)),'Specialist page must exist: '+filename);
}
console.log('NAVIGATION_AUDIT_PASS: 4 consistent core links, specialist evidence archive accessible, no deletes');
