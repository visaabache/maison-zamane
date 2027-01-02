// The dashboard's server side, on the same pattern as KoraPulse and AbacheDev: a login page,
// a secure session cookie, and a small JSON API behind it.
//
// Password, in order of priority:
//   1. the one set in the dashboard (Settings), kept as a salted PBKDF2 hash;
//   2. otherwise the Cloudflare secret ADMIN_PASSWORD (username "admin", or ADMIN_USER).
// Forgot it? See "Forgot the password" in README.md.
import * as db from './db.js';
import { TEXT, SHOP } from '../public/data.js';
import { slug as toSlug, IMAGE } from '../public/post.js';
import { address, note, SENDER, setup, test, write } from './mail.js';
import { TYPES, STRAPS, GRADES, PARTS, LIMIT } from '../public/looks.js';

const ITERATIONS = 100000, MAX_FAILS = 10, FAIL_WINDOW = 15 * 60, COOKIE = 'mz_admin', SHORT = 12 * 3600, LONG = 14 * 86400;
const STATUSES = ['new', 'waiting', 'confirmed', 'shipped', 'done', 'cancelled'], HOLD = ['waiting', 'confirmed', 'shipped'], STOCK = ['available', 'reserved', 'sold'];
const enc = new TextEncoder();
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array(s.match(/../g).map(h => parseInt(h, 16)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const clip = (v, n) => String(v == null ? '' : v).replace(/\u0000/g, '').trim().slice(0, n);
export const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra } });

const SECURITY = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store',
};
function secure(res) { const out = new Response(res.body, res); for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v); return out; }
const page = (title, text, status) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font:16px system-ui,sans-serif;background:#f0f0f1;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px;text-align:center"><div><h1 style="font-weight:500">${title}</h1><p>${text}</p><p><a href="/">Back to the store</a></p></div>`, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });

// Changes (POST) must come from this website, as JSON: a form or script on another site cannot pass.
export function sameOrigin(request, url) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return true;
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  return request.headers.get('origin') === url.origin && (request.headers.get('content-type') || '').toLowerCase().startsWith('application/json');
}

