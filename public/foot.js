// The foot of every page. The store builds it in the browser and the Worker builds it for the blog, from this one file.
// "Zmane" means time: it opens with an old pocket watch that runs and shows the present time in Morocco.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = {
  fr: { it: 'Il est', at: 'au Maroc', ask: 'Une question sur une montre ?', write: 'Écrivez-nous sur WhatsApp', shop: 'La boutique', watches: 'La collection', checks: 'Nos contrôles', faq: 'Avant d’acheter', guides: 'Guides et conseils', order: 'Votre commande', facts: ['Livraison incluse dans le prix', 'Rien à payer avant notre confirmation', '{d}\u00a0% par virement, le reste à la livraison'], follow: 'Nous suivre', privacy: 'Confidentialité' },
  en: { it: 'It is', at: 'in Morocco', ask: 'A question about a watch?', write: 'Write to us on WhatsApp', shop: 'The shop', watches: 'The collection', checks: 'Our checks', faq: 'Before you buy', guides: 'Guides and advice', order: 'Your order', facts: ['Delivery is included in the price', 'Nothing to pay before we confirm', '{d}% by transfer, the rest on delivery'], follow: 'Follow us', privacy: 'Privacy' },
};
// the blued steel hands, drawn upwards from the centre of a dial of 100; each one has its shadow under it
const HOUR = 'M-3 13Q0 15 3 13L2.1 0 1.9-32C3.4-35 10-37 9.6-43.5 9.2-48 3.8-49 0-61-3.8-49-9.2-48-9.6-43.5-10-37-3.4-35-1.9-32L-2.1 0Z', MINUTE = 'M-2.5 16Q0 18 2.5 16L1.7 0 1.2-62C1.6-66 4-68 3.8-71.5 3.5-76 1.4-77 0-92-1.4-77-3.5-76-3.8-71.5-4-68-1.6-66-1.2-62L-1.7 0Z', SECOND = 'M-5 22Q0 29 5 22L2 8A8 8 0 1 0-2 8ZM-2.2-6L0-84 2.2-6Z';
const turning = (kind, d) => `<span class="${kind}"><svg viewBox="-100 -100 200 200"><path d="${d}"/></svg></span>`, hand = (what, d) => `<span class="hand ${what}">${turning('shade', d)}${turning('steel', d)}</span>`;
const number = n => '+' + String(n).replace(/^(212)(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1 $2 $3 $4 $5 $6').replace(/ /g, '\u00a0');
// who made the site: a plain link, also written in public/index.html for readers without scripts
export const made = lang => lang === 'en' ? '<a href="https://abachedev.com/en/" target="_blank" rel="noopener">Website by AbacheDev</a>' : '<a href="https://abachedev.com/" target="_blank" rel="noopener">Site créé par AbacheDev</a>';
// shop: name, whatsapp, instagram, deposit. about: the sentence under the logo. root: '/' on the blog. logo: ready HTML
export function foot({ lang, shop, about, root = '', logo = '', cookies = false }) {
  const t = T[lang] || T.fr, wa = `https://wa.me/${esc(shop.whatsapp)}`, link = (href, text) => `<li><a href="${href}">${text}</a></li>`;
  return `<div class="now"><div class="day" hidden><div class="pocket" aria-hidden="true"><img src="/pocket.webp" width="960" height="1345" alt="" loading="lazy" decoding="async">${hand('hour', HOUR)}${hand('minute', MINUTE)}<i class="pin"></i>${hand('second', SECOND)}<i class="glass"></i></div><p><span>${t.it}</span> <time></time> <span>${t.at}</span></p></div>
<div class="talk"><p>${t.ask}</p><a href="${wa}" target="_blank" rel="noopener"><strong>${esc(number(shop.whatsapp))}</strong><span>${t.write} <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></span></a></div></div>
<div class="cols"><div class="brand"><strong data-name>${logo}</strong><p>${esc(about)}</p></div>
<div><p class="head">${t.shop}</p><ul>${link(root + '#collection', t.watches)}${link(root + '#checks', t.checks)}${link(root + '#faq', t.faq)}${link('/blog/', t.guides)}</ul></div>
<div><p class="head">${t.order}</p><ul>${t.facts.map(x => `<li>${esc(x.replace('{d}', shop.deposit))}</li>`).join('')}</ul></div></div>
<p class="end"><span>© ${new Date().getFullYear()} ${esc(shop.name)}</span>${shop.instagram ? `<a href="${esc(shop.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}<a href="/privacy">${t.privacy}</a><button type="button" data-cookies${cookies ? '' : ' hidden'}>Cookies</button>${made(lang)}</p>`;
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
    clearTimeout(timer); timer = setTimeout(tick, 60020 - Date.now() % 60000); // again when the minute changes
  };
  // the browser turns the hands by itself; they only need to start at the right place, and again after the phone slept
  const set = () => {
    const s = Date.now() / 1000 % 43200, w = day.querySelector('.pocket'); w.classList.remove('run'); void w.offsetWidth; // Morocco is on UTC
    for (const [k, v] of [['hour', s / 43200], ['minute', s % 3600 / 3600], ['second', s % 60 / 60]]) { w.style.setProperty('--' + k, -v); w.style.setProperty('--' + k + 'At', `${(v * -360).toFixed(1)}deg`); }
    w.classList.add('run'); if (seen) w.classList.add('seen');
    tick();
  };
  again = set; day.hidden = false; set();
  // the watch swings and its hands travel to the present time when it comes into view
  if (!seen) { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); seen = true; day.querySelector('.pocket').classList.add('seen'); } }, { threshold: .5 }); io.observe(day.querySelector('.pocket')); }
}
