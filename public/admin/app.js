/* Maison Zmane dashboard, on the KoraPulse pattern: admin bar, side menu, hash routes, WordPress-style boxes.
   All data comes from /admin/api/* behind the login. */
import { TEXT, SHOP } from '../data.js';
import { TYPES, STRAPS, GRADES, PARTS, LIMIT, modelOf } from '../looks.js';
import { article, slug } from '../post.js';
import { message, split } from '../letters.js';
import { readyHtml, ready, gaps } from './texts.js';

const app = document.getElementById('app'), $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = d => `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const icons = {
  dash: I('<path d="M3 14a7 7 0 1114 0"/><path d="M10 14l3.5-4.5"/>'), watch: I('<circle cx="10" cy="10" r="5"/><path d="M7.5 5.5L8 2h4l.5 3.5M7.5 14.5L8 18h4l.5-3.5M10 7.5V10l1.7 1.2"/>'),
  order: I('<path d="M4 6h12l-1 11H5z"/><path d="M7 8V5a3 3 0 016 0v3"/>'), user: I('<circle cx="10" cy="7" r="3.5"/><path d="M3.5 17c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5"/>'), photo: I('<rect x="2.5" y="4" width="15" height="12" rx="1"/><circle cx="7" cy="8.5" r="1.5"/><path d="M3 15l5-4 3 2 3-3 3.5 3"/>'),
  text: I('<path d="M5 2h7l4 4v12H5z"/><path d="M12 2v4h4M8 10h5M8 13h5"/>'), gear: I('<path d="M4 6h8M15 6h1M4 14h1M8 14h8"/><circle cx="13.5" cy="6" r="1.8"/><circle cx="6.5" cy="14" r="1.8"/>'), home: I('<path d="M3 9l7-6 7 6v8H3z"/><path d="M8 17v-5h4v5"/>'), menu: I('<path d="M3 5h14M3 10h14M3 15h14"/>'),
  pen: I('<path d="M12.5 4l3.5 3.5L7 16.5l-4 .5.5-4z"/><path d="M10.5 6l3.5 3.5"/>'), chart: I('<path d="M3 17h14M5.5 14V9M10 14V4M14.5 14v-7"/>'),
};
const ORDER = { new: 'New', waiting: 'Waiting for deposit', confirmed: 'Deposit paid', shipped: 'Shipped', done: 'Completed', cancelled: 'Cancelled' }, STOCK = { available: 'Available', reserved: 'Reserved', sold: 'Sold' };
const pill = (k, l) => `<span class="st st-${esc(k)}">${esc(l)}</span>`;
const plain = w => [w.name, w.year && !w.name.includes(w.year) && w.year].filter(Boolean).join(' ');
const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
const money = n => new Intl.NumberFormat('en-GB').format(n || 0) + ' ' + (data.settings.currency || SHOP.currency);
const wa = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0') && d.length === 10) d = '212' + d.slice(1); return d.length >= 9 ? d : ''; };
const opts = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(Array.isArray(l) ? l[0] : l)}</option>`).join('');
const pic = w => w.photos?.length ? `<img class="pic" src="${esc(w.photos[0])}" alt="">` : `<i class="pic" style="--d:${esc(w.look.dial)}"></i>`;

// ---------- API ----------
async function api(path, body) {
  if (window.zmaneDemo) return window.zmaneDemo(path, body);
  const r = await fetch('/admin/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (r.status === 401) { location.href = '/admin/login'; throw new Error('login'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'The server did not answer. Try again.');
  return d;
}
const data = { me: null, watches: [], orders: [], settings: {}, text: {}, mail: {} };
async function refresh() {
  const [me, w, o, s, m] = await Promise.all([data.me || api('me'), api('watches'), api('orders'), api('settings'), api('mail')]);
  Object.assign(data, { me, watches: w.watches, orders: o.orders, settings: { ...SHOP, ...s.settings }, text: s.text, mail: m.mail });
}
let flash = null, dirty = false, hash = location.hash, stop3d = null, seq = 0;
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
const ask = (text, yes = 'Delete') => new Promise(done => {
  const d = document.createElement('dialog'); d.className = 'ask'; d.innerHTML = `<p>${esc(text)}</p><div><button class="button" value="">Cancel</button><button class="button button-primary" value="y">${esc(yes)}</button></div>`;
  d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) d.close(b.value); }); d.addEventListener('close', () => { d.remove(); done(d.returnValue === 'y'); });
  document.body.append(d); d.showModal();
});
const say = (type, text) => { flash = { type, text }; };
const go = h => { dirty = false; if (location.hash === h) render(); else location.hash = h; };
// runs a change, shows the error at the top if it fails, and never runs twice at the same time
async function run(btn, fn) { if (btn) btn.disabled = true; try { await fn(); } catch (e) { if (e.message !== 'login') { say('error', e.message); notice(); } } finally { if (btn) btn.disabled = false; } }
function notice() { $('.notice')?.remove(); if (flash) $('.wrap').insertAdjacentHTML('afterbegin', `<div class="notice notice-${flash.type}" role="status"><p>${esc(flash.text)}</p><button class="notice-dismiss" data-act="dismiss" aria-label="Dismiss">×</button></div>`); if (flash?.type === 'error') scrollTo(0, 0); flash = null; }

