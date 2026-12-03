// The published AzarBio catalog is the only contact-number source. No fallback number.
export function publishedContact(config) {
  if (typeof config?.phone !== 'string') return null;
  const raw = config.phone.trim().replace(/[٠-٩]/g, d => String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0)-1776));
  let number = raw.replace(/[\s().-]/g, '');
  if (/^0[5-8]\d{8}$/.test(number)) number = '212' + number.slice(1);
  else if (number.startsWith('+')) number = number.slice(1);
  else if (number.startsWith('00')) number = number.slice(2);
  else if (!/^212[5-8]\d{8}$/.test(number)) return null;
  // Accept the common +212 (0) presentation without keeping the trunk prefix.
  if (/^2120[5-8]\d{8}$/.test(number)) number = '212' + number.slice(4);
  if (!/^[1-9]\d{7,14}$/.test(number)) return null;
  if (number.startsWith('212') && !/^212[5-8]\d{8}$/.test(number)) return null;
  const local = /^212[5-8]\d{8}$/.test(number) ? '0' + number.slice(3) : '';
  return {number, tel:'tel:+' + number, display:local ? local.match(/.{2}/g).join(' ') : '+' + number};
}

export function whatsappUrl(contact, message) {
  return contact ? 'https://wa.me/' + contact.number + '?text=' + encodeURIComponent(message) : '';
}

// Preserve unrelated links and WhatsApp groups. Used only by AzarBio's legacy HTML proxy.
export function contactHref(href, contact) {
  if (/^tel:/i.test(href || '')) return contact?.tel || null;
  let url;try { url = new URL(href); } catch { return undefined; }
  if (!['https:','http:'].includes(url.protocol)) return undefined;
  const direct = url.hostname === 'wa.me' && /^\/\+?\d+\/?$/.test(url.pathname);
  const send = ['api.whatsapp.com','web.whatsapp.com'].includes(url.hostname) && url.pathname === '/send';
  if (!direct && !send) return undefined;
  if (!contact) return null;
  return whatsappUrl(contact, url.searchParams.get('text') || '');
}
