import {publishedContact, whatsappUrl} from './contact.js';
import {challengeSource} from './challenge.js';
import {videoSource, videoStyles, videoMarkup} from './video.js';
import {croStyles} from './cro-styles.js';
import { renderFooter, footerStyles, footerScript } from './footer.js';

const BASE_OFFERS = {
  '2500G': { label: 'عرض البداية', qty: '2.5 كغ', grams: 2500 },
  '5KG': { label: 'عرض التاجر', qty: '5 كغ', grams: 5000 },
  '10KG': { label: 'عرض الكمية الكبيرة', qty: '10 كغ', grams: 10000 }
};

const ORDER_PENDING_COOKIE = 'az_order_pending';
const ORDER_PENDING_MS = 3 * 24 * 60 * 60_000;

function readCookie(req, name) {
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) { try { return decodeURIComponent(rest.join('=')); } catch (_) { return ''; } }
  }
  return '';
}

function orderPendingState(req) {
  const now = Date.now();
  const startedAt = Number(readCookie(req, ORDER_PENDING_COOKIE));
  const active = Number.isFinite(startedAt) && startedAt > 0 && now - startedAt < ORDER_PENDING_MS;
  const remainingMs = active ? Math.max(0, ORDER_PENDING_MS - (now - startedAt)) : 0;
  return { active, remainingMs };
}


function securityHeaders(res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: https://www.facebook.com; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; connect-src 'self'; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
}

