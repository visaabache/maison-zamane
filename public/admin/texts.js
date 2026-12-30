// Ready texts for the page "Add new watch". One choice fills in English and French.
import { LIMIT } from '../looks.js';
// Each line is [short name in the dashboard, English, French]. {d} is the colour of the dial, {c} the colour of the case.
// Nothing here says how a watch runs or how worn it is unless its short name says so. Words in [brackets] must be replaced.
export const DIAL = { silver: ['Silver', 'silver', 'argenté'], white: ['White', 'white', 'blanc'], cream: ['Cream', 'cream', 'crème'], black: ['Black', 'black', 'noir'], grey: ['Grey', 'grey', 'gris'], blue: ['Blue', 'blue', 'bleu'], green: ['Green', 'green', 'vert'], gold: ['Gold', 'gold-tone', 'doré'], brown: ['Brown', 'brown', 'brun'], red: ['Red', 'red', 'rouge'], pink: ['Pink', 'pink', 'rose'] };
export const CASE = { steel: ['Steel tone', 'steel-tone', 'ton acier'], gold: ['Gold tone', 'gold-tone', 'ton or'], rose: ['Rose gold tone', 'rose-gold-tone', 'ton or rose'], two: ['Two tones', 'two-tone', 'bicolore'], black: ['Black', 'black', 'noir'] };

