import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import worker from '../src/index.js';

test('AzarBio contact changes only on native CRM publication without changing Vitamor or redeploying the Worker',async()=>{
 const root=pathToFileURL(path.resolve(process.env.AZARBIO_CRM_WORKSPACE||'../cod-crm-cloudflare')+path.sep);
 const [{storeFixture},{boutiquesAPI,storefrontPublic}]=await Promise.all([import(new URL('tests/helpers/storefront-db.mjs',root)),import(new URL('src/storefront.js',root))]);
 const f=await storeFixture(),raw=f.DB.raw;
 try{
  const vitamorBefore=raw.prepare("SELECT * FROM storefronts WHERE brand_id='vitamor'").get();
  const config=structuredClone(f.config);config.name='AzarBio';config.phone='0612345678';config.shipping={base:0,freeAbove:null,cities:[]};config.coupons=[];config.offerEdits=[];
  config.products=[{...config.products[0],id:'azarbio-fruits',visible:true,comingSoon:false,offerCodes:['2500G','5KG','10KG']}];
  raw.prepare("UPDATE offers SET external_code='2500G' WHERE brand_id='azarbio' AND id='azarbio-2500g'").run();
  raw.prepare("INSERT INTO storefronts(brand_id,slug,draft,draft_revision,published,published_revision,updated_at,updated_by) VALUES('azarbio','azarbio',?,1,?,1,?,'owner')").run(JSON.stringify(config),JSON.stringify(config),new Date().toISOString());
  const env={CRM:{fetch:r=>storefrontPublic(r,f.env,new URL(r.url),{})}};
  const page=async()=>{const r=await worker.fetch(new Request('https://azarbio.store/'),env);assert.equal(r.status,200);return r.text();};
  const admin=async(action,revision)=>{const req=new Request(f.origin+'/api/boutiques/azarbio/'+action,{method:'POST',headers:{origin:f.origin,'content-type':'application/json'},body:JSON.stringify({revision,config})});return boutiquesAPI(req,f.env,new URL(req.url),f.owner,r=>r.json());};
  assert((await page()).includes('https://wa.me/212612345678?'));
  config.phone='+212 712 345 678';await admin('save',1);
  let html=await page();assert(html.includes('https://wa.me/212612345678?'));assert(!html.includes('212712345678'));
  await admin('publish',2);
  html=await page();assert(html.includes('https://wa.me/212712345678?'));assert(html.includes('07 12 34 56 78'));assert(!html.includes('212612345678'));
  assert.equal(raw.prepare("SELECT published_revision FROM storefronts WHERE brand_id='azarbio'").get().published_revision,2);
  assert.deepEqual(raw.prepare("SELECT * FROM storefronts WHERE brand_id='vitamor'").get(),vitamorBefore);
  assert.equal(raw.prepare('SELECT COUNT(*) n FROM orders').get().n,0);
 }finally{raw.close();}
});

