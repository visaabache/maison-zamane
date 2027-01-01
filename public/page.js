// The page of one watch: its address, its title and its condition sheet.
// The store uses this file in the browser and the Worker uses it for the HTML that Google reads, so both say the same.
import { GRADES, PARTS } from './looks.js';

// /montres/alex-max in French, /en/watches/alex-max in English
export const watchUrl = (id, lang) => (lang === 'en' ? '/en/watches/' : '/montres/') + encodeURIComponent(id);
export function readUrl(path) {
  const m = /^\/(montres|en\/watches)\/([^/]+)\/?$/.exec(path); if (!m) return null;
  try { return { lang: m[1] === 'montres' ? 'fr' : 'en', id: decodeURIComponent(m[2]) }; } catch { return null; }
}
// French typography: a space that never breaks before : ; ? ! and inside quotes
export const tidy = x => typeof x === 'string' ? x.replace(/ ([?!;:%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : Array.isArray(x) ? x.map(tidy) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, tidy(v)])) : x;
// the texts of a watch in one language; a text that is missing is taken from the other one
export const words = (w, lang) => { const a = w[lang] || {}, b = w[lang === 'en' ? 'fr' : 'en'] || {}; return Object.fromEntries(['text', 'dial', 'strap', 'strapText', 'move'].map(k => [k, a[k] ? (lang === 'fr' ? tidy(a[k]) : a[k]) : b[k] || ''])); };
// the lines of the condition sheet; c: the labels (TEXT[lang].c)
export function rows(w, lang, c) {
  const i = lang === 'fr' ? 1 : 0, k = w.cond || {}, t = words(w, lang);
  return [[c.move, t.move], [c.strap, t.strap], [c.brand, w.brand], [c.ref, w.ref], [c.size, w.size && w.size + ' mm'], [c.grade, GRADES[k.grade]?.[i]], ...(['dial', 'hands', 'crown'].every(x => k[x] === 'unknown') ? [[c.parts, c.partsNo]] : [[c.dial, PARTS[k.dial]?.[i]], [c.hands, PARTS[k.hands]?.[i]], [c.crown, PARTS[k.crown]?.[i]]])].filter(r => r[1]);
}
// the sample watches are not real offers: they stay out of Google
export const shown = w => w.status === 'publish' && !w.sample;
// the title in the browser tab and in Google: kept short enough to be shown whole
export function pageTitle(w, lang, shop) {
  const name = w.year && !w.name.includes(w.year) ? `${w.name} ${w.year}` : w.name, kind = /montre|watch/i.test(name), fr = lang === 'fr';
  const long = w.stock === 'sold' ? `${name} (${fr ? 'vendue' : 'sold'})` : fr ? `${kind ? '' : 'Montre '}${name} à vendre au Maroc` : `${name}${kind ? '' : ' watch'} for sale in Morocco`;
  return [`${long} | ${shop}`, long, `${name} | ${shop}`].find(t => t.length <= 65) || name;
}
