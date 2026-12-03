export async function submitToCrm(payload, channel, {env=process.env, fetcher=fetch}={}) {
 const prefix=channel==='b2b'?'AZARBIO_B2B':'AZARBIO_B2C';
 const source=String(env[prefix+'_CRM_SOURCE']||'').trim(), token=String(env[prefix+'_CRM_TOKEN']||'').trim();
 let url;try{url=new URL(env.CRM_BASE_URL||'');if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/'||!source||token.length<32)throw Error();}catch{return {status:503,error:'service_not_configured'};}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetcher(new URL('/api/intake',url),{method:'POST',redirect:'error',signal:controller.signal,headers:{'Content-Type':'application/json','Accept':'application/json','Authorization':'Bearer '+token,'X-CRM-Source':source},body:JSON.stringify(payload)});
  const result=await response.json().catch(()=>null);
  if(!response.ok){
   if(response.status===409&&result?.error==='duplicate_phone')return {status:409,error:'duplicate_phone'};
   if(response.status===409)return {status:409,error:'order_conflict'};
   if(response.status===429)return {status:429,error:'too_many_requests'};
   if(response.status===401)return {status:503,error:'service_not_configured'};
   return {status:502,error:'upstream_error'};
  }
  if(result?.deleted===true)return {status:409,error:'order_conflict'};
  if(result?.ok!==true||typeof result.order_id!=='string'||!result.order_id||!Number.isFinite(result.order_total)||result.order_total<0)return {status:502,error:'invalid_crm_receipt'};
  return {status:200,order_id:result.order_id,order_total:result.order_total,duplicate:result.duplicate===true};
 }catch{return {status:502,error:'upstream_unavailable'};}finally{clearTimeout(timer);}
}