// ---------- frame ----------
const MENU = [['dashboard', 'Dashboard', 'dash'], 0, ['watches', 'Watches', 'watch', [['#/watches', 'All watches'], ['#/watch/new', 'Add new watch']]], ['orders', 'Orders', 'order', [['#/orders', 'All orders'], ['#/order/new', 'Add an order']]], ['customers', 'Customers', 'user'], ['photos', 'Photos', 'photo'], 0, ['blog', 'Blog', 'pen', [['#/blog', 'All articles'], ['#/post/new', 'Add new article']]], ['tracking', 'Tracking', 'chart'], ['texts', 'Site text', 'text'], ['settings', 'Settings', 'gear']];
const route = () => { const [path, q] = location.hash.replace(/^#\/?/, '').split('?'); const p = path.split('/').filter(Boolean).map(decodeURIComponent); return { name: p[0] || 'dashboard', id: p[1], q: new URLSearchParams(q || '') }; };
const head = (t, x = '') => `<div class="page-head"><h1>${esc(t)}</h1>${x}</div>`;
const store = window.zmaneDemo ? '#/dashboard' : '/', tab = window.zmaneDemo ? '' : ' target="_blank" rel="noopener"';
function shell(on, html) {
  const n = data.orders.filter(o => o.status === 'new').length, user = data.me?.user || '';
  return `<div class="adminbar" role="navigation" aria-label="Toolbar"><button class="ab-menu-btn" data-act="menu" aria-label="Menu">${icons.menu}</button><a href="${store}"${tab}>${icons.home}<span class="ab-hide-sm">${esc(data.settings.name || SHOP.name)}</span></a><a href="#/orders?status=new" aria-label="${n} new orders">${icons.order}<span class="ab-count ${n ? 'hot' : ''}">${n}</span></a><a href="#/watch/new" class="ab-hide-sm">+ New watch</a>
    <div class="ab-right"><a href="#/settings" class="ab-hide-sm">Hello, ${esc(user)} <span class="avatar-sm">${esc((user[0] || '?').toUpperCase())}</span></a>${window.zmaneDemo ? '' : '<a href="/admin/logout">Log out</a>'}</div></div>
  <nav class="sidemenu" aria-label="Main menu"><ul>${MENU.map(m => !m ? '<li class="menu-sep"></li>' : `<li class="menu-top ${m[0] === on ? 'current' : ''}"><a href="#/${m[0]}" title="${m[1]}">${icons[m[2]]}<span>${m[1]}</span>${m[0] === 'orders' && n ? `<span class="menu-badge">${n}</span>` : ''}</a>${m[3] ? `<ul class="submenu">${m[3].map(s => `<li><a href="${s[0]}" class="${location.hash.split('?')[0] === s[0] ? 'current' : ''}">${s[1]}</a></li>`).join('')}</ul>` : ''}</li>`).join('')}</ul></nav>
  <main class="wpcontent"><div class="wrap">${html}</div></main>`;
}
const badge = () => { const n = data.orders.filter(o => o.status === 'new').length; document.title = document.title.replace(/^\(\d+\) /, ''); if (n) document.title = `(${n}) ${document.title}`; };
async function render() {
  if (dirty && location.hash !== hash) { const to = location.hash; history.replaceState(null, '', hash || '#/dashboard'); if (!(await ask('Leave without saving your changes?', 'Leave'))) return; dirty = false; location.hash = to; return; }
  hash = location.hash; const me = ++seq; document.body.classList.remove('menu-open'); stop3d?.(); stop3d = null;
  const r = route(), pages = { dashboard, watches, watch, orders, order, customers, photos, blog, post, tracking, texts, settings }, fn = Object.prototype.hasOwnProperty.call(pages, r.name) ? pages[r.name] : dashboard, on = { watch: 'watches', order: 'orders', post: 'blog' }[r.name] || r.name;
  if (!app.children.length) app.innerHTML = shell(on, '<p>Loading…</p>');
  try {
    await refresh(); const pg = await fn(r); if (me !== seq) return;
    document.title = `${pg.title} ‹ ${data.settings.name}`; app.innerHTML = shell(on, pg.html); notice(); badge(); scrollTo(0, 0); pg.after?.();
  } catch (e) { if (e.message !== 'login' && me === seq) { app.innerHTML = shell(on, head('Something went wrong')); say('error', e.message); notice(); } }
}
const changed = f => f.addEventListener('input', () => { dirty = true; });

// ---------- dashboard ----------
function dashboard() {
  const W = data.watches, O = data.orders, month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const sum = a => a.reduce((s, o) => s + o.total, 0), sold = O.filter(o => o.status === 'done'), open = O.filter(o => ['new', 'waiting', 'confirmed', 'shipped'].includes(o.status)), stock = W.filter(w => w.stock === 'available');
  const cost = sold.reduce((s, o) => s + o.items.reduce((a, i) => a + (W.find(w => w.id === i.id)?.own?.cost || 0), 0), 0), max = Math.max(1, ...Object.keys(ORDER).map(k => O.filter(o => o.status === k).length));
  const samples = W.filter(w => w.sample), noPhoto = W.filter(w => !w.sample && w.status === 'publish' && !w.photos.length);
  const todo = [samples.length && `${samples.length} sample watches are still in the store. <button class="button-link" data-act="samples">Remove them</button> before you open.`, noPhoto.length && `${noPhoto.length} published ${noPhoto.length === 1 ? 'watch has' : 'watches have'} no real photo: ${noPhoto.slice(0, 4).map(w => `<a href="#/watch/${esc(w.id)}">${esc(plain(w))}</a>`).join(', ')}.`, !bank() && 'Add your bank details in <a href="#/settings">Settings</a>. They go in your message to the customer.', data.me.usesSecret && 'Set your own password in <a href="#/settings">Settings</a>.'].filter(Boolean);
  const kpi = (v, l) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
  return { title: 'Dashboard', html: `${head('Dashboard')}
    <div class="kpis">${kpi(O.filter(o => o.status === 'new').length, 'New orders')}${kpi(open.length, 'Orders in progress')}${kpi(money(sum(sold.filter(o => new Date(o.date) >= month))), 'Sold this month')}${kpi(money(sum(sold)), 'Sold in total')}${kpi(money(sum(sold) - cost), 'Profit, before other costs')}${kpi(stock.length, 'Watches available')}${kpi(money(stock.reduce((s, w) => s + w.price, 0)), 'Value of the stock')}</div>
    <div class="dash-cols"><div><section class="postbox"><h2>Latest orders <a href="#/orders" style="font-weight:400">All orders</a></h2><div class="inside">${O.length ? orderTable(O.slice(0, 6), 1) : '<p>No orders yet. When a customer places an order in the store, it appears here.</p>'}</div></section></div>
    <div>${todo.length ? `<section class="postbox"><h2>To do</h2><div class="inside"><ul class="check-list">${todo.map(t => `<li>${t}</li>`).join('')}</ul></div></section>` : ''}
    <section class="postbox"><h2>Orders by status</h2><div class="inside funnel">${Object.keys(ORDER).map(k => { const n = O.filter(o => o.status === k).length; return `<div class="bar-row"><span>${pill(k, ORDER[k])}</span><span class="bar" style="width:${n / max * 100}%"></span><b>${n}</b></div>`; }).join('')}</div></section></div></div>` };
}
const orderTable = (list, small) => `<div class="wide-table"><table class="list-table"><thead><tr><th>Order</th><th>${small ? 'Status' : 'Watches'}</th>${small ? '' : '<th>Status</th>'}<th>Total</th><th class="hide-sm">Date</th></tr></thead><tbody>${list.map(o => `<tr><td><a class="row-title" href="#/order/${esc(o.ref)}">${esc(o.ref)}</a><br>${esc(o.name)}${o.city ? `, ${esc(o.city)}` : ''}</td>${small ? '' : `<td>${o.items.map(i => esc(plain(i))).join('<br>')}</td>`}<td>${pill(o.status, ORDER[o.status])}</td><td>${money(o.total)}</td><td class="date-col hide-sm">${when(o.date)}</td></tr>`).join('')}</tbody></table></div>`;

// ---------- watches ----------
function watches(r) {
  const f = r.q.get('show') || '', term = (r.q.get('s') || '').toLowerCase(), W = data.watches;
  const F = { '': ['All', () => 1], publish: ['Published', w => w.status === 'publish'], draft: ['Drafts', w => w.status === 'draft'], available: ['Available', w => w.stock === 'available'], reserved: ['Reserved', w => w.stock === 'reserved'], sold: ['Sold', w => w.stock === 'sold'] }, rule = (F[f] || F[''])[1];
  const list = W.filter(rule).filter(w => !term || [w.name, w.year, w.brand, w.ref, w.own?.serial].join(' ').toLowerCase().includes(term));
  return { title: 'Watches', html: `${head('Watches', '<a class="page-title-action" href="#/watch/new">Add new watch</a>')}
    <div class="list-head"><ul class="subsubsub">${Object.entries(F).map(([k, [l, t]]) => `<li><a href="#/watches${k ? '?show=' + k : ''}" class="${k === f ? 'current' : ''}">${l} <span class="count">(${W.filter(t).length})</span></a></li>`).join('')}</ul><form class="search-box" id="search"><input type="search" name="s" value="${esc(r.q.get('s'))}" aria-label="Search watches" placeholder="Name, maker, serial"><button class="button">Search</button></form></div>
    <div class="tablenav"><select id="bulk" aria-label="Action for the ticked watches"><option value="">With ticked watches…</option><option value="publish">Publish</option><option value="draft">Move to drafts</option><option value="delete">Delete</option></select><button class="button" data-act="bulk">Apply</button><span class="muted">The first five published watches stand on the wall.</span></div>
    <div class="wide-table"><table class="list-table"><thead><tr><th class="check-column"><input type="checkbox" id="allbox" aria-label="Tick all"></th><th class="pic-col hide-sm"></th><th>Watch</th><th>Price</th><th>Stock</th><th class="hide-sm">Status</th><th class="hide-sm">Place</th></tr></thead><tbody>${list.length ? list.map(w => `<tr><td class="check-column"><input type="checkbox" value="${esc(w.id)}" aria-label="${esc(plain(w))}"></td><td class="hide-sm">${pic(w)}</td>
      <td><a class="row-title" href="#/watch/${esc(w.id)}">${esc(plain(w))}</a>${w.sample ? ' <span class="post-state">Sample</span>' : ''}<br><span class="muted">${esc([w.brand, w.ref].filter(Boolean).join(', ') || TYPES[w.look.type])}</span><div class="row-actions"><span><a href="#/watch/${esc(w.id)}">Edit</a></span><span><button data-copy="${esc(w.id)}">Duplicate</button></span>${w.status === 'publish' && !window.zmaneDemo ? `<span><a href="/montres/${esc(w.id)}" target="_blank" rel="noopener">View</a></span>` : ''}<span class="delete"><button data-del="${esc(w.id)}">Delete</button></span></div></td>
      <td>${money(w.price)}</td><td>${pill(w.stock, STOCK[w.stock])}</td><td class="hide-sm">${w.status === 'publish' ? 'Published' : 'Draft'}</td><td class="hide-sm"><button class="button" data-move="-1" data-id="${esc(w.id)}" aria-label="Move ${esc(plain(w))} up">↑</button> <button class="button" data-move="1" data-id="${esc(w.id)}" aria-label="Move ${esc(plain(w))} down">↓</button></td></tr>`).join('') : '<tr class="empty"><td colspan="7">No watches here.</td></tr>'}</tbody></table></div>`,
  after() {
    $('#search').onsubmit = e => { e.preventDefault(); const q = new URLSearchParams(); if (f) q.set('show', f); if (e.target.s.value.trim()) q.set('s', e.target.s.value.trim()); location.hash = '#/watches' + (q.size ? '?' + q : ''); };
    $('#allbox').onchange = e => $$('tbody input[type=checkbox]').forEach(c => { c.checked = e.target.checked; });
    $('[data-act=bulk]').onclick = e => run(e.target, async () => {
      const ids = $$('tbody input:checked').map(c => c.value), a = $('#bulk').value; if (!a || !ids.length) throw new Error('Tick some watches and choose an action.');
      if (a === 'delete') { if (!(await ask(`Delete ${ids.length} ${ids.length === 1 ? 'watch' : 'watches'} for good?`))) return; await api('watches', { action: 'delete', ids }); } else for (const w of W.filter(w => ids.includes(w.id))) await api('watches', { ...w, status: a });
      say('success', 'Done.'); render();
    });
    $$('[data-del]').forEach(b => { b.onclick = () => run(b, async () => { const w = W.find(x => x.id === b.dataset.del); if (await ask(`Delete “${plain(w)}” for good?`)) { await api('watches', { action: 'delete', ids: [w.id] }); say('success', `“${plain(w)}” is deleted.`); render(); } }); });
    $$('[data-copy]').forEach(b => { b.onclick = () => run(b, async () => { const { id, ...w } = W.find(x => x.id === b.dataset.copy); const d = await api('watches', { ...w, name: w.name + ' copy', status: 'draft', stock: 'available', sample: false, own: { ...w.own, serial: '' } }); say('success', 'Copied as a draft.'); location.hash = '#/watch/' + d.id; }); });
    $$('[data-move]').forEach(b => { b.onclick = () => run(b, async () => { const ids = W.map(w => w.id), i = ids.indexOf(b.dataset.id), j = ids.indexOf(list[list.findIndex(w => w.id === b.dataset.id) + +b.dataset.move]?.id); if (j < 0) return; [ids[i], ids[j]] = [ids[j], ids[i]]; await api('watches', { action: 'order', ids }); render(); }); });
  } };
}

async function toData(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error(`“${file.name}” is not a photo this browser can read. Use JPEG or PNG.`); });
  for (const [side, q] of [[1600, .84], [1400, .75], [1100, .7]]) {
    const k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    let d = c.toDataURL('image/webp', q); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', q); if (d.length < 2.2e6) return d;
  }
  throw new Error(`“${file.name}” is too large.`);
}
const upload = async file => (await api('photos', { data: await toData(file), name: file.name })).url;
function dropzone(el, done) {
  const take = files => run(null, async () => { const p = $('p', el), was = p.textContent; try { let n = 0; for (const f of files) { p.textContent = `Uploading ${++n} of ${files.length}…`; await done(await upload(f)); } } finally { p.textContent = was; } });
  $('input', el).onchange = e => { take([...e.target.files]); e.target.value = ''; }; $('button', el).onclick = () => $('input', el).click();
  el.ondragover = e => { e.preventDefault(); el.classList.add('over'); }; el.ondragleave = () => el.classList.remove('over'); el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); take([...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))); };
}
const zone = '<div class="drop"><p>Drop photos here</p><button type="button" class="button">Choose photos</button><input type="file" accept="image/*" multiple hidden></div>';

