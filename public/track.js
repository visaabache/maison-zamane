// Statistics and ads: Meta pixel, Google tag, TikTok pixel. The numbers come from the dashboard (Tracking).
// Nothing is loaded and nothing is sent before the visitor accepts. Names, phones and addresses are never sent.
const cfg = (window.zmaneLive ? window.zmaneLive.track : JSON.parse(document.querySelector('meta[name=zmane-track]')?.content || '{}')) || {};
const active = !!(cfg.meta || cfg.google || cfg.ads || cfg.tiktok);
const fr = () => document.documentElement.lang === 'fr';
const read = () => { try { return localStorage.getItem('zmane-cookies'); } catch { return null; } };
const write = v => { try { localStorage.setItem('zmane-cookies', v); } catch { /* private mode: asked again next time */ } };
let on = false;

function script(src) { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); }
function start() {
  if (on || !active) return; on = true;
  if (cfg.google || cfg.ads) {
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
    const ids = [...new Set([cfg.google, cfg.ads?.split('/')[0]].filter(Boolean))];
    window.gtag('js', new Date()); ids.forEach(id => window.gtag('config', id)); script('https://www.googletagmanager.com/gtag/js?id=' + ids[0]);
  }
  if (cfg.meta) {
    const f = window.fbq = function () { if (f.callMethod) f.callMethod.apply(f, arguments); else f.queue.push(arguments); };
    window._fbq = window._fbq || f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    script('https://connect.facebook.net/en_US/fbevents.js');
    f('set', 'autoConfig', false, cfg.meta); f('init', cfg.meta); f('track', 'PageView'); // autoConfig off: Meta does not read buttons and forms by itself
  }
  if (cfg.tiktok) {
    window.TiktokAnalyticsObject = 'ttq'; const t = window.ttq = window.ttq || [];
    t.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent'];
    t.setAndDefer = (o, m) => { o[m] = function () { o.push([m].concat(Array.prototype.slice.call(arguments, 0))); }; };
    t.methods.forEach(m => t.setAndDefer(t, m));
    t.instance = id => { const e = t._i[id] || []; t.methods.forEach(m => t.setAndDefer(e, m)); return e; };
    t.load = (id, o) => { const u = 'https://analytics.tiktok.com/i18n/pixel/events.js'; t._i = t._i || {}; t._i[id] = []; t._i[id]._u = u; t._t = t._t || {}; t._t[id] = +new Date(); t._o = t._o || {}; t._o[id] = o || {}; script(`${u}?sdkid=${id}&lib=ttq`); };
    t.load(cfg.tiktok); t.page();
  }
}

const NAMES = { // what happens in the store: Meta, Google, TikTok
  view: ['ViewContent', 'view_item', 'ViewContent'], cart: ['AddToCart', 'add_to_cart', 'AddToCart'], checkout: ['InitiateCheckout', 'begin_checkout', 'InitiateCheckout'],
  order: ['Purchase', 'purchase', 'Purchase'], contact: ['Contact', 'whatsapp_click', 'Contact'],
};
// items: watches ({ id, name, price }); money: the store's currency; ref: the order number
export function track(what, items = [], money = 'MAD', ref) {
  if (!on || !NAMES[what]) return;
  const [m, g, t] = NAMES[what], currency = /^(dhs?|د\.?م\.?)$/i.test(money) ? 'MAD' : money.toUpperCase(), value = items.reduce((a, w) => a + w.price, 0), full = w => [w.name, w.year].filter(Boolean).join(' '), has = items.length > 0;
  try {
    if (cfg.meta) window.fbq('track', m, has ? { content_type: 'product', content_ids: items.map(w => w.id), content_name: items.map(full).join(', '), num_items: items.length, value, currency } : {}, ref ? { eventID: ref } : undefined);
    if (cfg.google || cfg.ads) window.gtag('event', g, { ...(has ? { value, currency, items: items.map(w => ({ item_id: w.id, item_name: full(w), price: w.price, quantity: 1 })) } : {}), ...(ref ? { transaction_id: ref } : {}) });
    if (cfg.ads && what === 'order') window.gtag('event', 'conversion', { send_to: cfg.ads, value, currency, transaction_id: ref });
    if (cfg.tiktok) window.ttq.track(t, has ? { content_type: 'product', contents: items.map(w => ({ content_id: w.id, content_type: 'product', content_name: full(w), price: w.price, quantity: 1 })), value, currency } : {}, ref ? { event_id: ref } : undefined);
  } catch (e) { console.warn('Tracking', e); } // a blocked tool never stops an order
}

function ask() {
  document.querySelector('.cookies')?.remove();
  const d = document.createElement('div'); d.className = 'cookies'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Cookies');
  d.innerHTML = fr() ? '<p>Avec votre accord, nous mesurons les visites et nos publicités avec des cookies. <a href="/privacy">En savoir plus</a></p><div><button type="button" class="btn" value="no">Refuser</button><button type="button" class="btn" value="yes">Accepter</button></div>'
    : '<p>With your consent, we measure visits and our ads with cookies. <a href="/privacy">Read more</a></p><div><button type="button" class="btn" value="no">Refuse</button><button type="button" class="btn" value="yes">Accept</button></div>';
  d.addEventListener('click', e => { const v = e.target.closest('button')?.value; if (!v) return; const was = read(); write(v); d.remove(); if (v === 'yes') start(); else if (was === 'yes') { forget(); location.reload(); } });
  document.body.append(d);
}
// a visitor who changes their mind: the cookies of these tools are removed too
function forget() {
  const parts = location.hostname.split('.');
  for (const c of document.cookie.split(';')) { const n = c.split('=')[0].trim(); if (/^(_ga|_gid|_gcl|_gac|_fb|_tt|ttcsid)/.test(n)) for (let i = 0; i < Math.max(1, parts.length - 1); i++) for (const dom of ['', `; domain=.${parts.slice(i).join('.')}`]) document.cookie = `${n}=; Max-Age=0; path=/${dom}`; }
}
if (active) {
  document.querySelectorAll('[data-cookies]').forEach(b => { b.hidden = false; });
  if (read() === 'yes') start(); else if (read() !== 'no') ask();
}
document.addEventListener('click', e => { const t = e.target.closest?.('[data-cookies], a[href*="wa.me/"]'); if (!t) return; if (t.matches('[data-cookies]')) ask(); else track('contact'); });
