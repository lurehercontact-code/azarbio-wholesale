// Silent owner-approved visual excerpt. Original AAC is private pending review.
export const videoMarkup=`<section class="section soft" id="product-video" aria-labelledby="video-title"><div class="wrap video-layout"><div><h2 id="video-title">شوف الجودة بعينيك</h2><p>لقطة حقيقية من المنتوج باش تشوف القوام والشكل قبل ما تختار.</p><p class="disclaimer">فيديو صامت · 15 ثانية</p></div><div class="video-card"><video id="az-product-video" width="512" height="910" poster="/gros/assets/azarbio-video-poster.webp" preload="none" muted playsinline loop controls aria-label="لقطة صامتة للفواكه المجففة بالتبريد"><a href="/gros/assets/azarbio-15s-silent.mp4">شاهد الفيديو الصامت</a></video><div class="video-controls"><button type="button" id="az-video-play" aria-controls="az-product-video" hidden>شغّل الفيديو</button><button type="button" id="az-video-sound" aria-controls="az-product-video" aria-pressed="false" hidden>فعّل الصوت</button><p id="az-video-status" role="status"></p></div><noscript><p><a href="/gros/assets/azarbio-15s-silent.mp4">شاهد الفيديو الصامت</a></p></noscript></div></div></section>`;

export const videoStyles=`.video-layout{display:grid;gap:20px;align-items:center}.video-layout h2{color:var(--green);font-size:28px;margin:0 0 10px}.video-layout p{margin:6px 0}.video-card{width:min(100%,320px);margin:auto;border:1px solid var(--line);border-radius:20px;overflow:hidden;background:#fff;box-shadow:var(--shadow)}.video-card video{display:block;width:100%;height:auto;aspect-ratio:512/910;background:#edf0eb;object-fit:contain}.video-controls{padding:12px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.video-controls button{min-height:44px;border:1px solid var(--green);background:white;color:var(--green);border-radius:12px;padding:8px 14px;font-weight:bold}.video-controls button[hidden]{display:none}.video-controls p{width:100%;font-size:12px;text-align:center;min-height:20px}@media(min-width:760px){.video-layout{grid-template-columns:1fr 1fr}}`;

// Literal browser source: bundler helpers must never leak into the page.
export const videoSource=String.raw`(()=>{
 const video=document.getElementById('az-product-video'),play=document.getElementById('az-video-play'),sound=document.getElementById('az-video-sound'),status=document.getElementById('az-video-status');
 if(!video||!play)return;
 const hasApprovedAudio=false,reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),connection=navigator.connection;
 let visible=false,userPaused=false,observer,pageReady=document.readyState==='complete';
 video.muted=true;video.controls=false;play.hidden=false;
 sound.hidden=!hasApprovedAudio;
 function load(){if(!video.getAttribute('src')){video.src='/gros/assets/azarbio-15s-silent.mp4';video.load();}}
 function automaticAllowed(){return !reduced.matches&&!connection?.saveData;}
 function label(){play.textContent=video.paused?'شغّل الفيديو':'وقف الفيديو';}
 function pause(){video.pause();label();}
 async function start(manual){
  if(document.hidden||(!manual&&(!pageReady||!visible||userPaused||!automaticAllowed())))return;
  load();status.textContent='';
  try{await video.play();if(document.hidden||(!visible&&!manual))pause();}catch{status.textContent='اضغط على شغّل الفيديو للمشاهدة.';}label();
 }
 play.addEventListener('click',()=>{if(video.paused){userPaused=false;start(true);}else{userPaused=true;pause();}});
 sound.addEventListener('click',()=>{if(!hasApprovedAudio)return;video.muted=!video.muted;sound.textContent=video.muted?'فعّل الصوت':'كتم الصوت';sound.setAttribute('aria-pressed',String(!video.muted));});
 video.addEventListener('play',label);video.addEventListener('pause',label);
 video.addEventListener('error',()=>{status.textContent='تعذر تشغيل الفيديو. تقدر تكمل للعروض أو تعاود المحاولة.';label();});
 function policyChanged(){if(!automaticAllowed())pause();else if(visible)start(false);}
 reduced.addEventListener?.('change',policyChanged);connection?.addEventListener?.('change',policyChanged);
 window.addEventListener('load',()=>{pageReady=true;if(visible)start(false);},{once:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(visible)start(false);});
 if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting&&entries[0].intersectionRatio>=.5;if(visible)start(false);else pause();},{threshold:[0,.5]});observer.observe(video);}
 // Without IntersectionObserver retain a manual player; never preload or autoplay.
})();`;
