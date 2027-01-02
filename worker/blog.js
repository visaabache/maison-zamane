// The pages search engines read: the blog (/blog/), the privacy page, the sitemap and robots.txt.
// They are complete HTML from the server, so Google does not need to run any script to read them.
import * as db from './db.js';
import { SHOP } from '../public/data.js';
import { article, esc, tidy } from '../public/post.js';
import { foot } from '../public/foot.js';
import { asks } from './mail.js';
import { shown, watchUrl } from '../public/page.js';

// Same rules as public/_headers (tools/pack.mjs stops if the two differ). The outside addresses are only
// for Meta, Google and TikTok, and are only used after the visitor accepts cookies (public/track.js).
export const CSP = "default-src 'self'; script-src 'self' https://*.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://connect.facebook.net https://analytics.tiktok.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.googleadservices.com https://www.google.com https://google.com https://pagead2.googlesyndication.com https://www.facebook.com https://connect.facebook.net https://*.tiktok.com https://*.tiktokw.us; font-src 'self'; frame-src https://www.googletagmanager.com https://td.doubleclick.net https://www.facebook.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://www.facebook.com; object-src 'none'";
const HEADERS = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
const T = {
  fr: { blog: 'Blog', title: 'Blog montres vintage : guides et conseils au Maroc', h1: 'Montres vintage : guides et conseils', sub: 'Choisir, vérifier, porter et entretenir une montre ancienne au Maroc. Des réponses claires, sans jargon.', home: 'Accueil', min: 'min de lecture', upd: 'Mis à jour le', toc: 'Dans cet article', more: 'À lire aussi', ctaH: 'Chaque montre est unique', ctaP: 'Découvrez les montres disponibles en ce moment, avec leur fiche d’état écrite et la livraison incluse.', cta: 'Voir la collection', none: 'Les premiers articles arrivent.', gone: 'Cette page n’existe pas', goneP: 'L’article a peut-être été déplacé.', lostP: 'L’adresse a peut-être changé, ou la montre n’est plus en vente.', all: 'Tous les articles', foot: 'Boutique indépendante de montres vintage et modernes. Sans lien avec les marques horlogères.', privacy: 'Confidentialité' },
  en: { blog: 'Blog', title: 'Vintage watch blog: guides and advice in Morocco', h1: 'Vintage watches: guides and advice', sub: 'How to choose, check, wear and care for an old watch in Morocco. Clear answers, no jargon.', home: 'Home', min: 'min read', upd: 'Updated on', toc: 'In this article', more: 'Read next', ctaH: 'There is only one of each', ctaP: 'See the watches available now, each with a written condition sheet and delivery included.', cta: 'See the collection', none: 'The first articles are on their way.', gone: 'This page does not exist', goneP: 'The article may have moved.', lostP: 'The address may have changed, or the watch is no longer for sale.', all: 'All articles', foot: 'Independent shop for vintage and modern watches. Not affiliated with any watchmaker.', privacy: 'Privacy' },
};
const day = (iso, lang) => new Date(iso).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Casablanca' });
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const live = p => p.status === 'publish';
export const card = p => ({ slug: p.slug, title: p.title, cover: p.cover, alt: p.alt, lang: p.lang, description: p.description });

