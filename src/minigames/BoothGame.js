import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { toon } from '../core/materials.js';
import { t } from '../i18n/i18n.js';

// Pasar malam game booths (Episode 05). One class, three variants
// (registry: ringtoss / target / balloon):
//  RING TOSS  – sweep the aim (◀ ▶ or let it swing), lock, then time the
//               power. The ring flies in an arc; a ring that drops over a
//               bottle neck scores (back rows score more). 8 rings.
//  TARGET     – tin targets slide on three rails. Aim the crosshair (stick /
//               drag / tap) and shoot the cork gun (✕ or tap). Speed rises
//               every few hits. 40 s.
//  BALLOON    – balloons drift up the board. Tap one (or aim + ✕) to throw a
//               dart; darts take a moment to arrive. 40 s.
// Difficulty changes tolerance / speed / target score.

const DIFF = {
  easy: { tol: 0.085, sp: 0.7, need: { ringtoss: 5, target: 8, balloon: 10 } },
  normal: { tol: 0.065, sp: 1.0, need: { ringtoss: 7, target: 12, balloon: 14 } },
  hard: { tol: 0.048, sp: 1.35, need: { ringtoss: 9, target: 16, balloon: 18 } },
};
const COLORS = ['#e2574c', '#f2c33d', '#4a90d9', '#9be37e', '#ff8fa3', '#c8a8ff'];

export class BoothGame extends MiniGame {
  constructor(...a) { super(...a); this.hidePad = true; }
  T(key, vars) { return t(`minigames.booth.${key}`, vars); }

  setup() {
    const g = this.game;
    this.variant = this.def.variant;
    const L = g.env.layout?.booths?.[this.variant];
    if (!L) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.need = this.D.need[this.variant];
    this.root = new THREE.Group();
    this.root.position.set(L.pos[0], 0, L.pos[1]); this.root.rotation.y = L.rot || 0;
    g.scene.add(this.root);
    this.root.updateMatrixWorld(true);
    this.score = 0; this.shots = 0; this.timeLeft = 40; this.phase = 'play';
    this.aim = new THREE.Vector2(0, 0); // crosshair in NDC
    // the player stands at the counter
    const stand = this.root.localToWorld(new THREE.Vector3(0, 0, 1.25));
    g.player.object.position.copy(stand); g.player.object.rotation.y = (L.rot || 0) + Math.PI;
    this[`_setup_${this.variant}`]();
    this._bindPointer();
    this._hud(true);
    this.msg(this.T(`${this.variant}.intro`), 'info', 1.8);
  }

  W(x, y, z) { return this.root.localToWorld(new THREE.Vector3(x, y, z)); }

