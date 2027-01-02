// Maison Zmane Worker: the shop's data (/api/shop), new orders (/api/order), photos (/photos/*)
// and the dashboard (/admin/*, see admin.js), the blog, privacy page and sitemap (see blog.js). Everything else is a file in public/.
import { SHOP } from '../public/data.js';
import * as db from './db.js';
import { handleAdmin, sameOrigin, json, clip } from './admin.js';
import { pages, front, card, lost } from './blog.js';
import { HOME, moved } from './home.js';
import { isWatch, watchPage } from './watch.js';
import { address, announce, asks } from './mail.js';

const ORDERS_PER_HOUR = 6; // per IP address

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), p = url.pathname;
    if (moved(request.method, url)) return Response.redirect(`https://${HOME}${p}${url.search}`, 301);
    if (p === '/mail-logo.png') ctx.waitUntil(seen(request, env, url).catch(() => {})); // temporary: who loads the picture of our emails
    try {
      if (p === '/api/shop') { await db.open(env); return await shop(env); }
      if (p === '/api/order') { if (!sameOrigin(request, url)) return json({ error: 'Request refused.' }, 403); await db.open(env); return await order(request, env, ctx); }
      if (p === '/') return await front(request, env, url);
      if (p === '/blog' || p.startsWith('/blog/') || ['/privacy', '/sitemap.xml', '/robots.txt'].includes(p)) return await pages(request, env, url);
      if (isWatch(p)) return await watchPage(request, env, url);
      if (p.startsWith('/photos/')) return await photo(request, env, ctx, p);
      if (p === '/admin' || p.startsWith('/admin/')) return await handleAdmin(request, env, url);
    } catch (e) {
      console.error(p, e && e.stack);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
    if (p.startsWith('/api/')) return json({ error: 'Not found.' }, 404);
    const file = await env.ASSETS.fetch(request);
    return file.status === 404 && request.method === 'GET' && /text\/html/.test(request.headers.get('accept') || '') ? await lost(request, env, url).catch(() => file) : file;
  },
};

async function seen(request, env, url) {
  const list = await db.get(env, 'mail-seen') || [];
  await db.put(env, 'mail-seen', [...list, [new Date().toISOString(), url.hostname, (request.headers.get('user-agent') || '').slice(0, 120), request.cf?.asOrganization || '']].slice(-30), 86400);
}
async function shop(env) {
  const [list, settings, text, track, posts, mail] = await Promise.all([db.watches(env), db.get(env, 'settings'), db.get(env, 'text'), db.get(env, 'track'), db.posts(env), asks(env)]), out = posts.filter(p => p.status === 'publish');
  // "own" holds what only the owner may see: cost, supplier, serial number, notes
  const { bank, ...open } = settings || {}; // the bank details stay in the dashboard
  return json({ shop: { ...open, mail }, text: text || {}, track: track || {}, posts: ['fr', 'en'].flatMap(l => out.filter(p => p.lang === l).slice(0, 3).map(card)), watches: list.filter(w => w.status === 'publish').map(({ own, ...w }) => w) });
}

async function order(request, env, ctx) {
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  if (+(request.headers.get('content-length') || 0) > 10000) return json({ error: 'Too long.' }, 413);
  let b;
  try { b = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
  if (!b || typeof b !== 'object') return json({ error: 'Invalid request.' }, 400);
  if (b.website) return json({ ok: true }); // hidden field filled in: a bot
  const ids = [...new Set(Array.isArray(b.ids) ? b.ids.map(String) : [])].slice(0, 20), name = clip(b.name, 100), phone = clip(b.phone, 40);
  if (!name || !clip(b.city, 80) || phone.replace(/\D/g, '').length < 8 || !/^Z-[A-Z0-9]{6}$/.test(b.ref)) return json({ error: 'Name, phone and city are needed.' }, 400);
  if (await db.count(env, 'orders-from:' + (request.headers.get('cf-connecting-ip') || 'unknown'), 3600) > ORDERS_PER_HOUR) return json({ error: 'Too many orders.' }, 429);
  // prices always come from the database, never from the visitor's browser
  const items = (await db.watches(env)).filter(w => ids.includes(w.id) && w.status === 'publish' && w.stock === 'available').map(w => ({ id: w.id, name: w.name, year: w.year, price: w.price }));
  const gone = ids.filter(id => !items.some(i => i.id === id));
  if (gone.length || !items.length) return json({ error: 'No longer available.', gone }, 409);
  const total = items.reduce((a, i) => a + i.price, 0), rate = (await db.get(env, 'settings'))?.deposit || SHOP.deposit;
  const o = { ref: b.ref, date: new Date().toISOString(), name, phone, email: address(b.email), city: clip(b.city, 80), address: clip(b.address, 200), note: clip(b.note, 1000), lang: b.lang === 'fr' ? 'fr' : 'en', country: clip(request.cf?.country, 4), from: 'Website', items, total, rate, notes: '', history: [], mails: [] };
  const r = await env.DB.prepare("INSERT OR IGNORE INTO orders (ref, date, status, data) VALUES (?, ?, 'new', ?)").bind(o.ref, o.date, JSON.stringify(o)).run();
  ctx.waitUntil(db.sweep(env));
  if (r.meta.changes) ctx.waitUntil(announce(env, o).catch(e => console.error('email', e && e.stack)));
  return r.meta.changes ? json({ ok: true, ref: o.ref, total, rate }) : json({ error: 'This order was already sent.', ref: o.ref }, 409);
}

async function photo(request, env, ctx, path) {
  const m = /^\/photos\/([a-f0-9]{20})\.(webp|jpg|png)$/.exec(path);
  if (!m || !['GET', 'HEAD'].includes(request.method)) return new Response('Not found', { status: 404 });
  const key = new Request(new URL(path, request.url)), hit = await caches.default.match(key);
  if (hit) return hit;
  await db.open(env);
  const r = await env.DB.prepare('SELECT type, bytes FROM photos WHERE id = ?').bind(m[1]).first();
  if (!r) return new Response('Not found', { status: 404 });
  const res = new Response(new Uint8Array(r.bytes), { headers: { 'content-type': r.type, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
  ctx.waitUntil(caches.default.put(key, res.clone()));
  return res;
}
