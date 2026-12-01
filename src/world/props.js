import * as THREE from 'three';
import { toon, flat, textTexture, screenTexture } from '../core/materials.js';
import { PALETTE as P } from '../data/palette.js';

// Procedural prop library. Each builder returns a Group whose
// userData.colliders lists local-space boxes {x,z,hx,hz}.
// These are intentional stylised stand-ins; any of them can be replaced by
// a GLB of the same footprint later without touching gameplay code.

function mesh(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
export function box(w, h, d, mat, x = 0, y = 0, z = 0, opts) {
  const m = mesh(new THREE.BoxGeometry(w, h, d), mat, opts);
  m.position.set(x, y, z);
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 16) {
  const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}
function group(colliders = []) {
  const g = new THREE.Group();
  g.userData.colliders = colliders;
  return g;
}

// ── Desk + chair + CRT ───────────────────────────────────────
export function crt(lines = ['>_']) {
  const g = group();
  const body = toon(P.crt);
  g.add(box(0.42, 0.34, 0.36, body, 0, 0.2, -0.02));
  g.add(box(0.3, 0.26, 0.2, body, 0, 0.19, -0.26)); // tapered back
  g.add(box(0.2, 0.03, 0.2, toon(P.deskEdge), 0, 0.015, -0.05));
  const tex = screenTexture(lines);
  const screen = mesh(new THREE.PlaneGeometry(0.33, 0.25), flat('#ffffff', { map: tex, unique: true }), { cast: false });
  screen.position.set(0, 0.21, 0.161);
  g.add(screen);
  // keyboard
  g.add(box(0.42, 0.025, 0.14, body, 0, 0.012, 0.3));
  g.add(box(0.38, 0.012, 0.1, toon('#bdb59c'), 0, 0.03, 0.3));
  g.userData.screen = screen;
  return g;
}

export function setScreen(crtGroup, lines) {
  const s = crtGroup.userData.screen;
  if (!s) return;
  s.material.map?.dispose();
  s.material.map = screenTexture(lines);
  s.material.needsUpdate = true;
}

export function chair({ tilt = 0 } = {}) {
  const g = group();
  const dark = toon(P.metalDark);
  const seat = toon('#56625e');
  g.add(cyl(0.03, 0.03, 0.36, toon(P.metal), 0, 0.24, 0, 8));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = box(0.03, 0.03, 0.28, dark, Math.sin(a) * 0.13, 0.05, Math.cos(a) * 0.13);
    leg.rotation.y = a; g.add(leg);
  }
  const top = new THREE.Group(); top.position.y = 0.44; top.rotation.z = tilt; g.add(top);
  top.add(box(0.46, 0.07, 0.44, seat, 0, 0, 0));
  top.add(box(0.44, 0.44, 0.06, seat, 0, 0.3, -0.21));
  top.add(box(0.03, 0.18, 0.03, dark, 0, 0.08, -0.2));
  for (const s of [-1, 1]) top.add(box(0.04, 0.03, 0.3, dark, 0.24 * s, 0.16, -0.02));
  return g;
}

export function desk() {
  const g = group();
  const topM = toon(P.desk);
  g.add(box(1.5, 0.05, 0.76, topM, 0, 0.745, 0));
  g.add(box(1.5, 0.02, 0.77, toon(P.deskEdge), 0, 0.715, 0));
  g.add(box(0.4, 0.68, 0.7, topM, 0.52, 0.36, 0));      // drawer pedestal
  for (let i = 0; i < 3; i++) g.add(box(0.36, 0.005, 0.01, toon(P.ink), 0.52, 0.2 + i * 0.2, 0.352));
  g.add(box(0.04, 0.72, 0.04, toon(P.metal), -0.7, 0.36, 0.33));
  g.add(box(0.04, 0.72, 0.04, toon(P.metal), -0.7, 0.36, -0.33));
  g.add(box(1.0, 0.4, 0.02, topM, -0.15, 0.5, -0.36));  // modesty panel
  return g;
}

