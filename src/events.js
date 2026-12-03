const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const EVENTS=new Set(['visit','view_product','begin_checkout']);
const CODES=new Set(['2500G','5KG','10KG']);
export async function storefrontEvents(req,env,url){
 if(req.method!=='POST')return json({ok:false,error:'method_not_allowed'},405);
 if(req.headers.get('origin')!==url.origin)return json({ok:false,error:'invalid_origin'},403);
 if(!req.headers.get('content-type')?.includes('application/json'))return json({ok:false,error:'invalid_json'},415);
 let body;
 try{
  const reader=req.body.getReader(),parts=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2048){await reader.cancel();return json({ok:false,error:'invalid_json'},413);}parts.push(value);}
  const bytes=new Uint8Array(size);let at=0;for(const part of parts){bytes.set(part,at);at+=part.length;}body=JSON.parse(new TextDecoder().decode(bytes));
 }catch{return json({ok:false,error:'invalid_json'},400);}
 if(!body||!EVENTS.has(body.event)||!UUID.test(body.id||'')||!UUID.test(body.session_id||'')||body.product_id&&!CODES.has(body.product_id))return json({ok:false,error:'invalid_event'},400);
 if(body.event==='view_product'&&!CODES.has(body.product_id))return json({ok:false,error:'invalid_event'},400);
 const headers=new Headers({'Content-Type':'application/json',Accept:'application/json',Origin:'https://www.azarbio.store'});
 for(const key of ['cookie','user-agent','cf-connecting-ip']){const value=req.headers.get(key);if(value)headers.set(key,value);}
 // Strip arbitrary client parameters, PII, brand selection and conversion claims.
 const payload={event:body.event,id:body.id,session_id:body.session_id,product_id:body.product_id||''};
 try{
  const response=await env.CRM.fetch(new Request('https://www.azarbio.store/api/storefront/azarbio/events',{method:'POST',headers,body:JSON.stringify(payload)}));
  const result=await response.json();if(response.ok&&result.ok===true)return json({ok:true});
  return json({ok:false,error:response.status===429?'too_many_requests':'events_unavailable'},response.status===429?429:503);
 }catch{return json({ok:false,error:'events_unavailable'},503);}
}
