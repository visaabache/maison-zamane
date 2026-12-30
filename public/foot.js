// The foot of every page. The store builds it in the browser and the Worker builds it for the blog, from this one file.
// "Zmane" means time: it opens with a day of 24 hours, filled in gold up to the present time in Morocco.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = {
  fr: { it: 'Il est', at: 'au Maroc', ask: 'Une question sur une montre ?', write: 'Écrivez-nous sur WhatsApp', shop: 'La boutique', watches: 'La collection', checks: 'Nos contrôles', faq: 'Avant d’acheter', guides: 'Guides et conseils', order: 'Votre commande', facts: ['Livraison incluse dans le prix', 'Rien à payer avant notre confirmation', '{d}\u00a0% par virement, le reste à la livraison'], follow: 'Nous suivre', privacy: 'Confidentialité' },
  en: { it: 'It is', at: 'in Morocco', ask: 'A question about a watch?', write: 'Write to us on WhatsApp', shop: 'The shop', watches: 'The collection', checks: 'Our checks', faq: 'Before you buy', guides: 'Guides and advice', order: 'Your order', facts: ['Delivery is included in the price', 'Nothing to pay before we confirm', '{d}% by transfer, the rest on delivery'], follow: 'Follow us', privacy: 'Privacy' },
};
const number = n => '+' + String(n).replace(/^(212)(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1 $2 $3 $4 $5 $6').replace(/ /g, '\u00a0');
// shop: name, whatsapp, instagram, deposit. about: the sentence under the logo. root: '/' on the blog. logo: ready HTML
export function foot({ lang, shop, about, root = '', logo = '', cookies = false }) {
  const t = T[lang] || T.fr, wa = `https://wa.me/${esc(shop.whatsapp)}`, link = (href, text) => `<li><a href="${href}">${text}</a></li>`;
  return `<div class="day" hidden><p><span>${t.it}</span> <time></time> <span>${t.at}</span></p><div class="line" aria-hidden="true"><i></i><b></b></div><ol aria-hidden="true">${[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => `<li>${h}</li>`).join('')}</ol></div>
<div class="talk"><p>${t.ask}</p><a href="${wa}" target="_blank" rel="noopener"><strong>${esc(number(shop.whatsapp))}</strong><span>${t.write} <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></span></a></div>
<div class="cols"><div class="brand"><strong data-name>${logo}</strong><p>${esc(about)}</p></div>
<div><p class="head">${t.shop}</p><ul>${link(root + '#collection', t.watches)}${link(root + '#checks', t.checks)}${link(root + '#faq', t.faq)}${link('/blog/', t.guides)}</ul></div>
<div><p class="head">${t.order}</p><ul>${t.facts.map(x => `<li>${esc(x.replace('{d}', shop.deposit))}</li>`).join('')}</ul></div></div>
<p class="end"><span>© ${new Date().getFullYear()} ${esc(shop.name)}</span>${shop.instagram ? `<a href="${esc(shop.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}<a href="/privacy">${t.privacy}</a><button type="button" data-cookies${cookies ? '' : ' hidden'}>Cookies</button></p>`;
}
// the time in Morocco, wherever the visitor is
let timer, again = () => {};
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); }); // a phone that wakes up
export function clock() {
  const day = document.querySelector('footer .day'); if (!day) return;
  // Morocco keeps GMT all year since 20 September 2026. Older phones still add an hour to its time zone, so it is not asked.
  const parts = () => { const d = new Date(); return [d.getUTCHours(), d.getUTCMinutes()]; };
  let seen = !('IntersectionObserver' in window);
  const tick = () => {
    const [h, m] = parts(), two = n => String(n).padStart(2, '0'), fr = document.documentElement.lang === 'fr', t = day.querySelector('time');
    t.dateTime = `${two(h)}:${two(m)}`; t.textContent = fr ? `${h}\u00a0h\u00a0${two(m)}` : `${two(h)}:${two(m)}`;
    if (seen) day.style.setProperty('--p', ((h * 60 + m) / 14.4).toFixed(2));
    clearTimeout(timer); timer = setTimeout(tick, 60020 - Date.now() % 60000); // again when the minute changes
  };
  again = tick; day.hidden = false; tick();
  // the hand travels to the present time when the line comes into view
  if (!seen) { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); seen = true; tick(); } }, { threshold: .4 }); io.observe(day); }
}
