import * as THREE from 'three';
import { toon } from '../core/materials.js';
import { PALETTE } from '../data/palette.js';

// Procedural stylised character — chunky low-poly "storybook" proportions
// (big head, simple face, readable clothing silhouettes). Built from a
// pivot hierarchy so it can walk, run, sit, hop, throw, crouch, wave and
// idle without animation files. Forward = +Z. Feet at y = 0.
// Swap for a rigged GLB later (see ASSETS.md) — the controllers only talk
// to update(dt, state) and the `root` object.

const DEFAULT_LOOK = {
  height: 1, headScale: 1, skin: PALETTE.skin,
  hair: '#5a3524', hairStyle: 'shaggy', brows: null,
  top: { type: 'tee', color: '#8fd3cf', graphic: null },
  outer: null,              // { type: 'jacket'|'cardigan'|'blazer'|'vest', color, rolled }
  bottom: { type: 'pants', color: '#3d4448' },
  socks: null, shoes: '#2b2b2b', sole: '#efe6d2',
  acc: {},                  // backpack, bag, bracelet, keychain, glasses, tie, lanyard, cap, headband, scarf, phone
  blush: false,
};

const facet = { flatShading: true };
function M(color) { return toon(color, facet); }

function mk(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
function box(w, h, d, mat) { return mk(new THREE.BoxGeometry(w, h, d), mat); }
function cyl(rt, rb, h, mat, seg = 8) { return mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat); }
function cap(r, len, mat, seg = 8) { return mk(new THREE.CapsuleGeometry(r, len, 3, seg), mat); }
function sph(r, mat, sx = 1, sy = 1, sz = 1, ws = 12, hs = 9) {
  const m = mk(new THREE.SphereGeometry(r, ws, hs), mat); m.scale.set(sx, sy, sz); return m;
}
function cone(r, h, mat, seg = 5) { return mk(new THREE.ConeGeometry(r, h, seg), mat); }
function deco(m) { m.userData.noOutline = true; m.castShadow = false; return m; }

// Face presets. brow: eyebrow lift (1 = 0.01 units), tilt: inner end down (+) / up (-), open: eyelid openness.
const EXPR = {
  neutral:    { open: 1,    brow: 0,   tilt: -0.08, mouth: 'line' },
  happy:      { open: 0.85, brow: 0.3, tilt: -0.12, mouth: 'smile', pupil: 1.1 },
  cheer:      { arc: true,  brow: 0.8, tilt: -0.1,  mouth: 'grin' },
  sad:        { open: 0.75, brow: 0.2, tilt: -0.42, mouth: 'frown', gy: -1 },
  worried:    { open: 1.05, brow: 0.7, tilt: -0.5,  mouth: 'frown', pupil: 0.9 },
  surprised:  { open: 1.3,  brow: 1.4, tilt: 0,     mouth: 'o', pupil: 0.8 },
  determined: { open: 0.85, brow: -0.5, tilt: 0.35, mouth: 'line' },
  sleepy:     { open: 0.4,  brow: -0.2, tilt: -0.18, mouth: 'line', gy: -0.6 },
  smug:       { open: 0.72, browL: -0.2, browR: 1.0, tilt: 0.12, tiltR: -0.25, mouth: 'smirk' },
};
export const EXPRESSIONS = Object.keys(EXPR);

