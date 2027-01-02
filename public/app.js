import * as start from './data.js';
import { modelOf } from './looks.js';
import { pageTitle, readUrl, rows, tidy, watchUrl, words as say } from './page.js';
import { track } from './track.js';
import { openGallery } from './gallery.js';
import { dock } from './dock.js';
import { foot, clock } from './foot.js';

const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
// everything typed in the dashboard is shown as text, never as code
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- data: from the dashboard when the store is online, otherwise the samples in data.js ----------
const live = window.zmaneLive; // read by boot.js before this file starts
const SHOP = { ...start.SHOP, ...live?.shop }, WATCHES = live ? live.watches : start.WATCHES;
const TEXT = { en: { ...start.TEXT.en, ...live?.text?.en }, fr: tidy({ ...start.TEXT.fr, ...live?.text?.fr }) };
const WALL = Math.min(5, WATCHES.length); // the wall holds five; the full list is below it

// ---------- shop ----------
// the language the visitor chose, otherwise the one of the address, otherwise the one of the phone; phones set to Arabic read the store in French
let lang = load('zmane-lang', readUrl(location.pathname)?.lang || (/^(fr|ar|ber|zgh)/i.test(navigator.language) ? 'fr' : 'en'));
if (!TEXT[lang]) lang = 'en';
const free = w => w.stock === 'available';
let bag = load('zmane-bag', []).filter(id => WATCHES.some(w => w.id === id && free(w))), sent = null;
let near = -1, piece = -1, hover = -1, wallY = 0;
const T = () => TEXT[lang], C = () => TEXT[lang].c, money = n => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB').format(n).replace(/\s/g, '\u00a0') + '\u00a0' + SHOP.currency;
const words = w => Object.fromEntries(Object.entries(say(w, lang)).map(([k, v]) => [k, esc(v)])), page = w => esc(watchUrl(w.id, lang));
// the year follows the name, unless the name already says it
const year = w => w.year && !w.name.includes(w.year) ? w.year : '', title = w => `${esc(w.name)}${year(w) ? ` <span>${year(w)}</span>` : ''}`, plain = w => [w.name, year(w)].filter(Boolean).join(' ');
// a long name is set smaller
const size = w => { const n = plain(w).length; return n > 80 ? ' class="t3"' : n > 32 ? ' class="t2"' : ''; };
const LONG = 700, long = t => un(t).length > LONG || t.split('\n').length > 9; // from here on a description starts folded
const state = w => free(w) ? T().stock : C()[w.stock];
const buy = (w, short) => free(w) ? `<button class="btn full" type="button" data-add="${esc(w.id)}"${short ? ' data-short' : ''}>${label(w.id, short)}</button>` : '';
const label = (id, short) => bag.includes(id) ? T().added : short ? C().order : T().add;
const cost = n => { const [a] = money(n).split('\u00a0' + SHOP.currency); return `${a}<i>${esc(SHOP.currency)}</i>`; };
const price = w => `<p class="price">${cost(w.price)}<small>${state(w)}${free(w) ? `<br>${C().shipped}` : ''}</small></p>`;
// what is paid and when, the same lines on the page of a watch and in the order
const fill = (t, o) => esc(t).replace(/\{(\w+)\}/g, (m, k) => esc(o[k])), deposit = (total, rate) => Math.round(total * rate / 100);
const pay = (total, rate) => { const d = deposit(total, rate); return { rate, deposit: money(d), rest: money(total - d) }; };
const plan = (total, rate = SHOP.deposit) => { const c = C(), p = pay(total, rate); return `<dl class="plan">${[[c.todayL, money(0)], [c.depositL, p.deposit], [c.restL, p.rest]].map(([a, b]) => `<div><dt>${fill(a, p)}</dt><dd>${b}</dd></div>`).join('')}</dl>`; };
const real = w => !!w?.photos?.length; // a watch with photos is shown with them everywhere, the 3D watch is only for watches without
const dial = w => real(w) ? photo(w.photos[0], w) : drawn(w.look);
// a watch without a photo: a simple drawing in its own colours
let drawings = 0;
const drawn = l => {
  const m = l.gold ? ['#f0d59a', '#8a6328'] : ['#eceef1', '#7d8289'], n = parseInt(String(l.dial).slice(1), 16) || 0, light = (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 140, ink = light ? '#3a2c17' : '#f1e6c8', id = 'm' + ++drawings, at = (r, a) => `${(60 + r * Math.sin(a)).toFixed(1)} ${(75 - r * Math.cos(a)).toFixed(1)}`;
  const marks = Array.from({ length: 12 }, (_, i) => `M${at(l.type === 'dress' ? 25 : 24, i * Math.PI / 6)}L${at(30, i * Math.PI / 6)}`).join(''), hand = (r, a, w) => `<path d="M${at(-5, a)}L${at(r, a)}" stroke="${ink}" stroke-width="${w}" stroke-linecap="round"/>`;
  return `<svg class="dial" viewBox="0 0 120 150" aria-hidden="true"><defs><linearGradient id="${id}" x2="1" y2="1"><stop stop-color="${m[0]}"/><stop offset="1" stop-color="${m[1]}"/></linearGradient></defs><path d="M45 8h30l5 34H40zM45 142h30l5-34H40z" fill="${l.band === 'steel' ? `url(#${id})` : esc(l.strap)}" stroke="#ffffff2e"/><path d="M99 71h7v8h-7z" fill="${m[1]}"/><circle cx="60" cy="75" r="40" fill="url(#${id})"/>${l.type === 'diver' ? '<circle cx="60" cy="75" r="38" fill="#101418"/>' : ''}<circle cx="60" cy="75" r="33.5" fill="${esc(l.dial)}" stroke="${m[1]}" stroke-width=".8"/>${l.type === 'chrono' ? '<g fill="#efe3c6"><circle cx="47" cy="75" r="7"/><circle cx="73" cy="75" r="7"/><circle cx="60" cy="89" r="7"/></g>' : ''}<path d="${marks}" stroke="${ink}" stroke-width="1.6"/>${hand(16, -1.05, 2.6)}${hand(25, 1.05, 1.9)}${hand(27, 2.7, .6)}<circle cx="60" cy="75" r="2" fill="${ink}"/></svg>`;
};
const arrow = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d < 0 ? 'M20 12H4m6-6-6 6 6 6' : 'M4 12h16m-6-6 6 6-6 6'}" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
const cross = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
const ask = (w, kind = 'quiet') => `<a class="${kind}" target="_blank" rel="noopener" href="${esc(`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(`${C().askMsg} ${plain(w)}`.replace(/\u00a0/g, ' '))}`)}">${C().ask}</a>`;

