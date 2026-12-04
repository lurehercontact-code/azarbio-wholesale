import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import worker from '../src/index.js';
import {videoSource} from '../src/video.js';
const offers=[{external_code:'2500G',price:44900,quantity:2500,available:2},{external_code:'5KG',price:74900,quantity:5000,available:2},{external_code:'10KG',price:139900,quantity:10000,available:2}];
async function page(rows=offers){return (await worker.fetch(new Request('https://azarbio.store/'),{CRM:{fetch:async()=>Response.json({brand_id:'azarbio',revision:3,config:{phone:'0612345678',shipping:{base:0,freeAbove:null,cities:[]}},offers:rows})}})).text();}
test('CRO hierarchy, catalog-driven costs, owner-approved testimonials/fruits restored and no original AAC',async()=>{
 const html=await page();let last=-1;for(const marker of ['class="hero wrap"','id="product-video"','id="offers"','id="business"','<div class="fruit-grid"','id="testimonials"','id="order"']){const pos=html.indexOf(marker);assert(pos>last,marker);last=pos;}
 for(const cost of ['8.98 DH','7.49 DH','7.00 DH'])assert(html.includes(cost));
 assert(html.includes('بدا تجارتك بـ<bdi>449 درهم</bdi> فقط!'));
 assert(!/التوصيل|الشحن|livraison|azarbio-15s-audio/.test(html));
 assert.equal((html.match(/<article class="testimonial-card">/g)||[]).length,4);
 assert.equal((html.match(/<div class="fruit">/g)||[]).length,6);
 for(const fruit of ['فريز','بنان','مانجا','كيوي','تفاح','جاك فروت'])assert(html.includes('<b>'+fruit+'</b>'));
 assert(!fs.existsSync(new URL('../public/gros/assets/azarbio-15s-audio.mp4',import.meta.url)));
 assert(html.includes('بيع 100%'));assert(html.includes('ماشي ربح صافي مضمون'));
 for(const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Function(m[1]);
});
test('Entry price, quantity and best-unit label adapt to unavailable/repriced published offers',async()=>{
 let html=await page(offers.map(o=>({...o,available:o.external_code==='2500G'?0:2})));
 assert(html.includes('بدا تجارتك بـ<bdi>749 درهم</bdi> فقط!'));assert(!html.includes('data-offer="2500G"'));assert(html.includes('5 كيلو تقدر تقسّمها'));assert(html.includes('حتى لـ100 ساشي'));
 html=await page(offers.map(o=>({...o,price:o.external_code==='2500G'?50125:o.external_code==='10KG'?200000:o.price})));
 assert(html.includes('501.25 DH'));assert(html.includes('10.03 DH'));
 const card=html.match(/<article[^>]+data-offer="5KG"[\s\S]*?<\/article>/)[0];assert(card.includes('أفضل سعر للكيلو'));
});
function videoHarness({reduced=false,saver=false,blocked=false,observer=true,audio=false}={}){
 const nodes={},events={},observers=[],listeners={},mediaListeners={};let loaded=0,played=0;
 const video={dataset:{audio:String(audio),source:'/gros/assets/azarbio-15s-natural.mp4'},paused:true,muted:false,attrs:{},getAttribute(k){return this.attrs[k]},set src(v){this.attrs.src=v},load(){loaded++},async play(){played++;if(blocked){const e=Error('blocked');if(blocked==='abort')e.name='AbortError';throw e;}this.paused=false},pause(){this.paused=true},addEventListener(k,fn){listeners[k]=fn}};
 for(const id of ['az-video-play','az-video-sound','az-video-sound-label','az-video-status','az-video-card','az-video-invitation']){const classes=new Set();nodes[id]={hidden:true,attrs:{},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle(k,on){on?classes.add(k):classes.delete(k)},contains:k=>classes.has(k)},addEventListener(k,fn){this[k]=fn},setAttribute(k,v){this.attrs[k]=v}};}nodes['az-product-video']=video;
 const mq={matches:reduced,addEventListener(k,fn){mediaListeners.reduced=fn}},connection={saveData:saver,addEventListener(k,fn){mediaListeners.saver=fn}};
 const window={addEventListener(){},matchMedia:()=>mq,...(observer?{IntersectionObserver:true}:{})};
 const document={readyState:'complete',hidden:false,getElementById:k=>nodes[k],addEventListener(k,fn){events[k]=fn}};
 class IO{constructor(fn){this.fn=fn;observers.push(this)}observe(){}}
 vm.runInNewContext(videoSource,{window,document,navigator:{connection},IntersectionObserver:IO,setTimeout:()=>1,clearTimeout(){}});
 return {nodes,video,document,events,mq,connection,mediaListeners,counts:()=>({loaded,played}),visible:async on=>{observers[0].fn([{isIntersecting:on,intersectionRatio:on?1:0}]);await new Promise(r=>setImmediate(r));},click:async()=>{await nodes['az-video-play'].click();await new Promise(r=>setImmediate(r));}};
}
test('Video stays unloaded offscreen, autoplays muted when visible and pauses outside/tab hidden',async()=>{
 const h=videoHarness();assert.deepEqual(h.counts(),{loaded:0,played:0});assert.equal(h.video.muted,true);assert.equal(h.nodes['az-video-sound'].hidden,true);
 await h.visible(true);assert.equal(h.video.paused,false);assert.equal(h.counts().loaded,1);await h.visible(false);assert.equal(h.video.paused,true);
 await h.visible(true);h.document.hidden=true;h.events.visibilitychange();assert.equal(h.video.paused,true);
});
test('Reduced-motion/data-saver/manual pause and autoplay rejection keep manual access without tracking',async()=>{
 for(const options of [{reduced:true},{saver:true},{observer:false}]){const h=videoHarness(options);if(options.observer!==false)await h.visible(true);assert.equal(h.counts().loaded,0);await h.click();assert.equal(h.video.paused,false);await h.click();assert.equal(h.video.paused,true);}
 const h=videoHarness({blocked:true});await h.visible(true);assert(h.nodes['az-video-status'].textContent.includes('اضغط'));assert.equal(h.video.paused,true);
 assert(!/fbq|gtag|AzarBioTracking|fetch\(/.test(videoSource));
});

test('Actual rendered calculator preserves centimes, handles losses/invalid inputs and synchronizes its CTA',async()=>{
 const html=await page(),script=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function money(v)'));
 const money=script.match(/function money\(v\)\{[^}]+\}/)[0];
 const calc=script.slice(script.indexOf("var resale=document.getElementById('resalePrice')"),script.indexOf('function validPhone'));
 const nodes={};for(const id of ['resalePrice','packagingCost','calcOffer','calcSachets','calcRevenue','calcCost','calcMargin','calcChoose','offerSelect'])nodes[id]={value:'',addEventListener(k,fn){this[k]=fn;},dispatchEvent(){this.dispatched=true;}};
 nodes.resalePrice.value='15';nodes.packagingCost.value='0.80';nodes.calcOffer.value='5KG';
 let chosen;const scope={document:{getElementById:id=>nodes[id]},offers:{'5KG':{sachets:100,productTotal:749}},current:'5KG',sending:false,offerSelect:nodes.offerSelect,setOffer:key=>{chosen=key},Event:class{}};
 vm.runInNewContext(money+calc,scope);
 assert.equal(nodes.calcRevenue.textContent,'1500 DH');assert.equal(nodes.calcCost.textContent,'829 DH');assert.equal(nodes.calcMargin.textContent,'671 DH');
 nodes.resalePrice.value='12.50';nodes.packagingCost.value='1.25';nodes.resalePrice.input();assert.equal(nodes.calcMargin.textContent,'376 DH');
 nodes.resalePrice.value='0';nodes.resalePrice.input();assert.equal(nodes.calcMargin.textContent,'-874 DH');
 nodes.resalePrice.value='';nodes.resalePrice.input();assert.equal(nodes.calcMargin.textContent,'—');
 nodes.calcChoose.click({preventDefault(){throw Error('Unexpected prevention')}});assert.equal(chosen,'5KG');assert(nodes.offerSelect.dispatched);
 scope.sending=true;let prevented=false;nodes.calcChoose.click({preventDefault(){prevented=true;}});assert(prevented);
});

