// Builds a detailed vintage watch in 3D. One unit = the radius of the case. The face looks towards +z.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const TAU = Math.PI * 2, V2 = (x, y) => new THREE.Vector2(x, y);

// ---------- shapes ----------
// Each pair of points is turned separately, so edges stay crisp. A nested list is a smooth curve.
function turned(profile, seg = 96) {
  const parts = [];
  let prev = null;
  for (const p of profile) {
    if (Array.isArray(p[0])) { parts.push(p); prev = p[p.length - 1]; continue; }
    if (prev) parts.push([prev, p]);
    prev = p;
  }
  const g = mergeGeometries(parts.map(l => new THREE.LatheGeometry(l.map(([r, z]) => V2(r, z)), seg)));
  return g.rotateX(Math.PI / 2);
}
const ring = (ri, ro, z0, z1, c = .02) => turned([[ri, z0 + c], [ri, z1 - c], [ri + c, z1], [ro - c, z1], [ro, z1 - c], [ro, z0 + c], [ro - c, z0], [ri + c, z0], [ri, z0 + c]]);
function solid(shape, depth, bevel = .012, curve = 10) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: curve });
  return g.translate(0, 0, bevel);
}
function box(w, h, d, b = .015) {
  const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  return solid(s, d, b);
}
function poly(pts) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; }
function gear(r, teeth, depth, { tooth = .035, spokes = 0, hole = .03 } = {}) {
  const pts = [];
  for (let i = 0; i < teeth; i++) for (const [k, q] of [[0, 0], [.3, 1], [.55, 1], [.85, 0]]) {
    const a = (i + k) / teeth * TAU, R = r + (q ? tooth : 0);
    pts.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  const s = poly(pts), h = new THREE.Path();
  h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h);
  for (let i = 0; i < spokes; i++) {
    const a = i / spokes * TAU + .16, b = (i + 1) / spokes * TAU - .16, w = new THREE.Path();
    w.absarc(0, 0, r * .8, a, b, false); w.absarc(0, 0, r * .28, b - .1, a + .1, true); w.closePath(); s.holes.push(w);
  }
  return solid(s, depth, .006, 12);
}

// ---------- drawn textures ----------
function canvas(n, draw, m = n) { const c = document.createElement('canvas'); c.width = n; c.height = m; draw(c.getContext('2d'), n, m); return c; }
function tex(c, color = true) { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function noise(n, oct, base) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0, f = base; o < oct; o++, f *= 2, amp *= .55) {
    const g = Array.from({ length: f * f }, rnd); sum += amp;
    for (let y = 0; y < n; y++) {
      const v = y / n * f, y0 = v | 0, ty = v - y0, sy = ty * ty * (3 - 2 * ty), a = y0 * f, b = (y0 + 1) % f * f;
      for (let x = 0; x < n; x++) {
        const u = x / n * f, x0 = u | 0, tx = u - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % f;
        out[y * n + x] += amp * ((g[a + x0] * (1 - sx) + g[a + x1] * sx) * (1 - sy) + (g[b + x0] * (1 - sx) + g[b + x1] * sx) * sy);
      }
    }
  }
  return out.map(v => v / sum);
}
export function stoneTexture(n = 512) {
  const a = noise(n, 6, 4), b = noise(n, 5, 9);
  return canvas(n, x => {
    const im = x.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const crack = Math.pow(Math.abs(b[i] - .5) * 2, .45), v = 255 * Math.min(1, Math.max(0, (a[i] - .22) * 1.5 * (.45 + .55 * crack)));
      im.data.set([v, v, v, 255], i * 4);
    }
    x.putImageData(im, 0, 0);
  });
}
let grain; const leather = () => grain ||= (() => { const a = noise(256, 4, 24), t = tex(canvas(256, x => { const im = x.createImageData(256, 256); a.forEach((v, i) => { const k = 255 * Math.min(1, Math.abs(v - .5) * 5); im.data.set([k, k, k, 255], i * 4); }); x.putImageData(im, 0, 0); }), false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 5); return t; })();