function drawBag() {
  const items = WATCHES.filter(w => bag.includes(w.id)), sum = items.reduce((a, w) => a + w.price, 0), f = load('zmane-me', {}), c = C();
  const field = (k, type, auto, need, more = '') => `<label for="o-${k}">${c[k]}<input id="o-${k}" name="${k}" type="${type}" autocomplete="${auto}" value="${esc(f[k])}" maxlength="${k === 'address' ? 200 : k === 'note' ? 1000 : k === 'phone' ? 40 : k === 'email' ? 120 : 80}"${more}${need ? ` required aria-describedby="e-${k}"` : ''}>${need || k === 'email' ? `<span class="miss" id="e-${k}"></span>` : ''}</label>`;
  $('#count').textContent = items.length; $('#count').classList.toggle('on', items.length > 0);
  $('#bag').innerHTML = `<div class="top"><h2 tabindex="-1" autofocus>${sent ? fill(c.thanks, sent) : items.length ? c.yourOrder : T().bag}</h2><button class="shut" type="button" data-close aria-label="${T().close}">${cross}</button></div>` + (sent
    ? `<p class="done">${fill(c.thanksP, sent)}${sent.email ? ` ${fill(c.mailed, sent)}` : ''}</p>${sent.items.map(w => `<div class="item">${dial(w)}<strong>${title(w)}</strong><span>${money(w.price)}</span></div>`).join('')}<ol class="steps">${c.steps.map(t => `<li>${fill(t, { ...sent, ...pay(sent.total, sent.rate) })}</li>`).join('')}</ol><p class="calm">${c.calm}</p><p><a class="btn" href="/#collection" data-leave>${c.again}</a></p>`
    : items.length
    ? items.map(w => `<div class="item">${dial(w)}<strong>${title(w)}</strong><span>${money(w.price)}</span><button type="button" data-remove="${esc(w.id)}">${T().remove}</button></div>`).join('')
      + `<form id="order" novalidate>${field('yourName', 'text', 'name', 1, ' autocapitalize="words" enterkeyhint="next"')}<div class="two">${field('phone', 'tel', 'tel', 1, ' placeholder="06 12 34 56 78" enterkeyhint="next"')}${field('city', 'text', 'address-level2', 1, ' autocapitalize="words" enterkeyhint="done"')}</div>${SHOP.mail ? field('email', 'email', 'email', 0, ' aria-describedby="e-email" autocapitalize="none" spellcheck="false" enterkeyhint="done"') : ''}<details class="extra"${f.address ? ' open' : ''}><summary>${c.extra}</summary>${field('address', 'text', 'street-address')}${field('note', 'text', 'off')}</details><div class="due">${items.length > 1 ? `<p class="sum"><span>${T().total}</span><span>${money(sum)}</span></p>` : ''}${plan(sum)}</div><input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="wrong" role="alert" hidden></p><button class="btn full">${T().send}</button><p class="calm">${c.noPay} ${c.privacy}</p></form>${WATCHES.some(w => free(w) && !bag.includes(w.id)) ? `<p class="another"><a class="quiet" href="/#collection" data-leave>${c.another}</a></p>` : ''}`
    : `${wrong ? `<p class="wrong" role="alert">${esc(wrong)}</p>` : ''}<p class="none">${T().empty}</p><p><a class="btn full" href="/#collection" data-leave>${T().heroGo}</a></p>`);
  if (wrong && $('#order .wrong')) { $('#order .wrong').textContent = wrong; $('#order .wrong').hidden = false; }
}
let ref = '', wrong = ''; // the same number is kept while the customer tries again, so an order is never saved twice
// the customer starts to fill in the order
let began = false;
document.addEventListener('focusin', e => { if (!began && e.target.closest?.('#order')) { began = true; track('checkout', WATCHES.filter(w => bag.includes(w.id)), SHOP.currency); } });
// a field left empty says so under itself, in the language of the store
const check = i => { const c = C(), t = i.id === 'o-email' ? (!i.value.trim() || /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(i.value.trim()) ? '' : c.missMail) : i.id === 'o-phone' ? (i.value.replace(/\D/g, '').length < 8 ? c.missPhone : '') : i.value.trim() ? '' : i.id === 'o-city' ? c.missCity : c.missName; $('#e-' + i.name).textContent = t; if (t) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); return !t; };
document.addEventListener('input', e => { if (e.target.closest('#order') && e.target.getAttribute('aria-invalid')) check(e.target); });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'order') return;
  e.preventDefault();
  const form = e.target, btn = form.querySelector('.btn'), f = Object.fromEntries(new FormData(form)), items = WATCHES.filter(w => bag.includes(w.id)), c = C();
  if (btn.disabled) return;
  const bad = [...form.querySelectorAll('[required],#o-email')].filter(i => !check(i)); if (bad.length) { bad[0].focus(); return; }
  ref = ref || 'Z-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
  save('zmane-me', { yourName: f.yourName, phone: f.phone, email: f.email, city: f.city, address: f.address });
  wrong = ''; form.querySelector('.wrong').hidden = true; btn.disabled = true; btn.classList.add('busy'); btn.textContent = c.sending;
  let r = null, d = {};
  try { r = await fetch('/api/order', { method: 'POST', signal: AbortSignal.timeout?.(20000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, name: f.yourName, phone: f.phone, email: f.email, city: f.city, address: f.address, note: f.note, website: f.website, lang, ids: items.map(w => w.id) }) }); d = await r.json(); } catch { /* no connection: the message below says so */ }
  if (d.ok || (r?.status === 409 && d.ref === ref)) { // saved, now or on an earlier try whose answer was lost
    sent = { ref, name: f.yourName.trim(), phone: f.phone.trim(), email: (f.email || '').trim(), items, total: d.total ?? items.reduce((a, w) => a + w.price, 0), rate: d.rate ?? SHOP.deposit };
    track('order', items, SHOP.currency, ref); ref = ''; bag = []; save('zmane-bag', bag); drawBag(); drawNear(); drawPiece(); $('#bag').scrollTop = 0; $('#bag h2').focus(); return;
  }
  if (d.gone?.length) {
    const lost = WATCHES.filter(w => d.gone.includes(w.id)); lost.forEach(w => { w.stock = 'reserved'; });
    wrong = c.gone.replace('{list}', lost.map(plain).join(', ')); ref = ''; bag = bag.filter(id => !d.gone.includes(id)); save('zmane-bag', bag); drawBag(); drawNear(); drawPiece(); wrong = ''; return;
  }
  btn.disabled = false; btn.classList.remove('busy'); btn.textContent = T().send;
  const p = form.querySelector('.wrong'); p.textContent = r?.status === 429 ? c.many : c.failed; p.hidden = false;
});