function deskClutter(seed) {
  const g = new THREE.Group();
  const r = (n) => ((Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  // paper stack
  const papers = box(0.22, 0.03, 0.3, toon('#f7f4ea'), -0.5, 0.785, 0.05);
  papers.rotation.y = (r(1) - 0.5) * 0.5; g.add(papers);
  // mug
  if (r(2) > 0.35) {
    const mug = cyl(0.04, 0.04, 0.09, toon(r(3) > 0.5 ? P.red : '#e9e2cf'), 0.25, 0.815, 0.2, 12); g.add(mug);
  }
  // desk lamp
  if (r(4) > 0.5) {
    const lampM = toon('#2f4a42');
    g.add(cyl(0.07, 0.08, 0.02, lampM, 0.55, 0.78, -0.2));
    const arm = box(0.02, 0.32, 0.02, lampM, 0.55, 0.93, -0.2); arm.rotation.x = 0.3; g.add(arm);
    const shade = cyl(0.03, 0.08, 0.1, lampM, 0.55, 1.08, -0.14); shade.rotation.x = 0.9; g.add(shade);
  }
  return g;
}

/**
 * Four desks around a cross partition. Seats face outward on the long sides.
 * opts.screens: 4 arrays of lines (or null)  opts.seats: which seats get chairs
 */
export function deskPod(opts = {}) {
  const g = group([{ x: 0, z: 0, hx: 1.62, hz: 0.88 }]);
  const part = toon(P.partition);
  const trim = toon(P.metal);
  g.add(box(3.3, 1.22, 0.06, part, 0, 0.61, 0));
  g.add(box(3.32, 0.04, 0.08, trim, 0, 1.24, 0));
  g.add(box(0.06, 1.22, 1.6, part, 0, 0.61, 0));
  g.add(box(0.08, 0.04, 1.62, trim, 0, 1.24, 0));
  const slots = [
    { x: -0.8, z: 0.45, ry: 0 }, { x: 0.8, z: 0.45, ry: 0 },
    { x: -0.8, z: -0.45, ry: Math.PI }, { x: 0.8, z: -0.45, ry: Math.PI },
  ];
  g.userData.crts = [];
  g.userData.seats = [];
  slots.forEach((s, i) => {
    const d = desk(); d.position.set(s.x, 0, s.z); d.rotation.y = s.ry;
    if (s.x > 0) d.scale.x = -1;
    g.add(d);
    const scr = opts.screens ? opts.screens[i] : null;
    const c = crt(scr || ['', '  NO SIGNAL']);
    c.position.set(s.x - Math.sign(s.x) * 0.15, 0.77, s.z - Math.cos(s.ry) * 0.12);
    c.rotation.y = s.ry; g.add(c);
    g.userData.crts.push(c);
    const cl = deskClutter(i + (opts.seed || 0)); cl.position.set(s.x, 0, s.z); cl.rotation.y = s.ry;
    if (s.x > 0) cl.scale.x = -1;
    g.add(cl);
    if (!opts.noChairs || !opts.noChairs.includes(i)) {
      const ch = chair({ tilt: opts.tilt && opts.tilt[i] ? opts.tilt[i] : 0 });
      const out = s.z > 0 ? 1 : -1;
      ch.position.set(s.x, 0, s.z + out * 0.8);
      ch.rotation.y = out > 0 ? Math.PI : 0;
      if (opts.chairYaw && opts.chairYaw[i]) ch.rotation.y += opts.chairYaw[i];
      g.add(ch);
      g.userData.seats.push(ch);
    }
  });
  return g;
}

// ── Supervisor's desk ────────────────────────────────────────
export function supervisorDesk(labelText = 'SUPERVISOR') {
  const g = group([{ x: 0, z: 0, hx: 1.3, hz: 0.58 }]);
  const wood = toon(P.walnut);
  const woodDark = toon('#5e4535');
  g.add(box(2.5, 0.08, 1.1, wood, 0, 0.76, 0));
  g.add(box(2.4, 0.66, 0.06, woodDark, 0, 0.38, 0.5));
  g.add(box(0.06, 0.72, 1.0, woodDark, -1.18, 0.36, 0));
  g.add(box(0.06, 0.72, 1.0, woodDark, 1.18, 0.36, 0));
  // nameplate
  const plate = box(0.42, 0.08, 0.04, toon('#c9b37a'), -0.55, 0.84, 0.42); plate.rotation.x = -0.3; g.add(plate);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.07), flat('#ffffff', {
    map: textTexture(labelText, { width: 256, height: 48, font: '30px "Silkscreen"', color: '#3a2e1c', bg: '#c9b37a' }),
    unique: true,
  }));
  label.position.set(-0.55, 0.845, 0.443); label.rotation.x = -0.3; g.add(label);
  // tidy papers + pen
  g.add(box(0.3, 0.02, 0.4, toon('#f7f4ea'), 0.2, 0.81, 0.05));
  const pen = cyl(0.008, 0.008, 0.16, toon(P.ink), 0.42, 0.825, 0.05, 6); pen.rotation.z = Math.PI / 2; g.add(pen);
  // in-tray
  g.add(box(0.36, 0.06, 0.28, toon(P.metal), -0.85, 0.83, -0.15));
  return g;
}

