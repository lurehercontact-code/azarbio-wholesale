import test from 'node:test';
import assert from 'node:assert/strict';
import {footerSections,renderFooter,footerScript,footerStyles} from '../src/footer.js';
import {publishedContact} from '../src/contact.js';
const footerMarkup=renderFooter(publishedContact({phone:'0612345678'}));

test('Six independent bilingual information sections with working contact destinations',()=>{
 assert.equal(footerSections.length,6);
 assert.equal(new Set(footerSections.map(s=>s.id)).size,6);
 for(const section of footerSections){
  assert(footerMarkup.includes(`data-info-open="${section.id}"`));
  assert(footerMarkup.includes(section.ar));assert(footerMarkup.includes(section.fr));
  assert(section.french.length>=2&&section.arabic.length>=2);
 }
 assert.equal((footerMarkup.match(/<article hidden /g)||[]).length,12);
 assert(footerMarkup.includes('href="tel:+212612345678"'));
 assert(footerMarkup.includes('https://wa.me/212612345678?text='));
 assert(footerMarkup.includes('© 2026 AzarBio — Fruits lyophilisés en gros'));
 assert(!/vitamor|livraison|delivery|التوصيل|الشحن|garanti|remboursé sous|retour gratuit/i.test(footerMarkup));
 assert(footerStyles.includes('100dvh'));new Function(footerScript);
});

test('Privacy information discloses actual automatic trackers without fabricating consent',()=>{
 const text=footerSections.find(s=>s.id==='privacy').french.join(' ');
 for(const tool of ['Meta Pixel','Google Analytics 4','Microsoft Clarity'])assert(text.includes(tool));
 assert(text.includes('automatiquement'));assert(text.includes('masqués'));
 assert(!/avec votre consentement|conforme|CNDP|consentement accordé/i.test(text));
});