const FONT = '"Jost", "Futura", "Century Gothic", sans-serif';
function dialArt(o) {
  return tex(canvas(1024, (x, n) => {
    const c = n / 2; x.translate(c, c);
    x.fillStyle = o.dial; x.fillRect(-c, -c, n, n);
    if (o.sun) { // brushed rays
      const g = x.createConicGradient(.4, 0, 0);
      for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? 'rgba(255,255,255,.26)' : 'rgba(0,0,0,.34)');
      x.fillStyle = g; x.fillRect(-c, -c, n, n);
      x.globalAlpha = .05; for (let i = 0; i < 900; i++) { x.rotate(TAU / 900); x.fillStyle = rnd() > .5 ? '#fff' : '#000'; x.fillRect(0, 0, c, 1.6); } x.globalAlpha = 1;
    }
    let g = x.createRadialGradient(0, 0, c * .35, 0, 0, c); // aged edge
    g.addColorStop(0, 'rgba(60,34,10,0)'); g.addColorStop(1, o.light ? 'rgba(120,72,22,.42)' : 'rgba(0,0,0,.55)');
    x.fillStyle = g; x.fillRect(-c, -c, n, n);
    for (let i = 0; i < (o.light ? 240 : 130); i++) { const a = rnd() * TAU, r = c * Math.sqrt(rnd()); x.fillStyle = `rgba(${o.light ? '105,62,20' : '190,150,95'},${rnd() * .2})`; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, rnd() * 2.6, 0, TAU); x.fill(); }
    const text = (s, px, X, Y, w = 400, sp = '0px') => { x.font = `${w} ${px}px ${FONT}`; x.letterSpacing = sp; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, X, Y); };
    x.fillStyle = x.strokeStyle = o.ink;
    const R = c * .955;
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; x.save(); x.rotate(a); x.fillRect(i % 5 ? -1.4 : -3, -R, i % 5 ? 2.8 : 6, i % 5 ? 20 : 30); x.restore(); }
    if (o.track) { x.lineWidth = 2.4; for (const r of [R, R - 21]) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } }
    if (o.numerals) for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; x.fillStyle = o.lume; text(String(i), 104, Math.sin(a) * c * .73, -Math.cos(a) * c * .73 + 5, 600); if (o.h24) { x.fillStyle = o.ink; text(String(i + 12), 32, Math.sin(a) * c * .53, -Math.cos(a) * c * .53, 500); } }
    x.fillStyle = o.ink;
    if (o.word !== '') text(o.word || 'ZMANE', 46, 0, -c * .4, 500, '9px');
    if (o.line) text(o.line, 23, 0, c * (o.subs === 3 ? .27 : o.subs ? .2 : .4), 400, '4px');
    const sub = (X, Y, r, d) => {
      x.save(); x.translate(X, Y); x.fillStyle = o.sub || 'rgba(0,0,0,.05)'; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 1; for (let q = 6; q < r; q += 5) { x.beginPath(); x.arc(0, 0, q, 0, TAU); x.stroke(); }
      x.fillStyle = x.strokeStyle = o.subInk || o.ink; x.lineWidth = 2; for (let i = 0; i < d * 5; i++) { x.save(); x.rotate(i / d / 5 * TAU); x.fillRect(-1, -r + 5, 2, i % 5 ? 8 : 16); x.restore(); }
      x.restore();
    };
    if (o.subs === 1) sub(0, c * .48, c * .22, 12);
    if (o.subs === 3) { sub(-c * .45, 0, c * .235, 12); sub(c * .45, 0, c * .235, 12); sub(0, c * .47, c * .235, 12); }
    if (o.date) { x.fillStyle = '#efe4c8'; x.fillRect(c * .56, -34, 82, 68); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 5; x.strokeRect(c * .56, -34, 82, 68); x.fillStyle = '#1b1712'; text('26', 46, c * .56 + 41, 3, 500); }
  }));
}
function bezelArt(o) {
  return tex(canvas(1024, (x, n) => {
    const c = n / 2; x.translate(c, c); x.fillStyle = o.insert; x.fillRect(-c, -c, n, n); x.fillStyle = o.insertInk; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `500 58px ${FONT}`;
    for (let i = 0; i < 60; i++) {
      x.save(); x.rotate(i / 60 * TAU); const y = -c * .905;
      if (i === 0) { x.beginPath(); x.moveTo(0, y + 32); x.lineTo(-34, y - 28); x.lineTo(34, y - 28); x.fill(); }
      else if (i % 10 === 0) x.fillText(String(i), 0, y + 4);
      else if (i % 5 === 0) x.fillRect(-7, y - 24, 14, 48); else x.fillRect(-2.5, y - 10, 5, 20);
      x.restore();
    }
  }));
}
let gen, perl, engr;
const geneva = () => gen ||= tex(canvas(512, (x, n) => { for (let i = 0; i < 9; i++) { const g = x.createLinearGradient(i * n / 9, 0, (i + 1) * n / 9, 0); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#a9a9ac'); g.addColorStop(1, '#6d6d72'); x.fillStyle = g; x.fillRect(i * n / 9, 0, n / 9 + 1, n); } }));
const perlage = () => perl ||= tex(canvas(512, (x, n) => { x.fillStyle = '#8f8f94'; x.fillRect(0, 0, n, n); for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) { const X = i * 22 + (j % 2) * 11, Y = j * 22, g = x.createRadialGradient(X - 4, Y - 4, 1, X, Y, 15); g.addColorStop(0, '#f4f4f6'); g.addColorStop(.8, '#8a8a90'); g.addColorStop(1, '#5e5e64'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, 14, 0, TAU); x.fill(); } }));
const engraving = () => engr ||= tex(canvas(1024, (x, n) => {
  const c = n / 2; x.fillStyle = '#d4d4d8'; x.fillRect(0, 0, n, n); x.translate(c, c); x.fillStyle = '#4b4b50'; x.textAlign = 'center'; x.font = `500 44px ${FONT}`;
  [...'MAISON ZMANE · MOUVEMENT MÉCANIQUE · FOND VISSÉ · '].forEach((l, i, a) => { x.save(); x.rotate(i / a.length * TAU); x.fillText(l, 0, -c * .74); x.restore(); });
  x.font = `400 96px ${FONT}`; x.fillText('Zmane', 0, 24);
}));

// ---------- strap and bracelet ----------
const PATH = [[1.08, -.1], [1.4, -.17], [1.78, -.42], [2.02, -.86], [2.06, -1.4], [1.9, -1.95]].map(([y, z]) => new THREE.Vector3(0, y, z));
function strap(o, m, dir) {
  const g = new THREE.Group(), curve = new THREE.CatmullRomCurve3(PATH), N = 44, M = 20, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPointAt(t), d = curve.getTangentAt(t), ny = -d.z, nz = d.y, w = .5 - .1 * t, th = (.085 - .035 * t) * (i === 0 || i === N ? .55 : 1);
    for (let j = 0; j <= M; j++) {
      const a = j / M * TAU, c = Math.cos(a), s = Math.sin(a), X = Math.sign(c) * Math.pow(Math.abs(c), .28) * w, h = Math.sign(s) * Math.pow(Math.abs(s), .5) * th;
      pos.push(X, p.y + ny * h, p.z + nz * h); uv.push(j / M, t);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals();
  g.add(new THREE.Mesh(G, m.strap));
  if (o.stitch) {
    const n = 34, st = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.011, .05, 3, 6), m.thread, n * 2), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) { const t = .05 + i / n * .92, p = curve.getPointAt(t), d = curve.getTangentAt(t), th = .083 - .035 * t; q.setFromUnitVectors(up, d); for (const s of [0, 1]) { const X = (s ? 1 : -1) * (.5 - .1 * t - .075); M4.compose(new THREE.Vector3(X, p.y - d.z * th * .84, p.z + d.y * th * .84), q, new THREE.Vector3(1, 1, 1)); st.setMatrixAt(i * 2 + s, M4); } }
    g.add(st);
  }
  if (dir < 0) g.rotation.z = Math.PI;
  return g;
}
function bracelet(m, dir) {
  const g = new THREE.Group(), curve = new THREE.CatmullRomCurve3(PATH), rows = 17, cols = [[-.42, .2, 0], [-.205, .15, 1], [0, .19, 1], [.205, .15, 1], [.42, .2, 0]];
  const L = curve.getLength() / rows, M4 = new THREE.Matrix4(), X = new THREE.Vector3(1, 0, 0);
  for (const [x, w, inner] of cols) {
    const geo = box(w, L * .95, inner ? .13 : .15, .04).translate(0, 0, -.07), im = new THREE.InstancedMesh(geo, inner ? m.polish : m.brushed, rows);
    for (let i = 0; i < rows; i++) { const t = Math.min(.999, (i + (inner ? .1 : .55)) / rows + .012), p = curve.getPointAt(t), d = curve.getTangentAt(t); M4.makeBasis(X, d, new THREE.Vector3().crossVectors(X, d)); M4.setPosition(x * (1 - .16 * t), p.y, p.z); im.setMatrixAt(i, M4); }
    g.add(im);
  }
  if (dir < 0) g.rotation.z = Math.PI;
  return g;
}

// ---------- movement ----------
function movement(m, auto) {
  const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
  const plate = add(new THREE.CircleGeometry(.8, 72), m.perlage, 0, 0, .001); plate.position.z = -.02;
  add(ring(.76, .83, -.12, 0, .012), m.gilt);
  const arc = (r0, r1, a, b) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, a, b, false); s.absarc(0, 0, r0, b, a, true); s.closePath(); return s; };
  const planar = geo => { const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 1.6 + .5, p.getY(i) / 1.6 + .5); return geo; };
  add(planar(solid(arc(.1, .75, .25, 2.25), .09, .014, 40)), m.geneva);
  add(planar(solid(arc(.16, .75, 2.38, 3.75), .075, .014, 40)), m.geneva);
  add(planar(solid(arc(.33, .75, 5.35, 6.4), .07, .014, 30)), m.geneva);
  const spin = [], G = (r, t, x, y, z, sp, k = 5) => { const o = add(gear(r, t, .03, { spokes: k, tooth: r * .09 }), m.gilt, x, y, z); spin.push([o, sp]); return o; };
  G(.27, 60, .3, .36, .1, .12, 0); G(.13, 30, -.12, .53, .1, -.26, 0); G(.2, 48, -.34, -.02, .085, .5); G(.16, 40, -.02, -.02, .11, -.8); G(.13, 32, .36, -.16, .08, 1.4);
  const snail = add(turned([[.02, 0], [.24, .004]], 40), m.brushedSteel, .3, .36, .132);
  // balance wheel
  const bal = new THREE.Group(); bal.position.set(-.06, -.47, .1);
  bal.add(new THREE.Mesh(new THREE.TorusGeometry(.21, .02, 10, 60), m.gilt));
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(box(.026, .4, .02, .005), m.gilt); s.rotation.z = i * Math.PI / 3; bal.add(s); }
  for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .04, 8), m.gilt); const a = i / 10 * TAU; s.position.set(Math.cos(a) * .238, Math.sin(a) * .238, 0); s.rotation.z = a + Math.PI / 2; bal.add(s); }
  const sp = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU * 5; sp.push(new THREE.Vector3(Math.cos(a) * (.03 + i / 160 * .1), Math.sin(a) * (.03 + i / 160 * .1), .03)); }
  bal.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 220, .0032, 4), m.blue)); g.add(bal);
  const cock = new THREE.Shape(); cock.moveTo(-.09, -.74); cock.quadraticCurveTo(0, -.78, .13, -.73); cock.lineTo(.05, -.5); cock.absarc(0, -.47, .06, -.6, Math.PI + .6, false); cock.closePath();
  add(planar(solid(cock, .05, .01, 16)), m.geneva, -.06, 0, .14);
  // jewels and blued screws
  for (const [x, y, z] of [[-.34, -.02, .125], [-.02, -.02, .15], [.36, -.16, .12], [-.06, -.47, .195], [-.5, .2, .08], [.05, .22, .095], [.52, .1, .08], [-.5, -.32, .08], [.55, .42, .095]]) {
    add(new THREE.TorusGeometry(.038, .009, 8, 28), m.gilt, x, y, z); add(new THREE.SphereGeometry(.034, 18, 10).scale(1, 1, .4), m.ruby, x, y, z);
  }
  for (const [x, y, z] of [[.62, .3, .092], [-.2, .66, .092], [.12, .6, .092], [-.66, .02, .078], [-.5, -.5, .078], [.66, -.2, .072], [.4, -.55, .072], [-.05, -.69, .192], [.3, .36, .14]]) {
    add(new THREE.CylinderGeometry(.04, .04, .025, 20).rotateX(Math.PI / 2), m.blue, x, y, z); const s = add(box(.066, .01, .004, .001), m.dark, x, y, z + .012); s.rotation.z = rnd() * 3;
  }
  let rotor;
  if (auto) { rotor = new THREE.Group(); rotor.add(new THREE.Mesh(planar(solid(arc(.56, .74, Math.PI + .1, TAU - .1), .06, .012, 40)), m.gilt)); const arm = new THREE.Mesh(planar(solid(arc(.03, .58, Math.PI * 1.36, Math.PI * 1.64), .025, .006, 20)), m.gilt); rotor.add(arm); rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .05, 28).rotateX(Math.PI / 2), m.polish)); rotor.position.z = .24; g.add(rotor); }
  g.userData.tick = t => { spin.forEach(([o, s]) => o.rotation.z = t * s * .5); bal.rotation.z = Math.sin(t * 9) * 2; if (rotor) rotor.rotation.z = Math.sin(t * .35) * 1.6 + .6; };
  return g;
}