// boxes that get taller with their text, and the number of characters under them
function grow(f) {
  const fit = t => { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  const count = p => { const t = f.elements[p.dataset.count], n = t.value.length, name = p.dataset.count === 'name'; p.textContent = `${n} of ${t.maxLength} characters.` + (name ? n > 80 ? ' The wall and the bag show only the start of a name this long.' : '' : n > 700 ? ' Visitors see the first lines, then “Read more”. Write any defect in the first lines.' : ' Press Enter for a new line.'); };
  const all = () => { $$('.grow', f).forEach(fit); $$('[data-count]', f).forEach(count); }; all();
  if (f.dataset.grows) return; f.dataset.grows = 1; f.addEventListener('input', e => { if (e.target.matches('.grow')) all(); });
  f.elements.name.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); }); document.fonts?.ready.then(all);
}
function watch(r) {
  const fresh = r.id === 'new', w = fresh ? { name: '', year: '', price: '', status: 'draft', stock: 'available', photos: [], size: '', cond: { grade: 'good', dial: 'unknown', hands: 'unknown', crown: 'unknown' }, look: { type: 'dress', band: 'leather', dial: '#17171a', strap: '#4a2a17', glow: '#8d8a80', gold: false, word: 'ZMANE' }, en: {}, fr: {}, own: {} } : data.watches.find(x => x.id === r.id);
  if (!w) return { title: 'Not found', html: head('This watch no longer exists', '<a class="page-title-action" href="#/watches">All watches</a>') };
  const own = w.own || {}, L = w.look, ph = [...w.photos];
  const inp = (n, l, v, x = '') => `<label>${l}<input name="${n}" type="text" value="${esc(v)}" ${x}></label>`, sel = (n, l, o, v) => `<label>${l}<select name="${n}">${opts(o, v)}</select></label>`, col = (n, l, v) => `<label>${l}<input name="${n}" type="color" value="${esc(v)}"></label>`;
  const words = (k, l) => { const t = w[k] || {}; return `<div class="stack" data-tab="${k}" lang="${k}"${k === 'en' ? '' : ' hidden'}><label>Description<textarea name="${k}.text" class="tall grow" rows="8" maxlength="${LIMIT.text}">${esc(t.text)}</textarea></label><p class="description" data-count="${k}.text"></p><div class="fields">${inp(k + '.dial', 'Headline about the dial', t.dial, `maxlength="${LIMIT.line}"`)}${inp(k + '.move', 'Movement', t.move, `maxlength="${LIMIT.line}"`)}${inp(k + '.strap', 'Strap', t.strap, `maxlength="${LIMIT.line}"`)}</div><label>About the strap<textarea name="${k}.strapText" class="grow" rows="2" maxlength="${LIMIT.strapText}">${esc(t.strapText)}</textarea></label></div>`; };
  const html = `${head(fresh ? 'Add new watch' : 'Edit watch', fresh ? '' : '<a class="page-title-action" href="#/watch/new">Add new watch</a>')}<form id="w" novalidate><div class="edit-cols"><div>
    <textarea class="title-input grow" name="name" rows="1" placeholder="Name of the watch" aria-label="Name of the watch" maxlength="${LIMIT.name}">${esc(w.name)}</textarea><p class="description" data-count="name"></p>
    <section class="postbox"><h2>Photos of this watch</h2><div class="inside">${zone}<div class="photo-grid" id="ph"></div></div></section>
    <section class="postbox"><h2>Text in the store</h2><div class="inside">${readyHtml()}<div class="ed-langs"><button type="button" class="on" data-l="en">English</button><button type="button" data-l="fr">Français</button></div>${words('en')}${words('fr')}<p class="description">If you leave one language empty, visitors see the other one.</p></div></section>
    <section class="postbox"><h2>Condition sheet</h2><div class="inside"><div class="fields">${inp('brand', 'Maker', w.brand)}${inp('ref', 'Reference', w.ref)}${inp('year', 'Year', w.year, 'inputmode="numeric" maxlength="4"')}${inp('size', 'Case size in mm', w.size, 'inputmode="numeric" maxlength="2"')}${sel('cond.grade', 'Condition', GRADES, w.cond.grade)}${sel('cond.dial', 'Dial', PARTS, w.cond.dial)}${sel('cond.hands', 'Hands', PARTS, w.cond.hands)}${sel('cond.crown', 'Crown', PARTS, w.cond.crown)}</div></div></section>
    <section class="postbox"><h2>Private, only you see this</h2><div class="inside"><div class="fields">${inp('own.cost', 'What you paid', own.cost || '', 'inputmode="numeric"')}${inp('own.source', 'Bought from', own.source)}${inp('own.serial', 'Serial number', own.serial)}</div><div class="stack" style="margin-top:12px"><label>Notes<textarea name="own.notes" rows="3">${esc(own.notes)}</textarea></label></div></div></section>
  </div><div>
    <section class="postbox"><h2>Publish</h2><div class="inside stack">${inp('price', `Price in ${esc(data.settings.currency)}`, w.price, 'inputmode="numeric"')}${sel('stock', 'Stock', STOCK, w.stock)}${sel('status', 'Status', { publish: 'Published', draft: 'Draft' }, w.status)}${w.sample ? '<label class="check"><input type="checkbox" name="sample" checked> This is a sample, not a real watch</label>' : ''}
      <div class="pub">${fresh ? '<span></span>' : '<button type="button" class="button-link delete" data-act="del">Delete</button>'}<span>${fresh ? '<button class="button" value="draft">Save draft</button> <button class="button button-primary" value="publish">Publish</button>' : '<button class="button button-primary">Update</button>'}</span></div></div></section>
    <section class="postbox"><h2>3D look</h2><div class="inside stack"><canvas id="preview" width="560" height="560" aria-label="3D preview of the watch"></canvas>${sel('look.type', 'Type', TYPES, L.type)}${sel('look.band', 'Strap', STRAPS, L.band)}<div class="fields" style="grid-template-columns:repeat(3,1fr)">${col('look.dial', 'Dial', L.dial)}${col('look.strap', 'Strap', L.strap)}${col('look.glow', 'Light', L.glow)}</div><label class="check"><input type="checkbox" name="look.gold"${L.gold ? ' checked' : ''}> Gold case</label>${inp('look.word', 'Word on the dial', L.word, 'maxlength="12"')}<p class="description">An illustration for the wall. Don’t write a maker’s brand on it. Buyers see your real photos on the watch’s page.</p></div></section>
  </div></div></form>`;
  function read(f) {
    const v = n => f.elements[n]?.value.trim() ?? '', n = k => +v(k).replace(/[^\d.,]/g, '').replace(/[.,](?=\d{3})/g, '').replace(',', '.') || 0, t = k => Object.fromEntries(['text', 'dial', 'strap', 'strapText', 'move'].map(x => [x, v(`${k}.${x}`)]));
    return { id: fresh ? undefined : w.id, name: v('name'), year: n('year'), brand: v('brand'), ref: v('ref'), price: n('price'), size: n('size'), stock: v('stock'), status: v('status'), sample: !!f.elements.sample?.checked, photos: ph, cond: { grade: v('cond.grade'), dial: v('cond.dial'), hands: v('cond.hands'), crown: v('cond.crown') }, look: { type: v('look.type'), band: v('look.band'), dial: v('look.dial'), strap: v('look.strap'), glow: v('look.glow'), gold: f.elements['look.gold'].checked, word: v('look.word') }, en: t('en'), fr: t('fr'), own: { cost: n('own.cost'), source: v('own.source'), serial: v('own.serial'), notes: v('own.notes') } };
  }
  function after() {
    const f = $('#w'); changed(f); grow(f); ready(f, t => ask(t, 'Replace'), t => { say('error', t); notice(); });
    const draw = () => { $('#ph').innerHTML = ph.map((u, i) => `<figure>${i ? '' : '<span class="main">Main</span>'}<img src="${esc(u)}" alt="Photo ${i + 1}"><figcaption><button type="button" data-p="${i}" data-d="-1"${i ? '' : ' disabled'} aria-label="Move earlier">←</button><button type="button" data-p="${i}" aria-label="Remove photo ${i + 1}">Remove</button><button type="button" data-p="${i}" data-d="1"${i < ph.length - 1 ? '' : ' disabled'} aria-label="Move later">→</button></figcaption></figure>`).join(''); };
    draw(); $('#ph').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.p; if (b.dataset.d) { const j = i + +b.dataset.d; [ph[i], ph[j]] = [ph[j], ph[i]]; } else ph.splice(i, 1); dirty = true; draw(); };
    dropzone($('.drop'), u => { if (ph.length >= 12) throw new Error('12 photos at most for one watch.'); ph.push(u); dirty = true; draw(); });
    $$('[data-l]').forEach(b => { b.onclick = () => { $$('[data-l]').forEach(x => x.classList.toggle('on', x === b)); $$('[data-tab]').forEach(x => { x.hidden = x.dataset.tab !== b.dataset.l; }); grow(f); }; });
    f.onsubmit = e => { e.preventDefault(); const b = e.submitter; run(b, async () => { const x = read(f); if (b?.value) x.status = b.value; const g = gaps(x); if (x.status === 'publish' && g.length) throw new Error(`Replace or remove ${g.join(', ')} in the text first, in English and French.`); const d = await api('watches', x); say('success', x.status === 'publish' ? `“${plain(x)}” is in the store.` : 'Draft saved. Visitors cannot see it.'); go('#/watch/' + d.id); }); };
    $('[data-act=del]')?.addEventListener('click', e => run(e.target, async () => { if (await ask(`Delete “${plain(w)}” for good?`)) { await api('watches', { action: 'delete', ids: [w.id] }); say('success', `“${plain(w)}” is deleted.`); go('#/watches'); } }));
    preview($('#preview'), () => read(f).look, f).catch(e => { console.warn('3D preview', e); $('#preview')?.remove(); });
  }
  return { title: fresh ? 'Add new watch' : plain(w), html, after };
}
async function preview(cv, look, form) {
  const [THREE, { buildWatch }] = await Promise.all([import('../vendor/three.js'), import('../watch.js')]);
  if (!cv.isConnected) return;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 50), room = new THREE.Scene();
  R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(0x0b0c0f); cam.position.z = 10.5;
  for (const [w, h, x, y, z, v] of [[7, 3, 0, 8, 4, 9], [4, 7, -7, 2, 9, 2], [1.6, 9, -9, 1, 4, 6], [1.2, 8, 9, 2, 3, 5], [2.4, 2.4, -4, 5, 9, 4]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); }
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(room, .02).texture; pm.dispose();
  const sun = new THREE.DirectionalLight(0xffeedd, 1.6); sun.position.set(-4, 6, 8); S.add(sun);
  let w, turn = .25, tilt = 0, timer;
  const draw = () => { w.root.rotation.set(tilt, turn, 0); R.render(S, cam); };
  const make = () => { if (w) { S.remove(w.root); w.root.traverse(o => { o.geometry?.dispose(); }); } w = buildWatch(modelOf(look())); w.tick(0, true); S.add(w.root); draw(); };
  await document.fonts?.ready; make();
  const again = e => { if (e.target.name?.startsWith('look.')) { clearTimeout(timer); timer = setTimeout(make, 180); } }; form.addEventListener('input', again);
  cv.onpointerdown = e => cv.setPointerCapture(e.pointerId); cv.onpointermove = e => { if (e.buttons) { turn += e.movementX * .01; tilt = Math.max(-.8, Math.min(.8, tilt + e.movementY * .008)); draw(); } };
  stop3d = () => { clearTimeout(timer); R.dispose(); R.forceContextLoss(); };
}

