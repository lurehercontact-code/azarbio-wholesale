import test from 'node:test';import assert from 'node:assert/strict';import worker from '../src/index.js';import fs from 'node:fs';import {createHash} from 'node:crypto';import {VIDEO_PATH,VIDEO_SIZE,VIDEO_SHA256} from '../src/media.js';
const origin='https://azarbio.store',url=origin+VIDEO_PATH;
const bytes=Uint8Array.from({length:200},(_,i)=>i),seen=[];
const env={CRM:{fetch(){throw Error('Media must not call CRM');}},ASSETS:{fetch:async req=>{seen.push(req);const p=new URL(req.url).pathname;return new Response(req.method==='HEAD'?null:bytes,{headers:{'content-type':p.endsWith('.mp4')?'video/mp4':'image/svg+xml','content-length':String(bytes.length),etag:'"video-version"','last-modified':'Fri, 04 Dec 2026 12:00:00 GMT'}});}}};
const get=(range,extra={})=>worker.fetch(new Request(url,{headers:{...(range?{Range:range}:{}),...extra}}),env);
test('Only approved MP4 serves exact single/open/suffix ranges with HSTS and no CRM access',async()=>{
 for(const [range,start,end] of [['bytes=0-1',0,1],['bytes=32-99',32,99],['bytes=150-',150,199],['bytes=-20',180,199],['bytes=190-999',190,199]]){
  const r=await get(range);assert.equal(r.status,206);assert.equal(r.headers.get('content-range'),`bytes ${start}-${end}/200`);assert.equal(r.headers.get('content-length'),String(end-start+1));assert.equal(r.headers.get('accept-ranges'),'bytes');assert.equal(r.headers.get('strict-transport-security'),'max-age=86400');assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes.slice(start,end+1));assert.equal(seen.at(-1).headers.get('range'),null);
 }
 const other=await worker.fetch(new Request(origin+'/gros/assets/azarbio-hero-fixed.svg',{headers:{Range:'bytes=0-1'}}),env);assert.equal(other.status,200);assert.equal(seen.at(-1).headers.get('range'),'bytes=0-1');
});
test('Video ranges handle validators, HEAD, malformed and unsatisfiable requests safely',async()=>{
 for(const range of ['bytes=200-','bytes=100-50','bytes=-0','bytes=999999999999999999999-']){const r=await get(range);assert.equal(r.status,416);assert.equal(r.headers.get('content-range'),'bytes */200');assert.equal((await r.arrayBuffer()).byteLength,0);}
 for(const range of ['items=0-1','bytes=0-1,3-4','bytes=-','nonsense']){const r=await get(range);assert.equal(r.status,200);assert.equal((await r.arrayBuffer()).byteLength,200);}
 for(const validator of ['"old-version"','W/"video-version"','Thu, 03 Dec 2026 12:00:00 GMT','invalid'])assert.equal((await get('bytes=0-1',{'If-Range':validator})).status,200);
 for(const validator of ['"video-version"','Fri, 04 Dec 2026 12:00:00 GMT'])assert.equal((await get('bytes=0-1',{'If-Range':validator})).status,206);
 const head=await worker.fetch(new Request(url,{method:'HEAD',headers:{Range:'bytes=0-1'}}),env);assert.equal(head.status,200);assert.equal(head.headers.get('content-length'),'200');assert.equal((await head.arrayBuffer()).byteLength,0);
 const redirect=await worker.fetch(new Request(url.replace('https:','http:'),{headers:{Range:'bytes=0-1'}}),env);assert.equal(redirect.status,308);
});
test('Partial video streams slice across asset chunks without buffering the full file',async()=>{
 let canceled=false;const streamEnv={ASSETS:{fetch:async()=>new Response(new ReadableStream({start(c){c.enqueue(bytes.slice(0,50));c.enqueue(bytes.slice(50,100));c.enqueue(bytes.slice(100));},cancel(){canceled=true;}}),{headers:{'content-length':'200','content-type':'video/mp4'}})}};
 const r=await worker.fetch(new Request(url,{headers:{Range:'bytes=45-54'}}),streamEnv);assert.equal(r.status,206);assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes.slice(45,55));assert(canceled);
});
test('Published video metadata matches the asset and ranges work when the asset binding omits Content-Length',async()=>{
 const b=fs.readFileSync(new URL('../public'+VIDEO_PATH,import.meta.url));assert.equal(b.length,VIDEO_SIZE);assert.equal(createHash('sha256').update(b).digest('hex'),VIDEO_SHA256);
 const e={ASSETS:{fetch:async()=>new Response(b,{headers:{'content-type':'video/mp4'}})}};
 for(const [range,start,end] of [['bytes=0-1',0,1],['bytes=-1024',b.length-1024,b.length-1]]){const r=await worker.fetch(new Request(url,{headers:{Range:range}}),e);assert.equal(r.status,206);assert.equal(r.headers.get('content-range'),`bytes ${start}-${end}/${b.length}`);assert.deepEqual(Buffer.from(await r.arrayBuffer()),b.subarray(start,end+1));}
});

test('Legacy silent video remains byte-range compatible for already open pages',async()=>{const data=fs.readFileSync(new URL('../public/gros/assets/azarbio-15s-silent.mp4',import.meta.url));const e={ASSETS:{fetch:async()=>new Response(data,{headers:{'content-type':'video/mp4'}})}};const r=await worker.fetch(new Request(origin+'/gros/assets/azarbio-15s-silent.mp4',{headers:{Range:'bytes=0-1'}}),e);assert.equal(r.status,206);assert.equal(r.headers.get('content-range'),'bytes 0-1/2596998');assert.deepEqual(Buffer.from(await r.arrayBuffer()),data.subarray(0,2));});