// ---------- the whole watch ----------
export function buildWatch(o) {
  const M = (c, r, metal = 1, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: metal, side: THREE.DoubleSide, ...x });
  const tone = o.gold ? 0xd9a65a : 0xcfd2d6, soft = o.gold ? 0xc99548 : 0xb4b8bd;
  const m = {
    polish: M(tone, .14), brushed: M(soft, .34), brushedSteel: M(0xc9ccd0, .3), gilt: M(0xd8aa62, .24), blue: M(0x2546a8, .22), dark: M(0x08080a, .6, .3),
    ruby: new THREE.MeshPhysicalMaterial({ color: 0xc01238, roughness: .08, metalness: 0, clearcoat: 1, emissive: 0x5a0014, emissiveIntensity: .6 }),
    geneva: M(0xd6d3cc, .27, 1, { map: geneva() }), perlage: M(0xc8bda6, .3, 1, { map: perlage() }), engraved: M(tone, .28, 1, { map: engraving() }),
    dial: M(0xffffff, o.sun ? .36 : .62, o.sun ? .45 : .05, { map: dialArt(o) }), mark: M(o.gold || o.goldMarks ? 0xe2b468 : 0xf2f3f5, .22, .55), lume: M(o.lume || '#e6d3a1', .6, 0, { emissive: o.lume || '#e6d3a1', emissiveIntensity: .1 }),
    strap: M(o.strap || '#222', o.canvas ? .95 : .62, 0, { bumpMap: leather(), bumpScale: o.canvas ? 2.4 : 1.1 }), thread: M(o.stitch || '#ddd', .8, 0),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, metalness: 0, transparent: true, opacity: .1, clearcoat: 1, clearcoatRoughness: .02, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.1 }),
  };
  const root = new THREE.Group(), part = n => { const g = new THREE.Group(); root.add(g); return (parts[n] = g); }, parts = {};
  const mesh = (g, geo, mat, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, mat); k.position.set(x, y, z); g.add(k); return k; };

  // case: a hollow ring, four curved lugs, the crown
  const body = part('case');
  mesh(body, turned([[.85, -.2], [.85, .12], [.93, .12], [.97, .1], [1, .04], [1, -.1], [.96, -.19], [.85, -.2]]), o.brush ? m.brushed : m.polish);
  mesh(body, turned([[1.001, .02], [1.001, -.09]]), m.brushed);
  const lug = new THREE.Shape(); lug.moveTo(.62, .06); lug.lineTo(.9, .07); lug.bezierCurveTo(1.12, .05, 1.3, -.08, 1.4, -.27); lug.lineTo(1.29, -.3); lug.bezierCurveTo(1.16, -.2, 1, -.17, .62, -.17); lug.closePath();
  const lugG = solid(lug, .17, .022, 16).rotateY(Math.PI / 2).rotateX(Math.PI / 2).rotateY(Math.PI);
  // the profile is drawn as (distance from centre, height); map it to (y, z)
  const p = lugG.attributes.position; { const src = solid(lug, .17, .022, 16), q = src.attributes.position; for (let i = 0; i < q.count; i++) p.setXYZ(i, q.getZ(i) - .085, q.getX(i), q.getY(i)); lugG.computeVertexNormals(); }
  for (const x of [-.6, .6]) for (const s of [0, Math.PI]) { const k = mesh(body, lugG, o.brush ? m.brushed : m.polish); k.position.x = x; k.rotation.z = s; }
  for (const y of [1.22, -1.22]) mesh(body, new THREE.CylinderGeometry(.03, .03, 1.1, 10).rotateZ(Math.PI / 2), m.brushedSteel, 0, y, -.15);
  const crown = part('crown'); crown.position.x = 0;
  mesh(crown, new THREE.CylinderGeometry(.06, .06, .12, 16).rotateZ(Math.PI / 2), m.polish, 1.03, 0, -.04);
  mesh(crown, gear(.13, 30, .17, { tooth: .014, hole: .001 }).rotateY(Math.PI / 2), m.polish, 1.07, 0, -.04);
  mesh(crown, new THREE.SphereGeometry(.12, 24, 10, 0, TAU, 0, Math.PI / 2).scale(1, .22, 1).rotateZ(-Math.PI / 2), m.polish, 1.24, 0, -.04);
  if (o.subs === 3) for (const s of [1, -1]) { const h = new THREE.Group(); h.rotation.z = s * .5; mesh(h, new THREE.CylinderGeometry(.045, .045, .2, 14).rotateZ(Math.PI / 2), m.polish, 1.06, 0, -.04); mesh(h, new THREE.CylinderGeometry(.085, .085, .07, 24).rotateZ(Math.PI / 2), m.polish, 1.18, 0, -.04); crown.add(h); }

  const back = part('back');
  mesh(back, turned([[0, -.27], [.78, -.27], [.86, -.24], [.92, -.19], [.85, -.17], [0, -.17]]), m.polish);
  mesh(back, new THREE.CircleGeometry(.76, 64), m.engraved, 0, 0, -.274).rotation.y = Math.PI;
  mesh(back, new THREE.CircleGeometry(.84, 64), m.perlage, 0, 0, -.165);

  const mv = part('movement'); const works = movement(m, o.auto); works.scale.setScalar(.98); works.position.z = -.04; mv.add(works);

  // dial with raised markers
  const dial = part('dial');
  mesh(dial, new THREE.CylinderGeometry(.845, .845, .02, 72).rotateX(Math.PI / 2), m.gilt, 0, 0, .1);
  mesh(dial, new THREE.CircleGeometry(.845, 96), m.dial, 0, 0, .1115);
  const at = (i, r, geo, mat, z = .112) => { const a = i / 12 * TAU, k = mesh(dial, geo, mat, Math.sin(a) * r, Math.cos(a) * r, z); k.rotation.z = -a; return k; };
  const skip = i => (o.date && i === 3) || (o.subs === 3 && [3, 6, 9].includes(i)) || (o.subs === 1 && i === 6);
  if (o.plots) {
    const cup = new THREE.CylinderGeometry(.062, .066, .03, 28).rotateX(Math.PI / 2), dot = new THREE.CylinderGeometry(.049, .049, .034, 28).rotateX(Math.PI / 2), bar = box(.09, .2, .032, .008), barL = box(.062, .17, .038, .006);
    for (let i = 0; i < 12; i++) { if (skip(i)) continue; if (i % 3) { at(i, .68, cup, m.mark, .125); at(i, .68, dot, m.lume, .127); } else { at(i, .655, bar, m.mark); at(i, .655, barL, m.lume); } }
  } else if (!o.numerals) {
    const b = box(.03, .2, .034, .01), w = box(.026, .21, .036, .01);
    for (let i = 0; i < 12; i++) { if (skip(i)) continue; if (i) at(i, .665, b, m.mark); else for (const s of [-.028, .028]) mesh(dial, w, m.mark, s, .665, .112); }
  }

  // hands
  const hands = part('hands'), hand = (pts, mat, z, d = .014) => { const h = new THREE.Group(); mesh(h, solid(poly(pts), d, .004), mat, 0, 0, z); hands.add(h); return h; };
  const W = o.numerals || o.plots ? 1 : .62, hm = o.numerals ? m.lume : m.mark;
  const H = hand([[-.03 * W, -.12], [.03 * W, -.12], [.045 * W, .36], [0, .48], [-.045 * W, .36]], hm, .15), N = hand([[-.026 * W, -.14], [.026 * W, -.14], [.036 * W, .6], [0, .72], [-.036 * W, .6]], hm, .17);
  if (o.plots) { mesh(H, solid(poly([[-.022, .1], [.022, .1], [.028, .34], [0, .42], [-.028, .34]]), .008, .002), m.lume, 0, 0, .163); mesh(N, solid(poly([[-.018, .16], [.018, .16], [.022, .58], [0, .66], [-.022, .58]]), .008, .002), m.lume, 0, 0, .183); }
  const S = new THREE.Group(); hands.add(S);
  if (o.subs === 1) { S.position.set(0, -.405, 0); mesh(S, solid(poly([[-.006, -.05], [.006, -.05], [.004, .16], [-.004, .16]]), .008, .001), m.mark, 0, 0, .125); }
  else { mesh(S, solid(poly([[-.012, -.2], [.012, -.2], [.004, .74], [-.004, .74]]), .008, .001), o.second ? M(o.second, .4, .1) : m.mark, 0, 0, .192); if (o.plots) mesh(S, new THREE.CylinderGeometry(.036, .036, .012, 20).rotateX(Math.PI / 2), m.lume, 0, .5, .2); }
  if (o.subs === 3) for (const [x, y, a] of [[-.38, 0, .8], [.38, 0, 2.4], [0, -.397, 4]]) { const k = mesh(hands, solid(poly([[-.01, -.04], [.01, -.04], [.004, .17], [-.004, .17]]), .008, .001), M(o.subInk, .4, .2), x, y, .12); k.rotation.z = a; }
  mesh(hands, new THREE.CylinderGeometry(.036, .036, .1, 20).rotateX(Math.PI / 2), m.mark, 0, 0, .165);
  H.rotation.z = -(10 + 9 / 60) / 12 * TAU; N.rotation.z = -9 / 60 * TAU;

  // bezel
  const bezel = part('bezel');
  if (o.insert) {
    mesh(bezel, gear(.985, 88, .1, { tooth: .022, hole: .84 }), m.polish, 0, 0, .13);
    mesh(bezel, turned([[.83, .225], [.86, .262], [.88, .25]]), m.polish); mesh(bezel, turned([[.965, .22], [.98, .245], [1, .225]]), m.polish);
    const ins = new THREE.RingGeometry(.872, .97, 128, 1), u = ins.attributes.uv, q = ins.attributes.position; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / 1.0 / 2 / .985 + .5, q.getY(i) / 1.0 / 2 / .985 + .5);
    mesh(bezel, ins, new THREE.MeshPhysicalMaterial({ map: bezelArt(o), roughness: .3, metalness: .2, clearcoat: .8, clearcoatRoughness: .15 }), 0, 0, .249);
  } else mesh(bezel, turned([[.83, .13], [.83, .2], [[.83, .2], [.86, .235], [.91, .24], [.955, .21], [.98, .16], [.985, .12]], [.85, .12]]), m.polish);
  mesh(bezel, turned([[.845, .112], [.832, .21]]), o.light ? M('#cbbd9c', .5, .3) : M('#0d0d0f', .5, .3));

  const crystal = part('crystal'), dome = []; for (let i = 0; i <= 14; i++) { const r = .845 * i / 14; dome.push([r, .235 + .095 * (1 - Math.pow(i / 14, 2.6))]); }
  mesh(crystal, turned([dome, [.845, .2]]), m.glass).renderOrder = 5;

  const up = part('strapTop'), down = part('strapBottom');
  up.add(o.bracelet ? bracelet(m, 1) : strap(o, m, 1)); down.add(o.bracelet ? bracelet(m, -1) : strap(o, m, -1));

  root.traverse(k => { if (k.isMesh) { k.castShadow = k.material !== m.glass; k.receiveShadow = k.material !== m.glass; } });
  const mats = Object.values(m), OFF = { crystal: 3.1, bezel: 2.35, hands: 1.75, dial: 1.35, movement: 0, case: -.95, crown: -.95, back: -2.1 };
  const api = {
    root, parts,
    light(v) { mats.forEach(k => k.envMapIntensity = v * (k === m.glass ? 1.2 : 1)); },
    // k: 0 = assembled, 1 = fully apart
    explode(k) {
      for (const n in OFF) parts[n].position.z = OFF[n] * k;
      parts.crown.position.x = .45 * k; parts.strapTop.position.set(0, .5 * k, -1.1 * k); parts.strapBottom.position.set(0, -.5 * k, -1.1 * k);
      parts.movement.visible = parts.back.visible = k > .02;
    },
    tick(t, still) { const s = still ? 34 : t % 60; S.rotation.z = -Math.floor(s * 5) / 5 / 60 * TAU; if (parts.movement.visible && !still) works.userData.tick(t); },
  };
  api.explode(0);
  return api;
}
