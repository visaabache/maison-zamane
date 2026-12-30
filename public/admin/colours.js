// Every colour and every part of a watch that has one, for the ready texts of the dashboard.
// A colour: [name in the dashboard, English, colour of the dot, French for one masculine, one feminine, several masculine, several feminine].
// French colours made of two words, or named after a thing, never change: one form is enough.
const C = {
  silver: ['Silver', 'silver', '#c9cbce', 'argenté', 'argentée', 'argentés', 'argentées'],
  white: ['White', 'white', '#ffffff', 'blanc', 'blanche', 'blancs', 'blanches'],
  offwhite: ['Off-white', 'off-white', '#f4f0e6', 'blanc cassé'],
  ivory: ['Ivory', 'ivory', '#f1e9d2', 'ivoire'],
  cream: ['Cream', 'cream', '#efe3c2', 'crème'],
  beige: ['Beige', 'beige', '#d9c7a5', 'beige', 'beige', 'beiges', 'beiges'],
  sand: ['Sand', 'sand-coloured', '#cdb68a', 'sable'],
  champagne: ['Champagne', 'champagne', '#dcc48e', 'champagne'],
  gold: ['Gold', 'gold-tone', '#cfa349', 'doré', 'dorée', 'dorés', 'dorées'],
  rosegold: ['Rose gold', 'rose-gold-tone', '#c98f76', 'ton or rose'],
  copper: ['Copper', 'copper-tone', '#b06a3f', 'cuivré', 'cuivrée', 'cuivrés', 'cuivrées'],
  bronze: ['Bronze', 'bronze-tone', '#85623a', 'ton bronze'],
  yellow: ['Yellow', 'yellow', '#eec52c', 'jaune', 'jaune', 'jaunes', 'jaunes'],
  mustard: ['Mustard', 'mustard', '#c3952a', 'moutarde'],
  orange: ['Orange', 'orange', '#e8741e', 'orange'],
  salmon: ['Salmon', 'salmon', '#e3a285', 'saumon'],
  pink: ['Pink', 'pink', '#eab4bd', 'rose', 'rose', 'roses', 'roses'],
  red: ['Red', 'red', '#b81f27', 'rouge', 'rouge', 'rouges', 'rouges'],
  burgundy: ['Burgundy', 'burgundy', '#641a28', 'bordeaux'],
  purple: ['Purple', 'purple', '#66408c', 'violet', 'violette', 'violets', 'violettes'],
  lightblue: ['Light blue', 'light blue', '#9cc3df', 'bleu clair'],
  iceblue: ['Ice blue', 'ice blue', '#cfe3ec', 'bleu glacier'],
  turquoise: ['Turquoise', 'turquoise', '#3fb3b0', 'turquoise'],
  blue: ['Blue', 'blue', '#1f56a8', 'bleu', 'bleue', 'bleus', 'bleues'],
  navy: ['Navy blue', 'navy blue', '#17264a', 'bleu marine'],
  petrol: ['Petrol blue', 'petrol blue', '#1d4b59', 'bleu pétrole'],
  lightgreen: ['Light green', 'light green', '#a6cfa5', 'vert clair'],
  green: ['Green', 'green', '#2a7a45', 'vert', 'verte', 'verts', 'vertes'],
  emerald: ['Emerald green', 'emerald green', '#0b6b4c', 'vert émeraude'],
  darkgreen: ['Dark green', 'dark green', '#163d2a', 'vert foncé'],
  khaki: ['Khaki', 'khaki green', '#6b6a42', 'kaki'],
  tan: ['Tan', 'tan', '#b4763f', 'fauve', 'fauve', 'fauves', 'fauves'],
  cognac: ['Cognac', 'cognac', '#8f4f25', 'cognac'],
  brown: ['Brown', 'brown', '#5f3b22', 'marron'],
  darkbrown: ['Dark brown', 'dark brown', '#38231a', 'marron foncé'],
  lightgrey: ['Light grey', 'light grey', '#bcbcbc', 'gris clair'],
  grey: ['Grey', 'grey', '#7e8083', 'gris', 'grise', 'gris', 'grises'],
  anthracite: ['Anthracite', 'anthracite', '#3a3d41', 'anthracite'],
  black: ['Black', 'black', '#111214', 'noir', 'noire', 'noirs', 'noires'],
  pearl: ['Mother-of-pearl look', 'pearly', '#ece6ec', 'nacré', 'nacrée', 'nacrés', 'nacrées'],
  silvergold: ['Silver and gold', 'silver and gold-tone', '#cfa349', 'argenté et doré', 'argentée et dorée', 'argentés et dorés', 'argentées et dorées'],
  silverrose: ['Silver and rose gold', 'silver and rose-gold-tone', '#c98f76', 'argenté et ton or rose', 'argentée et ton or rose', 'argentés et ton or rose', 'argentées et ton or rose'],
  blackgold: ['Black and gold', 'black and gold-tone', '#cfa349', 'noir et doré', 'noire et dorée', 'noirs et dorés', 'noires et dorées'],
  blacksilver: ['Black and silver', 'black and silver', '#c9cbce', 'noir et argenté', 'noire et argentée', 'noirs et argentés', 'noires et argentées'],
  two: ['Two-tone', 'two-tone', '#a58d5c', 'bicolore', 'bicolore', 'bicolores', 'bicolores'],
  multi: ['Multicolour', 'multicoloured', '#a0688c', 'multicolore', 'multicolore', 'multicolores', 'multicolores'],
};
// metal cases are described by their tone, because the metal itself is rarely known for sure
const TONE = {
  steel: ['Steel tone', 'steel-tone', '#b9bdc2', 'ton acier'],
  silver: ['Silver tone', 'silver-tone', '#c9cbce', 'ton argent'],
  gold: ['Gold tone', 'gold-tone', '#cfa349', 'ton or'],
  rosegold: ['Rose gold tone', 'rose-gold-tone', '#c98f76', 'ton or rose'],
};
const clear = ['Transparent', 'transparent', '#e8eef2', 'transparent', 'transparente', 'transparents', 'transparentes'];
export const COLOURS = { ...C, clear }, CASES = { ...TONE, ...Object.fromEntries(Object.entries(C).filter(([k]) => !(k in TONE))), clear };