// ---------- orders and customers ----------
function csv(name, rows) { // a leading = + - @ would run as a formula in Excel
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }, a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const exportBtn = window.zmaneDemo ? '' : '<button class="page-title-action" data-act="csv">Export for Excel</button>';
function orders(r) {
  const f = r.q.get('status') || '', O = data.orders, list = O.filter(o => !f || o.status === f);
  return { title: 'Orders', html: `${head('Orders', `<a class="page-title-action" href="#/order/new">Add an order</a>${exportBtn}`)}<ul class="subsubsub" style="margin-bottom:12px"><li><a href="#/orders" class="${f ? '' : 'current'}">All <span class="count">(${O.length})</span></a></li>${Object.entries(ORDER).map(([k, l]) => `<li><a href="#/orders?status=${k}" class="${k === f ? 'current' : ''}">${l} <span class="count">(${O.filter(o => o.status === k).length})</span></a></li>`).join('')}</ul>${list.length ? orderTable(list) : '<p>No orders here.</p>'}`,
    after() { const b = $('[data-act=csv]'); if (b) b.onclick = () => csv('orders.csv', [['Order', 'Date', 'Status', 'Name', 'Phone', 'Email', 'City', 'Address', 'Watches', 'Total', 'Deposit', 'Rest on delivery', 'From'], ...list.map(o => [o.ref, o.date.slice(0, 16).replace('T', ' '), ORDER[o.status], o.name, o.phone, o.email, o.city, o.address, o.items.map(plain).join(', '), o.total, pay(o).deposit, pay(o).rest, o.from])]); } };
}
const pay = o => split(o, data.settings), list = o => o.items.map(plain).join(', '), bank = () => String(data.settings.bank || '').trim();
// the next thing the owner does, for each step of an order
const NEXT = { new: 'Contact the customer with the message below. Then choose “Waiting for deposit” to reserve the watch.', waiting: 'When the transfer is on your account, choose “Deposit paid”.', confirmed: 'Send the watch, then choose “Shipped”.', shipped: 'When the rest is paid on delivery, choose “Completed”.', done: 'Nothing left to do. The watch is marked as sold.', cancelled: 'The watch is back on sale.' };
const LETTER = { notice: 'New order, sent to you', received: 'Order received, sent to the customer', new: 'Watch available', waiting: 'Watch reserved', confirmed: 'Deposit received', shipped: 'Watch on its way', done: 'Thank you', cancelled: 'Order cancelled' };
function order(r) {
  if (r.id === 'new') return newOrder();
  const o = data.orders.find(x => x.ref === r.id);
  if (!o) return { title: 'Not found', html: head('This order no longer exists', '<a class="page-title-action" href="#/orders">All orders</a>') };
  const num = wa(o.phone), text = message(o, o.status, data.settings), p = pay(o), rivals = data.orders.filter(x => x.ref !== o.ref && !['done', 'cancelled'].includes(x.status) && x.items.some(i => o.items.some(j => j.id === i.id)));
  return { title: `Order ${o.ref}`, html: `${head(`Order ${o.ref}`, pill(o.status, ORDER[o.status]))}<div class="next-step"><b>Next step</b> ${NEXT[o.status]}${rivals.length ? `<br>Also ordered by ${rivals.map(x => `<a href="#/order/${esc(x.ref)}">${esc(x.name)}</a> (${ORDER[x.status]})`).join(', ')}.` : ''}</div><form id="o"><div class="edit-cols"><div>
    <section class="postbox"><h2>Watches</h2><div class="inside"><table class="list-table"><tbody>${o.items.map(i => { const w = data.watches.find(x => x.id === i.id); return `<tr><td class="pic-col">${w ? pic(w) : ''}</td><td>${w ? `<a class="row-title" href="#/watch/${esc(i.id)}">${esc(plain(i))}</a>` : `<b>${esc(plain(i))}</b> (deleted)`}${w ? `<br>${pill(w.stock, STOCK[w.stock])}` : ''}</td><td>${money(i.price)}</td></tr>`; }).join('')}</tbody></table></div></section>
    <section class="postbox"><h2>Message to the customer</h2><div class="inside stack"><textarea id="msg" rows="11" aria-label="Message">${esc(text)}</textarea><p>${num ? `<a class="button button-primary" id="wa" target="_blank" rel="noopener" href="https://wa.me/${num}">Open in WhatsApp</a>` : 'No phone number for this customer.'}${data.mail.on && o.email ? ' <button type="button" class="button" data-act="write">Send by email</button>' : ''}</p></div></section>
    <section class="postbox"><h2>Private notes</h2><div class="inside stack"><textarea name="notes" rows="4" aria-label="Private notes">${esc(o.notes)}</textarea></div></section></div>
    <div><section class="postbox"><h2>Order</h2><div class="inside stack"><label>Status<select name="status">${opts(ORDER, o.status)}</select></label><label>Total in ${esc(data.settings.currency)}<input name="total" type="text" inputmode="numeric" value="${o.total}"></label><dl class="pay"><div><dt>Deposit, ${p.rate}%, by transfer</dt><dd id="dep">${money(p.deposit)}</dd></div><div><dt>Rest, on delivery</dt><dd id="rest">${money(p.rest)}</dd></div></dl>${data.mail.on && o.email ? '<label class="check" id="tell" hidden><input type="checkbox" name="tell"> Email the customer about this step</label>' : ''}<div class="pub"><button type="button" class="button-link delete" data-act="del">Delete</button><button class="button button-primary">Update</button></div></div></section>
    <section class="postbox"><h2>Customer</h2><div class="inside"><p><b>${esc(o.name)}</b>${o.city ? `<br>${esc(o.city)}` : ''}${o.phone ? `<br><a href="tel:${esc(o.phone.replace(/[^\d+]/g, ''))}">${esc(o.phone)}</a>` : ''}</p><label class="stack">Email<input name="email" type="email" maxlength="120" value="${esc(o.email)}"></label><label class="stack" style="margin-top:10px">Delivery address<textarea name="address" rows="2" maxlength="200">${esc(o.address)}</textarea></label>${o.note ? `<p class="lead-msg">${esc(o.note)}</p>` : ''}<p class="muted">${esc(o.from)}, ${when(o.date)}<br>Language: ${o.lang === 'fr' ? 'French' : 'English'}</p></div></section>
    ${o.mails?.length ? `<section class="postbox"><h2>Emails</h2><div class="inside">${o.mails.map(m => `<p class="muted">${when(m.date)}: ${LETTER[m.kind] || esc(m.kind)}${m.ok ? '' : `<br><b>Not sent.</b> ${esc(m.error)}`}</p>`).join('')}</div></section>` : ''}
    ${o.history?.length ? `<section class="postbox"><h2>History</h2><div class="inside">${o.history.map(h => `<p class="muted">${when(h.date)}: ${ORDER[h.from]} to ${ORDER[h.to]}</p>`).join('')}</div></section>` : ''}</div></div></form>`,
    after() {
      const f = $('#o'); changed(f); const link = $('#wa'); if (link) { const set = () => { link.href = `https://wa.me/${num}?text=${encodeURIComponent($('#msg').value)}`; }; set(); $('#msg').addEventListener('input', e => { e.stopPropagation(); set(); }); }
      f.total.addEventListener('input', () => { const x = pay({ ...o, total: +f.total.value.replace(/[^\d]/g, '') }); $('#dep').textContent = money(x.deposit); $('#rest').textContent = money(x.rest); });
      f.onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { const d = await api('orders', { ref: o.ref, status: f.status.value, address: f.address.value, email: f.email.value, notes: f.notes.value, total: +f.total.value.replace(/[^\d]/g, ''), tell: !!f.tell?.checked && f.status.value !== o.status }); say(d.mail?.ok === false ? 'error' : 'success', d.mail ? d.mail.ok ? 'Order updated. The customer has been emailed.' : `Order updated, but the email was not sent. ${d.mail.error}` : 'Order updated.'); go('#/order/' + o.ref); }); };
      if (f.tell) f.status.addEventListener('change', () => { const on = f.status.value !== o.status && f.status.value !== 'new'; $('#tell').hidden = !on; f.tell.checked = on && data.mail.client; });
      const w = $('[data-act=write]'); if (w) w.onclick = () => run(w, async () => { if (await ask(`Send this message to ${o.email}?`, 'Send')) { try { await api('orders', { action: 'write', ref: o.ref, text: $('#msg').value }); say('success', 'Email sent.'); } catch (x) { if (x.message === 'login') throw x; say('error', x.message); } if (dirty) { notice(); return; } go('#/order/' + o.ref); } });
      $('[data-act=del]').onclick = e => run(e.target, async () => { if (await ask(`Delete order ${o.ref} for good?`)) { await api('orders', { action: 'delete', ref: o.ref }); say('success', 'Order deleted.'); go('#/orders'); } });
    } };
}
function newOrder() {
  const list = data.watches.filter(w => w.stock === 'available');
  return { title: 'Add an order', html: `${head('Add an order')}<p class="description">For a sale made on Instagram, by phone or in person. The watch is reserved at once, and the order waits for the deposit.</p><form id="n" class="postbox" style="max-width:620px;margin-top:14px"><div class="inside stack"><div class="fields"><label>Customer’s name<input name="name" type="text" required></label><label>Phone<input name="phone" type="tel"></label><label>Email<input name="email" type="email" maxlength="120"></label><label>City<input name="city" type="text"></label><label>Delivery address<input name="address" type="text" maxlength="200"></label><label>Sold through<select name="from"><option>Instagram</option><option>WhatsApp</option><option>Phone</option><option>In person</option></select></label></div><label>Language<select name="lang"><option value="fr">French</option><option value="en">English</option></select></label><div class="stack" role="group" aria-label="Watches">${list.map(w => `<label class="check"><input type="checkbox" name="w" value="${esc(w.id)}"> ${esc(plain(w))}, ${money(w.price)}</label>`).join('') || 'No watch is available.'}</div><p><button class="button button-primary">Save order</button></p></div></form>`,
    after() { const f = $('#n'); changed(f); f.onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { const d = await api('orders', { action: 'create', name: f.name.value, phone: f.phone.value, email: f.email.value, city: f.city.value, address: f.address.value, from: f.from.value, lang: f.lang.value, ids: $$('[name=w]:checked', f).map(c => c.value) }); say('success', 'Order saved.'); go('#/order/' + d.ref); }); }; } };
}
function customers() {
  const m = new Map(); for (const o of data.orders) { const k = wa(o.phone) || o.name.toLowerCase(), c = m.get(k) || { name: o.name, phone: o.phone, city: o.city, n: 0, spent: 0, last: o.date, ref: o.ref }; c.n++; if (o.status === 'done') c.spent += o.total; m.set(k, c); }
  const list = [...m.values()].sort((a, b) => b.spent - a.spent || b.n - a.n);
  return { title: 'Customers', html: `${head('Customers', list.length ? exportBtn : '')}${list.length ? `<div class="wide-table"><table class="list-table"><thead><tr><th>Name</th><th>Phone</th><th>Orders</th><th>Bought</th><th class="hide-sm">Last order</th></tr></thead><tbody>${list.map(c => `<tr><td><b>${esc(c.name)}</b>${c.city ? `<br><span class="muted">${esc(c.city)}</span>` : ''}</td><td>${wa(c.phone) ? `<a href="https://wa.me/${wa(c.phone)}" target="_blank" rel="noopener">${esc(c.phone)}</a>` : esc(c.phone)}</td><td>${c.n}</td><td>${money(c.spent)}</td><td class="hide-sm"><a href="#/order/${esc(c.ref)}">${when(c.last)}</a></td></tr>`).join('')}</tbody></table></div>` : '<p>Your customers appear here after their first order.</p>'}`,
    after() { const b = $('[data-act=csv]'); if (b) b.onclick = () => csv('customers.csv', [['Name', 'Phone', 'City', 'Orders', 'Bought'], ...list.map(c => [c.name, c.phone, c.city, c.n, c.spent])]); } };
}

