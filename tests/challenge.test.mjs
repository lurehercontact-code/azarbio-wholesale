import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import worker from '../src/index.js';
import {challengeSource} from '../src/challenge.js';

const catalog={brand_id:'azarbio',revision:3,config:{shipping:{base:0,freeAbove:null,cities:[]}},offers:[{external_code:'2500G',quantity:2500,price:44900,available:1}]};
const payload={name:'Isolated challenge',phone:'0600000000',city:'Casablanca',offer_package:'2500G',event_id:'challenge-stable-event',revision:3,consent_order:'yes'};
const request=body=>new Request('https://azarbio.store/gros/order',{method:'POST',headers:{origin:'https://azarbio.store','content-type':'application/json'},body:JSON.stringify(body)});
test('Challenge gateway preserves only the public sitekey, forwards bounded token and stable receipt identity',async()=>{
 const submitted=[];const env={CRM:{fetch:async req=>{
  if(req.method==='GET')return Response.json(catalog);
  const b=await req.json();submitted.push(b);
  return b.turnstile_token==='synthetic-only'?Response.json({ok:true,order_id:'isolated-receipt',order_total:449}):Response.json({ok:false,error:'challenge_required',sitekey:'public-sitekey',internal:'must-not-leak'},{status:403});
 }}};
 const initial=await worker.fetch(request(payload),env);assert.equal(initial.status,403);assert.deepEqual(await initial.json(),{ok:false,error:'challenge_required',sitekey:'public-sitekey'});assert(initial.headers.get('cache-control').includes('no-store'));
 const retry=await worker.fetch(request({...payload,turnstile_token:'synthetic-only',order_total:1}),env);assert.equal(retry.status,200);const receipt=await retry.json();assert.equal(receipt.order_total,449);assert.equal(receipt.event_id,payload.event_id);assert(!JSON.stringify(receipt).includes('synthetic-only'));
 assert.equal(submitted[0].event_id,submitted[1].event_id);assert.equal(submitted[1].turnstile_token,'synthetic-only');assert.equal(submitted[1].order_total,undefined);
 for(const token of [123,{},'x'.repeat(2049)])assert.equal((await worker.fetch(request({...payload,turnstile_token:token}),env)).status,400);
 assert.equal(submitted.length,2);
});
test('Invalid upstream challenge configuration and service failures fail closed without a success receipt',async()=>{
 for(const result of [{ok:false,error:'challenge_required',sitekey:'<script>unsafe</script>'},{ok:false,error:'challenge_required'},{ok:false,error:'challenge_unavailable'}]){
  const env={CRM:{fetch:async req=>Response.json(req.method==='GET'?catalog:result,{status:req.method==='GET'?200:403})}};
  const r=await worker.fetch(request(payload),env);assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false,error:'challenge_unavailable'});
 }
 const r=await worker.fetch(new Request('https://azarbio.store/'),{CRM:{fetch:async()=>Response.json(catalog)}});
 const csp=r.headers.get('content-security-policy');assert.match(csp,/script-src[^;]+https:\/\/challenges.cloudflare.com/);assert.match(csp,/frame-src https:\/\/challenges.cloudflare.com/);
 const html=await r.text();assert(html.includes(challengeSource));for(const s of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Function(s[1]);
});
function harness({sdk=true}={}){
 const nodes={},scripts=[],timers=new Map(),removed=[];let id=0,options;
 for(const key of ['az-challenge','az-challenge-widget','az-challenge-cancel'])nodes[key]={hidden:true,listeners:{},replaceChildren(){},scrollIntoView(){},focus(){},addEventListener(name,fn){this.listeners[name]=fn;}};
 const window={};const api={render(host,opts){options=opts;return 'widget-'+(++id);},remove:id=>removed.push(id)};if(sdk)window.turnstile=api;
 const document={getElementById:id=>nodes[id],createElement:()=>({remove(){this.removed=true;}}),head:{appendChild:script=>scripts.push(script)}};
 const context={window,document,setTimeout:(fn,ms)=>{const key=++id;timers.set(key,{fn,ms});return key;},clearTimeout:key=>timers.delete(key)};
 vm.runInNewContext(challengeSource,context);
 return {window,nodes,scripts,timers,removed,api,options:()=>options,tick:async()=>{await Promise.resolve();await Promise.resolve();}};
}
test('Browser challenge is lazy, uses action order and removes a solved widget without retaining its token',async()=>{
 const h=harness();assert.equal(h.scripts.length,0);const p=h.window.AzarBioChallenge.solve('public-sitekey');await h.tick();assert.equal(h.nodes['az-challenge'].hidden,false);assert.equal(h.options().action,'order');assert.equal(h.options()['response-field'],false);
 h.options().callback('synthetic-only');assert.equal(await p,'synthetic-only');assert.equal(h.nodes['az-challenge'].hidden,true);assert.equal(h.removed.length,1);assert.equal(h.timers.size,0);
});
test('Widget errors, expiration, timeout and cancellation reject and permit a fresh solve',async()=>{
 for(const [callback,error] of [['error-callback','challenge_failed'],['expired-callback','challenge_expired'],['timeout-callback','challenge_timeout'],['cancel','challenge_cancelled'],['timer','challenge_timeout']]){
  const h=harness();const p=h.window.AzarBioChallenge.solve('public-sitekey'),rejection=assert.rejects(p,new RegExp(error));await h.tick();
  if(callback==='cancel')h.nodes['az-challenge-cancel'].listeners.click();else if(callback==='timer')[...h.timers.values()].find(t=>t.ms===120000).fn();else h.options()[callback]();
  await rejection;assert.equal(h.nodes['az-challenge'].hidden,true);
  const retry=h.window.AzarBioChallenge.solve('public-sitekey');await h.tick();h.options().callback('fresh-token');assert.equal(await retry,'fresh-token');
 }
});
test('Blocked SDK and cancelled SDK load do not hang, render late widgets or reuse stale script promises',async()=>{
 const h=harness({sdk:false});let p=h.window.AzarBioChallenge.solve('public-sitekey');let rejected=assert.rejects(p,/challenge_unavailable/);assert.equal(h.scripts.length,1);h.scripts[0].onerror();await rejected;
 p=h.window.AzarBioChallenge.solve('public-sitekey');rejected=assert.rejects(p,/challenge_cancelled/);assert.equal(h.scripts.length,2);h.nodes['az-challenge-cancel'].listeners.click();h.window.turnstile=h.api;h.scripts[1].onload();await rejected;await h.tick();assert.equal(h.options(),undefined);
 const retry=h.window.AzarBioChallenge.solve('public-sitekey');await h.tick();h.options().callback('fresh-token');assert.equal(await retry,'fresh-token');
});
