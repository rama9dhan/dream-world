import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { toon } from '../core/materials.js';
import { t } from '../i18n/i18n.js';

// LOMPAT TALI — two kids turn a long rubber-band rope (tali karet); you
// jump every time it sweeps under your feet.
//
// Ruleset (documented): the rope turns over your head, down in front and
// under your feet. Press ✕ / Space so you're in the air when it passes the
// ground. Every 3 clean jumps the holders turn a little faster. Reach the
// target count to win. A snag costs a life; out of lives = lose.

const DIFF = {
  easy: { rev: 1.9, ramp: 0.045, min: 0.95 },
  normal: { rev: 1.55, ramp: 0.06, min: 0.78 },
  hard: { rev: 1.25, ramp: 0.075, min: 0.62 },
};
const GRAV = 12, JUMP_V = 3.0;             // ≈0.5 s air time, ≈0.37 m apex
const SAFE_Y = 0.09;                        // feet must be above this when the rope is at the bottom

export class LompatTali extends MiniGame {
  setup() {
    const g = this.game;
    const L = g.env.layout?.tali;
    if (!L) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.target = Number(this.opts.target) || 25;
    this.livesMax = Number(this.opts.lives) || 3;
    this.lives = this.livesMax;
    this.count = 0; this.best = 0;
    this.c = new THREE.Vector3(L.center[0], 0, L.center[1]);
    this.half = L.span / 2;
    this.yawAxis = L.yaw || 0; // rope axis direction (around Y); 0 = along X
    const ax = new THREE.Vector3(Math.cos(this.yawAxis), 0, -Math.sin(this.yawAxis));
    this.axis = ax;
    this.front = new THREE.Vector3(-ax.z, 0, ax.x).multiplyScalar(L.front || 1); // toward the camera side
    // holders
    const [aId, bId] = L.holders || ['putri', 'sari'];
    this.hA = this.borrow(aId); this.hB = this.borrow(bId);
    const pa = this.c.clone().addScaledVector(ax, -this.half - 0.35), pb = this.c.clone().addScaledVector(ax, this.half + 0.35);
    if (this.hA) { this.hA.setPosition(pa.x, pa.z); this.faceTo(this.hA.object, this.c.x, this.c.z); }
    if (this.hB) { this.hB.setPosition(pb.x, pb.z); this.faceTo(this.hB.object, this.c.x, this.c.z); }
    this.clearArea(this.c.x, this.c.z, 2.8);
    // player in the middle, facing the camera side
    const P = g.player;
    P.object.position.set(this.c.x, 0, this.c.z);
    P.object.rotation.y = Math.atan2(this.front.x, this.front.z);
    this.y = 0; this.vy = 0;
    // rope
    this.ropeMat = toon('#e2574c');
    this.rope = new THREE.Mesh(new THREE.BufferGeometry(), this.ropeMat);
    this.rope.castShadow = true;
    g.scene.add(this.rope);
    this.theta = Math.PI; // start overhead
    this.omega = 0;
    this.phase = 'count';
    this.countT = 0;
    this.snagT = 0;
    this._hud(true);
    this._rope();
  }

  get rev() { return Math.max(this.D.min, this.D.rev * Math.pow(1 - this.D.ramp, Math.floor(this.count / 3))); }

  update(dt, input) {
    if (this.done || !this.rope) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    this._camera(dt);
    this.takeTap();
    const frozen = this.paused || g.ui.modal;
    const press = !frozen && this.pressed(input);
    if (!frozen) {
      if (this.phase === 'count') {
        this.countT += dt;
        const n = 3 - Math.floor(this.countT / 0.7);
        if (n !== this._lastN) { this._lastN = n; if (n > 0) { this.msg(String(n), 'info', 0.6); g.audio.play('tick'); } else { this.msg(this.T('go'), 'good', 0.8); g.audio.play('objective'); } }
        if (n <= 0) { this.phase = 'play'; this._hud(true); }
      } else if (this.phase === 'play') {
        if ((press || this._autoPress()) && this.y <= 0.0001) { this.vy = JUMP_V; g.audio.play('hop'); }
        this.omega = (Math.PI * 2) / this.rev;
        const before = this.theta, y0 = this.y;
        this._jump(dt);
        this.theta += this.omega * dt;
        // did the rope pass the bottom (a multiple of 2π) during this frame?
        const k0 = Math.floor(before / (Math.PI * 2)), k1 = Math.floor(this.theta / (Math.PI * 2));
        if (k1 > k0) {
          const f = (k1 * Math.PI * 2 - before) / (this.theta - before);
          const yAt = y0 + (this.y - y0) * f;
          if (yAt < SAFE_Y && !this.game.godMode) this._snag(); else this._clean();
        }
      } else if (this.phase === 'snag') {
        this.snagT -= dt;
        if (this.snagT <= 0) {
          if (this.lives <= 0) { this.phase = 'over'; this.finish('lose'); return; }
          this.theta = Math.PI; this.phase = 'count'; this.countT = 0.7; this._lastN = null; this._hud(true);
        }
      }
      if (this.phase !== 'play') this._jump(dt);
    }
    const P = g.player;
    P.object.position.y = this.y;
    P.model.update(dt, { pose: this.phase === 'over' ? 'sad' : 'stand', airborne: this.y > 0.03, speed: 0 });
    for (const h of [this.hA, this.hB]) if (h) h.drive = { pose: 'rope', ropeAngle: this.theta, speed: 0 };
    this._rope();
    this._renderMeter();
  }