export class CharacterModel {
  constructor(lookOverrides = {}) {
    const L = (this.look = {
      ...DEFAULT_LOOK, ...lookOverrides,
      top: { ...DEFAULT_LOOK.top, ...(lookOverrides.top || {}) },
      bottom: { ...DEFAULT_LOOK.bottom, ...(lookOverrides.bottom || {}) },
      acc: { ...(lookOverrides.acc || {}) },
    });
    const skin = M(L.skin);
    const hairM = M(L.hair);
    const topM = M(L.top.color);
    const outerM = L.outer ? M(L.outer.color) : null;
    const botM = M(L.bottom.color);
    const shoeM = M(L.shoes);
    const soleM = M(L.sole);
    const ink = toon(PALETTE.ink);

    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    const slim = L.build === 'slim';
    this.body.position.y = 0.075 * L.height; // soles reach 6.7 cm below the ankle pivot: lift so shoes rest ON the ground, never in it
    this.body.scale.set(L.height * (slim ? 0.97 : 1), L.height, L.height * (slim ? 0.97 : 1));

    // ── hips & legs ────────────────────────────────────────
    this.hips = new THREE.Group();
    this.hips.position.y = 0.8;
    this.body.add(this.hips);
    const skirt = L.bottom.type === 'skirt' || L.bottom.type === 'sarong';
    const shorts = L.bottom.type === 'shorts' || L.bottom.type === 'cargo';
    const pelvis = box(0.3, 0.17, 0.2, botM); this.hips.add(pelvis);
    if (skirt) {
      const sk = cyl(0.17, L.bottom.type === 'sarong' ? 0.2 : 0.25, L.bottom.type === 'sarong' ? 0.62 : 0.32, botM, 9);
      sk.position.y = L.bottom.type === 'sarong' ? -0.33 : -0.14; this.hips.add(sk);
      if (L.bottom.pattern) {
        for (let i = 0; i < 3; i++) {
          const band = deco(cyl(0.172 + i * 0.012, 0.172 + i * 0.012, 0.03, M(L.bottom.pattern), 9));
          band.position.y = -0.1 - i * 0.16; band.scale.setScalar(1 + i * 0.07); this.hips.add(band);
        }
      }
    }

    const makeLeg = (side) => {
      const hip = new THREE.Group(); hip.position.set(0.085 * side, -0.05, 0);
      const thighMat = skirt ? skin : botM;
      const lk = slim ? 0.96 : 1;
      const thigh = cap(0.074 * lk, 0.26, thighMat); thigh.position.y = -0.19; hip.add(thigh);
      if (shorts) {
        const leg = cyl(0.088, 0.092, 0.25, botM, 8); leg.position.y = -0.13; hip.add(leg);
        thigh.material = skin;
        if (L.bottom.type === 'cargo') {
          const pocket = box(0.04, 0.09, 0.1, botM); pocket.position.set(0.08 * side, -0.17, 0.01); hip.add(pocket);
        }
      }
      const knee = new THREE.Group(); knee.position.y = -0.38; hip.add(knee);
      const shinMat = (shorts || skirt) ? skin : botM;
      const shin = cap(0.064 * lk, 0.24, shinMat); shin.position.y = -0.16; knee.add(shin);
      if (L.socks) { const sock = cyl(0.07, 0.068, 0.11, M(L.socks), 8); sock.position.y = -0.3; knee.add(sock); }
      const ankle = new THREE.Group(); ankle.position.y = -0.36; knee.add(ankle);
      const shoe = box(0.13, 0.085, 0.25, shoeM); shoe.position.set(0, -0.01, 0.045); ankle.add(shoe);
      const toe = box(0.12, 0.07, 0.07, shoeM); toe.position.set(0, -0.015, 0.17); ankle.add(toe);
      const sole = box(0.14, 0.035, 0.3, soleM); sole.position.set(0, -0.06, 0.06); ankle.add(sole);
      if (L.acc.highTop) {
        const shaft = box(0.118, 0.1, 0.13, shoeM); shaft.position.set(0, 0.06, 0.0); ankle.add(shaft);
        const collar = deco(box(0.124, 0.022, 0.136, soleM)); collar.position.set(0, 0.112, 0.0); ankle.add(collar);
        const cap2 = deco(box(0.125, 0.06, 0.075, soleM)); cap2.position.set(0, -0.025, 0.178); ankle.add(cap2);
        const star = deco(box(0.006, 0.03, 0.03, soleM)); star.position.set(0.062 * side, 0.06, 0.0); ankle.add(star);
      }
      if (L.acc.laces) { const lace = deco(box(0.08, 0.012, 0.1, M(L.acc.laces))); lace.position.set(0, 0.035, 0.08); ankle.add(lace); }
      this.hips.add(hip);
      return { hip, knee, ankle };
    };
    this.legL = makeLeg(1);
    this.legR = makeLeg(-1);

    // ── torso ──────────────────────────────────────────────
    this.spine = new THREE.Group(); this.spine.position.y = 0.06; this.hips.add(this.spine);
    const torso = cyl(0.165, 0.15, 0.44, topM, 8); torso.position.y = 0.24; torso.scale.z = 0.7; this.spine.add(torso);
    const chest = sph(0.168, topM, 1, 0.5, 0.72, 8, 6); chest.position.y = 0.44; this.spine.add(chest);
    if (L.top.graphic) this._graphic(L.top.graphic, L.top);
    if (L.top.stripe) {
      for (let i = 0; i < 3; i++) {
        const s = deco(cyl(0.168, 0.162, 0.035, M(L.top.stripe), 8)); s.scale.z = 0.71; s.position.y = 0.12 + i * 0.12; this.spine.add(s);
      }
    }
    if (L.outer) this._outer(L.outer, outerM, topM);
    if (L.acc.tie) { const tie = box(0.04, 0.22, 0.014, M(L.acc.tie)); tie.position.set(0, 0.34, 0.118); this.spine.add(tie); }
    if (L.acc.scarf) {
      const sc = mk(new THREE.TorusGeometry(0.1, 0.035, 5, 10), M(L.acc.scarf)); sc.rotation.x = Math.PI / 2; sc.position.y = 0.53; this.spine.add(sc);
      const tail = box(0.06, 0.18, 0.03, M(L.acc.scarf)); tail.position.set(0.05, 0.42, 0.12); tail.rotation.z = 0.15; this.spine.add(tail);
    }
    if (L.acc.lanyard) {
      const strap = mk(new THREE.TorusGeometry(0.115, 0.008, 4, 14, Math.PI), M('#3c9a86'));
      strap.rotation.set(Math.PI * 0.5 + 0.35, 0, Math.PI); strap.position.set(0, 0.42, 0.06); this.spine.add(strap);
      this.card = box(0.075, 0.1, 0.012, M('#f4f1e6')); this.card.position.set(0, 0.29, 0.125); this.spine.add(this.card);
      const photo = deco(box(0.04, 0.035, 0.014, M(PALETTE.red))); photo.position.set(0, 0.305, 0.127); this.spine.add(photo);
      this.cardGroup = [this.card, photo, strap];
    }
    if (L.acc.backpack) {
      const pack = box(0.27, 0.32, 0.13, M(L.acc.backpack)); pack.position.set(0, 0.28, -0.16); this.spine.add(pack);
      const flap = box(0.25, 0.1, 0.14, M(L.acc.backpackFlap || L.acc.backpack)); flap.position.set(0, 0.4, -0.162); this.spine.add(flap);
      const strapM = M(L.acc.backpackStrap || '#5e3a22');
      const strap = box(0.045, 0.42, 0.03, strapM); strap.position.set(-0.11, 0.3, 0.1); strap.rotation.z = 0.05; this.spine.add(strap);
      const strapTop = box(0.045, 0.03, 0.27, strapM); strapTop.position.set(-0.11, 0.53, -0.02); this.spine.add(strapTop);
    }
    if (L.acc.bag) {
      const strap = box(0.03, 0.62, 0.02, M(L.acc.bagStrap || '#7a2a2c'));
      strap.position.set(0, 0.28, 0.11); strap.rotation.z = 0.7; this.spine.add(strap);
      const bag = box(0.22, 0.2, 0.08, M(L.acc.bag)); bag.position.set(-0.19, 0.04, -0.04); bag.rotation.z = 0.15; this.spine.add(bag);
    }
    if (L.acc.keychain) {
      const ring = mk(new THREE.TorusGeometry(0.022, 0.006, 4, 8), M('#b88a3a')); ring.position.set(-0.1, -0.02, 0.105); this.spine.add(ring);
      const kc = box(0.075, 0.05, 0.014, M('#8d8f98')); kc.position.set(-0.1, -0.075, 0.108); kc.rotation.z = 0.2; this.spine.add(kc);
      const lab = deco(box(0.05, 0.016, 0.016, M('#e3c455'))); lab.position.set(-0.1, -0.07, 0.112); lab.rotation.z = 0.2; this.spine.add(lab);
    }

    // ── head ───────────────────────────────────────────────
    this.neck = new THREE.Group(); this.neck.position.y = 0.53; this.spine.add(this.neck);
    const neckM = cyl(0.05, 0.055, 0.1, skin, 7); neckM.position.y = 0.04; this.neck.add(neckM);
    this.head = new THREE.Group(); this.head.position.y = 0.2; this.neck.add(this.head);
    this.head.scale.setScalar(1.18 * (L.headScale || 1));
    const headM = sph(0.15, skin, 0.92, 1.04, 0.95, 12, 9); this.head.add(headM);
    const jaw = sph(0.12, skin, 0.95, 0.7, 0.9, 10, 7); jaw.position.set(0, -0.06, 0.02); this.head.add(jaw);
    this._face(L, skin, ink);
    const ear = sph(0.03, skin, 0.55, 1, 0.9, 7, 5);
    for (const s of [-1, 1]) { const e2 = ear.clone(); e2.position.set(0.137 * s, -0.01, 0); this.head.add(e2); }
    this._hair(L.hairStyle, hairM, L);
    if (L.acc.glasses) {
      const rim = toon(L.acc.glassesColor || '#2b2b2b');
      for (const s of [-1, 1]) {
        const g = deco(mk(new THREE.TorusGeometry(0.036, 0.006, 4, 12), rim));
        g.position.set(0.052 * s, 0.012, 0.142); this.head.add(g);
      }
      const bridge = deco(box(0.03, 0.007, 0.007, rim)); bridge.position.set(0, 0.016, 0.147); this.head.add(bridge);
    }
    if (L.acc.cap) {
      const c = sph(0.158, M(L.acc.cap), 1, 0.6, 1.02, 10, 6); c.position.set(0, 0.07, -0.01); this.head.add(c);
      const brim = box(0.2, 0.02, 0.14, M(L.acc.capBrim || L.acc.cap));
      const back = L.acc.capBackwards;
      brim.position.set(0, 0.075, back ? -0.17 : 0.17); this.head.add(brim);
    }
    if (L.acc.headband) {
      const hb = mk(new THREE.TorusGeometry(0.15, 0.014, 4, 14, Math.PI * 1.2), M(L.acc.headband));
      hb.rotation.set(-0.35, 0, -Math.PI * 0.1 + Math.PI); hb.position.set(0, 0.075, 0.0); hb.rotation.z = Math.PI * 1.4; this.head.add(hb);
    }

    // ── arms ───────────────────────────────────────────────
    const sleeveM = L.outer && L.outer.type !== 'vest' ? outerM : topM;
    const longSleeve = (L.outer && L.outer.type !== 'vest' && !L.outer.rolled) || L.top.type === 'shirt' || L.top.type === 'blouse';
    const makeArm = (side) => {
      const sh = new THREE.Group(); sh.position.set(0.2 * side, 0.45, 0); this.spine.add(sh);
      const upper = cap(0.06, 0.2, sleeveM); upper.position.y = -0.13; sh.add(upper);
      const elbow = new THREE.Group(); elbow.position.y = -0.28; sh.add(elbow);
      if (L.outer && L.outer.rolled) {
        const cuff = cyl(0.068, 0.068, 0.07, sleeveM, 8); cuff.position.y = -0.03; elbow.add(cuff);
      }
      const fore = cap(0.05, 0.18, longSleeve ? sleeveM : skin); fore.position.y = -0.12; elbow.add(fore);
      const hand = sph(0.052, skin, 0.85, 1.1, 0.75, 8, 6); hand.position.y = -0.27; elbow.add(hand);
      if (L.acc.bracelet && side === 1) {
        const cols = ['#e2574c', '#f2b33d', '#5fb36a', '#4a90d9'];
        cols.forEach((c, i) => {
          const b = mk(new THREE.TorusGeometry(0.054, 0.009, 4, 10), M(c));
          b.rotation.x = Math.PI / 2; b.position.y = -0.2 + i * 0.016; elbow.add(b);
        });
      }
      if (L.acc.watch && side === 1) {
        const band = mk(new THREE.TorusGeometry(0.056, 0.012, 4, 10), M(L.acc.watch)); band.rotation.x = Math.PI / 2; band.position.y = -0.215; elbow.add(band);
        const face = deco(box(0.05, 0.012, 0.045, M('#f4f1e8'))); face.position.set(0, -0.215, 0.06); face.rotation.x = 0; elbow.add(face);
      }
      if (L.acc.phone && side === -1) {
        this.phone = box(0.05, 0.09, 0.012, M('#222')); this.phone.position.set(0, -0.31, 0.03); elbow.add(this.phone);
      }
      sh.rotation.z = 0.1 * side;
      return { sh, elbow, hand };
    };
    this.armL = makeArm(1);
    this.armR = makeArm(-1);

    this.root.traverse((o) => { if (o.isMesh && !o.userData.noOutline) o.castShadow = true; });
    this.phase = 0;
    this.blend = 0;
    this.time = Math.random() * 10;
    this.headYaw = 0;
    this.poseT = 0;
  }

