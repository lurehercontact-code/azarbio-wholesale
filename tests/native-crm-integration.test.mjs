import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {storeFixture} from '../../cod-crm-cloudflare/tests/helpers/storefront-db.mjs';
import {storefrontPublic} from '../../cod-crm-cloudflare/src/storefront.js';
import {ingest} from '../../cod-crm-cloudflare/src/domain.js';
import {admitSubmitter,recordSubmitter} from '../../cod-crm-cloudflare/src/submitters.js';
import worker from '../src/index.js';
test('real native CRM checkout plus independent worker creates durable orders for every wholesale offer',async()=>{
const f=await storeFixture(),raw=f.DB.raw,config=fs.readFileSync(new URL('../catalog-fix-candidate.json',import.meta.url),'utf8');
raw.prepare("UPDATE offers SET external_code='2500G' WHERE brand_id='azarbio' AND id='azarbio-2500g'").run();
raw.prepare("INSERT INTO storefronts(brand_id,slug,draft,draft_revision,published,published_revision,updated_at,updated_by) VALUES('azarbio','azarbio',?,2,?,2,?,'owner')").run(config,config,new Date().toISOString());
raw.prepare("INSERT INTO sources(id,brand_id,name,url,secret_hash,active) VALUES('storefront-azarbio','azarbio','AzarBio','https://azarbio.store','local-only',1)").run();
raw.prepare("INSERT INTO movements(id,sku,kind,delta,reason,actor) VALUES(?,'fruits-mix','opening',100000,'Local checkout verification','owner')").run(crypto.randomUUID());
const deps={body:r=>r.json(),ingest,admitSubmitter,recordSubmitter},env={CRM:{fetch:async r=>{try{return await storefrontPublic(r,f.env,new URL(r.url),deps);}catch(e){return Response.json({ok:false,error:e.message},{status:e.status||500});}}}};
let i=0;
for(const [code,grams,amount] of [['2500G',2500,449],['5KG',5000,749],['10KG',10000,1399]]){
 const b={name:'TEST local only',phone:'060000000'+(++i),city:'Casablanca',offer_package:code,revision:2,event_id:crypto.randomUUID(),consent_order:'yes'};
 const submit=()=>worker.fetch(new Request('https://azarbio.store/gros/order',{method:'POST',headers:{origin:'https://azarbio.store','content-type':'application/json'},body:JSON.stringify(b)}),env);
 const r=await submit(),j=await r.json();assert.equal(r.status,200,JSON.stringify(j));assert(j.order_id);assert.equal(j.order_total,amount);const order=raw.prepare('SELECT brand_id,total,shipping,source_id FROM orders WHERE id=?').get(j.order_id);assert.equal(order.brand_id,'azarbio');assert.equal(order.total,amount*100);assert.equal(order.shipping,0);assert.equal(order.source_id,'storefront-azarbio');const item=raw.prepare('SELECT quantity FROM order_items WHERE order_id=?').get(j.order_id);assert.equal(item.quantity,grams);const receipt=raw.prepare("SELECT order_id FROM storefront_receipts WHERE brand_id='azarbio' AND event_id=?").get(b.event_id);assert.equal(receipt.order_id,j.order_id);const retry=await (await submit()).json();assert.equal(retry.order_id,j.order_id);assert.equal(retry.duplicate,true);
}
assert.equal(raw.prepare("SELECT COUNT(*) n FROM orders WHERE brand_id='azarbio'").get().n,3);console.log('3 durable local CRM orders, 3 idempotent retries, no production mutation');
});