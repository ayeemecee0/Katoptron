'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const api=require('../transparency.js');
const raw=fs.readFileSync(path.join(root,'data/government-request-outcomes.json'),'utf8');
const data=JSON.parse(raw),byState=state=>data.requests.find(r=>r.state===state);
assert.equal(data.reviewed_through,'2026-12-07');
assert.deepEqual(api.summary(data),{reviewed:10,replies:8,records:1,barriers:6,waiting:5,response_documents:2});
assert.equal(byState('Colorado').status,'partial_records');
assert.equal(byState('Michigan').requested_records_reviewed,false,'An administrative attachment is not the requested minutes');
assert.equal(byState('Michigan').documents[0].requested_record,false);
for(const state of ['New York','Ohio'])assert.equal(byState(state).requested_records_reviewed,false,'A delivery notification is not an inspected record');
assert.match(byState('New York').response_summary,/March 2021/);
assert.equal(byState('Virginia').status,'residency_restricted');
for(const state of ['Wisconsin','California']){
 assert.equal(byState(state).status,'no_reply_found');
 assert.equal(byState(state).agency_reply_reviewed,false);
 assert.equal(byState(state).access_barrier,null,'No matched reply is not a proven refusal or portal restriction');
 assert.match(byState(state).response_summary,/reviewed mailbox/);
}
for(const state of ['Texas','Minnesota'])assert.equal(byState(state).response_date,'2026-10-29','Near-midnight UTC mail is dated in Pacific time');
assert.equal(api.elapsed('2026-10-29','2026-12-07'),39);
assert.equal(api.elapsed('2026-10-30','2026-12-07'),38);
assert.equal(api.elapsed('2026-12-07','2026-12-07'),0);
assert.throws(()=>api.elapsed('2026-02-30','2026-12-07'),/date/);
assert.equal(api.filter(data,'colorado','records').length,1);
assert.equal(api.filter(data,'Michigan','records').length,0);
assert.equal(api.filter(data,'','barriers').length,6);
assert.equal(api.filter(data,'no such agency','all').length,0);
assert.equal(api.filter(data,'','all')[0].state,'New York');
for(const url of ['javascript:alert(1)','http://agency.gov','https://user:password@agency.gov/','data:text/html,test'])assert.equal(api.safeUrl(url),null);
assert.equal(api.safeUrl('https://agency.gov/policy.pdf#page=4'),'https://agency.gov/policy.pdf#page=4');
function rejected(change,pattern){const copy=structuredClone(data);change(copy);assert.throws(()=>api.validate(copy),pattern);}
rejected(d=>{d.requests[0].id=d.requests[1].id;},/duplicated/);
rejected(d=>{d.requests[0].status='withholding_assumed';},/Incomplete/);
rejected(d=>{d.requests[0].status='toString';},/Incomplete/);
rejected(d=>{d.requests[0].response_date='2027-01-01';},/Response date/);
rejected(d=>{d.requests[0].requested_records_reviewed=true;},/not requested records/);
rejected(d=>{d.requests[0].status='records_received';d.requests[0].requested_records_reviewed=true;},/responsive original/);
rejected(d=>{d.requests[0].status='no_reply_found';},/cannot be labeled absent/);
rejected(d=>{d.requests.find(r=>r.state==='Colorado').documents[0].sha256='not-a-hash';},/fingerprint/);
rejected(d=>{d.requests.find(r=>r.state==='Colorado').documents[0].public_url='javascript:alert(1)';},/Unsafe/);

// The public artifact must never ship an inbox locator, a protected link or requester contact details.
assert.doesNotMatch(raw,/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
assert.doesNotMatch(raw,/mail\.google\.com|outlook\.office365\.com\/Encryption|safelinks\.protection|govqa\.us\/.*(?:[?&](?:token|auth|id)=)/i);
assert.doesNotMatch(raw,/"(?:message_id|thread_id|attachment_id|private_message_id|requester_name|requester_email|requester_address|requester_phone)"/i);
assert.doesNotMatch(raw,/\/workspace\/|file:\/\/|sandbox:/i);

const historical=JSON.parse(fs.readFileSync(path.join(root,'data/investigative-government-request-outcomes-2026-10-29.json'),'utf8'));
assert.equal(historical.requests.length,6,'The old dated snapshot remains intact');
assert.equal(historical.requests.filter(r=>r.records_received).length,0);
console.log('TRANSPARENCY_PASS: ten sourced outcomes, reply/record separation, Pacific dates, access limits, private-data exclusions and historical snapshot');