  _face(L, skin, ink) {
    const h = this.head;
    const white = toon('#fbf8f0');
    this.pupils = []; this.eyes = []; this.brows = [];
    for (const s of [-1, 1]) {
      const eyeW = deco(sph(0.026, white, 0.9, 1.1, 0.4, 8, 6)); eyeW.position.set(0.052 * s, 0.012, 0.133); h.add(eyeW);
      const pupil = deco(sph(0.017, ink, 0.9, 1.15, 0.5, 8, 6)); pupil.position.set(0.051 * s, 0.008, 0.143); h.add(pupil);
      const glint = deco(sph(0.005, white, 1, 1, 0.5, 5, 4)); glint.position.set(0.045 * s, 0.016, 0.151); h.add(glint);
      // closed "happy" eye: a little upward arc that replaces the open eye
      const arc = deco(mk(new THREE.TorusGeometry(0.02, 0.0045, 4, 8, Math.PI), ink)); arc.position.set(0.052 * s, 0.004, 0.146); arc.visible = false; h.add(arc);
      const brow = deco(box(0.05, 0.012, 0.01, toon(L.brows || L.hair))); brow.position.set(0.054 * s, 0.054, 0.138); brow.rotation.z = -0.12 * s; h.add(brow);
      if (L.blush) { const b = deco(sph(0.018, toon('#e9a08a'), 1.3, 0.7, 0.3, 6, 4)); b.position.set(0.085 * s, -0.035, 0.12); h.add(b); }
      this.pupils.push(pupil); this.brows.push({ m: brow, s, y: 0.054 });
      this.eyes.push({ w: eyeW, p: pupil, g: glint, arc, s });
    }
    const nose = sph(0.014, skin, 0.9, 1, 0.9, 6, 4); nose.position.set(0, -0.02, 0.148); h.add(nose);
    // mouth: one group, a few interchangeable shapes
    const lip = toon('#8a4a3e'), dark = toon('#4a1f1f');
    this.mouth = new THREE.Group(); this.mouth.position.set(0, -0.07, 0.14); h.add(this.mouth);
    const arcM = (r) => deco(mk(new THREE.TorusGeometry(r, 0.0055, 4, 10, Math.PI), lip));
    const parts = {
      line: deco(box(0.04, 0.008, 0.008, lip)),
      smile: arcM(0.024), frown: arcM(0.02), smirk: deco(box(0.036, 0.008, 0.008, lip)),
      open: deco(sph(0.022, dark, 1.25, 0.9, 0.5, 8, 6)), o: deco(sph(0.014, dark, 1, 1.25, 0.5, 8, 6)),
      grin: deco(sph(0.027, dark, 1.3, 0.8, 0.5, 8, 6)),
    };
    parts.smile.rotation.z = Math.PI; parts.smile.position.y = 0.014;
    parts.frown.position.y = -0.008;
    parts.smirk.rotation.z = 0.28; parts.smirk.position.x = 0.006;
    // grin: dark mouth with a white tooth strip
    const teeth = deco(box(0.04, 0.007, 0.004, white)); teeth.position.set(0, 0.009, 0.014); parts.grin.add(teeth);
    for (const k in parts) { parts[k].visible = false; this.mouth.add(parts[k]); }
    this.mouthParts = parts;
    // expression state (smoothed each frame)
    this.exprName = null; this.exprT = 0; this.baseExpr = L.face || 'neutral';
    this._ex = { open: 1, bl: 0, br: 0, tl: -0.1, tr: -0.1, shape: 'line', gx: 0, gy: 0 };
    this._showMouth('line');
  }