export const ABOUT = [
  ['Simple and elegant', 'A slim, elegant watch that is easy to wear every day: {d} dial, clean markers and a {c} case. It goes with a suit as well as with jeans.', 'Une montre fine et élégante, facile à porter tous les jours : cadran {d}, index épurés et boîtier {c}. Elle va aussi bien avec un costume qu’avec un jean.'],
  ['Modern and minimal', 'A modern watch with clean lines. The {d} dial shows only what matters, in a simple {c} case.', 'Une montre moderne aux lignes épurées. Le cadran {d} ne montre que l’essentiel, dans un boîtier {c} tout simple.'],
  ['Vintage with character', 'An old watch that has kept its character: {d} dial, {c} case and the charm of another time. We show it as it is, and every visible mark is in the photos.', 'Une montre ancienne qui a gardé son caractère : cadran {d}, boîtier {c} et le charme d’une autre époque. Nous la montrons telle qu’elle est, et chaque trace visible est sur les photos.'],
  ['Everyday classic', 'A classic that does not go out of style. The {d} dial is easy to read at a glance, and the {c} case stays discreet on the wrist.', 'Un classique qui ne se démode pas. Le cadran {d} se lit d’un coup d’œil et le boîtier {c} reste discret au poignet.'],
  ['Sport', 'A watch with a sporty look: {d} dial, large markers that are easy to read and a {c} case with presence on the wrist.', 'Une montre à l’allure sportive : cadran {d}, grands index bien lisibles et boîtier {c} qui a de la présence au poignet.'],
  ['Chronograph', 'A chronograph with a {d} dial and its small counters, in a {c} case. It has the look of the watches drivers used to wear.', 'Un chronographe au cadran {d} avec ses petits compteurs, dans un boîtier {c}. Il a l’allure des montres que portaient les pilotes.'],
  ['Skeleton, open dial', 'A skeleton watch: the dial is open and lets you see the movement at work. The {c} case frames the show.', 'Une montre squelette : le cadran est ouvert et laisse voir le mouvement. Le boîtier {c} encadre le spectacle.'],
  ['Small, like jewellery', 'A small, refined watch to wear like jewellery: {d} dial and {c} case, light and discreet on the wrist.', 'Une petite montre raffinée, à porter comme un bijou : cadran {d} et boîtier {c}, légère et discrète au poignet.'],
  ['Square or rectangular', 'A watch with straight lines, in the spirit of Art Deco: {d} dial and {c} case. It stands out from round watches without trying too hard.', 'Une montre aux lignes droites, dans l’esprit Art déco : cadran {d} et boîtier {c}. Elle change des montres rondes sans en faire trop.'],
  ['Unusual shape', 'A watch with an unusual shape, for people who like to be different: {d} dial in a {c} case.', 'Une montre à la forme originale, pour ceux qui aiment se distinguer : cadran {d} dans un boîtier {c}.'],
  ['With numerals', 'A watch that is made to be read: {d} dial, large numerals and a {c} case. Simple, useful and good-looking.', 'Une montre faite pour être lue : cadran {d}, grands chiffres et boîtier {c}. Simple, utile et belle.'],
  ['Pocket watch', 'A pocket watch from another time, with its {d} dial and {c} case. To carry on a chain or to display at home.', 'Une montre de poche d’une autre époque, avec son cadran {d} et son boîtier {c}. À porter avec une chaîne ou à exposer chez soi.'],
];
// sentences that can be switched on and off, by group
export const LINES = [
  ['How it runs', [
    ['Ran 24 hours', 'We ran it for 24 hours: it works.', 'Nous l’avons fait tourner 24 heures : elle fonctionne.'],
    ['Accurate over 24 h', 'It kept good time over 24 hours.', 'Elle est restée à l’heure pendant 24 heures.'],
    ['New battery', 'The battery is new.', 'La pile est neuve.'],
    ['Serviced', 'It has been serviced by a watchmaker.', 'Elle a été révisée par un horloger.'],
    ['Service date unknown', 'We do not know when it was last serviced.', 'Nous ne savons pas quand elle a été révisée.'],
    ['Pushers work', 'The pushers work.', 'Les poussoirs fonctionnent.'],
    ['Not running', 'It does not run. Sold for parts or repair.', 'Elle ne fonctionne pas. Vendue pour pièces ou réparation.'],
  ]],
  ['Wear', [
    ['Glass: no scratch seen', 'We saw no scratches on the glass.', 'Nous n’avons pas vu de rayure sur le verre.'],
    ['Glass: light scratches', 'The glass has light scratches, visible in the photos.', 'Le verre a de légères rayures, visibles sur les photos.'],
    ['Glass: scratched', 'The glass is scratched, but the time is easy to read.', 'Le verre est rayé, mais l’heure reste bien lisible.'],
    ['Case: light marks', 'The case has light marks from use.', 'Le boîtier porte de légères traces d’usage.'],
    ['Case: worn', 'The case is marked by the years.', 'Le boîtier est marqué par les années.'],
    ['Dial: aged', 'The dial has aged, and that is part of its charm.', 'Le cadran a vieilli, et cela fait partie de son charme.'],
    ['A defect', 'Know this before you buy: [defect]. The price takes it into account.', 'À savoir avant d’acheter : [défaut]. Le prix en tient compte.'],
  ]],
  ['Good to know', [
    ['Water not tested', 'Water resistance has not been tested, so keep it away from water.', 'L’étanchéité n’a pas été testée : évitez l’eau.'],
    ['New strap', 'The strap has been replaced with a new one.', 'Le bracelet a été remplacé par un neuf.'],
    ['With box', 'Sold with its box.', 'Vendue avec sa boîte.'],
    ['With box and papers', 'Sold with its box and papers.', 'Vendue avec sa boîte et ses papiers.'],
    ['No box or papers', 'Sold without box or papers.', 'Vendue sans boîte ni papiers.'],
    ['Good gift', 'A lovely idea for a gift.', 'Une belle idée de cadeau.'],
    ['For men or women', 'It suits men and women.', 'Elle va aux hommes comme aux femmes.'],
  ]],
];
export const MOVE = [
  ['Quartz (battery)', 'Quartz (battery)', 'Quartz (à pile)'], ['Automatic', 'Automatic', 'Automatique'], ['Hand-wound', 'Hand-wound mechanical', 'Mécanique à remontage manuel'],
  ['Quartz chronograph', 'Quartz chronograph', 'Chronographe à quartz'], ['Automatic chronograph', 'Automatic chronograph', 'Chronographe automatique'], ['Hand-wound chronograph', 'Hand-wound chronograph', 'Chronographe à remontage manuel'],
  ['Solar', 'Solar quartz', 'Quartz solaire'], ['Digital', 'Digital quartz', 'Quartz à affichage numérique'],
];
export const STRAP = [
  ['Black leather', 'Black leather strap', 'Bracelet cuir noir'], ['Brown leather', 'Brown leather strap', 'Bracelet cuir marron'], ['Blue leather', 'Blue leather strap', 'Bracelet cuir bleu'],
  ['Black, leather look', 'Black leather-look strap', 'Bracelet noir aspect cuir'], ['Brown, leather look', 'Brown leather-look strap', 'Bracelet marron aspect cuir'],
  ['Steel', 'Steel bracelet', 'Bracelet acier'], ['Metal, silver tone', 'Silver-tone metal bracelet', 'Bracelet métal ton argent'], ['Metal, gold tone', 'Gold-tone metal bracelet', 'Bracelet métal ton or'], ['Metal, two tones', 'Two-tone metal bracelet', 'Bracelet métal bicolore'],
  ['Milanese mesh', 'Milanese mesh bracelet', 'Bracelet milanais'], ['Fabric', 'Fabric strap', 'Bracelet en tissu'], ['Rubber', 'Rubber strap', 'Bracelet en caoutchouc'],
];
export const STRAPTEXT = [
  ['New', 'New strap, never worn. Pin buckle.', 'Bracelet neuf, jamais porté. Boucle ardillon.'],
  ['Good', 'Soft strap in good condition, with light creases. Pin buckle.', 'Bracelet souple et en bon état, avec de légers plis. Boucle ardillon.'],
  ['Worn', 'Strap marked by use, with creases and cracks. Easy to replace.', 'Bracelet marqué par l’usage, avec des plis et des craquelures. Facile à remplacer.'],
  ['To replace', 'Strap at the end of its life: plan to replace it.', 'Bracelet en fin de vie : prévoyez de le remplacer.'],
  ['Metal, light scratches', 'Metal bracelet with small scratches from use.', 'Bracelet en métal avec de petites rayures d’usage.'],
  ['Metal, very good', 'Metal bracelet in very good condition.', 'Bracelet en métal en très bon état.'],
  ['Metal, with its length', 'Metal bracelet, [18] cm long.', 'Bracelet en métal, longueur [18] cm.'],
];

