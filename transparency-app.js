(async()=>{
 'use strict';
 const api=window.KatoptronTransparency,$=id=>document.getElementById(id);
 function node(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
 function dated(value){return new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));}
 function link(parent,url,label){const safe=api.safeUrl(url);if(!safe)return;const a=node('a',label);a.href=safe;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);}
 function field(parent,label,value){const block=node('div',null,'request-field');block.append(node('h4',label),node('p',value));parent.append(block);}
 try{
  const response=await fetch('./data/government-request-outcomes.json',{cache:'no-store',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Correspondence snapshot HTTP '+response.status);
  const data=api.validate(await response.json()),totals=api.summary(data);
  $('transparencyDate').textContent='Mailbox review through '+dated(data.reviewed_through)+'. Dates use Pacific time; this is a reviewed snapshot, not a live inbox.';
  for(const [id,value] of [['requestsReviewed',totals.reviewed],['repliesReviewed',totals.replies],['recordsReviewed',totals.records],['accessBarriers',totals.barriers]])$(id).textContent=String(value);
  $('transparencyScope').textContent='These overlapping counts describe '+totals.reviewed+' selected requests, not a nationwide transparency score. '+totals.response_documents+' source document'+(totals.response_documents===1?' was':'s were')+' inspected. A procedural letter or release notice does not count as the requested records.';
  function render(){
   const rows=api.filter(data,$('requestSearch').value,$('requestFilter').value);
   $('requestStatus').textContent=rows.length+' of '+totals.reviewed+' reviewed requests shown.';
   const target=$('transparencyRequests');target.replaceChildren();
   if(!rows.length){target.append(node('p','No reviewed requests match this filter.','empty'));return;}
   for(const r of rows){
    const type=api.statuses[r.status],card=node('article',null,'request-card');card.id='request-'+r.id;
    const top=node('div',null,'request-top');top.append(node('span',type.label,'pill '+type.group),node('span',r.state,'request-state'));card.append(top);
    card.append(node('h3',r.agency),node('p',r.topic||r.requested_records,'request-question'));
    const dates='Requested '+dated(r.sent_date)+(r.response_date?' · Latest reviewed reply '+dated(r.response_date):'');
    card.append(node('p',dates,'meta'));
    card.append(node('p',r.response_summary));
    field(card,'Still unknown',r.still_unknown);
    const details=node('details',null,'request-detail');details.append(node('summary','Response history and next step'));
    field(details,'What was requested',r.requested_records);
    if(r.access_barrier)field(details,'Access step or restriction',r.access_barrier_detail);
    const events=node('ol',null,'request-events');
    for(const event of r.events){const item=node('li');item.append(node('time',dated(event.date)),node('span',event.summary));item.querySelector('time').dateTime=event.date;events.append(item);}
    details.append(events);
    if(type.group==='waiting')details.append(node('p',api.elapsed(r.sent_date,data.reviewed_through)+' calendar days between submission and this mailbox review. This is not a finding that a legal deadline was missed.','meta'));
    field(details,'Next step',r.next_step);
    field(details,'Evidence behind this entry',r.provenance.description);
    if(r.source_url){link(details,r.source_url,r.source_label||'Related public agency source');if(r.source_role)details.append(node('p',r.source_role,'meta'));}
    for(const doc of r.documents){
     const receipt=node('div',null,'document-receipt');receipt.append(node('strong',doc.name),node('p',doc.description));
     if(doc.printed_pages?.length)receipt.append(node('p','Reviewed printed pages: '+doc.printed_pages.join(', ')+'.','meta'));
     if(doc.historical_bytes_note)receipt.append(node('p',doc.historical_bytes_note,'meta'));
     if(doc.sha256)receipt.append(node('code','Original SHA-256: '+doc.sha256));
     if(doc.public_url)link(receipt,doc.public_url,'Open public source document');
     details.append(receipt);
    }
    if(r.limitations?.length)field(details,'What this does not establish',r.limitations.join(' '));
    card.append(details);target.append(card);
   }
  }
  $('requestSearch').addEventListener('input',render);$('requestFilter').addEventListener('change',render);render();
  function revealRequest(){
   if(!location.hash.startsWith('#request-'))return;
   let target=document.getElementById(location.hash.slice(1));
   if(!target){$('requestSearch').value='';$('requestFilter').value='all';render();target=document.getElementById(location.hash.slice(1));}
   if(target){const detail=target.querySelector('details');if(detail)detail.open=true;target.scrollIntoView({block:'start'});}
  }
  window.addEventListener('hashchange',revealRequest);revealRequest();
 }catch(error){
  $('requestStatus').textContent='The reviewed correspondence could not be loaded. Request outcomes are unknown until the source data is available.';
  $('transparencyDate').textContent='Review date unavailable.';
  $('transparencyRequests').replaceChildren();
  console.error('Transparency source unavailable:',error.message);
 }
})();
