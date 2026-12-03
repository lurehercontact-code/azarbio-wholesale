import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {trackingSource} from '../src/tracking.js';
import worker from '../src/index.js';

const config={metaPixelId:'1114950737910507',gaId:'G-GWDREPDPJC',clarityId:'ygx63c3vf8'};
const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};
function harness({session=storage(),local=storage(),url='https://azarbio.store/?utm_source=meta&campaign_id=campaign-a&adset_id=set-a&ad_id=ad-a',fetcher=async()=>Response.json({ok:true})}={}){
 const windowEvents={},documentEvents={},scripts=[],requests=[],fields={};
 const element=(extra={})=>({listeners:{},addEventListener(name,fn){(this.listeners[name]||=[]).push(fn);},...extra});
 fields.leadForm=element();fields.offerPackage=element({value:'2500G'});fields.offerSelect=element({value:'2500G'});
 const cards=[element({dataset:{offer:'2500G',price:'449'}}),element({dataset:{offer:'5KG',price:'749'}})];
 const nativeFetch=async(url,init)=>{requests.push({url,payload:JSON.parse(init.body)});return fetcher(url,init);};
 const window={crypto:webcrypto,sessionStorage:session,localStorage:local,location:new URL(url),fetch:nativeFetch,setTimeout:()=>1,clearTimeout(){},addEventListener:(name,fn)=>{(windowEvents[name]||=[]).push(fn);}};
 const document={referrer:'https://www.facebook.com/',readyState:'loading',head:{appendChild:s=>scripts.push(s)},createElement:()=>({}),getElementById:id=>fields[id]||null,querySelectorAll:()=>cards,addEventListener:(name,fn)=>{(documentEvents[name]||=[]).push(fn);}};
 const sandbox=vm.createContext({window,document,URLSearchParams,AbortController,console});
 vm.runInContext('('+trackingSource+')('+JSON.stringify(config)+')',sandbox);
 const fireReady=()=>{for(const fn of documentEvents.DOMContentLoaded||[])fn();};
 const meta=name=>window.fbq.queue.filter(args=>args[0]==='trackSingle'&&args[2]===name);
 const ga=name=>window.dataLayer.filter(args=>args[0]==='event'&&args[1]===name);
 const fire=(el,name,event={})=>{for(const fn of el.listeners[name]||[])fn({target:el,...event});};
 return {window,document,windowEvents,fields,cards,scripts,requests,fireReady,meta,ga,fire,nativeFetch,sandbox};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const payload={offer_package:'2500G',event_id:'receipt-event-123'};
const receipt={ok:true,order_id:'synthetic-order',order_total:451,event_id:payload.event_id,duplicate:false};

test('tracking targets only AzarBio, leaves fetch intact, and does not invent consent or purchases',async()=>{
 const h=harness();h.fireReady();await tick();
 assert.equal(h.window.fetch,h.nativeFetch);
 assert.equal(h.meta('PageView').length,1);assert.equal(h.meta('ViewContent').length,1);
 assert.equal(h.meta('Lead').length,0);assert.equal(h.meta('Purchase').length,0);
 assert.equal(h.window.fbq.loaded,true);
 assert.deepEqual(Array.from(h.window.fbq.queue[0]),['set','autoConfig',false,config.metaPixelId]);
 assert(h.window.fbq.queue.filter(a=>a[0]==='trackSingle').every(a=>a[1]===config.metaPixelId));
 assert.equal(h.requests.length,2);assert.deepEqual(h.requests.map(r=>r.payload.event),['visit','view_product']);
 assert(!JSON.stringify(h.window.dataLayer).includes('consent'));
 assert(!JSON.stringify(h.window.fbq.queue).includes('grant'));
});

test('attribution and session survive direct reload; a new campaign does not inherit an old ad ID',()=>{
 const session=storage(),first=harness({session}),initial=first.window.AzarBioTracking.context();
 const direct=harness({session,url:'https://azarbio.store/gros'}).window.AzarBioTracking.context();
 assert.equal(direct.session_id,initial.session_id);assert.equal(direct.ad_id,'ad-a');assert.equal(direct.campaign_id,'campaign-a');assert.equal(direct.landing_page,initial.landing_page);
 const next=harness({session,url:'https://azarbio.store/?utm_source=google'}).window.AzarBioTracking.context();
 assert.equal(next.utm_source,'google');assert.equal(next.ad_id,'');assert.equal(next.campaign_id,'');
});

test('lost initial response recovers once from a duplicate receipt with server value and stable event ID',()=>{
 const local=storage(),h=harness({local});
 assert.equal(h.window.AzarBioTracking.receipt(payload,{...receipt,duplicate:true}),true);
 assert.equal(h.window.AzarBioTracking.receipt(payload,receipt),true);
 assert.equal(h.meta('Lead').length,1);assert.equal(h.ga('generate_lead').length,1);assert.equal(h.ga('form_error').length,0);
 const event=h.meta('Lead')[0];assert.equal(event[3].value,451);assert.equal(event[4].eventID,payload.event_id);
 assert.equal(h.ga('generate_lead')[0][2].send_to,config.gaId);
 const reload=harness({local});reload.window.AzarBioTracking.receipt(payload,{...receipt,duplicate:true});assert.equal(reload.meta('Lead').length,0);
 assert.equal(h.scripts.length,3);
});

test('incomplete, ignored, mismatched or invalid receipts never create leads',()=>{
 const h=harness();
 for(const result of [{ok:true},{...receipt,order_id:''},{...receipt,order_total:NaN},{...receipt,order_total:-1},{...receipt,ignored:true},{...receipt,event_id:'another-event'}])assert.equal(h.window.AzarBioTracking.receipt(payload,result),false);
 assert.equal(h.meta('Lead').length,0);
 h.window.AzarBioTracking.error('Error containing customer phone 0612345678','2500G');
 assert.equal(h.ga('form_error')[0][2].error_type,'submit_failed');
 assert(!JSON.stringify(h.window.dataLayer).includes('0612345678'));
});

test('storage restrictions do not break checkout attribution or in-page lead deduplication',()=>{
 const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
 const h=harness({session:blocked,local:blocked});assert.match(h.window.AzarBioTracking.context().session_id,/^[a-f0-9-]{36}$/);
 h.window.AzarBioTracking.receipt(payload,receipt);h.window.AzarBioTracking.receipt(payload,receipt);assert.equal(h.meta('Lead').length,1);
});

test('CRM retry uses the same event ID after a network failure',async()=>{
 let available=false;
 const h=harness({fetcher:async()=>{if(!available)throw Error('offline');return Response.json({ok:true});}});
 h.fireReady();await tick();const first=h.requests.map(r=>r.payload.id);available=true;
 for(const fn of h.windowEvents.online)fn();await tick();
 assert.deepEqual(h.requests.slice(2).map(r=>r.payload.id),first);
 for(const fn of h.windowEvents.online)fn();await tick();assert.equal(h.requests.length,4);
});

test('form and dropdown interactions emit a single checkout start, including keyboard offer selection',async()=>{
 const h=harness();h.fireReady();
 h.fire(h.fields.leadForm,'input');h.fire(h.fields.leadForm,'change');h.window.AzarBioTracking.beginCheckout('5KG');
 h.fire(h.fields.offerSelect,'change');h.fire(h.cards[1],'keydown',{key:'Enter'});await tick();
 assert.equal(h.meta('InitiateCheckout').length,1);assert.equal(h.ga('begin_checkout').length,1);assert.equal(h.ga('form_start').length,1);
 assert.equal(h.ga('offer_selected').length,2);assert.equal(h.requests.filter(r=>r.payload.event==='begin_checkout').length,1);
});

test('dropdown input tracks the new offer before its change handler updates the hidden field',()=>{
 const h=harness();h.fireReady();h.fields.offerSelect.value='5KG';
 h.fire(h.fields.leadForm,'input',{target:h.fields.offerSelect});
 assert.equal(h.meta('InitiateCheckout')[0][3].value,749);
 assert.deepEqual(Array.from(h.meta('InitiateCheckout')[0][3].content_ids),['5KG']);
});

const origin='https://azarbio.store';
const event={event:'visit',id:'11111111-1111-4111-8111-111111111111',session_id:'22222222-2222-4222-8222-222222222222'};
const eventRequest=(body=event,from=origin)=>new Request(origin+'/gros/events',{method:'POST',headers:{Origin:from,'Content-Type':'application/json'},body:JSON.stringify(body)});
test('event gateway pins the AzarBio endpoint and strips PII, brand selection and extra fields',async()=>{
 let submitted;
 const env={CRM:{fetch:async req=>{assert.equal(req.url,'https://www.azarbio.store/api/storefront/azarbio/events');assert.equal(req.headers.get('origin'),'https://www.azarbio.store');submitted=await req.json();return Response.json({ok:true});}}};
 const response=await worker.fetch(eventRequest({...event,brand_id:'vitamor',phone:'synthetic-only',name:'synthetic-only',value:1}),env);
 assert.equal(response.status,200);assert.deepEqual(submitted,{...event,product_id:''});assert.equal(response.headers.get('strict-transport-security'),'max-age=86400');
});

test('event gateway rejects forged conversion claims, foreign origins and oversized requests',async()=>{
 const env={CRM:{fetch(){assert.fail('Rejected event reached CRM');}}};
 for(const name of ['order_success','Lead','Purchase'])assert.equal((await worker.fetch(eventRequest({...event,event:name}),env)).status,400);
 assert.equal((await worker.fetch(eventRequest(event,'https://foreign.example'),env)).status,403);
 assert.equal((await worker.fetch(eventRequest({...event,id:'invalid'}),env)).status,400);
 assert.equal((await worker.fetch(eventRequest({...event,event:'view_product',product_id:'300G'}),env)).status,400);
 assert.equal((await worker.fetch(eventRequest({...event,padding:'x'.repeat(2100)}),env)).status,413);
 assert.equal((await worker.fetch(new Request(origin+'/gros/events'),env)).status,405);
});

test('event service failures stay separate from checkout and expose no upstream internals',async()=>{
 const rate={CRM:{fetch:async()=>Response.json({ok:false,error:'internal detail'},{status:429})}};
 let response=await worker.fetch(eventRequest(),rate);assert.equal(response.status,429);assert.equal((await response.json()).error,'too_many_requests');
 response=await worker.fetch(eventRequest(),{CRM:{fetch:async()=>{throw Error('private connection detail');}}});assert.equal(response.status,503);assert.equal((await response.json()).error,'events_unavailable');
});