// ---------- account and sessions ----------
async function same(a, b) { const [x, y] = await Promise.all([a, b].map(v => crypto.subtle.digest('SHA-256', enc.encode(String(v))))); return crypto.subtle.timingSafeEqual(x, y); }
async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations }, key, 256));
}
const account = async env => (await db.get(env, 'admin')) || (env.ADMIN_PASSWORD ? { user: env.ADMIN_USER || 'admin', secret: env.ADMIN_PASSWORD } : null);
async function checkPassword(acc, user, pass) {
  const okUser = await same(user.toLowerCase(), acc.user.toLowerCase());
  const okPass = acc.secret != null ? await same(pass, acc.secret) : await same(await pbkdf2(pass, acc.salt, acc.iterations), acc.hash);
  return okUser && okPass;
}
const tokenFrom = request => new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})(?:;|$)`).exec(request.headers.get('cookie') || '')?.[1];
async function getSession(request, env) { const t = tokenFrom(request); return t ? db.get(env, 'session:' + await sha(t)) : null; }
const readBody = async request => { try { const b = await request.json(); return b && typeof b === 'object' && !Array.isArray(b) ? b : null; } catch { return null; } };

// ---------- what may be saved ----------
const num = (v, max) => { const n = Math.round(+v); return n >= 0 && n <= max ? n : 0; };
const color = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d;
const oneOf = (v, list, d) => (Array.isArray(list) ? list.includes(v) : Object.hasOwn(list, v)) ? v : d;
const slug = s => clip(s, 100).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');
const RESERVED = ['home', 'collection', 'all', 'checks', 'faq', 'near', 'piece', 'bag', 'stage', 'shop', 'spots', 'journal', 'lang', 'count', 'new'];
function cleanWatch(b) {
  const l = b.look || {}, c = b.cond || {}, o = b.own || {}, words = t => ({ text: clip(t?.text, LIMIT.text), dial: clip(t?.dial, LIMIT.line), strap: clip(t?.strap, LIMIT.line), strapText: clip(t?.strapText, LIMIT.strapText), move: clip(t?.move, LIMIT.line) });
  return {
    name: clip(String(b.name ?? '').replace(/\s+/g, ' '), LIMIT.name), year: num(b.year, 2100) || '', brand: clip(b.brand, 120), ref: clip(b.ref, 120), price: num(b.price, 1e8), size: num(b.size, 99) || '',
    status: b.status === 'publish' ? 'publish' : 'draft', stock: oneOf(b.stock, STOCK, 'available'), sample: b.sample === true,
    photos: (Array.isArray(b.photos) ? b.photos : []).filter(u => /^\/photos\/[a-f0-9]{20}\.(webp|jpg|png)$/.test(u)).slice(0, 12),
    cond: { grade: oneOf(c.grade, GRADES, 'good'), dial: oneOf(c.dial, PARTS, 'unknown'), hands: oneOf(c.hands, PARTS, 'unknown'), crown: oneOf(c.crown, PARTS, 'unknown') },
    look: { type: oneOf(l.type, TYPES, 'dress'), band: oneOf(l.band, STRAPS, 'leather'), dial: color(l.dial, '#17171a'), strap: color(l.strap, '#2b1710'), glow: color(l.glow, '#8d8a80'), gold: l.gold === true, word: clip(l.word ?? 'ZMANE', 12) },
    en: words(b.en), fr: words(b.fr),
    own: { cost: num(o.cost, 1e8), source: clip(o.source, 200), serial: clip(o.serial, 80), notes: clip(o.notes, 2000) },
  };
}
// a watch follows its orders: waiting for the deposit, deposit paid or shipped = reserved, completed = sold, otherwise free again
async function followOrders(env, ids) {
  const [list, orders] = await Promise.all([db.watches(env), db.orders(env)]);
  const jobs = list.filter(w => ids.includes(w.id)).map(w => {
    const held = orders.filter(o => o.items.some(i => i.id === w.id)).map(o => o.status);
    w.stock = held.includes('done') ? 'sold' : held.some(s => HOLD.includes(s)) ? 'reserved' : 'available';
    return env.DB.prepare('UPDATE watches SET data = ? WHERE id = ?').bind(JSON.stringify(w), w.id);
  });
  if (jobs.length) await env.DB.batch(jobs);
}

const API = {
  async watches(request, env) {
    if (request.method === 'GET') return json({ watches: await db.watches(env) });
    const b = await readBody(request); if (!b) return json({ error: 'Invalid request.' }, 400);
    if (b.action === 'delete') { const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 200); if (ids.length) await env.DB.batch(ids.map(id => env.DB.prepare('DELETE FROM watches WHERE id = ?').bind(id))); return json({ ok: true }); }
    if (b.action === 'order') { const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 500); if (ids.length) await env.DB.batch(ids.map((id, i) => env.DB.prepare('UPDATE watches SET pos = ? WHERE id = ?').bind(i, id))); return json({ ok: true }); }
    const w = cleanWatch(b); if (!w.name) return json({ error: 'Give the watch a name.' }, 400);
    if (w.status === 'publish' && !w.price) return json({ error: 'Add a price before you publish, or keep it as a draft.' }, 400);
    if (b.id) {
      const r = await env.DB.prepare('UPDATE watches SET data = ? WHERE id = ?').bind(JSON.stringify({ id: String(b.id), ...w }), String(b.id)).run();
      return r.meta.changes ? json({ ok: true, id: b.id }) : json({ error: 'This watch no longer exists.' }, 404);
    }
    const base = slug(`${w.name} ${w.year}`) || 'watch';
    for (let n = 1; n < 100; n++) {
      const id = n === 1 && !RESERVED.includes(base) ? base : `${base}-${n + 1}`;
      const r = await env.DB.prepare('INSERT OR IGNORE INTO watches (id, pos, data) VALUES (?1, (SELECT COALESCE(MIN(pos), 0) - 1 FROM watches), ?2)').bind(id, JSON.stringify({ id, ...w })).run();
      if (r.meta.changes) return json({ ok: true, id });
    }
    return json({ error: 'Choose another name.' }, 409);
  },
  async orders(request, env) {
    if (request.method === 'GET') return json({ orders: await db.orders(env) });
    const b = await readBody(request); if (!b) return json({ error: 'Invalid request.' }, 400);
    if (b.action === 'create') { // a sale made by phone, Instagram or in person
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(String), items = (await db.watches(env)).filter(w => ids.includes(w.id)).map(w => ({ id: w.id, name: w.name, year: w.year, price: w.price }));
      if (!clip(b.name, 100) || !items.length) return json({ error: 'Add the customer’s name and choose at least one watch.' }, 400);
      const ref = 'Z-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
      const o = { ref, date: new Date().toISOString(), name: clip(b.name, 100), phone: clip(b.phone, 40), email: address(b.email), city: clip(b.city, 80), address: clip(b.address, 200), note: '', lang: b.lang === 'fr' ? 'fr' : 'en', from: clip(b.from, 40) || 'Added by hand', items, total: items.reduce((a, i) => a + i.price, 0), rate: (await db.get(env, 'settings'))?.deposit || SHOP.deposit, notes: '', history: [], mails: [] };
      await env.DB.prepare("INSERT INTO orders (ref, date, status, data) VALUES (?, ?, 'waiting', ?)").bind(ref, o.date, JSON.stringify(o)).run();
      await followOrders(env, ids);
      return json({ ok: true, ref });
    }
    const row = await env.DB.prepare('SELECT data, status FROM orders WHERE ref = ?').bind(String(b.ref)).first();
    if (!row) return json({ error: 'This order no longer exists.' }, 404);
    if (b.action === 'delete') { await env.DB.prepare('DELETE FROM orders WHERE ref = ?').bind(String(b.ref)).run(); return json({ ok: true }); }
    const o = JSON.parse(row.data), status = oneOf(b.status, STATUSES, row.status), keep = m => { o.mails = [...(o.mails || []), m].slice(-40); };
    if (b.action === 'write') { // the message of the order screen, as the owner changed it
      const words = clip(b.text, 3000); if (!words) return json({ error: 'Write a message first.' }, 400);
      const r = await write(env, o, row.status, words); keep(note(row.status, r));
      await env.DB.prepare('UPDATE orders SET data = ? WHERE ref = ?').bind(JSON.stringify(o), o.ref).run();
      return r.ok ? json({ ok: true }) : json({ error: `The email was not sent. ${r.error}` }, 502);
    }
    if (typeof b.email === 'string') { o.email = address(b.email); if (b.email.trim() && !o.email) return json({ error: 'This email address is not complete.' }, 400); }
    if (status !== row.status) o.history = [...(o.history || []), { date: new Date().toISOString(), from: row.status, to: status }].slice(-40);
    if (typeof b.notes === 'string') o.notes = clip(b.notes, 4000);
    if (typeof b.address === 'string') o.address = clip(b.address, 200);
    if (typeof b.total === 'number') o.total = num(b.total, 1e8);
    await env.DB.prepare('UPDATE orders SET data = ?, status = ? WHERE ref = ?').bind(JSON.stringify(o), status, o.ref).run();
    if (status !== row.status) await followOrders(env, o.items.map(i => i.id));
    if (status === row.status || b.tell !== true || !o.email) return json({ ok: true });
    const r = await write(env, o, status); keep(note(status, r)); // the order is saved already: a failed email does not undo it
    await env.DB.prepare('UPDATE orders SET data = ? WHERE ref = ?').bind(JSON.stringify(o), o.ref).run();
    return json({ ok: true, mail: r });
  },
  async photos(request, env) {
    if (request.method === 'GET') { const { results } = await env.DB.prepare('SELECT id, type, size, name, date FROM photos ORDER BY date DESC LIMIT 1000').all(); return json({ photos: results.map(p => ({ ...p, url: `/photos/${p.id}.${p.type.split('/')[1].replace('jpeg', 'jpg')}` })) }); }
    if (+(request.headers.get('content-length') || 0) > 2600000) return json({ error: 'This photo is too large.' }, 413);
    const b = await readBody(request); if (!b) return json({ error: 'Invalid request.' }, 400);
    if (b.action === 'delete') { await env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(String(b.id)).run(); return json({ ok: true }); }
    const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || ''));
    if (!m) return json({ error: 'Use a JPEG, PNG or WebP photo.' }, 400);
    const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
    if (bytes.length > 1800000) return json({ error: 'This photo is too large.' }, 413);
    const id = hex(crypto.getRandomValues(new Uint8Array(10)));
    await env.DB.prepare('INSERT INTO photos (id, type, size, name, date, bytes) VALUES (?, ?, ?, ?, ?, ?)').bind(id, m[1], bytes.length, clip(b.name, 120), new Date().toISOString(), bytes).run();
    return json({ ok: true, url: `/photos/${id}.${m[1].split('/')[1].replace('jpeg', 'jpg')}` });
  },
  async posts(request, env) {
    if (request.method === 'GET') return json({ posts: await db.posts(env) });
    const b = await readBody(request); if (!b) return json({ error: 'Invalid request.' }, 400);
    if (b.action === 'delete') { await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(String(b.id)).run(); return json({ ok: true }); }
    const title = clip(b.title, 140), body = clip(b.body, 60000), status = b.status === 'publish' ? 'publish' : 'draft', now = new Date().toISOString();
    if (!title) return json({ error: 'Give the article a title.' }, 400);
    const all = await db.posts(env), was = b.id ? all.find(p => p.id === String(b.id)) : null;
    if (b.id && !was) return json({ error: 'This article no longer exists.' }, 404);
    const name = toSlug(b.slug || title); if (!name || name === 'en') return json({ error: 'Choose another web address.' }, 400);
    if (all.some(p => p.slug === name && p.id !== was?.id)) return json({ error: 'Another article already has this web address. Change it.' }, 409);
    const p = { id: was?.id || hex(crypto.getRandomValues(new Uint8Array(8))), slug: name, lang: b.lang === 'en' ? 'en' : 'fr', title, seoTitle: clip(b.seoTitle, 80), description: clip(b.description, 220), cover: IMAGE.test(b.cover) ? b.cover : '', alt: clip(b.alt, 160), body, status,
      date: was?.status === 'publish' ? was.date : now, updated: was?.status === 'publish' ? now : '', old: [...new Set([...(was?.old || []), ...(was && was.status === 'publish' && was.slug !== name ? [was.slug] : [])])].filter(s => s !== name).slice(-10) };
    if (status === 'publish' && (body.length < 200 || !p.description)) return json({ error: 'Write the article and its short description before you publish, or save it as a draft.' }, 400);
    await env.DB.prepare('INSERT INTO posts (id, slug, date, data) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(id) DO UPDATE SET slug = ?2, date = ?3, data = ?4').bind(p.id, p.slug, p.date, JSON.stringify(p)).run();
    return json({ ok: true, id: p.id, slug: p.slug });
  },
  // the ad and statistics tools. The owner may paste the number alone or the whole code: only the number is kept
  async track(request, env) {
    if (request.method === 'GET') return json({ track: await db.get(env, 'track') || {} });
    const b = await readBody(request); if (!b) return json({ error: 'Invalid request.' }, 400);
    const text = k => String(b[k] ?? '').slice(0, 6000).trim(), out = {};
    const find = (k, name, rules) => { const t = text(k); if (!t) return; for (const r of rules) { const m = r.exec(t); if (m) { out[k] = m[1]; return; } } throw new Error(name); };
    try {
      find('meta', 'the Meta pixel. It is a number of 15 or 16 digits', [/^(\d{13,18})$/, /fbq\(\s*['"]init['"]\s*,\s*['"](\d{13,18})['"]/, /facebook\.com\/tr\?id=(\d{13,18})/]);
      find('google', 'the Google tag. It starts with G-, GT- or AW-', [/\b((?:G|GT|AW)-[A-Z0-9]{6,14})\b/]);
      find('ads', 'the Google Ads conversion. It looks like AW-123456789/AbCdEfGh', [/\b(AW-\d{8,12}\/[\w-]{8,40})/]);
      find('tiktok', 'the TikTok pixel. It is a code of about 20 capital letters and numbers', [/^([A-Z0-9]{16,28})$/, /ttq\.load\(\s*['"]([A-Z0-9]{16,28})['"]/, /sdkid=([A-Z0-9]{16,28})/]);
    } catch (e) { return json({ error: `We could not read ${e.message}.` }, 400); }
    await db.put(env, 'track', out);
    return json({ ok: true, track: out });
  },
  async mail(request, env) {
    if (request.method === 'GET') return json({ mail: { ...await setup(env), from: SENDER } });
    const b = await readBody(request); if (!b) return json({ error: 'Invalid request.' }, 400);
    if (b.action === 'test') {
      if (!(await setup(env)).on) return json({ error: 'Save your email address first.' }, 400);
      const r = await test(env); return r.ok ? json({ ok: true }) : json({ error: `The test was not sent. ${r.error}` }, 502);
    }
    const to = address(b.to); if (String(b.to || '').trim() && !to) return json({ error: 'This email address is not complete.' }, 400);
    await db.put(env, 'mail', { to, client: b.client === true });
    return json({ ok: true });
  },
  async settings(request, env) {
    if (request.method === 'GET') return json({ settings: await db.get(env, 'settings') || {}, text: await db.get(env, 'text') || {} });
    const b = await readBody(request); if (!b) return json({ error: 'Invalid request.' }, 400);
    if (b.settings) {
      const s = b.settings, whatsapp = String(s.whatsapp || '').replace(/\D/g, ''), deposit = Math.round(+s.deposit);
      if (!clip(s.name, 40)) return json({ error: 'The store needs a name.' }, 400);
      if (whatsapp.length < 9 || whatsapp.length > 15 || whatsapp.startsWith('0')) return json({ error: 'Write the WhatsApp number with its country code, for example 212600000000.' }, 400);
      if (!(deposit >= 1 && deposit <= 90)) return json({ error: 'The deposit must be between 1 and 90 percent.' }, 400);
      await db.put(env, 'settings', { deposit, bank: clip(s.bank, 400), name: clip(s.name, 40), whatsapp, currency: clip(s.currency, 5) || 'MAD', instagram: /^https:\/\/(www\.)?instagram\.com\/[\w.]+\/?$/.test(s.instagram) ? s.instagram : '' });
    }
    if (b.text) { // only texts that exist, and only those changed from the default
      const out = {};
      for (const lang of ['en', 'fr']) { out[lang] = {}; for (const [k, v] of Object.entries(b.text[lang] || {})) {
        const d = Object.hasOwn(TEXT[lang], k) ? TEXT[lang][k] : undefined;
        if (typeof d === 'string') { const t = clip(v, 600); if (t && t !== d) out[lang][k] = t; }
        else if (Array.isArray(d) && Array.isArray(v)) { const t = v.map(x => [clip(x?.[0], 120), clip(x?.[1], 800)]).filter(x => x[0] && x[1]).slice(0, 12); if (t.length && JSON.stringify(t) !== JSON.stringify(d)) out[lang][k] = t; }
      } }
      await db.put(env, 'text', out);
    }
    return json({ ok: true });
  },
};

// ---------- /admin and /admin/* ----------
export async function handleAdmin(request, env, url) {
  const p = url.pathname, ip = request.headers.get('cf-connecting-ip') || 'unknown', failKey = 'fails:' + ip;
  if (!sameOrigin(request, url)) return secure(json({ error: 'Request refused.' }, 403));
  if (p === '/admin') return Response.redirect(url.origin + '/admin/', 301);
  if (!env.DB) return secure(page('Dashboard not set up yet', 'The database is missing. See README.md.', 503));
  await db.open(env);
  const acc = await account(env);
  if (!acc) return secure(page('Dashboard locked', 'No admin password is set yet. In Cloudflare, open this Worker, then Settings, Variables and Secrets, and add a secret named ADMIN_PASSWORD.', 503));

  // the login page and its files are public; everything else needs a session
  if (p === '/admin/login' || p === '/admin/login.html') return await getSession(request, env) ? Response.redirect(url.origin + '/admin/', 302) : secure(await env.ASSETS.fetch(new Request(url.origin + '/admin/login')));
  if (p === '/admin/login.css' || p === '/admin/login.js') return secure(await env.ASSETS.fetch(request));
  if (p === '/admin/api/login') {
    if (request.method !== 'POST') return secure(json({ error: 'Use POST.' }, 405));
    const b = await readBody(request), user = clip(b?.user, 100), pass = String(b?.pass || '');
    const tries = await db.count(env, failKey, FAIL_WINDOW); // counted before the check, so parallel guesses count too
    if (tries > MAX_FAILS) return secure(json({ error: 'locked', minutes: FAIL_WINDOW / 60 }, 429));
    if (!user || !pass || !(await checkPassword(acc, user, pass))) return secure(json({ error: 'wrong', left: MAX_FAILS - tries }, 401));
    await db.drop(env, failKey);
    const token = hex(crypto.getRandomValues(new Uint8Array(32))), ttl = b.remember ? LONG : SHORT;
    await db.put(env, 'session:' + await sha(token), { user: acc.user }, ttl);
    return secure(json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=${token}; Path=/admin; Max-Age=${ttl}; HttpOnly; SameSite=Strict${url.protocol === 'https:' ? '; Secure' : ''}` }));
  }
  if (p === '/admin/logout') {
    const t = tokenFrom(request); if (t) await db.drop(env, 'session:' + await sha(t));
    return secure(new Response(null, { status: 302, headers: { location: url.origin + '/admin/login?out=1', 'set-cookie': `${COOKIE}=; Path=/admin; Max-Age=0; HttpOnly; SameSite=Strict` } }));
  }
  if (!(await getSession(request, env))) return secure(p.startsWith('/admin/api/') ? json({ error: 'Not logged in.' }, 401) : new Response(null, { status: 302, headers: { location: url.origin + '/admin/login' } }));

  if (p === '/admin/api/me') return secure(json({ user: acc.user, changed: acc.changed || null, usesSecret: acc.secret != null }));
  if (p === '/admin/api/password') {
    if (request.method !== 'POST') return secure(json({ error: 'Use POST.' }, 405));
    const b = await readBody(request) || {}, user = clip(b.user, 60), next = String(b.password || '');
    if (await db.count(env, failKey, FAIL_WINDOW) > MAX_FAILS) return secure(json({ error: 'Too many wrong attempts. Try again in 15 minutes.' }, 429));
    if (!(await checkPassword(acc, acc.user, String(b.current || '')))) return secure(json({ error: 'Your current password is incorrect.' }, 403));
    await db.drop(env, failKey);
    if (!/^[\w.@-]{3,40}$/.test(user)) return secure(json({ error: 'The username must be 3 to 40 letters, numbers or . _ @ -' }, 400));
    if (next.length < 10) return secure(json({ error: 'The new password must be at least 10 characters.' }, 400));
    if (next.toLowerCase() === user.toLowerCase()) return secure(json({ error: 'The password cannot be the same as the username.' }, 400));
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await db.put(env, 'admin', { user, salt, iterations: ITERATIONS, hash: await pbkdf2(next, salt, ITERATIONS), changed: new Date().toISOString() });
    await db.dropAll(env, 'session:');
    return secure(json({ ok: true }));
  }
  const name = p.startsWith('/admin/api/') ? p.slice(11) : '';
  if (name) return secure(!Object.hasOwn(API, name) ? json({ error: 'Not found.' }, 404) : ['GET', 'POST'].includes(request.method) ? await API[name](request, env) : json({ error: 'Method not allowed.' }, 405));
  return secure(await env.ASSETS.fetch(request));
}