export default function handler(req, res, catalog) {
  const contact = publishedContact(catalog.config);
  const questionUrl = whatsappUrl(contact, 'سلام، راسلتكم من موقع AzarBio للجملة. عندي استفسار عن عروض AzarBio للجملة');
  const changeUrl = whatsappUrl(contact, 'سلام، راسلتكم من موقع AzarBio للجملة. بغيت نعدل معلومات الطلب ديالي');
  const OFFERS=Object.fromEntries(Object.entries(BASE_OFFERS).flatMap(([code,base])=>{const item=catalog.offers.find(o=>o.external_code===code&&Number.isSafeInteger(o.price)&&o.price>=0&&o.quantity===base.grams&&o.available>=1);return item?[[code,{...base,sachets:Math.floor(item.quantity/50),productTotal:item.price/100,unit:item.price/100/(item.quantity/1000)}]]:[];}));
  const first=Object.keys(OFFERS).sort((a,b)=>OFFERS[a].productTotal-OFFERS[b].productTotal||OFFERS[a].grams-OFFERS[b].grams)[0];if(!first){res.statusCode=503;return res.end('AzarBio — aucune offre disponible');}
  const price=(code)=>OFFERS[code]?.productTotal??0,unit=(code)=>Number((OFFERS[code]?.unit??0).toFixed(2));
  const smallest=Object.keys(OFFERS).sort((a,b)=>OFFERS[a].grams-OFFERS[b].grams)[0];
  const bestUnit=Math.min(...Object.values(OFFERS).map(o=>o.unit));
  const options=Object.entries(OFFERS).map(([code,o])=>'<option value="'+code+'">'+o.qty+' — '+o.productTotal+' DH ('+Number(o.unit.toFixed(2))+' DH/كغ)</option>').join('');
  const cards=Object.entries(OFFERS).map(([code,o])=>'<article class="offer-card '+(code===first?'selected ':'')+(o.unit===bestUnit?'pro':'')+'" data-offer="'+code+'" data-price="'+o.productTotal+'" tabindex="0"><h3>'+o.qty+'</h3><div class="offer-label">'+(Object.keys(OFFERS).length>1&&o.unit===bestUnit?'أفضل سعر للكيلو':o.label)+'</div><div class="price-row"><strong>'+o.productTotal+' DH</strong><span class="unit-price"><b>'+Number(o.unit.toFixed(2))+'</b> DH/كغ</span></div><div class="resale-note">≈ '+o.sachets+' ساشي نظري × 50g قبل الفاقد</div><div class="resale-note">تكلفة المنتوج / 50g: <b>'+ (o.productTotal/o.sachets).toFixed(2)+' DH</b></div><button class="offer-btn" type="button">اختار هاد العرض</button></article>').join('');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }

  securityHeaders(res);
  const pendingOrder = orderPendingState(req);
  // Version the image URL so mobile browsers do not keep a previously cached failed response.
  const heroSrc = '/gros/assets/azarbio-hero-fixed.svg';

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#0f4a2d">
  <link rel="preload" href="/gros/assets/fonts/tajawal-0.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/gros/assets/fonts/tajawal-4.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/gros/assets/fonts/fonts.css">
  <meta name="description" content="AzarBio — فواكه مجففة بالتبريد بالجملة للمحلات وإعادة البيع. اكتشف العروض المتاحة واحسب هامشاً تقديرياً لنشاطك.">
  <title>AzarBio | الفواكه المجففة بالتبريد بالجملة</title>
  <style>
    :root{
      --green:#0f4a2d;--green2:#17683e;--green3:#eaf4ed;--gold:#d6aa4d;--gold2:#fff3cf;
      --cream:#fbf8f1;--ink:#17211b;--muted:#657169;--line:#e3e9e5;--red:#bb2d2d;--white:#fff;
      --shadow:0 14px 36px rgba(15,74,45,.10);--radius:20px
    }
    *{box-sizing:border-box}html{scroll-behavior:smooth;max-width:100%;overflow-x:hidden}
    body{margin:0;background:#fff;color:var(--ink);font-family:Arial,Tahoma,"Noto Sans Arabic",sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased;padding-bottom:72px;max-width:100%;overflow-x:hidden;position:relative}
    button,input,select,textarea{font:inherit}button{cursor:pointer}img{display:block;width:100%;max-width:100%;height:auto}a{color:inherit}
    .wrap{width:min(calc(100% - 24px),1120px);max-width:calc(100vw - 24px);margin:auto;min-width:0}
    .ticker{position:relative;width:100%;max-width:100vw;overflow:hidden;contain:paint;clip-path:inset(0);background:var(--green);color:#fff;border-bottom:1px solid rgba(255,255,255,.1);direction:rtl}
    .ticker-track{display:flex;width:max-content;min-width:max-content;max-width:none;gap:42px;padding:8px 0;font-size:12px;font-weight:700;white-space:nowrap;will-change:transform;animation:tickerScroll 28s linear infinite;transform:translateZ(0)}
    .ticker-item{display:flex;gap:42px;flex:0 0 auto}
    .ticker b{color:#ffe49a}
    @keyframes tickerScroll{from{transform:translate3d(0,0,0)}to{transform:translate3d(33.333333%,0,0)}}
    .brandrow{display:flex;align-items:center;justify-content:space-between;padding:12px 0}
    .brand{display:flex;align-items:center;gap:9px;text-decoration:none}.mark{width:42px;height:42px;border-radius:14px;background:var(--green);color:#fff;display:grid;place-items:center;font-weight:700;font-size:21px}.brand b{display:block;color:var(--green);font-size:22px;line-height:1}.brand small{display:block;color:var(--muted);font-size:10px;margin-top:4px}
    .wholesale-pill{background:var(--gold2);color:#6c4b08;border:1px solid #efd58d;border-radius:999px;padding:7px 10px;font-size:11px;font-weight:700}
    .hero{padding:3px 0 26px;min-width:0}.hero-grid{display:grid;gap:14px;min-width:0}.hero-grid>*{min-width:0}.hero-copy{padding:7px 2px 0}.kicker{display:inline-flex;align-items:center;gap:6px;background:var(--green3);color:var(--green);border:1px solid #d3e8da;border-radius:999px;padding:6px 10px;font-size:12px;font-weight:700}
    h1{font-size:clamp(34px,10vw,62px);line-height:1.12;margin:10px 0 10px;color:var(--green);letter-spacing:-.7px}.gold{color:#a5771c}
    .lead{font-size:16px;color:#35433a;margin:0 0 12px;font-weight:700}.hero-offer{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;background:#fff8e5;border:1px solid #efd58d;border-radius:16px;padding:12px 14px;margin:13px 0}.hero-offer b{display:block;color:var(--green);font-size:20px}.hero-offer span{font-size:12px;color:#685218;font-weight:800}.hero-offer strong{color:#8b5f05;font-size:26px;white-space:nowrap}.hero-cta{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.hero-cta a{flex:1;min-width:150px;min-height:52px;border-radius:14px;text-decoration:none;display:flex;align-items:center;justify-content:center;font-weight:700}.cta-main{background:var(--green);color:#fff}.cta-ghost{border:1px solid var(--green);color:var(--green);background:#fff}
    .hero-media{position:relative;overflow:hidden;border-radius:24px;background:#eee;box-shadow:var(--shadow)}.hero-media img{aspect-ratio:1/1;object-fit:cover}.stock-badge{position:absolute;right:12px;bottom:12px;background:rgba(255,255,255,.95);color:var(--green);padding:8px 11px;border-radius:13px;font-size:11px;font-weight:700;box-shadow:0 8px 22px rgba(0,0,0,.15)}
    .trust{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:12px}.trust div{border:1px solid var(--line);background:#fff;border-radius:14px;padding:10px 6px;text-align:center;font-size:11px;font-weight:700;color:var(--green);box-shadow:0 5px 14px rgba(15,74,45,.04)}
    .section{padding:36px 0}.soft{background:var(--cream)}.section-title{margin-bottom:18px}.section-title h2{font-size:27px;line-height:1.3;color:var(--green);margin:0 0 5px}.section-title p{font-size:14px;color:var(--muted);margin:0}
    .real-product-section{padding:0 0 36px;background:var(--cream)}.real-photo{position:relative;overflow:hidden;margin:0;border:1px solid var(--line);border-radius:22px;background:#eef1ef;box-shadow:var(--shadow)}.real-photo img{width:100%;aspect-ratio:4/3;object-fit:cover}.real-photo-badge{position:absolute;right:12px;bottom:12px;max-width:calc(100% - 24px);margin:0;padding:8px 11px;border:1px solid rgba(15,74,45,.15);border-radius:999px;background:rgba(255,255,255,.94);box-shadow:0 6px 18px rgba(0,0,0,.14);color:var(--green);font-size:12px;font-weight:700;line-height:1.4}
    .opportunity{display:grid;gap:12px;min-width:0}.opportunity>*{min-width:0}.split-card,.why-card,.calc-card{background:#fff;border:1px solid var(--line);border-radius:20px;padding:17px;box-shadow:var(--shadow)}.split-card h3,.why-card h3,.calc-card h3{margin:0 0 8px;color:var(--green);font-size:21px}.split-examples{display:grid;grid-template-columns:1fr 1fr;gap:8px}.split-examples div{background:var(--cream);border-radius:14px;padding:13px;text-align:center}.split-examples strong{font-size:25px;color:var(--green);display:block}.split-examples span{font-size:12px;color:var(--muted);font-weight:800}
    .why-list{display:grid;gap:8px}.why-list div{display:flex;align-items:flex-start;gap:8px;font-size:13px}.check{width:22px;height:22px;border-radius:50%;background:var(--green3);color:var(--green);display:grid;place-items:center;font-weight:700;flex:0 0 auto}
    .calc-controls{display:grid;grid-template-columns:1fr 1fr;gap:9px}.calc-control{display:flex;flex-direction:column;gap:5px}.calc-card label{font-size:13px;font-weight:700;color:#3e4d44}.calc-card input,.calc-card select{width:100%;height:52px;border:1.5px solid #afc3b5;border-radius:12px;padding:10px;background:#fff;font-size:16px;font-weight:800;color:#173823}.calc-stats{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.calc-result{background:var(--green3);color:var(--green);border:1px solid #cee2d4;border-radius:14px;padding:11px;text-align:center}.calc-result.emphasis{background:var(--green);color:#fff;border-color:var(--green)}.calc-result small{display:block;opacity:.8;font-size:11px;font-weight:800}.calc-result strong{display:block;font-size:22px}.disclaimer{font-size:11px;color:var(--muted);margin:9px 0 0;line-height:1.6}
    .offers{display:grid;gap:11px;margin-top:16px;min-width:0}.offers>*{min-width:0}.offer-card{position:relative;background:#fff;border:2px solid var(--line);border-radius:20px;padding:17px;transition:.18s ease}.offer-card.selected{border-color:var(--green);box-shadow:0 0 0 4px rgba(15,74,45,.08)}.offer-card.pro{border-color:#e3c36d;background:linear-gradient(180deg,#fff,#fffaf0)}.offer-badge{position:absolute;left:12px;top:12px;background:var(--green);color:#fff;border-radius:999px;padding:5px 9px;font-size:10px;font-weight:700}.offer-card h3{font-size:26px;color:var(--green);margin:0}.offer-label{font-size:12px;color:var(--muted);font-weight:700}.price-row{display:flex;align-items:center;justify-content:space-between;gap:9px;border-top:1px solid var(--line);padding-top:11px;margin-top:10px;flex-wrap:wrap}.price-row>strong{font-size:26px;line-height:1.1}.unit-price{display:inline-flex;align-items:baseline;gap:3px;background:var(--green3);color:var(--green);border:1px solid #cfe2d5;border-radius:11px;padding:7px 9px;font-size:13px;font-weight:700;line-height:1}.unit-price b{font-size:18px;letter-spacing:-.2px}.resale-note{margin-top:8px;color:#4b5d52;font-size:12px;font-weight:700}.offer-btn{width:100%;min-height:47px;border:0;border-radius:13px;background:var(--green);color:#fff;font-weight:700;margin-top:11px}
    .formbox{background:linear-gradient(145deg,#fff,#f4f8f5);border:2px solid #bfd3c5;border-radius:26px;padding:20px;box-shadow:0 9px 0 #b8cbbd,0 24px 48px rgba(15,74,45,.18),inset 0 1px 0 #fff}.formbox h2{font-size:31px;line-height:1.25;color:var(--green);margin:0 0 7px;font-weight:700;text-shadow:0 2px 0 #fff}.formbox>p{font-size:17px;line-height:1.7;color:#35483c;margin:0 0 19px;font-weight:800}.order-summary{background:linear-gradient(145deg,#fffdf8,#f4ead6);border:1.5px solid #ddcfb4;border-radius:18px;padding:15px;margin-bottom:18px;box-shadow:0 5px 0 #d8ccb7,0 10px 20px rgba(69,50,16,.08)}.sum-row{display:flex;justify-content:space-between;gap:12px;font-size:15px;padding:6px 0}.sum-row b{font-size:17px}.sum-row.total{border-top:2px dashed #cdbd9f;margin-top:5px;padding-top:11px;font-size:18px}.sum-row.total b{color:var(--green);font-size:21px}.free-text{color:var(--green);font-weight:700}
    .form-grid{display:grid;gap:17px;min-width:0}.field{display:flex;flex-direction:column;gap:8px;min-width:0}.field label{font-size:18px;line-height:1.35;font-weight:700;color:#123820;margin-bottom:3px;text-shadow:0 1px 0 #fff}.field label::after{color:#b91c1c}.field input,.field select,.field textarea{width:100%;max-width:100%;min-width:0;min-height:64px;border:2px solid #9fb8a7;border-radius:16px;padding:15px 16px;background:linear-gradient(180deg,#fff,#f7faf8);font-size:18px;font-weight:800;color:#102b1c;outline:none;box-shadow:inset 0 3px 5px rgba(15,74,45,.08),0 5px 0 #9fb8a7,0 9px 16px rgba(15,74,45,.10);transition:transform .15s ease,border-color .15s ease,box-shadow .15s ease,background .15s ease}.field input::placeholder,.field textarea::placeholder{color:#718078;font-weight:700;opacity:1}.field select{color:#183d28}.field input:focus,.field select:focus,.field textarea:focus{border-color:var(--green);background:#fff;transform:translateY(-2px);box-shadow:inset 0 2px 3px rgba(15,74,45,.05),0 6px 0 #0f4a2d,0 13px 24px rgba(15,74,45,.17)}.field textarea{min-height:90px;resize:vertical}.hp{position:absolute!important;left:-9999px!important;width:1px!important;height:1px!important;overflow:hidden!important}
    .submit-note{margin:14px 0 2px;color:#526158;font-size:13px;font-weight:700;text-align:center}.primary{width:100%;min-height:64px;border:1px solid #082f1c;border-radius:16px;background:linear-gradient(180deg,#23804e 0%,#0f4a2d 58%,#0a3821 100%);color:#fff;font-size:19px;font-weight:700;text-shadow:0 2px 1px rgba(0,0,0,.28);box-shadow:inset 0 2px 0 rgba(255,255,255,.22),0 7px 0 #082f1c,0 14px 24px rgba(15,74,45,.24);transform:translateY(0);transition:transform .12s ease,box-shadow .12s ease}.primary:active{transform:translateY(5px);box-shadow:inset 0 2px 0 rgba(255,255,255,.18),0 2px 0 #082f1c,0 7px 14px rgba(15,74,45,.2)}.primary:disabled{opacity:.55}.status{display:none;margin-top:16px;padding:14px;border-radius:13px;font-size:15px;font-weight:800}.status.show{display:block}.status.error{background:#fff0f0;color:#9b2626}.status.success{background:#edf8f0;color:#17673b}.success-modal{position:fixed;inset:0;z-index:120;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(7,30,19,.58);backdrop-filter:blur(4px)}.success-modal.show{display:flex}.success-card{width:min(100%,430px);background:#fff;border-radius:24px;padding:23px 19px 18px;box-shadow:0 24px 70px rgba(0,0,0,.28);text-align:center;position:relative}.success-icon{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;margin:0 auto 13px;background:linear-gradient(180deg,#eaf7ee,#d8efdf);color:var(--green);font-size:32px;font-weight:700;border:1px solid #c8e3d0}.success-card h3{margin:0 0 8px;color:var(--green);font-size:25px;line-height:1.3}.success-card p{margin:0;color:#4e5e54;font-size:14px;line-height:1.75}.success-card .welcome{margin-top:11px;background:var(--cream);border:1px solid #e7dfcf;border-radius:15px;padding:11px 12px;color:#33463a;font-weight:800}.success-card .next{margin-top:11px;font-size:12px;color:#68766d}.success-close{width:100%;min-height:50px;border:0;border-radius:13px;background:var(--green);color:#fff;font-size:15px;font-weight:700;margin-top:15px;cursor:pointer}.pending-order{display:none;background:linear-gradient(180deg,#f4fbf6,#eef7f1);border:1.5px solid #cfe2d5;border-radius:18px;padding:18px;text-align:center;margin:8px 0 0}.pending-order.show{display:block}.pending-order .pending-icon{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;margin:0 auto 10px;background:#dff1e4;color:var(--green);font-size:26px;font-weight:700}.pending-order h3{margin:0 0 7px;color:var(--green);font-size:21px}.pending-order p{margin:0;color:#4e5e54;font-size:13px;line-height:1.7}.pending-order .small{margin-top:8px;font-size:11px;color:#738077}.pending-order a{display:inline-flex;margin-top:12px;min-height:44px;align-items:center;justify-content:center;padding:0 15px;border-radius:12px;background:#fff;color:var(--green);border:1px solid #cfe2d5;text-decoration:none;font-weight:700}
    .storage{display:grid;gap:10px}.storage div{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px}.storage b{display:block;color:var(--green);font-size:15px}.storage span{font-size:12px;color:var(--muted)}details{border-bottom:1px solid var(--line);padding:14px 0}summary{color:var(--green);font-weight:700;cursor:pointer}details p{font-size:13px;color:var(--muted);margin:8px 0 0}
    .wa{background:var(--green);color:#fff;border-radius:22px;padding:19px}.wa h2{font-size:23px;margin:0 0 5px}.wa p{font-size:12px;opacity:.86;margin:0 0 13px}.wa a{display:flex;min-height:49px;align-items:center;justify-content:center;background:#fff;color:var(--green);border-radius:13px;text-decoration:none;font-weight:700}.sticky{position:fixed;right:0;left:0;bottom:0;z-index:60;background:#fff;border-top:1px solid var(--line);padding:8px 10px calc(8px + env(safe-area-inset-bottom));box-shadow:0 -6px 22px rgba(0,0,0,.08)}.sticky a{display:flex;min-height:50px;align-items:center;justify-content:center;border-radius:13px;background:var(--green);color:#fff;text-decoration:none;font-weight:700}.wa-float{position:fixed;left:16px;bottom:calc(80px + env(safe-area-inset-bottom));z-index:75;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#25d366;color:#fff;text-decoration:none;border:3px solid #fff;box-shadow:0 10px 25px rgba(0,0,0,.25);transition:transform .18s ease,box-shadow .18s ease}.wa-float:hover{transform:translateY(-2px) scale(1.04);box-shadow:0 14px 30px rgba(0,0,0,.3)}.wa-float:focus-visible{outline:3px solid #ffe49a;outline-offset:3px}.wa-float svg{width:31px;height:31px;fill:currentColor}footer{text-align:center;color:var(--muted);font-size:11px;padding:25px 0 30px}
    @media(min-width:760px){
      body{padding-bottom:0}.sticky{display:none}.wa-float{left:22px;bottom:22px;width:62px;height:62px}.hero{padding:18px 0 45px}.hero-grid{grid-template-columns:.9fr 1.1fr;align-items:center;gap:28px}.hero-copy{order:1}.hero-media{order:2}.hero-media img{aspect-ratio:4/3}.trust{margin-top:0}
      .opportunity{grid-template-columns:1fr 1fr 1fr}.offers{grid-template-columns:repeat(3,1fr)}.form-grid{grid-template-columns:1fr 1fr}.field.full{grid-column:1/-1}.storage{grid-template-columns:repeat(3,1fr)}
    }
    .fruit-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.fruit{background:#fff;border:1px solid var(--line);border-radius:16px;padding:12px 7px;text-align:center}.fruit .ico{font-size:28px;line-height:1.1}.fruit b{display:block;color:var(--green);font-size:13px;margin-top:5px}.mix-note{margin-top:12px;background:var(--green3);border:1px solid #d4e7da;border-radius:15px;padding:12px;font-size:12px;color:#355542}
    .testimonials-section{content-visibility:auto;contain-intrinsic-size:720px}.testimonial-track{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(260px,82vw);gap:12px;overflow-x:auto;padding:2px 2px 14px;scroll-snap-type:x mandatory;overscroll-behavior-inline:contain;scrollbar-width:thin}.testimonial-card{scroll-snap-align:start;background:#fff;border:1px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:var(--shadow);min-width:0}.testimonial-card img{width:100%;aspect-ratio:11/15;object-fit:cover;background:#eef1ef}.testimonial-copy{padding:15px}.testimonial-quote{margin:0;color:#26362d;font-size:14px;font-weight:800;line-height:1.8}.testimonial-meta{display:flex;align-items:center;gap:7px;margin-top:11px;color:var(--green);font-size:11px;font-weight:700}.testimonial-meta .verified{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:var(--green3);flex:0 0 auto}
    @media(min-width:760px){.fruit-grid{grid-template-columns:repeat(6,1fr)}.testimonial-track{grid-auto-flow:row;grid-template-columns:repeat(4,1fr);grid-auto-columns:auto;overflow:visible;padding-bottom:2px}}
    ${footerStyles}
    ${videoStyles}
    ${croStyles}
    .hero-assumption{font-size:14px;color:#526158}.form-grid .field.full{grid-column:auto}
    .calc-card{grid-column:1/-1}.calc-choose{display:flex;align-items:center;justify-content:center;text-decoration:none;min-height:48px;border-radius:13px;background:var(--green);color:#fff;font-weight:700;margin-top:14px}.use-cases{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 0;padding:0;list-style:none}.use-cases li{padding:8px 12px;background:var(--green3);border-radius:12px;color:var(--green)}.hero-media img{object-position:center}.offer-card:focus-visible,a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #a5771c;outline-offset:4px}section[id]{scroll-margin-top:20px}.disclaimer{font-size:13px}.calc-controls{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}@media(min-width:760px){.opportunity{grid-template-columns:1fr 1fr}.hero-media img{aspect-ratio:4/3}}@media(max-width:759px){h1{font-size:32px;line-height:1.2}.hero-media img{aspect-ratio:2/1;object-position:center 55%}.hero-offer{margin:10px 0}.hero-cta{margin-top:10px}.hero-copy{padding-top:0}.hero{padding-bottom:18px}.brandrow{padding:9px 0}.trust{margin-top:10px}.wa-float{width:50px;height:50px;left:10px}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.ticker-track{animation:none}*,*::before,*::after{transition:none!important}}
    .az-challenge{border:1px solid var(--line);background:var(--cream);border-radius:14px;padding:14px;margin:14px 0;text-align:center;scroll-margin-bottom:150px}.az-challenge[hidden]{display:none}.az-challenge p{margin:0 0 10px;color:var(--green);font-weight:bold}.az-challenge-widget{display:flex;justify-content:center;min-height:140px}.az-challenge button{margin-top:10px;min-height:44px;border:1px solid var(--line);border-radius:9px;padding:8px 16px;background:#fff;color:var(--green);cursor:pointer}
  </style>
</head>
<body>
  <div class="ticker" aria-label="معلومات الجملة">
    <div class="ticker-track">
      <div class="ticker-item"><span>📦 <b>الجملة فقط</b></span><span>الطلب ابتداءً من <b>${OFFERS[smallest].qty}</b></span><span>عروض خاصة <b>بالتجار</b></span></div>
      <div class="ticker-item" aria-hidden="true"><span>📦 <b>الجملة فقط</b></span><span>الطلب ابتداءً من <b>${OFFERS[smallest].qty}</b></span><span>عروض خاصة <b>بالتجار</b></span></div>
      <div class="ticker-item" aria-hidden="true"><span>📦 <b>الجملة فقط</b></span><span>الطلب ابتداءً من <b>${OFFERS[smallest].qty}</b></span><span>عروض خاصة <b>بالتجار</b></span></div>
    </div>
  </div>

  <header class="wrap brandrow">
    <a class="brand" href="#top" aria-label="AzarBio"><span class="mark">A</span><span><b>AzarBio</b><small>Fruits lyophilisés · Grossiste</small></span></a>
    <span class="wholesale-pill">عرض خاص بالتجار</span>
  </header>

  <main id="top">
    <section class="hero wrap">
      <div class="hero-grid">
        <div class="hero-copy">
          <span class="kicker">خاص بالتجار وأصحاب المحلات وبائعي الأونلاين</span>
          <h1><span>فواكه مجففة بالتبريد بالجملة</span><span class="hero-price">بدا تجارتك بـ<bdi>${price(first)} درهم</bdi> فقط!</span></h1>
          <p class="lead">${OFFERS[first].qty.replace(" كغ"," كيلو")} تقدر تقسّمها حتى لـ${OFFERS[first].sachets} ساشي ديال 50 جرام وتبيعها فالمحل ديالك أو أونلاين. <span class="hero-assumption">عدد نظري قبل فاقد التعبئة.</span></p>
          <div class="hero-cta"><a class="cta-main" href="#offers">اكتشف أثمنة الجملة</a><a class="cta-ghost" href="#business">احسب هامش البيع</a></div>
        </div>
        <div class="hero-media">
          <img src="${heroSrc}" width="800" height="800" alt="عرض الجملة للفواكه المجففة بالتبريد" fetchpriority="high" decoding="async">
        </div>
      </div>
      <div class="trust"><div>للمحلات وإعادة البيع</div><div>📦 ابتداءً من ${OFFERS[smallest].qty}</div><div>تأكيد الطلب هاتفياً</div></div>
    </section>

    ${videoMarkup}

    <section class="section soft" id="offers">
      <div class="wrap">
        <div class="section-title"><h2>اختر عرض الجملة</h2><p>شوف ثمن العرض وثمن الكيلو بوضوح، واختار الكمية المناسبة لنشاطك.</p></div>
        <div class="offers">${cards}</div>
      </div>
    </section>

    <section class="section" id="business">
      <div class="wrap">
        <div class="section-title"><h2>حسب أرقام نشاطك قبل ما تختار</h2><p>اختار العرض وبدّل ثمن البيع والتعبئة حسب النشاط ديالك.</p></div>
        <div class="opportunity">
          <div class="split-card">
            <h3>مثال التقسيم</h3>
            <div class="split-examples"><div><strong>${OFFERS[first].sachets}</strong><span>كيس × 50g</span></div><div><strong>${Math.floor(OFFERS[first].grams/40)}</strong><span>كيس × 40g</span></div></div>
            <p class="disclaimer">الأرقام حسابية تقريبية قبل فاقد الوزن أو اختلاف طريقة التعبئة.</p>
          </div>
          <div class="why-card">
            <h3>علاش يقدر يكون إضافة جيدة؟</h3>
            <div class="why-list"><div><span class="check">✓</span><span>منتج مختلف بصرياً عن السناكات المعتادة.</span></div><div><span class="check">✓</span><span>سهل تقسيمه إلى أحجام مناسبة لطريقة البيع عندك.</span></div><div><span class="check">✓</span><span>القوام المقرمش يعطي تجربة أكل ممتعة ويساعد على عرض المنتج بطريقة جذابة.</span></div><div><span class="check">✓</span><span>راجع معلومات العبوة وظروف التخزين قبل إعادة التعبئة والبيع.</span></div></div>
          </div>
          <div class="calc-card">
            <h3>حاسبة هامش إجمالي تقديري</h3>
            <div class="calc-controls">
              <div class="calc-control"><label for="calcOffer">اختر العرض</label><select id="calcOffer">${options}</select></div>
              <div class="calc-control"><label for="resalePrice">ثمن بيع كيس 50g</label><input id="resalePrice" type="number" inputmode="decimal" min="0" max="10000" step="0.01" value="15"></div>
              <div class="calc-control"><label for="packagingCost">ثمن التعبئة لكل ساشي (DH)</label><input id="packagingCost" type="number" inputmode="decimal" min="0" max="10000" step="0.01" value="0.80"></div>
            </div>
            <div class="calc-stats">
              <div class="calc-result"><small>عدد أكياس 50g</small><strong id="calcSachets">${OFFERS[first].sachets}</strong></div>
              <div class="calc-result"><small>مجموع المبيعات</small><strong id="calcRevenue">${(OFFERS[first].sachets*15).toFixed(2)} DH</strong></div>
              <div class="calc-result"><small>المنتوج + أكياس التعبئة</small><strong id="calcCost">${(price(first)+OFFERS[first].sachets*.8).toFixed(2)} DH</strong></div>
              <div class="calc-result emphasis"><small>هامش إجمالي تقديري</small><strong id="calcMargin">${(OFFERS[first].sachets*14.2-price(first)).toFixed(2)} DH</strong></div>
            </div>
            <p class="disclaimer">الحساب على أساس بيع 100% من الساشيات النظرية قبل الفاقد. ثمن البيع 15 DH والتعبئة 0.80 DH فرضيات قابلة للتغيير. نحسب شراء المنتوج والتعبئة فقط؛ باقي المصاريف والخسائر غير محسوبة. الهامش تقديري، ماشي ربح صافي مضمون.</p>
            <a class="calc-choose" id="calcChoose" href="#order">اختار هاد العرض</a>
          </div>
        </div>
        <ul class="use-cases" aria-label="أمثلة لاستعمال المنتوج"><li>البقالات</li><li>محلات الفواكه الجافة</li><li>بائعو الأونلاين</li><li>المقاهي</li></ul>
      </div>
    </section>

    <section class="section soft">
      <div class="wrap">
        <div class="section-title"><h2>شنو كاين داخل ساشي 2.5 كغ؟</h2><p>التاجر خاصو يعرف المنتوج قبل ما يطلب. المزيج يضم ستة أنواع واضحة.</p></div>
        <div class="fruit-grid">
          <div class="fruit"><div class="ico">🍓</div><b>فريز</b></div>
          <div class="fruit"><div class="ico">🍌</div><b>بنان</b></div>
          <div class="fruit"><div class="ico">🥭</div><b>مانجا</b></div>
          <div class="fruit"><div class="ico">🥝</div><b>كيوي</b></div>
          <div class="fruit"><div class="ico">🍎</div><b>تفاح</b></div>
          <div class="fruit"><div class="ico">◉</div><b>جاك فروت</b></div>
        </div>
        <div class="mix-note">القوام خفيف ومقرمش، والألوان طبيعية حسب نوع الفاكهة. للحفاظ على القرمشة: سد العبوة جيداً وخليها بعيداً عن الرطوبة والحرارة المباشرة.</div>
      </div>
    </section>

    <section class="real-product-section" aria-label="صورة حقيقية للمنتوج">
      <div class="wrap">
        <figure class="real-photo">
          <img src="/gros/assets/real-product-phone.svg" width="900" height="675" loading="lazy" decoding="async" alt="صورة حقيقية لمزيج الفواكه المجففة بالتبريد داخل العبوة">
          <figcaption class="real-photo-badge">📱 صورة حقيقية للمنتوج بواسطة عدسة الهاتف</figcaption>
        </figure>
      </div>
    </section>

    <section class="section soft testimonials-section" id="testimonials">
      <div class="wrap">
        <div class="section-title"><h2>آراء تجار بعد الاستلام</h2><p>صور حقيقية واقتباسات مختصرة من تجار جرّبوا السلعة وتوصلوا بطلباتهم.</p></div>
        <div class="testimonial-track" role="region" tabindex="0" aria-label="شهادات التجار">
          <article class="testimonial-card">
            <img src="/gros/assets/testimonial-sachets.svg" width="440" height="600" loading="lazy" decoding="async" alt="أكياس صغيرة من الفواكه المجففة بالتبريد جاهزة للبيع">
            <div class="testimonial-copy"><p class="testimonial-quote">«بديت نعمر الساشيات، داكشي ناضي. الله يسر.»</p><div class="testimonial-meta"><span class="verified">✓</span><span>تجربة تاجر بعد تجهيز الساشيات</span></div></div>
          </article>
          <article class="testimonial-card">
            <img src="/gros/assets/testimonial-shopkeeper.svg" width="440" height="600" loading="lazy" decoding="async" alt="تاجر داخل محله بعد استلام فواكه AzarBio بالجملة">
            <div class="testimonial-copy"><p class="testimonial-quote">«السلعة وصلتني نقية وكاتشهي، الجودة طوب ديال طوب والمذاق ما نعاودش ليك.»</p><div class="testimonial-meta"><span class="verified">✓</span><span>رأي تاجر بعد الاستلام</span></div></div>
          </article>
          <article class="testimonial-card">
            <img src="/gros/assets/testimonial-store.svg" width="440" height="600" loading="lazy" decoding="async" alt="طلبية جملة وصلت إلى محل لبيع المواد الغذائية">
            <div class="testimonial-copy"><p class="testimonial-quote">«السلعة نقية بزاف، وكتزين الحانوت.»</p><div class="testimonial-meta"><span class="verified">✓</span><span>طلبية جملة داخل محل الزبون</span></div></div>
          </article>
          <article class="testimonial-card">
            <img src="/gros/assets/testimonial-thumbs.svg" width="440" height="600" loading="lazy" decoding="async" alt="تاجر راض عن طلبية الفواكه المجففة بالتبريد">
            <div class="testimonial-copy"><p class="testimonial-quote">«تبارك الله عليكم، السلعة نقية ماشي بحال اللي كاين فالسوق.»</p><div class="testimonial-meta"><span class="verified">✓</span><span>انطباع تاجر عن الجودة</span></div></div>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="order">
      <div class="wrap">
        <div class="formbox">
          <h2>سجّل طلب الجملة</h2><p>الاسم والهاتف والمدينة والكمية فقط. سنتصل بك لتأكيد تفاصيل الطلب.</p>
          <div class="order-summary">
            <div class="sum-row"><span>العرض</span><b id="sumOffer">${OFFERS[first].qty}</b></div>
            <div class="sum-row"><span>ثمن المنتج</span><b id="sumProduct">${price(first)} DH</b></div>
            <div class="sum-row total"><span>المجموع</span><b id="sumTotal">${price(first)} DH</b></div>
          </div>
          <div class="pending-order${pendingOrder.active ? " show" : ""}" id="pendingOrderNotice" aria-live="polite">
            <div class="pending-icon">✓</div>
            <h3>توصلنا بطلبك وهو قيد الإنجاز</h3>
            <p>ما تحتاجش تعاود ترسل طلب جديد دابا. الطلب ديالك مسجل عندنا، وفريقنا غادي يتواصل معك لتأكيد التفاصيل ومتابعة التجهيز.</p>
            <p class="small">إذا بغيتي غير تعدل شي معلومة، تواصل معنا بدل ما تعاود الطلب.</p>
            ${contact ? `<a href="${changeUrl}" target="_blank" rel="noopener">تعديل الطلب عبر واتساب</a>` : ''}
          </div>
          <form id="leadForm" data-clarity-mask="true" novalidate${pendingOrder.active ? ' style="display:none"' : ""}>
            <input type="hidden" name="offer_package" id="offerPackage" value="${first}">
            <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
            <div class="form-grid">
              <div class="field"><label for="name">الاسم الكامل *</label><input id="name" name="name" type="text" autocomplete="name" minlength="2" maxlength="100" required placeholder="مثال: محمد العلوي"></div>
              <div class="field"><label for="phone">رقم الهاتف *</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="06XXXXXXXX أو 07XXXXXXXX"></div>
              <div class="field"><label for="city">المدينة *</label><input id="city" name="city" type="text" autocomplete="address-level2" maxlength="80" required placeholder="مثال: الدار البيضاء"></div>
              <div class="field full"><label for="offerSelect">الكمية المطلوبة *</label><select id="offerSelect" required>${options}</select></div>
            </div>
            <input type="hidden" name="consent_order" value="yes">
            <button type="submit" class="primary" id="submitBtn">أرسل طلبي — سنتصل بك للتأكيد</button>
            <p class="submit-note">سنتواصل معك هاتفياً لتأكيد الطلب.</p>
            <div class="status" id="formStatus" role="status"></div>
            <div id="az-challenge" class="az-challenge" role="group" aria-labelledby="az-challenge-title" tabindex="-1" hidden><p id="az-challenge-title">تحقق بسيط لحماية طلبك من الرسائل المزعجة</p><div id="az-challenge-widget" class="az-challenge-widget"></div><button type="button" id="az-challenge-cancel">إلغاء التحقق والرجوع للطلب</button></div>
          </form>
        </div>
      </div>
    </section>

    <section class="section soft">
      <div class="wrap">
        <div class="section-title"><h2>باش يبقى مقرمش ومزيان</h2><p>الرطوبة هي العدو الأول للفواكه المجففة بالتبريد.</p></div>
        <div class="storage"><div><b>🔒 سد العبوة جيداً</b><span>بعد كل استعمال، أغلق الساشي أو العبوات بإحكام.</span></div><div><b>💧 بعيداً عن الرطوبة</b><span>خزن في مكان جاف ولا تترك المنتج مكشوفاً.</span></div><div><b>☀️ بعيداً عن الحرارة والشمس</b><span>مكان بارد نسبياً وجاف يساعد على الحفاظ على القوام.</span></div></div>
      </div>
    </section>

    <section class="section"><div class="wrap">
      <div class="section-title"><h2>أسئلة التاجر قبل أول طلب</h2></div>
      <details><summary>شنو هي أقل كمية متاحة؟</summary><p>أقل كمية متاحة دابا هي ${OFFERS[smallest].qty} بـ${price(smallest)} DH. العروض المتاحة والثمن الحالي مبينين فوق.</p></details>
      <details><summary>واش ساشيات إعادة البيع داخلة فالعرض؟</summary><p>عدد ساشيات 50g غير حساب نظري للتقسيم، وماشي عدد عبوات صغيرة مرفقة. تأكد معنا من شكل التعبئة وما هو مشمول قبل تأكيد الطلب.</p></details>
      <details><summary>شنو كاين فالساشي 2.5 كغ؟</summary><p>المزيج يضم الفريز، البنان، المانجا، الكيوي، التفاح والجاك فروت.</p></details>
      <details><summary>فين نلقى معلومات مسببات الحساسية؟</summary><p>راجع ملصق العبوة واطلب منا معلومات الدفعة قبل الشراء وإعادة التعبئة.</p></details>
      <details><summary>كيفاش نحافظ عليه؟</summary><p>اتبع شروط التخزين وتاريخ الصلاحية على العبوة. خليه محكم الإغلاق وبعيداً عن الرطوبة والحرارة المباشرة. تأكد من شروط إعادة التعبئة معنا.</p></details>
      <details><summary>واش نقدر نعاود الطلب؟</summary><p>تواصل معنا لإعادة الطلب، وتأكد من العروض المتاحة والثمن المنشور وقتها. التوفر مستقبلاً ماشي مضمون.</p></details>
      <details><summary>كيفاش كيتأكد الطلب؟</summary><p>دخل الاسم ورقم الهاتف والمدينة واختار العرض. من بعد تسجيل الطلب، فريق AzarBio كيتواصل معك هاتفياً لتأكيد التفاصيل.</p></details>
      <details><summary>واش الهامش اللي فالحاسبة مضمون؟</summary><p>لا. الحاسبة تفترض بيع الكمية النظرية كاملة، وتخصم المنتوج والتعبئة فقط. ما كتحسبش الفاقد وباقي مصاريفك. بدّل الفرضيات حسب نشاطك.</p></details>
    </div></section>

    ${contact ? `<section class="section" id="whatsapp"><div class="wrap"><div class="wa"><h2>عندك سؤال قبل الطلب؟</h2><p>واتساب للاستفسارات فقط. إذا كنت جاهزاً للطلب استعمل الفورم باش تبقى معلوماتك مسجلة بشكل صحيح.</p><a href="${questionUrl}" target="_blank" rel="noopener">تواصل عبر واتساب</a></div></div></section>` : ''}
  </main>

  ${renderFooter(contact)}
  <div class="sticky"><a href="#offers">اكتشف عروض الجملة — من ${price(first)} DH</a></div>
  ${contact ? `<a class="wa-float" href="${questionUrl}" target="_blank" rel="noopener" aria-label="تواصل معنا عبر واتساب" title="واتساب">
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M19.11 17.21c-.26-.13-1.54-.76-1.78-.85-.24-.09-.41-.13-.59.13-.17.26-.67.85-.82 1.02-.15.17-.3.2-.56.07-.26-.13-1.09-.4-2.08-1.29-.77-.68-1.29-1.53-1.44-1.79-.15-.26-.02-.4.11-.53.12-.12.26-.3.39-.46.13-.15.17-.26.26-.43.09-.17.04-.33-.02-.46-.07-.13-.59-1.41-.8-1.93-.21-.51-.43-.44-.59-.45h-.5c-.17 0-.46.07-.7.33-.24.26-.91.89-.91 2.17s.93 2.52 1.06 2.69c.13.17 1.83 2.8 4.44 3.92.62.27 1.1.43 1.48.55.62.2 1.19.17 1.63.1.5-.07 1.54-.63 1.76-1.24.22-.61.22-1.13.15-1.24-.06-.11-.24-.17-.5-.3M16.03 27.2h-.01a11.18 11.18 0 0 1-5.7-1.56l-.41-.24-4.24 1.11 1.13-4.13-.27-.42a11.17 11.17 0 1 1 9.5 5.24m9.51-20.69A13.36 13.36 0 0 0 4.52 22.27L2.63 29.2l7.09-1.86a13.34 13.34 0 0 0 6.3 1.6h.01A13.37 13.37 0 0 0 29.4 15.58c0-3.57-1.37-6.93-3.86-9.07"/></svg>
  </a>` : ''}

  <div class="success-modal" id="successModal" role="dialog" aria-modal="true" aria-labelledby="successTitle" aria-hidden="true">
    <div class="success-card">
      <div class="success-icon">✓</div>
      <h3 id="successTitle">شكراً على ثقتك في AzarBio 🌿</h3>
      <p>تم تسجيل طلبك بنجاح.</p>
      <div class="welcome">اختيار تجربة الفواكه المجففة بالتبريد خطوة جميلة لتنويع عرضك التجاري وتقديم منتوج مختلف لزبنائك. نتمنى لك بداية موفقة وتجربة ناجحة مع المنتوج.</div>
      <p class="next"><strong>توصلنا بطلبك وهو الآن قيد الإنجاز.</strong><br>فريقنا سيتواصل معك هاتفياً لتأكيد تفاصيل الطلب. ما تحتاجش تعاود إرسال الطلب.</p>
      <button type="button" class="success-close" id="successClose">تمام، شكراً</button>
    </div>
  </div>

  <script id="azarbio-video-script">${videoSource}</script>
  <script id="azarbio-challenge-script">${challengeSource}</script>
  <script>
    (function(){
      var offers=${JSON.stringify(OFFERS)},revision=${catalog.revision},loadedAt=Date.now(),current='${first}',sending=false;
      var form=document.getElementById('leadForm'),cards=[].slice.call(document.querySelectorAll('.offer-card')),offerInput=document.getElementById('offerPackage'),offerSelect=document.getElementById('offerSelect'),submitBtn=document.getElementById('submitBtn'),status=document.getElementById('formStatus'),successModal=document.getElementById('successModal'),successClose=document.getElementById('successClose'),pendingNotice=document.getElementById('pendingOrderNotice');
      function track(method,...args){try{return window.AzarBioTracking?.[method](...args)}catch(_){}}

      function money(v){return Number(v).toFixed(2).replace(/\\.00$/,'')+' DH'}
      function updateSummary(){
        var o=offers[current],total=o.productTotal;
        document.getElementById('sumOffer').textContent=o.qty;
        document.getElementById('sumProduct').textContent=money(o.productTotal);
        document.getElementById('sumTotal').textContent=money(total);
      }
      function setOffer(key,scroll){if(!offers[key])return;current=key;offerInput.value=key;offerSelect.value=key;cards.forEach(function(c){c.classList.toggle('selected',c.dataset.offer===key)});updateSummary();if(scroll)document.getElementById('order').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
      cards.forEach(function(card){function choose(){if(!sending)setOffer(card.dataset.offer,true)}card.addEventListener('click',choose);card.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}})});offerSelect.addEventListener('change',function(){setOffer(offerSelect.value,false)});



      var resale=document.getElementById('resalePrice'),packaging=document.getElementById('packagingCost'),calcOffer=document.getElementById('calcOffer');
      function calc(){
        var valid=[resale,packaging].every(function(el){return el.value!==''&&Number.isFinite(Number(el.value))&&Number(el.value)>=0&&Number(el.value)<=10000});
        var o=offers[calcOffer.value]||offers[current],p=Number(resale.value),bagCost=Number(packaging.value)*o.sachets,revenue=p*o.sachets,totalCost=o.productTotal+bagCost;
        document.getElementById('calcSachets').textContent=o.sachets;
        document.getElementById('calcRevenue').textContent=valid?money(revenue):'—';document.getElementById('calcCost').textContent=valid?money(totalCost):'—';document.getElementById('calcMargin').textContent=valid?money(revenue-totalCost):'—';
      }
      resale.addEventListener('input',calc);packaging.addEventListener('input',calc);calcOffer.addEventListener('change',calc);calc();
      document.getElementById('calcChoose').addEventListener('click',function(e){if(sending){e.preventDefault();return;}setOffer(calcOffer.value,false);offerSelect.dispatchEvent(new Event('change',{bubbles:true}));});

      function validPhone(value){var d=String(value||'').replace(/\\D/g,'');if(d.indexOf('212')===0)d='0'+d.slice(3);return /^0[67]\\d{8}$/.test(d)}
      function showStatus(message,type){status.textContent=message;status.className='status show '+type}function clearStatus(){status.className='status';status.textContent=''}function showPendingState(){if(form)form.style.display='none';if(pendingNotice)pendingNotice.classList.add('show')}function openSuccess(){if(!successModal)return;successModal.classList.add('show');successModal.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';setTimeout(function(){if(successClose)successClose.focus()},40)}function closeSuccess(){if(!successModal)return;successModal.classList.remove('show');successModal.setAttribute('aria-hidden','true');document.body.style.overflow=''}if(successClose)successClose.addEventListener('click',closeSuccess);if(successModal)successModal.addEventListener('click',function(e){if(e.target===successModal)closeSuccess()});document.addEventListener('keydown',function(e){if(e.key==='Escape'&&successModal&&successModal.classList.contains('show'))closeSuccess()});
async function orderEventId(data){
 var digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([data.name.trim(),data.phone.trim(),data.city.trim(),String(data.address||'').trim(),data.offer_package])));
 var key='az-order-'+Array.from(new Uint8Array(digest),function(n){return n.toString(16).padStart(2,'0')}).join('');
 var previous;try{previous=sessionStorage.getItem(key)}catch(_){}
 if(previous)return previous;
 var id=crypto.randomUUID();try{sessionStorage.setItem(key,id)}catch(_){}
 return id;
}
      form.addEventListener('submit',async function(event){
        event.preventDefault();if(sending)return;clearStatus();if(!form.reportValidity())return;if(!validPhone(form.phone.value)){showStatus('المرجو إدخال رقم هاتف مغربي صحيح يبدأ بـ 06 أو 07.','error');track('error','invalid_phone',current);form.phone.focus();return}sending=true;submitBtn.disabled=true;submitBtn.textContent='جاري تسجيل الطلب...';
        try{
          var data=Object.fromEntries(new FormData(form).entries()),params=new URLSearchParams(location.search);
          data.source='AzarBio - Landing V3 Short Form';data.utm_source=params.get('utm_source')||'';data.utm_medium=params.get('utm_medium')||'';data.utm_campaign=params.get('utm_campaign')||'';data.utm_content=params.get('utm_content')||'';data.utm_term=params.get('utm_term')||'';data.landing_page=location.href;data.client_elapsed_ms=String(Date.now()-loadedAt);
          data.revision=revision;data.event_id=await orderEventId(data);['ad_id','ad_name','adset_id','adset_name','campaign_id','video_name'].forEach(function(k){data[k]=params.get(k)||''});data.referrer=document.referrer;
          Object.assign(data,track('context'));track('beginCheckout',data.offer_package);
          var locked=[].slice.call(form.querySelectorAll('input,select'));locked.forEach(function(el){el.disabled=true});
          async function send(){var response=await fetch('/gros/order',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(data)}),result={};try{result=await response.json()}catch(e){}return {response:response,result:result}}
          var attempt=await send(),response=attempt.response,result=attempt.result;
          if(!response.ok&&result.error==='challenge_required'){
            submitBtn.textContent='كمّل التحقق لحماية طلبك';
            data.turnstile_token=await window.AzarBioChallenge.solve(result.sitekey);
            submitBtn.textContent='جاري تأكيد الطلب...';
            attempt=await send();response=attempt.response;result=attempt.result;
          }
          if(!response.ok||result.ok!==true||result.ignored||!result.order_id||!Number.isFinite(result.order_total)||result.order_total<0)throw new Error(result.error||'invalid_receipt');
          track('receipt',data,result);
          form.reset();setOffer('${first}',false);showStatus('تم تسجيل طلبك بنجاح. سنتواصل معك لتأكيد تفاصيل الطلب.','success');showPendingState();openSuccess();
        }catch(err){
          track('error',err.message,current);
          var map={challenge_required:"ما تأكدش التحقق. عاود إرسال نفس الطلب باش تحاول من جديد.",challenge_failed:"تعذر التحقق. عاود المحاولة بلا ما تبدل معلومات الطلب.",challenge_expired:"انتهت صلاحية التحقق. عاود المحاولة.",challenge_timeout:"سالاو مدة التحقق. عاود المحاولة.",challenge_cancelled:"تلغى التحقق. الطلب ما تأكدش؛ تقدر تعاود المحاولة.",challenge_unavailable:"خدمة التحقق ما متوفراش دابا. تأكد من الاتصال وعاود المحاولة.",price_changed:'تبدلات العروض. عاود حمّل الصفحة باش تشوف الثمن الحالي.',invalid_name:'المرجو إدخال الاسم بشكل صحيح.',invalid_phone:'المرجو إدخال رقم هاتف صحيح.',invalid_city:'المرجو إدخال المدينة.',invalid_address:'المرجو إدخال العنوان بشكل أوضح.',invalid_business_type:'المرجو اختيار نوع النشاط.',consent_required:'خاصك تأكد أن رقم الهاتف ديالك وأنك باغي الطلب.',invalid_offer:'المرجو اختيار عرض صحيح.',duplicate_phone:'توصلنا بطلب بهذا الرقم مؤخراً وهو قيد الإنجاز. ما تحتاجش تعاود الطلب.',order_pending:'توصلنا بطلبك وهو قيد الإنجاز. ما تحتاجش تعاود إرسال طلب جديد دابا.',too_fast:'راجع معلوماتك ثم حاول من جديد.',too_many_requests:'عدد المحاولات كبير. انتظر قليلاً ثم حاول من جديد.',upstream_error:'تعذر تسجيل الطلب مؤقتاً. حاول بعد قليل.',upstream_unavailable:'تعذر الاتصال بخدمة تسجيل الطلبات حالياً.'};showStatus(map[err.message]||'تعذر تسجيل الطلب حالياً. حاول مرة أخرى بعد قليل.','error');
        }finally{if(typeof data!=='undefined')delete data.turnstile_token;if(typeof locked!=='undefined')locked.forEach(function(el){el.disabled=false});window.AzarBioChallenge.clear();sending=false;submitBtn.disabled=false;if(!successModal.classList.contains('show'))submitBtn.focus();submitBtn.textContent='أرسل طلبي — سنتصل بك للتأكيد'}
      });
      updateSummary();
    })();
  </script>
  <script id="azarbio-footer-script">${footerScript}</script>
</body>
</html>`;

  res.statusCode = 200;
  if (req.method === 'HEAD') return res.end();
  res.end(html);
}
