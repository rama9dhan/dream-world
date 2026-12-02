import * as THREE from 'three';
import { MiniGame, clamp, lerp } from './MiniGame.js';
import { ROWS } from './taplakCourt.js';
import { NPC } from '../systems/NPC.js';
import { t } from '../i18n/i18n.js';
import { CHARACTERS } from '../data/characters.js';

// TAPLAK GUNUNG (Betawi hopscotch).
// Turn: throw the gaco (roof-tile shard) into the target box → hop through
// the court on one foot (single boxes) or two feet (paired boxes),
// skipping the gaco's box → turn around on the gunung (mountain) → hop
// back, pick the gaco up from the box before it while balancing → exit.
// Fail = gaco misses / lands on a line, wrong foot, stepping on a line
// (bad timing), or losing balance. A successful turn moves you to the
// next box; a fail passes the turn. First to clear the last box wins.

const DIFF = {
  easy: { aim: 1.1, power: 0.55, hop: 1.55, zone: 0.19, scatter: 0.04, balance: 0.7, lives: 5, npc: -0.16 },
  normal: { aim: 1.6, power: 0.8, hop: 1.15, zone: 0.13, scatter: 0.08, balance: 1.0, lives: 3, npc: 0 },
  hard: { aim: 2.2, power: 1.1, hop: 0.85, zone: 0.085, scatter: 0.12, balance: 1.35, lives: 2, npc: 0.1 },
};
const SKILL = { dimas: 0.8, putri: 0.74, bayu: 0.7, sari: 0.84, raka: 0.76 };
const ROSTER = ['dimas', 'putri', 'bayu', 'sari'];
const POWER_MIN = 0.15, POWER_SPAN = 4.55, AIM_SPAN = 1.25;