// a part: [name in the dashboard, English, French, form of the colour in French: 0 un, 1 une, 2 des (masculine), 3 des (feminine)]
export const PARTS_OF = {
  dial: ['Dial', 'dial', 'cadran', 0], case: ['Case', 'case', 'boîtier', 0], bezel: ['Bezel', 'bezel', 'lunette', 1], hands: ['Hands', 'hands', 'aiguilles', 3],
  second: ['Second hand', 'second hand', 'trotteuse', 1], markers: ['Hour markers', 'hour markers', 'index', 2], numerals: ['Numerals', 'numerals', 'chiffres', 2],
  small: ['Small dials', 'small dials', 'petits compteurs', 2], crown: ['Crown', 'crown', 'couronne', 1], buckle: ['Buckle', 'buckle', 'boucle', 1],
};
// a strap: [name in the dashboard, English, French]. {c} is its colour
export const STRAPS_OF = {
  leather: ['Leather', '{c} leather strap', 'Bracelet cuir {c}'], look: ['Leather look', '{c} leather-look strap', 'Bracelet {c} aspect cuir'], suede: ['Suede', '{c} suede strap', 'Bracelet daim {c}'],
  croc: ['Crocodile pattern', '{c} crocodile-pattern strap', 'Bracelet {c} motif crocodile'], steel: ['Steel', '{c} steel bracelet', 'Bracelet acier {c}'], metal: ['Metal', '{c} metal bracelet', 'Bracelet métal {c}'],
  mesh: ['Milanese mesh', '{c} Milanese mesh bracelet', 'Bracelet milanais {c}'], fabric: ['Fabric', '{c} fabric strap', 'Bracelet {c} en tissu'], nato: ['NATO', '{c} NATO strap', 'Bracelet NATO {c}'],
  rubber: ['Rubber', '{c} rubber strap', 'Bracelet {c} en caoutchouc'], silicone: ['Silicone', '{c} silicone strap', 'Bracelet {c} en silicone'], resin: ['Resin or plastic', '{c} resin strap', 'Bracelet {c} en résine'],
  ceramic: ['Ceramic', '{c} ceramic bracelet', 'Bracelet {c} en céramique'], other: ['Other', '{c} strap', 'Bracelet {c}'],
};