const pick = (id, label, rows, first) => `<label>${label}<select data-ready="${id}"><option value="">${first}</option>${rows.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>`;
const list = a => a.map((x, i) => [i, x[0]]), pairs = o => Object.entries(o).map(([k, x]) => [k, x[0]]);
export const readyHtml = () => `<div class="ready"><h3>Ready texts</h3><p class="description">Choose a text and it is written in English and French. Change what you want after. Keep only what is true for this watch.</p>
  <div class="fields">${pick('about', 'Description', list(ABOUT), 'Choose a style…')}${pick('dial', 'Dial colour', pairs(DIAL), 'Choose…')}${pick('case', 'Case colour', pairs(CASE), 'Choose…')}${pick('move', 'Movement', list(MOVE), 'Choose…')}${pick('strap', 'Strap', list(STRAP), 'Choose…')}${pick('strapText', 'About the strap', list(STRAPTEXT), 'Choose…')}</div>
  <div class="ready-lines">${LINES.map(([g, rows], i) => `<div role="group" aria-label="${g}"><b>${g}</b>${rows.map((x, j) => `<button type="button" data-line="${i}.${j}" aria-pressed="false" title="${x[1]}">${x[0]}</button>`).join('')}</div>`).join('')}</div></div>`;

// f: the form. ask: a yes or no question. warn: shows a message
export function ready(f, ask, warn) {
  const LANGS = ['en', 'fr'], box = f.querySelector('.ready'), el = (l, k) => f.elements[`${l}.${k}`], S = id => box.querySelector(`[data-ready=${id}]`);
  const put = (l, k, v) => { el(l, k).value = v; el(l, k).dispatchEvent(new Event('input', { bubbles: true })); };
  // a colour that is not chosen yet leaves its word out of the sentence, or a gap in brackets
  const about = (i, n) => ABOUT[i][n].replace('{d}', DIAL[S('dial').value]?.[n] ?? (n === 1 ? '[colour]' : '[couleur]')).replace('{c}', CASE[S('case').value]?.[n] ?? (n === 1 ? '[colour]' : '[couleur]'));
  const line = b => { const [i, j] = b.dataset.line.split('.'); return LINES[i][1][j]; };
  // the first words are enough to know a sentence again after [the gap] was filled in
  const has = (l, x) => el(l, 'text').value.includes(x[l === 'en' ? 1 : 2].split('[')[0]);
  const marks = () => box.querySelectorAll('[data-line]').forEach(b => b.setAttribute('aria-pressed', String(LANGS.some(l => has(l, line(b))))));
  let base = null; // the description put in last, so that a new choice changes only that part
  async function describe() {
    const i = S('about').value; if (i === '') return;
    const next = [about(i, 1), about(i, 2)], keep = base && LANGS.every((l, n) => el(l, 'text').value.startsWith(base[n]));
    if (!keep && LANGS.some(l => el(l, 'text').value.trim()) && !await ask('Replace the description that is already there, in English and French?')) { S('about').value = ''; return; }
    const full = LANGS.map((l, n) => keep ? next[n] + el(l, 'text').value.slice(base[n].length) : next[n]);
    if (full.some(t => t.length > LIMIT.text)) { warn(`The description would be longer than ${LIMIT.text} characters.`); return; }
    base = next; LANGS.forEach((l, n) => put(l, 'text', full[n]));
  }
  box.addEventListener('change', async e => {
    const id = e.target.dataset.ready, i = e.target.value; e.stopPropagation();
    if (['about', 'dial', 'case'].includes(id)) return describe();
    if (i === '') return;
    const x = { move: MOVE, strap: STRAP, strapText: STRAPTEXT }[id][i]; LANGS.forEach((l, n) => put(l, id, x[n + 1]));
  });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-line]'); if (!b) return;
    const x = line(b), on = b.getAttribute('aria-pressed') === 'true', filled = LANGS.filter(l => el(l, 'text').value.trim()), to = filled.length ? filled : LANGS;
    const next = to.map(l => {
      const t = el(l, 'text').value, s = x[l === 'en' ? 1 : 2]; if (!on) return has(l, x) ? t : (t.trimEnd() + ' ' + s).trim();
      const a = t.indexOf(s.split('[')[0]); if (a < 0) return t;
      const tail = s.includes('[') ? s.slice(s.indexOf(']') + 1) : '', stop = tail ? t.indexOf(tail, a) : a, end = stop < 0 ? -1 : tail ? stop + tail.length : a + s.length;
      return end < 0 ? t : (t.slice(0, a).trimEnd() + ' ' + t.slice(end).trimStart()).trim();
    });
    if (next.some(t => t.length > LIMIT.text)) { warn(`The description would be longer than ${LIMIT.text} characters. Remove a sentence first.`); return; }
    to.forEach((l, n) => put(l, 'text', next[n]));
    if (on && LANGS.some(l => has(l, x))) warn('This sentence was changed by hand. Remove it in the description below.');
  });
  f.addEventListener('input', e => { if (/^(en|fr)\.text$/.test(e.target.name)) marks(); }); marks();
}
// the words in [brackets] that still have to be replaced
export const gaps = x => [...new Set(['en', 'fr'].flatMap(l => Object.values(x[l] || {}).flatMap(t => String(t).match(/\[[^\]]*\]/g) || [])))];