// ---------- photos ----------
async function photos() {
  const [P, A] = await Promise.all([api('photos').then(d => d.photos), api('posts').then(d => d.posts)]), used = u => data.watches.filter(w => w.photos.includes(u)), told = u => A.filter(a => a.cover === u || a.body.includes(u));
  return { title: 'Photos', html: `${head('Photos')}${zone}<p class="muted">${P.length} ${P.length === 1 ? 'photo' : 'photos'}, ${(P.reduce((a, p) => a + p.size, 0) / 1e6).toFixed(1)} MB. They are made smaller when you upload them, so the store stays fast.</p><div class="photo-grid">${P.map(p => `<figure><img src="${esc(p.url)}" alt="${esc(p.name)}" loading="lazy"><figcaption><span style="padding:6px 8px">${used(p.url).length ? esc(plain(used(p.url)[0])) : told(p.url).length ? 'In the blog' : 'Not used'}</span><button data-id="${esc(p.id)}" data-url="${esc(p.url)}">Delete</button></figcaption></figure>`).join('')}</div>`,
    after() {
      let n = 0; dropzone($('.drop'), async () => { n++; clearTimeout(photos.t); photos.t = setTimeout(() => { say('success', `${n} uploaded. Choose them for a watch in its editor.`); if (route().name === 'photos') render(); }, 900); });
      $$('[data-id]').forEach(b => { b.onclick = () => run(b, async () => { const u = used(b.dataset.url), a = told(b.dataset.url)[0]; if (a) throw new Error(`This photo is in the article “${a.title}”. Take it out there first.`); if (!(await ask(u.length ? `This photo is used by ${u.map(plain).join(', ')}. Delete it everywhere?` : 'Delete this photo for good?'))) return; for (const w of u) await api('watches', { ...w, photos: w.photos.filter(x => x !== b.dataset.url) }); await api('photos', { action: 'delete', id: b.dataset.id }); say('success', 'Photo deleted.'); render(); }); });
    } };
}

