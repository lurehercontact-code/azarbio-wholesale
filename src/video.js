// Natural soundtrack cleaned from the original; owner approved headphone review.
// No fabricated sound, music or voice-over.
export const videoMarkup=`<section class="section soft" id="product-video" aria-labelledby="video-title"><div class="wrap video-layout"><header class="video-heading"><h2 id="video-title">شوف السلعة بعينيك</h2><p>قبل ما تختار العرض، شوف الجودة والقرمشة عن قرب.</p><p id="az-video-invitation" hidden>فعّل الصوت وسمع القرمشة</p></header><div class="video-card" id="az-video-card"><video id="az-product-video" data-source="/gros/assets/azarbio-15s-natural.mp4" data-audio="true" width="512" height="910" poster="/gros/assets/azarbio-video-poster.webp" preload="none" muted playsinline loop controls aria-label="الفواكه المجففة بالتبريد عن قرب"><a href="/gros/assets/azarbio-15s-natural.mp4">شاهد الفيديو</a></video><div class="video-overlay"><button type="button" id="az-video-play" class="video-play" aria-label="شغّل الفيديو" aria-controls="az-product-video" hidden><span class="icon-play" aria-hidden="true">▶</span><span class="icon-pause" aria-hidden="true">Ⅱ</span></button><button type="button" id="az-video-sound" class="video-sound" aria-controls="az-product-video" aria-pressed="false" hidden><span aria-hidden="true">◖))</span><span id="az-video-sound-label">فعّل الصوت</span></button><span class="video-duration" aria-hidden="true">0:15</span><p id="az-video-status" role="status" hidden></p></div></div></div></section>`;
export const videoStyles=`.video-layout{display:flex;flex-direction:column;align-items:center;gap:16px}.video-heading{max-width:620px;text-align:center}.video-heading h2{margin:0 0 8px;color:var(--green);font-size:25px;line-height:1.4}.video-heading p{margin:0;font-size:16px;line-height:1.65;color:#526158}.video-heading #az-video-invitation{margin-top:6px;color:var(--green);font-weight:500}.video-card{position:relative;width:min(100%,320px);margin:0 auto;border:1px solid var(--line);border-radius:18px;overflow:hidden;background:#edf0eb;box-shadow:var(--shadow)}.video-card video{display:block;width:100%;height:auto;aspect-ratio:512/910;object-fit:contain;background:#edf0eb}.video-overlay{position:absolute;inset:0;pointer-events:none}.video-overlay button{pointer-events:auto;min-height:44px;border:1px solid rgba(255,255,255,.6);background:rgba(12,40,25,.86);color:#fff;font-family:inherit;cursor:pointer}.video-overlay button[hidden],.video-overlay p[hidden],.video-heading p[hidden]{display:none}.video-play{position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:60px;height:60px;border-radius:50%;display:grid;place-items:center;font-size:25px;line-height:1;opacity:1;transition:opacity .18s}.icon-play{padding-left:3px}.video-play .icon-pause{display:none}.is-playing .video-play .icon-play{display:none}.is-playing .video-play .icon-pause{display:inline}.is-playing .video-play{opacity:0}.is-playing.controls-visible .video-play,.is-playing:focus-within .video-play{opacity:1}@media(hover:hover){.is-playing:hover .video-play{opacity:1}}.video-sound{position:absolute;right:10px;bottom:10px;border-radius:22px;display:flex;align-items:center;gap:7px;padding:8px 12px;font-size:14px;font-weight:500}.video-duration{position:absolute;left:10px;top:10px;background:rgba(12,40,25,.75);border-radius:8px;padding:2px 7px;font:13px/1.6 Arial,sans-serif;color:#fff}.video-overlay #az-video-status{position:absolute;bottom:64px;left:10px;right:10px;margin:0;padding:10px;border-radius:10px;background:rgba(12,40,25,.94);color:white;font-size:14px;text-align:center}.video-overlay button:focus-visible{outline:3px solid #fff;outline-offset:-5px}@media(max-width:359px){.video-card{width:min(100%,280px)}}@media(prefers-reduced-motion:reduce){.video-play{transition:none}}`;
export const videoSource=String.raw`(()=>{
 const video=document.getElementById('az-product-video'),play=document.getElementById('az-video-play'),sound=document.getElementById('az-video-sound'),soundLabel=document.getElementById('az-video-sound-label'),status=document.getElementById('az-video-status'),card=document.getElementById('az-video-card'),invitation=document.getElementById('az-video-invitation');
 if(!video||!play||!card)return;
 const hasAudio=video.dataset.audio==='true',source=video.dataset.source,reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),connection=navigator.connection;
 let visible=false,userPaused=false,observer,pageReady=document.readyState==='complete',revealTimer;
 video.muted=true;video.controls=false;play.hidden=false;sound.hidden=!hasAudio;invitation.hidden=!hasAudio;
 function message(text){status.textContent=text;status.hidden=!text;}
 function syncSound(){soundLabel.textContent=video.muted?'فعّل الصوت':'كتم الصوت';sound.setAttribute('aria-pressed',String(!video.muted));}
 function label(){card.classList.toggle('is-playing',!video.paused);play.setAttribute('aria-label',video.paused?'شغّل الفيديو':'وقف الفيديو');}
 function reveal(){card.classList.add('controls-visible');clearTimeout(revealTimer);revealTimer=setTimeout(()=>card.classList.remove('controls-visible'),2200);}
 function load(){if(!video.getAttribute('src')){video.src=source;video.load();}}
 function automaticAllowed(){return !reduced.matches&&!connection?.saveData;}
 function pause(){video.pause();label();}
 async function start(manual){
  if(document.hidden||(!manual&&(!pageReady||!visible||userPaused||!automaticAllowed())))return;
  if(!manual){video.muted=true;syncSound();}
  load();message('');
  try{await video.play();if(document.hidden||(!visible&&observer))pause();}catch(error){if(error.name!=='AbortError')message('اضغط على زر التشغيل للمشاهدة.');}label();
 }
 play.addEventListener('click',()=>{if(video.paused){userPaused=false;start(true);}else{userPaused=true;pause();}reveal();});
 sound.addEventListener('click',()=>{if(!hasAudio)return;video.muted=!video.muted;syncSound();if(video.paused){userPaused=false;start(true);}reveal();});
 video.addEventListener('click',()=>{if(video.paused){userPaused=false;start(true);}reveal();});card.addEventListener('pointerdown',reveal);
 video.addEventListener('play',label);video.addEventListener('pause',label);video.addEventListener('volumechange',syncSound);
 video.addEventListener('error',()=>{message('تعذر تشغيل الفيديو. تقدر تكمل للعروض أو تعاود المحاولة.');label();});
 function policyChanged(){if(!automaticAllowed())pause();else if(visible)start(false);}
 reduced.addEventListener?.('change',policyChanged);connection?.addEventListener?.('change',policyChanged);
 window.addEventListener('load',()=>{pageReady=true;if(visible)start(false);},{once:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(visible)start(false);});
 if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting&&entries[0].intersectionRatio>=.5;if(visible)start(false);else pause();},{threshold:[0,.5]});observer.observe(video);}
 syncSound();label();
})();`;
