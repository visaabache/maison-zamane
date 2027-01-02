// The page of one watch (/montres/… and /en/watches/…). It is the store's own page, sent with this watch already written in it:
// Google and WhatsApp read it without running a script, then public/app.js takes over and the visitor can order.
import * as db from './db.js';
import { SHOP, TEXT } from '../public/data.js';
import { esc } from '../public/post.js';
import { pageTitle, readUrl, rows, shown, watchUrl, words } from '../public/page.js';
import { gone } from './blog.js';
import { made } from '../public/foot.js';

const LIST = ['/montres', '/montres/', '/en/watches', '/en/watches/'];
export const isWatch = path => LIST.includes(path) || /^\/(montres|en\/watches)\//.test(path);

const number = (n, lang) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB').format(n).replace(/\s/g, '\u00a0');
const currency = c => /^(dhs?|د\.?م\.?)$/i.test(c) ? 'MAD' : c.toUpperCase();
// what Google shows under the title: the start of the description, then the price
function summary(w, t, c, lang) {
  const money = `${number(w.price, lang)} ${c.currency}`, end = w.stock === 'available' ? ` ${money}, ${c.shipped.toLowerCase()}.` : ` ${c[w.stock]}.`;
  let text = (t.text || [t.dial, t.strap].filter(Boolean).join('. ')).replace(/\s+/g, ' ').trim(); const room = 155 - end.length;
  if (text.length > room) text = text.slice(0, room - 1).replace(/\s+\S*$/, '').replace(/[\s,;:.]+$/, '') + '…';
  return (text || w.name) + end;
}

