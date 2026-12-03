import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../src/index.js';
import {publishedContact} from '../src/contact.js';
const catalog=phone=>({brand_id:'azarbio',revision:2,config:{phone,shipping:{base:0,freeAbove:null,cities:[]}},offers:[{external_code:'2500G',price:44900,quantity:2500,available:1}]});
const contacts=html=>[...html.matchAll(/href="(https:\/\/wa\.me\/[^" ]+|tel:[^" ]+)"/g)].map(m=>m[1]);

test('Published contact supports Moroccan and international formats and rejects unsafe input',()=>{
 for(const phone of ['0612345678','06 12 34 56 78','+212 612 345 678','00212612345678','212612345678','+212 (0)612345678','٠٦١٢٣٤٥٦٧٨','۰۶۱۲۳۴۵۶۷۸'])assert.equal(publishedContact({phone})?.number,'212612345678',phone);
 assert.equal(publishedContact({phone:'+33 6 12 34 56 78'}).number,'33612345678');
 for(const phone of [undefined,null,123,'','abc','061234','+2126123456789','+00000000','0612345678" onclick="bad','https://wa.me/212612345678','0612345678/0712345678'])assert.equal(publishedContact({phone}),null);
});

test('Every WhatsApp and telephone destination follows each fresh published catalog, including pending order and both information languages',async()=>{
 let phone='0612345678',requests=0;
 const env={CRM:{fetch:async req=>{requests++;assert.equal(new URL(req.url).pathname,'/api/storefront/azarbio');return Response.json(catalog(phone));}}};
 for(const next of ['0612345678','+212 712 345 678']){
  phone=next;const number=publishedContact({phone}).number;
  for(const host of ['azarbio.store','www.azarbio.store'])for(const pathname of ['/','/gros','/gros/']){
   const r=await worker.fetch(new Request('https://'+host+pathname,{headers:{cookie:'az_order_pending='+Date.now()}}),env),html=await r.text();
   assert.equal(r.status,200);assert(r.headers.get('cache-control').includes('no-store'));
   const urls=contacts(html);assert.equal(urls.length,11);
   assert.equal(urls.filter(u=>u.startsWith('https://wa.me/')).length,7);
   for(const url of urls)assert(url.startsWith('tel:+'+number)||url.startsWith('https://wa.me/'+number+'?text='));
   assert(!html.includes(next==='0612345678'?'212712345678':'212612345678'));
   assert(html.includes('تعديل الطلب عبر واتساب'));assert(html.includes(publishedContact({phone}).display));
  }
 }
 assert.equal(requests,12,'A new published catalog is read on each page request');
 for(const invalid of ['', '<script>bad</script>',undefined]){
  phone=invalid;const r=await worker.fetch(new Request('https://azarbio.store/'),env),html=await r.text();
  assert.equal(r.status,200);assert.equal(contacts(html).length,0);assert(html.includes('id="submitBtn"'));assert(html.includes('Coordonnées de contact temporairement indisponibles.'));assert(!html.includes('<script>bad</script>'));
 }
 for(const file of ['page.js','footer.js','contact.js'])assert(!/0708[\s]*101[\s]*099|212708101099/.test(fs.readFileSync(new URL('../src/'+file,import.meta.url),'utf8')),file+' retained an old contact');
});
