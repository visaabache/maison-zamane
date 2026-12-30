// Turns the simple 3D choices made in the dashboard (type, colours, strap) into a full watch model.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const shade = (h, k) => '#' + rgb(h).map(v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))).toString(16).padStart(2, '0')).join('');
const bright = h => { const [r, g, b] = rgb(h); return (r * .3 + g * .59 + b * .11) / 255; };
export const TYPES = { dress: 'Dress watch', diver: 'Diver', field: 'Field watch', chrono: 'Chronograph' };
export const STRAPS = { leather: 'Leather', canvas: 'Canvas', steel: 'Metal bracelet' };
export const GRADES = { mint: ['Like new', 'Comme neuve'], excellent: ['Excellent', 'Excellent'], good: ['Good', 'Bon'], worn: ['Worn, with character', 'Portée, avec du caractère'] };
export const PARTS = { original: ['Original', 'D’origine'], replaced: ['Replaced', 'Pièce remplacée'], restored: ['Restored', 'Pièce restaurée'], unknown: ['Not known', 'Non précisé'] };

const BASE = {
  dress: { sun: 1, subs: 1, line: '17 RUBIS' },
  diver: { sun: 1, plots: 1, date: 1, auto: 1, line: 'AUTOMATIQUE' },
  field: { numerals: 1, h24: 1, track: 1, brush: 1, second: '#d8d0b8' },
  chrono: { sun: 1, subs: 3, sub: '#e9e2cd', subInk: '#20202a', line: 'CHRONOGRAPHE', second: '#d2452c' },
};
export function modelOf(l) {
  const light = bright(l.dial) > .55, o = { ...BASE[l.type] || BASE.dress, dial: l.dial, ink: light ? '#3a2a18' : '#efe7d0', word: l.word ?? 'ZMANE', strap: l.strap, stitch: shade(l.strap, bright(l.strap) < .12 ? .75 : .45) };
  if (light) { o.light = 1; o.sun = 0; }
  if (l.type === 'diver') { o.insert = shade(l.dial, -.35); o.insertInk = '#ecdfbd'; }
  if (l.type === 'field' && light) o.lume = '#3a2a18';
  if (l.gold) { o.gold = 1; o.goldMarks = 1; }
  if (l.band === 'steel') o.bracelet = 1;
  if (l.band === 'canvas') o.canvas = 1;
  return o;
}
// the most characters the dashboard accepts and the Worker keeps for one watch
export const LIMIT = { name: 200, text: 5000, line: 160, strapText: 1500 };