test('Phase 2 keeps owner-approved exact quotes/photos/composition and accessible manual testimonial scrolling',async()=>{
 const html=await page();
 for(const quote of ['«بديت نعمر الساشيات، داكشي ناضي. الله يسر.»','«السلعة وصلتني نقية وكاتشهي، الجودة طوب ديال طوب والمذاق ما نعاودش ليك.»','«السلعة نقية بزاف، وكتزين الحانوت.»','«تبارك الله عليكم، السلعة نقية ماشي بحال اللي كاين فالسوق.»'])assert(html.includes(quote));
 for(const photo of ['testimonial-sachets.svg','testimonial-shopkeeper.svg','testimonial-store.svg','testimonial-thumbs.svg'])assert(html.includes('/gros/assets/'+photo));
 assert(html.includes('المزيج يضم الفريز، البنان، المانجا، الكيوي، التفاح والجاك فروت.'));
 assert(html.includes('class="testimonial-track" role="region" tabindex="0"'));assert(!/setInterval[\s\S]*testimonial/.test(html));
});
test('Phase 2 video controls are overlay-only; no empty footer and owner-approved audio only, fonts local',async()=>{
 const html=await page();assert(html.includes('شوف السلعة بعينيك'));assert(html.includes('قبل ما تختار العرض، شوف الجودة والقرمشة عن قرب.'));
 assert(html.includes('data-source="/gros/assets/azarbio-15s-natural.mp4" data-audio="true"'));
 assert(html.includes('class="video-overlay"'));assert(!html.includes('class="video-controls"'));assert(html.includes('id="az-video-status" role="status" hidden'));
 assert(html.includes('/gros/assets/fonts/fonts.css'));assert(!/https:\/\/(fonts.googleapis|fonts.gstatic)/.test(html));
 const css=fs.readFileSync(new URL('../public/gros/assets/fonts/fonts.css',import.meta.url),'utf8');assert(css.includes('@font-face'));assert(css.includes('font-display: optional'));assert(!css.includes('font-display: swap'));assert(!css.includes('https://'));assert(html.includes('as="font" type="font/woff2" crossorigin')); 
});
test('Overlay audio enables only by user gesture in approved/review mode and automatic resumes are muted',async()=>{
 const h=videoHarness({audio:true});assert.equal(h.nodes['az-video-sound'].hidden,false);assert.equal(h.nodes['az-video-invitation'].hidden,false);assert.equal(h.video.muted,true);
 await h.visible(true);h.nodes['az-video-sound'].click();await new Promise(r=>setImmediate(r));assert.equal(h.video.muted,false);assert.equal(h.nodes['az-video-sound'].attrs['aria-pressed'],'true');assert.equal(h.nodes['az-video-sound-label'].textContent,'كتم الصوت');
 await h.visible(false);assert.equal(h.video.paused,true);await h.visible(true);assert.equal(h.video.muted,true);assert.equal(h.nodes['az-video-sound'].attrs['aria-pressed'],'false');
 h.nodes['az-video-sound'].click();h.nodes['az-video-sound'].click();assert.equal(h.video.muted,true);
});

test('Normal browser playback cancellation does not show a false video error',async()=>{const h=videoHarness({blocked:'abort'});await h.visible(true);assert.equal(h.nodes['az-video-status'].hidden,true);assert.equal(h.nodes['az-video-status'].textContent,'');});
