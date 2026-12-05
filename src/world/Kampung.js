import * as THREE from 'three';
import { paintedSkyDome } from './sky.js';
import { toon, flat, textTexture } from '../core/materials.js';
import { CollisionWorld } from './Collision.js';
import { t, tr } from '../i18n/i18n.js';
import { GENERIC } from '../systems/GenericInteractions.js';
import { makeCourt, courtTexture } from '../minigames/taplakCourt.js';
import { batchStatic } from './batch.js';
import { kickBall, stepBall } from './BallPhysics.js';

// "kampung" world type: an outdoor dusk neighbourhood built from
// KAMPUNG_LAYOUT. Same interface as Environment (see Environment.js).
// Everything is procedural and stylised; any piece can be swapped for a
// GLB later (house, cart, palm…) by replacing its builder.

const facet = { flatShading: true };
function mk(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = mk(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 10) { const m = mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; }
function sph(r, mat, x = 0, y = 0, z = 0, ws = 10, hs = 8) { const m = mk(new THREE.SphereGeometry(r, ws, hs), mat); m.position.set(x, y, z); return m; }
function glow(color, intensity = 1.2) { return toon(color, { emissive: color, emissiveIntensity: intensity }); }

export function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(...repeat); tx.anisotropy = 4;
  return tx;
}
export function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// ── textures ────────────────────────────────────────────────
export function pavingTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a99e8c'; g.fillRect(0, 0, w, h);
    const r = rng(5);
    const rows = 8;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * 32;
      for (let x = -1; x < 8; x++) {
        const v = 150 + Math.floor(r() * 40);
        g.fillStyle = `rgb(${v + 12},${v + 4},${v - 10})`;
        g.beginPath();
        g.roundRect(x * 64 + off + 3, y * 64 + 3, 58, 58, 10);
        g.fill();
      }
    }
    g.strokeStyle = 'rgba(60,52,44,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; g.fillRect(r() * w, r() * h, 2, 2); }
  }, [16, 16]);
}
function stuccoTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 3, 3); }
    // water stains
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(70,60,40,0.06)'; g.fillRect(r() * w, 0, 8 + r() * 20, h * (0.3 + r() * 0.6)); }
  }, [1, 1]);
}
function roofTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const ox = (y % 2) * 16;
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.beginPath(); g.arc(x * 32 + ox + 16, y * 32 + 32, 16, Math.PI, 0); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x * 32 + ox + 4, y * 32 + 6, 22, 6);
      }
    }
  }, [3, 3]);
}
function plankTexture() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(40,24,14,0.35)';
    for (let i = 0; i < 8; i++) g.fillRect(0, i * 16, w, 1.5);
    const r = rng(3);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(40,24,14,0.12)'; g.fillRect(r() * w, r() * h, 10 + r() * 30, 1); }
  }, [1, 1]);
}
function skyTexture() {
  return canvasTex(64, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2c3f63'); gr.addColorStop(0.32, '#6f6f9a'); gr.addColorStop(0.5, '#e59a7a');
    gr.addColorStop(0.6, '#ffc98e'); gr.addColorStop(0.7, '#ffd9a8'); gr.addColorStop(1, '#e8b08a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function cloudTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  const r = rng(21);
  for (let i = 0; i < 22; i++) {
    const x = r() * 1024, y = 60 + r() * 150, len = 60 + r() * 200, th = 6 + r() * 16;
    g.fillStyle = r() > 0.5 ? 'rgba(255,214,170,0.85)' : 'rgba(240,150,140,0.7)';
    g.beginPath(); g.ellipse(x, y, len, th, -0.05, 0, Math.PI * 2); g.fill();
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping;
  return tx;
}
function muralTexture(kind, base) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(kind.length * 7 + 3);
    const ink = '#3a2f2a';
    g.lineWidth = 4; g.strokeStyle = ink; g.lineJoin = 'round';
    if (kind === 'flowers') {
      for (let i = 0; i < 6; i++) {
        const x = 40 + i * 85 + r() * 20, y = 80 + r() * 110;
        g.fillStyle = '#4f8f5c';
        g.beginPath(); g.ellipse(x + 30, y + 30, 40, 14, 0.6, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(x - 26, y + 26, 34, 12, -0.6, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = ['#e2574c', '#f2a7b8', '#f2c33d'][i % 3];
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          g.beginPath(); g.ellipse(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 20, 13, a, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.fillStyle = '#f2c33d'; g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    } else if (kind === 'wayang') {
      // an original shadow-puppet-like figure and a mountain-leaf shape
      g.fillStyle = '#6b3b2a';
      g.beginPath(); g.moveTo(380, 230); g.quadraticCurveTo(330, 120, 400, 30); g.quadraticCurveTo(470, 120, 420, 230); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#d6a94a';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(400, 70 + i * 26, 6, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#2a2420';
      g.beginPath(); g.ellipse(170, 70, 22, 26, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(150, 92); g.lineTo(200, 92); g.lineTo(215, 200); g.lineTo(135, 200); g.closePath(); g.fill();
      g.lineWidth = 6; g.strokeStyle = '#2a2420';
      g.beginPath(); g.moveTo(195, 110); g.quadraticCurveTo(260, 120, 270, 60); g.stroke();
      g.beginPath(); g.moveTo(155, 110); g.quadraticCurveTo(110, 150, 90, 120); g.stroke();
      g.fillStyle = '#c0443f'; g.fillRect(140, 200, 80, 14);
    } else if (kind === 'birds') {
      g.fillStyle = '#f6e7c8';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(80 + i * 120, 70 + r() * 40, 60, 18, 0, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = ink; g.lineWidth = 5;
      for (let i = 0; i < 9; i++) {
        const x = 40 + r() * 440, y = 110 + r() * 110, s = 14 + r() * 14;
        g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x - s / 2, y - s, x, y); g.quadraticCurveTo(x + s / 2, y - s, x + s, y); g.stroke();
      }
    } else {
      // kampung: rooftops, kites, a low sun
      g.fillStyle = '#f2c070'; g.beginPath(); g.arc(380, 150, 50, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 8; i++) {
        g.fillStyle = ['#b4573a', '#9c4a31', '#a54e33'][i % 3];
        const x = i * 66, y = 160 + (i % 2) * 14;
        g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + 33, y); g.lineTo(x + 66, y + 30); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#e9dcc0'; g.fillRect(x + 8, y + 30, 50, 70); g.strokeRect(x + 8, y + 30, 50, 70);
      }
      for (const [x, y, c] of [[90, 60, '#e2574c'], [210, 40, '#4a90d9'], [300, 80, '#5fb36a']]) {
        g.fillStyle = c; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 16, y); g.lineTo(x, y + 22); g.lineTo(x - 16, y); g.closePath(); g.fill(); g.stroke();
        g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 22); g.quadraticCurveTo(x + 20, y + 70, x - 10, y + 120); g.stroke(); g.lineWidth = 4;
      }
    }
    // painted-on-plaster edge
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
  });
}

// ── builders (local space, facade/front facing +Z) ───────────
export class KampungBuilder {
  constructor(env) {
    this.env = env;
    this.stucco = stuccoTexture();
    this.roofTex = roofTexture();
    this.plank = plankTexture();
    this.mats = new Map();
  }
  wall(color) { return this._m(`w${color}`, () => toon(color, { map: this.stucco, unique: true })); }
  roof(color) { return this._m(`r${color}`, () => toon(color, { map: this.roofTex, unique: true })); }
  wood(color = '#8a5a3a') { return this._m(`p${color}`, () => toon(color, { map: this.plank, unique: true })); }
  _m(k, f) { if (!this.mats.has(k)) this.mats.set(k, f()); return this.mats.get(k); }

  house(h) {
    const g = new THREE.Group();
    const w = h.z1 - h.z0, d = h.depth;
    const wallM = this.wall(h.wall), trimM = toon(h.trim), roofM = this.roof(h.roof);
    const woodM = this.wood('#7a4e33'), darkWood = this.wood('#4e3324');
    const glass = glow('#ffcf86', 0.9);
    g.add(box(w - 0.1, 3.1, d, wallM, 0, 1.55, -d / 2));
    g.add(box(w - 0.1, 0.35, 0.06, toon('#6e6458'), 0, 0.17, 0.01));          // grimy skirting
    g.add(box(w - 0.1, 2.7, d - 0.6, wallM, 0, 3.1 + 1.35, -d / 2 - 0.3));    // upper floor
    // balcony
    g.add(box(w - 0.2, 0.16, 1.15, trimM, 0, 3.12, 0.5));
    const railY = 3.2;
    for (let x = -w / 2 + 0.3; x <= w / 2 - 0.3; x += 0.32) g.add(box(0.05, 0.75, 0.05, woodM, x, railY + 0.38, 1.0));
    g.add(box(w - 0.4, 0.07, 0.09, woodM, 0, railY + 0.78, 1.0));
    for (const s of [-1, 1]) g.add(box(0.16, 3.08, 0.16, trimM, s * (w / 2 - 0.3), 1.54, 0.95));
    // roof (sloped toward the alley) + fascia
    const roof = box(w + 0.5, 0.14, d + 1.6, roofM, 0, 6.15, -d / 2 + 0.55); roof.rotation.x = 0.3; g.add(roof);
    g.add(box(w + 0.5, 0.18, 0.08, trimM, 0, 5.85, 1.3));
    // door + windows, ground floor
    const doorX = h.doorX ?? (w > 6.5 ? -w * 0.22 : 0);
    g.add(box(1.15, 2.3, 0.08, trimM, doorX, 1.15, 0.03));
    g.add(box(0.95, 2.15, 0.1, darkWood, doorX, 1.08, 0.05));
    g.add(box(0.05, 0.14, 0.05, toon('#c9a25a'), doorX + 0.36, 1.05, 0.12));
    const winXs = [];
    for (let x = -w / 2 + 1.0; x < w / 2 - 0.8; x += 1.6) if (Math.abs(x - doorX) > 1.2) winXs.push(x);
    const muralOn = h.mural && winXs.length > 1;
    const muralX = muralOn ? winXs.pop() : null;
    for (const x of winXs) this._window(g, x, 1.45, trimM, woodM, glass);
    for (let x = -w / 2 + 1.0; x < w / 2 - 0.8; x += 1.8) this._window(g, x, 4.4, trimM, woodM, glass, 0.6);
    if (muralOn) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), toon('#ffffff', { map: muralTexture(h.mural, h.wall), unique: true }));
      m.position.set(muralX - 0.2, 1.6, 0.02); m.receiveShadow = true; g.add(m);
      g.userData.mural = new THREE.Vector3(muralX - 0.2, 1.6, 0.4);
    }
    if (h.sign) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.42), flat('#ffffff', {
        map: textTexture(this.env.T(h.sign), { width: 512, height: 90, font: '46px "Patrick Hand"', color: '#2b2017', bg: '#f2e2b8' }), unique: true,
      }));
      s.position.set(0, 2.75, 1.09); g.add(s);
    }
    // lanterns hanging under the balcony
    g.userData.lanterns = [];
    for (const lx of [-w / 4, w / 4]) {
      const l = this.lantern(); l.position.set(lx, 2.95, 0.85); g.add(l);
      g.userData.lanterns.push(new THREE.Vector3(lx, 2.45, 0.85));
    }
    if (h.terrace) {
      const tiles = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, 2.2), toon('#c98f6a', { map: canvasTex(128, 128, (c) => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(0,0,0,0.18)';
        for (let i = 0; i <= 4; i++) { c.fillRect(0, i * 32, 128, 2); c.fillRect(i * 32, 0, 2, 128); }
      }, [w / 0.8, 3]), unique: true }));
      tiles.rotation.x = -Math.PI / 2; tiles.position.set(0, 0.012, 1.1); tiles.receiveShadow = true; g.add(tiles);
    }
    g.userData.colliders = [
      { x: 0, z: -d / 2, hx: w / 2, hz: d / 2 },
      { x: -(w / 2 - 0.3), z: 0.95, hx: 0.12, hz: 0.12 }, { x: w / 2 - 0.3, z: 0.95, hx: 0.12, hz: 0.12 },
    ];
    g.userData.door = new THREE.Vector3(doorX, 1.3, 0.5);
    return g;
  }

  _window(g, x, y, trimM, woodM, glassM, scale = 1) {
    const w = 0.9 * (scale < 1 ? 0.9 : 1), h = 1.1;
    g.add(box(w + 0.16, h + 0.16, 0.06, trimM, x, y, 0.03));
    g.add(box(w, h, 0.05, glassM, x, y, 0.05)).children;
    g.add(box(0.04, h, 0.06, woodM, x, y, 0.08));
    g.add(box(w, 0.04, 0.06, woodM, x, y + 0.1, 0.08));
    for (const s of [-1, 1]) { const sh = box(w / 2, h, 0.04, woodM, x + s * (w * 0.75 + 0.05), y, 0.12); sh.rotation.y = s * 0.5; g.add(sh); }
  }

  // ── activity spots for Level 01 (each mini-game has its own place) ──
  ropeCoil() {
    const g = new THREE.Group();
    const rope = toon('#e2574c');
    for (let i = 0; i < 4; i++) { const t2 = new THREE.Mesh(new THREE.TorusGeometry(0.22 - i * 0.03, 0.02, 5, 20), rope); t2.rotation.x = -Math.PI / 2; t2.position.y = 0.02 + i * 0.03; t2.castShadow = true; g.add(t2); }
    const tail = box(1.1, 0.03, 0.04, rope, 0.7, 0.02, 0.1); tail.rotation.y = 0.3; g.add(tail);
    // two chalk crosses where the holders stand
    const chalk = new THREE.MeshBasicMaterial({ color: '#f4efe2', transparent: true, opacity: 0.8, depthWrite: false });
    for (const z of [-1.85, 1.85]) for (const r of [0.6, -0.6]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.05), chalk); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(0, 0.012, z); m.userData.noOutline = true; g.add(m); }
    g.userData.colliders = [];
    return g;
  }
  marbleRing() {
    const g = new THREE.Group();
    const po = { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 };
    const chalk = new THREE.MeshBasicMaterial({ color: '#f4efe2', transparent: true, opacity: 0.92, depthWrite: false, ...po });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.2, depthWrite: false, ...po }));
    fill.rotation.x = -Math.PI / 2; fill.position.y = 0.016; fill.renderOrder = 2; fill.userData.noOutline = true; g.add(fill);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.765, 0.835, 56), chalk); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.018; ring.renderOrder = 3; ring.userData.noOutline = true; g.add(ring);
    const r = rng(12);
    ['#7ec8e3', '#f2c33d', '#9be37e', '#f29bb8', '#c8a8ff'].forEach((c, i) => g.add(sph(0.045, toon(c), (r() - 0.5) * 0.3, 0.045, (r() - 0.5) * 0.3, 8, 6)));
    g.userData.colliders = [];
    return g;
  }
  chalkSign(text) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.45), new THREE.MeshBasicMaterial({ map: textTexture(text || 'BENTENG', { width: 512, height: 160, font: '80px "Patrick Hand"', color: '#f4efe2' }), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.013; m.userData.noOutline = true; g.add(m);
    g.userData.colliders = [];
    return g;
  }

  lantern() {
    const g = new THREE.Group();
    const frame = toon('#2c2a28');
    g.add(box(0.012, 0.5, 0.012, frame, 0, -0.25, 0));
    g.add(cyl(0.16, 0.1, 0.07, frame, 0, -0.52, 0, 6));
    const body = cyl(0.12, 0.1, 0.32, glow('#ffc46b', 1.6), 0, -0.72, 0, 6); body.castShadow = false; g.add(body);
    g.add(cyl(0.1, 0.12, 0.05, frame, 0, -0.9, 0, 6));
    return g;
  }

  cart(o = {}) {
    const g = new THREE.Group();
    const body = this.wood(o.color || '#a7643a');
    g.add(box(1.5, 0.75, 0.8, body, 0, 0.6, 0));
    g.add(box(1.5, 0.06, 0.82, toon('#e9dcc0'), 0, 1.0, 0));
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.7), toon('#d8f0ee', { transparent: true, opacity: 0.45, unique: true }));
    glass.position.set(0, 1.3, 0); glass.userData.noOutline = true; g.add(glass);
    const r = rng(o.color ? o.color.length * 13 : 4);
    for (let i = 0; i < 10; i++) {
      const c = ['#f2c33d', '#e2574c', '#f2e2b8', '#7fbf86'][i % 4];
      const p = box(0.16, 0.22, 0.05, toon(c), -0.55 + (i % 5) * 0.27, 1.14 + Math.floor(i / 5) * 0.24, -0.05 + r() * 0.1);
      p.rotation.z = (r() - 0.5) * 0.3; g.add(p);
    }
    const post = toon('#4e3324');
    for (const [x, z] of [[-0.7, -0.36], [0.7, -0.36], [-0.7, 0.36], [0.7, 0.36]]) g.add(box(0.05, 1.3, 0.05, post, x, 1.6, z));
    const roof = box(1.9, 0.08, 1.2, this.roof('#b4573a'), 0, 2.28, 0); roof.rotation.x = 0.12; g.add(roof);
    for (const s of [-1, 1]) {
      const wheel = mk(new THREE.TorusGeometry(0.28, 0.05, 6, 14), toon('#2c2a28'));
      wheel.position.set(-0.45, 0.3, s * 0.45); g.add(wheel);
    }
    g.add(box(0.5, 0.04, 0.04, post, 1.0, 0.85, 0.3)); g.add(box(0.5, 0.04, 0.04, post, 1.0, 0.85, -0.3));
    if (o.sign) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.3), flat('#ffffff', {
        map: textTexture(this.env.T(o.sign), { width: 400, height: 92, font: '50px "Patrick Hand"', color: '#fff4dc', bg: '#7a2a2c' }), unique: true,
      }));
      s.position.set(0, 0.68, 0.41); g.add(s);
    }
    const l = this.lantern(); l.position.set(0.75, 2.2, 0.55); g.add(l);
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.95, hz: 0.5 }];
    return g;
  }

  bale() {
    const g = new THREE.Group();
    const wood = this.wood('#9a6a42');
    g.add(box(2.1, 0.1, 1.2, wood, 0, 0.45, 0));
    for (const [x, z] of [[-0.95, -0.5], [0.95, -0.5], [-0.95, 0.5], [0.95, 0.5]]) g.add(box(0.1, 0.45, 0.1, toon('#5e3a24'), x, 0.22, z));
    // mat
    g.add(box(1.9, 0.02, 1.0, toon('#d8bf8a'), 0, 0.51, 0));
    // the congklak board (dakon)
    const board = new THREE.Group(); board.position.set(0, 0.52, 0);
    const bw = this.wood('#7a4a2c');
    board.add(box(1.3, 0.08, 0.34, bw, 0, 0.04, 0));
    for (const s of [-1, 1]) { const end = cyl(0.17, 0.17, 0.08, bw, s * 0.65, 0.04, 0, 12); board.add(end); }
    const hole = toon('#3a2216');
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      const hm = cyl(0.045, 0.045, 0.01, hole, -0.45 + i * 0.15, 0.085, s * 0.08, 10); hm.castShadow = false; board.add(hm);
    }
    for (const s of [-1, 1]) { const st = cyl(0.1, 0.1, 0.01, hole, s * 0.68, 0.085, 0, 12); st.castShadow = false; board.add(st); }
    const shell = toon('#efe6d2');
    const r = rng(8);
    for (let i = 0; i < 40; i++) { const sh = sph(0.012, shell, -0.45 + (i % 7) * 0.15 + (r() - 0.5) * 0.03, 0.095, (i % 2 ? 0.08 : -0.08) + (r() - 0.5) * 0.03, 5, 4); sh.castShadow = false; board.add(sh); }
    g.add(board);
    g.userData.colliders = [{ x: 0, z: 0, hx: 1.05, hz: 0.6 }];
    return g;
  }

  bench() {
    const g = new THREE.Group();
    const wood = this.wood('#8a5a3a');
    g.add(box(1.6, 0.07, 0.42, wood, 0, 0.45, 0));
    g.add(box(1.6, 0.35, 0.05, wood, 0, 0.75, -0.2));
    for (const x of [-0.7, 0.7]) for (const z of [-0.16, 0.16]) g.add(box(0.06, 0.45, 0.06, toon('#4e3324'), x, 0.22, z));
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.82, hz: 0.25 }];
    return g;
  }
  stool() {
    const g = new THREE.Group();
    g.add(cyl(0.18, 0.18, 0.05, this.wood('#9a6a42'), 0, 0.42, 0, 10));
    for (let i = 0; i < 3; i++) { const a = i * 2.1; const l = box(0.04, 0.42, 0.04, toon('#5e3a24'), Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12); g.add(l); }
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.18, hz: 0.18 }];
    return g;
  }
  table() {
    const g = new THREE.Group();
    g.add(box(1.0, 0.06, 0.7, this.wood('#9a6a42'), 0, 0.72, 0));
    for (const x of [-0.42, 0.42]) for (const z of [-0.28, 0.28]) g.add(box(0.05, 0.72, 0.05, toon('#5e3a24'), x, 0.36, z));
    g.add(cyl(0.05, 0.04, 0.1, toon('#f2f0e8'), 0.2, 0.8, 0.1, 8));     // a glass of tea
    g.add(cyl(0.045, 0.045, 0.06, toon('#b0582a'), 0.2, 0.8, 0.1, 8));
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.52, hz: 0.37 }];
    return g;
  }
  radio() {
    const g = new THREE.Group();
    g.add(box(0.36, 0.22, 0.12, toon('#7a2a2c'), 0, 0.11, 0));
    g.add(cyl(0.065, 0.065, 0.01, toon('#2c2a28'), -0.08, 0.11, 0.062, 12)).children;
    g.children[g.children.length - 1].rotation.x = Math.PI / 2;
    g.add(box(0.1, 0.05, 0.01, toon('#f2c33d'), 0.09, 0.14, 0.062));
    const ant = box(0.008, 0.35, 0.008, toon('#999'), 0.14, 0.38, 0); ant.rotation.z = -0.3; g.add(ant);
    return g;
  }
  cat() {
    const g = new THREE.Group();
    const fur = toon('#d98b3a', facet), white = toon('#f4ece0', facet);
    const body = mk(new THREE.CapsuleGeometry(0.11, 0.22, 3, 8), fur); body.rotation.z = Math.PI / 2; body.position.y = 0.17;
    const sit = new THREE.Group(); g.add(sit);
    body.rotation.set(0, 0, 0.9); body.position.set(-0.04, 0.17, 0); body.rotation.order = 'ZYX';
    sit.add(body);
    sit.add(sph(0.08, white, 0.05, 0.16, 0.0, 8, 6));
    const head = new THREE.Group(); head.position.set(0.08, 0.33, 0); sit.add(head);
    head.add(sph(0.085, fur, 0, 0, 0, 8, 6));
    for (const s of [-1, 1]) {
      const ear = mk(new THREE.ConeGeometry(0.03, 0.06, 4), fur); ear.position.set(0, 0.075, s * 0.045); head.add(ear);
      const eye = sph(0.012, toon('#2a2a1a'), 0.075, 0.01, s * 0.03, 6, 4); eye.userData.noOutline = true; head.add(eye);
    }
    const tail = new THREE.Group(); tail.position.set(-0.15, 0.08, 0); sit.add(tail);
    const tm = mk(new THREE.CylinderGeometry(0.02, 0.025, 0.28, 6), fur); tm.position.y = 0.14; tm.rotation.z = 0.3; tail.add(tm);
    g.userData.dynamic = true;
    g.userData.anim = (time) => { tail.rotation.x = Math.sin(time * 2.2) * 0.5; head.rotation.y = Math.sin(time * 0.5) * 0.4; };
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.15, hz: 0.15 }];
    return g;
  }
  ball() {
    const g = new THREE.Group();
    const a = toon('#e2574c', facet), b = toon('#f6f1e4', facet);
    const top = mk(new THREE.SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), a);
    const bot = mk(new THREE.SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), b);
    const inner = new THREE.Group(); inner.add(top, bot); inner.position.y = 0.17; g.add(inner);
    g.userData.dynamic = true;
    g.userData.inner = inner;
    return g;
  }
  bicycle() {
    const g = new THREE.Group();
    const frame = toon('#3a6fb5'), tyre = toon('#222');
    g.userData.wheels = [];
    for (const x of [-0.5, 0.5]) { const w = mk(new THREE.TorusGeometry(0.3, 0.035, 6, 16), tyre); w.position.set(x, 0.32, 0); g.add(w); g.userData.wheels.push(w); const sp = box(0.5, 0.012, 0.012, toon('#999'), 0, 0, 0); w.add(sp); }
    const bar = (x1, y1, x2, y2) => { const len = Math.hypot(x2 - x1, y2 - y1); const m = box(len, 0.035, 0.035, frame, (x1 + x2) / 2, (y1 + y2) / 2, 0); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); g.add(m); };
    bar(-0.5, 0.32, -0.05, 0.75); bar(-0.05, 0.75, 0.45, 0.75); bar(-0.05, 0.75, 0.05, 0.32); bar(0.05, 0.32, 0.45, 0.75); bar(0.45, 0.75, 0.5, 0.32); bar(-0.5, 0.32, 0.05, 0.32);
    g.add(box(0.2, 0.05, 0.1, toon('#2c2a28'), -0.08, 0.82, 0));
    g.add(box(0.04, 0.04, 0.45, toon('#999'), 0.47, 0.95, 0));
    g.add(box(0.3, 0.04, 0.25, toon('#5e3a24'), -0.45, 0.68, 0));
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.8, hz: 0.2 }];
    return g;
  }
  sandals() {
    const g = new THREE.Group();
    for (const [x, c] of [[-0.08, '#3a6fb5'], [0.08, '#3a6fb5'], [0.3, '#e2574c'], [0.44, '#e2574c']]) {
      g.add(box(0.1, 0.02, 0.24, toon(c), x, 0.01, (x * 7) % 0.1));
      g.add(box(0.06, 0.03, 0.01, toon('#f6f1e4'), x, 0.035, 0.03));
    }
    return g;
  }
  jerrycan() {
    const g = new THREE.Group();
    g.add(box(0.3, 0.42, 0.2, toon('#2f7a55'), 0, 0.21, 0));
    g.add(box(0.12, 0.05, 0.05, toon('#2f7a55'), 0.05, 0.46, 0));
    g.add(cyl(0.04, 0.04, 0.05, toon('#f2c33d'), -0.08, 0.45, 0, 8));
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.16, hz: 0.11 }];
    return g;
  }
  potPlant(o = {}) {
    const g = new THREE.Group();
    g.add(cyl(0.22, 0.16, 0.36, toon('#b86b44'), 0, 0.18, 0, 10));
    g.add(cyl(0.23, 0.23, 0.04, toon('#a05a38'), 0, 0.36, 0, 10));
    const leafA = toon('#4f8f5c', facet), leafB = toon('#3b7149', facet);
    if (o.kind === 'banana') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pivot = new THREE.Group(); pivot.position.y = 0.4; pivot.rotation.y = a; g.add(pivot);
        const stem = box(0.03, 0.6, 0.03, leafB, 0, 0.3, 0); stem.rotation.x = 0.25; pivot.add(stem);
        const leaf = mk(new THREE.PlaneGeometry(0.32, 0.8), toon('#5aa267', { side: THREE.DoubleSide, flatShading: true }));
        leaf.position.set(0, 0.9, 0.22); leaf.rotation.x = -0.7; pivot.add(leaf);
      }
    } else {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + i;
        const h = 0.4 + (i % 3) * 0.18;
        const l = mk(new THREE.ConeGeometry(0.1, 0.55, 5), i % 2 ? leafA : leafB);
        l.position.set(Math.cos(a) * 0.1, 0.4 + h * 0.5, Math.sin(a) * 0.1);
        l.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5);
        l.scale.set(1, h / 0.55, 0.4);
        g.add(l);
      }
    }
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.22, hz: 0.22 }];
    return g;
  }
  palm(o = {}) {
    const g = new THREE.Group();
    const trunk = toon('#8a6a4a', facet);
    let x = 0, y = 0;
    const segs = 7;
    for (let i = 0; i < segs; i++) {
      const s = cyl(0.13 - i * 0.008, 0.15 - i * 0.008, 0.85, trunk, x, y + 0.42, 0, 7);
      s.rotation.z = -0.05 * i; g.add(s);
      x += Math.sin(0.05 * i) * 0.85; y += 0.83;
    }
    const top = new THREE.Group(); top.position.set(x, y + 0.1, 0); g.add(top);
    const leafM = toon('#3f7f4c', { side: THREE.DoubleSide, flatShading: true });
    for (let i = 0; i < 9; i++) {
      const pv = new THREE.Group(); pv.rotation.y = (i / 9) * Math.PI * 2; top.add(pv);
      const fr = mk(new THREE.PlaneGeometry(0.42, 2.0, 1, 3), leafM);
      const pos = fr.geometry.attributes.position;
      for (let k = 0; k < pos.count; k++) { const yy = pos.getY(k); pos.setZ(k, -((yy + 1) ** 2) * 0.22); pos.setX(k, pos.getX(k) * (1 - (yy + 1) * 0.35)); }
      fr.geometry.computeVertexNormals();
      fr.rotation.x = -Math.PI / 2 + 0.35; fr.position.z = 1.0; pv.add(fr);
    }
    top.add(sph(0.18, toon('#6b4a2e', facet), 0, -0.05, 0, 7, 5));
    g.userData.colliders = o.decor ? [] : [{ x: 0, z: 0, hx: 0.2, hz: 0.2 }];
    g.userData.top = top;
    return g;
  }
  bigTree() {
    const g = new THREE.Group();
    g.add(cyl(0.25, 0.38, 2.6, toon('#6b4a2e', facet), 0, 1.3, 0, 8));
    const leaf = toon('#4a8a52', facet), leaf2 = toon('#3b7149', facet);
    for (const [x, y, z, r, m] of [[0, 3.4, 0, 1.7, leaf], [1.2, 3.0, 0.5, 1.2, leaf2], [-1.1, 3.1, -0.4, 1.3, leaf2], [0.3, 4.3, -0.3, 1.2, leaf]]) {
      const s = sph(r, m, x, y, z, 8, 6); s.scale.y = 0.75; g.add(s);
    }
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.4, hz: 0.4 }];
    return g;
  }
  lampPost() {
    const g = new THREE.Group();
    const iron = toon('#2c2a28');
    g.add(cyl(0.06, 0.08, 3.0, iron, 0, 1.5, 0, 8));
    g.add(cyl(0.16, 0.2, 0.2, iron, 0, 0.1, 0, 8));
    g.add(box(0.5, 0.05, 0.05, iron, 0.2, 2.95, 0));
    const l = this.lantern(); l.position.set(0.42, 2.95, 0); g.add(l);
    g.userData.colliders = [{ x: 0, z: 0, hx: 0.12, hz: 0.12 }];
    g.userData.light = new THREE.Vector3(0.42, 2.25, 0);
    return g;
  }
  wallMural(o = {}) {
    const g = new THREE.Group();
    const w = o.width || 10;
    g.add(box(w, 3.6, 0.3, this.wall('#e9d9b8'), 0, 1.8, -0.15));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, 2.6), toon('#ffffff', { map: muralTexture(o.kind || 'kampung', '#bfd8d2'), unique: true }));
    m.position.set(0, 1.8, 0.01); m.receiveShadow = true; g.add(m);
    g.add(box(w + 0.2, 0.2, 0.4, this.roof('#a54e33'), 0, 3.7, -0.1));
    g.userData.colliders = [{ x: 0, z: -0.15, hx: w / 2, hz: 0.2 }];
    return g;
  }
  basin(r = 1.35) {
    const g = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector2(0.02 + k * r, 0.04 + Math.pow(k, 2.2) * 0.38)); }
    const bowl = mk(new THREE.LatheGeometry(pts, 24), toon('#8fa3a8', { side: THREE.DoubleSide, unique: true }));
    g.add(bowl);
    const rim = mk(new THREE.TorusGeometry(r + 0.02, 0.045, 6, 32), toon('#6f8186'));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.42; g.add(rim);
    // chalk circle around
    const ring = new THREE.Mesh(new THREE.RingGeometry(r + 0.35, r + 0.42, 40), flat('#f6f1e4', { transparent: true, opacity: 0.7 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; ring.userData.noOutline = true; g.add(ring);
    g.userData.colliders = [{ x: 0, z: 0, hx: r * 0.8, hz: r * 0.8 }];
    return g;
  }
}

// ── the world ────────────────────────────────────────────────
export class Kampung {
  constructor(episode, worldId, worldDef, { quality = 'high' } = {}) {
    this.episode = episode;
    this.worldId = worldId;
    this.def = worldDef;
    this.layout = worldDef.layout;
    this.quality = quality;
    this.group = new THREE.Group();
    this.collision = new CollisionWorld();
    this.blockers = [];
    this.entities = new Map();
    this.generics = [];
    this.markings = [];
    this.dynamics = [];
    this.time = 0;
    this.roomHeight = 30;
    this.outdoor = true;
    this.fog = new THREE.Fog('#e6c3a0', 24, 64);
    this.background = new THREE.Color('#e6c3a0');
    this.shadeTint = '#8aa9b0';
    this.B = new KampungBuilder(this);
    this.lightSpots = [];
    this._build();
  }

  T(key) { return t(`gameplay.${this.episode.id}.world.${key}`); }

  _place(obj, x, z, rot = 0, { tag = null, y = 0 } = {}) {
    obj.position.set(x, y, z); obj.rotation.y = rot;
    this.group.add(obj);
    const cos = Math.cos(rot), sin = Math.sin(rot);
    obj.userData.colliderRefs = (obj.userData.colliders || []).map((c) => this.collision.addBox(
      x + c.x * cos + c.z * sin, z - c.x * sin + c.z * cos, c.hx, c.hz, rot, tag));
    return obj;
  }
  _local(obj, v) { return v.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), obj.rotation.y).add(obj.position); }
  _generic(type, obj, anchor, extra = {}) {
    if (!GENERIC[type]) return;
    const id = `g:${type}:${this.generics.length}`;
    this.generics.push({ id, type, object: obj, anchor: anchor || new THREE.Vector3(obj.position.x, obj.position.y + (GENERIC[type].anchorY ?? 1), obj.position.z), ...extra });
  }

  _build() {
    const L = this.layout;
    const B = this.B;
    const ah = L.alleyHalf;

    // ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), toon('#ffffff', { map: pavingTexture(), unique: true }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; this.group.add(ground);
    // plaza: packed earth
    const pz = L.plaza;
    const earth = new THREE.Mesh(new THREE.PlaneGeometry(pz.x[1] - pz.x[0], pz.z[1] - pz.z[0]), toon('#b59a78', { map: canvasTex(128, 128, (g) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); const r = rng(2);
      for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * 128, r() * 128, 2, 2); }
    }, [4, 4]), unique: true }));
    earth.material.polygonOffset = true; earth.material.polygonOffsetFactor = -2; earth.material.polygonOffsetUnits = -8;
    earth.rotation.x = -Math.PI / 2; earth.position.set((pz.x[0] + pz.x[1]) / 2, 0.006, (pz.z[0] + pz.z[1]) / 2); earth.receiveShadow = true;
    this.group.add(earth);

    // painted late-afternoon sky (Messenger-style gouache blotches)
    this.sky = paintedSkyDome('dusk');
    this.group.add(this.sky);

    // houses
    for (const h of L.houses) {
      const g = B.house(h);
      const zc = (h.z0 + h.z1) / 2;
      const west = h.side === 'W';
      this._place(g, west ? -ah : ah, zc, west ? Math.PI / 2 : -Math.PI / 2, { tag: 'house' });
      g.traverse((m) => m.isMesh && this.blockers.push(m));
      this._generic('house', g, this._local(g, g.userData.door));
      if (g.userData.mural) this._generic('mural', g, this._local(g, g.userData.mural));
      for (const lp of g.userData.lanterns) {
        const w = this._local(g, lp);
        this.lightSpots.push(w);
        this._generic('lantern', g, w.clone().setY(2.6));
      }
    }

    // stream + bridges
    const st = L.stream;
    const len = st.z[1] - st.z[0], zc = (st.z[0] + st.z[1]) / 2;
    this.waterTex = canvasTex(64, 256, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.0)';
      for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(30,60,70,0.18)'; g.fillRect(8 + (i * 13) % 48, (i * 37) % h, 3, 24); }
      for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(255,230,190,0.45)'; g.fillRect(6 + (i * 23) % 52, (i * 53) % h, 2, 12); }
    }, [1, len / 2]);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(st.width, len), toon('#7fb7bd', { map: this.waterTex, emissive: '#2a4a50', emissiveIntensity: 0.35, unique: true }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.01, zc); water.renderOrder = 1; water.userData.noOutline = true; this.group.add(water);
    const curbM = toon('#8d8578');
    for (const s of [-1, 1]) {
      this.group.add(box(0.16, 0.07, len, curbM, s * (st.width / 2 + 0.08), 0.035, zc));
      const wall = box(0.05, 0.2, len, toon('#5d564c'), s * (st.width / 2), -0.08, zc); this.group.add(wall);
    }
    // reeds along the stream
    const reedM = toon('#5aa267', facet);
    for (let z = st.z[0] + 1; z < st.z[1]; z += 1.7) {
      if (st.bridges.some((b) => Math.abs(b - z) < 1.2)) continue;
      const s = Math.sin(z * 3.1) > 0 ? 1 : -1;
      for (let k = 0; k < 4; k++) { const r = mk(new THREE.ConeGeometry(0.04, 0.45 + k * 0.08, 4), reedM); r.position.set(s * (st.width / 2 + 0.06) + (k - 1.5) * 0.04, 0.3, z + k * 0.05); r.rotation.z = (k - 1.5) * 0.15; this.group.add(r); }
    }
    const edges = [st.z[0], ...st.bridges.flatMap((b) => [b - 0.7, b + 0.7]).sort((a, b) => a - b), st.z[1]];
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i], b = edges[i + 1];
      if (b - a > 0.1) this.collision.addBox(0, (a + b) / 2, st.width / 2 + 0.12, (b - a) / 2, 0, 'stream');
    }
    for (const bz of st.bridges) {
      const br = new THREE.Group();
      br.add(box(1.6, 0.06, 1.3, B.wood('#8a5a3a'), 0, 0.04, 0));
      for (const s of [-1, 1]) br.add(box(1.6, 0.05, 0.06, toon('#5e3a24'), 0, 0.14, s * 0.62));
      this._place(br, 0, bz, 0);
      this._generic('bridge', br, new THREE.Vector3(0, 0.5, bz));
    }
    this._generic('stream', water, new THREE.Vector3(0.6, 0.3, 5.5));
    this._generic('stream', water, new THREE.Vector3(-0.6, 0.3, -5));

    // stairs into the sky
    const sz = L.stairs.z, sw = L.stairs.width;
    const stepM = toon('#b5ab98'), stepEdge = toon('#8d8578');
    for (let i = 0; i < 26; i++) {
      const y = i * 0.2, z = sz - 0.2 - i * 0.38;
      this.group.add(box(sw, 0.2, 0.4, i % 2 ? stepM : stepEdge, 0, y + 0.1, z));
    }
    for (const s of [-1, 1]) {
      const side = box(0.5, 6, 11, B.wall('#c9b79a'), s * (sw / 2 + 0.25), 1.6, sz - 5.2); side.rotation.x = -0.48; this.group.add(side);
      for (let i = 0; i < 4; i++) {
        const lp = B.lampPost(); lp.position.set(s * (sw / 2 + 0.1), i * 0.76 * 2 + 0.2, sz - 1 - i * 2.8); lp.rotation.y = s > 0 ? Math.PI : 0; this.group.add(lp);
        if (i < 2) this.lightSpots.push(new THREE.Vector3(s * (sw / 2 - 0.3), lp.position.y + 2.2, lp.position.z));
      }
    }
    this.collision.addBox(0, sz - 0.25, sw / 2 + 0.6, 0.3, 0, 'stairs');
    this._generic('stairs', null, new THREE.Vector3(0, 1.2, sz + 0.2));
    // walls flanking the stair mouth, closing the alley
    const fw = ah - sw / 2 - 0.4;
    for (const s of [-1, 1]) {
      const fx = s * (sw / 2 + 0.4 + fw / 2);
      this.group.add(box(fw, 2.6, 0.4, B.wall('#d6c4a6'), fx, 1.3, sz - 0.2));
      this.collision.addBox(fx, sz - 0.2, fw / 2, 0.25);
    }

    // plaza walls (west edge + gaps)
    const wallM = B.wall('#cdbb9c');
    const pw = box(0.35, 1.1, pz.z[1] - pz.z[0], wallM, pz.x[0] - 0.2, 0.55, (pz.z[0] + pz.z[1]) / 2); this.group.add(pw);
    this.collision.addBox(pz.x[0] - 0.2, (pz.z[0] + pz.z[1]) / 2, 0.25, (pz.z[1] - pz.z[0]) / 2);
    for (let z = pz.z[0] + 0.5; z < pz.z[1]; z += 1.2) this.group.add(cyl(0.06, 0.06, 0.5, toon('#5e3a24'), pz.x[0] - 0.2, 1.35, z, 6));
    // houses behind the plaza wall (backdrop)
    for (let i = 0; i < 3; i++) {
      const hb = B.house({ z0: 0, z1: 4, depth: 4, wall: ['#d7c3a3', '#b8cbb5', '#e7b9a0'][i], trim: '#efe5d0', roof: '#a54e33' });
      hb.position.set(pz.x[0] - 3.2, 0, pz.z[0] + 1.8 + i * 3.6); hb.rotation.y = Math.PI / 2; this.group.add(hb);
    }

    // hopscotch court painted on the plaza
    const court = makeCourt(L.court);
    this.court = court;
    const ct = courtTexture(court);
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(ct.w, ct.h), new THREE.MeshToonMaterial({ map: ct.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    const f3 = new THREE.Vector3(court.fwd.x, 0, court.fwd.y), s3 = new THREE.Vector3(court.side.x, 0, court.side.y);
    decal.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f3, s3, new THREE.Vector3(0, 1, 0)));
    // plane lies in XY: rotate so its normal (+Z) becomes +Y via the basis (X→fwd, Y→side, Z→up)
    const mid = court.toWorld(ct.centerU, 0);
    decal.position.set(mid.x, 0.014, mid.z);
    decal.receiveShadow = true; decal.userData.noOutline = true; decal.renderOrder = 1; decal.userData.keep = true;
    this.group.add(decal);
    const courtEntry = court.toWorld(-0.5, 0);
    this.entities.set('court', { id: 'court', object: decal, anchor: new THREE.Vector3(courtEntry.x, 0.6, courtEntry.z) });

    // gasing basin
    const basin = B.basin(L.basin.radius);
    this._place(basin, L.basin.pos[0], L.basin.pos[1], 0, { tag: 'basin' });
    basin.userData.keep = true;
    this.basin = basin;
    this.entities.set('basin', { id: 'basin', object: basin, anchor: new THREE.Vector3(L.basin.pos[0] + 1.6, 0.8, L.basin.pos[1]) });

    // string lights
    for (const z of L.stringLights) this._stringLight(-ah + 0.2, ah - 0.2, z, 3.9);

    // props
    L.props.forEach((p, i) => this._prop(p, i));

    // bounds
    const bd = L.bounds;
    this.collision.addBox(bd.x[0] - 0.5, 0, 0.5, 40); this.collision.addBox(bd.x[1] + 0.5, 0, 0.5, 40);
    this.collision.addBox(0, bd.z[1] + 0.5, 40, 0.5); this.collision.addBox(0, bd.z[0] - 0.5, 40, 0.5);

    this._lighting();

    // merge static geometry (keeps entity objects that toggle visibility)
    const stat = new THREE.Group(); this.group.add(stat);
    this.batchInfo = batchStatic(this.group, stat);
  }

  _stringLight(x0, x1, z, y) {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector3(x0 + (x1 - x0) * k, y - Math.sin(k * Math.PI) * 0.6, z + Math.sin(k * 6) * 0.05)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 4, false), toon('#2c2a28'));
    wire.castShadow = false; wire.userData.noOutline = true; this.group.add(wire);
    const bulbM = glow('#ffe1a0', 1.8);
    for (let i = 1; i < 12; i++) {
      const p = curve.getPoint(i / 12);
      const b = sph(0.045, bulbM, p.x, p.y - 0.05, p.z, 6, 4); b.castShadow = false; b.userData.noOutline = true; this.group.add(b);
    }
  }

  _prop(p, i) {
    const B = this.B;
    const o = p.opts || {};
    const build = {
      cart: () => B.cart(o), bale: () => B.bale(), bench: () => B.bench(), stool: () => B.stool(), table: () => B.table(),
      radio: () => B.radio(), cat: () => B.cat(), ball: () => B.ball(), bicycle: () => B.bicycle(), sandals: () => B.sandals(),
      jerrycan: () => B.jerrycan(), potPlant: () => B.potPlant(o), palm: () => B.palm(o), bigTree: () => B.bigTree(),
      lampPost: () => B.lampPost(), wallMural: () => B.wallMural(o),
      ropeCoil: () => B.ropeCoil(), marbleRing: () => B.marbleRing(), chalkSign: () => B.chalkSign(o.text ? this.T(o.text) : ''),
    }[p.type];
    if (!build) { console.warn('Unknown kampung prop', p.type); return; }
    const obj = build();
    if (p.type === 'bicycle') obj.userData.keep = true; // rideable: must stay a live object, not merged into the static batch
    const [x, a, b] = p.pos;
    const y = p.pos.length === 3 ? a : 0, z = p.pos.length === 3 ? b : a;
    this._place(obj, x, z, p.rot || 0, { tag: p.entity || p.type, y });
    if (p.type === 'lampPost') this.lightSpots.push(this._local(obj, obj.userData.light));
    if (p.type === 'cart') this.lightSpots.push(this._local(obj, new THREE.Vector3(0.75, 1.5, 0.55)));
    if (p.type === 'palm' || p.type === 'bigTree' || p.type === 'wallMural') obj.traverse((m) => m.isMesh && this.blockers.push(m));
    if (p.type === 'cat' || p.type === 'ball') this.dynamics.push({ type: p.type, obj, vel: new THREE.Vector2(), home: new THREE.Vector2(x, z) });
    if (p.entity) {
      obj.userData.keep = true;
      this.entities.set(p.entity, { id: p.entity, object: obj, anchor: new THREE.Vector3(...(p.anchor || [x, 1, z])) });
    } else {
      const g = GENERIC[p.type === 'wallMural' ? 'mural' : p.type];
      if (g) {
        const type = p.type === 'wallMural' ? 'mural' : p.type;
        const anchor = new THREE.Vector3(x, y + (g.anchorY ?? 1), z);
        if (type === 'mural') anchor.set(x, 1.6, z - 0.6);
        const extra = g.action === 'sit' ? { seat: { x, z, yaw: (p.rot || 0) + (p.type === 'bench' ? Math.PI : 0) } } : {};
        if (p.type === 'bench') extra.seat.yaw = p.rot || 0;
        this._generic(type, obj, anchor, extra);
        if (type === 'ball' || type === 'cat') this.generics[this.generics.length - 1].dynamic = this.dynamics[this.dynamics.length - 1];
      }
    }
  }

  _lighting() {
    const hemi = new THREE.HemisphereLight('#fff0dc', '#8aa3a2', 1.45);
    this.group.add(hemi);
    const sun = new THREE.DirectionalLight('#ffc996', 2.3);
    sun.position.set(-8, 9, -26);
    sun.target.position.set(0, 0, 2);
    sun.castShadow = true;
    const s = this.quality === 'low' ? 1024 : 2048;
    sun.shadow.mapSize.set(s, s);
    const c = sun.shadow.camera;
    c.left = -22; c.right = 22; c.top = 22; c.bottom = -22; c.near = 1; c.far = 80;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
    this.group.add(sun, sun.target);
    this.sun = sun;
    const fill = new THREE.DirectionalLight('#9fc0e0', 0.45);
    fill.position.set(10, 8, 14); this.group.add(fill);
    // real warm lights at a few lanterns (count capped for phones)
    const cap = this.quality === 'low' ? this.layout.pointLights.low : this.layout.pointLights.high;
    const spots = [...this.lightSpots].sort((a, b) => a.z - b.z);
    const step = Math.max(1, Math.floor(spots.length / cap));
    let n = 0;
    for (let i = 0; i < spots.length && n < cap; i += step, n++) {
      const pl = new THREE.PointLight('#ffb35c', 4.5, 7, 1.4);
      pl.position.copy(spots[i]); this.group.add(pl);
    }
  }

  setEntityVisible(id, visible) {
    const e = this.entities.get(id);
    if (!e || !e.object) return;
    e.object.visible = visible;
    (e.object.userData.colliderRefs || []).forEach((c) => (c.enabled = visible));
  }

  /** Kick a dynamic prop (ball) away from a point. */
  kick(dyn, fromX, fromZ, power = 5) { kickBall(dyn, fromX, fromZ, power); }

  update(dt, ctx = {}) {
    this.time += dt;
    if (this.waterTex) this.waterTex.offset.y = (this.waterTex.offset.y + dt * 0.12) % 1;
    if (this.sky) this.sky.rotation.y = this.time * 0.004;
    for (const d of this.dynamics) {
      if (d.type === 'cat') { d.obj.userData.anim?.(this.time); continue; }
      // ball: gravity, bounce, rolling friction, wall reflection; the player can dribble it
      const pl = ctx.player;
      if (pl) {
        const p = d.obj.position;
        const dx = p.x - pl.position.x, dz = p.z - pl.position.z, dist = Math.hypot(dx, dz);
        if (dist < 0.5 && pl.speed > 0.5 && d.h < 0.35) kickBall(d, pl.position.x, pl.position.z, Math.min(6, pl.speed * 1.3), 0.12);
      }
      if (d.vel.lengthSq() > 4e-4 || d.h > 0 || d.vy) stepBall(d, dt, this.collision, ctx.onBounce);
    }
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      for (const m of mats) { if (m.map && m.map.isCanvasTexture) m.map.dispose(); }
    });
  }
}