async function site(env, url) {
  const [s, track, posts, mail] = await Promise.all([db.get(env, 'settings'), db.get(env, 'track'), db.posts(env), asks(env)]);
  return { origin: url.origin, shop: { ...SHOP, ...s }, track: track || {}, mail, posts: posts.filter(live) };
}
function page(S, o, status = 200) {
  const t = T[o.lang], name = S.shop.name, title = o.title.length > 48 ? o.title : `${o.title} | ${name}`, link = S.origin + o.path, img = S.origin + (o.image || '/share.jpg');
  const logo = (f, w, h) => name === SHOP.name ? `<img src="/${f}" width="${w}" height="${h}" alt="${esc(name)}">` : esc(name);
  return new Response(`<!doctype html>
<html lang="${o.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(o.description)}">
${status === 200 ? `<link rel="canonical" href="${esc(link)}">
<meta name="robots" content="index, follow, max-image-preview:large">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="${o.type || 'website'}">
<meta property="og:site_name" content="${esc(name)}">
<meta property="og:locale" content="${o.lang === 'fr' ? 'fr_MA' : 'en_GB'}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${esc(link)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
${o.head || ''}
<meta name="theme-color" content="#07080a">
<meta name="zmane-track" content="${esc(JSON.stringify(S.track))}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-180.png">
<link rel="preload" href="/fonts/caslon.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/hanken.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/blog.css">
</head>
<body class="reading">
<header>
  <a class="logo" href="/" data-name>${logo('logo.svg', 568, 100)}</a>
  <nav><a href="/#collection">Collection</a><a href="/blog/"${o.path === '/blog/' ? ' aria-current="page"' : ''}>${t.blog}</a></nav>
</header>
<main>
${o.body}
</main>
<footer><div class="wrap">${foot({ lang: o.lang, shop: S.shop, about: t.foot, root: '/', logo: logo('logo-gold.svg', 300, 172) })}</div></footer>
<script type="module" src="/track.js"></script>
<script type="module" src="/dock.js"></script>
</body>
</html>`, { status, headers: HEADERS });
}
const cards = (list, h) => `<div class="cards">${list.map(p => `<a href="/blog/${esc(p.slug)}" lang="${p.lang}">${p.cover ? `<img src="${esc(p.cover)}" width="1600" height="900" alt="${esc(p.alt)}" loading="lazy" decoding="async">` : '<i></i>'}<${h}>${esc(tidy(p.title, p.lang))}</${h}><p>${esc(tidy(p.description, p.lang))}</p></a>`).join('')}</div>`;
const crumbs = (S, list) => ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: S.origin + path })) });

function index(S, lang) {
  const t = T[lang], list = S.posts.filter(p => p.lang === lang), path = lang === 'fr' ? '/blog/' : '/blog/en/', other = lang === 'fr' ? 'en' : 'fr';
  const swap = S.posts.some(p => p.lang === other) ? `<p class="swap"><a href="${other === 'fr' ? '/blog/' : '/blog/en/'}" lang="${other}">${other === 'fr' ? 'Articles en français' : 'Articles in English'}</a></p>` : '';
  return page(S, { lang, path, title: t.title, description: t.sub, head: crumbs(S, [[t.home, '/'], [t.blog, path]]), body: `<section class="blog"><div class="wrap"><div class="intro"><h1>${tidy(t.h1, lang)}</h1><p>${t.sub}</p>${swap}</div>${list.length ? cards(list, 'h2') : `<p>${t.none}</p>`}</div></section>` });
}
function post(S, p) {
  const t = T[p.lang], a = article(p.body, p.lang), path = '/blog/' + p.slug, about = p.lang === 'fr' ? '/blog/' : '/blog/en/', rest = S.posts.filter(x => x.id !== p.id && x.lang === p.lang), at = S.posts.filter(x => x.lang === p.lang).findIndex(x => x.id === p.id);
  const next = [...rest.slice(at), ...rest.slice(0, at)].slice(0, 3), later = p.updated && p.updated.slice(0, 10) > p.date.slice(0, 10);
  const org = { '@type': 'Organization', name: S.shop.name, url: S.origin + '/', logo: { '@type': 'ImageObject', url: S.origin + '/icon-180.png' } };
  const head = `<meta property="article:published_time" content="${p.date}">\n<meta property="article:modified_time" content="${p.updated || p.date}">\n${ld({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title.slice(0, 110), description: p.description, image: [S.origin + (p.cover || '/share.jpg')], datePublished: p.date, dateModified: p.updated || p.date, inLanguage: p.lang, wordCount: a.words, author: org, publisher: org, mainEntityOfPage: S.origin + path })}${crumbs(S, [[t.home, '/'], [t.blog, about], [p.title, path]])}`;
  return page(S, { lang: p.lang, path, type: 'article', title: p.seoTitle || p.title, description: p.description, image: p.cover, head, body: `<article class="post">
<div class="wrap"><nav class="crumbs" aria-label="${p.lang === 'fr' ? 'Fil d’Ariane' : 'Breadcrumb'}"><a href="/">${t.home}</a> <span>/</span> <a href="${about}">${t.blog}</a></nav>
<h1>${esc(tidy(p.title, p.lang))}</h1><p class="stand">${esc(tidy(p.description, p.lang))}</p><p class="when"><time datetime="${(later ? p.updated : p.date).slice(0, 10)}">${later ? t.upd + ' ' : ''}${day(later ? p.updated : p.date, p.lang)}</time> · ${a.minutes} ${t.min}</p>
${p.cover ? `<img class="cover" src="${esc(p.cover)}" width="1600" height="900" alt="${esc(p.alt)}" fetchpriority="high">` : ''}
<div class="columns">${a.toc.length > 2 ? `<details class="toc" open><summary>${t.toc}</summary><ol>${a.toc.map(([id, x]) => `<li><a href="#${id}">${esc(x)}</a></li>`).join('')}</ol></details>` : '<span></span>'}<div class="text">${a.html}
<aside class="offer"><h2>${t.ctaH}</h2><p>${t.ctaP}</p><p><a class="btn full" href="/#collection">${t.cta}</a></p></aside></div></div></div>
</article>${next.length ? `<section class="more"><div class="wrap"><h2>${t.more}</h2>${cards(next, 'h3')}</div></section>` : ''}` });
}
const missing = (S, lang) => page(S, { lang, path: '/blog/', title: T[lang].gone, description: T[lang].goneP, body: `<section class="blog"><div class="wrap"><div class="intro"><h1>${T[lang].gone}</h1><p>${T[lang].goneP}</p><p><a class="btn" href="/blog/">${T[lang].all}</a></p></div></div></section>` }, 404);

function privacy(S) {
  const n = esc(S.shop.name), wa = `<a href="https://wa.me/${esc(S.shop.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>`, on = [S.track.meta && 'Meta (Facebook, Instagram)', (S.track.google || S.track.ads) && 'Google', S.track.tiktok && 'TikTok'].filter(Boolean).join(', ');
  return page(S, { lang: 'fr', path: '/privacy', title: 'Confidentialité et cookies', description: `Quelles informations ${S.shop.name} garde, pourquoi, et comment les faire corriger ou effacer.`, body: `<article class="post"><div class="wrap"><h1>Confidentialité et cookies</h1><div class="columns"><span></span><div class="text">
<h2>Votre commande</h2><p>Quand vous commandez, ${n} reçoit votre nom, votre téléphone, votre ville et, si vous les donnez, ${S.mail ? 'votre e-mail, ' : ''}votre adresse et votre message. Ces informations servent à confirmer la commande, à recevoir l’acompte, à livrer la montre et à répondre à vos questions. Le transporteur reçoit ce dont il a besoin pour livrer. Nous ne vendons pas ces informations.</p>
<p>Elles sont enregistrées sur les serveurs de Cloudflare, notre hébergeur, et consultées par nous seuls.${S.mail ? ' Si vous donnez votre e-mail, il sert à vous confirmer la commande et à vous prévenir à chaque étape, jamais à vous envoyer de la publicité. Ces e-mails partent avec le service Brevo.' : ''} Nous les gardons le temps de traiter la commande et de respecter nos obligations légales.</p>
<h2>Sur votre appareil</h2><p>Le navigateur garde votre panier, votre langue, votre choix sur les cookies et ce que vous avez écrit dans le formulaire, pour vous éviter de le retaper. Cela reste sur votre appareil.</p>
<h2>Mesure et publicité</h2>${on ? `<p>Seulement si vous acceptez, nous utilisons les outils de ${on} pour compter les visites et savoir si nos publicités fonctionnent. Ils peuvent déposer des cookies et recevoir les pages vues, les montres consultées et le montant d’une commande. Nous ne leur envoyons ni votre nom, ni votre téléphone, ni votre adresse.</p><p>Si vous refusez, rien n’est chargé et la boutique fonctionne de la même façon. Vous pouvez changer d’avis à tout moment :</p><p><button type="button" class="btn" data-cookies hidden>Changer mon choix</button></p>` : '<p>Aucun outil de mesure ni de publicité n’est actif sur ce site.</p>'}
<h2>Vos droits</h2><p>Selon la loi marocaine 09-08, vous pouvez demander à voir, corriger ou effacer vos informations, ou vous opposer à leur utilisation. Écrivez-nous sur ${wa}. Vous pouvez aussi vous adresser à la <a href="https://www.cndp.ma" target="_blank" rel="noopener">CNDP</a>.</p>
<div lang="en"><h2>In English</h2><p>We use your name, phone, ${S.mail ? 'email, ' : ''}city, address and message only to handle your order and your questions. The carrier receives what it needs to deliver. The data is stored with Cloudflare, our host.${S.mail ? ' Order emails are sent with Brevo, never for advertising.' : ''} We do not sell it.${on ? ` Only if you accept, we use tools from ${on} to count visits and measure our ads. We never send them your name, phone or address.` : ''} To see, correct or delete your data, write to us on ${wa}.</p></div>
</div></div></div></article>` });
}

const xml = s => esc(s);
// any other address that does not exist: a page of the store with the way back, not an empty screen
export async function lost(request, env, url) {
  await db.open(env);
  return gone(env, url, /^fr|^ar/i.test(request.headers.get('accept-language') || 'fr') ? 'fr' : 'en');
}
// a watch that is no longer in the store
export const gone = async (env, url, lang) => { const t = T[lang]; return page(await site(env, url), { lang, path: '/', title: t.gone, description: t.lostP, body: `<section class="blog"><div class="wrap"><div class="intro"><h1>${t.gone}</h1><p>${t.lostP}</p><p><a class="btn full" href="/#collection">${t.cta}</a></p></div></div></section>` }, 404); };
export async function pages(request, env, url) {
  const p = url.pathname;
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Use GET.', { status: 405 });
  if (p === '/robots.txt') return new Response(`User-agent: *\nDisallow: /admin/\nDisallow: /api/order\n\nSitemap: ${url.origin}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (p === '/blog' || p === '/blog/en') return Response.redirect(url.origin + p + '/', 301);
  await db.open(env);
  const S = await site(env, url);
  if (p === '/sitemap.xml') {
    const last = S.posts.map(x => (x.updated || x.date).slice(0, 10)).sort().pop(), row = (path, mod, img) => `  <url><loc>${xml(url.origin + path)}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}${[img].flat().filter(Boolean).map(i => `<image:image><image:loc>${xml(url.origin + i)}</image:loc></image:image>`).join('')}</url>`;
    const watches = (await db.watches(env)).filter(shown);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[row('/'), ...['fr', 'en'].flatMap(l => watches.map(w => row(watchUrl(w.id, l), '', w.photos))), row('/blog/', last), S.posts.some(x => x.lang === 'en') && row('/blog/en/', last), ...S.posts.map(x => row('/blog/' + x.slug, (x.updated || x.date).slice(0, 10), x.cover)), row('/privacy')].filter(Boolean).join('\n')}\n</urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
  }
  if (p === '/privacy') return privacy(S);
  if (p === '/blog/') return index(S, 'fr');
  if (p === '/blog/en/') return index(S, 'en');
  const name = p.slice(6).replace(/\/$/, ''), found = S.posts.find(x => x.slug === name);
  if (found) return p.endsWith('/') ? Response.redirect(url.origin + '/blog/' + found.slug, 301) : post(S, found);
  const moved = S.posts.find(x => x.old?.includes(name)); // the address was changed in the dashboard
  return moved ? Response.redirect(url.origin + '/blog/' + moved.slug, 301) : missing(S, 'fr');
}
// The store's first page carries the address it is visited at, so it stays right when the domain changes
export async function front(request, env, url) {
  const r = await env.ASSETS.fetch(request);
  if (r.status !== 200 || request.method !== 'GET') return r;
  const h = new Headers(r.headers); h.delete('content-length');
  return new Response((await r.text()).replaceAll('https://maisonzmane.store', url.origin), { headers: h });
}