// Photo frame with swappable picture (used by an anomaly)
export function photoTexture(variant) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = '#d9d3bf'; g.fillRect(0, 0, 256, 200);
  g.fillStyle = '#b8c4b0'; g.fillRect(0, 130, 256, 70); // floor
  g.strokeStyle = '#2a302d'; g.lineWidth = 4; g.lineCap = 'round';
  // the same office chair, centre
  g.fillStyle = '#56625e';
  g.fillRect(100, 108, 56, 12); g.fillRect(104, 60, 48, 50);
  g.beginPath(); g.moveTo(128, 120); g.lineTo(128, 150); g.moveTo(108, 156); g.lineTo(148, 156); g.stroke();
  if (variant === 'figure') {
    // someone is sitting in it now — dark bob, teal lanyard
    g.fillStyle = '#f2f0e8'; g.fillRect(110, 72, 36, 42);
    g.fillStyle = '#3c9a86'; g.fillRect(126, 74, 4, 22);
    g.fillStyle = '#f4f1e6'; g.fillRect(122, 94, 12, 14);
    g.fillStyle = '#f1cfb3'; g.beginPath(); g.arc(128, 56, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1f2326'; g.beginPath(); g.arc(128, 51, 16, Math.PI, 0); g.fill();
    g.fillRect(112, 50, 6, 20); g.fillRect(138, 50, 6, 20);
    g.fillStyle = '#2b3134'; g.fillRect(112, 112, 32, 10);
  }
  // photo grain
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * 256, Math.random() * 200, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function photoFrame() {
  const g = group();
  const frame = toon('#3b2e26');
  const back = box(0.26, 0.21, 0.025, frame, 0, 0.105, 0); back.rotation.x = -0.18; g.add(back);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.17), flat('#ffffff', { map: photoTexture('empty'), unique: true }));
  pic.position.set(0, 0.107, 0.015); pic.rotation.x = -0.18; g.add(pic);
  const leg = box(0.03, 0.18, 0.02, frame, 0, 0.09, -0.06); leg.rotation.x = 0.4; g.add(leg);
  g.userData.picture = pic;
  return g;
}

// ── Reception ────────────────────────────────────────────────
export function receptionCounter() {
  const g = group([{ x: 0, z: 0, hx: 0.42, hz: 1.45 }, { x: 0.85, z: -1.25, hx: 0.85, hz: 0.32 }]);
  const front = toon(P.partition);
  const top = toon(P.desk);
  g.add(box(0.7, 1.02, 2.8, front, 0, 0.51, 0));
  g.add(box(0.84, 0.06, 2.9, top, 0, 1.05, 0));
  g.add(box(1.5, 1.02, 0.5, front, 0.85, 0.51, -1.25));
  g.add(box(1.6, 0.06, 0.64, top, 0.85, 1.05, -1.25));
  // horizontal fluting lines on the front
  for (let i = 0; i < 4; i++) g.add(box(0.012, 0.02, 2.82, toon('#3d6255'), -0.35, 0.2 + i * 0.2, 0));
  // service bell
  g.add(cyl(0.05, 0.06, 0.02, toon(P.metal), 0.1, 1.09, 0.9));
  const bell = mesh(new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon('#d9c27a'));
  bell.position.set(0.1, 1.1, 0.9); g.add(bell);
  return g;
}

export function idCard() {
  const g = group();
  const card = box(0.09, 0.006, 0.13, toon('#f4f1e6'), 0, 0.003, 0);
  g.add(card);
  g.add(box(0.05, 0.007, 0.045, toon(P.red), 0, 0.004, -0.02));
  const strap = mesh(new THREE.TorusGeometry(0.11, 0.008, 4, 20, Math.PI * 1.6), toon('#3c9a86'));
  strap.rotation.x = Math.PI / 2; strap.position.set(0, 0.006, -0.16); g.add(strap);
  return g;
}

export function memo() {
  const g = group();
  const p = box(0.22, 0.004, 0.3, toon('#fbf8ee'), 0, 0.002, 0); g.add(p);
  for (let i = 0; i < 6; i++) g.add(box(0.15, 0.0045, 0.008, toon('#8a8f88'), -0.01, 0.004, -0.1 + i * 0.035));
  g.add(box(0.06, 0.005, 0.03, toon(P.red), 0.06, 0.005, 0.11));
  return g;
}