  _showMouth(k) {
    if (this._mouthKey === k) return;
    this._mouthKey = k;
    for (const n in this.mouthParts) this.mouthParts[n].visible = n === k;
  }

  /** Switch the face for `secs` seconds (0 = until changed). Falls back to the avatar's resting face. */
  setExpression(name, secs = 0) { this.exprName = EXPR[name] ? name : null; this.exprT = secs; }

  _updateFace(dt, s, T) {
    if (!this.eyes) return;
    let name = this.exprName || this.baseExpr;
    if (this.exprName && this.exprT > 0) { this.exprT -= dt; if (this.exprT <= 0) this.exprName = null; }
    if (s.pose === 'cheer' && !this.exprName) name = 'cheer';
    const X = EXPR[name] || EXPR.neutral;
    const e = this._ex, k = Math.min(1, dt * 12);
    e.open += (X.open - e.open) * k;
    e.bl += ((X.browL ?? X.brow) - e.bl) * k; e.br += ((X.browR ?? X.brow) - e.br) * k;
    e.tl += (X.tilt - e.tl) * k; e.tr += ((X.tiltR ?? X.tilt) - e.tr) * k;
    e.gy += ((X.gy || 0) - e.gy) * k;
    // lazy eyes: tiny drift + follow the head's look target
    e.gx += ((s.lookAt ? Math.sign(s.lookAt) * 0.004 : Math.sin(T * 0.6) * 0.002) - e.gx) * Math.min(1, dt * 5);
    const blink = (T % 3.7) < 0.12 ? 0.15 : 1;
    for (const ey of this.eyes) {
      const closed = X.arc;
      ey.w.visible = ey.p.visible = ey.g.visible = !closed; ey.arc.visible = !!closed;
      const o = Math.max(0.05, e.open * blink);
      ey.w.scale.y = 1.1 * Math.min(1.25, o + (o > 1 ? 0 : 0.0)); ey.p.scale.y = 1.15 * Math.min(1.1, o); ey.p.scale.x = 0.9 * (X.pupil || 1);
      ey.p.position.x = 0.051 * ey.s + e.gx; ey.p.position.y = 0.008 + e.gy * 0.01;
    }
    for (const b of this.brows) {
      const left = b.s < 0;
      b.m.position.y = b.y + (left ? e.bl : e.br) * 0.01;
      b.m.rotation.z = (left ? e.tl : e.tr) * b.s;
    }
    let shape = X.mouth;
    if (s.talking) shape = X.mouth === 'line' || X.mouth === 'smirk' ? 'open' : X.mouth;
    this._showMouth(shape);
    if (s.talking && shape === 'open') this.mouthParts.open.scale.y = 0.5 + Math.abs(Math.sin(T * 14)) * 0.9;
    else if (this.mouthParts.open) this.mouthParts.open.scale.y = 0.9;
  }

