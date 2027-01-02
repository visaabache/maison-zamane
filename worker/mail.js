// The automatic emails: a notice to the owner for each new order, and a letter to the customer at each step.
// They leave through Brevo with the Cloudflare secret BREVO_KEY. Without it nothing is sent and the store does not ask for an email.
// A failed email never stops an order: the order is saved first, and the result is written in it for the dashboard.
import * as db from './db.js';
import { SHOP, TEXT } from '../public/data.js';
import { esc } from '../public/post.js';
import { message, price, split } from '../public/letters.js';
import { HOME } from './home.js';

export const SENDER = 'contact@' + HOME;
// pictures are read by the mail programs' own servers, which Cloudflare's bot protection on the domain can turn away: they come from the Worker's first address, which has none
const PICTURES = 'https://maison-zmane.visa-abache.workers.dev';
const ROOT = 'https://' + HOME, DAY = 86400, PER_PERSON = 3, PER_DAY = 100; // automatic letters, so that the form cannot be used to flood anyone
export const address = v => { const t = String(v ?? '').trim(); return t.length <= 120 && /^[^\s@<>"'(),;:\\[\]]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(t) ? t : ''; };

// to: the owner's address. client: letters to the customers too. key: Brevo is connected
export async function setup(env) {
  const s = await db.get(env, 'mail') || {};
  return { key: !!env.BREVO_KEY, to: s.to || '', client: s.client !== false, on: !!env.BREVO_KEY && !!s.to };
}
export const asks = async env => { const s = await setup(env); return s.on && s.client; }; // does the order form ask for an email?
const shopOf = async env => ({ ...SHOP, ...await db.get(env, 'settings') });

async function send(env, { to, name, reply, subject, html, text, tag }) {
  try {
    const shop = await shopOf(env), r = await fetch(env.MAIL_API || 'https://api.brevo.com/v3/smtp/email', {
      method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'api-key': env.BREVO_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: { name: shop.name, email: SENDER }, to: [{ email: to, ...(name && { name }) }], replyTo: { email: reply || SENDER }, subject, htmlContent: html, textContent: text, tags: [tag] }),
    });
    if (r.ok) return { ok: true };
    const d = await r.json().catch(() => ({})); return { ok: false, error: String(d.message || `Brevo answered ${r.status}.`).slice(0, 200) };
  } catch (e) { return { ok: false, error: e.name === 'TimeoutError' ? 'Brevo did not answer.' : 'Brevo could not be reached.' }; }
}

