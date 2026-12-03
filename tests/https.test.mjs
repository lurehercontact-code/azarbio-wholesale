import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const catalog={brand_id:'azarbio',revision:2,config:{shipping:{base:0,freeAbove:null,cities:[]}},offers:[{external_code:'2500G',price:44900,quantity:2500,available:1}]};

test('HTTP upgrades preserve host, path and encoded attribution before calling any backend',async()=>{
 const env=new Proxy({}, {get(){assert.fail('HTTP must not reach CRM, assets or checkout');}});
 for(const host of ['azarbio.store','www.azarbio.store']){
  for(const path of ['/','/gros','/gros/','/details','/api/storefront/azarbio','/gros/assets/azarbio-hero-fixed.svg']){
   for(const method of ['GET','HEAD']){
    const suffix=path+'?utm_source=meta&utm_campaign=lot%2B1&ad_id=123&next=%2Fgros';
    const response=await worker.fetch(new Request('http://'+host+suffix,{method}),env);
    assert.equal(response.status,308);
    assert.equal(response.headers.get('location'),'https://'+host+suffix);
    assert.equal(response.headers.get('strict-transport-security'),null);
    assert.equal(await response.text(),'');
   }
  }
  const response=await worker.fetch(new Request('http://'+host+'/gros/order',{method:'POST',body:'synthetic-only'}),env);
  assert.equal(response.status,308);
  assert.equal(response.headers.get('location'),'https://'+host+'/gros/order');
 }
});

test('HTTPS pages stay successful with scoped HSTS and existing security headers',async()=>{
 const env={CRM:{fetch:async()=>Response.json(catalog)}};
 for(const host of ['azarbio.store','www.azarbio.store']){
  for(const method of ['GET','HEAD']){
   const response=await worker.fetch(new Request('https://'+host+'/',{method}),env);
   assert.equal(response.status,200);
   assert.equal(response.headers.get('location'),null);
   assert.equal(response.headers.get('strict-transport-security'),'max-age=86400');
   assert.equal(response.headers.get('x-azarbio-page'),'wholesale-independent');
   assert.equal(response.headers.get('x-frame-options'),'DENY');
   const body=await response.text();
   if(method==='HEAD')assert.equal(body,'');else assert.match(body,/449 DH/);
  }
 }
});

test('HTTPS checkout preserves the receipt and every cookie while adding HSTS',async()=>{
 const env={CRM:{fetch:async req=>{
  if(req.method==='GET')return Response.json(catalog);
  const response=Response.json({ok:true,order_id:'synthetic-receipt',order_total:449,duplicate:false});
  response.headers.append('Set-Cookie','__Host-thanna_shop=synthetic; Path=/; Secure; HttpOnly');
  return response;
 }}};
 const response=await worker.fetch(new Request('https://azarbio.store/gros/order',{method:'POST',headers:{Origin:'https://azarbio.store','Content-Type':'application/json'},body:JSON.stringify({name:'Synthetic',phone:'0600000000',city:'Casablanca',offer_package:'2500G',revision:2,event_id:'synthetic-https-test',consent_order:'yes'})}),env);
 assert.equal(response.status,200);
 assert.equal((await response.json()).order_id,'synthetic-receipt');
 assert.equal(response.headers.get('strict-transport-security'),'max-age=86400');
 const cookies=response.headers.getSetCookie();
 assert(cookies.some(c=>c.startsWith('__Host-thanna_shop=')));
 assert(cookies.some(c=>c.startsWith('az_order_pending=')));
});

test('HTTPS errors and immutable asset responses also receive HSTS',async()=>{
 const error=await worker.fetch(new Request('https://azarbio.store/gros/order'),{});
 assert.equal(error.status,405);
 assert.equal(error.headers.get('strict-transport-security'),'max-age=86400');
 const asset=await worker.fetch(new Request('https://azarbio.store/gros/assets/image.svg'),{ASSETS:{fetch:async()=>Response.redirect('https://azarbio.store/gros/assets/version.svg',302)}});
 assert.equal(asset.status,302);
 assert.equal(asset.headers.get('location'),'https://azarbio.store/gros/assets/version.svg');
 assert.equal(asset.headers.get('strict-transport-security'),'max-age=86400');
});

test('other brands and AzarBio subdomains are outside the transport policy',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async()=>new Response('pass-through',{status:200,headers:{'X-Origin':'preserved'}});
 try{
  for(const origin of ['http://vitamor.ma','https://www.vitamor.ma','http://other.azarbio.store','https://other.azarbio.store']){
   const response=await worker.fetch(new Request(origin+'/unchanged'),{});
   assert.equal(response.status,200);
   assert.equal(response.headers.get('location'),null);
   assert.equal(response.headers.get('strict-transport-security'),null);
   assert.equal(await response.text(),'pass-through');
  }
 }finally{globalThis.fetch=previous;}
});