// ── Architecture-ish props ───────────────────────────────────
export function elevator() {
  const g = group();
  const metal = toon('#a7b2ae');
  const frame = toon('#6f7d78');
  g.add(box(2.2, 2.9, 0.2, frame, 0, 1.45, 0));
  g.add(box(0.85, 2.5, 0.06, metal, -0.43, 1.25, 0.11));
  g.add(box(0.85, 2.5, 0.06, metal, 0.43, 1.25, 0.11));
  g.add(box(0.012, 2.5, 0.07, toon(P.ink), 0, 1.25, 0.12));
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.18), flat('#ffffff', {
    map: textTexture('B9', { width: 128, height: 48, font: '40px "VT323"', color: '#ff9a6a', bg: '#2a1c18' }), unique: true,
  }));
  disp.position.set(0, 2.72, 0.105); g.add(disp);
  const panel = box(0.12, 0.3, 0.04, frame, 1.3, 1.25, 0.1); g.add(panel);
  g.add(cyl(0.025, 0.025, 0.02, toon('#ffcf7a', { emissive: '#ffb347', emissiveIntensity: 0.8 }), 1.3, 1.28, 0.125, 10));
  g.children[g.children.length - 1].rotation.x = Math.PI / 2;
  return g;
}

export function filingCabinet({ label = false, open = false } = {}) {
  const g = group([{ x: 0, z: 0, hx: 0.25, hz: 0.33 }]);
  const m = toon('#9aa79f');
  g.add(box(0.48, 1.32, 0.62, m, 0, 0.66, 0));
  if (label) g.add(box(0.2, 0.06, 0.01, toon(P.red), 0, 1.2, 0.315));
  if (open) {
    const drawer = box(0.42, 0.28, 0.5, m, 0, 0.86, 0.3); g.add(drawer);
    g.add(box(0.36, 0.22, 0.02, toon('#efe9d6'), 0, 0.98, 0.2));
    g.add(box(0.36, 0.2, 0.02, toon('#e6dcc0'), 0, 0.97, 0.3));
  }
  for (let i = 0; i < 4; i++) {
    g.add(box(0.44, 0.005, 0.01, toon(P.ink), 0, 0.33 * i + 0.33, 0.312));
    g.add(box(0.12, 0.025, 0.02, toon(P.metalDark), 0, 0.33 * i + 0.2, 0.32));
    g.add(box(0.08, 0.04, 0.005, toon('#f1ecd9'), 0, 0.33 * i + 0.25, 0.313));
  }
  return g;
}

export function plant(scale = 1) {
  const g = group([{ x: 0, z: 0, hx: 0.28 * scale, hz: 0.28 * scale }]);
  g.add(cyl(0.24, 0.18, 0.42, toon(P.pot), 0, 0.21, 0, 14));
  g.add(cyl(0.25, 0.25, 0.04, toon('#b07a52'), 0, 0.42, 0, 14));
  g.add(cyl(0.22, 0.22, 0.02, toon('#5a4535'), 0, 0.43, 0, 14));
  const leafA = toon(P.plant), leafB = toon(P.plantDark);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + i;
    const h = 0.6 + (i % 3) * 0.25;
    const l = mesh(new THREE.ConeGeometry(0.11, 0.7, 5), i % 2 ? leafA : leafB);
    l.position.set(Math.cos(a) * 0.12, 0.43 + h * 0.5, Math.sin(a) * 0.12);
    l.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5);
    l.scale.set(1, h / 0.7, 0.35);
    g.add(l);
  }
  g.scale.setScalar(scale);
  return g;
}

export function waterCooler() {
  const g = group([{ x: 0, z: 0, hx: 0.22, hz: 0.22 }]);
  g.add(box(0.38, 1.0, 0.38, toon('#e7e3d7'), 0, 0.5, 0));
  g.add(box(0.3, 0.05, 0.05, toon(P.metalDark), 0, 0.82, 0.2));
  const bottle = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 16), toon('#9fd8e6', { transparent: true, opacity: 0.7 }));
  bottle.position.y = 1.23; g.add(bottle);
  bottle.userData.noOutline = false;
  g.add(cyl(0.05, 0.15, 0.07, toon('#9fd8e6'), 0, 1.03, 0));
  return g;
}

export function column() {
  const g = group([{ x: 0, z: 0, hx: 0.36, hz: 0.36 }]);
  g.add(box(0.7, 3.8, 0.7, toon(P.wall), 0, 1.9, 0));
  g.add(box(0.74, 0.14, 0.74, toon(P.wallTrim), 0, 0.07, 0));
  return g;
}

