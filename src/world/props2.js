import * as THREE from 'three';
import { toon, flat, textTexture } from '../core/materials.js';
import { canvasTex, rng } from './Kampung.js';
import * as Props from './props.js';

// Prop kit for Episodes 03–06 (school, family house, pasar malam, archive /
// dream). Builders return a Group with userData.colliders (local boxes) and
// optional userData.animate(time, dt) for moving props. Front faces +Z.
// All stylised stand-ins: any builder can be swapped for a GLB later.

function mk(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
export function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = mk(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 12) { const m = mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; }
function sph(r, mat, x = 0, y = 0, z = 0, ws = 10, hs = 8) { const m = mk(new THREE.SphereGeometry(r, ws, hs), mat); m.position.set(x, y, z); return m; }
const glow = (c, i = 1.3) => toon(c, { emissive: c, emissiveIntensity: i });
const G = (cols = []) => { const g = new THREE.Group(); g.userData.colliders = cols; return g; };
function plane(w, h, mat, x = 0, y = 0, z = 0) { const m = mk(new THREE.PlaneGeometry(w, h), mat, false); m.position.set(x, y, z); return m; }
function label(text, w, h, { bg = '#f2e2b8', color = '#2b2017', font = 'Patrick Hand', px = 48 } = {}) {
  const tex = textTexture(text, { width: 512, height: Math.round(512 * h / w), font: `${px}px "${font}"`, color, bg });
  return plane(w, h, flat('#ffffff', { map: tex, unique: true }));
}

/** Gable roof (two sloped slabs + gable ends) over a w×d footprint at height y. */
function gableRoof(g, w, d, y, rise, mat, trim, over = 0.45) {
  const half = d / 2 + over;
  const len = Math.hypot(half, rise);
  const ang = Math.atan2(rise, half);
  for (const s of [-1, 1]) {
    const slab = box(w + over * 2, 0.12, len, mat, 0, y + rise / 2, s * half / 2);
    slab.rotation.x = s * ang; g.add(slab);
  }
  const shape = new THREE.Shape(); shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(0, rise * 0.96); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false });
  for (const s of [-1, 1]) { const e = mk(geo, trim); e.rotation.y = Math.PI / 2; e.position.set(s * (w / 2) - 0.05, y, 0); g.add(e); }
}