let flat = false; // true when this browser cannot show 3D: photos or drawn dials take its place
const photo = (u, w) => `<img src="${esc(u)}" alt="${esc(plain(w))}" loading="lazy">`;
function drawNear() {
  $('#near').hidden = near < 0; document.body.classList.toggle('close', near >= 0);
  if (near < 0) return;
  const w = WATCHES[near];
  // one watch, its price, one button: everything else is on the page of the watch
  $('#near').innerHTML = `<button class="back" type="button" data-wall>${arrow(-1)}${T().back}</button><h2 tabindex="-1"${size(w)}>${title(w)}</h2><p class="price">${cost(w.price)}<small>${free(w) ? C().shipped : state(w)}</small></p>${buy(w)}<a class="quiet" href="${page(w)}">${T().inside}</a>${WALL > 1 ? `<div class="move"><button type="button" data-go="-1" aria-label="${T().prev}"${near ? '' : ' disabled'}>${arrow(-1)}</button><span class="dots" role="img" aria-label="${near + 1} / ${WALL}">${Array.from({ length: WALL }, (_, i) => `<i${i === near ? ' class="on"' : ''}></i>`).join('')}</span><button type="button" data-go="1" aria-label="${T().next}"${near < WALL - 1 ? '' : ' disabled'}>${arrow(1)}</button></div>` : ''}`;
}
const un = h => h.replace(/&(amp|lt|gt|quot|#39);/g, (m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[k])); // words() is already made safe, and the sheet makes it safe again
function sheet(w) {
  const c = C(), t = words(w);
  return `<div class="proof"><div class="wrap"><div class="paper" id="sheet"><div><h2>${c.cond}</h2>${!real(w) && t.text.length > 200 ? `<p class="lines">${t.text}</p>` : ''}${t.strapText && (real(w) || t.strapText.length > 200) ? `<p class="lines">${t.strapText}</p>` : ''}${ask(w)}</div><dl>${rows(w, lang, c).map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl></div></div></div>`;
}
// a description keeps the lines it was written with; a very long one opens with "Read more"
const about = t => !t ? '' : long(t) ? `<p class="about fold" id="about">${t}</p><button class="more" type="button" data-more aria-expanded="false" aria-controls="about">${C().more}</button>` : `<p class="about">${t}</p>`;
// the page of a watch with photos: the photos, then what is needed to decide
function gallery(w) {
  const P = w.photos, many = P.length > 1, name = esc(plain(w)), c = C();
  return `<div class="real"><div class="wrap"><div class="gallery"><div class="shots">${P.map((u, i) => `<button class="shot" type="button" data-view="${i}" aria-label="${c.zoom}, ${i + 1} / ${P.length}"><img src="${esc(u)}" alt="${name}, ${i + 1} / ${P.length}" draggable="false"></button>`).join('')}</div>`
    + (many ? `<div class="thumbs">${P.map((u, i) => `<button type="button" data-shot="${i}" aria-label="Photo ${i + 1} / ${P.length}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>` : '')
    + `<div class="tools">${many ? `<span class="count"><b>1</b> / ${P.length}</span>` : '<span></span>'}<button type="button" data-view="now" title="${c.zoom}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span>${c.zoom}</span></button></div>`
    + (many ? `<div class="arrows"><button type="button" data-turn="-1" aria-label="${c.prev}">${arrow(-1)}</button><button type="button" data-turn="1" aria-label="${c.next}">${arrow(1)}</button></div>` : '')
    + `</div><div class="offer"><h1 tabindex="-1"${size(w)}>${title(w)}</h1>${price(w)}<div class="row">${buy(w)}${ask(w, 'btn')}</div>${free(w) ? plan(w.price) : ''}${about(words(w).text)}<button class="quiet" type="button" data-sheet>${c.toSheet}</button></div></div></div>`;
}
function drawPiece() {
  $('#piece').hidden = piece < 0; $('#shop').hidden = piece >= 0; document.body.classList.toggle('withPhotos', real(WATCHES[piece]));
  if (piece < 0) return;
  const w = WATCHES[piece], t = words(w), n = WATCHES[(piece + 1) % WATCHES.length], step = (k, h, p) => `<section><div><p class="kind">${k}</p><h3>${h}</h3><p class="few">${p}</p></div></section>`;
  $('#piece').innerHTML = (real(w) ? gallery(w) : `<div id="steps"><section>${flat ? `<div class="still">${dial(w)}</div>` : ''}<div><h1 tabindex="-1"${size(w)}>${title(w)}</h1><p class="few">${t.text}</p>${price(w)}<div class="row">${buy(w)}<button class="quiet" type="button" data-sheet>${C().toSheet}</button></div></div></section><p class="tip">${matchMedia('(hover: none)').matches ? C().scrollTouch : T().scroll}</p>` + step(T().first, t.dial || T().first, t.text) + step(T().case, T().move, `${t.move ? t.move + '. ' : ''}${esc(T().moveText)}`) + step(T().wrist, t.strap || T().wrist, t.strapText)
    + `<section class="last"><div><p class="kind">${T().whole}</p><h2${size(w)}>${title(w)}</h2>${price(w)}<div class="row">${buy(w)}<a class="quiet" href="/#collection">${T().back}</a></div></div></section></div>`) + sheet(w)
    + (n === w ? '' : `<a class="nextUp" href="${page(n)}"><div class="wrap"><p>${C().nextUp}</p><h2${size(n)}>${title(n)}</h2><span>${free(n) ? money(n.price) : state(n)}</span>${arrow(1)}</div></a>`)
    + `<div class="bar" inert><strong>${title(w)}</strong><span>${free(w) ? money(w.price) : state(w)}</span>${buy(w, 1)}</div>`;
  openGallery({ zoom: C().zoom, shut: C().shut }); bar();
}
// on a watch page the price and the button stay at hand between the first and the last screen
function bar() {
  const b = $('.bar'), l = $('#piece .last'); if (!b || piece < 0) { document.body.classList.remove('buying'); return; }
  if (!l) { const on = ($('.real .btn') || $('.real .price')).getBoundingClientRect().bottom < 60; b.classList.toggle('on', on); b.inert = !on; document.body.classList.toggle('buying', on); return; }
  const r = l.getBoundingClientRect(), on = scrollY > innerHeight * .55 && !(r.top < innerHeight * .5 && r.bottom > innerHeight * .5);
  b.classList.toggle('on', on); b.inert = !on; document.body.classList.toggle('buying', on);
}
// over the showroom the top bar melts into the dark, over text it is solid
const topBar = () => document.body.classList.toggle('down', piece < 0 ? scrollY > $('#collection').offsetTop + innerHeight * .6 : scrollY > 8);
addEventListener('scroll', () => { bar(); topBar(); }, { passive: true });
function drawAll() {
  $('footer .wrap').innerHTML = foot({ lang, root: '/', shop: SHOP, about: T().foot, cookies: $('footer [data-cookies]')?.hidden === false });
  document.documentElement.lang = lang; $('#lang').innerHTML = lang === 'en' ? '<span>Français</span><abbr>FR</abbr>' : '<span>English</span><abbr>EN</abbr>'; $('#lang').ariaLabel = lang === 'en' ? 'Français' : 'English'; $('#lang').lang = lang === 'en' ? 'fr' : 'en';
  name(); document.querySelectorAll('[data-name]').forEach(e => { if (SHOP.name === start.SHOP.name) e.innerHTML = `<img src="${e.closest('footer') ? '/logo-gold.svg" width="300" height="172' : '/logo.svg" width="568" height="100'}" alt="${esc(SHOP.name)}">`; else e.textContent = SHOP.name; }); // the logo is drawn for this name
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = T()[e.dataset.t]);
  document.querySelector('[data-t=sample]').hidden = !WATCHES.some(w => w.sample);
  if (!WATCHES.length) { $('[data-t=wallSub]').textContent = C().none; $('.hint').hidden = true; } else if (matchMedia('(hover: none)').matches) $('.hint').textContent = C().pickTouch;
  $('#checkList').innerHTML = T().checks.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
  $('#faqList').innerHTML = T().faq.map(([a, b], i) => `<details${i ? '' : ' open'}><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join('');
  $('#spots').innerHTML = WATCHES.slice(0, WALL).map((w, i) => `<a href="${page(w)}" data-near="${i}" aria-label="${esc(plain(w))}, ${money(w.price)}">${flat ? dial(w) : ''}<span><em class="cut">${title(w)}</em><small>${free(w) ? money(w.price) : state(w)}</small></span></a>`).join('');
  $('#all').hidden = WATCHES.length <= 5; $('#all h2').textContent = C().all;
  $('#list').innerHTML = WATCHES.length <= 5 ? '' : WATCHES.map(w => `<a href="${page(w)}">${dial(w)}<strong>${title(w)}</strong><span>${free(w) ? money(w.price) : state(w)}</span></a>`).join('');
  const posts = (live?.posts || []).filter(p => p.lang === lang);
  $('#journal').hidden = !posts.length; $('#journal .cards').innerHTML = posts.map(p => `<a href="/blog/${esc(p.slug)}">${p.cover ? `<img src="${esc(p.cover)}" width="1600" height="900" alt="${esc(p.alt)}" loading="lazy" decoding="async">` : '<i></i>'}<h3>${esc(lang === 'fr' ? tidy(p.title) : p.title)}</h3><p>${esc(lang === 'fr' ? tidy(p.description) : p.description)}</p></a>`).join('');
  drawBag(); drawNear(); drawPiece(); placed = ''; chat(); clock();
}
// the WhatsApp button names the watch the customer is looking at
const chat = () => { const w = WATCHES[near >= 0 ? near : piece]; dock(w ? plain(w) : ''); };
let placed = '';
const seen = new Set(), view = w => { if (w && !seen.has(w.id)) { seen.add(w.id); track('view', [w], SHOP.currency); } }; // each watch is counted once per visit
const openBag = () => { drawBag(); $('#bag').showModal(); };
function setNear(i) {
  if (flat && i >= 0) { visit(watchUrl(WATCHES[i].id, lang)); return; }
  const was = near; near = i; view(WATCHES[i]);
  if (i >= 0 && was < 0) { wallY = $('#collection').offsetTop; scrollTo({ top: wallY, behavior: 'instant' }); }
  document.documentElement.style.overflow = i >= 0 ? 'hidden' : '';
  drawNear(); chat();
  if (i >= 0) { $('#near h2').focus({ preventScroll: true }); } else if (was >= 0 && piece < 0) $(`[data-near="${was}"]`)?.focus({ preventScroll: true });
}
// the title and the address of what is on the screen, also used when the page is shared
function name() {
  const w = WATCHES[piece], own = document.querySelector('link[rel=canonical]');
  document.title = w ? pageTitle(w, lang, SHOP.name) : SHOP.name + (lang === 'fr' ? ' | Montres vintage et modernes au Maroc' : ' | Vintage and modern watches in Morocco');
  if (own) own.href = location.origin + (w ? watchUrl(w.id, lang) : '/');
}
// every watch has its own address. The first ones were /#alex-max: they still open, and change to the new form
function route() {
  const u = readUrl(location.pathname), id = u ? u.id : location.hash.slice(1), i = WATCHES.findIndex(w => w.id === id), was = piece;
  if (near >= 0) setNear(-1);
  if (i >= 0 && location.pathname !== watchUrl(id, lang)) history.replaceState(null, '', watchUrl(id, lang) + location.search);
  if (i === piece) return;
  piece = i; drawPiece(); name(); view(WATCHES[i]); bar(); chat();
  if (i >= 0) { if (window.zmaneReady) scrollTo({ top: 0, behavior: 'instant' }); $('#piece h1').focus({ preventScroll: true }); }
  else if (was >= 0) (document.getElementById(id) || $('#collection')).scrollIntoView({ behavior: 'instant' });
}
addEventListener('hashchange', route); addEventListener('popstate', route);
function visit(url) { history.pushState(null, '', url); route(); }
// links between the pages of the store open at once, without loading the store again
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin) return;
  if (a.dataset.near) { e.preventDefault(); setNear(+a.dataset.near); return; } // on the wall the watch first comes closer
  const w = readUrl(a.pathname); if (w ? !WATCHES.some(x => x.id === w.id) : a.pathname !== '/' || location.pathname === '/') return;
  e.preventDefault(); visit(a.pathname + a.hash);
});
addEventListener('keydown', e => { if (near < 0 || $('#bag').open) return; if (e.key === 'Escape') setNear(-1); if (/^Arrow(Right|Down)$/.test(e.key)) go(1); if (/^Arrow(Left|Up)$/.test(e.key)) go(-1); });
const go = d => { const i = near + d; if (i >= 0 && i < WALL) setNear(i); };
let rolled = 0; // one turn of the wheel is one watch
addEventListener('wheel', e => { if (near < 0 || $('#bag').open) return; e.preventDefault(); if (Math.abs(e.deltaY) < 8 || performance.now() - rolled < 900) return; rolled = performance.now(); go(e.deltaY > 0 ? 1 : -1); }, { passive: false });
// close to a watch, a swipe up or to the left shows the next one; everywhere else a finger turns the watch
let tx = 0, ty = 0, turn = 0, turning = false, slide = 0; // slide: how far the finger has pulled the watch, in pixels
addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; turning = near < 0 && e.touches.length === 1 && !!e.target.closest?.('#home, #steps'); }, { passive: true });
// the page behind must not scroll while a watch is close
addEventListener('touchmove', e => { if (near >= 0 && !$('#bag').open && e.touches.length === 1) { if (e.cancelable) e.preventDefault(); const x = e.touches[0].clientX - tx, y = e.touches[0].clientY - ty; slide = Math.abs(x) > Math.abs(y) ? x : y; } }, { passive: false });
addEventListener('touchmove', e => { if (!turning) return; const x = e.touches[0].clientX - tx, y = e.touches[0].clientY - ty; if (Math.abs(x) > 8 && Math.abs(x) > Math.abs(y)) turn = clamp(x / innerWidth * 1.9, -.85, .85); }, { passive: true });
addEventListener('touchcancel', () => { turning = false; turn = slide = 0; }, { passive: true });
addEventListener('touchend', e => { turning = false; turn = slide = 0; const x = e.changedTouches[0].clientX - tx, y = e.changedTouches[0].clientY - ty; if (near < 0 || $('#bag').open) return; const far = Math.abs(x) > Math.abs(y) ? x : y; if (Math.abs(far) > 45) go(far < 0 ? 1 : -1); }, { passive: true });
let mx = 0, my = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (e.target === $('#bag')) return $('#bag').close(); if (e.target.closest('[data-leave]')) { $('#bag').close(); if (near >= 0) setNear(-1); } if (!b) return; const d = b.dataset;
  if (d.more !== undefined) { const p = $('#about'), on = p.classList.toggle('open'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? C().less : C().more; if (!on && p.getBoundingClientRect().top < 70) p.scrollIntoView({ block: 'center' }); return; }
  if (d.go) go(+d.go); else if ('wall' in d) setNear(-1); else if ('sheet' in d) $('#sheet').scrollIntoView({ block: 'center' }); else if ('close' in d) $('#bag').close();
  else if (d.add) { if (!bag.includes(d.add)) { bag.push(d.add); ref = ''; save('zmane-bag', bag); track('cart', WATCHES.filter(w => w.id === d.add), SHOP.currency); } document.querySelectorAll('[data-add]').forEach(x => { if (x.dataset.add === d.add) x.textContent = label(d.add); }); sent = null; openBag(); }
  else if (d.remove) { bag = bag.filter(x => x !== d.remove); ref = ''; save('zmane-bag', bag); drawBag(); document.querySelectorAll(`[data-add="${d.remove}"]`).forEach(x => x.textContent = label(d.remove, 'short' in x.dataset)); }
  else if (b.id === 'bagOpen') { if (bag.length) sent = null; openBag(); }
  else if (b.id === 'lang') { lang = lang === 'en' ? 'fr' : 'en'; save('zmane-lang', lang); if (piece >= 0) history.replaceState(null, '', watchUrl(WATCHES[piece].id, lang)); drawAll(); }
});
const over = e => { hover = +(e.target.closest?.('[data-near]')?.dataset.near ?? -1); };
document.addEventListener('pointerover', over); document.addEventListener('focusin', over);

// Safari before 15.4 has no pop-up windows of its own
if (!$('#bag').showModal) { const b = $('#bag'); b.showModal = () => b.setAttribute('open', ''); b.close = () => b.removeAttribute('open'); Object.defineProperty(b, 'open', { get: () => b.hasAttribute('open') }); addEventListener('keydown', e => { if (e.key === 'Escape') b.close(); }); }
drawAll(); route(); window.zmaneReady = true;

// ---------- 3D showroom ----------
let THREE, losses = 0;
async function showroom() {
  THREE = await import('./vendor/three.js'); const { buildWatch, stoneTexture } = await import('./watch.js');
  await Promise.race([document.fonts.load('500 40px Jost', 'ZMANE 123'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas: $('#stage'), antialias: true, powerPreference: 'high-performance' });
  // phones can take the 3D memory back, for example after a visit to another app: start again on a new canvas
  renderer.domElement.addEventListener('webglcontextlost', () => {
    const again = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', again); renderer.setAnimationLoop(null); const c = $('#stage').cloneNode(); $('#stage').replaceWith(c); placed = ''; if (++losses > 3) picture(); else showroom().catch(picture); };
    document.addEventListener('visibilitychange', again); setTimeout(again, 300);
  }, { once: true });
  setTimeout(() => { losses = 0; }, 60000);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setClearColor(0x07080a);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 120);
  scene.fog = new THREE.Fog(0x07080a, 22, 44);

  // studio reflections: a black room with a few soft lamps
  { const room = new THREE.Scene(), lamp = (w, h, x, y, z, v, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: 0x0b0c0f, side: THREE.BackSide })));
    lamp(7, 3, 0, 8, 4, 9, 0xfff1dc); lamp(4, 7, -7, 2, 9, 1.5, 0xfff4e6); lamp(5, 6, 9, 0, 7, .7, 0xdfe8ff); lamp(1.6, 9, -9, 1, 4, 6, 0xe8efff); lamp(1.2, 8, 9, 2, 3, 5, 0xffe9cc); lamp(5, 1, 2, -6, 7, 1.6); lamp(2.4, 2.4, -4, 5, 9, 4); lamp(9, 1, 0, 3, -9, 3);
    const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(room, .02).texture; p.dispose(); }


  const wall = new THREE.Group(); scene.add(wall);
  const st = new THREE.CanvasTexture(stoneTexture()); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.colorSpace = THREE.SRGBColorSpace;
  const stone = (c, rx, ry, b) => { const t = st.clone(); t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ color: c, map: t, bumpMap: t, bumpScale: b, roughness: .92, envMapIntensity: .12 }); };
  const wallMat = stone(0x55585c, 5, 2.5, 5), slabMat = stone(0x8d8a84, .9, 1.4, 5);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), wallMat); back.position.set(0, 3, -2.6); wall.add(back);
  const fade = (c, dir) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, v: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform vec3 c;uniform float v;void main(){float a=${dir};gl_FragColor=vec4(c*a*v,1.);}` });
  // the beam is brightest where you look through its middle, so its edges stay soft
  const coneMat = () => { const m = fade('#ffdca8', 'pow(u.y,1.5)*pow(f,2.2)*.75'); m.vertexShader = 'varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}'; m.fragmentShader = m.fragmentShader.replace('varying vec2 u;', 'varying vec2 u;varying vec3 n,e;').replace('float a=', 'float f=abs(dot(normalize(n),normalize(e)));float a='); return m; };
  // a real photo, hung on the stone and lit by the same lamp
  const print = w => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), im = new Image(), root = new THREE.Group(); c.width = 800; c.height = 1000; g.fillStyle = '#1b1c20'; g.fillRect(0, 0, 800, 1000);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    im.onload = () => { const k = Math.max(800 / im.naturalWidth, 1000 / im.naturalHeight), a = im.naturalWidth * k, b = im.naturalHeight * k; g.drawImage(im, (800 - a) / 2, (1000 - b) / 2, a, b); t.needsUpdate = true; }; im.src = w.photos[0];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.375), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })); root.add(m);
    return { root, real: true, light: v => m.material.color.setScalar(Math.min(1, v * 1.15)), explode() {}, tick() {} };
  };
  // the wall watches are built at the start, any other one when its page is opened
  const units = [], build = i => {
    if (units[i]) return units[i];
    const w = WATCHES[i], tint = new THREE.Color(w.look.glow).lerp(new THREE.Color(0xb9a894), .38);
    const g = new THREE.Group(), watch = real(w) ? print(w) : buildWatch(modelOf(w.look)); wall.add(g); if (i >= WALL) g.position.set(0, 0, 0);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 4.3, 1), slabMat); slab.position.z = -1.95; g.add(slab); if (watch.real) { slab.scale.y = .8; slab.position.y = -.43; }
    const edge = new THREE.Mesh(new THREE.BoxGeometry(2.74, .035, .04), new THREE.MeshBasicMaterial({ color: 0xffffff })); edge.position.set(0, -2.16, -1.43); g.add(edge);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.4), fade(tint, 'pow(max(0.,1.-length((u-.5)*2.)),1.6)')); glow.position.set(-.5, -.3, -2.5); g.add(glow);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(.85, 4.3), fade(tint, 'pow(1.-u.x,1.4)*smoothstep(0.,.25,u.y)*smoothstep(1.,.6,u.y)')); side.position.set(-.92, 0, -1.44); g.add(side);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(.1, 1.15, 2.8, 48, 1, true), coneMat()); cone.position.set(0, 2.7, -.5); g.add(cone);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .05, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); lamp.position.set(0, 4.12, -.5); g.add(lamp);
    const spot = new THREE.SpotLight(0xffe3bd, 0, 11, .5, .75, .6); spot.position.set(.2, 5, 2.4); spot.target = slab; g.add(spot);
    watch.root.rotation.x = -.06; g.add(watch.root);
    return units[i] = { g, watch, glow, side, cone, lamp, edge, spot, v: 0 };
  };
  for (let i = 0; i < WALL; i++) build(i);
  const key = new THREE.DirectionalLight(0xffeedd, 0); key.position.set(-4, 6, 8); scene.add(key);

  let zone = '', W = 0, H = 0, tall = false, ratio = Math.min(devicePixelRatio || 1, 2);
  // on the wall: one row, or two on phones. In the gallery: side by side on phones, one under the other on wide screens, so that no watch crosses the text
  const place = () => { const top = WALL > 3 ? 3 : WALL; units.forEach((u, i) => { if (i >= WALL) return; if (zone === 'near') u.g.position.set(tall ? i * 7 : 0, tall ? 0 : i * -7, 0); else if (tall) u.g.position.set(i < top ? (i - (top - 1) / 2) * 3.25 : (i - top - (WALL - top - 1) / 2) * 3.4, WALL <= 3 ? 0 : i < top ? 4.1 : -4.1, 0); else u.g.position.set((i - (WALL - 1) / 2) * 3.7, 0, 0); }); };
  const size = () => {
    const w = innerWidth, h = $('#stage').clientHeight; if (w === W && Math.abs(h - H) < 2) return;
    W = w; H = h; tall = w / h < .95; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); placed = '';
    place();
  };
  const pos = new THREE.Vector3(0, .2, 70), look = new THREE.Vector3(0, .2, 60), tp = new THREE.Vector3(), tl = new THREE.Vector3(), v = new THREE.Vector3();
  const half = Math.tan(THREE.MathUtils.degToRad(14));
  let last = 0, K = 0, slow = 0, sx = 0, sy = 0, tw = 0;

  const show = (e, o) => { e.style.opacity = o; e.style.visibility = o < .02 ? 'hidden' : 'visible'; e.style.pointerEvents = o < .6 ? 'none' : ''; };
  // phones, upright or sideways: the watches and their names fit between the top bar and the title
  let wallD = 40;
  const wallView = () => {
    const two = tall && WALL > 3, lo = two ? -6.4 : -2.3, hi = two ? 7.1 : tall || H < 560 ? 3.3 : 4.2, top = tall || H < 560 ? 60 : 68, end = Math.max(top + 100, $('#front .caption').offsetTop - (tall || H < 560 ? 62 : 92)), px = Math.min((end - top) / (hi - lo), W / (tall ? 10.2 : Math.max(12, WALL * 3.8)));
    wallD = H / (2 * half * px); return (lo + hi) / 2 - (H / 2 - (top + end) / 2) / px;
  };
  function frame(now) {
    const dt = Math.min(.1, (now - last) / 1000 || .016), t = now / 1000; last = now; size();
    if (real(WATCHES[piece])) { zone = ''; return; } // this page is made of photos
    const vh = innerHeight, colTop = piece < 0 ? $('#collection').offsetTop : 0, y = near >= 0 ? colTop : scrollY;
    if (piece < 0 ? y > colTop + vh * 1.02 : y > $('#steps').offsetHeight) return; // the showroom is off screen
    const a = still ? 1 : 1 - Math.exp(-dt * 4.2), soft = 1 - Math.exp(-dt * 7), fast = still ? 1 : soft; // with “reduce motion” the camera does not travel, but light, hands and scrolling still live
    sx += (mx - sx) * a; sy += (my - sy) * a; tw += (turn - tw) * fast;
    const p = clamp(y / colTop || 0), now2 = piece >= 0 ? 'piece' : near >= 0 ? 'near' : p < .5 ? 'hero' : 'wall', cut = now2 !== zone; zone = now2;
    wall.visible = zone !== 'hero'; key.intensity = zone === 'piece' || zone === 'near' ? 2.4 : 0; if (cut) place();
    back.visible = zone === 'wall';
    // the names belong to the watches: they stay with them on the screen, and the first page is gone before they come
    if (piece < 0) { show($('#home>div'), 1 - ease(.16, .4, p)); show($('#hero'), 1 - ease(.2, .48, p)); show($('#front'), ease(.72, .9, p)); }
    if (zone === 'hero') { // the first page is a photo: it leans a little and a warm light moves over it, nothing in 3D
      const s = $('#hero').style, go = still ? 0 : 1, set = (k, v) => s.setProperty(k, v.toFixed(2));
      set('--ry', sx * 9 + Math.sin(tw) * 14 + go * Math.sin(t * .4) * 1.6); set('--rx', -sy * 7 + go * Math.cos(t * .33) * 1.1); set('--up', go * p * -14);
      set('--lx', 50 + sx * 90 + tw * 60 + go * Math.sin(t * .5) * 22); set('--ly', 40 + sy * 70 + go * Math.cos(t * .37) * 14);
      if (cut) renderer.render(scene, cam); return;
    }

    if (zone === 'near') { // the gallery: one watch, large, in the space the text leaves free
      const { x, y } = units[near].g.position, top = tall ? 112 : 70, end = tall ? Math.max(top + 90, $('#near').offsetTop) : H - 30, px = Math.min((end - top) / (tall ? 4.6 : 4.2), W / (tall ? 3 : 7)), d = H / (2 * half * px), side = tall ? 0 : W * .2 / px;
      const edge = (slide > 0 && near === 0) || (slide < 0 && near === WALL - 1) ? .25 : 1, pull = slide * edge / px, cy = y - (H / 2 - (top + end) / 2) / px + (tall ? 0 : pull), cx = x - side - (tall ? pull : 0); tp.set(cx, cy, d); tl.copy(tp).setZ(0);
      units.forEach((u, k) => { u.g.visible = k < WALL && Math.abs(tall ? u.g.position.x - pos.x : u.g.position.y - pos.y) < 8; if (!u.g.visible) return; u.g.children.forEach(c => c.visible = c === u.watch.root); u.spot.intensity = 0; u.watch.light(1.15); u.watch.explode(0); u.watch.root.position.set(0, 0, 0); if (u.watch.real) u.watch.root.rotation.set(0, 0, 0); else u.watch.root.rotation.set(-.05 + sy * .08, .16 + sx * .2 + (still ? 0 : Math.sin(t * .5) * .07), 0); u.watch.tick(t); });
    } else if (zone === 'wall') {
      const mid = wallView(); tl.set(0, mid, 0);
      if (tall || H < 560) tp.set(0, mid, wallD); else tp.set(sx * 1.6, mid - sy * .8, wallD);
      units.forEach((u, k) => {
        if (k >= WALL) { u.g.visible = false; return; }
        const lit = ease(.55 + k * .06, .72 + k * .06, p), want = lit * (hover === k ? 1.45 : .9); u.v += (want - u.v) * (cut ? 1 : soft);
        u.g.visible = true; u.watch.light(u.v * .8); u.spot.intensity = u.v * 15; u.glow.material.uniforms.v.value = u.v * .55; u.side.material.uniforms.v.value = u.v * .8; u.cone.material.uniforms.v.value = u.v * .75; u.lamp.material.color.setScalar(.1 + u.v); u.edge.material.color.setScalar(.03 + u.v * .7);
        u.watch.explode(0); u.watch.root.position.set(-u.g.position.x * (tall ? .045 : .062), 0, 0); u.watch.root.rotation.set(-.06, 0, 0); if (u.watch.real) { u.watch.root.position.set(0, -.43, -1.42); u.watch.root.rotation.x = 0; } for (const n of ['glow', 'side', 'cone', 'lamp', 'edge']) u[n].visible = true; u.g.children[0].visible = true; u.watch.tick(t);
      });
    } else {
      const q = clamp(y / ($('#steps').offsetHeight - vh)), k = ease(.12, .46, q) * (1 - ease(.8, .97, q)); K += (k - K) * (cut ? 1 : soft);
      const u = build(piece), w = u.watch; units.forEach(o => o.g.visible = o === u); u.g.children.forEach(c => c.visible = c === w.root); u.spot.intensity = 0;
      w.light(1.15 + K * .75); w.explode(K); w.root.position.set(0, 0, 0); w.root.rotation.set(-.05 + K * .27 + sy * .08, .18 - K * 1.12 + sx * .14 + q * .12 + tw * (1 - K * .55), K * .04); w.tick(t, still);
      const c = u.g.position, d = tall ? THREE.MathUtils.lerp(17, 25, K) : THREE.MathUtils.lerp(9.6, 13, K) * Math.max(1, 1.5 / cam.aspect), off = tall ? 0 : d * half * cam.aspect * .3, dy = tall ? -d * half * (.45 - .13 * K) : 0;
      const mid = -K * (tall ? .3 : .55); tp.set(c.x - off + mid, c.y + dy, d); tl.set(c.x - off + mid, c.y + dy, 0);
    }
    if (cut) { pos.copy(tp); look.copy(tl); if (zone === 'wall' || zone === 'near') pos.z += still ? 0 : 3; } else { const m = zone === 'near' ? (still ? 1 : 1 - Math.exp(-dt * (slide ? 22 : 9))) : zone === 'piece' ? fast : a; pos.lerp(tp, m); look.lerp(tl, m); }
    scene.fog.near = pos.z + 1; scene.fog.far = pos.z + 24; cam.position.copy(pos); cam.lookAt(look);
    // a tight depth range: from far away, thin layers such as dial and markers would flicker through each other
    const far = pos.distanceTo(look); cam.near = Math.max(.1, far * .3); cam.far = far + 60; cam.updateProjectionMatrix(); renderer.render(scene, cam);

    // keep the clickable labels on the watches
    if (zone === 'wall' && near < 0) {
      const key = `${W}x${H}${lang}${tl.y.toFixed(1)}`; const settled = pos.distanceTo(tp) < .6;
      if (key !== placed && settled) { const eye = pos.clone(), l = look.clone(); cam.position.set(0, tl.y, tp.z); cam.lookAt(0, tl.y, 0); cam.updateMatrixWorld();
        units.slice(0, WALL).forEach((u, i) => { const b = $('#spots').children[i], pr = (x, yy) => (v.set(u.g.position.x + x, u.g.position.y + yy, -1.4).project(cam), [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]); const [x0, y0] = pr(-1.4, 2.15), [x1, y1] = pr(1.4, -2.3); Object.assign(b.style, { left: (x0 + x1) / 2 + 'px', top: (y0 + y1) / 2 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }); });
        const gap = (tall ? 3.25 : 3.7) * H / (2 * half * tp.z); $('#front').style.setProperty('--n', clamp(gap * .147, 14, tall ? 22 : 26) + 'px'); $('#front').classList.toggle('tight', gap < 98); // small screens: names without the year
        placed = key; cam.position.copy(eye); cam.lookAt(l); }
    }
    if (zone === 'piece') document.querySelectorAll('#piece section>div').forEach(e => { const at = parseFloat(getComputedStyle(e).top), o = 1 - ease(.02, .12, Math.abs(e.getBoundingClientRect().top - at) / vh); e.style.opacity = o; e.style.visibility = o < .02 ? 'hidden' : ''; });
    slow = dt > .045 ? slow + 1 : Math.max(0, slow - 1); // lower the resolution on slow devices
    if (slow > 40 && ratio > 1) { ratio = Math.max(1, ratio - .35); slow = 0; W = 0; }
  }
  let start = performance.now() / 1000 + .15;
  size(); wall.visible = true; renderer.compile(scene, cam); renderer.setAnimationLoop(frame);
}
// no 3D in this browser: the same store with pictures
function picture(e) { if (e) console.warn('3D is off:', e.message || e); flat = true; document.body.classList.add('flat'); if (near >= 0) setNear(-1); drawAll(); }
showroom().catch(picture);