export function wallClock() {
  const g = group();
  g.add(cyl(0.34, 0.34, 0.07, toon('#f6f3ea'), 0, 0, 0, 32));
  g.children[0].rotation.x = Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 40), toon(P.ink));
  g.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const t = box(0.018, i % 3 ? 0.04 : 0.07, 0.01, toon(P.ink), Math.sin(a) * 0.27, Math.cos(a) * 0.27, 0.04);
    t.rotation.z = -a; g.add(t);
  }
  const hand = (len, w, color, z) => {
    const pivot = new THREE.Group(); pivot.position.z = z;
    const h = box(w, len, 0.01, toon(color), 0, len / 2 - 0.03, 0, { cast: false }); pivot.add(h);
    g.add(pivot); return pivot;
  };
  g.userData.hour = hand(0.17, 0.03, P.ink, 0.045);
  g.userData.minute = hand(0.25, 0.022, P.ink, 0.05);
  g.userData.second = hand(0.28, 0.008, P.red, 0.055);
  g.add(cyl(0.02, 0.02, 0.02, toon(P.red), 0, 0, 0.06, 10));
  g.children[g.children.length - 1].rotation.x = Math.PI / 2;
  return g;
}

export function letterBoard(lines = ['SUBLEVEL 9']) {
  const g = group();
  g.add(box(1.3, 0.95, 0.05, toon('#3b2e26'), 0, 0, 0));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.85), flat('#ffffff', {
    map: textTexture(lines, { width: 512, height: 360, font: '34px "VT323"', color: '#f2efe4', bg: '#2a2f2d', align: 'left', padding: 26 }),
    unique: true,
  }));
  face.position.z = 0.028; g.add(face);
  return g;
}

export function framedPrint(colorA = P.mustard, colorB = P.partition) {
  const g = group();
  g.add(box(0.9, 1.15, 0.04, toon('#2f2a26'), 0, 0, 0));
  g.add(box(0.8, 1.05, 0.02, toon('#f2eee2'), 0, 0, 0.02));
  // abstract: a circle over a horizon — a "sun" that is slightly too low
  g.add(box(0.6, 0.35, 0.01, toon(colorB), 0, -0.22, 0.035));
  g.add(cyl(0.16, 0.16, 0.01, toon(colorA), 0, -0.05, 0.035, 24));
  g.children[g.children.length - 1].rotation.x = Math.PI / 2;
  return g;
}

export function ceilingLight(w = 2.4, d = 0.6) {
  const g = group();
  const housing = box(w + 0.1, 0.06, d + 0.1, toon('#c9c9bd'), 0, 0, 0, { cast: false });
  g.add(housing);
  const panel = mesh(new THREE.PlaneGeometry(w, d), flat(P.lightPanel), { cast: false, receive: false });
  panel.rotation.x = Math.PI / 2; panel.position.y = -0.031;
  g.add(panel);
  return g;
}

export function hiddenDoor(signText = 'ROOM 9') {
  const g = group([{ x: 0, z: 0, hx: 0.6, hz: 0.12 }]);
  const frame = toon('#7d8a84');
  g.add(box(1.24, 2.34, 0.08, frame, 0, 1.17, 0));
  g.userData.leaf = box(1.04, 2.22, 0.06, toon('#c8cdbf'), 0, 1.11, 0.03);
  g.add(g.userData.leaf);
  g.add(box(0.05, 0.16, 0.05, toon(P.metalDark), 0.4, 1.05, 0.08));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.12), flat('#ffffff', {
    map: textTexture(signText, { width: 320, height: 72, font: (signText.length > 8 ? '30px' : '40px') + ' "Silkscreen"', color: '#2a2f2d', bg: '#e9e4d2' }), unique: true,
  }));
  sign.position.set(0, 1.85, 0.065); g.add(sign);
  return g;
}

export function trashBin() {
  const g = group();
  g.add(cyl(0.15, 0.12, 0.34, toon(P.metalDark), 0, 0.17, 0, 14));
  g.add(cyl(0.13, 0.13, 0.01, toon('#f3efe3'), 0, 0.33, 0, 14));
  return g;
}

