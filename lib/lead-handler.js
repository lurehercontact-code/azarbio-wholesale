import {submitToCrm} from './direct-crm.js';
const DAY=86400000, WINDOW=600000;
const OFFERS={b2b:{'2.5KG':449,'5KG':749,'10KG':1399},b2c:{'500G':199,'1KG':299,'2KG_PLUS_500G':499}};
function clean(v,max=200){return String(v??'').replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,max);}
function phone(v){const s=clean(v).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[\s()-]/g,'');const m=/^(?:0|(?:\+|00)?212)([67]\d{8})$/.exec(s);return m?'0'+m[1]:'';}
function cookie(req,name){for(const part of String(req.headers.cookie||'').split(';')){const [key,...rest]=part.trim().split('=');if(key===name){try{return decodeURIComponent(rest.join('='));}catch{return '';}}}return '';}
function json(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');return res.end(JSON.stringify(data));}
function parse(req){try{return typeof req.body==='string'||Buffer.isBuffer(req.body)?JSON.parse(String(req.body)):req.body;}catch{return null;}}
export function createLeadHandler(channel,{submit=submitToCrm,clock=Date.now}={}){
 const rate=new Map(),phones=new Map();
 return async function handler(req,res){
  const fail=(status,error)=>json(res,status,{ok:false,error});
  if(req.method!=='POST'){res.setHeader('Allow','POST');return fail(405,'method_not_allowed');}
  if(!String(req.headers['content-type']||'').toLowerCase().includes('application/json'))return fail(415,'invalid_content_type');
  const body=parse(req);if(!body||typeof body!=='object'||Array.isArray(body))return fail(400,'invalid_json');
  if(clean(body.website,120)||clean(body.company_website,120))return json(res,200,{ok:true,ignored:true});
  const now=clock(),name=clean(body.name,100),p=phone(body.phone),city=clean(body.city,80),offer=clean(body.offer_package,24),event=clean(body.event_id,100);
  if(name.length<2)return fail(400,'invalid_name');
  if(!p)return fail(400,'invalid_phone');
  if(city.length<2)return fail(400,'invalid_city');
  if(!Object.hasOwn(OFFERS[channel],offer))return fail(400,'invalid_offer');
  if(!/^[A-Za-z0-9_-]{8,100}$/.test(event))return fail(400,'invalid_event_id');
  if(channel==='b2b'&&body.consent_order!=='yes')return fail(400,'consent_required');
  const elapsed=Number(body.client_elapsed_ms);if(elapsed>0&&elapsed<(channel==='b2b'?2500:2200))return fail(400,'too_fast');
  for(const [key,v] of rate)if(v.until<=now)rate.delete(key);
  for(const [key,v] of phones)if(v.until<=now)phones.delete(key);
  const previous=phones.get(p);if(previous&&previous.event!==event)return fail(409,'duplicate_phone');
  const ip=clean(String(req.headers['x-forwarded-for']||'').split(',')[0]||req.socket?.remoteAddress||'unknown',80);
  const bucket=rate.get(ip)||{count:0,until:now+WINDOW};if(bucket.count>=4)return fail(429,'too_many_requests');bucket.count++;rate.set(ip,bucket);
  const start=Number(cookie(req,'az_weekly_shipping_start'));
  const shipping=channel==='b2b'&&!(Number.isFinite(start)&&start>0&&start<=now+60000&&now-start<=7*DAY)?3500:0;
  const payload={event_id:event,capture_mode:'order',name,phone:p,city,address:clean(body.address,220),offer_package:offer,shipping_centimes:shipping,notes:clean(body.notes,800),landing_page:clean(body.landing_page,500),referrer:clean(body.referrer,500)};
  for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','campaign_id','adset_id','adset_name','ad_id','ad_name','video_name','browser'])payload[k]=clean(body[k],160);
  const receipt=await submit(payload,channel);if(receipt.status!==200)return fail(receipt.status,receipt.error);
  phones.set(p,{event,until:now+3*DAY});
  if(Math.round(receipt.order_total*100)!==OFFERS[channel][offer]*100+shipping)console.error('AzarBio catalog mismatch: verify before release');
  res.setHeader('Set-Cookie',(channel==='b2b'?'az_order_pending':'az_b2c_order_pending')+'='+now+'; Path=/; Max-Age=259200; HttpOnly; Secure; SameSite=Lax');
  return json(res,200,{ok:true,order_id:receipt.order_id,order_total:receipt.order_total,offer_package:offer,shipping_fee:shipping/100,duplicate:receipt.duplicate,order_pending_days:3});
 };
}