/** Old family-photo texture. variant: 'mbah' | 'class' | 'house' | 'fest' | 'kid'. blank = face missing. */
export function familyPhoto(variant = 'mbah', { blank = false, sepia = true } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = sepia ? '#d9cbb0' : '#cfe3e8'; g.fillRect(0, 0, 256, 200);
  g.strokeStyle = '#3a2f2a'; g.lineWidth = 3;
  const person = (x, y, s, shirt, hair, faceless) => {
    g.fillStyle = shirt; g.fillRect(x - 14 * s, y, 28 * s, 40 * s);
    g.fillStyle = faceless ? '#efe6d2' : '#c8926c'; g.beginPath(); g.arc(x, y - 12 * s, 12 * s, 0, 7); g.fill(); g.stroke();
    if (faceless) { g.strokeStyle = '#3a2f2a'; g.beginPath(); g.moveTo(x - 9 * s, y - 20 * s); g.lineTo(x + 9 * s, y - 4 * s); g.moveTo(x + 9 * s, y - 20 * s); g.lineTo(x - 9 * s, y - 4 * s); g.stroke(); }
    g.fillStyle = hair; g.beginPath(); g.arc(x, y - 16 * s, 12 * s, Math.PI, 0); g.fill();
  };
  if (variant === 'mbah') { g.fillStyle = '#b59a78'; g.fillRect(0, 140, 256, 60); person(100, 90, 1.5, '#e58fa6', '#d9d6cf'); person(160, 112, 1, '#8fd0c9', '#3a2a20', blank); }
  if (variant === 'class') { g.fillStyle = '#b4573a'; g.fillRect(0, 0, 256, 40); for (let i = 0; i < 7; i++) person(30 + i * 33, 110 + (i % 2) * 22, 0.8, '#f6f3ea', '#2a2420', blank && i === 3); g.fillStyle = '#c0443f'; g.fillRect(0, 170, 256, 30); }
  if (variant === 'house') { g.fillStyle = '#9c4a31'; g.beginPath(); g.moveTo(40, 90); g.lineTo(128, 30); g.lineTo(216, 90); g.fill(); g.fillStyle = '#e9dcc0'; g.fillRect(60, 90, 136, 80); g.fillStyle = '#5e3a24'; g.fillRect(115, 120, 26, 50); person(200, 140, 0.7, '#8fd0c9', '#3a2a20', blank); }
  if (variant === 'fest') { g.fillStyle = '#2a2440'; g.fillRect(0, 0, 256, 200); for (let i = 0; i < 14; i++) { g.fillStyle = ['#ffd36b', '#ff8fa3', '#9be3ff'][i % 3]; g.beginPath(); g.arc(10 + i * 18, 30 + Math.sin(i) * 8, 4, 0, 7); g.fill(); } person(110, 110, 1.3, '#e58fa6', '#d9d6cf'); person(150, 125, 0.9, '#8fd0c9', '#3a2a20', blank); }
  if (variant === 'kid') { g.fillStyle = '#b59a78'; g.fillRect(0, 150, 256, 50); person(128, 100, 1.6, '#f6f3ea', '#3a2a20', blank); g.fillStyle = '#c0443f'; g.fillRect(105, 164, 46, 26); }
  for (let i = 0; i < 1200; i++) { g.fillStyle = `rgba(60,40,20,${Math.random() * 0.07})`; g.fillRect(Math.random() * 256, Math.random() * 200, 2, 2); }
  g.strokeStyle = '#f6f3ea'; g.lineWidth = 10; g.strokeRect(0, 0, 256, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class PropKit {
  constructor(env, B) { this.env = env; this.B = B; this.mats = new Map(); }
  m(k, f) { if (!this.mats.has(k)) this.mats.set(k, f()); return this.mats.get(k); }
  T(k) { return this.env.T(k); }

  // ── general ────────────────────────────────────────────────
  sign(o = {}) {
    const g = G(o.post === false ? [] : [{ x: 0, z: 0, hx: 0.1, hz: 0.1 }]);
    const w = o.w || 1.6, h = o.h || 0.5, y = o.y ?? 2.0;
    if (o.post !== false) for (const x of o.twoPosts ? [-w / 2 + 0.1, w / 2 - 0.1] : [0]) g.add(box(0.07, y, 0.07, toon('#4e3324'), x, y / 2, -0.05));
    g.add(box(w + 0.08, h + 0.08, 0.06, toon(o.frame || '#4e3324'), 0, y + h / 2 - 0.05, 0));
    const l = label(o.text ? this.T(o.text) : '', w, h, { bg: o.bg || '#f2e2b8', color: o.color || '#2b2017', px: o.px || 46 }); l.position.set(0, y + h / 2 - 0.05, 0.035); g.add(l);
    return g;
  }
  fence(o = {}) {
    const len = o.len || 4, g = G([{ x: 0, z: 0, hx: len / 2, hz: 0.08 }]);
    const c = toon(o.color || '#3f6b5a'), base = toon(o.base || '#d9d2c0');
    g.add(box(len, 0.5, 0.18, base, 0, 0.25, 0));
    for (let x = -len / 2 + 0.1; x <= len / 2; x += 0.22) g.add(box(0.04, 0.85, 0.04, c, x, 0.9, 0));
    g.add(box(len, 0.05, 0.06, c, 0, 1.28, 0)); g.add(box(len, 0.05, 0.06, c, 0, 0.7, 0));
    return g;
  }
  wall(o = {}) {
    const len = o.len || 4, h = o.h || 2.2, g = G([{ x: 0, z: 0, hx: len / 2, hz: 0.12 }]);
    g.add(box(len, h, 0.22, this.B.wall(o.color || '#e7dcc4'), 0, h / 2, 0));
    g.add(box(len + 0.04, 0.08, 0.28, toon(o.cap || '#9b8f7a'), 0, h, 0));
    return g;
  }
  bush(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 0.5 * (o.s || 1), hz: 0.5 * (o.s || 1) }]); const s = o.s || 1;
    const leaf = toon(o.color || '#4f8f5c'), r = rng(o.seed || 3);
    for (let i = 0; i < 5; i++) g.add(sph((0.32 + r() * 0.15) * s, leaf, (r() - 0.5) * 0.6 * s, (0.35 + r() * 0.2) * s, (r() - 0.5) * 0.5 * s, 7, 5));
    if (o.flowers) { const f = toon(o.flowers); for (let i = 0; i < 8; i++) g.add(sph(0.06 * s, f, (r() - 0.5) * 0.8 * s, (0.5 + r() * 0.3) * s, (r() - 0.2) * 0.6 * s, 5, 4)); }
    return g;
  }
  flagpole() {
    const g = G([{ x: 0, z: 0, hx: 0.35, hz: 0.35 }]);
    g.add(box(0.7, 0.3, 0.7, toon('#cfc7b3'), 0, 0.15, 0));
    g.add(cyl(0.035, 0.045, 6, toon('#d8dcd9'), 0, 3.3, 0, 8));
    const flag = new THREE.Group(); flag.position.set(0, 5.6, 0);
    flag.add(box(0.9, 0.3, 0.02, toon('#d33b36'), 0.47, 0.15, 0)); flag.add(box(0.9, 0.3, 0.02, toon('#f6f3ea'), 0.47, -0.15, 0));
    g.add(flag);
    g.userData.animate = (t) => { flag.rotation.y = Math.sin(t * 1.3) * 0.25; };
    return g;
  }
  crate() { const g = G([{ x: 0, z: 0, hx: 0.3, hz: 0.3 }]); g.add(box(0.6, 0.5, 0.6, this.B.wood('#b07a4a'), 0, 0.25, 0)); return g; }

  // ── school (Episode 03) ────────────────────────────────────
  schoolBlock(o = {}) {
    const w = o.w || 12, d = o.d || 6, h = 3.0;
    const g = G([{ x: 0, z: -d / 2, hx: w / 2, hz: d / 2 }]);
    const wallM = this.B.wall(o.wall || '#d9c7a6'), trim = toon(o.trim || '#7a4e33'), roofM = this.B.roof(o.roof || '#b4573a');
    const plank = this.B.wood('#a77a52');
    g.add(box(w, 1.0, d, wallM, 0, 0.5, -d / 2));                        // brick/plaster base
    g.add(box(w, h - 1.0, d - 0.04, plank, 0, 1.0 + (h - 1) / 2, -d / 2));   // timber upper wall
    g.add(box(w + 0.1, 0.12, d + 0.1, trim, 0, h, -d / 2));
    gableRoof(g, w, d + 2.2, h, 1.8, roofM, plank, 0.3);
    g.children.slice(-4).forEach((m) => { m.position.z -= d / 2 - 1.1; });
    // veranda posts + floor
    g.add(box(w, 0.07, 2.0, toon('#c9bfa8'), 0, 0.035, 1.0));
    for (let x = -w / 2 + 0.3; x <= w / 2 - 0.2; x += (w - 0.6) / Math.max(1, Math.round(w / 2.4))) g.add(box(0.14, h, 0.14, trim, x, h / 2, 1.9));
    const doors = o.doors || [0];
    for (const x of doors) {
      g.add(box(1.1, 2.2, 0.06, trim, x, 1.1, 0.03));
      g.add(box(0.95, 2.05, 0.08, this.B.wood('#5a3a26'), x, 1.03, 0.06));
    }
    const glass = toon('#2f3e3a');
    for (let x = -w / 2 + 1.1; x < w / 2 - 0.8; x += 1.7) {
      if (doors.some((dx) => Math.abs(dx - x) < 1.1)) continue;
      g.add(box(1.1, 1.0, 0.06, trim, x, 1.75, 0.03)); g.add(box(0.95, 0.85, 0.05, glass, x, 1.75, 0.05));
      for (let k = 0; k < 4; k++) g.add(box(0.95, 0.04, 0.07, trim, x, 1.4 + k * 0.23, 0.08));
    }
    if (o.sign) { const l = label(this.T(o.sign), 2.6, 0.45, { bg: '#f6f3ea', px: 44 }); l.position.set(o.signX || 0, h - 0.35, 0.08); g.add(l); }
    if (o.crest) { const c = this.garuda(); c.position.set(0, h - 0.9, 0.07); c.scale.setScalar(0.8); g.add(c); }
    return g;
  }
  gateArch(o = {}) {
    const w = o.w || 4.4;
    const g = G([{ x: -w / 2, z: 0, hx: 0.3, hz: 0.3 }, { x: w / 2, z: 0, hx: 0.3, hz: 0.3 }]);
    const p = toon('#d6cdb8'), cap = toon('#3f6b5a');
    for (const s of [-1, 1]) { g.add(box(0.55, 2.6, 0.55, p, s * w / 2, 1.3, 0)); g.add(box(0.7, 0.18, 0.7, cap, s * w / 2, 2.66, 0)); }
    g.add(box(w + 0.6, 0.6, 0.2, cap, 0, 3.2, 0));
    const l = label(o.text ? this.T(o.text) : '', w + 0.3, 0.48, { bg: '#3f6b5a', color: '#f6f3ea', px: 40 }); l.position.set(0, 3.2, 0.11); g.add(l);
    // open swing gates
    const gate = toon('#2f4c45');
    for (const s of [-1, 1]) {
      const leaf = G(); leaf.position.set(s * (w / 2 - 0.28), 0, 0.1);
      for (let x = 0.1; x < 1.6; x += 0.2) leaf.add(box(0.035, 1.5, 0.035, gate, -s * x, 0.8, 0));
      leaf.add(box(1.6, 0.05, 0.05, gate, -s * 0.8, 1.5, 0)); leaf.add(box(1.6, 0.05, 0.05, gate, -s * 0.8, 0.2, 0));
      leaf.rotation.y = s * 1.3; g.add(leaf);
    }
    return g;
  }
  studentDesk(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 0.62, hz: 0.5 }]);
    const wood = this.B.wood(o.color || '#a5784e'), dark = toon('#5e3a24');
    g.add(box(1.2, 0.05, 0.5, wood, 0, 0.72, -0.15));
    g.add(box(1.2, 0.3, 0.04, wood, 0, 0.55, 0.08));      // modesty panel
    g.add(box(1.16, 0.03, 0.4, wood, 0, 0.5, -0.17));      // shelf
    for (const x of [-0.56, 0.56]) for (const z of [-0.36, 0.08]) g.add(box(0.05, 0.72, 0.05, dark, x, 0.36, z));
    // attached bench
    g.add(box(1.2, 0.05, 0.3, wood, 0, 0.44, 0.38));
    for (const x of [-0.56, 0.56]) g.add(box(0.05, 0.44, 0.05, dark, x, 0.22, 0.45));
    if (o.items) {
      const r = rng(o.seed || 1);
      g.add(box(0.22, 0.02, 0.3, toon(['#f6f3ea', '#e9d8a6', '#c8dde9'][Math.floor(r() * 3)]), -0.25 + r() * 0.1, 0.755, -0.15));
      if (r() > 0.4) g.add(cyl(0.008, 0.008, 0.16, toon('#f2c33d'), 0.2, 0.755, -0.1, 5)).rotation.z = Math.PI / 2;
    }
    if (o.carving) { const c = plane(0.25, 0.1, flat('#ffffff', { map: textTexture(o.carving, { width: 256, height: 100, font: '60px "Patrick Hand"', color: '#5e3a24', bg: '#a5784e' }), unique: true })); c.rotation.x = -Math.PI / 2; c.position.set(0.25, 0.747, -0.2); g.add(c); }
    return g;
  }
  teacherDesk() {
    const g = G([{ x: 0, z: 0, hx: 0.75, hz: 0.4 }]);
    const wood = this.B.wood('#7a4e33');
    g.add(box(1.5, 0.06, 0.75, wood, 0, 0.76, 0));
    g.add(box(1.46, 0.7, 0.04, wood, 0, 0.4, -0.34));
    for (const x of [-0.7, 0.7]) g.add(box(0.06, 0.76, 0.7, wood, x, 0.38, 0));
    g.add(box(0.3, 0.06, 0.22, toon('#3f6b5a'), -0.35, 0.82, 0.05));    // ledger
    g.add(cyl(0.05, 0.04, 0.12, toon('#f6f3ea'), 0.45, 0.85, 0.1, 8));  // chalk cup
    return g;
  }
  blackboard(o = {}) {
    const w = o.w || 3.2;
    const g = G();
    g.add(box(w + 0.12, 1.32, 0.05, this.B.wood('#7a4e33'), 0, 1.65, 0));
    const lines = o.lines ? this.env.lines(o.lines) : [''];
    const tex = canvasTex(1024, 420, (c, W, H) => {
      c.fillStyle = '#2f4a40'; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * W, Math.random() * H, 120, 30);
      c.fillStyle = '#eef0e6'; c.font = '54px "Patrick Hand"';
      lines.forEach((l, i) => c.fillText(l, 50, 80 + i * 66));
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.repeat.set(1, 1);
    g.add(plane(w, 1.2, flat('#ffffff', { map: tex, unique: true }), 0, 1.65, 0.03));
    g.add(box(w, 0.04, 0.08, this.B.wood('#7a4e33'), 0, 1.03, 0.05));
    return g;
  }
  cupboard(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 0.5, hz: 0.25 }]);
    const wood = this.B.wood(o.color || '#8a5a3a');
    g.add(box(1.0, 1.8, 0.45, wood, 0, 0.9, 0));
    g.add(box(0.02, 1.7, 0.02, toon('#3a2216'), 0, 0.9, 0.23));
    for (const s of [-1, 1]) g.add(box(0.03, 0.12, 0.03, toon('#c9a25a'), s * 0.06, 1.0, 0.24));
    return g;
  }
  bookshelf(o = {}) {
    const w = o.w || 1.4;
    const g = G([{ x: 0, z: 0, hx: w / 2, hz: 0.2 }]);
    const wood = this.B.wood('#7a4e33'); const r = rng(o.seed || 5);
    g.add(box(w, 2.0, 0.36, wood, 0, 1.0, -0.02));
    for (let s = 0; s < 4; s++) {
      g.add(box(w - 0.06, 0.03, 0.34, wood, 0, 0.2 + s * 0.48, 0.0));
      let x = -w / 2 + 0.08;
      while (x < w / 2 - 0.1) {
        const bw = 0.04 + r() * 0.05, bh = 0.25 + r() * 0.15;
        g.add(box(bw, bh, 0.24, toon(['#c0443f', '#3f6b8a', '#d6a94a', '#4f8f5c', '#e9dcc0', '#7a4e8a'][Math.floor(r() * 6)]), x + bw / 2, 0.22 + s * 0.48 + bh / 2, 0.02));
        x += bw + 0.008;
      }
    }
    return g;
  }
  poster(o = {}) {
    const g = G();
    const w = o.w || 0.9, h = o.h || 1.2;
    const tex = canvasTex(256, Math.round(256 * h / w), (c, W, H) => {
      c.fillStyle = o.bg || '#f6f3ea'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#25302c'; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, H - 12);
      c.fillStyle = '#25302c'; c.font = '30px "Patrick Hand"'; c.textAlign = 'center';
      const lines = o.text ? this.env.lines(o.text) : [];
      lines.forEach((l, i) => c.fillText(l, W / 2, 50 + i * 36));
      if (o.art === 'map') { c.fillStyle = '#7fbf86'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(40 + i * 22, H * 0.6 + Math.sin(i) * 20, 22, 10, i, 0, 7); c.fill(); } }
      if (o.art === 'abc') { c.font = '64px "Patrick Hand"'; c.fillStyle = '#c0443f'; c.fillText('A B C', W / 2, H * 0.65); }
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    g.add(plane(w, h, flat('#ffffff', { map: tex, unique: true }), 0, o.y || 1.7, 0.01));
    return g;
  }
  garuda() {
    const g = G();
    const gold = toon('#d6a94a');
    g.add(box(0.5, 0.6, 0.03, toon('#f6f3ea'), 0, 0, 0));
    g.add(box(0.14, 0.26, 0.04, gold, 0, 0, 0.02));
    for (const s of [-1, 1]) { const wng = box(0.18, 0.1, 0.04, gold, s * 0.13, 0.06, 0.02); wng.rotation.z = s * 0.35; g.add(wng); }
    g.add(sph(0.05, gold, 0, 0.17, 0.02, 6, 5));
    return g;
  }
  canteen(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 1.3, hz: 0.6 }]);
    const wood = this.B.wood('#9a6a42');
    g.add(box(2.6, 0.9, 0.9, wood, 0, 0.45, 0));
    g.add(box(2.7, 0.05, 1.0, toon('#e9dcc0'), 0, 0.92, 0));
    for (const x of [-1.25, 1.25]) g.add(box(0.08, 2.3, 0.08, toon('#5e3a24'), x, 1.15, 0.4));
    const roof = box(3.0, 0.08, 1.5, toon(o.roof || '#3f8f7a'), 0, 2.35, 0.1); roof.rotation.x = 0.15; g.add(roof);
    const r = rng(9);
    for (let i = 0; i < 6; i++) g.add(cyl(0.08, 0.08, 0.22, toon(['#f2c33d', '#e2574c', '#9be37e', '#f6f3ea'][i % 4]), -1 + i * 0.4, 1.06, 0.1, 8));
    for (let i = 0; i < 5; i++) { const pk = box(0.15, 0.25, 0.03, toon(['#e2574c', '#4a90d9', '#f2c33d'][Math.floor(r() * 3)]), -0.9 + i * 0.45, 1.9, 0.48); g.add(pk); }
    if (o.sign) { const l = label(this.T(o.sign), 1.6, 0.36, { bg: '#f6f3ea', px: 42 }); l.position.set(0, 2.1, 0.5); g.add(l); }
    return g;
  }
  smallBook(o = {}) {
    const g = G();
    g.add(box(0.26, 0.04, 0.34, toon(o.color || '#3f6b5a'), 0, 0.02, 0));
    g.add(box(0.24, 0.03, 0.32, toon('#f6f3ea'), 0.005, 0.03, 0));
    return g;
  }

  // ── house (Episode 04) ─────────────────────────────────────
  sofa(o = {}) {
    const w = o.w || 1.8;
    const g = G([{ x: 0, z: 0, hx: w / 2, hz: 0.4 }]);
    const wood = this.B.wood('#6a4028'), fab = toon(o.color || '#6f8f7a');
    g.add(box(w, 0.16, 0.7, wood, 0, 0.32, 0));
    g.add(box(w - 0.2, 0.14, 0.6, fab, 0, 0.47, 0.03));
    g.add(box(w - 0.2, 0.45, 0.12, fab, 0, 0.78, -0.28));
    for (const s of [-1, 1]) g.add(box(0.1, 0.36, 0.7, wood, s * (w / 2 - 0.05), 0.55, 0));
    for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) for (const z of [-0.3, 0.3]) g.add(box(0.05, 0.25, 0.05, wood, x, 0.12, z));
    return g;
  }
  coffeeTable() {
    const g = G([{ x: 0, z: 0, hx: 0.5, hz: 0.3 }]);
    const wood = this.B.wood('#6a4028');
    g.add(box(1.0, 0.05, 0.6, wood, 0, 0.45, 0));
    g.add(box(0.94, 0.012, 0.54, toon('#d9e7ef'), 0, 0.48, 0)); // glass top
    for (const x of [-0.45, 0.45]) for (const z of [-0.25, 0.25]) g.add(box(0.05, 0.45, 0.05, wood, x, 0.22, z));
    g.add(cyl(0.12, 0.12, 0.02, toon('#f6f3ea'), 0, 0.5, 0, 16)); // doily
    g.add(cyl(0.07, 0.06, 0.16, toon('#c8dde9'), 0, 0.58, 0, 10));  // toples
    g.add(cyl(0.075, 0.075, 0.03, toon('#c0443f'), 0, 0.67, 0, 10));
    return g;
  }
  bufet(o = {}) {
    const w = o.w || 1.6;
    const g = G([{ x: 0, z: 0, hx: w / 2, hz: 0.25 }]);
    const wood = this.B.wood('#6a4028');
    g.add(box(w, 0.8, 0.45, wood, 0, 0.4, 0));
    g.add(box(w, 1.0, 0.36, wood, 0, 1.3, -0.04));
    g.add(box(w - 0.12, 0.88, 0.02, toon('#bcd6dd'), 0, 1.3, 0.15));
    for (let i = 0; i < 4; i++) g.add(cyl(0.11, 0.11, 0.02, toon('#f6f3ea'), -w / 2 + 0.3 + i * (w - 0.6) / 3, 1.3, 0.04, 14)).rotation.x = Math.PI / 2;
    g.add(box(0.03, 0.7, 0.02, toon('#3a2216'), 0, 0.42, 0.23));
    return g;
  }
  tv() {
    const g = G([{ x: 0, z: 0, hx: 0.35, hz: 0.3 }]);
    g.add(box(0.7, 0.55, 0.55, toon('#5a4a3c'), 0, 0.28 + 0.8, 0));
    g.add(plane(0.5, 0.38, toon('#2c3a36'), 0, 1.1, 0.28));
    g.add(box(0.03, 0.3, 0.03, toon('#999'), 0.15, 1.5, 0)).rotation.z = 0.4;
    g.add(box(0.03, 0.3, 0.03, toon('#999'), -0.15, 1.5, 0)).rotation.z = -0.4;
    g.add(box(0.8, 0.8, 0.5, this.B.wood('#6a4028'), 0, 0.4, 0));
    return g;
  }
  bed(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 0.6, hz: 1.05 }]);
    const wood = this.B.wood('#7a4e33');
    g.add(box(1.2, 0.3, 2.1, wood, 0, 0.25, 0));
    g.add(box(1.1, 0.18, 2.0, toon('#f1ecdc'), 0, 0.48, 0));
    g.add(box(1.12, 0.06, 1.3, toon(o.color || '#d6a0a8'), 0, 0.58, 0.3));
    g.add(box(0.5, 0.12, 0.3, toon('#f6f3ea'), 0, 0.62, -0.8));
    g.add(box(1.2, 0.8, 0.08, wood, 0, 0.6, -1.06));
    return g;
  }
  wardrobe(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 0.6, hz: 0.3 }]);
    const wood = this.B.wood(o.color || '#6a4028');
    g.add(box(1.2, 2.0, 0.55, wood, 0, 1.0, 0));
    g.add(box(0.02, 1.9, 0.02, toon('#3a2216'), 0, 1.0, 0.28));
    g.add(box(0.4, 1.1, 0.01, toon('#cfe3e8'), 0.32, 1.25, 0.28));
    for (const s of [-1, 1]) g.add(box(0.03, 0.14, 0.03, toon('#c9a25a'), s * 0.06, 1.0, 0.29));
    return g;
  }
  drawers(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 0.45, hz: 0.25 }]);
    const wood = this.B.wood(o.color || '#8a5a3a');
    g.add(box(0.9, 0.9, 0.45, wood, 0, 0.45, 0));
    for (let i = 0; i < 3; i++) { g.add(box(0.82, 0.24, 0.02, this.B.wood('#9a6a42'), 0, 0.17 + i * 0.28, 0.23)); g.add(box(0.12, 0.03, 0.03, toon('#c9a25a'), 0, 0.17 + i * 0.28, 0.25)); }
    return g;
  }
  stove() {
    const g = G([{ x: 0, z: 0, hx: 0.7, hz: 0.35 }]);
    g.add(box(1.4, 0.8, 0.65, toon('#c9bfa8'), 0, 0.4, 0));
    g.add(box(1.44, 0.04, 0.7, toon('#8fa6a2'), 0, 0.82, 0));
    g.add(box(0.6, 0.08, 0.35, toon('#3a3a38'), -0.3, 0.88, 0));
    g.add(cyl(0.18, 0.16, 0.18, toon('#9aa3a6'), -0.3, 1.02, 0, 12));          // panci
    g.add(cyl(0.16, 0.13, 0.14, toon('#4a4a48'), 0.35, 0.92, 0.02, 12));       // wajan
    return g;
  }
  gallon() {
    const g = G([{ x: 0, z: 0, hx: 0.2, hz: 0.2 }]);
    g.add(box(0.36, 0.8, 0.36, toon('#e9e6dc'), 0, 0.4, 0));
    g.add(cyl(0.15, 0.15, 0.4, toon('#7ec8e3', { transparent: true, opacity: 0.8 }), 0, 1.0, 0, 12));
    return g;
  }
  diningTable() {
    const g = G([{ x: 0, z: 0, hx: 0.8, hz: 0.5 }]);
    const wood = this.B.wood('#7a4e33');
    g.add(box(1.6, 0.06, 1.0, wood, 0, 0.74, 0));
    g.add(box(1.62, 0.01, 1.02, toon('#c0443f'), 0, 0.775, 0));
    for (const x of [-0.72, 0.72]) for (const z of [-0.42, 0.42]) g.add(box(0.06, 0.74, 0.06, wood, x, 0.37, z));
    g.add(sph(0.16, toon('#f6f3ea'), 0, 0.82, 0, 10, 6)).scale.y = 0.4;     // tudung saji base
    const tud = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.25, 12, 1, true), toon('#d6a94a')); tud.position.set(0, 0.92, 0); tud.castShadow = true; g.add(tud);
    return g;
  }
  door(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 0.55, hz: 0.08 }]);
    const frame = this.B.wood('#5e3a24');
    g.add(box(1.2, 0.1, 0.16, frame, 0, 2.2, 0));
    for (const s of [-1, 1]) g.add(box(0.1, 2.25, 0.16, frame, s * 0.55, 1.12, 0));
    const leaf = new THREE.Group(); leaf.position.set(-0.5, 0, 0);
    leaf.add(box(1.0, 2.12, 0.06, this.B.wood(o.color || '#7a4e33'), 0.5, 1.06, 0));
    for (const y of [0.6, 1.5]) leaf.add(box(0.8, 0.6, 0.02, this.B.wood('#6a4028'), 0.5, y, 0.035));
    leaf.add(box(0.05, 0.05, 0.08, toon('#c9a25a'), 0.88, 1.05, 0.05));
    g.add(leaf);
    g.userData.leaf = leaf;
    g.userData.setOpen = (v) => { leaf.rotation.y = v ? -1.35 : 0; (g.userData.colliderRefs || []).forEach((c) => (c.enabled = !v)); };
    return g;
  }
  heightMarks() {
    const g = G();
    const tex = canvasTex(128, 512, (c, W, H) => {
      c.fillStyle = '#e7dcc4'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#3a2f2a'; c.fillStyle = '#3a2f2a'; c.lineWidth = 3; c.font = '20px "Patrick Hand"';
      [[420, 'B. 4th'], [360, 'B. 6th'], [300, 'B. 8th'], [250, 'B. 10th'], [205, '  ?']].forEach(([y, s]) => { c.beginPath(); c.moveTo(10, y); c.lineTo(70, y); c.stroke(); c.fillText(s, 72, y + 6); });
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    g.add(plane(0.3, 1.6, toon('#ffffff', { map: tex, unique: true }), 0, 0.9, 0.01));
    return g;
  }
  rug(o = {}) {
    const g = G(); const w = o.w || 2.4, d = o.d || 1.6;
    const tex = canvasTex(256, 180, (c, W, H) => {
      c.fillStyle = o.color || '#b4573a'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#f2c070'; c.lineWidth = 8; c.strokeRect(12, 12, W - 24, H - 24);
      c.fillStyle = '#3f6b5a'; c.beginPath(); c.moveTo(W / 2, 40); c.lineTo(W - 60, H / 2); c.lineTo(W / 2, H - 40); c.lineTo(60, H / 2); c.closePath(); c.fill();
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const m = plane(w, d, toon('#ffffff', { map: tex, unique: true })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.receiveShadow = true; g.add(m);
    return g;
  }
  framedPhoto(o = {}) {
    const g = G();
    g.add(box(0.5, 0.4, 0.03, this.B.wood('#5e3a24'), 0, o.y ?? 1.7, 0));
    g.add(plane(0.42, 0.32, toon('#ffffff', { map: familyPhoto(o.variant || 'mbah', { blank: !!o.blank }), unique: true }), 0, o.y ?? 1.7, 0.02));
    return g;
  }
  photoWall(o = {}) {
    const g = G();
    const frames = o.frames || [[-0.5, 0.2, 0], [0.1, 0.3, 1], [0.6, 0.1, 2], [-0.2, -0.3, 3]];
    for (const [x, y, v] of frames) {
      const f = new THREE.Group(); f.position.set(x, 1.7 + y, 0);
      f.add(box(0.42, 0.34, 0.03, this.B.wood('#5e3a24'), 0, 0, 0));
      f.add(plane(0.34, 0.26, toon('#ffffff', { map: familyPhoto(['mbah', 'house', 'kid', 'class'][v % 4], { blank: (o.blank || []).includes(v) }), unique: true }), 0, 0, 0.02));
      g.add(f);
    }
    return g;
  }

  // ── pasar malam (Episode 05) ───────────────────────────────
  stall(o = {}) {
    const g = G([{ x: 0, z: -0.2, hx: 1.2, hz: 0.6 }]);
    const c1 = o.color || '#e2574c', c2 = o.color2 || '#f6f3ea';
    g.add(box(2.3, 0.9, 0.9, this.B.wood('#8a5a3a'), 0, 0.45, -0.2));
    g.add(box(2.4, 0.05, 1.0, toon('#e9dcc0'), 0, 0.92, -0.2));
    for (const x of [-1.15, 1.15]) for (const z of [-0.65, 0.4]) g.add(box(0.06, 2.4, 0.06, toon('#d8dcd9'), x, 1.2, z));
    for (let i = 0; i < 6; i++) { const s = box(0.42, 0.06, 1.5, toon(i % 2 ? c2 : c1), -1.05 + i * 0.42, 2.45, -0.1); s.rotation.x = 0.18; g.add(s); }
    for (let i = 0; i < 6; i++) g.add(sph(0.06, glow(['#ffd36b', '#ff8fa3', '#9be3ff'][i % 3], 1.8), -1.0 + i * 0.4, 2.25, 0.48, 6, 4));
    const r = rng(o.seed || 4);
    for (let i = 0; i < 5; i++) g.add(box(0.25, 0.2 + r() * 0.15, 0.25, toon(['#f2c33d', '#c0443f', '#e9dcc0', '#9be37e'][Math.floor(r() * 4)]), -0.8 + i * 0.4, 1.05, -0.2));
    if (o.sign) { const l = label(this.T(o.sign), 1.8, 0.4, { bg: o.signBg || '#fff3c4', px: 44 }); l.position.set(0, 2.05, 0.46); g.add(l); }
    return g;
  }
  booth(o = {}) {
    // a game booth: counter + back wall with targets drawn by kind
    const g = G([{ x: 0, z: 0, hx: 1.6, hz: 0.5 }]);
    const c1 = o.color || '#4a90d9';
    g.add(box(3.2, 1.0, 0.6, toon('#f6f3ea'), 0, 0.5, 0.2));
    g.add(box(3.24, 0.08, 0.7, toon(c1), 0, 1.04, 0.2));
    g.add(box(3.2, 2.6, 0.1, toon('#2a2440'), 0, 1.3, -1.6));
    for (const s of [-1, 1]) g.add(box(0.1, 3.0, 2.0, toon(c1), s * 1.6, 1.5, -0.6));
    for (let i = 0; i < 8; i++) { const s = box(0.42, 0.06, 2.2, toon(i % 2 ? '#f6f3ea' : c1), -1.47 + i * 0.42, 3.1, -0.6); s.rotation.x = 0.1; g.add(s); }
    const kind = o.kind || 'ring';
    if (kind === 'ring') for (let i = 0; i < 12; i++) g.add(cyl(0.05, 0.07, 0.3, toon(['#f2c33d', '#9be37e', '#ff8fa3'][i % 3]), -1.0 + (i % 4) * 0.66, 0.15 + Math.floor(i / 4) * 0.0, -0.8 - Math.floor(i / 4) * 0.25, 8));
    if (kind === 'target') for (let i = 0; i < 4; i++) { const t = cyl(0.25, 0.25, 0.04, toon(i % 2 ? '#e2574c' : '#f6f3ea'), -1.0 + i * 0.66, 1.6, -1.52, 16); t.rotation.x = Math.PI / 2; g.add(t); }
    if (kind === 'balloon') for (let i = 0; i < 14; i++) g.add(sph(0.14, toon(['#e2574c', '#f2c33d', '#4a90d9', '#9be37e', '#ff8fa3'][i % 5]), -1.2 + (i % 7) * 0.4, 1.3 + Math.floor(i / 7) * 0.5, -1.45, 8, 6));
    if (kind === 'pond') { /* fishing booth uses pond() instead */ }
    if (o.sign) { const l = label(this.T(o.sign), 2.6, 0.5, { bg: '#fff3c4', px: 50 }); l.position.set(0, 2.8, 0.36); g.add(l); }
    for (let i = 0; i < 8; i++) g.add(sph(0.06, glow(['#ffd36b', '#ff8fa3', '#9be3ff'][i % 3], 1.8), -1.5 + i * 0.43, 2.75, 0.42, 6, 4));
    return g;
  }
  carousel() {
    const g = G([{ x: 0, z: 0, hx: 2.4, hz: 2.4 }]);
    g.add(cyl(2.5, 2.6, 0.3, toon('#c9a25a'), 0, 0.15, 0, 24));
    const spin = new THREE.Group(); g.add(spin);
    spin.add(cyl(2.4, 2.4, 0.08, toon('#f6f3ea'), 0, 0.34, 0, 24));
    spin.add(cyl(0.2, 0.2, 3.2, toon('#e2574c'), 0, 1.9, 0, 10));
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.3, 16), toon('#e2574c')); canopy.position.y = 3.9; canopy.castShadow = true; spin.add(canopy);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; spin.add(sph(0.07, glow(i % 2 ? '#ffd36b' : '#ff8fa3', 2), Math.cos(a) * 2.75, 3.26, Math.sin(a) * 2.75, 6, 4)); }
    const horses = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pole = cyl(0.03, 0.03, 2.8, toon('#d6a94a'), Math.cos(a) * 1.8, 1.9, Math.sin(a) * 1.8, 6); spin.add(pole);
      const h = new THREE.Group(); h.position.set(Math.cos(a) * 1.8, 1.1, Math.sin(a) * 1.8); h.rotation.y = -a;
      const col = toon(['#f6f3ea', '#9be3ff', '#ffd36b', '#ff8fa3'][i % 4]);
      h.add(box(0.2, 0.25, 0.6, col, 0, 0, 0)); h.add(box(0.14, 0.3, 0.16, col, 0, 0.22, 0.3)); h.add(box(0.04, 0.3, 0.04, toon('#5e3a24'), 0.07, -0.25, 0.2));
      spin.add(h); horses.push([h, i]);
    }
    g.userData.animate = (t) => { spin.rotation.y = t * 0.45; horses.forEach(([h, i]) => (h.position.y = 1.1 + Math.sin(t * 2 + i) * 0.18)); };
    return g;
  }
  koraKora() {
    const g = G([{ x: 0, z: 0, hx: 3.4, hz: 1.4 }]);
    const steel = toon('#c9ced0');
    for (const s of [-1, 1]) for (const zz of [-1, 1]) { const leg = box(0.14, 5.4, 0.14, steel, s * 2.0, 2.5, zz * 1.1); leg.rotation.z = -s * 0.32; g.add(leg); }
    g.add(box(0.2, 0.2, 2.6, steel, 0, 5.0, 0));
    const swing = new THREE.Group(); swing.position.y = 5.0; g.add(swing);
    for (const zz of [-0.7, 0.7]) swing.add(box(0.08, 3.6, 0.08, steel, 0, -1.8, zz));
    const boat = new THREE.Group(); boat.position.y = -3.8; swing.add(boat);
    boat.add(box(5.2, 0.8, 1.6, toon('#c0443f'), 0, 0, 0));
    for (const s of [-1, 1]) { const tip = box(1.0, 0.8, 1.6, toon('#c0443f'), s * 2.9, 0.4, 0); tip.rotation.z = s * 0.6; boat.add(tip); }
    boat.add(box(5.0, 0.12, 1.66, toon('#f2c33d'), 0, 0.42, 0));
    for (let i = 0; i < 12; i++) boat.add(sph(0.06, glow(['#ffd36b', '#9be3ff', '#ff8fa3'][i % 3], 2), -2.4 + i * 0.44, 0.5, 0.84, 5, 4));
    g.userData.animate = (t) => { swing.rotation.z = Math.sin(t * 0.9) * 0.75; };
    return g;
  }
  ferrisWheel() {
    const g = G([{ x: 0, z: 0, hx: 1.6, hz: 0.8 }]);
    const steel = toon('#d8dcd9');
    for (const s of [-1, 1]) for (const zz of [-0.5, 0.5]) { const leg = box(0.14, 6.6, 0.14, steel, s * 1.4, 3.1, zz); leg.rotation.z = -s * 0.22; g.add(leg); }
    const wheel = new THREE.Group(); wheel.position.y = 6.2; g.add(wheel);
    const R = 4.8;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 6, 48), steel); wheel.add(ring);
    const cars = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const sp = box(0.06, R, 0.06, steel, Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); sp.rotation.z = a - Math.PI / 2; wheel.add(sp);
      wheel.add(sph(0.09, glow(['#ffd36b', '#ff8fa3', '#9be3ff'][i % 3], 2.2), Math.cos(a) * R, Math.sin(a) * R, 0.1, 6, 4));
      const car = new THREE.Group(); car.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      car.add(box(0.7, 0.6, 0.7, toon(['#e2574c', '#4a90d9', '#f2c33d', '#5fb36a'][i % 4]), 0, -0.45, 0));
      wheel.add(car); cars.push(car);
    }
    g.userData.animate = (t) => { wheel.rotation.z = t * 0.12; cars.forEach((c) => (c.rotation.z = -wheel.rotation.z)); };
    return g;
  }
  stage(o = {}) {
    const w = o.w || 7;
    const g = G([{ x: 0, z: -1.2, hx: w / 2, hz: 1.4 }]);
    g.add(box(w, 1.0, 3.0, this.B.wood('#5e3a24'), 0, 0.5, -1.2));
    g.add(box(w, 4.0, 0.15, toon('#2a2440'), 0, 3.0, -2.6));
    for (const s of [-1, 1]) { g.add(box(0.2, 4.6, 0.2, toon('#c0443f'), s * w / 2, 2.3, 0.2)); g.add(box(1.2, 3.6, 0.1, toon('#8a2a3a'), s * (w / 2 - 0.6), 3.0, -2.5)); }
    g.add(box(w + 0.4, 0.5, 0.25, toon('#c0443f'), 0, 4.75, 0.2));
    for (let i = 0; i < 14; i++) g.add(sph(0.08, glow(['#ffd36b', '#ff8fa3', '#9be3ff'][i % 3], 2.2), -w / 2 + 0.3 + i * (w - 0.6) / 13, 4.45, 0.36, 6, 4));
    if (o.sign) { const l = label(this.T(o.sign), w * 0.7, 0.8, { bg: '#2a2440', color: '#ffd36b', px: 60 }); l.position.set(0, 3.9, -2.5); g.add(l); }
    g.add(box(1.6, 0.25, 0.6, toon('#3a3a38'), 0, 1.12, -0.2)); // speaker / table
    return g;
  }
  pond(o = {}) {
    const r = o.r || 2.0;
    const g = G([{ x: 0, z: 0, hx: r * 0.9, hz: r * 0.9 }]);
    g.add(cyl(r + 0.15, r + 0.2, 0.5, toon('#4a90d9'), 0, 0.25, 0, 28));
    const water = cyl(r, r, 0.02, toon('#7ec8e3', { emissive: '#2a6a8a', emissiveIntensity: 0.3 }), 0, 0.47, 0, 28); water.castShadow = false; g.add(water);
    const fish = [];
    const r2 = rng(6);
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Group(); const col = toon(['#ff8f3a', '#f2c33d', '#e2574c', '#f6f3ea'][i % 4]);
      f.add(sph(0.12, col, 0, 0, 0, 8, 6)).scale.set(1.6, 0.6, 0.9);
      const tail = box(0.1, 0.12, 0.02, col, -0.2, 0, 0); f.add(tail);
      f.position.y = 0.48; g.add(f); fish.push({ f, a: r2() * 6.28, rr: 0.4 + r2() * (r - 0.7), sp: 0.3 + r2() * 0.4 });
    }
    // pool lip, lily pads, bucket of catches, stool, net, stacked cups — so it reads as a stall, not a water disc
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r + 0.18, 0.07, 6, 32), toon('#f6f1e4')); lip.rotation.x = Math.PI / 2; lip.position.y = 0.5; lip.castShadow = true; g.add(lip);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; const pad = cyl(0.16, 0.16, 0.012, toon('#4f9a5c'), Math.cos(a) * (r * 0.62), 0.484, Math.sin(a) * (r * 0.62), 10); pad.castShadow = false; g.add(pad); }
    const bx = r * 0.8, bz = r + 0.55;
    const bucket = new THREE.Group(); bucket.position.set(bx, 0, bz);
    const bucketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.2, 0.42, 14, 1, true), toon('#d8453c', { side: THREE.DoubleSide })); bucketBody.position.y = 0.21; bucketBody.castShadow = true; bucket.add(bucketBody);
    bucket.add(cyl(0.2, 0.2, 0.02, toon('#a8332c'), 0, 0.01, 0, 14));
    const wat = cyl(0.25, 0.25, 0.02, toon('#7ec8e3'), 0, 0.3, 0, 14); wat.castShadow = false; bucket.add(wat);
    const rimB = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.018, 5, 18), toon('#f6f1e4')); rimB.rotation.x = Math.PI / 2; rimB.position.y = 0.42; bucket.add(rimB);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.014, 5, 14, Math.PI), toon('#cfcac0')); handle.position.y = 0.42; handle.rotation.z = 0; bucket.add(handle);
    for (let i = 0; i < 2; i++) { const bf = sph(0.09, toon(i ? '#ff8f3a' : '#f2c33d'), (i ? 0.07 : -0.08), 0.31, (i ? -0.05 : 0.05), 8, 6); bf.scale.set(1.5, 0.5, 0.8); bf.rotation.y = i ? 0.6 : -0.4; bucket.add(bf); }
    g.add(bucket);
    const stool = new THREE.Group(); stool.position.set(-r * 0.85, 0, r + 0.55);
    stool.add(cyl(0.2, 0.2, 0.05, toon('#8a5a3a'), 0, 0.42, 0, 10));
    for (const [sx, sz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) stool.add(cyl(0.02, 0.02, 0.42, toon('#6d4428'), sx, 0.21, sz, 5));
    g.add(stool);
    const net = new THREE.Group(); net.position.set(-r * 0.85 - 0.45, 0, r + 0.2); net.rotation.z = -0.35;
    net.add(cyl(0.012, 0.012, 1.1, toon('#8a5a3a'), 0, 0.55, 0, 5));
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.01, 4, 12), toon('#cfcac0')); hoop.position.y = 1.12; hoop.rotation.x = Math.PI / 2; net.add(hoop);
    g.add(net);
    g.userData.fish = fish; g.userData.water = water;
    g.userData.animate = (t) => { for (const q of fish) { const a = q.a + t * q.sp; q.f.position.x = Math.cos(a) * q.rr; q.f.position.z = Math.sin(a) * q.rr; q.f.rotation.y = -a - Math.PI / 2; } };
    return g;
  }
  ticketBooth(o = {}) {
    const g = G([{ x: 0, z: 0, hx: 0.8, hz: 0.7 }]);
    g.add(box(1.6, 2.2, 1.4, toon(o.color || '#f2c33d'), 0, 1.1, 0));
    g.add(box(0.9, 0.6, 0.05, toon('#2c3a36'), 0, 1.35, 0.71));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.8, 4), toon('#c0443f')); roof.position.y = 2.6; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
    if (o.sign) { const l = label(this.T(o.sign), 1.4, 0.32, { bg: '#fff3c4', px: 44 }); l.position.set(0, 1.9, 0.72); g.add(l); }
    return g;
  }
  balloons() {
    const g = G([{ x: 0, z: 0, hx: 0.25, hz: 0.25 }]);
    g.add(box(0.5, 0.9, 0.4, this.B.wood('#8a5a3a'), 0, 0.45, 0));
    const b = [];
    for (let i = 0; i < 9; i++) { const s = sph(0.17, toon(['#e2574c', '#f2c33d', '#4a90d9', '#9be37e', '#ff8fa3'][i % 5]), (i % 3 - 1) * 0.3, 2.0 + Math.floor(i / 3) * 0.3, (i % 2) * 0.2, 8, 6); g.add(s); b.push(s); g.add(box(0.005, 1.0, 0.005, toon('#f6f3ea'), s.position.x * 0.5, 1.4, s.position.z * 0.5)); }
    g.userData.animate = (t) => b.forEach((s, i) => (s.position.y += Math.sin(t * 1.5 + i) * 0.0008));
    return g;
  }

  photo(o = {}) {
    // a loose photograph lying on a surface (pick-up)
    const g = G();
    const p = plane(0.22, 0.17, toon('#ffffff', { map: familyPhoto(o.variant || 'mbah'), unique: true })); p.rotation.x = -Math.PI / 2; p.rotation.z = 0.3; p.position.y = 0.01; g.add(p);
    const glowRing = mk(new THREE.RingGeometry(0.16, 0.2, 20), toon('#fff3c4', { emissive: '#fff3c4', emissiveIntensity: 1, transparent: true, opacity: 0.6 }), false); glowRing.rotation.x = -Math.PI / 2; glowRing.position.y = 0.005; glowRing.userData.noOutline = true; g.add(glowRing);
    g.userData.animate = (t) => { glowRing.material.opacity = 0.35 + Math.sin(t * 3) * 0.25; };
    return g;
  }
  kettleProp() { const g = G(); g.add(cyl(0.12, 0.15, 0.2, toon('#9aa3a6'), 0, 0.1, 0, 12)); g.add(box(0.14, 0.03, 0.03, toon('#9aa3a6'), 0.17, 0.15, 0)); return g; }
  codeBox() {
    const g = G();
    g.add(box(0.36, 0.18, 0.26, this.B.wood('#5e3a24'), 0, 0.09, 0));
    g.add(box(0.12, 0.08, 0.02, toon('#c9a25a'), 0, 0.12, 0.135));
    return g;
  }
  tokenProp() {
    const g = G();
    const coin = new THREE.Group(); coin.position.y = 0.9; g.add(coin);
    const c = cyl(0.16, 0.16, 0.04, toon('#f2c33d', { emissive: '#f2c33d', emissiveIntensity: 0.6 }), 0, 0, 0, 20); c.rotation.x = Math.PI / 2; coin.add(c);
    const pole = cyl(0.015, 0.015, 0.7, toon('#c0443f'), 0, 0.35, 0, 6); g.add(pole);
    g.userData.animate = (t) => { coin.rotation.y = t * 2.5; coin.position.y = 0.9 + Math.sin(t * 2) * 0.05; };
    return g;
  }
  loudspeaker() {
    const g = G([{ x: 0, z: 0, hx: 0.15, hz: 0.15 }]);
    g.add(cyl(0.05, 0.06, 3.2, toon('#9aa3a6'), 0, 1.6, 0, 8));
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 10, 1, true), toon('#d8dcd9')); h.rotation.z = s * Math.PI / 2; h.position.set(s * 0.22, 3.1, 0); h.castShadow = true; g.add(h); }
    return g;
  }
  bale() { return this.B.bale(); }

  // ── archive / dream (Finale) ───────────────────────────────
  memoryBoard(o = {}) {
    const w = o.w || 3.2;
    const g = G([{ x: 0, z: 0, hx: w / 2, hz: 0.1 }]);
    g.add(box(w + 0.12, 2.0, 0.06, this.B.wood('#5e3a24'), 0, 1.6, 0));
    g.add(plane(w, 1.88, toon('#b98a5c'), 0, 1.6, 0.035));
    const r = rng(14);
    for (let i = 0; i < 12; i++) {
      const p = plane(0.32, 0.24, toon(['#f6f3ea', '#fff3c4', '#e9d8c4'][i % 3]), -w / 2 + 0.35 + (i % 6) * (w - 0.6) / 5 + (r() - 0.5) * 0.1, 1.15 + Math.floor(i / 6) * 0.8 + (r() - 0.5) * 0.15, 0.04);
      p.rotation.z = (r() - 0.5) * 0.25; g.add(p);
      g.add(sph(0.025, toon('#c0443f'), p.position.x, p.position.y + 0.1, 0.06, 6, 4));
    }
    return g;
  }
  fragment(o = {}) {
    // a floating dream fragment: a piece of an earlier world, slowly turning
    const g = G();
    const inner = new THREE.Group(); inner.position.y = o.y ?? 1.6; g.add(inner);
    const kind = o.kind || 'desk';
    if (kind === 'desk') { inner.add(box(1.2, 0.06, 0.6, toon('#f0eee4'), 0, 0, 0)); inner.add(box(0.42, 0.34, 0.36, toon('#d8d0b8'), 0, 0.2, 0)); }
    if (kind === 'lantern') inner.add(this.B.lantern());
    if (kind === 'chalk') inner.add(box(1.4, 0.8, 0.05, toon('#2f4a40'), 0, 0, 0));
    if (kind === 'photo') { inner.add(box(0.6, 0.48, 0.04, this.B.wood('#5e3a24'), 0, 0, 0)); inner.add(plane(0.5, 0.38, toon('#ffffff', { map: familyPhoto('mbah'), unique: true }), 0, 0, 0.03)); }
    if (kind === 'horse') { const c = toon('#ffd36b'); inner.add(box(0.25, 0.3, 0.7, c, 0, 0, 0)); inner.add(box(0.16, 0.35, 0.18, c, 0, 0.25, 0.35)); }
    if (kind === 'gaco') inner.add(box(0.3, 0.05, 0.25, toon('#b4573a'), 0, 0, 0));
    if (kind === 'radio') inner.add(box(0.5, 0.3, 0.16, toon('#7a2a2c'), 0, 0, 0));
    const s = o.s || 1; inner.scale.setScalar(s);
    const ph = (o.seed || 0) * 1.7;
    g.userData.animate = (t) => { inner.rotation.y = t * 0.3 + ph; inner.position.y = (o.y ?? 1.6) + Math.sin(t * 0.8 + ph) * 0.15; };
    return g;
  }
  portal(o = {}) {
    const g = G();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.12, 8, 40), glow(o.color || '#9be3ff', 1.6)); ring.position.y = 1.4; g.add(ring);
    const disc = mk(new THREE.CircleGeometry(1.1, 32), toon(o.color || '#9be3ff', { emissive: o.color || '#9be3ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.55 }), false); disc.position.y = 1.4; disc.userData.noOutline = true; g.add(disc);
    g.userData.animate = (t) => { ring.rotation.z = t * 0.6; disc.material.opacity = 0.45 + Math.sin(t * 2) * 0.1; };
    return g;
  }
}