const SUBJECT = {
  fr: { received: 'Votre commande {ref} est bien reçue', new: 'Votre montre est disponible, commande {ref}', waiting: 'Votre montre est réservée, commande {ref}', confirmed: 'Acompte bien reçu, commande {ref}', shipped: 'Votre montre est en route, commande {ref}', done: 'Merci pour votre commande {ref}', cancelled: 'Votre commande {ref} est annulée' },
  en: { received: 'We have received your order {ref}', new: 'Your watch is available, order {ref}', waiting: 'Your watch is reserved, order {ref}', confirmed: 'Deposit received, order {ref}', shipped: 'Your watch is on its way, order {ref}', done: 'Thank you for your order {ref}', cancelled: 'Your order {ref} is cancelled' },
};
const WORD = {
  fr: { order: 'Commande', total: 'Total, livraison incluse', deposit: 'Acompte, {rate} % par virement', rest: 'Reste, à la livraison', ask: 'Nous écrire sur WhatsApp', why: 'Vous recevez cet e-mail parce que cette adresse a été donnée pour une commande sur {site}. Si ce n’est pas vous, ignorez-le.' },
  en: { order: 'Order', total: 'Total, delivery included', deposit: 'Deposit, {rate}% by transfer', rest: 'Rest, on delivery', ask: 'Write to us on WhatsApp', why: 'You receive this email because this address was given for an order on {site}. If it was not you, ignore it.' },
};
const SERIF = "'Bodoni Moda',Didot,'Times New Roman',serif", SANS = '-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Arial,sans-serif';
const button = (href, label) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 12px"><tr><td bgcolor="#d9b26a" style="border-radius:3px"><a href="${esc(href)}" style="display:inline-block;padding:15px 26px;font:600 15px ${SANS};color:#171106;text-decoration:none">${esc(label)}</a></td></tr></table>`;
const line = (k, v, strong) => `<tr><td style="padding:9px 0;border-top:1px solid #e9e4da;font:15px ${SANS};color:#5d574d">${esc(k)}</td><td align="right" style="padding:9px 0 9px 16px;border-top:1px solid #e9e4da;font:${strong ? 600 : 400} 15px ${SANS};color:#1b1814;white-space:nowrap">${esc(v)}</td></tr>`;
// old mail programs only understand tables and styles written in each element
function frame({ lang, shop, title, body, foot, hint }) {
  const logo = shop.name === SHOP.name ? `<img src="${PICTURES}/mail-logo.png" width="227" height="40" alt="${esc(shop.name)}" style="display:block;border:0;color:#d9b26a;font:22px ${SERIF}">` : `<span style="color:#d9b26a;font:22px ${SERIF}">${esc(shop.name)}</span>`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head><body style="margin:0;padding:0;background:#efebe3"><div style="display:none;max-height:0;overflow:hidden">${esc(hint)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#efebe3"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff">
<tr><td bgcolor="#07080a" style="padding:24px 28px"><a href="${ROOT}/" style="text-decoration:none">${logo}</a></td></tr>
<tr><td style="padding:34px 28px 26px"><h1 style="margin:0 0 20px;font:400 30px/1.2 ${SERIF};color:#1b1814">${esc(title).replace(/Z-[A-Z0-9]{6}/, '<span style="white-space:nowrap">$&</span>')}</h1>${body}</td></tr>
<tr><td style="padding:20px 28px 28px;border-top:1px solid #e9e4da;font:13px/1.6 ${SANS};color:#6b655b">${foot}</td></tr></table></td></tr></table></body></html>`;
}
const paragraphs = text => text.split(/\n{2,}/).map(p => `<p style="margin:0 0 16px;font:16px/1.6 ${SANS};color:#3a352d">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
// the watches with their photo, then what is paid and when
function summary(o, shop, lang, photos) {
  const w = WORD[lang], p = split(o, shop), money = n => price(n, shop, lang);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 26px">${o.items.map(i => { const u = photos.get(i.id); return `<tr><td style="padding:12px 0;border-top:1px solid #e9e4da;font:17px/1.35 ${SERIF};color:#1b1814"><table role="presentation" cellpadding="0" cellspacing="0"><tr>${u ? `<td width="78" valign="middle"><img src="${esc(PICTURES + u)}" width="64" height="64" alt="" style="display:block;border:0;object-fit:cover"></td>` : ''}<td valign="middle" style="font:17px/1.35 ${SERIF};color:#1b1814">${esc(i.name)}</td></tr></table></td><td align="right" style="padding:12px 0 12px 16px;border-top:1px solid #e9e4da;font:15px ${SANS};color:#1b1814;white-space:nowrap">${esc(money(i.price))}</td></tr>`; }).join('')}
${line(w.total, money(o.total), true)}${line(w.deposit.replace('{rate}', p.rate), money(p.deposit))}${line(w.rest, money(p.rest))}</table>`;
}
const photosOf = async (env, o) => new Map((await db.watches(env)).filter(w => o.items.some(i => i.id === w.id) && w.photos?.length).map(w => [w.id, w.photos[0]]));

// kind: received, or a status of the order. words: the message as the owner changed it
async function letter(env, o, kind, words) {
  const lang = o.lang === 'fr' ? 'fr' : 'en', shop = await shopOf(env), w = WORD[lang], p = split(o, shop), c = TEXT[lang].c, title = SUBJECT[lang][kind].replace('{ref}', o.ref);
  const fill = t => t.replace(/\{(\w+)\}/g, (_, k) => ({ name: o.name, ref: o.ref, phone: o.phone, rate: p.rate, deposit: price(p.deposit, shop, lang), rest: price(p.rest, shop, lang) })[k] ?? '');
  const text = words || (kind === 'received' ? `${fill(c.thanks)}. ${fill(c.thanksP)}\n\n${c.steps.map((s, i) => `${i + 1}. ${fill(s)}`).join('\n\n')}\n\n${c.calm}` : message(o, kind, shop));
  const wa = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(`${w.order} ${o.ref}`)}`, why = w.why.replace('{site}', HOME), pays = !['done', 'cancelled'].includes(kind);
  return { subject: title, tag: 'order-' + kind, text: `${text}\n\n${o.items.map(i => `${i.name}: ${price(i.price, shop, lang)}`).join('\n')}\n\n${w.ask}: ${wa}\n\n${why}`,
    html: frame({ lang, shop, title, hint: text.split('\n')[0], body: paragraphs(text) + (pays ? summary(o, shop, lang, await photosOf(env, o)) : '') + button(wa, w.ask), foot: `${esc(shop.name)}, <a href="${ROOT}/" style="color:#6b655b">${HOME}</a><br>${esc(why)}` }) };
}
async function notice(env, o) { // to the owner, in the language of the dashboard
  const shop = await shopOf(env), d = o.phone.replace(/\D/g, '').replace(/^00/, '').replace(/^0(?=\d{9}$)/, '212'), money = price(o.total, shop, 'en'), title = `New order from ${o.name}`, link = `${ROOT}/admin/#/order/${o.ref}`;
  const facts = [['Order', o.ref], ['Name', o.name], ['Phone', o.phone], ['City', o.city], ['Address', o.address], ['Email', o.email], ['Message', o.note], ['Language', o.lang === 'fr' ? 'French' : 'English']].filter(x => x[1]);
  return { subject: `New order ${o.ref}: ${o.items.map(i => i.name).join(', ')}, ${money}`.slice(0, 180), tag: 'notice', text: `${title}\n\n${facts.map(x => x.join(': ')).join('\n')}\n\n${link}`,
    html: frame({ lang: 'en', shop, title, hint: `${o.items.map(i => i.name).join(', ')}, ${money}, ${o.city}`, body: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px">${facts.map(([k, v]) => `<tr><td valign="top" style="padding:8px 16px 8px 0;font:15px/1.5 ${SANS};color:#6b655b">${k}</td><td style="padding:8px 0;font:15px/1.5 ${SANS};color:#1b1814;word-break:break-word">${esc(v)}</td></tr>`).join('')}</table>` + summary(o, shop, 'en', await photosOf(env, o)) + button(link, 'Open the order') + (d.length >= 9 ? button(`https://wa.me/${d}`, 'Write on WhatsApp') : ''), foot: 'Sent by your store. Change this address in the dashboard, Settings, Emails.' }) };
}

export const note = (kind, r) => ({ date: new Date().toISOString(), kind, ok: r.ok, ...(r.error && { error: r.error }) });
// a new order from the store
export async function announce(env, o) {
  const s = await setup(env); if (!s.on) return;
  const jobs = [], today = new Date().toISOString().slice(0, 10), room = async (k, max) => await db.count(env, `mail-${k}`, DAY) <= max;
  if (await room('owner:' + today, PER_DAY)) jobs.push(['notice', { to: s.to, reply: o.email, ...await notice(env, o) }]);
  if (s.client && o.email) {
    const who = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(o.email.toLowerCase()))), b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
    // the name and the phone come from a public form: a web address in them must not become a link in a letter we send
    const safe = { ...o, name: o.name.replace(/https?:|www\.|[/\\@<>]/gi, ' ').replace(/\.(?=\S)/g, '. ').replace(/\s+/g, ' ').trim().slice(0, 40), phone: o.phone.replace(/[^\d+ ]/g, '').slice(0, 20) };
    if (await room('to:' + who, PER_PERSON) && await room('clients:' + today, PER_DAY)) jobs.push(['received', { to: o.email, ...await letter(env, safe, 'received') }]);
  }
  for (const [kind, r] of await Promise.all(jobs.map(async ([kind, m]) => [kind, await send(env, m)]))) {
    if (!r.ok) console.error('email', kind, o.ref, r.error);
    await env.DB.prepare("UPDATE orders SET data = json_insert(data, '$.mails[#]', json(?)) WHERE ref = ?").bind(JSON.stringify(note(kind, r)), o.ref).run();
  }
}
// a letter the owner asked for in the dashboard
export async function write(env, o, kind, words) {
  const s = await setup(env);
  if (!s.on) return { ok: false, error: 'Emails are not set up yet. See Settings.' };
  if (!o.email) return { ok: false, error: 'This customer left no email.' };
  return send(env, { to: o.email, ...await letter(env, o, kind, words) });
}
// both letters with an example order, sent to the owner only
export async function test(env) {
  const s = await setup(env), w = (await db.watches(env)).find(x => x.status === 'publish') || { id: '', name: 'Montre', price: 1000 };
  const o = { ref: 'Z-TEST22', name: 'Client Test', phone: '06 12 34 56 78', city: 'Casablanca', address: '', note: 'This is a test, no order was saved.', email: '', lang: 'fr', items: [{ id: w.id, name: w.name, year: w.year, price: w.price }], total: w.price };
  const [a, b] = await Promise.all([send(env, { to: s.to, ...await notice(env, o) }), send(env, { to: s.to, ...await letter(env, o, 'received') })]);
  return a.ok ? b : a;
}