const up = s => s.charAt(0).toUpperCase() + s.slice(1), table = part => part === 'case' ? CASES : COLOURS;
const french = (c, form) => c[3 + form] ?? c[3];
// the word for the colour of a part: n is 1 for English, 2 for French
export const word = (part, key, n) => { const c = table(part)[key]; return c && (n === 1 ? c[1] : french(c, PARTS_OF[part][3])); };
export const dot = (part, key) => (part === 'case' ? CASES : COLOURS)[key]?.[2] || '';

// { bezel: 'blue', hands: 'gold' } becomes "Blue bezel and gold-tone hands." and « Lunette bleue et aiguilles dorées. »
const piece = (part, key, n) => n === 1 ? `${word(part, key, 1)} ${PARTS_OF[part][1]}` : `${PARTS_OF[part][2]} ${word(part, key, 2)}`;
export function sentence(chosen, n) {
  const all = Object.keys(PARTS_OF).filter(p => table(p)[chosen[p]]).map(p => piece(p, chosen[p], n)), and = n === 1 ? ' and ' : ' et ';
  if (!all.length) return '';
  const joined = all.length === 1 ? all[0] : all.some(x => x.includes(and)) ? all.join(', ') : all.slice(0, -1).join(', ') + and + all[all.length - 1];
  return up(joined) + '.';
}
// the other way round, so that a saved watch can be changed later: finds such a sentence in a text
let known;
export function findSentence(text, n) {
  known ||= [0, 1, 2].map(m => m ? new Map(Object.keys(PARTS_OF).flatMap(p => Object.keys(table(p)).map(k => [piece(p, k, m), [p, k]]))) : null);
  const and = n === 1 ? ' and ' : ' et ';
  for (const s of text.match(/[^.!?\n]+\./g) || []) {
    const t = s.trim(), body = t.charAt(0).toLowerCase() + t.slice(1, -1), bits = body.split(', '), last = bits[bits.length - 1];
    if (!known[n].has(last)) { let at = last.indexOf(and); while (at > 0 && !(known[n].has(last.slice(0, at)) && known[n].has(last.slice(at + and.length)))) at = last.indexOf(and, at + 1); if (at > 0) bits.splice(-1, 1, last.slice(0, at), last.slice(at + and.length)); }
    if (bits.every(b => known[n].has(b))) return { text: t, chosen: Object.fromEntries(bits.map(b => known[n].get(b))) };
  }
  return null;
}
// the name of the strap from its material, its colour and the colour of its stitching
export function strap({ material, colour, stitch }, n) {
  const m = STRAPS_OF[material] || STRAPS_OF.other, c = COLOURS[colour], s = COLOURS[stitch];
  const metal = ['steel', 'metal', 'mesh'].includes(material), en = c && (metal && colour === 'silver' ? 'silver-tone' : c[1]);
  const name = m[n].replace('{c}', (n === 1 ? en : c && c[3]) || '').replace(/\s+/g, ' ').trim();
  return up(name) + (s ? n === 1 ? ` with ${s[1]} stitching` : ` à coutures ${french(s, 3)}` : '');
}
export function findStrap(text, n) {
  if (!text) return null; const cut = text.split(n === 1 ? ' with ' : ' à coutures ');
  const stitch = cut[1] ? Object.keys(COLOURS).find(k => (n === 1 ? COLOURS[k][1] + ' stitching' : french(COLOURS[k], 3)) === cut[1]) : ''; if (cut[1] && !stitch) return null;
  for (const material of Object.keys(STRAPS_OF)) for (const colour of ['', ...Object.keys(COLOURS)]) if (strap({ material, colour }, n) === cut[0]) return { material, colour, stitch };
  return null;
}
