// Keep browser code as literal source: Wrangler's function-name helpers must not leak into it.
export const trackingSource = String.raw`function trackingRuntime(config) {
  if (window.AzarBioTracking) return;
  const uuid = () => window.crypto.randomUUID();
  const read = (storage, key, fallback) => {
    try { return JSON.parse(window[storage].getItem(key)) || fallback; } catch (_) { return fallback; }
  };
  const write = (storage, key, value) => {
    try { window[storage].setItem(key, JSON.stringify(value)); } catch (_) {}
  };
  const now = Date.now(), savedSession = read('sessionStorage', 'azarbio.session.v1', {});
  const sessionId = typeof savedSession.id === 'string' && /^[a-f0-9-]{36}$/.test(savedSession.id)
    && now - savedSession.at < 30 * 60_000 ? savedSession.id : uuid();
  const touchSession = () => write('sessionStorage', 'azarbio.session.v1', {id:sessionId, at:Date.now()});
  touchSession();
  const fields = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','ad_id','ad_name','adset_id','adset_name','campaign_id','video_name'];
  const params = new URLSearchParams(window.location.search);
  const campaignSignature = JSON.stringify([...fields,'fbclid'].map(key=>params.get(key)||''));
  const savedAttribution = read('sessionStorage', 'azarbio.attribution.v1', {});
  let attribution = savedAttribution.data && now - savedAttribution.at < 24 * 60 * 60_000 ? savedAttribution.data : null;
  if ([...fields,'fbclid'].some(key => params.has(key)) && savedAttribution.signature!==campaignSignature || !attribution) {
    attribution = Object.fromEntries(fields.map(key => [key, String(params.get(key) || '').slice(0,500)]));
    attribution.landing_page = window.location.href.slice(0,500);
    attribution.referrer = String(document.referrer || '').slice(0,500);
    write('sessionStorage','azarbio.attribution.v1',{at:now,data:attribution,signature:campaignSignature});
  }
  const context = () => {
    touchSession();
    return {...Object.fromEntries([...fields,'landing_page','referrer'].map(key => [key,String(attribution[key] || '').slice(0,500)])),session_id:sessionId};
  };

  if (!window.fbq) {
    const n = window.fbq = function() { n.callMethod ? n.callMethod.apply(n,arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
  }
  // Manual events only: automatic button detection must not invent conversions.
  window.fbq('set','autoConfig',false,config.metaPixelId);
  window.fbq('init',config.metaPixelId);
  const metaEvent = (name,data,eventId) => {
    try { window.fbq('trackSingle',config.metaPixelId,name,data || {},{eventID:eventId}); } catch (_) {}
  };
  metaEvent('PageView',{},'pv-'+uuid());
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function() { window.dataLayer.push(arguments); };
  window.gtag('js',new Date());
  window.gtag('config',config.gaId,{send_page_view:true});
  window.clarity = window.clarity || function() { (window.clarity.q=window.clarity.q || []).push(arguments); };
  const gaEvent = (name,data) => { try { window.gtag('event',name,{...data,send_to:config.gaId}); } catch (_) {} };
  const clarityEvent = name => { try { window.clarity('event',name); } catch (_) {} };
  const loadTrackers = () => {
    if (window.__azarbioTrackersLoaded) return;
    window.__azarbioTrackersLoaded = true;
    for (const src of ['https://connect.facebook.net/en_US/fbevents.js','https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(config.gaId),'https://www.clarity.ms/tag/'+encodeURIComponent(config.clarityId)]) {
      const script=document.createElement('script'); script.async=true; script.src=src; document.head.appendChild(script);
    }
  };
  const scheduleTrackers = () => {
    const schedule=()=>window.setTimeout(loadTrackers,2200);
    if ('requestIdleCallback' in window) window.requestIdleCallback(schedule,{timeout:3000}); else schedule();
  };
  if (document.readyState==='complete') scheduleTrackers(); else window.addEventListener('load',scheduleTrackers,{once:true});

  // Stable first-party event IDs make reconnects idempotent in the native CRM.
  const nativeFetch=window.fetch.bind(window), crmKey='azarbio.crm-events.v1';
  const savedEvents=read('sessionStorage',crmKey,{});
  const crmEvents=Object.fromEntries(Object.entries(savedEvents).filter(([,entry])=>entry&&entry.at>now-24*60*60_000).slice(-30));
  const inFlight=new Set();
  const sendCRM=async key=>{
    const entry=crmEvents[key]; if(!entry||entry.sent||inFlight.has(key))return;
    inFlight.add(key);
    const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),5000);
    try {
      const response=await nativeFetch('/gros/events',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',keepalive:true,signal:controller.signal,body:JSON.stringify(entry.payload)});
      const result=response.ok?await response.json():null;
      if(result&&result.ok===true){entry.sent=true;write('sessionStorage',crmKey,crmEvents);}
    }catch(_){}finally{window.clearTimeout(timeout);inFlight.delete(key);}
  };
  const crmEvent=(event,productId='')=>{
    const key=sessionId+':'+event+':'+productId;
    if(!crmEvents[key]){crmEvents[key]={at:Date.now(),sent:false,payload:{id:uuid(),session_id:sessionId,event,product_id:productId}};write('sessionStorage',crmKey,crmEvents);}
    void sendCRM(key);
  };
  window.addEventListener('online',()=>Object.keys(crmEvents).forEach(key=>{void sendCRM(key);}));
  Object.keys(crmEvents).forEach(key=>{void sendCRM(key);});
  const offerValue=offer=>{
    const card=Array.from(document.querySelectorAll('.offer-card')).find(item=>item.dataset.offer===offer);
    return card?Number(card.dataset.price):0;
  };
  let checkoutStarted=false;
  const beginCheckout=offer=>{
    if(checkoutStarted)return;checkoutStarted=true;touchSession();
    const data={offer_package:offer,value:offerValue(offer),currency:'MAD'};
    gaEvent('begin_checkout',data);
    metaEvent('InitiateCheckout',{content_ids:[offer],content_type:'product',value:data.value,currency:'MAD',num_items:1},'checkout-'+uuid());
    clarityEvent('begin_checkout');crmEvent('begin_checkout');
  };
  const allowedErrors=new Set(['validation','invalid_phone','price_changed','duplicate_phone','invalid_offer','invalid_request','too_many_requests','upstream_error','upstream_unavailable','network_error','invalid_receipt']);
  const error=(type,offer)=>{gaEvent('form_error',{error_type:allowedErrors.has(type)?type:'submit_failed',offer_package:offer||'unknown'});clarityEvent('form_error');};

  // "Queued" is a browser SDK handoff, never a claim of platform receipt.
  // A lost first HTTP response can be recovered using a valid duplicate receipt.
  const receiptKey='azarbio.lead-queued.v1',queued=read('localStorage',receiptKey,{});
  const leadQueue=Object.fromEntries(Object.entries(queued).filter(([,at])=>Number.isFinite(at)&&at>now-7*24*60*60_000).slice(-100));
  const receipt=(payload,result)=>{
    if(!result||result.ok!==true||result.ignored===true||typeof result.order_id!=='string'||!result.order_id||!Number.isFinite(result.order_total)||result.order_total<0
      ||typeof payload.event_id!=='string'||!/^[A-Za-z0-9_-]{8,100}$/.test(payload.event_id)||result.event_id!==payload.event_id)return false;
    const key=payload.event_id;if(Object.hasOwn(leadQueue,key))return true;
    leadQueue[key]=Date.now();write('localStorage',receiptKey,leadQueue);
    const offer=String(payload.offer_package||'');
    metaEvent('Lead',{currency:'MAD',value:result.order_total,content_name:'AzarBio wholesale order',content_category:'Fruits lyophilises en gros',content_type:'product',content_ids:[offer]},key);
    gaEvent('generate_lead',{currency:'MAD',value:result.order_total,offer_package:offer,event_id:key,order_id:result.order_id,form_version:'wholesale-direct-crm'});
    clarityEvent('generate_lead');loadTrackers();return true;
  };
  window.AzarBioTracking={context,beginCheckout,receipt,error};
  const setup=()=>{
    // A select emits input before change updates the hidden checkout field.
    const form=document.getElementById('leadForm'),selectedOffer=()=>document.getElementById('offerSelect')?.value||document.getElementById('offerPackage')?.value||'';
    let formStarted=false;
    const start=event=>{if(formStarted||event.target?.type==='hidden')return;formStarted=true;gaEvent('form_start',{offer_package:selectedOffer()});clarityEvent('form_start');beginCheckout(selectedOffer());};
    if(form){form.addEventListener('input',start,{passive:true});form.addEventListener('change',start,{passive:true});form.addEventListener('invalid',()=>error('validation',selectedOffer()),true);}
    for(const card of document.querySelectorAll('.offer-card')){
      const choose=()=>{gaEvent('offer_selected',{offer_package:card.dataset.offer,value:offerValue(card.dataset.offer),currency:'MAD'});clarityEvent('offer_selected');};
      card.addEventListener('click',choose,{passive:true});card.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')choose();});
    }
    document.getElementById('offerSelect')?.addEventListener('change',event=>{gaEvent('offer_selected',{offer_package:event.target.value,value:offerValue(event.target.value),currency:'MAD'});clarityEvent('offer_selected');});
    document.addEventListener('click',event=>{
      const link=event.target?.closest?.('a[href]');if(!link)return;
      const href=String(link.getAttribute('href')||'');
      const type=/^https:\/\/wa\.me\//.test(href)?'whatsapp':href.startsWith('tel:')?'phone':href.startsWith('mailto:')?'email':'';
      if(!type)return;
      metaEvent('Contact',{content_name:type},'contact-'+uuid());gaEvent('contact_click',{contact_type:type});if(type==='whatsapp')gaEvent('whatsapp_click',{});clarityEvent(type==='whatsapp'?'whatsapp_click':'contact_click');
    },{passive:true});
    crmEvent('visit');
    const offer=selectedOffer();if(offer){metaEvent('ViewContent',{content_ids:[offer],content_type:'product',currency:'MAD',value:offerValue(offer),content_name:'AzarBio wholesale'},'content-'+uuid());crmEvent('view_product',offer);}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
}`;
