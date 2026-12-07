/* Reviewed correspondence is evidence about access, never a camera inventory. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.KatoptronTransparency=api;
})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const statuses=Object.freeze({
  no_reply_found:{label:'No later reply found',group:'waiting'},
  acknowledged:{label:'Request acknowledged',group:'waiting'},
  processing:{label:'Agency is processing',group:'waiting'},
  records_received:{label:'Requested records reviewed',group:'records'},
  partial_records:{label:'Some requested records reviewed',group:'records'},
  release_notified:{label:'Release announced; original not reviewed',group:'access'},
  protected_response:{label:'Protected response; contents unreviewed',group:'access'},
  residency_restricted:{label:'Access restricted by residency',group:'access'},
  requester_details_required:{label:'Requester details required',group:'follow_up'},
  referred:{label:'Another request channel required',group:'access'},
  policy_link_provided:{label:'Policy linked; requested records still open',group:'follow_up'},
  no_responsive_records:{label:'Agency reports no responsive records',group:'clarified'},
  withheld:{label:'Agency explicitly withheld records',group:'access'}
 });
 const barriers=new Set(['portal_login','protected_delivery','residency','request_channel','requester_details','withheld','fees']);
 function day(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Invalid evidence date');
  const time=Date.parse(value+'T00:00:00Z');
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==value)throw Error('Invalid evidence date');
  return time;
 }
 function elapsed(sent,through){return Math.max(0,Math.round((day(through)-day(sent))/86400000));}
 function safeUrl(value){
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
 }
 function validate(data){
  if(data?.schema_version!==1||!Array.isArray(data.requests))throw Error('Unrecognized transparency snapshot');
  const asOf=day(data.reviewed_through),ids=new Set();
  for(const r of data.requests){
   if(!/^[a-z0-9-]+$/.test(r.id||'')||ids.has(r.id)||!Object.hasOwn(statuses,r.status)||!r.agency||!r.state||!r.requested_records||!r.response_summary||!r.still_unknown||!r.next_step)throw Error('Incomplete or duplicated request evidence');
   ids.add(r.id);
   if(day(r.sent_date)>asOf||day(r.reviewed_on)>asOf||day(r.reviewed_on)<day(r.sent_date))throw Error('Request evidence has inconsistent dates');
   if(r.response_date&&(day(r.response_date)<day(r.sent_date)||day(r.response_date)>day(r.reviewed_on)))throw Error('Response date outside reviewed period');
   if(typeof r.agency_reply_reviewed!=='boolean'||typeof r.requested_records_reviewed!=='boolean')throw Error('Missing review boundary');
   if(r.agency_reply_reviewed&&!r.response_date)throw Error('Reviewed reply requires a received date');
   if(r.status==='no_reply_found'&&r.agency_reply_reviewed)throw Error('A reviewed reply cannot be labeled absent');
   if(r.requested_records_reviewed&&!['records_received','partial_records'].includes(r.status))throw Error('A notice or process letter is not requested records');
   if(['records_received','partial_records'].includes(r.status)&&!r.requested_records_reviewed)throw Error('Records must be examined before counting receipt');
   if(r.access_barrier!==null&&(!barriers.has(r.access_barrier)||!r.access_barrier_detail))throw Error('Unknown or unexplained access barrier');
   if(!Array.isArray(r.events)||!r.events.length||!Array.isArray(r.documents))throw Error('Missing source chronology');
   for(const event of r.events){
    if(day(event.date)<day(r.sent_date)||day(event.date)>day(r.reviewed_on)||!event.summary)throw Error('Invalid correspondence event');
   }
   if(!r.provenance?.kind||!r.provenance?.description)throw Error('Correspondence provenance missing');
   for(const doc of r.documents){
    if(!doc.name||!doc.kind||!doc.description||typeof doc.original_reviewed!=='boolean'||typeof doc.requested_record!=='boolean')throw Error('Invalid document receipt');
    if(doc.original_reviewed&&!/^[a-f0-9]{64}$/.test(doc.sha256||''))throw Error('Reviewed attachment requires an original-byte fingerprint');
    if(doc.public_url&&!safeUrl(doc.public_url))throw Error('Unsafe document source link');
   }
   if(r.requested_records_reviewed&&!r.documents.some(d=>d.original_reviewed&&d.requested_record))throw Error('Inspected requested records require a responsive original');
   if(r.source_url&&!safeUrl(r.source_url))throw Error('Unsafe public source link');
  }
  return data;
 }
 function summary(data){
  validate(data);
  return {
   reviewed:data.requests.length,
   replies:data.requests.filter(r=>r.agency_reply_reviewed).length,
   records:data.requests.filter(r=>r.requested_records_reviewed).length,
   barriers:data.requests.filter(r=>r.access_barrier!==null).length,
   waiting:data.requests.filter(r=>statuses[r.status].group==='waiting').length,
   response_documents:data.requests.flatMap(r=>r.documents).filter(d=>d.original_reviewed).length
  };
 }
 function filter(data,query,category){
  const q=String(query||'').trim().toLowerCase();
  return data.requests.filter(r=>(!q||[r.agency,r.state,r.requested_records,r.response_summary,r.still_unknown].join(' ').toLowerCase().includes(q))&&
   (category==='all'||!category||(category==='barriers'?r.access_barrier!==null:statuses[r.status].group===category)))
   .sort((a,b)=>(b.response_date||b.sent_date).localeCompare(a.response_date||a.sent_date)||a.agency.localeCompare(b.agency));
 }
 return Object.freeze({statuses,elapsed,safeUrl,validate,summary,filter});
});