// ---------- blog ----------
let posts = [];
async function blog(r) {
  posts = (await api('posts')).posts; const f = r.q.get('show') || '', n = k => posts.filter(p => p.status === k).length, rows = posts.filter(p => !f || p.status === f);
  return { title: 'Blog', html: `${head('Blog', `<a class="page-title-action" href="#/post/new">Add new article</a>${window.zmaneDemo ? '' : '<a class="page-title-action" href="/blog/" target="_blank" rel="noopener">View the blog</a>'}`)}<ul class="subsubsub" style="margin-bottom:12px"><li><a href="#/blog" class="${f ? '' : 'current'}">All <span class="count">(${posts.length})</span></a></li><li><a href="#/blog?show=publish" class="${f === 'publish' ? 'current' : ''}">Published <span class="count">(${n('publish')})</span></a></li><li><a href="#/blog?show=draft" class="${f === 'draft' ? 'current' : ''}">Drafts <span class="count">(${n('draft')})</span></a></li></ul>
    <div class="wide-table"><table class="list-table"><thead><tr><th class="cover-col hide-sm"></th><th>Article</th><th class="hide-sm">Language</th><th class="hide-sm">Words</th><th>Status</th><th class="date-col hide-sm">Date</th></tr></thead><tbody>${rows.length ? rows.map(p => `<tr><td class="hide-sm">${p.cover ? `<img class="cover-pic" src="${esc(p.cover)}" alt="" loading="lazy">` : ''}</td><td><a class="row-title" href="#/post/${esc(p.id)}">${esc(p.title)}</a><div class="row-actions"><span><a href="#/post/${esc(p.id)}">Edit</a></span>${p.status === 'publish' && !window.zmaneDemo ? `<span><a href="/blog/${esc(p.slug)}" target="_blank" rel="noopener">View</a></span>` : ''}<span class="delete"><button data-del="${esc(p.id)}">Delete</button></span></div></td><td class="hide-sm">${p.lang === 'fr' ? 'French' : 'English'}</td><td class="hide-sm">${article(p.body, p.lang).words}</td><td>${pill(p.status, p.status === 'publish' ? 'Published' : 'Draft')}</td><td class="date-col hide-sm">${when(p.updated || p.date)}</td></tr>`).join('') : '<tr class="empty"><td colspan="6">No articles here.</td></tr>'}</tbody></table></div>`,
    after() { $$('[data-del]').forEach(b => { b.onclick = () => run(b, async () => { const p = posts.find(x => x.id === b.dataset.del); if (await ask(`Delete “${p.title}” for good?`)) { await api('posts', { action: 'delete', id: p.id }); say('success', 'Article deleted.'); render(); } }); }); } };
}
// what helps an article in Google, checked while the owner writes
function seo(p) {
  const a = article(p.body, p.lang), t = (p.seoTitle || p.title).length, d = p.description.length, ok = (test, good, bad) => [test ? 'ok' : 'warn', test ? good : bad];
  return [ok(t >= 30 && t <= 60, `Title: ${t} characters, good length.`, `Title: ${t} characters. Aim for 30 to 60, or write a shorter one for Google.`), ok(d >= 110 && d <= 160, `Description: ${d} characters, good length.`, `Description: ${d} characters. Aim for 110 to 160.`), ok(a.words >= 600, `${a.words} words.`, `${a.words} words. Articles of 600 words or more usually answer better.`), ok(a.toc.length >= 3, `${a.toc.length} headings.`, 'Add at least three headings, so people can scan the page.'), ok(/\]\(\/blog\//.test(p.body), 'Links to another article.', 'Add a link to another article of the blog.'), ok(/\]\(\/#/.test(p.body), 'Links to the store.', 'Add a link to the collection: [our watches](/#collection)'), ok(p.cover && p.alt, 'Main photo with a description.', p.cover ? 'Describe the main photo in a few words.' : 'Add a main photo.')];
}
async function post(r) {
  posts = (await api('posts')).posts; const fresh = r.id === 'new', p = fresh ? { slug: '', lang: 'fr', title: '', seoTitle: '', description: '', cover: '', alt: '', body: '', status: 'draft' } : posts.find(x => x.id === r.id);
  if (!p) return { title: 'Not found', html: head('This article no longer exists', '<a class="page-title-action" href="#/blog">All articles</a>') };
  let cover = p.cover; const tool = (k, l, t) => `<button type="button" class="button" data-tool="${k}" title="${t}" aria-label="${t}">${l}</button>`;
  return { title: fresh ? 'Add new article' : p.title, html: `${head(fresh ? 'Add new article' : 'Edit article', `${fresh ? '' : '<a class="page-title-action" href="#/post/new">Add new article</a>'}${p.status === 'publish' && !window.zmaneDemo ? `<a class="page-title-action" href="/blog/${esc(p.slug)}" target="_blank" rel="noopener">View article</a>` : ''}`)}<form id="p" novalidate><div class="edit-cols"><div>
    <input class="title-input" type="text" name="title" value="${esc(p.title)}" placeholder="Title of the article" aria-label="Title of the article" maxlength="140">
    <div class="editor"><div class="editor-tools">${tool('h2', 'Heading', 'Heading')}${tool('h3', 'Small heading', 'Small heading')}${tool('b', '<b>B</b>', 'Bold')}${tool('i', '<i>I</i>', 'Italic')}${tool('ul', 'List', 'List')}${tool('ol', '1. List', 'Numbered list')}${tool('quote', 'Quote', 'Quote')}${tool('link', 'Link', 'Link')}${tool('photo', 'Photo', 'Add a photo')}<input type="file" id="inphoto" accept="image/*" hidden><button type="button" class="button" id="view" style="margin-left:auto">Preview</button></div><textarea name="body" aria-label="Text of the article" maxlength="60000" placeholder="Write here. Select words and press a button above to format them.">${esc(p.body)}</textarea><div class="article-view" hidden></div><div class="editor-status"><span id="count"></span><span>Caption: a line between *stars*, right under a photo</span></div></div>
    <section class="postbox"><h2>In Google</h2><div class="inside stack"><div class="serp"><div class="serp-url"></div><div class="serp-title"></div><div class="serp-desc"></div></div><label>Short description<textarea name="description" rows="2" maxlength="220">${esc(p.description)}</textarea></label><label>Title for Google, if you want a shorter one<input name="seoTitle" type="text" value="${esc(p.seoTitle)}" maxlength="80"></label><label>Web address<input name="slug" type="text" value="${esc(p.slug)}" maxlength="80" placeholder="made from the title"></label><p class="description">If you change the address of a published article, the old one keeps working.</p></div></section>
  </div><div>
    <section class="postbox"><h2>Publish</h2><div class="inside stack"><label>Status<select name="status">${opts({ publish: 'Published', draft: 'Draft' }, p.status)}</select></label><label>Language<select name="lang">${opts({ fr: 'French', en: 'English' }, p.lang)}</select></label>${fresh ? '' : `<p class="muted">${p.status === 'publish' ? 'Published' : 'Saved'} ${when(p.date)}</p>`}<div class="pub">${fresh ? '<span></span>' : '<button type="button" class="button-link delete" data-act="del">Delete</button>'}<span>${fresh ? '<button class="button" value="draft">Save draft</button> <button class="button button-primary" value="publish">Publish</button>' : '<button class="button button-primary">Update</button>'}</span></div></div></section>
    <section class="postbox"><h2>Main photo</h2><div class="inside stack"><div id="cover"></div>${zone.replace(' multiple', '').replace('Drop photos here', 'Drop a wide photo here').replace('Choose photos', 'Choose a photo')}<label>What the photo shows<input name="alt" type="text" value="${esc(p.alt)}" maxlength="160"></label></div></section>
    <section class="postbox"><h2>Checks for Google</h2><div class="inside"><ul class="seo-list"></ul></div></section>
  </div></div></form>`,
    after() {
      const f = $('#p'), box = f.body, view = $('.article-view'); changed(f);
      const read = () => ({ id: fresh ? undefined : p.id, title: f.title.value.trim(), body: box.value, description: f.description.value.trim(), seoTitle: f.seoTitle.value.trim(), slug: f.slug.value.trim(), status: f.status.value, lang: f.lang.value, cover, alt: f.alt.value.trim() });
      const show = () => { const x = read(), a = article(x.body, x.lang), t = x.seoTitle || x.title; $('.serp-url').textContent = `${location.host} › blog › ${slug(x.slug || x.title)}`; $('.serp-title').textContent = !t ? 'Title of the article' : t.length > 48 ? t : `${t} | ${data.settings.name}`; $('.serp-desc').textContent = x.description || 'The short description appears here.'; $('#count').textContent = `${a.words} words, ${a.minutes} min to read`; $('.seo-list').innerHTML = seo(x).map(([k, m]) => `<li class="${k}">${esc(m)}</li>`).join(''); };
      const drawCover = () => { $('#cover').innerHTML = cover ? `<img src="${esc(cover)}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;display:block"><button type="button" class="button-link delete">Remove</button>` : ''; const b = $('#cover button'); if (b) b.onclick = () => { cover = ''; dirty = true; drawCover(); show(); }; };
      drawCover(); show(); f.addEventListener('input', show); dropzone($('.drop'), u => { cover = u; dirty = true; drawCover(); show(); });
      const put = (text, from, to) => { box.focus(); box.setRangeText(text, from ?? box.selectionStart, to ?? box.selectionEnd, 'end'); box.dispatchEvent(new Event('input', { bubbles: true })); };
      const lines = fn => { const v = box.value, a = v.lastIndexOf('\n', box.selectionStart - 1) + 1, e = v.indexOf('\n', box.selectionEnd), z = e < 0 ? v.length : e; put(v.slice(a, z).split('\n').map((l, i) => fn(l.replace(/^(#{2,3}|[-*]|\d+\.|>)\s+/, ''), i)).join('\n'), a, z); };
      const wrap = m => { const s = box.selectionStart, t = box.value.slice(s, box.selectionEnd) || 'text'; put(m + t + m); box.setSelectionRange(s + m.length, s + m.length + t.length); };
      const T = { h2: () => lines(l => '## ' + l), h3: () => lines(l => '### ' + l), ul: () => lines(l => '- ' + l), ol: () => lines((l, i) => `${i + 1}. ${l}`), quote: () => lines(l => '> ' + l), b: () => wrap('**'), i: () => wrap('*'), photo: () => $('#inphoto').click(),
        link: () => { const a = box.selectionStart, z = box.selectionEnd, t = box.value.slice(a, z), d = document.createElement('dialog'); d.className = 'ask'; d.innerHTML = `<form method="dialog" class="stack"><label>Words to click<input name="t" type="text" value="${esc(t)}" required></label><label>Go to<select name="u"><option value="/#collection">The collection</option>${posts.filter(x => x.id !== p.id && x.status === 'publish').map(x => `<option value="/blog/${esc(x.slug)}">Article: ${esc(x.title)}</option>`).join('')}<option value="">Another website</option></select></label><label hidden>Address<input name="o" type="url" placeholder="https://"></label><div><button class="button" type="button">Cancel</button><button class="button button-primary" value="y">Add link</button></div></form>`;
          const g = $('form', d); g.u.onchange = () => { g.o.closest('label').hidden = !!g.u.value; g.o.required = !g.u.value; }; $('button[type=button]', d).onclick = () => d.close(''); d.onclose = () => { if (d.returnValue === 'y') put(`[${g.t.value}](${g.u.value || g.o.value})`, a, z); d.remove(); }; document.body.append(d); d.showModal(); } };
      $$('[data-tool]').forEach(b => { b.onclick = () => T[b.dataset.tool](); });
      $('#inphoto').onchange = e => { const x = e.target.files[0]; e.target.value = ''; if (x) run($('[data-tool=photo]'), async () => { const u = await upload(x); put(`\n\n![${x.name.replace(/\.\w+$/, '').replace(/[[\]()_-]+/g, ' ').trim()}](${u})\n\n`, box.selectionEnd, box.selectionEnd); }); };
      $('#view').onclick = () => { const on = view.hidden; if (on) view.innerHTML = article(box.value, f.lang.value).html || '<p>Nothing to show yet.</p>'; view.hidden = !on; box.hidden = on; $$('[data-tool]').forEach(b => { b.disabled = on; }); $('#view').textContent = on ? 'Write' : 'Preview'; };
      view.onclick = e => { if (e.target.closest('a')) e.preventDefault(); };
      f.onsubmit = e => { e.preventDefault(); const b = e.submitter; run(b, async () => { const x = read(); if (b?.value) x.status = b.value; const d = await api('posts', x); say('success', x.status === 'publish' ? 'The article is live on the blog.' : 'Draft saved. Visitors cannot see it.'); go('#/post/' + d.id); }); };
      $('[data-act=del]')?.addEventListener('click', e => run(e.target, async () => { if (await ask(`Delete “${p.title}” for good?`)) { await api('posts', { action: 'delete', id: p.id }); say('success', 'Article deleted.'); go('#/blog'); } }));
    } };
}

// ---------- tracking ----------
async function tracking() {
  const t = (await api('track')).track, row = (k, l, ph, d) => `<tr><th><label for="t-${k}">${l}</label><br>${pill(t[k] ? 'done' : 'draft', t[k] ? 'On' : 'Off')}</th><td><textarea id="t-${k}" name="${k}" rows="1" class="regular-text" spellcheck="false" autocapitalize="off" placeholder="${ph}">${esc(t[k])}</textarea><p class="description">${d}</p></td></tr>`;
  return { title: 'Tracking', html: `${head('Tracking')}<p class="description" style="max-width:860px">Connect your ad and statistics accounts. Paste the number, or the whole code they give you: we keep only the number. Empty a field to switch it off.</p><section class="postbox"><h2>Your accounts</h2><div class="inside"><form id="t"><table class="form-table"><tbody>
    ${row('meta', 'Meta pixel', '123456789012345', 'Facebook and Instagram ads. In Meta Events Manager: Data sources, your pixel, Settings, Pixel ID.')}
    ${row('google', 'Google tag', 'G-XXXXXXXXXX', 'Google Analytics or Google Ads. In Analytics: Admin, Data streams, your website, Measurement ID.')}
    ${row('ads', 'Google Ads conversion', 'AW-123456789/AbCdEfGhIjK', 'Only if you run Google Ads. In Google Ads: Goals, Conversions, your purchase action, Tag setup. It is the text after send_to.')}
    ${row('tiktok', 'TikTok pixel', 'CXXXXXXXXXXXXXXXXXXX', 'In TikTok Ads Manager: Tools, Events, your web pixel. It is the code after the name.')}
    </tbody></table><p><button class="button button-primary">Save</button></p></form></div></section>
    <section class="postbox"><h2>What is counted</h2><div class="inside"><table class="list-table"><thead><tr><th>In the store</th><th>Meta and TikTok</th><th>Google</th></tr></thead><tbody>${[['A page is opened', 'PageView', 'page_view'], ['A watch is looked at', 'ViewContent', 'view_item'], ['Added to the bag', 'AddToCart', 'add_to_cart'], ['The order form is started', 'InitiateCheckout', 'begin_checkout'], ['An order is sent', 'Purchase', 'purchase'], ['WhatsApp is tapped', 'Contact', 'whatsapp_click']].map(x => `<tr>${x.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="description">An order is counted when the customer sends it, before the deposit is paid. Cancelled orders are not taken back.</p></div></section>
    <section class="postbox"><h2>Good to know</h2><div class="inside"><p>Visitors see a question about cookies as soon as one account is connected. Nothing is counted for those who refuse or do not answer, so these numbers are lower than reality. Your orders here are always complete.</p><p>Names, phone numbers and addresses are never sent. Orders you add by hand are not counted.</p></div></section>`,
    after() { const f = $('#t'); changed(f); f.onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('track', Object.fromEntries(new FormData(f))); say('success', 'Saved. It works in the store and on the blog from now on.'); go('#/tracking'); }); }; } };
}

// ---------- site text and settings ----------
const LINES = { heroA: 'Opening, first line', heroB: 'Opening, second line', heroC: 'Opening, what you sell', heroGo: 'Opening, button', wall: 'Name of the collection', wallSub: 'Line under it', careT: 'Checks, title', careP: 'Checks, introduction', faqT: 'Questions, title', foot: 'Bottom of the page' };
function texts() {
  const val = (l, k) => data.text[l]?.[k] ?? TEXT[l][k];
  const pairs = (l, k, a, b) => `<h3>${a}</h3>${[...val(l, k), ...(k === 'faq' ? [['', '']] : [])].map((p, i) => `<div class="pair" data-pair="${k}"><input type="text" value="${esc(p[0])}" aria-label="${b} ${i + 1}, title" placeholder="${b}"><textarea rows="2" aria-label="${b} ${i + 1}, text">${esc(p[1])}</textarea></div>`).join('')}`;
  return { title: 'Site text', html: `${head('Site text')}<form id="t" style="max-width:860px"><div class="ed-langs"><button type="button" class="on" data-l="en">English</button><button type="button" data-l="fr">Français</button></div>${['en', 'fr'].map(l => `<section class="postbox" data-tab="${l}" lang="${l}"${l === 'en' ? '' : ' hidden'}><div class="inside stack">${Object.entries(LINES).map(([k, n]) => `<label>${n}<textarea rows="${TEXT[l][k].length > 80 ? 3 : 1}" data-k="${k}" maxlength="600">${esc(val(l, k))}</textarea></label>`).join('')}${pairs(l, 'checks', 'What you check on every watch', 'Check')}${pairs(l, 'faq', 'Questions and answers', 'Question')}</div></section>`).join('')}<p class="description">Empty a field to get its first text back. Only promise checks that you really do.</p><p><button class="button button-primary button-large">Save texts</button></p></form>`,
    after() {
      const f = $('#t'); changed(f); $$('[data-l]').forEach(b => { b.onclick = () => { $$('[data-l]').forEach(x => x.classList.toggle('on', x === b)); $$('[data-tab]').forEach(x => { x.hidden = x.dataset.tab !== b.dataset.l; }); }; });
      f.onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { const text = {}; for (const l of ['en', 'fr']) { const box = $(`[data-tab=${l}]`), two = k => $$(`[data-pair=${k}]`, box).map(p => [$('input', p).value, $('textarea', p).value]); text[l] = { ...Object.fromEntries($$('[data-k]', box).map(x => [x.dataset.k, x.value])), checks: two('checks'), faq: two('faq') }; } await api('settings', { text }); say('success', 'Texts saved. They are live in the store.'); go('#/texts'); }); };
    } };
}
function settings() {
  const s = data.settings, mail = data.mail, row = (n, l, v, x = '', d = '') => `<tr><th><label for="s-${n}">${l}</label></th><td><input id="s-${n}" name="${n}" class="regular-text" value="${esc(v)}" ${x || 'type="text"'}>${d ? `<p class="description">${d}</p>` : ''}</td></tr>`;
  return { title: 'Settings', html: `${head('Settings')}<section class="postbox"><h2>Store</h2><div class="inside"><form id="s"><table class="form-table"><tbody>${row('name', 'Name of the store', s.name)}${row('whatsapp', 'WhatsApp shown in the store', s.whatsapp, 'type="tel"', 'For questions only: orders come to this dashboard. Use the country code, for example 212600000000.')}${row('deposit', 'Deposit, in %', s.deposit, 'type="number" min="1" max="90" required', 'If you change it, also change the answer “How do I pay?” in <a href="#/texts">Site text</a>. Orders already placed keep their deposit.')}<tr><th><label for="s-bank">Bank details</label></th><td><textarea id="s-bank" name="bank" class="regular-text" rows="4" maxlength="400" placeholder="Bank, name of the account, RIB">${esc(s.bank)}</textarea><p class="description">Added to your message to the customer. Never shown in the store.</p></td></tr>${row('currency', 'Currency', s.currency, 'type="text" maxlength="5"', 'Shown after every price. It does not convert prices.')}${row('instagram', 'Instagram link', s.instagram, 'type="url" placeholder="https://www.instagram.com/yourstore/"')}</tbody></table><p><button class="button button-primary">Save settings</button></p></form></div></section>
    <section class="postbox"><h2>Emails</h2><div class="inside">${mail.key ? `<form id="mail"><table class="form-table"><tbody>${row('to', 'Your email', mail.to, 'type="email" maxlength="120" autocomplete="email"', 'Each new order is sent here. Never shown in the store. Leave it empty to stop all emails.')}<tr><th>Customers</th><td><label class="check"><input type="checkbox" name="client"${mail.client ? ' checked' : ''}> Email customers too</label><p class="description">The order form then asks for an email, and the customer may leave it empty. They receive a confirmation, then a message at each step of the order.</p></td></tr></tbody></table><p><button class="button button-primary">Save emails</button>${mail.on ? ' <button type="button" class="button" data-act="test">Send me a test</button>' : ''}</p></form><p class="description">Emails leave from ${esc(mail.from)}.</p>` : `<p>Not connected yet. Once it is, you get an email for each new order, and customers get one at each step.</p><p class="description">In Cloudflare, open this Worker, then Settings, Variables and Secrets, and add a secret named BREVO_KEY with your Brevo API key. Never write the key here or in a chat.</p>`}</div></section>
    <section class="postbox"><h2>Your login</h2><div class="inside"><p>${data.me.usesSecret ? 'You are using the password saved in Cloudflare. Set your own here.' : `Password last changed on ${when(data.me.changed)}.`} Changing it logs out every device.</p><form id="pw"><table class="form-table"><tbody>${row('user', 'Username', data.me.user, 'type="text" autocomplete="username" required')}${row('current', 'Current password', '', 'type="password" autocomplete="current-password" required')}${row('password', 'New password', '', 'type="password" autocomplete="new-password" minlength="10" required', 'At least 10 characters.')}</tbody></table><p><button class="button button-primary">Change password</button></p></form></div></section>`,
    after() {
      const f = $('#s'), p = $('#pw'); changed(f);
      f.onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('settings', { settings: Object.fromEntries(new FormData(f)) }); say('success', 'Settings saved.'); go('#/settings'); }); };
      const m = $('#mail'), t = $('[data-act=test]'); if (m) { changed(m); m.onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('mail', { to: m.to.value, client: m.client.checked }); say('success', m.to.value.trim() ? 'Emails saved.' : 'Emails are off.'); go('#/settings'); }); }; }
      if (t) t.onclick = () => run(t, async () => { await api('mail', { action: 'test' }); say('success', `Two emails are on their way to ${mail.to}: the notice you get, and the one a customer gets.`); notice(); });
      p.onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('password', Object.fromEntries(new FormData(p))); location.href = '/admin/login?out=1'; }); };
    } };
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'menu') document.body.classList.toggle('menu-open');
  if (b.dataset.act === 'dismiss') b.closest('.notice').remove();
  if (b.dataset.act === 'samples') run(b, async () => { const ids = data.watches.filter(w => w.sample).map(w => w.id); if (await ask(`Remove the ${ids.length} sample watches?`, 'Remove')) { await api('watches', { action: 'delete', ids }); say('success', 'The samples are gone. Add your first real watch.'); render(); } });
});
addEventListener('hashchange', render);
// new orders appear by themselves while the dashboard is open
if (!window.zmaneDemo) setInterval(async () => {
  if (!data.me) return;
  const known = new Set(data.orders.map(o => o.ref)), d = await fetch('/admin/api/orders').then(r => r.ok ? r.json() : null).catch(() => null), fresh = d?.orders.filter(o => o.status === 'new' && !known.has(o.ref)) || [];
  if (!fresh.length) return;
  data.orders = d.orders; badge(); say('success', fresh.length === 1 ? `New order from ${fresh[0].name}: ${list(fresh[0])}.` : `${fresh.length} new orders.`);
  if (!dirty && ['dashboard', 'orders'].includes(route().name)) render(); else notice();
}, 45000);
render();
