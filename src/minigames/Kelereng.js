import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { toon } from '../core/materials.js';
import { t } from '../i18n/i18n.js';

// KELERENG — "main bunderan" (circle game), one documented ruleset:
//  • Target marbles sit in the middle of a chalk circle (R ≈ 0.8 m).
//  • Players take turns flicking their own shooter (gacoan) from the
//    shooting ring (1.6 m) or, on a bonus shot, from where it stopped.
//  • Any target marble that ends up outside the circle is yours.
//  • Knock one out → shoot again from where your gacoan stopped
//    (if it stopped outside the circle).
//  • If your gacoan stops INSIDE the circle you're "mati": you put one of
//    your won marbles back in the middle and your turn ends.
//  • When the circle is empty, whoever holds the most marbles wins.
//    (Options: number of marbles, opponents, difficulty, bonus-shot rule.)

const R_CIRCLE = 0.8, R_LINE = 1.6, R_MARBLE = 0.045, R_SHOOTER = 0.058;
const DECEL = 0.75;          // m/s² rolling friction
const V_MAX = 3.1;           // full-power flick
const DIFF = { easy: { err: 0.13, pw: 0.22 }, normal: { err: 0.075, pw: 0.13 }, hard: { err: 0.035, pw: 0.07 } };
const GLASS = ['#7ec8e3', '#f2c33d', '#9be37e', '#f29bb8', '#c8a8ff', '#ffb35c', '#7ee3c8'];
const RIVAL_COLORS = { bayu: '#4a90d9', dimas: '#5fb36a', raka: '#9b6ad9', putri: '#f29bb8' };

