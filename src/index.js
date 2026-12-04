import renderPage from './page-meta.js';
import {videoAsset, VIDEO_PATH} from './media.js';
import legacy from './legacy-proxy.js';
import {storefrontEvents} from './events.js';
import {publishedContact} from './contact.js';
const CRM='https://www.azarbio.store';
const CODES=new Set(['2500G','5KG','10KG']);
const HTTPS_HOSTS=new Set(['azarbio.store','www.azarbio.store']);
// Start with one day, without includeSubDomains or preload: other hosts are out of scope.
const HSTS='max-age=86400';
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
async function catalog(env){
 const r=await env.CRM.fetch(new Request(CRM+'/api/storefront/azarbio',{headers:{Accept:'application/json'}}));
 if(!r.ok)throw Error('catalog unavailable');
 const c=await r.json();
 if(c.brand_id!=='azarbio'||!Number.isSafeInteger(c.revision)||!Array.isArray(c.offers)||c.config?.shipping?.base!==0||c.config?.shipping?.freeAbove!==null||c.config?.shipping?.cities?.length||c.config?.shipping?.model==='vitamor-aov-v1')throw Error('invalid catalog');
 return c;
}
function render(req,c){
 const headers=new Headers();let out;
 const res={statusCode:200,setHeader:(k,v)=>headers.set(k,v),end:(body)=>{out=body;}};
 renderPage({method:req.method,headers:{cookie:req.headers.get('cookie')||''}},res,c);
 headers.set('X-AzarBio-Page','wholesale-independent');
 return new Response(req.method==='HEAD'?null:out,{status:res.statusCode,headers});
}
async function checkout(req,env,url){
 if(req.method!=='POST')return json({ok:false,error:'method_not_allowed'},405,{Allow:'POST'});
 if(req.headers.get('origin')!==url.origin)return json({ok:false,error:'invalid_origin'},403);
 if(!req.headers.get('content-type')?.includes('application/json'))return json({ok:false,error:'invalid_json'},415);
 let b;try{const reader=req.body.getReader();const parts=[];let n=0;for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>16000){await reader.cancel();return json({ok:false,error:'invalid_json'},413);}parts.push(value);}const bytes=new Uint8Array(n);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}b=JSON.parse(new TextDecoder().decode(bytes));}catch{return json({ok:false,error:'invalid_json'},400);}
 if(!b||typeof b!=='object'||Array.isArray(b)||b.website)return json({ok:false,error:'invalid_request'},400);
 if(b.offer_package==='2.5KG')b.offer_package='2500G';
 if(!CODES.has(b.offer_package)||!Number.isSafeInteger(b.revision)||! /^[A-Za-z0-9_-]{8,100}$/.test(b.event_id||''))return json({ok:false,error:'invalid_offer'},400);
 if(typeof b.name!=='string'||b.name.trim().length<2||typeof b.city!=='string'||b.city.trim().length<2||typeof b.phone!=='string')return json({ok:false,error:'invalid_request'},400);
 if(b.consent_order!=='yes')return json({ok:false,error:'consent_required'},400);
 if(b.turnstile_token!==undefined&&(typeof b.turnstile_token!=='string'||b.turnstile_token.length>2048))return json({ok:false,error:'invalid_challenge'},400);
 const c=await catalog(env);
 // Do not reject an old revision at the gateway: native checkout validates
 // revision for new orders and replays existing durable receipts on retry.
 const payload={name:b.name,phone:b.phone,city:b.city,address:'',items:[{offer_package:b.offer_package,count:1}],event_id:b.event_id,revision:b.revision,capture_mode:'order',notes:'AzarBio · commande de gros',...Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content','utm_term','ad_id','ad_name','adset_id','adset_name','campaign_id','video_name','referrer','landing_page'].map(k=>[k,String(b[k]||'').slice(0,500)]))};
 payload.session_id=typeof b.session_id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(b.session_id)?b.session_id:'';
 if(b.turnstile_token)payload.turnstile_token=b.turnstile_token;
 const headers=new Headers({'Content-Type':'application/json','Accept':'application/json','Origin':CRM});
 for(const k of ['cookie','user-agent','cf-connecting-ip']){const v=req.headers.get(k);if(v)headers.set(k,v);}
 const r=await env.CRM.fetch(new Request(CRM+'/api/storefront/azarbio/checkout',{method:'POST',headers,body:JSON.stringify(payload)}));
 let j;try{j=await r.json();}catch{return json({ok:false,error:'upstream_error'},502);}
 if(!r.ok&&j.error==='challenge_required'){
  if(r.status===403&&typeof j.sitekey==='string'&&/^[A-Za-z0-9_-]{3,100}$/.test(j.sitekey))return json({ok:false,error:'challenge_required',sitekey:j.sitekey},403);
  return json({ok:false,error:'challenge_unavailable'},503);
 }
 if(!r.ok&&j.error==='challenge_unavailable')return json({ok:false,error:'challenge_unavailable'},503);
 if(!r.ok||j.ok!==true||typeof j.order_id!=='string'||!j.order_id||!Number.isFinite(j.order_total)||j.order_total<0)return json({ok:false,error:r.status===409&&b.revision!==c.revision?'price_changed':j.error==='duplicate_phone'?'duplicate_phone':j.error==='Téléphone marocain invalide'?'invalid_phone':j.error==='Article invalide'?'invalid_offer':r.status===429?'too_many_requests':'upstream_error'},r.ok?502:r.status);
 const out=json({ok:true,order_id:j.order_id,order_total:j.order_total,event_id:b.event_id,duplicate:j.duplicate===true});
 const cookies=r.headers.getSetCookie?.()||[];
 for(const cookie of cookies)out.headers.append('Set-Cookie',cookie);
 if(!cookies.length&&r.headers.get('Set-Cookie'))out.headers.append('Set-Cookie',r.headers.get('Set-Cookie'));
 out.headers.append('Set-Cookie','az_order_pending='+Date.now()+'; Path=/; Max-Age=259200; HttpOnly; Secure; SameSite=Lax');
 return out;
}
async function route(req,env,url){
 const p=url.pathname;
 if(p==='/gros/events')return storefrontEvents(req,env,url);
 if(p==='/details'||p==='/details/'){
  let contact=null;try{contact=publishedContact((await catalog(env)).config);}catch{}
  return legacy.fetch(req,env,contact);
 }
 if(p==='/gros/order'){try{return await checkout(req,env,url);}catch{return json({ok:false,error:'upstream_unavailable'},503);}}
 if(p===VIDEO_PATH||p==='/gros/assets/azarbio-15s-silent.mp4')return videoAsset(req,env);
 if(p.startsWith('/gros/assets/'))return env.ASSETS.fetch(req);
 if(p==='/'||p==='/gros'||p==='/gros/'){
  if(!['GET','HEAD'].includes(req.method))return json({ok:false,error:'method_not_allowed'},405);
  try{return render(req,await catalog(env));}catch{return new Response('AzarBio — service temporairement indisponible',{status:503,headers:{'Cache-Control':'no-store'}});}
 }
 // Preserve existing origin paths outside AzarBio wholesale and details.
 return fetch(req);
}
export default {async fetch(req,env){
 const url=new URL(req.url),scoped=HTTPS_HOSTS.has(url.hostname);
 if(scoped&&url.protocol==='http:'){
  url.protocol='https:';
  return new Response(null,{status:308,headers:{Location:url.href,'Cache-Control':'no-store'}});
 }
 const response=await route(req,env,url);
 if(!scoped||url.protocol!=='https:'||response.status===101)return response;
 const headers=new Headers(response.headers);
 headers.set('Strict-Transport-Security',HSTS);
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}};