  _jump(dt) {
    if (this.y > 0 || this.vy > 0) {
      this.vy -= GRAV * dt; this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; }
    }
  }

  _relBottom(th) { let r = th % (Math.PI * 2); if (r > Math.PI) r -= Math.PI * 2; return r; }

  _clean() {
    this.count++;
    this.best = Math.max(this.best, this.count);
    this.game.audio.play('tick');
    if (this.count % 5 === 0) this.msg(this.T('streak', { n: this.count }), 'good', 0.9);
    if (this.count % 3 === 0 && this.count > 0) this._hud(false);
    this._hud(false);
    if (this.count >= this.target) {
      this.phase = 'over';
      this.msg(this.T('winMsg'), 'good', 2);
      for (const h of [this.hA, this.hB]) if (h) h.drive = { pose: 'cheer' };
      setTimeout(() => this.finish('win'), 1200);
    }
  }

  _snag() {
    this.lives--;
    this.phase = 'snag'; this.snagT = 1.4;
    this.game.audio.play('fail');
    this.game.cameraCtl.shake = 0.2;
    this.msg(this.lives > 0 ? this.T('snag', { n: this.lives }) : this.T('snagOut'), 'bad', 1.3);
    this._hud(true);
  }

  // test hook: jump at the ideal moment
  _autoPress() {
    if (!this.autoplay || this.y > 0) return false;
    const rel = this._relBottom(this.theta);
    return rel < 0 && rel > -0.25 * (this.omega || 4); // ~0.25 s before the bottom
  }

  _rope() {
    const N = 22;
    const hand = 0.98, sag = 0.96;
    const pts = [];
    const ax = this.axis, fr = this.front;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const along = -this.half + u * this.half * 2;
      const A = sag * Math.sin(Math.PI * u);
      const y = hand - A * Math.cos(this.theta) + (1 - Math.sin(Math.PI * u)) * 0;
      const f = -A * Math.sin(this.theta);
      pts.push(new THREE.Vector3(this.c.x + ax.x * along + fr.x * f, Math.max(0.02, y), this.c.z + ax.z * along + fr.z * f));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, N, 0.018, 4, false);
    this.rope.geometry.dispose();
    this.rope.geometry = geo;
  }

  _camera(dt) {
    const cam = this.game.cameraCtl.camera;
    const want = this.c.clone().addScaledVector(this.front, 4.1).add(new THREE.Vector3(0, 1.55, 0)).addScaledVector(this.axis, 0.6);
    cam.position.lerp(want, 1 - Math.exp(-dt * 4));
    cam.lookAt(this.c.x, 0.7, this.c.z);
  }

  _hud(full) {
    if (!this.hud) return;
    const hearts = '♥'.repeat(Math.max(0, this.lives)) + '♡'.repeat(Math.max(0, this.livesMax - this.lives));
    this.top(`<div class="mg-chip me on"><b>${t('minigames.common.you')}</b><span>${this.T('countChip', { n: this.count, target: this.target })} · ${hearts}</span></div>`);
    if (!full) return;
    const G = this.game.input.glyph('jump');
    if (this.phase === 'play') {
      this.controls({
        prompt: this.T('prompt', { key: G }),
        meter: '<div class="bar rope"><i class="zone"></i><i class="cursor"></i></div>',
        buttons: `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.jump')}</button>`,
      });
    } else if (this.phase === 'count') {
      this.controls({ prompt: this.T('ready'), buttons: `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.jump')}</button>` });
    } else this.controls({});
  }

  _renderMeter() {
    if (!this.hud || this.phase !== 'play') return;
    const cur = this.hud.querySelector('.mg-meter .cursor'), zone = this.hud.querySelector('.mg-meter .zone');
    if (!cur) return;
    // bar = one rope revolution ending at the bottom; zone = when to press
    let r = (this.theta % (Math.PI * 2)) / (Math.PI * 2);
    cur.style.left = `${r * 100}%`;
    if (zone) {
      const w = this.omega || 1;
      const a = 1 - (0.42 * w) / (Math.PI * 2), b = 1 - (0.06 * w) / (Math.PI * 2);
      zone.style.left = `${clamp(a, 0, 1) * 100}%`; zone.style.width = `${clamp(b - a, 0.02, 1) * 100}%`;
    }
  }

  summary() { return { lines: [this.T('summary', { n: this.best, target: this.target })] }; }

  teardownMatch() {
    if (this.rope) { this.game.scene.remove(this.rope); this.rope.geometry.dispose(); this.rope = null; }
    this.returnBorrowed();
    this.game.player.object.position.y = 0;
  }

  dispose() {
    super.dispose();
    const g = this.game;
    if (this.c) { g.player.object.position.y = 0; g.player.place(this.c.x, this.c.z + 1.4, 0); g.cameraCtl.snapBehind(g.player); }
  }
}