export class Kelereng extends MiniGame {
  setup() {
    this.gestures = true; // pull-back + release flick owns one-finger drags
    const g = this.game;
    const L = g.env.layout?.kelereng;
    if (!L) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.c = new THREE.Vector3(L.center[0], 0, L.center[1]);
    this.bonusRule = this.opts.bonus !== 'off';
    this.group = new THREE.Group();
    g.scene.add(this.group);
    // chalk circle + shooting ring
    const PO = { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 };
    const chalk = new THREE.MeshBasicMaterial({ color: '#f4efe2', transparent: true, opacity: 0.9, depthWrite: false, ...PO });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(R_CIRCLE, 48), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.2, depthWrite: false, ...PO }));
    fill.rotation.x = -Math.PI / 2; fill.position.set(this.c.x, 0.016, this.c.z); fill.renderOrder = 2; fill.userData.noOutline = true; this.group.add(fill);
    const ring = new THREE.Mesh(new THREE.RingGeometry(R_CIRCLE - 0.035, R_CIRCLE + 0.035, 64), chalk);
    ring.rotation.x = -Math.PI / 2; ring.position.set(this.c.x, 0.018, this.c.z); ring.renderOrder = 3; ring.userData.noOutline = true; this.group.add(ring);
    for (let i = 0; i < 40; i++) {
      if (i % 2) continue;
      const a0 = (i / 40) * Math.PI * 2;
      const dash = new THREE.Mesh(new THREE.RingGeometry(R_LINE - 0.025, R_LINE + 0.025, 6, 1, a0, (Math.PI * 2) / 40), chalk);
      dash.rotation.x = -Math.PI / 2; dash.position.set(this.c.x, 0.018, this.c.z); dash.renderOrder = 3; dash.userData.noOutline = true; this.group.add(dash);
    }
    // players
    const opp = (Array.isArray(this.opts.opponents) ? this.opts.opponents : [this.opts.opponents || 'bayu']).slice(0, Number(this.opts.count) || 1);
    this.players = [{ id: 'you', me: true, name: t('minigames.common.you'), color: '#e2574c', score: 0 }];
    for (const id of opp) this.players.push({ id, me: false, name: t(`characters.${id}`), color: RIVAL_COLORS[id] || '#4a90d9', score: 0, npc: this.borrow(id) });
    // spread NPCs around the outside
    this.players.forEach((p, i) => {
      p.homeA = Math.PI / 2 + (i / this.players.length) * Math.PI * 2;
      if (p.npc) {
        // stand around the circle, but never in the gasing pond / on a prop
        const bs = g.env.layout?.basin, br = (bs?.radius || 1.35) + 0.9;
        let a = p.homeA, x = 0, z = 0;
        for (let k = 0; k < 24; k++) {
          x = this.c.x + Math.cos(a) * 2.4; z = this.c.z + Math.sin(a) * 2.4;
          if (!bs || Math.hypot(x - bs.pos[0], z - bs.pos[1]) > br) break;
          a += 0.4;
        }
        p.npc.setPosition(x, z); this.faceTo(p.npc.object, this.c.x, this.c.z); p.npc.drive = { pose: 'stand' };
      }
    });
    this.clearArea(this.c.x, this.c.z, 3.0);
    // target marbles in a tight cross/cluster in the middle
    this.marbles = [];
    const n = Number(this.opts.marbles) || 9;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, r = i === 0 ? 0 : 0.11 * Math.sqrt(i);
      this._addMarble(Math.cos(a) * r, Math.sin(a) * r, GLASS[i % GLASS.length], false);
    }
    this.turn = 0;
    this.shots = 0;
    this.from = null;            // bonus-shot origin (local x,z) or null = ring
    this.spotA = Math.PI / 2;    // angle on the shooting ring
    this.aim = 0;                // offset from "toward centre"
    this.pow = 0; this.powT = 0;
    this.shooter = null;
    this.phase = 'intro';
    this.introT = 0;
    this.msg(this.T('ready'), 'info', 1.2);
    this._hud(true);
  }

  _addMarble(x, z, color, shooter, owner = null) {
    const r = shooter ? R_SHOOTER : R_MARBLE;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), toon(color));
    m.castShadow = true;
    const hi = new THREE.Mesh(new THREE.SphereGeometry(r * 0.35, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    hi.position.set(-r * 0.35, r * 0.45, r * 0.25); hi.userData.noOutline = true; m.add(hi);
    this.group.add(m);
    const o = { mesh: m, x, z, vx: 0, vz: 0, r, mass: shooter ? 1.6 : 1, shooter, owner, out: false, alive: true };
    if (!shooter) this.marbles.push(o);
    this._sync(o);
    return o;
  }

  _sync(o) { o.mesh.position.set(this.c.x + o.x, o.r, this.c.z + o.z); }

  get cur() { return this.players[this.turn % this.players.length]; }

  // shooting origin in local coords
  _origin() {
    if (this.from) return { x: this.from.x, z: this.from.z };
    return { x: Math.cos(this.spotA) * R_LINE, z: Math.sin(this.spotA) * R_LINE };
  }
  _dir() {
    const o = this._origin();
    const base = Math.atan2(-o.z, -o.x);
    return base + this.aim;
  }

  update(dt, input) {
    if (this.done || !this.group) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    const tap = this.takeTap();
    const frozen = this.paused || g.ui.modal;
    if (!frozen) {
      const P = this.cur;
      if (this.phase === 'intro') {
        this.introT += dt;
        if (this.introT > 1.2) this._startTurn();
      } else if (this.phase === 'aim' && P.me) {
        const gs = input.gesture;
        if (!this.autoplay && gs.down && gs.moved) {
          // slingshot: pull the screen back (down) and sideways, release to flick
          this.aim = clamp(-gs.dx / (innerWidth * 0.3) * 0.7, -0.7, 0.7); this.pow = clamp(gs.dy / (innerHeight * 0.4), 0, 1);
          this._pulling = true; this._renderMeter();
          if (this.cur?.me) { this.guide && (this.guide.scale.setScalar(0.6 + this.pow * 0.9)); }
        } else if (this._pulling) {
          this._pulling = false;
          const rel = gs.release;
          if (this.guide) this.guide.scale.setScalar(1);
          if (rel && rel.moved && rel.y - rel.sy > 40) { this._flick(clamp(this.pow, 0.08, 1)); return; }
        }
        const ax = this.axis(input);
        this.aim = clamp(this.aim + ax.x * dt * 0.9, -0.7, 0.7);
        if (!this.from && Math.abs(ax.y) > 0.2) this.spotA += ax.y * dt * 0.9;
        if (tap === 'left' || tap === 'right') this.aim = clamp(this.aim + (tap === 'left' ? -0.05 : 0.05), -0.7, 0.7);
        if (this.pressed(input) || this._auto('aim')) { this.phase = 'power'; this.powT = 0; g.audio.play('tick'); this._hud(true); }
      } else if (this.phase === 'power' && P.me) {
        this.powT += dt * 0.85;
        const k = this.powT % 2; this.pow = k < 1 ? k : 2 - k;
        if (this.pressed(input) || this._auto('power')) this._flick(this.pow);
      } else if (this.phase === 'npc') {
        this._npcStep(dt);
      } else if (this.phase === 'roll') {
        this._physics(dt);
      }
    }
    this._place(dt);
    this._camera(dt);
    this._renderMeter();
  }

  _startTurn() {
    const P = this.cur;
    if (!this.marbles.some((m) => m.alive && !m.out)) return this._end();
    if (this.shots > 60) return this._end();
    if (!this.shooter || !this.shooter.alive) {
      this.shooter = this._addMarble(0, 0, P.color, true, P);
    }
    const o = this._origin();
    this.shooter.x = o.x; this.shooter.z = o.z; this.shooter.vx = this.shooter.vz = 0; this._sync(this.shooter);
    this.aim = 0;
    if (P.me) {
      this.phase = 'aim';
      this.msg(this.from ? this.T('bonus') : this.T('yourTurn'), 'info', 1.0);
    } else {
      this.phase = 'npc';
      this._plan = this._npcPlan(P);
      this._npcT = 0;
      this.msg(this.T('theirTurn', { name: P.name }), 'info', 1.0);
    }
    this._hud(true);
  }

  _flick(power) {
    const s = this.shooter;
    const a = this._dir();
    const v = 0.35 + power * (V_MAX - 0.35);
    s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v;
    this.shots++;
    this.captured = [];
    this.phase = 'roll';
    this.rollT = 0;
    this.flickT = 0.35;
    this.game.audio.play('clack');
    this._hud(true);
  }

  _physics(dt) {
    this.rollT += dt;
    const all = [this.shooter, ...this.marbles.filter((m) => m.alive)];
    const steps = 6, h = dt / steps;
    for (let s = 0; s < steps; s++) {
      for (const o of all) {
        const sp = Math.hypot(o.vx, o.vz);
        if (sp > 0) {
          const ns = Math.max(0, sp - DECEL * h);
          o.vx *= ns / sp; o.vz *= ns / sp;
          o.x += o.vx * h; o.z += o.vz * h;
        }
        // soft boundary: the dirt stops anything far away
        const d = Math.hypot(o.x, o.z);
        if (d > 3.6) { o.x *= 3.6 / d; o.z *= 3.6 / d; o.vx *= -0.3; o.vz *= -0.3; }
      }
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j];
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = a.r + b.r;
        if (d < min && d > 1e-6) {
          const nx = dx / d, nz = dz / d;
          const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
          const ov = (min - d);
          const ta = b.mass / (a.mass + b.mass), tb = a.mass / (a.mass + b.mass);
          a.x -= nx * ov * ta; a.z -= nz * ov * ta; b.x += nx * ov * tb; b.z += nz * ov * tb;
          if (rel > 0) {
            const j2 = (1 + 0.9) * rel / (1 / a.mass + 1 / b.mass);
            a.vx -= (j2 / a.mass) * nx; a.vz -= (j2 / a.mass) * nz;
            b.vx += (j2 / b.mass) * nx; b.vz += (j2 / b.mass) * nz;
            if (rel > 0.15) this.game.audio.play('clack');
          }
        }
      }
    }
    for (const o of all) this._sync(o);
    const moving = all.some((o) => Math.hypot(o.vx, o.vz) > 0.01);
    if (!moving || this.rollT > 9) this._settle();
  }

  _settle() {
    const P = this.cur;
    const won = [];
    for (const m of this.marbles) {
      if (!m.alive) continue;
      if (Math.hypot(m.x, m.z) > R_CIRCLE) { m.alive = false; won.push(m); }
    }
    for (const m of won) { P.score++; this._collect(m, P); }
    const s = this.shooter;
    const inside = Math.hypot(s.x, s.z) < R_CIRCLE;
    let msg = '';
    let again = false;
    if (inside) {
      // "mati": give one marble back
      if (P.score > 0) {
        P.score--;
        this._addMarble((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12, GLASS[(this.marbles.length) % GLASS.length], false);
      }
      msg = this.T('dead', { name: P.name });
      this.game.audio.play('fail');
      this.from = null;
    } else if (won.length) {
      msg = this.T('gotN', { name: P.name, n: won.length });
      this.game.audio.play(P.me ? 'correct' : 'tick');
      if (this.bonusRule && Math.hypot(s.x, s.z) < 3.0) { again = true; this.from = { x: s.x, z: s.z }; }
      else this.from = null;
    } else {
      msg = this.T('miss', { name: P.name });
      this.from = null;
    }
    this.msg(msg, inside ? 'bad' : won.length ? 'good' : 'info', 1.3);
    this.phase = 'wait';
    this._hud(true);
    setTimeout(() => {
      if (this.done) return;
      if (!again) { this.turn++; if (this.shooter) { this.group.remove(this.shooter.mesh); this.shooter.alive = false; this.shooter = null; } }
      this._startTurn();
    }, 1300);
  }

  _collect(m, P) {
    const mesh = m.mesh;
    const t0 = performance.now();
    const from = mesh.position.clone();
    const to = P.npc ? P.npc.object.position.clone().setY(1.0) : this.game.player.object.position.clone().setY(1.0);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 600);
      mesh.position.lerpVectors(from, to, k); mesh.position.y += Math.sin(k * Math.PI) * 0.5;
      mesh.scale.setScalar(1 - k * 0.7);
      if (k < 1 && mesh.parent) requestAnimationFrame(step); else this.group?.remove(mesh);
    };
    step();
  }

  // ── NPC ─────────────────────────────────────────────────────
  _npcPlan(P) {
    // pick the target that's easiest to knock straight out of the circle
    const live = this.marbles.filter((m) => m.alive);
    let best = null, bestScore = -Infinity;
    const candidates = this.from ? [null] : [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i / 8) * Math.PI * 2);
    for (const m of live) {
      for (const a of candidates) {
        const o = this.from || { x: Math.cos(a) * R_LINE, z: Math.sin(a) * R_LINE };
        const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz);
        // the marble flies on in roughly the shot direction: distance to the edge along it
        const ux = dx / d, uz = dz / d;
        const b = m.x * ux + m.z * uz, cc = m.x * m.x + m.z * m.z - R_CIRCLE * R_CIRCLE;
        const toEdge = -b + Math.sqrt(Math.max(0, b * b - cc));
        // blocked by another marble on the way?
        let blocked = 0;
        for (const q of live) if (q !== m) { const tq = (q.x - o.x) * ux + (q.z - o.z) * uz; if (tq > 0 && tq < d) { const px = o.x + ux * tq - q.x, pz = o.z + uz * tq - q.z; if (Math.hypot(px, pz) < R_MARBLE * 2.2) blocked++; } }
        const score = -toEdge * 2 - d * 0.6 - blocked * 1.5;
        if (score > bestScore) { bestScore = score; best = { m, o, a, d, toEdge, ux, uz }; }
      }
    }
    if (!best) return null;
    const err = (Math.random() - 0.5) * 2 * this.D.err;
    const dir = Math.atan2(best.uz, best.ux) + err;
    // speed so the shooter still has ~0.5 m/s at the marble, plus energy to push it out
    const need = Math.sqrt(2 * DECEL * best.d + Math.pow(0.9 + best.toEdge * 1.6, 2));
    const pw = clamp((need - 0.35) / (V_MAX - 0.35) * (1 + (Math.random() - 0.5) * this.D.pw), 0.12, 1);
    return { spotA: best.a, dir, pw };
  }

  _npcStep(dt) {
    const P = this.cur;
    this._npcT += dt;
    const plan = this._plan;
    if (!plan) { this.turn++; this._startTurn(); return; }
    if (this._npcT < 0.9) {
      if (!this.from && plan.spotA != null) {
        // slide the shooting spot to the chosen place on the ring
        let d = plan.spotA - this.spotA; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.spotA += d * Math.min(1, dt * 5);
        const o = this._origin(); this.shooter.x = o.x; this.shooter.z = o.z; this._sync(this.shooter);
      }
      return;
    }
    if (this._npcT < 1.6) {
      const o = this._origin();
      const base = Math.atan2(-o.z, -o.x);
      let want = plan.dir - base; want = Math.atan2(Math.sin(want), Math.cos(want));
      this.aim += (clamp(want, -0.7, 0.7) - this.aim) * Math.min(1, dt * 4);
      return;
    }
    this._flick(plan.pw);
  }

  _auto(stage) {
    if (!this.autoplay) return false;
    if (stage === 'aim') { const plan = this._npcPlan(this.cur); if (plan) { if (!this.from) this.spotA = plan.spotA; const o = this._origin(); this.shooter.x = o.x; this.shooter.z = o.z; this._sync(this.shooter); let w = plan.dir - Math.atan2(-o.z, -o.x); this.aim = clamp(Math.atan2(Math.sin(w), Math.cos(w)), -0.7, 0.7); this._autoPw = plan.pw; } return true; }
    if (stage === 'power') { if (Math.abs(this.pow - (this._autoPw ?? 0.6)) < 0.03) { this.pow = this._autoPw; return true; } }
    return false;
  }

  _end() {
    this.phase = 'over';
    const me = this.players[0];
    const top = Math.max(...this.players.map((p) => p.score));
    const leaders = this.players.filter((p) => p.score === top);
    const win = me.score === top && leaders.length === 1;
    this.msg(win ? this.T('winMsg') : leaders.length > 1 && me.score === top ? this.T('draw') : this.T('loseMsg'), win ? 'good' : 'bad', 2);
    for (const p of this.players) if (p.npc) p.npc.drive = { pose: win ? 'sad' : 'cheer' };
    this._hud(true);
    setTimeout(() => this.finish(win ? 'win' : 'lose'), 1500);
  }

  // ── presentation ────────────────────────────────────────────
  _place(dt) {
    const P = this.cur;
    if (!this.shooter || !this.group) return;
    // the active player kneels behind their gacoan
    const o = this._origin();
    const a = this._dir();
    const kx = this.c.x + o.x - Math.cos(a) * 0.55, kz = this.c.z + o.z - Math.sin(a) * 0.55;
    const aiming = this.phase === 'aim' || this.phase === 'power' || this.phase === 'npc';
    this.flickT = Math.max(0, (this.flickT || 0) - dt);
    const pose = { pose: aiming || this.flickT > 0 ? 'flick' : 'stand', poseAmt: this.flickT > 0 ? 1 : 0, speed: 0 };
    const pl = this.game.player;
    if (P.me && (aiming || this.phase === 'roll')) {
      pl.object.position.set(kx, 0, kz); pl.object.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
      pl.model.update(dt, pose);
    } else {
      const ma = Math.PI / 2;
      pl.object.position.set(this.c.x + Math.cos(ma) * 2.4, 0, this.c.z + Math.sin(ma) * 2.4);
      this.faceTo(pl.object, this.c.x, this.c.z);
      pl.model.update(dt, { pose: this.phase === 'over' ? (this.players[0].score >= Math.max(...this.players.map((p) => p.score)) ? 'cheer' : 'sad') : 'stand' });
    }
    for (const p of this.players) {
      if (!p.npc || this.phase === 'over') continue;
      if (p === P && (aiming || this.phase === 'roll')) {
        p.npc.object.position.set(kx, 0, kz); p.npc.object.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
        p.npc.drive = pose;
      } else {
        p.npc.object.position.set(this.c.x + Math.cos(p.homeA) * 2.4, 0, this.c.z + Math.sin(p.homeA) * 2.4);
        this.faceTo(p.npc.object, this.c.x, this.c.z);
        p.npc.drive = { pose: 'stand' };
      }
    }
    // aim guide (dotted line) for the human player
    if (!this.guide) {
      this.guide = new THREE.Group();
      for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.014, 6), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); d.rotation.x = -Math.PI / 2; d.userData.noOutline = true; this.guide.add(d); }
      this.group.add(this.guide);
    }
    const show = P.me && (this.phase === 'aim' || this.phase === 'power');
    this.guide.visible = show;
    if (show) this.guide.children.forEach((d, i) => { const r = 0.1 + i * 0.09; d.position.set(this.c.x + o.x + Math.cos(a) * r, 0.014, this.c.z + o.z + Math.sin(a) * r); });
  }

  _camera(dt) {
    const cam = this.game.cameraCtl.camera;
    let want, look;
    if (this.phase === 'roll' || this.phase === 'wait' || this.phase === 'over' || this.phase === 'intro') {
      want = new THREE.Vector3(this.c.x + 0.4, 2.5, this.c.z + 1.9); look = new THREE.Vector3(this.c.x, 0, this.c.z);
    } else {
      const o = this._origin(); const a = this._dir();
      want = new THREE.Vector3(this.c.x + o.x - Math.cos(a) * 1.35, 1.25, this.c.z + o.z - Math.sin(a) * 1.35);
      look = new THREE.Vector3(this.c.x + o.x + Math.cos(a) * 0.9, 0, this.c.z + o.z + Math.sin(a) * 0.9);
    }
    cam.position.lerp(want, 1 - Math.exp(-dt * 3.5));
    this._look = this._look ? this._look.lerp(look, 1 - Math.exp(-dt * 4)) : look.clone();
    cam.lookAt(this._look);
  }

  _hud(full) {
    if (!this.hud) return;
    const left = this.marbles.filter((m) => m.alive).length;
    this.top(this.players.map((p) => `<div class="mg-chip ${p === this.cur ? 'on' : ''} ${p.me ? 'me' : ''}"><b style="color:${p.color}">● </b><b>${p.name}</b><span>${this.T('chip', { n: p.score })}</span></div>`).join(''), ` · ${this.T('left', { n: left })}`);
    if (!full) return;
    const G = this.game.input.glyph('jump');
    const P = this.cur;
    if (P.me && this.phase === 'aim') {
      this.controls({
        prompt: this.T(this.from ? 'prompt.aimBonus' : 'prompt.aim', { key: G }),
        meter: '',
        buttons: `${this.from ? '' : '<button class="mg-btn hold" data-hold="down">⟲</button>'}<button class="mg-btn hold" data-hold="left">◀</button><button class="mg-btn big" data-tap="go">✕ ${this.T('btn.lock')}</button><button class="mg-btn hold" data-hold="right">▶</button>${this.from ? '' : '<button class="mg-btn hold" data-hold="up">⟳</button>'}`,
      });
    } else if (P.me && this.phase === 'power') {
      this.controls({
        prompt: this.T('prompt.power', { key: G }),
        meter: '<div class="bar power"><i class="fill"></i><i class="cursor"></i></div>',
        buttons: `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.flick')}</button>`,
      });
    } else this.controls({ prompt: this.phase === 'npc' ? this.T('prompt.watch', { name: P.name }) : '' });
  }

  _renderMeter() {
    if (!this.hud || this.phase !== 'power') return;
    const cur = this.hud.querySelector('.mg-meter .cursor'), f = this.hud.querySelector('.mg-meter .fill');
    if (cur) cur.style.left = `${this.pow * 100}%`;
    if (f) f.style.width = `${this.pow * 100}%`;
  }

  summary() {
    return { lines: this.players.map((p) => this.T('summaryLine', { name: p.name, n: p.score })) };
  }

  teardownMatch() {
    if (this.group) { this.game.scene.remove(this.group); this.group = null; }
    this.guide = null; this.shooter = null;
    this.returnBorrowed();
  }

  dispose() {
    super.dispose();
    const g = this.game;
    if (this.c) { g.player.place(this.c.x, this.c.z + 2.4, 0); g.cameraCtl.snapBehind(g.player); }
  }
}