export async function watchPage(request, env, url) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Use GET.', { status: 405 });
  if (LIST.includes(url.pathname)) return Response.redirect(url.origin + '/#collection', 302);
  await db.open(env);
  const at = readUrl(url.pathname), lang = at?.lang || 'fr';
  const [list, settings, text] = await Promise.all([db.watches(env), db.get(env, 'settings'), db.get(env, 'text')]);
  const w = at && list.find(x => x.id === at.id && x.status === 'publish');
  if (!w) return gone(env, url, lang);
  const path = watchUrl(w.id, lang); if (url.pathname !== path) return Response.redirect(url.origin + path + url.search, 301);
  const file = await env.ASSETS.fetch(new Request(url.origin + '/')); if (file.status !== 200) return file;

  const shop = { ...SHOP, ...settings }, T = { ...TEXT[lang], ...text?.[lang] }, c = { ...TEXT[lang].c, currency: shop.currency }, t = words(w, lang), free = w.stock === 'available', photos = w.photos || [];
  const name = w.year && !w.name.includes(w.year) ? `${w.name} ${w.year}` : w.name, title = pageTitle(w, lang, shop.name), about = summary(w, t, c, lang), link = url.origin + path, image = url.origin + (photos[0] || '/share.jpg'), one = l => url.origin + watchUrl(w.id, l);
  const data = [{
    '@context': 'https://schema.org', '@type': 'Product', name, description: t.text || about, image: photos.map(p => url.origin + p), url: link, sku: w.id, ...(w.brand && { brand: { '@type': 'Brand', name: w.brand } }), itemCondition: 'https://schema.org/UsedCondition',
    offers: { '@type': 'Offer', url: link, price: w.price, priceCurrency: currency(shop.currency), availability: 'https://schema.org/' + (free ? 'InStock' : w.stock === 'sold' ? 'SoldOut' : 'OutOfStock'), itemCondition: 'https://schema.org/UsedCondition', seller: { '@type': 'Organization', name: shop.name, url: url.origin + '/' } },
  }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [[shop.name, url.origin + '/'], [name, link]].map(([n, item], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item })) }];
  const meta = (k, v) => `<meta property="${k}" content="${esc(v)}">`;
  const head = `<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<link rel="canonical" href="${esc(link)}">
<link rel="alternate" hreflang="fr" href="${esc(one('fr'))}">
<link rel="alternate" hreflang="en" href="${esc(one('en'))}">
<link rel="alternate" hreflang="x-default" href="${esc(one('fr'))}">
<meta name="robots" content="${w.sample ? 'noindex' : 'index, follow, max-image-preview:large'}">
${[['og:type', 'product'], ['og:site_name', shop.name], ['og:locale', lang === 'fr' ? 'fr_MA' : 'en_GB'], ['og:title', free ? `${name}, ${number(w.price, lang)} ${shop.currency}` : `${name} (${c[w.stock].toLowerCase()})`], ['og:description', about], ['og:url', link], ['og:image', image], ['og:image:alt', name], ['product:price:amount', w.price], ['product:price:currency', currency(shop.currency)]].map(x => meta(...x)).join('\n')}
<meta name="twitter:card" content="summary_large_image">
${photos[0] ? `<link rel="preload" href="${esc(photos[0])}" as="image" fetchpriority="high">` : ''}
${data.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
`;
  const deposit = Math.round(w.price * shop.deposit / 100), plan = [[c.todayL, 0], [c.depositL, deposit], [c.restL, w.price - deposit]];
  const others = list.filter(x => shown(x) && x.id !== w.id).slice(0, 8);
  const body = `<div class="real"><div class="wrap"><div class="gallery"><div class="shots">${photos.map((p, i) => `<span class="shot"><img src="${esc(p)}" alt="${esc(name)}, ${i + 1} / ${photos.length}"${i ? ' loading="lazy"' : ''}></span>`).join('')}</div>${photos.length > 1 ? `<div class="thumbs">${photos.map(p => `<button type="button" disabled><img src="${esc(p)}" alt=""></button>`).join('')}</div>` : ''}</div>
<div class="offer"><h1${name.length > 80 ? ' class="t3"' : name.length > 32 ? ' class="t2"' : ''}>${esc(name)}</h1><p class="price">${number(w.price, lang)}<i>${esc(shop.currency)}</i><small>${esc(free ? T.stock : c[w.stock])}${free ? `<br>${esc(c.shipped)}` : ''}</small></p>
<div class="row">${free ? `<button class="btn full" type="button" disabled>${esc(T.add)}</button>` : ''}<a class="btn" href="https://wa.me/${esc(shop.whatsapp)}" target="_blank" rel="noopener">${esc(c.ask)}</a></div>${free ? `<dl class="plan">${plan.map(([k, v]) => `<div><dt>${esc(k.replace('{rate}', shop.deposit))}</dt><dd>${number(v, lang)} ${esc(shop.currency)}</dd></div>`).join('')}</dl>` : ''}<p class="about">${esc(t.text)}</p><button class="quiet" type="button" disabled>${esc(c.toSheet)}</button></div></div></div>
<div class="proof"><div class="wrap"><div class="paper"><div><h2>${esc(c.cond)}</h2><p class="lines">${esc(t.strapText)}</p></div><dl>${rows(w, lang, c).map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl></div></div></div>
${others.length ? `<div class="proof"><div class="wrap"><h2>${esc(c.all)}</h2><ul>${others.map(x => `<li><a href="${esc(watchUrl(x.id, lang))}">${esc(x.name)}</a></li>`).join('')}</ul></div></div>` : ''}`;

  // each part must be found in the page, otherwise the page would go out half filled
  let html = await file.text();
  const put = (from, to) => { if (html.search(from) < 0) throw new Error('public/index.html no longer has ' + from); html = html.replace(from, () => to); };
  put(/<title>[\s\S]*?<meta name="claude:search"[^>]*>\n/, head);
  put('<html lang="fr">', `<html lang="${lang}">`);
  put(made('fr'), made(lang));
  put('<body>', photos.length ? '<body class="withPhotos">' : '<body>');
  put('<main id="shop">', '<main id="shop" hidden>');
  put('alt="" fetchpriority="high"', 'alt="" loading="lazy"'); // the photo of the first page waits until that page is opened
  put(/<main id="piece" hidden><\/main>/, `<main id="piece">${body}</main>`);
  put(/<noscript>.*?<\/noscript>/, '<noscript><style>.shot img{opacity:1!important}.real button{display:none!important}</style></noscript>'); // without scripts this page can still be read
  html = html.replaceAll('https://maisonzmane.store', url.origin);
  const h = new Headers(file.headers); h.delete('content-length'); h.delete('etag');
  return new Response(html, { headers: h });
}