export function coatRack() {
  const g = group([{ x: 0, z: 0, hx: 0.2, hz: 0.2 }]);
  const m = toon('#4a3a30');
  g.add(cyl(0.025, 0.025, 1.8, m, 0, 0.9, 0, 8));
  g.add(cyl(0.22, 0.24, 0.04, m, 0, 0.02, 0, 16));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const h = box(0.02, 0.02, 0.2, m, Math.sin(a) * 0.08, 1.72, Math.cos(a) * 0.08); h.rotation.y = a; h.rotation.x = -0.4; g.add(h);
  }
  // a coat that is the same teal as your lanyard
  const coat = mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.9, 10, 1, true), toon('#3c9a86', { side: THREE.DoubleSide }));
  coat.position.set(0, 1.2, 0.12); g.add(coat);
  return g;
}

// ── Archive ──────────────────────────────────────────────────
function drawerTexture(len) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#9aa79f'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(37,48,44,0.6)';
  for (let i = 0; i <= 4; i++) g.fillRect(0, i * 64 - 1, 256, 2);
  g.fillRect(0, 0, 3, 256);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = '#56625e'; g.fillRect(104, i * 64 + 36, 48, 8);
    g.fillStyle = '#f1ecd9'; g.fillRect(112, i * 64 + 18, 32, 12);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 0.5, 1);
  return t;
}
export function archiveRow({ length = 10 } = {}) {
  const g = group([{ x: 0, z: 0, hx: length / 2, hz: 0.64 }]);
  const tex = drawerTexture(length);
  const side = toon('#ffffff', { map: tex, unique: true });
  const plain = toon('#8d9a92');
  const mats = [plain, plain, toon('#b9c2bb'), plain, side, side];
  const body = mesh(new THREE.BoxGeometry(length, 2.2, 1.24), mats); body.position.y = 1.1; g.add(body);
  g.add(box(length + 0.06, 0.06, 1.3, toon(P.metalDark), 0, 2.23, 0));
  // boxes of files on top
  for (let i = 0; i < length / 0.9; i++) {
    const b = box(0.38, 0.26, 0.32, toon(i % 3 ? '#c9b37a' : '#b49a62'), -length / 2 + 0.4 + i * 0.9, 2.39, (i % 2 ? 0.25 : -0.25));
    b.rotation.y = (i * 0.37) % 0.3; g.add(b);
  }
  return g;
}
export function archiveDesk({ screenLines = ['>_'] } = {}) {
  const g = group([{ x: 0, z: 0, hx: 1.0, hz: 0.45 }]);
  const wood = toon(P.walnut);
  g.add(box(2.0, 0.07, 0.85, wood, 0, 0.76, 0));
  g.add(box(0.06, 0.72, 0.8, toon('#5e4535'), -0.96, 0.36, 0));
  g.add(box(0.06, 0.72, 0.8, toon('#5e4535'), 0.96, 0.36, 0));
  g.add(box(1.9, 0.5, 0.05, toon('#5e4535'), 0, 0.45, -0.36));
  const c = crt(screenLines); c.position.set(0, 0.795, -0.1); g.add(c);
  g.userData.crt = c;
  g.add(box(0.3, 0.12, 0.38, toon('#c9b37a'), 0.65, 0.86, 0));
  return g;
}
export function deskLamp() {
  const g = group();
  const lampM = toon('#2f4a42');
  g.add(cyl(0.08, 0.09, 0.025, lampM, 0, 0.012, 0));
  const arm = box(0.02, 0.36, 0.02, lampM, 0, 0.18, 0); arm.rotation.x = 0.25; g.add(arm);
  const shade = cyl(0.035, 0.1, 0.12, lampM, 0, 0.36, 0.08); shade.rotation.x = 0.9; g.add(shade);
  const bulb = mesh(new THREE.SphereGeometry(0.035, 8, 6), toon('#fff1b8', { emissive: '#ffd36b', emissiveIntensity: 1.4 }), { cast: false });
  bulb.position.set(0, 0.33, 0.11); g.add(bulb);
  const glow = new THREE.PointLight('#ffd9a0', 2.2, 5, 1.6); glow.position.set(0, 0.3, 0.15); g.add(glow);
  return g;
}
export function railing({ length = 6 } = {}) {
  const g = group([{ x: 0, z: 0, hx: length / 2, hz: 0.08 }]);
  const m = toon(P.metalDark);
  g.add(box(length, 0.05, 0.06, m, 0, 1.0, 0));
  g.add(box(length, 0.03, 0.04, m, 0, 0.5, 0));
  for (let i = 0; i <= length; i++) g.add(box(0.04, 1.0, 0.04, m, -length / 2 + i, 0.5, 0));
  return g;
}