test('native CRM persists every offer, attribution and linked funnel; retries are idempotent',async()=>{
 const root=process.env.AZARBIO_CRM_WORKSPACE?pathToFileURL(path.resolve(process.env.AZARBIO_CRM_WORKSPACE)+path.sep):new URL('../../cod-crm-cloudflare/',import.meta.url);
 assert(fs.existsSync(new URL('tests/helpers/storefront-db.mjs',root)),'Set AZARBIO_CRM_WORKSPACE to the native CRM checkout; this gate must not use a mocked backend.');
 const [{storeFixture},{storefrontPublic},{ingest},{admitSubmitter,recordSubmitter},{storefrontStats}]=await Promise.all([
  import(new URL('tests/helpers/storefront-db.mjs',root)),import(new URL('src/storefront.js',root)),import(new URL('src/domain.js',root)),import(new URL('src/submitters.js',root)),import(new URL('src/storefront-stats.js',root))
 ]);
 const previousFetch=globalThis.fetch;globalThis.fetch=()=>{throw Error('External network forbidden in native integration test');};
 const f=await storeFixture(),raw=f.DB.raw;
 try{
  // Synthetic published config only; never read release backups or production SQL.
  const config=structuredClone(f.config);config.name='AzarBio';config.shipping={base:0,freeAbove:null,cities:[]};config.coupons=[];config.offerEdits=[];
  config.products=[{...config.products[0],id:'azarbio-fruits',visible:true,comingSoon:false,offerCodes:['2500G','5KG','10KG']}];
  raw.prepare("UPDATE offers SET external_code='2500G' WHERE brand_id='azarbio' AND id='azarbio-2500g'").run();
  raw.prepare("INSERT INTO storefronts(brand_id,slug,draft,draft_revision,published,published_revision,updated_at,updated_by) VALUES('azarbio','azarbio',?,2,?,2,?,'owner')").run(JSON.stringify(config),JSON.stringify(config),new Date().toISOString());
  raw.prepare("INSERT OR IGNORE INTO sources(id,brand_id,name,url,secret_hash,active) VALUES('storefront-azarbio','azarbio','AzarBio','https://azarbio.store','local-only',1)").run();
  raw.prepare("INSERT INTO movements(id,sku,kind,delta,reason,actor) VALUES(?,'fruits-mix','opening',100000,'Isolated integration test','owner')").run(crypto.randomUUID());
  const deps={body:r=>r.json(),ingest,admitSubmitter,recordSubmitter},env={CRM:{fetch:async r=>{try{return await storefrontPublic(r,f.env,new URL(r.url),deps);}catch(e){return Response.json({ok:false,error:e.message},{status:e.status||500});}}}};
  const post=(endpoint,body)=>worker.fetch(new Request('https://azarbio.store/gros/'+endpoint,{method:'POST',headers:{origin:'https://azarbio.store','content-type':'application/json'},body:JSON.stringify(body)}),env);
  let i=0;
  for(const [code,grams,amount]of [['2500G',2500,449],['5KG',5000,749],['10KG',10000,1399]]){
   const session=crypto.randomUUID();
   for(const event of ['visit','view_product','begin_checkout']){
    const b={event,id:crypto.randomUUID(),session_id:session,product_id:event==='view_product'?code:''};
    assert.equal((await post('events',b)).status,200);
    assert.equal((await post('events',b)).status,200);
   }
   const body={name:'Synthetic integration',phone:'060000000'+(++i),city:'Casablanca',offer_package:code,revision:2,event_id:crypto.randomUUID(),session_id:session,consent_order:'yes',utm_source:'meta',campaign_id:'synthetic-campaign',adset_id:'synthetic-adset',ad_id:'synthetic-ad',order_total:1};
   const response=await post('order',body),result=await response.json();assert.equal(response.status,200,JSON.stringify(result));assert.equal(result.event_id,body.event_id);assert.equal(result.order_total,amount);
   const order=raw.prepare('SELECT brand_id,total,shipping,source_id,utm,ad_id FROM orders WHERE id=?').get(result.order_id);assert.equal(order.brand_id,'azarbio');assert.equal(order.source_id,'storefront-azarbio');assert.equal(order.total,amount*100);assert.equal(order.shipping,0);assert.equal(JSON.parse(order.utm).campaign_id,body.campaign_id);assert.equal(JSON.parse(order.utm).adset_id,body.adset_id);assert.equal(order.ad_id,body.ad_id);
   assert.equal(raw.prepare('SELECT quantity FROM order_items WHERE order_id=?').get(result.order_id).quantity,grams);
   const receipt=raw.prepare("SELECT order_id,payload FROM storefront_receipts WHERE brand_id='azarbio' AND event_id=?").get(body.event_id);assert.equal(receipt.order_id,result.order_id);assert.equal(JSON.parse(receipt.payload).session_id,session);
   const retry=await(await post('order',body)).json();assert.equal(retry.order_id,result.order_id);assert.equal(retry.event_id,body.event_id);assert.equal(retry.duplicate,true);
  }
  assert.equal(raw.prepare("SELECT COUNT(*) n FROM orders WHERE brand_id='azarbio'").get().n,3);
  assert.equal(raw.prepare("SELECT COUNT(*) n FROM storefront_events WHERE brand_id='azarbio'").get().n,9);
  const stats=await storefrontStats(f.DB,'azarbio');assert.equal(stats.funnel.visited_sessions,3);assert.equal(stats.funnel.checkout_sessions,3);assert.equal(stats.funnel.ordered_sessions,3);assert.equal(stats.funnel.linked_orders,3);assert.equal(stats.funnel.unlinked_orders,0);assert.equal(stats.funnel.conversion_rate,100);
  assert.equal(raw.prepare("SELECT COUNT(*) n FROM orders WHERE brand_id='vitamor'").get().n,0);
 }finally{raw.close();globalThis.fetch=previousFetch;}
});