  _hair(style, mat, L) {
    const h = this.head;
    const add = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); h.add(m); return m; };
    if (style === 'bald') return;
    // a base cap of hair used by most styles
    const base = (sy = 0.92, y = 0.03) => add(sph(0.162, mat, 1.0, sy, 1.02, 10, 7), 0, y, -0.018);
    if (style === 'shaggy') {
      base(0.95, 0.04);
      add(sph(0.158, mat, 1.06, 1.0, 0.92, 10, 7), 0, -0.03, -0.045);       // back volume
      for (const s of [-1, 1]) {
        add(box(0.06, 0.17, 0.17, mat), 0.138 * s, -0.045, -0.01, 0, 0, -0.08 * s);  // over the ears
        add(box(0.05, 0.1, 0.06, mat), 0.13 * s, -0.1, 0.06, 0.2, 0, -0.1 * s);      // sideburn tuft
      }
      // ragged back edge
      for (let i = -2; i <= 2; i++) add(box(0.07, 0.09, 0.05, mat), i * 0.055, -0.13 - Math.abs(i) * 0.005, -0.11 + Math.abs(i) * 0.02, -0.3, 0, i * 0.12);
      // fringe: chunky angled locks over the forehead
      add(box(0.1, 0.06, 0.07, mat), -0.06, 0.085, 0.118, -0.55, 0, 0.3);
      add(box(0.1, 0.06, 0.07, mat), 0.035, 0.095, 0.122, -0.6, 0, -0.18);
      add(box(0.07, 0.07, 0.06, mat), 0.1, 0.07, 0.11, -0.5, 0, -0.45);
      // tufts on top
      add(cone(0.05, 0.11, mat, 4), -0.03, 0.18, -0.02, -0.5, 0, 0.35);
      add(cone(0.045, 0.1, mat, 4), 0.05, 0.17, -0.06, -0.8, 0, -0.3);
    } else if (style === 'bob' || style === 'pigtails') {
      base(0.95, 0.035);
      add(sph(0.16, mat, 1.08, 0.98, 0.92, 10, 7), 0, -0.04, -0.045);
      for (const s of [-1, 1]) add(box(0.06, 0.2, 0.2, mat), 0.135 * s, -0.07, -0.01, 0, 0, -0.06 * s);
      add(box(0.27, 0.07, 0.07, mat), 0, 0.095, 0.115, -0.3);
      if (style === 'pigtails') for (const s of [-1, 1]) {
        add(sph(0.06, mat, 1, 1.3, 1, 8, 6), 0.18 * s, -0.06, -0.06);
      }
    } else if (style === 'ponytail') {
      base(0.92, 0.04);
      add(box(0.24, 0.06, 0.07, mat), 0.02, 0.1, 0.11, -0.4, 0, -0.1);
      const tail = add(cap(0.045, 0.16, mat, 6), 0, -0.02, -0.19, 0.5);
      add(sph(0.035, M(L.acc.tie2 || '#c0443f'), 1, 1, 1, 6, 4), 0, 0.06, -0.16);
      this.tail = tail;
    } else if (style === 'bun' || style === 'grandma') {
      base(0.88, 0.04);
      add(sph(0.075, mat, 1, 0.9, 1, 8, 6), 0, 0.09, -0.15);
      add(box(0.24, 0.04, 0.06, mat), 0, 0.1, 0.11, -0.5);
    } else if (style === 'long') {
      base(0.95, 0.035);
      add(box(0.3, 0.36, 0.1, mat), 0, -0.12, -0.11);
      for (const s of [-1, 1]) add(box(0.06, 0.3, 0.13, mat), 0.14 * s, -0.1, 0.0);
      add(box(0.27, 0.06, 0.07, mat), 0.02, 0.1, 0.115, -0.35, 0, -0.12);
    } else if (style === 'quiff' || style === 'spiky') {
      base(0.8, 0.05);
      const n = style === 'spiky' ? 6 : 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        add(cone(0.05, 0.12, mat, 4), Math.cos(a) * 0.06, 0.17, Math.sin(a) * 0.05 + 0.02, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
      }
      if (style === 'quiff') add(box(0.18, 0.08, 0.12, mat), 0, 0.15, 0.08, -0.6);
    } else if (style === 'neat') {
      base(0.78, 0.06);
      add(box(0.25, 0.045, 0.13, mat), 0.01, 0.11, 0.05, 0, 0, 0.08);
      for (const s of [-1, 1]) add(box(0.04, 0.09, 0.14, mat), 0.142 * s, 0.0, -0.02);
    } else if (style === 'curly') {
      // keriting: a cloud of overlapping curls, tighter at the front
      base(0.9, 0.04);
      const r = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
      for (let i = 0; i < 18; i++) {
        const a = r(i) * Math.PI * 2, e = 0.25 + r(i + 40) * 1.0;
        const R = 0.14;
        add(sph(0.055 + r(i + 7) * 0.02, mat, 1, 0.95, 1, 7, 5), Math.cos(a) * Math.sin(e) * R * 1.05, 0.03 + Math.cos(e) * R * 0.95, Math.sin(a) * Math.sin(e) * R * 0.95 - 0.02);
      }
      for (const s of [-1, 1]) { add(sph(0.045, mat, 1, 1.2, 1, 7, 5), 0.135 * s, 0.0, -0.03); add(sph(0.04, mat, 1, 1, 1, 7, 5), 0.128 * s, -0.06, -0.06); }
      for (const x of [-0.07, 0, 0.065]) add(sph(0.038, mat, 1, 0.9, 0.9, 7, 5), x, 0.105 - Math.abs(x) * 0.2, 0.105);
    } else if (style === 'belahtengah') {
      // 90s middle-part curtains, ears half covered
      base(0.88, 0.04);
      add(sph(0.158, mat, 1.04, 0.95, 0.9, 10, 7), 0, -0.03, -0.05);
      for (const s of [-1, 1]) {
        add(box(0.095, 0.05, 0.06, mat), 0.065 * s, 0.1, 0.118, -0.55, 0, -0.55 * s);   // swept away from the part
        add(box(0.05, 0.085, 0.06, mat), 0.118 * s, 0.062, 0.1, -0.15, 0, -0.3 * s);
        add(box(0.045, 0.17, 0.15, mat), 0.138 * s, -0.035, -0.01, 0, 0, -0.05 * s);
      }
    } else if (style === 'undercut') {
      // shaved sides, textured top pushed back
      const dark = M('#' + new THREE.Color(L.hair).multiplyScalar(0.55).getHexString());
      base(0.7, 0.05);
      for (const s of [-1, 1]) add(box(0.02, 0.08, 0.13, dark), 0.134 * s, 0.015, -0.03);
      add(box(0.19, 0.075, 0.24, mat), 0, 0.125, -0.005);
      add(box(0.18, 0.06, 0.1, mat), 0, 0.13, 0.1, -0.5);
      for (let i = -1; i <= 1; i++) add(cone(0.035, 0.08, mat, 4), i * 0.06, 0.185, 0.0, -0.3, 0, i * 0.15);
    } else if (style === 'braid') {
      // side-parted, one long plait down the back
      base(0.92, 0.04);
      add(sph(0.158, mat, 1.04, 0.95, 0.9, 10, 7), 0, -0.03, -0.045);
      add(box(0.17, 0.065, 0.07, mat), -0.05, 0.095, 0.115, -0.4, 0, 0.3);
      add(box(0.09, 0.05, 0.06, mat), 0.09, 0.09, 0.105, -0.35, 0, -0.5);
      const plait = new THREE.Group(); plait.position.set(0, -0.06, -0.15); h.add(plait);
      for (let i = 0; i < 5; i++) { const seg = sph(0.04, mat, 1, 1.25, 0.9, 7, 5); seg.position.set(Math.sin(i * 1.4) * 0.018, -i * 0.065, -i * 0.014); plait.add(seg); }
      const tie = sph(0.026, M(L.acc.tie2 || '#e9c64f'), 1, 0.7, 1, 6, 4); tie.position.set(0, -0.34, -0.07); plait.add(tie);
      this.tail = plait;
    } else if (style === 'twinbun') {
      base(0.88, 0.04);
      add(box(0.25, 0.06, 0.07, mat), 0, 0.1, 0.112, -0.45);
      for (const s of [-1, 1]) {
        add(sph(0.065, mat, 1, 0.95, 1, 8, 6), 0.1 * s, 0.17, -0.03);
        add(sph(0.022, M(L.acc.tie2 || '#c0443f'), 1, 0.6, 1, 6, 4), 0.1 * s, 0.125, -0.03);
      }
    } else if (style === 'hijab') {
      // kerudung: wrap over head + neck, face stays open
      const sc = M(L.acc.hijab || L.hair);
      add(sph(0.168, sc, 1.02, 0.98, 1.0, 10, 7), 0, 0.03, -0.025);
      add(box(0.25, 0.04, 0.05, sc), 0, 0.085, 0.125, -0.25);                       // forehead edge
      for (const s of [-1, 1]) {
        add(box(0.045, 0.2, 0.13, sc), 0.14 * s, -0.05, 0.04, 0, 0, -0.05 * s);    // cheek drape
      }
      add(sph(0.17, sc, 1.0, 0.7, 0.85, 9, 6), 0, -0.17, -0.04);                           // under the chin, over the shoulders
    } else if (style === 'buzz') {
      base(0.72, 0.06);
    } else {
      base(0.85, 0.05);
      for (let i = 0; i < 6; i++) {
        const t = sph(0.05, mat, 1, 1, 1, 6, 4); const a = (i / 6) * Math.PI * 2;
        add(t, Math.cos(a) * 0.1, 0.13 + Math.sin(i * 1.7) * 0.02, Math.sin(a) * 0.09);
      }
    }
  }

  _graphic(kind, top) {
    const g = new THREE.Group(); g.position.set(0, 0.32, 0.116); this.spine.add(g);
    if (kind === 'cassette') {
      g.add(deco(box(0.14, 0.09, 0.006, M('#6d5fb0'))));
      const lab = deco(box(0.11, 0.035, 0.008, M('#e9c64f'))); lab.position.y = 0.006; g.add(lab);
      for (const s of [-1, 1]) { const r = deco(box(0.022, 0.022, 0.01, M('#3c2f5c'))); r.position.set(0.026 * s, 0.006, 0.002); g.add(r); }
    } else if (kind === 'stars') {
      for (const [x, y] of [[-0.05, 0.03], [0.04, 0.05], [0.02, -0.04], [-0.04, -0.05], [0.07, -0.01]]) {
        const s = deco(cone(0.02, 0.006, M(top.graphicColor || '#2d5aa8'), 5)); s.rotation.x = Math.PI / 2; s.position.set(x, y, 0); g.add(s);
      }
    } else if (kind === 'heart') {
      const s = deco(sph(0.03, M(top.graphicColor || '#e2574c'), 1.3, 1, 0.3, 8, 6)); g.add(s);
    } else if (kind === 'number') {
      const s = deco(box(0.06, 0.09, 0.006, M(top.graphicColor || '#ffffff'))); g.add(s);
    } else if (kind === 'plaid') {
      for (let i = -2; i <= 2; i++) {
        const v = deco(box(0.012, 0.42, 0.004, M(top.graphicColor || '#2b3a55'))); v.position.set(i * 0.05, -0.08, 0); g.add(v);
      }
    }
  }

  _outer(o, mat, topM) {
    const sp = this.spine;
    const open = o.type !== 'blazer' || o.open;
    if (o.type === 'vest') {
      for (const s of [-1, 1]) { const p = box(0.12, 0.38, 0.05, mat); p.position.set(0.09 * s, 0.26, 0.09); sp.add(p); }
      const back = box(0.33, 0.4, 0.06, mat); back.position.set(0, 0.26, -0.1); sp.add(back);
      return;
    }
    const w = 0.13;
    for (const s of [-1, 1]) {
      const panel = box(w, 0.46, 0.06, mat); panel.position.set((open ? 0.1 : 0.06) * s, 0.25, 0.1); panel.rotation.y = -0.2 * s; sp.add(panel);
      const side = box(0.06, 0.44, 0.22, mat); side.position.set(0.16 * s, 0.25, -0.0); sp.add(side);
      const collar = box(0.07, 0.1, 0.05, mat); collar.position.set(0.075 * s, 0.5, 0.1); collar.rotation.set(-0.3, 0, -0.5 * s); sp.add(collar);
      if (o.pocket) { const p = deco(box(0.06, 0.05, 0.01, mat)); p.position.set(0.1 * s, 0.38, 0.135); sp.add(p); }
    }
    const back = box(0.34, 0.46, 0.06, mat); back.position.set(0, 0.25, -0.1); sp.add(back);
    const shoulders = sph(0.175, mat, 1, 0.45, 0.75, 8, 6); shoulders.position.y = 0.45; sp.add(shoulders);
    if (o.pins) {
      ['#e2574c', '#f2c33d', '#5fb36a'].forEach((c, i) => {
        const pin = deco(sph(0.012, M(c), 1, 1, 0.5, 6, 4)); pin.position.set(0.11 - (i % 2) * 0.025, 0.38 - i * 0.022, 0.135); sp.add(pin);
      });
    }
  }

  setCardVisible(v) { if (this.cardGroup) this.cardGroup.forEach((m) => (m.visible = v)); }

  /**
   * @param {number} dt
   * @param {object} s  speed, airborne, pose ('stand'|'sit'|'type'|'sitFloor'|'hop1'|'hop2'|'throw'|'crouch'|'wave'|'cheer'|'sad'|'balance'),
   *                   poseAmt (0..1 for throw/crouch), lookAt, talking, handsBehind
   */
  update(dt, s = {}) {
    this.time += dt;
    const speed = s.speed || 0;
    const pose = s.pose || 'stand';
    const target = Math.min(speed / 2.4, 1);
    this.blend += (target - this.blend) * Math.min(1, dt * 10);
    const run = THREE.MathUtils.clamp((speed - 2.8) / 1.8, 0, 1);
    const freq = 1.75 + run * 1.1;
    this.phase += dt * freq * Math.PI * 2 * Math.max(this.blend, 0.0001);
    const p = this.phase, b = this.blend;
    const sw = Math.sin(p), sw2 = Math.sin(p + Math.PI);
    const L = this.legL, R = this.legR, AL = this.armL, AR = this.armR;
    const T = this.time;

    // reset secondary rotations that some poses set
    this.spine.rotation.z = 0; this.hips.rotation.x = 0;
    L.hip.rotation.z = R.hip.rotation.z = 0;
    AL.sh.rotation.y = AR.sh.rotation.y = 0;

    if (pose === 'sit' || pose === 'type') {
      this.hips.position.y = 0.5;
      L.hip.rotation.x = R.hip.rotation.x = -1.45;
      L.knee.rotation.x = R.knee.rotation.x = 1.5;
      L.ankle.rotation.x = R.ankle.rotation.x = 0;
      this.spine.rotation.x = 0.06; this.spine.rotation.y = 0;
      const typing = pose === 'type' ? 1 : 0;
      const tap = Math.sin(T * 14) * 0.05 * typing;
      AL.sh.rotation.x = -0.9 * typing - 0.15 + tap;
      AR.sh.rotation.x = -0.9 * typing - 0.15 - tap;
      AL.elbow.rotation.x = -0.7 * typing - 0.2 * (1 - typing);
      AR.elbow.rotation.x = -0.7 * typing - 0.2 * (1 - typing);
      AL.sh.rotation.z = 0.12; AR.sh.rotation.z = -0.12;
      this.body.position.y = 0.075 * this.look.height + Math.sin(T * 1.6) * 0.004;
    } else if (pose === 'sitFloor') {
      this.hips.position.y = 0.12;
      L.hip.rotation.x = R.hip.rotation.x = -1.35;
      L.hip.rotation.z = 0.7; R.hip.rotation.z = -0.7;
      L.knee.rotation.x = R.knee.rotation.x = 2.2;
      this.spine.rotation.x = 0.25; this.spine.rotation.y = 0;
      AL.sh.rotation.x = AR.sh.rotation.x = -0.7 + Math.sin(T * 1.2) * 0.04;
      AL.elbow.rotation.x = AR.elbow.rotation.x = -0.6;
      AL.sh.rotation.z = 0.2; AR.sh.rotation.z = -0.2;
    } else if (pose === 'hop1' || pose === 'balance') {
      // standing on the left leg, right knee up, arms out for balance
      const air = s.airborne ? 1 : 0;
      const wob = s.wobble || 0;
      this.hips.position.y = 0.8 - 0.04 * (1 - air);
      L.hip.rotation.x = -0.1 - 0.3 * air; L.knee.rotation.x = 0.15 + 0.4 * air;
      R.hip.rotation.x = -0.9; R.knee.rotation.x = 1.6;
      L.ankle.rotation.x = 0; R.ankle.rotation.x = 0.3;
      this.spine.rotation.x = 0.1; this.spine.rotation.y = 0;
      this.spine.rotation.z = wob * 0.35;
      AL.sh.rotation.x = -0.2; AR.sh.rotation.x = -0.2;
      AL.sh.rotation.z = 1.2 + wob * 0.6; AR.sh.rotation.z = -1.2 + wob * 0.6;
      AL.elbow.rotation.x = AR.elbow.rotation.x = -0.25;
    } else if (pose === 'hop2') {
      const air = s.airborne ? 1 : 0;
      this.hips.position.y = 0.8 - 0.1 * (1 - air);
      L.hip.rotation.x = R.hip.rotation.x = -0.35 - 0.3 * air;
      L.knee.rotation.x = R.knee.rotation.x = 0.6 + 0.4 * air;
      L.hip.rotation.z = 0.12; R.hip.rotation.z = -0.12;
      L.ankle.rotation.x = R.ankle.rotation.x = -0.2;
      this.spine.rotation.x = 0.25; this.spine.rotation.y = 0;
      AL.sh.rotation.x = AR.sh.rotation.x = air ? -1.1 : 0.4;
      AL.sh.rotation.z = 0.5; AR.sh.rotation.z = -0.5;
      AL.elbow.rotation.x = AR.elbow.rotation.x = -0.3;
    } else if (pose === 'throw') {
      // poseAmt 0 = wind-up, 1 = released (underarm toss)
      const k = s.poseAmt ?? 0;
      this.hips.position.y = 0.78;
      L.hip.rotation.x = -0.35; L.knee.rotation.x = 0.4;
      R.hip.rotation.x = 0.25; R.knee.rotation.x = 0.15;
      this.spine.rotation.x = 0.2 - k * 0.1; this.spine.rotation.y = 0.2 - k * 0.3;
      AR.sh.rotation.x = 0.9 - k * 2.2; AR.elbow.rotation.x = -0.2;
      AR.sh.rotation.z = -0.15;
      AL.sh.rotation.x = -0.3; AL.sh.rotation.z = 0.5; AL.elbow.rotation.x = -0.4;
    } else if (pose === 'crouch') {
      const k = s.poseAmt ?? 1;
      this.hips.position.y = 0.8 - 0.32 * k;
      L.hip.rotation.x = -1.3 * k; L.knee.rotation.x = 1.9 * k;
      R.hip.rotation.x = -0.4 * k; R.knee.rotation.x = 1.6 * k;
      L.ankle.rotation.x = -0.4 * k;
      this.spine.rotation.x = 0.55 * k; this.spine.rotation.y = 0;
      AR.sh.rotation.x = -1.0 * k; AR.elbow.rotation.x = -0.1;
      AL.sh.rotation.x = -0.3 * k; AL.elbow.rotation.x = -0.6 * k;
      AL.sh.rotation.z = 0.15; AR.sh.rotation.z = -0.1;
    } else if (pose === 'rope') {
      // turning a skipping rope: right arm out front, hand circling (s.ropeAngle)
      const a = s.ropeAngle || 0;
      this.hips.position.y = 0.8;
      L.hip.rotation.x = -0.1; R.hip.rotation.x = 0.1; L.knee.rotation.x = R.knee.rotation.x = 0.08;
      this.spine.rotation.x = 0.06; this.spine.rotation.y = 0;
      AR.sh.rotation.x = -0.9 + Math.cos(a) * 0.45; AR.sh.rotation.z = -0.25 + Math.sin(a) * 0.3; AR.elbow.rotation.x = -0.35;
      AL.sh.rotation.x = 0.05; AL.sh.rotation.z = 0.18; AL.elbow.rotation.x = -0.2;
    } else if (pose === 'cover') {
      // seeker counting with eyes covered, leaning on the base
      this.hips.position.y = 0.8;
      L.hip.rotation.x = R.hip.rotation.x = 0; L.knee.rotation.x = R.knee.rotation.x = 0.06;
      this.spine.rotation.x = 0.28 + Math.sin(T * 2.2) * 0.02; this.spine.rotation.y = 0;
      AR.sh.rotation.x = AL.sh.rotation.x = -2.3; AR.sh.rotation.z = 0.35; AL.sh.rotation.z = -0.35;
      AR.elbow.rotation.x = AL.elbow.rotation.x = -1.9;
    } else if (pose === 'flick') {
      // kneeling marble shot; poseAmt 0 = aiming, 1 = flicked
      const k = s.poseAmt ?? 0;
      this.hips.position.y = 0.42;
      L.hip.rotation.x = -1.5; L.knee.rotation.x = 2.2; R.hip.rotation.x = 0.1; R.knee.rotation.x = 1.9;
      L.ankle.rotation.x = -0.5;
      this.spine.rotation.x = 0.75; this.spine.rotation.y = 0;
      AR.sh.rotation.x = -1.15 - k * 0.15; AR.sh.rotation.z = -0.05; AR.elbow.rotation.x = -0.15 + k * 0.1;
      AL.sh.rotation.x = -0.9; AL.sh.rotation.z = 0.25; AL.elbow.rotation.x = -0.4;
    } else if (pose === 'ride') {
      // seated on the saddle, hands on the bars, legs pedalling (s.pedal = crank angle)
      const ph = s.pedal || 0;
      this.hips.position.y = 0.9;
      L.hip.rotation.x = -1.05 + Math.sin(ph) * 0.55; R.hip.rotation.x = -1.05 - Math.sin(ph) * 0.55;
      L.knee.rotation.x = 1.15 - Math.cos(ph) * 0.5 + 0.2; R.knee.rotation.x = 1.15 + Math.cos(ph) * 0.5 + 0.2;
      L.ankle.rotation.x = 0.2; R.ankle.rotation.x = 0.2;
      this.spine.rotation.x = 0.3; this.spine.rotation.y = 0;
      AL.sh.rotation.x = AR.sh.rotation.x = -1.2; AL.sh.rotation.z = 0.12; AR.sh.rotation.z = -0.12;
      AL.elbow.rotation.x = AR.elbow.rotation.x = -0.35;
    } else if (pose === 'arch') {
      // gate kid: both hands raised forward-up to clasp the partner's hands (poseAmt 0 = high arch, 1 = dropped)
      const k = s.poseAmt ?? 0;
      this.hips.position.y = 0.8;
      L.hip.rotation.x = R.hip.rotation.x = 0; L.knee.rotation.x = R.knee.rotation.x = 0.05;
      this.spine.rotation.x = 0.02; this.spine.rotation.y = 0;
      const sway = Math.sin(T * 3.2) * 0.03 * (1 - k);
      AR.sh.rotation.x = AL.sh.rotation.x = -2.3 + k * 0.95 + sway;
      AR.sh.rotation.z = -0.05; AL.sh.rotation.z = 0.05;
      AR.elbow.rotation.x = AL.elbow.rotation.x = -0.12 - k * 0.25;
    } else if (pose === 'wave' || pose === 'cheer' || pose === 'sad') {
      this.hips.position.y = 0.8 + (pose === 'cheer' ? Math.abs(Math.sin(T * 6)) * 0.06 : 0);
      L.hip.rotation.x = R.hip.rotation.x = 0; L.knee.rotation.x = R.knee.rotation.x = 0.05;
      this.spine.rotation.x = pose === 'sad' ? 0.3 : 0; this.spine.rotation.y = 0;
      if (pose === 'wave') {
        AR.sh.rotation.x = -0.2; AR.sh.rotation.z = -2.6 + Math.sin(T * 9) * 0.3; AR.elbow.rotation.x = -0.4;
        AL.sh.rotation.x = 0; AL.sh.rotation.z = 0.12; AL.elbow.rotation.x = -0.1;
      } else if (pose === 'cheer') {
        AR.sh.rotation.z = -2.8 + Math.sin(T * 12) * 0.15; AL.sh.rotation.z = 2.8 - Math.sin(T * 12) * 0.15;
        AR.sh.rotation.x = AL.sh.rotation.x = 0; AR.elbow.rotation.x = AL.elbow.rotation.x = -0.2;
      } else {
        AR.sh.rotation.x = AL.sh.rotation.x = 0.1; AR.sh.rotation.z = -0.05; AL.sh.rotation.z = 0.05;
        AR.elbow.rotation.x = AL.elbow.rotation.x = -0.05;
      }
    } else {
      const stride = 0.55 + run * 0.35;
      const breathe = Math.sin(T * 1.8) * 0.006 * (1 - b);
      this.hips.position.y = 0.8 + Math.abs(Math.cos(p)) * 0.035 * b - 0.02 * b - run * 0.02 + breathe;
      L.hip.rotation.x = sw * stride * b;
      R.hip.rotation.x = sw2 * stride * b;
      L.knee.rotation.x = Math.max(0, -Math.cos(p)) * (0.9 + run * 0.5) * b + 0.05;
      R.knee.rotation.x = Math.max(0, Math.cos(p)) * (0.9 + run * 0.5) * b + 0.05;
      L.ankle.rotation.x = -L.hip.rotation.x * 0.3;
      R.ankle.rotation.x = -R.hip.rotation.x * 0.3;
      this.spine.rotation.x = 0.04 + run * 0.18 * b;
      this.spine.rotation.y = sw * 0.08 * b;
      AL.sh.rotation.x = sw2 * (0.5 + run * 0.4) * b;
      AR.sh.rotation.x = sw * (0.5 + run * 0.4) * b;
      AL.elbow.rotation.x = -(0.25 + run * 0.9) * b - 0.08;
      AR.elbow.rotation.x = -(0.25 + run * 0.9) * b - 0.08;
      if (s.airborne) {
        L.hip.rotation.x = -0.5; L.knee.rotation.x = 0.9;
        R.hip.rotation.x = 0.2; R.knee.rotation.x = 0.4;
        AL.sh.rotation.x = -0.6; AR.sh.rotation.x = -0.4;
        AL.sh.rotation.z = 0.5; AR.sh.rotation.z = -0.5;
      } else {
        AL.sh.rotation.z = 0.1 + 0.05 * (1 - b);
        AR.sh.rotation.z = -0.1 - 0.05 * (1 - b);
      }
      if (s.handsBehind) {
        AL.sh.rotation.x = 0.35; AR.sh.rotation.x = 0.35;
        AL.elbow.rotation.x = -0.9; AR.elbow.rotation.x = -0.9;
        AL.sh.rotation.z = 0.25; AR.sh.rotation.z = -0.25;
      }
      if (s.phone && this.phone) {
        AR.sh.rotation.x = -0.5; AR.elbow.rotation.x = -1.4; AR.sh.rotation.z = -0.05;
      }
    }

    // head turns toward a target yaw (relative), clamped
    const want = s.lookAt == null ? 0 : THREE.MathUtils.clamp(s.lookAt, -1.1, 1.1);
    this.headYaw += (want - this.headYaw) * Math.min(1, dt * 4);
    this.neck.rotation.y = this.headYaw;
    this.head.rotation.x = s.talking ? Math.sin(T * 9) * 0.03 : (s.phone ? 0.35 : Math.sin(T * 0.7) * 0.02);
    this._updateFace?.(dt, s, T);
  }
}
