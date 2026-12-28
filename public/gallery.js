// the photos of one watch: a bright studio panel to swipe through, and a full-screen view with zoom
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], ZOOM = 2.3;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const at = s => Math.round(s.scrollLeft / s.clientWidth) || 0, to = (s, n, jump) => s.scrollTo({ left: n * s.clientWidth, behavior: jump || calm() ? 'auto' : 'smooth' });
function mark(box, n) {
  $$('[data-shot]', box).forEach((b, i) => i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  const c = $('.count b', box), last = $('.shots', box).children.length - 1; if (c) c.textContent = n + 1;
  $$('[data-turn]', box).forEach(b => { b.disabled = b.dataset.turn < 0 ? n <= 0 : n >= last; });
}
// a photo with a plain edge melts into a panel of the same colour; any other photo fills the panel
function blend(img) {
  const p = img.parentElement;
  try {
    const W = 20, H = 25, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, edge = []; for (let r = 0; r < H; r++) for (const k of [0, W - 1]) { const i = (r * W + k) * 4; edge.push([d[i], d[i + 1], d[i + 2]]); }
    const mid = [0, 1, 2].map(k => edge.map(e => e[k]).sort((a, b) => a - b)[edge.length >> 1]);
    if (edge.filter(e => Math.max(...e.map((v, k) => Math.abs(v - mid[k]))) < 14).length > edge.length * .85) { p.style.setProperty('--tone', `rgb(${mid})`); p.classList.add('plain'); }
  } catch { /* the photo then simply fills the panel */ }
  p.classList.add('in');
}
function start(box) {
  const s = $('.shots', box); mark(box, 0);
  $$('.shots img', box).forEach(i => i.complete && i.naturalWidth ? blend(i) : i.addEventListener('load', () => blend(i), { once: true }));
  s.addEventListener('scroll', () => mark(box, at(s)), { passive: true });
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.turn) to(s, at(s) + +b.dataset.turn); else if (b.dataset.shot) to(s, +b.dataset.shot); });
}
let viewer = null;
function view(box, n, words) {
  const d = document.createElement('dialog'); if (!d.showModal || viewer) return; viewer = d; d.className = 'viewer'; d.setAttribute('aria-label', words.zoom);
  const pics = $$('.shots img', box);
  d.innerHTML = `<div class="shots"></div><div class="tools">${$('.count', box)?.outerHTML || '<span></span>'}<button type="button" data-shut>${words.shut}</button></div>${$('.arrows', box)?.outerHTML || ''}`;
  const s = $('.shots', d), out = () => $$('.zoomed', d).forEach(v => v.classList.remove('zoomed'));
  pics.forEach(p => {
    const v = document.createElement('div'), i = new Image(); v.className = 'shot'; i.alt = p.alt; i.draggable = false; i.src = p.getAttribute('src'); v.append(i); s.append(v);
    const follow = e => { const r = v.getBoundingClientRect(); v.scrollLeft = (e.clientX - r.left) / r.width * (v.scrollWidth - v.clientWidth); v.scrollTop = (e.clientY - r.top) / r.height * (v.scrollHeight - v.clientHeight); };
    let mouse = false; v.addEventListener('pointerdown', e => { mouse = e.pointerType === 'mouse'; });
    v.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && v.classList.contains('zoomed')) follow(e); });
    v.addEventListener('click', e => {
      if (v.classList.contains('zoomed')) return out(); if (e.target !== i) return d.close();
      const a = i.getBoundingClientRect(), px = (e.clientX - a.left) / a.width, py = (e.clientY - a.top) / a.height; v.classList.add('zoomed');
      if (mouse) follow(e); else { v.scrollLeft = px * i.offsetWidth - v.clientWidth / 2; v.scrollTop = py * i.offsetHeight - v.clientHeight / 2; }
      if (!calm() && i.animate) { i.style.transformOrigin = `${px * 100}% ${py * 100}%`; i.animate([{ transform: `scale(${1 / ZOOM})` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' }); }
    });
  });
  document.body.append(d); d.showModal(); start(d); to(s, n, true); $('[data-shut]', d).focus();
  s.addEventListener('scroll', () => { const k = at(s); [...s.children].forEach((v, i) => { if (i !== k) v.classList.remove('zoomed'); }); }, { passive: true });
  $('[data-shut]', d).onclick = () => d.close();
  d.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); out(); to(s, at(s) + k); } });
  d.addEventListener('close', () => { const k = +$('.count b', d)?.textContent - 1 || 0; viewer = null; d.remove(); const m = $('.shots', box); if (m.isConnected) { to(m, k, true); m.children[k]?.focus({ preventScroll: true }); } });
}
export function openGallery(words) {
  if (viewer) viewer.close();
  const box = $('.gallery'); if (!box) return; start(box);
  box.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) view(box, b.dataset.view === 'now' ? at($('.shots', box)) : +b.dataset.view, words); });
}
addEventListener('keydown', e => {
  const s = $('.gallery .shots'), k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!s || !k || !s.offsetParent || $('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || scrollY > innerHeight * .6) return;
  e.preventDefault(); to(s, at(s) + k);
});