export class TaplakGunung extends MiniGame {
  setup() {
    this.gestures = true; // swipe-to-throw owns one-finger drags
    const g = this.game;
    const env = g.env;
    if (!env.court) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.court = env.court;
    this.tutorial = this.opts.mode === 'tutorial';
    // Tutorial: slow meters, wide zones, no lives, boxes 1–2 only, a tip for every step
    this.D = this.tutorial ? { aim: 0.8, power: 0.45, hop: 1.9, zone: 0.24, scatter: 0.02, balance: 0.55, lives: 99, npc: 0 } : (DIFF[this.opts.difficulty] || DIFF.normal);
    this.lastBox = this.tutorial ? 2 : this.opts.length === 'short' ? 4 : 8;
    this.speed = 1;
    this.tempNpcs = [];
    this._buildParticipants();
    if (!this.gaco) {
      this.gaco = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.09), new THREE.MeshToonMaterial({ color: '#b5533a' }));
      this.gaco.castShadow = true;
      g.scene.add(this.gaco);
    }
    this.gaco.visible = false;
    this.seq = []; this.cur = null;
    this.phase = 'idle';
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3();
    this.camInit = false;
    this.turnIdx = 0;
    this.stats = { throws: 0, fails: 0, hops: 0 };
    this._renderHud(true);
    this._beginTurn();
  }

  _buildParticipants() {
    const g = this.game;
    const mode = this.opts.mode === 'tutorial' ? 'solo' : (this.opts.mode || 'duo');
    let opp = [...(this.opts.opponents || [])].filter((id) => ROSTER.includes(id));
    const need = mode === 'solo' ? 0 : mode === 'team' ? 3 : Math.max(1, (this.opts.players || 2) - 1);
    for (const id of ROSTER) { if (opp.length >= need) break; if (!opp.includes(id)) opp.push(id); }
    opp = opp.slice(0, need);
    const me = { id: 'player', isPlayer: true, name: t('minigames.common.you'), model: g.player.model, obj: g.player.object, box: 1, lives: this.D.lives, team: 'A', skill: 1 };
    const others = opp.map((id) => {
      let npc = g.npcs.find((n) => n.id === id);
      if (!npc) {
        npc = new NPC({ id, character: id, world: g.worldId, position: [0, 0, 0], interactive: false }, g.env.collision);
        g.scene.add(npc.object); g.npcs.push(npc); this.tempNpcs.push(npc);
      }
      npc._home = npc.object.position.clone();
      npc._homeYaw = npc.object.rotation.y;
      npc.external = true;
      return { id, isPlayer: false, name: t(CHARACTERS[id]?.name || id), npc, obj: npc.object, box: 1, lives: 0, team: 'B', skill: clamp((SKILL[id] || 0.75) + this.D.npc, 0.35, 0.97) };
    });
    if (mode === 'team') { others[0].team = 'A'; }
    this.mode = mode;
    this.parts = [me, ...others];
    if (mode === 'team') {
      const A = this.parts.filter((p) => p.team === 'A'), B = this.parts.filter((p) => p.team === 'B');
      this.order = [A[0], B[0], A[1], B[1]].filter(Boolean);
      this.teamBox = { A: 1, B: 1 };
    } else this.order = this.parts;
    // waiting spots along the side of the court
    this.order.forEach((p, i) => { p.wait = this.court.toWorld(0.4 + i * 0.85, -1.75); });
    this.parts.forEach((p) => this._toWait(p));
    // everyone else nearby becomes a spectator on the other side of the court
    const mid = this.court.toWorld(2.2, 0);
    this.spectators = g.npcs.filter((n) => !this.parts.some((q) => q.npc === n) && Math.hypot(n.object.position.x - mid.x, n.object.position.z - mid.z) < 6);
    this.spectators.forEach((n, i) => {
      n._home = n.object.position.clone(); n._homeYaw = n.object.rotation.y;
      n.external = true;
      const w = this.court.toWorld(0.8 + i * 1.1, 1.9);
      n.object.position.set(w.x, 0, w.z);
      n.object.rotation.y = Math.atan2(-this.court.side.x, -this.court.side.y);
      n.drive = { pose: 'stand' };
    });
  }

  boxOf(p) { return this.mode === 'team' ? this.teamBox[p.team] : p.box; }
  setBox(p, v) { if (this.mode === 'team') this.teamBox[p.team] = v; else p.box = v; }

  _toWait(p) {
    const w = p.wait;
    p.obj.position.set(w.x, 0, w.z);
    p.obj.rotation.y = Math.atan2(this.court.side.x, this.court.side.y);
    p.pose = 'stand';
  }
  _drive(p, d) {
    if (p.isPlayer) this.pDrive = { ...(this.pDrive || {}), ...d };
    else Object.assign(p.npc.drive, d);
  }
  _place(p, u, v, back = false, y = 0) {
    const w = this.court.toWorld(u, v);
    p.obj.position.set(w.x, y, w.z);
    const yaw = this.court.yaw + (back ? Math.PI : 0);
    p.obj.rotation.y = yaw;
  }

  // ── turn flow ───────────────────────────────────────────────
  get active() { return this.order[this.turnIdx % this.order.length]; }

  _beginTurn() {
    if (this.done) return;
    const p = this.active;
    this.picked = false;
    this.gaco.visible = false;
    this.target = this.boxOf(p);
    this.order.forEach((q) => { if (q !== p) { this._toWait(q); this._drive(q, { pose: 'stand', airborne: false }); } });
    this._place(p, -0.45, 0);
    this._drive(p, { pose: 'stand', airborne: false, speed: 0 });
    this.speed = 1;
    this._msg(p.isPlayer ? this.T('yourTurn', { box: this.target }) : this.T('theirTurn', { name: p.name, box: this.target }), 'info', 1.3);
    this.phase = 'wait';
    this._after(1.1, () => {
      if (p.isPlayer) { this.phase = 'aim'; this.meter = 0; this.aimT = Math.random() * 6; this._renderHud(true); }
      else this._npcTurn(p);
    });
    this._renderHud(true);
  }

  _after(sec, fn) { this.seq.push({ dur: sec, end: fn }); }

  _endTurn(success, reason) {
    const p = this.active;
    for (const n of this.spectators || []) { n.drive = { pose: success ? 'cheer' : 'sad' }; }
    setTimeout(() => (this.spectators || []).forEach((n) => { n.drive = { pose: 'stand' }; }), 1500);
    if (success) {
      this.setBox(p, this.boxOf(p) + 1);
      this.game.audio.play('correct');
      if (this.boxOf(p) > this.lastBox) {
        this._msg(p.isPlayer || (this.mode === 'team' && p.team === 'A') ? this.T('cleared') : this.T('theyCleared', { name: p.name }), p.team === 'A' ? 'good' : 'bad', 2.2);
        const win = this.mode === 'team' ? p.team === 'A' : p.isPlayer;
        this.phase = 'over';
        this._drive(p, { pose: win ? 'cheer' : 'cheer' });
        if (!p.isPlayer && win) this._drive(this.parts[0], { pose: 'cheer' });
        this._after(2.0, () => this.finish(win ? 'win' : 'lose'));
        this._renderHud(true);
        return;
      }
      this._msg(this.T('nextBox', { box: this.boxOf(p) }), 'good', 1.4);
      this._after(1.4, () => this._beginTurn()); // keep the turn after a success
    } else {
      this.stats.fails += p.isPlayer ? 1 : 0;
      this.game.audio.play('fail');
      this._msg(reason, 'bad', 1.8);
      this._drive(p, { pose: 'sad', airborne: false });
      if (this.tutorial) {
        this._msg(`${reason} — ${this.T('tut.retry')}`, 'bad', 2.4);
        this._after(2.0, () => this._beginTurn());
        this.phase = 'wait';
        this._renderHud(true);
        return;
      }
      if (this.mode === 'solo') {
        p.lives--;
        if (p.lives <= 0) {
          this.phase = 'over';
          this._after(1.8, () => this.finish('lose'));
          this._renderHud(true);
          return;
        }
      }
      this._after(1.8, () => { this.turnIdx++; this._beginTurn(); });
    }
    this.phase = 'wait';
    this._renderHud(true);
  }

  // ── path through the court ──────────────────────────────────
  _path(gacoCell) {
    const C = this.court.cells;
    const gacoRow = C[gacoCell].row;
    const steps = [];
    let long = false;
    for (let i = 0; i < ROWS.length; i++) {
      const row = ROWS[i];
      if (row[0] === 9) { steps.push({ type: 'two', u: C[9].cu, v: 0, row: i, long }); steps.push({ type: 'turn', u: C[9].cu, v: 0 }); long = false; continue; }
      if (row.includes(gacoCell)) {
        if (row.length === 2) { const other = row.find((c) => c !== gacoCell); steps.push({ type: 'one', u: C[other].cu, v: C[other].cv, row: i, long }); long = false; }
        else long = true; // jump over the gaco's box
        continue;
      }
      if (row.length === 2) steps.push({ type: 'two', u: C[row[0]].cu, v: 0, row: i, long });
      else steps.push({ type: 'one', u: C[row[0]].cu, v: 0, row: i, long });
      long = false;
    }
    for (let i = ROWS.length - 2; i >= 0; i--) {
      const row = ROWS[i];
      if (i === gacoRow) steps.push({ type: 'pickup', u: C[gacoCell].cu, v: C[gacoCell].cv });
      if (row.length === 2) steps.push({ type: 'two', u: C[row[0]].cu, v: 0, row: i, back: true });
      else steps.push({ type: 'one', u: C[row[0]].cu, v: 0, row: i, back: true });
    }
    steps.push({ type: 'exit', u: -0.5, v: 0, back: true });
    return steps;
  }

  // ── player phases ───────────────────────────────────────────
  _press() {
    const i = this.game.input.pressed;
    let r = null;
    if (i.jump || this.tap === 'one') r = 'one';
    else if (i.interact || this.tap === 'two') r = 'two';
    this.tap = null;
    return r;
  }

  _throw(u, v) {
    const p = this.active;
    this.stats.throws += p.isPlayer ? 1 : 0;
    const scatter = p.isPlayer ? (this.autoplay ? 0 : this.D.scatter) : 0.02;
    u += (Math.random() - 0.5) * scatter * 2; v += (Math.random() - 0.5) * scatter * 2;
    const from = this.court.toWorld(-0.25, 0.15);
    const to = this.court.toWorld(u + 0.05, v);
    this.gaco.visible = true;
    this.game.audio.play('throw');
    this.seq.push({ dur: 0.35, tick: (k) => this._drive(p, { pose: 'throw', poseAmt: k }) });
    this.seq.push({
      dur: 0.7,
      tick: (k) => {
        this.gaco.position.set(lerp(from.x, to.x, k), 0.9 * (1 - k) + Math.sin(Math.PI * k) * 0.9 + 0.02, lerp(from.z, to.z, k));
        this.gaco.rotation.y += 0.4; this.gaco.rotation.x = (1 - k) * 4;
      },
      end: () => {
        this.gaco.rotation.set(0, Math.random() * 3, 0);
        this.gaco.position.y = 0.02;
        this.game.audio.play('land');
        this._drive(p, { pose: 'stand' });
        const hit = this.court.hit(u, v);
        this.gacoCell = hit?.cell;
        if (!hit) return this._endTurn(false, this.T('fail.out'));
        if (hit.onLine) return this._endTurn(false, this.T('fail.throwLine'));
        if (hit.cell !== this.target) return this._endTurn(false, this.T('fail.wrongBox', { box: this.target }));
        this._msg(this.T('inBox'), 'good', 0.9);
        this.steps = this._path(this.target);
        this.stepIdx = 0;
        this.at = { u: -0.45, v: 0 };
        if (p.isPlayer) this._after(0.6, () => this._nextStep());
      },
    });
  }

  _nextStep() {
    const s = this.steps[this.stepIdx];
    if (!s) return this._endTurn(true);
    if (s.type === 'turn') {
      const p = this.active;
      this._msg(this.T('turnAround'), 'info', 0.8);
      this.seq.push({ dur: 0.45, tick: (k) => { p.obj.rotation.y = this.court.yaw + Math.PI * k; }, end: () => { this.stepIdx++; this._nextStep(); } });
      return;
    }
    if (s.type === 'exit') {
      this._hop(s, () => { this._drive(this.active, { pose: 'stand', airborne: false }); this._endTurn(true); });
      return;
    }
    if (s.type === 'pickup') {
      this.phase = 'pickup';
      this.bal = { x: 0, v: (Math.random() - 0.5) * 0.6, prog: 0 };
      this._renderHud(true);
      return;
    }
    this.phase = 'hop';
    this.meter = 0;
    this.zone = this.D.zone * (s.long ? 0.72 : 1);
    this.zoneC = 0.45 + Math.random() * 0.15;
    this._renderHud(true);
  }

  _hop(s, after) {
    const p = this.active;
    const from = { ...this.at };
    const dur = s.long ? 0.42 : 0.32;
    const two = s.type === 'two';
    this.game.audio.play('hop');
    this.stats.hops += p.isPlayer ? 1 : 0;
    this.seq.push({
      dur,
      tick: (k) => {
        const h = Math.sin(Math.PI * k) * (s.long ? 0.42 : 0.3);
        this._place(p, lerp(from.u, s.u, k), lerp(from.v, s.v, k), !!s.back, h);
        this._drive(p, { pose: two ? 'hop2' : 'hop1', airborne: k < 0.92 });
      },
      end: () => {
        this.at = { u: s.u, v: s.v };
        this.game.audio.play('land');
        this._drive(p, { pose: two ? 'hop2' : 'hop1', airborne: false });
        this.stepIdx++;
        after ? after() : (p.isPlayer ? this._nextStep() : null);
      },
    });
  }

  _updatePlayer(dt) {
    const D = this.D;
    const input = this.game.input;
    if (this.autoplay) this._auto();
    if (this.phase === 'aim') {
      const gs = input.gesture;
      if (!this.autoplay && gs.down && gs.moved) {
        // finger on screen: aim follows the drag, power follows its length
        this.aimX = clamp(gs.dx / (innerWidth * 0.28), -1, 1); this.pow = clamp(-gs.dy / (innerHeight * 0.5), 0, 1);
        this._dragging = true; this._renderHud(false);
      } else if (!this.autoplay) {
        if (this._dragging && gs.release && gs.release.moved && gs.release.dist > 60 && gs.release.y < gs.release.sy - 30) {
          // flick released: direction from sideways travel, power from length + speed
          const rel = gs.release;
          const ax = clamp((rel.x - rel.sx) / (innerWidth * 0.28), -1, 1);
          const pw = clamp(0.55 * (rel.sy - rel.y) / (innerHeight * 0.5) + 0.45 * Math.abs(rel.vy) / 2400, 0, 1);
          this._dragging = false; this.pow = pw; this.aimX = ax;
          this.lockV = -ax * this.court.cell * AIM_SPAN;
          this.phase = 'flight'; this._renderHud(true);
          this._throw(POWER_MIN + pw * POWER_SPAN, this.lockV);
          return;
        }
        this._dragging = false;
        this.aimT += dt * D.aim; this.aimX = Math.sin(this.aimT * 2.2);
      }
      // bar left = the player's left (+v)
      if (this._press()) { this.lockV = -this.aimX * this.court.cell * AIM_SPAN; this.phase = 'power'; this.powT = 0; this.game.audio.play('tick'); this._renderHud(true); }
    } else if (this.phase === 'power') {
      if (!this.autoplay) this.powT += dt * D.power;
      const k = this.powT % 2; this.pow = k < 1 ? k : 2 - k;
      if (this._press()) { this.phase = 'flight'; this._renderHud(true); this._throw(POWER_MIN + this.pow * POWER_SPAN, this.lockV); }
    } else if (this.phase === 'hop') {
      const s = this.steps[this.stepIdx];
      if (!this.autoplay) this.meter += dt / D.hop;
      const press = this._press();
      if (press) {
        const want = s.type === 'two' ? 'two' : 'one';
        if (press !== want) return this._failHop(this.T(want === 'two' ? 'fail.needTwo' : 'fail.needOne'));
        if (Math.abs(this.meter - this.zoneC) > this.zone) return this._failHop(this.T('fail.line'));
        this.phase = 'moving';
        this._renderHud(true);
        this._hop(s);
      } else if (this.meter >= 1) this._failHop(this.T('fail.slow'));
      // wobble while waiting on one foot
      this._drive(this.active, { wobble: Math.sin(performance.now() / 180) * 0.15 * this.meter });
    } else if (this.phase === 'pickup') {
      const b = this.bal;
      const push = input.move.x + (this.hold.left ? -1 : 0) + (this.hold.right ? 1 : 0);
      b.v += ((Math.random() - 0.5) * 2.8 * D.balance + b.x * 1.6 * D.balance) * dt;
      b.v += push * 3.2 * dt;
      b.v *= Math.exp(-dt * 1.2);
      b.x += b.v * dt;
      if (Math.abs(b.x) < 0.35) b.prog += dt / 1.4;
      this._drive(this.active, { pose: 'crouch', poseAmt: 0.8, wobble: b.x });
      if (Math.abs(b.x) >= 1) return this._failHop(this.T('fail.balance'));
      if (b.prog >= 1) {
        this.picked = true;
        this.gaco.visible = false;
        this.game.audio.play('pickup');
        this._msg(this.T('picked'), 'good', 0.8);
        this._drive(this.active, { pose: 'hop1', wobble: 0 });
        this.stepIdx++;
        this.phase = 'moving';
        this._renderHud(true);
        this._after(0.3, () => this._nextStep());
      }
    }
  }

  /** Test helper (dev): perfect inputs for the player. */
  _auto() {
    if (this.phase === 'aim') { const C = this.court.cells[this.target]; this.aimX = -C.cv / (this.court.cell * AIM_SPAN); this.tap = 'one'; }
    else if (this.phase === 'power') { const C = this.court.cells[this.target]; this.powT = (C.cu - POWER_MIN) / POWER_SPAN; this.tap = 'one'; }
    else if (this.phase === 'hop') { const s = this.steps[this.stepIdx]; this.meter = this.zoneC; this.tap = s.type === 'two' ? 'two' : 'one'; }
    else if (this.phase === 'pickup') { this.bal.x = 0; this.bal.v = 0; }
  }

  _failHop(reason) {
    this.phase = 'wait';
    this._drive(this.active, { pose: 'stand', airborne: false, wobble: 0 });
    if (this.godMode()) { this._msg(this.T('godSaved'), 'info', 0.7); this.phase = 'moving'; const s = this.steps[this.stepIdx]; if (s.type === 'pickup') { this.picked = true; this.gaco.visible = false; this.stepIdx++; this._after(0.2, () => this._nextStep()); } else this._hop(s); return; }
    this._endTurn(false, reason);
  }
  godMode() { return this.game.godMode && this.active.isPlayer; }

  // ── NPC turn (simulated, animated, skippable) ───────────────
  _npcTurn(p) {
    const box = this.target;
    const pThrow = clamp(p.skill + 0.06 - box * 0.025, 0.2, 0.97);
    const pStep = clamp(0.8 + p.skill * 0.2, 0.7, 0.995);
    const ok = Math.random() < pThrow;
    const C = this.court.cells[box];
    let u = C.cu, v = C.cv;
    if (!ok) {
      const miss = Math.random();
      if (miss < 0.4) u = C.u1 + 0.005; else if (miss < 0.7) u = C.u0 - this.court.cell * 0.45; else v = (C.kind === 'single' ? 1 : Math.sign(C.cv || 1)) * this.court.cell * 1.3;
    }
    this._throw(u, v);
    // after the throw resolves (if it went in), walk the path with simulated rolls
    const check = () => {
      if (this.phase === 'over' || this.active !== p) return;
      if (!this.steps || this.stepIdx > 0 || this.gacoCell !== box) return;
      this._npcSteps(p, pStep);
    };
    this._after(1.7, check);
  }

  _npcSteps(p, pStep) {
    const run = () => {
      if (this.done || this.active !== p) return;
      const s = this.steps[this.stepIdx];
      if (!s) return this._endTurn(true);
      if (s.type === 'turn') { this.seq.push({ dur: 0.4, tick: (k) => { p.obj.rotation.y = this.court.yaw + Math.PI * k; }, end: () => { this.stepIdx++; run(); } }); return; }
      if (s.type === 'exit') { this._hop(s, () => { this._drive(p, { pose: 'stand' }); this._endTurn(true); }); return; }
      const chance = s.type === 'pickup' ? pStep - 0.04 : s.long ? pStep - 0.06 : pStep;
      if (Math.random() > chance) {
        const reason = s.type === 'pickup' ? this.T('fail.npcBalance', { name: p.name }) : this.T('fail.npcLine', { name: p.name });
        this.seq.push({ dur: 0.25, end: () => this._endTurn(false, reason) });
        return;
      }
      if (s.type === 'pickup') {
        this.seq.push({ dur: 0.6, tick: (k) => this._drive(p, { pose: 'crouch', poseAmt: Math.sin(Math.PI * k) }), end: () => { this.picked = true; this.gaco.visible = false; this.stepIdx++; run(); } });
        return;
      }
      this.seq.push({ dur: 0.12 });
      this._hop(s, run);
    };
    run();
  }

  // ── frame ───────────────────────────────────────────────────
  update(dt, input) {
    if (this.done || !this.court) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    if (this.paused || g.ui.modal) { this._camera(dt); this._models(dt * 0); return; }
    const p = this.active;
    if (!p.isPlayer && (input.pressed.jump || input.pressed.interact || this.tap === 'skip')) { this.speed = 4; this.tap = null; }
    const sdt = dt * (p.isPlayer ? 1 : this.speed);
    // sequencer
    if (!this.cur && this.seq.length) { this.cur = this.seq.shift(); this.cur.t = 0; this.cur.start?.(); }
    if (this.cur) {
      const c = this.cur;
      c.t += sdt;
      const k = c.dur > 0 ? Math.min(1, c.t / c.dur) : 1;
      c.tick?.(k);
      if (k >= 1) { this.cur = null; c.end?.(); }
    } else if (p.isPlayer) this._updatePlayer(dt);
    this._models(dt);
    this._camera(dt);
    this._renderMeter();
  }

  _models(dt) {
    this.game.player.model.update(dt, this.pDrive || { pose: 'stand' });
  }

  _camera(dt) {
    const p = this.active;
    const c = this.court;
    const loc = c.toLocal(p.obj.position.x, p.obj.position.z);
    const fu = clamp(loc.u, 0, 4.2);
    const camW = c.toWorld(fu - 2.3, -2.9);
    const lookW = c.toWorld(fu + 0.9, 0.2);
    const pos = new THREE.Vector3(camW.x, 2.7, camW.z), look = new THREE.Vector3(lookW.x, 0.35, lookW.z);
    if (!this.camInit) { this.camPos.copy(pos); this.camLook.copy(look); this.camInit = true; }
    const k = 1 - Math.exp(-dt * 3);
    this.camPos.lerp(pos, k); this.camLook.lerp(look, k);
    const cam = this.game.cameraCtl.camera;
    cam.position.copy(this.camPos); cam.lookAt(this.camLook);
  }

  // ── HUD ─────────────────────────────────────────────────────
  _msg(text, kind = 'info', seconds = 1.5) {
    if (!this.hud) return;
    const el = this.hud.querySelector('.mg-msg');
    el.textContent = text; el.className = `mg-msg show ${kind}`;
    clearTimeout(this._msgT);
    this._msgT = setTimeout(() => { if (el) el.className = 'mg-msg'; }, seconds * 1000);
  }

  _renderHud(full) {
    if (!this.hud || !this.parts) return;
    const p = this.active;
    const top = this.hud.querySelector('.mg-top');
    const chips = (this.mode === 'team' ? ['A', 'B'].map((tm) => {
      const names = this.parts.filter((q) => q.team === tm).map((q) => q.name).join(' + ');
      return `<div class="mg-chip ${p.team === tm ? 'on' : ''} team-${tm}"><b>${names}</b><span>${this.T('boxShort')} ${Math.min(this.teamBox[tm], this.lastBox)}/${this.lastBox}</span></div>`;
    }) : this.parts.map((q) => `<div class="mg-chip ${q === p ? 'on' : ''} ${q.isPlayer ? 'me' : ''}"><b>${q.name}</b><span>${this.T('boxShort')} ${Math.min(q.box, this.lastBox)}/${this.lastBox}${this.mode === 'solo' && !this.tutorial && q.lives < 20 ? ` · ${'♥'.repeat(Math.max(0, q.lives))}` : ''}</span></div>`)).join('');
    top.innerHTML = `<div class="mg-title">${this.T('name')}</div><div class="mg-chips">${chips}</div>`;
    if (!full) return;
    const prompt = this.hud.querySelector('.mg-prompt');
    const meter = this.hud.querySelector('.mg-meter');
    const btns = this.hud.querySelector('.mg-btns');
    const G = (a) => this.game.input.glyph(a);
    let ph = this.phase;
    if (!p.isPlayer && ph !== 'over') ph = 'npc';
    this.hold = this.hold || { left: false, right: false };
    let html = '', mhtml = '', bhtml = '';
    if (ph === 'aim') {
      html = this.T('prompt.aim', { key: G('jump') });
      const C = this.court.cells[this.target], span = this.court.cell * AIM_SPAN;
      const za = (-Math.min(C.v1, span) / span * 0.5 + 0.5) * 100, zb = (-Math.max(C.v0, -span) / span * 0.5 + 0.5) * 100;
      mhtml = `<div class="bar aim"><i class="zone" style="left:${za + 3}%;width:${Math.max(4, zb - za - 6)}%"></i><i class="cursor"></i></div>`;
      bhtml = `<button class="mg-btn big" data-tap="one">✕ ${this.T('btn.lock')}</button>`;
    } else if (ph === 'power') {
      const C = this.court.cells[this.target];
      const a = (C.u0 - POWER_MIN) / POWER_SPAN * 100, b = (C.u1 - POWER_MIN) / POWER_SPAN * 100;
      html = this.T('prompt.power', { key: G('jump'), box: this.target });
      mhtml = `<div class="bar power"><i class="zone" style="left:${a}%;width:${b - a}%"></i><i class="fill"></i><i class="cursor"></i></div>`;
      bhtml = `<button class="mg-btn big" data-tap="one">✕ ${this.T('btn.throw')}</button>`;
    } else if (ph === 'hop') {
      const s = this.steps[this.stepIdx];
      const two = s.type === 'two';
      html = this.T(two ? 'prompt.two' : (s.long ? 'prompt.long' : 'prompt.one'), { key: G(two ? 'interact' : 'jump') });
      mhtml = `<div class="bar hop ${two ? 'two' : 'one'}"><i class="zone" style="left:${(this.zoneC - this.zone) * 100}%;width:${this.zone * 200}%"></i><i class="cursor"></i></div>`;
      bhtml = `<button class="mg-btn ${two ? '' : 'hl'}" data-tap="one">✕ ${this.T('btn.one')}</button><button class="mg-btn ${two ? 'hl' : ''}" data-tap="two">○ ${this.T('btn.two')}</button>`;
    } else if (ph === 'pickup') {
      html = this.T('prompt.pickup');
      mhtml = '<div class="bar balance"><i class="zone" style="left:32.5%;width:35%"></i><i class="cursor"></i><i class="prog"></i></div>';
      bhtml = `<button class="mg-btn hold" data-hold="left">◀</button><button class="mg-btn hold" data-hold="right">▶</button>`;
    } else if (ph === 'npc') {
      html = this.T('prompt.watch', { name: p.name, key: G('jump') });
      bhtml = `<button class="mg-btn" data-tap="skip">▶▶ ${this.T('btn.skip')}</button>`;
    }
    prompt.innerHTML = html;
    meter.innerHTML = mhtml;
    if (this.tutorial) {
      let tip = this.hud.querySelector('.mg-tip');
      if (!tip) { tip = document.createElement('div'); tip.className = 'mg-tip'; this.hud.appendChild(tip); }
      const s0 = this.steps?.[this.stepIdx];
      const key = ph === 'hop' ? (s0?.type === 'two' ? 'two' : s0?.long ? 'long' : 'one') : ph;
      const txt = { aim: 1, power: 1, one: 1, two: 1, long: 1, pickup: 1, over: 1 }[key] ? this.T(`tut.${key}`) : '';
      tip.innerHTML = txt ? `<b>${this.T('tut.title')}</b> ${txt}` : '';
      tip.style.display = txt ? '' : 'none';
    }
    btns.innerHTML = bhtml;
    btns.querySelectorAll('[data-tap]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.tap = b.dataset.tap; }));
    btns.querySelectorAll('[data-hold]').forEach((b) => {
      const k = b.dataset.hold;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.hold[k] = true; });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { this.hold[k] = false; });
    });
  }

  _renderMeter() {
    if (!this.hud) return;
    const cur = this.hud.querySelector('.mg-meter .cursor');
    if (!cur) return;
    if (this.phase === 'aim') cur.style.left = `${(this.aimX * 0.5 + 0.5) * 100}%`;
    else if (this.phase === 'power') { cur.style.left = `${this.pow * 100}%`; const f = this.hud.querySelector('.mg-meter .fill'); if (f) f.style.width = `${this.pow * 100}%`; }
    else if (this.phase === 'hop') cur.style.left = `${Math.min(1, this.meter) * 100}%`;
    else if (this.phase === 'pickup') {
      cur.style.left = `${(clamp(this.bal.x, -1, 1) * 0.5 + 0.5) * 100}%`;
      const pr = this.hud.querySelector('.mg-meter .prog'); if (pr) pr.style.width = `${clamp(this.bal.prog, 0, 1) * 100}%`;
    }
  }

  summary() {
    const me = this.parts?.[0];
    if (!me) return null;
    const lines = [this.T('summary.box', { box: Math.min(this.boxOf(me), this.lastBox + 1) - 1, total: this.lastBox })];
    lines.push(this.T('summary.throws', { n: this.stats.throws }), this.T('summary.hops', { n: this.stats.hops }));
    return { lines };
  }

  teardownMatch() {
    const g = this.game;
    this.seq = []; this.cur = null;
    if (this.gaco) this.gaco.visible = false;
    for (const p of this.parts || []) {
      if (p.npc) {
        p.npc.external = false;
        if (p.npc._home) { p.npc.setPosition(p.npc._home.x, p.npc._home.z); p.npc.object.rotation.y = p.npc._homeYaw; p.npc.object.position.y = 0; }
      }
    }
    for (const n of this.spectators || []) {
      n.external = false;
      if (n._home) { n.setPosition(n._home.x, n._home.z); n.object.rotation.y = n._homeYaw; }
    }
    this.spectators = [];
    for (const n of this.tempNpcs || []) { g.scene.remove(n.object); n.dispose(); g.npcs = g.npcs.filter((x) => x !== n); }
    this.tempNpcs = [];
    this.parts = null;
  }

  dispose() {
    super.dispose();
    if (this.gaco) { this.game.scene.remove(this.gaco); this.gaco.geometry.dispose(); this.gaco = null; }
    // put the player back at the start of the court, standing
    const c = this.court;
    if (c) { const w = c.toWorld(-0.9, 0); this.game.player.place(w.x, w.z, c.yaw + Math.PI); this.game.cameraCtl.snapBehind(this.game.player); }
    clearTimeout(this._msgT);
  }
}
