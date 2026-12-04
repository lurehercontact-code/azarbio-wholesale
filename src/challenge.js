// Literal browser source: keep independent from Worker bundler helpers.
export const challengeSource = String.raw`(()=>{
 let sdk=null,widget=null,job=null;
 const box=document.getElementById('az-challenge'),host=document.getElementById('az-challenge-widget');
 function remove(){if(widget!==null){try{window.turnstile.remove(widget)}catch(_){}widget=null;}host.replaceChildren();box.hidden=true;}
 function load(){
  if(window.turnstile&&typeof window.turnstile.render==='function')return Promise.resolve();
  if(sdk)return sdk;
  sdk=new Promise((resolve,reject)=>{
   const script=document.createElement('script');let finished=false;
   const timer=setTimeout(()=>end(false),15000);
   function end(ok){if(finished)return;finished=true;clearTimeout(timer);script.onload=null;script.onerror=null;
    if(ok&&window.turnstile&&typeof window.turnstile.render==='function')resolve();
    else{script.remove();sdk=null;reject(Error('challenge_unavailable'));}}
   script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
   script.onload=()=>end(true);script.onerror=()=>end(false);document.head.appendChild(script);
  });return sdk;
 }
 function clear(){if(job)job.fail('challenge_cancelled');else remove();}
 function solve(sitekey){
  clear();if(typeof sitekey!=='string'||!/^[A-Za-z0-9_-]{3,100}$/.test(sitekey))return Promise.reject(Error('challenge_unavailable'));
  box.hidden=false;box.scrollIntoView({behavior:'smooth',block:'center'});box.focus();
  return new Promise((resolve,reject)=>{
   const current={done:false,fail:code=>finish(null,code)};job=current;
   const timer=setTimeout(()=>finish(null,'challenge_timeout'),120000);
   function finish(token,error){if(current.done)return;current.done=true;clearTimeout(timer);if(job===current)job=null;remove();
    if(error)reject(Error(error));else resolve(token);}
   load().then(()=>{
    if(current.done)return;
    try{widget=window.turnstile.render(host,{sitekey,action:'order',size:'compact',theme:'light',language:'ar','response-field':false,retry:'never',
     callback:token=>{if(typeof token!=='string'||!token||token.length>2048)return finish(null,'challenge_failed');finish(token);},
     'error-callback':()=>{finish(null,'challenge_failed');return true;},
     'expired-callback':()=>finish(null,'challenge_expired'),
     'timeout-callback':()=>finish(null,'challenge_timeout')});
    }catch(_){finish(null,'challenge_unavailable');}
   },()=>finish(null,'challenge_unavailable'));
  });
 }
 document.getElementById('az-challenge-cancel').addEventListener('click',clear);
 window.AzarBioChallenge={solve,clear};
})();`;
