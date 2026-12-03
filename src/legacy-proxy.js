import {contactHref} from './contact.js';

export default {
  async fetch(request, env, contact) {
    const incoming = new URL(request.url);
    const isWholesale = incoming.pathname === '/gros' || incoming.pathname === '/gros/';
    const isRetailDetails = incoming.pathname === '/details' || incoming.pathname === '/details/';
    if (!isWholesale && !isRetailDetails) return fetch(request);

    const target = new URL(isWholesale ? '/' : '/offre-famille', 'https://azarbio.vercel.app');
    target.search = incoming.search;
    const upstream = await fetch(new Request(target, request));
    const rewriter = new HTMLRewriter()
      .on('a[href]', { element(el) {
        const href=contactHref(el.getAttribute('href'),contact);
        if(href===undefined)return;
        if(href===null){el.removeAttribute('href');el.setAttribute('hidden','');return;}
        el.setAttribute('href',href);
        // Replace explicit phone labels, preserving the existing WhatsApp CTA text.
        if(href.startsWith('tel:'))el.setInnerContent(contact.display);
      }})
      .on('[src]', { element(el) {
        const value = el.getAttribute('src');
        if (value?.startsWith('/')) el.setAttribute('src', 'https://azarbio.vercel.app' + value);
      }})
      .on('link[href]', { element(el) {
        const value = el.getAttribute('href');
        if (value?.startsWith('/')) el.setAttribute('href', 'https://azarbio.vercel.app' + value);
      }})
      .on('head', { element(el) {
        el.append(`<style>
          .hero-media img,.real-photo img{display:block;width:100%;height:auto;max-height:460px;object-fit:contain;margin-inline:auto}
          .hero-media{max-height:460px;overflow:hidden}
          @media(max-width:700px){.hero-media{max-height:330px}.hero-media img,.real-photo img{max-height:330px}.hero h1{font-size:clamp(1.8rem,8vw,2.7rem);line-height:1.25}.hero .lead{font-size:1rem;line-height:1.7}}
        </style>`, { html: true });
      }})
      .on('.hero-copy h1', { element(el) {
        if (isWholesale) el.setInnerContent('فواكه مجففة بالتبريد للمحلات وإعادة البيع');
      }})
      .on('.hero-copy .lead', { element(el) {
        if (isWholesale) el.setInnerContent('مزيج مقرمش من 6 فواكه، مناسب للمحلات والمقاهي والحلويات. طلب الجملة يبدأ من 2.5 كغ، والتخزين يكون في مكان جاف ومحكم.');
      }})
      .transform(upstream);
    const headers = new Headers(upstream.headers);
    headers.set('Content-Security-Policy', "default-src 'self' https://azarbio.vercel.app; script-src 'self' 'unsafe-inline' https://scripts.clarity.ms https://www.clarity.ms https://connect.facebook.net https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://azarbio.vercel.app https:; media-src 'self' blob: https://azarbio.vercel.app https:; connect-src 'self' https://azarbio.vercel.app https://challenges.cloudflare.com https://www.facebook.com https://www.google-analytics.com https://region1.google-analytics.com https://*.clarity.ms; frame-src 'self' https://challenges.cloudflare.com; frame-ancestors 'self'; base-uri 'none'; form-action 'self' https://azarbio.vercel.app");
    headers.set('Cache-Control', 'no-store');
    headers.set('X-AzarBio-Page', isWholesale ? 'wholesale' : 'retail');
    return new Response(rewriter.body, { status: upstream.status, headers });
  }
};