  // ── ring toss ──────────────────────────────────────────────
  _setup_ringtoss() {
    this.rings = 8;
    this.bottles = [];
    const mat = [toon('#9be37e', { transparent: true, opacity: 0.85 }), toon('#7ec8e3', { transparent: true, opacity: 0.85 }), toon('#f2c33d', { transparent: true, opacity: 0.85 })];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
      const x = -0.9 + i * 0.6 + (row % 2) * 0.15, z = -0.45 - row * 0.38;
      const b = new THREE.Group(); b.position.set(x, 1.05, z);
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 10), mat[row])); b.children[0].position.y = 0.11;
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.04, 0.12, 8), mat[row])); b.children[1].position.y = 0.28;
      b.traverse((m) => (m.castShadow = true));
      this.root.add(b); this.bottles.push({ obj: b, x, z, row, pts: row + 1 });
    }
    // counter top the bottles stand on
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 1.4), toon('#c0443f')); tbl.position.set(0, 1.03, -0.85); this.root.add(tbl);
    this.ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.015, 6, 20), toon('#ff8fa3')); this.ringMesh.rotation.x = Math.PI / 2; this.ringMesh.visible = false; this.root.add(this.ringMesh);
    this.step = 'aim'; this.ax = 0; this.axT = 0; this.pw = 0; this.pwT = 0;
  }
  _ringtoss(dt, input, tap) {
    if (this.step === 'aim') {
      const a = this.axis(input).x;
      if (Math.abs(a) > 0.1) this.ax = clamp(this.ax + a * dt * 0.9, -1, 1); else { this.axT += dt * this.D.sp; this.ax = Math.sin(this.axT * 1.8); }
      if (this.pressed(input) || this._autoRing('aim')) { this.step = 'power'; this.pwT = 0; this.game.audio.play('tick'); this._hud(true); }
    } else if (this.step === 'power') {
      this.pwT += dt * 0.9 * this.D.sp; const k = this.pwT % 2; this.pw = k < 1 ? k : 2 - k;
      if (this.pressed(input) || this._autoRing('power')) this._throwRing();
    } else if (this.step === 'fly') {
      this.flyT += dt / 0.75;
      const k = Math.min(1, this.flyT);
      const p = new THREE.Vector3().lerpVectors(this.from, this.to, k); p.y += Math.sin(k * Math.PI) * 0.7;
      this.ringMesh.position.copy(p); this.ringMesh.rotation.z += dt * 10;
      if (k >= 1) this._landRing();
    }
    this._meter(this.step === 'aim' ? (this.ax + 1) / 2 : this.pw);
  }
  _throwRing() {
    this.step = 'fly'; this.flyT = 0; this.rings--; this.shots++;
    this.from = new THREE.Vector3(0, 1.4, 1.0);
    const dist = 0.3 + this.pw * 2.1;
    this.to = new THREE.Vector3(this.ax * 1.3 * (0.4 + this.pw * 0.6), 1.36, 1.0 - dist);
    this.ringMesh.visible = true; this.game.audio.play('throw');
    this._hud(true);
  }
  _landRing() {
    const hit = this.bottles.find((b) => !b.ringed && Math.hypot(b.x - this.to.x, b.z - this.to.z) < this.D.tol);
    if (hit) {
      hit.ringed = true; this.score += hit.pts;
      const r = this.ringMesh.clone(); r.position.set(hit.x, 1.36, hit.z); r.rotation.set(Math.PI / 2, 0, 0); this.root.add(r);
      this.msg(this.T('ringtoss.hit', { n: hit.pts }), 'good', 1.0); this.game.audio.play('correct');
    } else { this.msg(this.T('ringtoss.miss'), 'bad', 0.8); this.game.audio.play('clack'); }
    this.ringMesh.visible = false;
    this.step = 'aim'; this.axT = Math.random() * 6;
    this._hud(true);
    if (this.score >= this.need) return this._end(true);
    if (this.rings <= 0) return this._end(false);
  }
  _autoRing(step) {
    if (!this.autoplay) return false;
    const tgt = this.bottles.filter((b) => !b.ringed).sort((a, b) => b.pts - a.pts)[0]; if (!tgt) return false;
    const dist = 1.0 - tgt.z; const pw = clamp((dist - 0.3) / 2.1, 0, 1); const ax = tgt.x / (1.3 * (0.4 + pw * 0.6));
    if (step === 'aim') { this.ax = clamp(ax, -1, 1); this._apw = pw; return true; }
    if (step === 'power') { if (Math.abs(this.pw - this._apw) < 0.02) { this.pw = this._apw; return true; } }
    return false;
  }

  // ── target shooting ────────────────────────────────────────
  _setup_target() {
    this.targets = [];
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), toon('#2a2440')); wall.position.set(0, 1.75, -1.5); this.root.add(wall);
    for (let row = 0; row < 3; row++) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3, 0.03, 0.05), toon('#d6a94a')); rail.position.set(0, 1.25 + row * 0.42, -1.42); this.root.add(rail);
      for (let i = 0; i < 3; i++) {
        const tg = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 18), toon(i % 2 ? '#f6f3ea' : '#e2574c')); disc.rotation.x = Math.PI / 2; tg.add(disc);
        const bull = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 12), toon('#f2c33d')); bull.rotation.x = Math.PI / 2; tg.add(bull);
        tg.position.set(-1.2 + i * 1.2, 1.4 + row * 0.42, -1.4); this.root.add(tg);
        this.targets.push({ obj: tg, row, x: -1.2 + i * 1.2, dir: row % 2 ? -1 : 1, speed: (0.35 + row * 0.18), down: 0 });
      }
    }
  }
  _target(dt, input, tap) {
    this.timeLeft -= dt;
    const sp = this.D.sp * (1 + Math.floor(this.score / 4) * 0.12);
    for (const tg of this.targets) {
      tg.x += tg.dir * tg.speed * sp * dt;
      if (tg.x > 1.35) { tg.x = 1.35; tg.dir = -1; } if (tg.x < -1.35) { tg.x = -1.35; tg.dir = 1; }
      tg.down = Math.max(0, tg.down - dt);
      tg.obj.position.x = tg.x;
      tg.obj.rotation.x = tg.down > 0 ? -1.4 * Math.min(1, tg.down * 3) : 0;
    }
    this._moveCrosshair(dt, input);
    if (this.pressed(input) || this._fireNow || (this.autoplay && this._autoAim(this.targets.filter((q) => q.down <= 0).map((q) => q.obj), dt))) { this._fireNow = false; this._shoot(); }
    if (this.timeLeft <= 0) this._end(this.score >= this.need);
    this._hudTick();
  }
  _shoot() {
    this.shots++; this.game.audio.play('pop');
    let hit = null, best = 1e9;
    for (const tg of this.targets) {
      if (tg.down > 0) continue;
      const s = this._screen(tg.obj.getWorldPosition(new THREE.Vector3()));
      const r = this._screenRadius(tg.obj, 0.14);
      const d = Math.hypot(s.x - this.aim.x * innerWidth / 2, s.y - this.aim.y * innerHeight / 2);
      if (d < r && d < best) { best = d; hit = tg; }
    }
    if (hit) { hit.down = 1.2; this.score++; this.game.audio.play('clack'); this.msg('+1', 'good', 0.4); this._hud(false); }
  }

  // ── balloon darts ──────────────────────────────────────────
  _setup_balloon() {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.2), toon('#2a2440')); wall.position.set(0, 1.8, -1.5); this.root.add(wall);
    this.balloons = []; this.darts = [];
    this.spawnT = 0;
    for (let i = 0; i < 8; i++) this._spawnBalloon(Math.random() * 1.6);
  }
  _spawnBalloon(y0 = 0) {
    const col = COLORS[Math.floor(Math.random() * COLORS.length)];
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), toon(col)); b.scale.y = 1.2;
    const x = -1.2 + Math.random() * 2.4;
    b.position.set(x, 0.8 + y0, -1.4); this.root.add(b);
    this.balloons.push({ obj: b, x, y: 0.8 + y0, vy: (0.12 + Math.random() * 0.12), ph: Math.random() * 6 });
  }
  _balloon(dt, input, tap) {
    this.timeLeft -= dt;
    const sp = this.D.sp;
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.balloons.length < 12) { this._spawnBalloon(); this.spawnT = 0.7 / sp; }
    for (const b of this.balloons) {
      b.y += b.vy * sp * dt; b.ph += dt;
      b.obj.position.set(b.x + Math.sin(b.ph * 1.5) * 0.12, b.y, -1.4);
      if (b.y > 2.8) b.gone = true;
    }
    this._moveCrosshair(dt, input);
    if (this.pressed(input) || this._fireNow || (this.autoplay && this._autoAim(this.balloons.filter((b) => !b.gone).map((b) => b.obj), dt))) { this._fireNow = false; this._dart(); }
    for (const d of this.darts) {
      d.t += dt;
      if (d.t >= 0.28 && !d.done) {
        d.done = true;
        let hit = null;
        for (const b of this.balloons) {
          if (b.gone) continue;
          const s = this._screen(b.obj.getWorldPosition(new THREE.Vector3()));
          if (Math.hypot(s.x - d.sx, s.y - d.sy) < this._screenRadius(b.obj, 0.14)) { hit = b; break; }
        }
        if (hit) { hit.gone = true; this.score++; this.game.audio.motif?.('pop'); this.msg('POP!', 'good', 0.35); this._hud(false); }
        else this.game.audio.play('clack');
      }
    }
    this.darts = this.darts.filter((d) => d.t < 0.5);
    for (const b of this.balloons) if (b.gone) this.root.remove(b.obj);
    this.balloons = this.balloons.filter((b) => !b.gone);
    if (this.timeLeft <= 0) this._end(this.score >= this.need);
    this._hudTick();
  }
  _dart() { this.shots++; this.game.audio.play('throw'); this.darts.push({ t: 0, sx: this.aim.x * innerWidth / 2, sy: this.aim.y * innerHeight / 2 }); }

  // ── shared aiming ──────────────────────────────────────────
  _bindPointer() {
    if (this.variant === 'ringtoss') return;
    const layer = this.hud.querySelector('.mg-board-area');
    layer.classList.add('mg-aimlayer');
    layer.innerHTML = '<div class="mg-cross"></div>';
    this.cross = layer.querySelector('.mg-cross');
    const set = (e) => { this.aim.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1)); };
    layer.addEventListener('pointerdown', (e) => { e.preventDefault(); set(e); this._fireNow = true; });
    layer.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') set(e); });
  }
  _moveCrosshair(dt, input) {
    const a = this.axis(input);
    this.aim.x = clamp(this.aim.x + a.x * dt * 1.1, -0.95, 0.95);
    this.aim.y = clamp(this.aim.y + a.y * dt * 1.1, -0.9, 0.9);
    if (this.cross) { this.cross.style.left = `${(this.aim.x * 0.5 + 0.5) * 100}%`; this.cross.style.top = `${(-this.aim.y * 0.5 + 0.5) * 100}%`; }
  }
  _screen(v) { const p = v.clone().project(this.game.cameraCtl.camera); this.game.renderer.lensPoint?.(p); return { x: p.x * innerWidth / 2, y: p.y * innerHeight / 2 }; }
  _screenRadius(obj, r) {
    const c = obj.getWorldPosition(new THREE.Vector3());
    const cam = this.game.cameraCtl.camera;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(r);
    const a = this._screen(c), b = this._screen(c.clone().add(right));
    return Math.max(14, Math.hypot(a.x - b.x, a.y - b.y) * 1.15);
  }
  _autoAim(objs, dt) {
    this._acd = (this._acd || 0) - dt; if (this._acd > 0 || !objs.length) return false;
    const s = this._screen(objs[0].getWorldPosition(new THREE.Vector3()));
    this.aim.set(s.x / (innerWidth / 2), s.y / (innerHeight / 2)); this._acd = 0.6; return true;
  }

  update(dt, input) {
    if (this.done || !this.root) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    const tap = this.takeTap();
    const cam = g.cameraCtl.camera;
    cam.position.lerp(this.W(0, 1.65, 2.35), 1 - Math.exp(-dt * 4));
    cam.lookAt(this.W(0, 1.45, -1.0));
    cam.updateMatrixWorld();
    g.player.model.update(dt, { pose: this.phase === 'play' ? 'stand' : (this.result === 'win' ? 'cheer' : 'sad') });
    if (this.paused || g.ui.modal || this.phase !== 'play') return;
    this[`_${this.variant}`](dt, input, tap);
  }

  _end(win) {
    if (this.phase !== 'play') return;
    this.phase = 'over'; this.result = win ? 'win' : 'lose';
    this.msg(win ? this.T('winMsg') : this.T('loseMsg'), win ? 'good' : 'bad', 2);
    this._hud(true);
    setTimeout(() => this.finish(this.result), 1400);
  }

  _meter(v) {
    const cur = this.hud?.querySelector('.mg-meter .cursor'); if (cur) cur.style.left = `${v * 100}%`;
    const f = this.hud?.querySelector('.mg-meter .fill'); if (f && this.step === 'power') f.style.width = `${v * 100}%`;
  }

  _hud(full) {
    if (!this.hud) return;
    const extra = this.variant === 'ringtoss' ? this.T('ringsLeft', { n: this.rings }) : `⏱ ${Math.max(0, Math.ceil(this.timeLeft))}`;
    this.top(`<div class="mg-chip me on"><b>${this.T(`${this.variant}.name`)}</b><span>${this.T('scoreChip', { n: this.score, need: this.need })} · ${extra}</span></div>`);
    if (!full) return;
    const G = this.game.input.glyph('jump');
    if (this.variant === 'ringtoss') {
      if (this.step === 'aim') this.controls({ prompt: this.T('ringtoss.promptAim', { key: G }), meter: '<div class="bar aim"><i class="zone" style="left:44%;width:12%"></i><i class="cursor"></i></div>', buttons: `<button class="mg-btn hold" data-hold="left">◀</button><button class="mg-btn big" data-tap="go">✕ ${this.T('btn.lock')}</button><button class="mg-btn hold" data-hold="right">▶</button>` });
      else if (this.step === 'power') this.controls({ prompt: this.T('ringtoss.promptPower', { key: G }), meter: '<div class="bar power"><i class="fill"></i><i class="cursor"></i></div>', buttons: `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.throw')}</button>` });
      else this.controls({});
    } else {
      this.controls({ prompt: this.T(`${this.variant}.prompt`, { key: G }), buttons: this.game.input.isTouch ? '' : '' });
    }
  }
  _hudTick() { const s = Math.ceil(this.timeLeft); if (s !== this._ls) { this._ls = s; this._hud(false); } }

  summary() { return { lines: [this.T('summary', { n: this.score, need: this.need, shots: this.shots })] }; }
  teardownMatch() { if (this.root) { this.game.scene.remove(this.root); this.root = null; } }
  dispose() { super.dispose(); const g = this.game; const L = g.env.layout?.booths?.[this.variant]; if (L) { const p = new THREE.Vector3(0, 0, 2.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), L.rot || 0); g.player.place(L.pos[0] + p.x, L.pos[1] + p.z, (L.rot || 0) + Math.PI); g.cameraCtl.snapBehind(g.player); } }
}
