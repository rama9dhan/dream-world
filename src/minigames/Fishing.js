import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { toon } from '../core/materials.js';
import { t } from '../i18n/i18n.js';

// KOLAM PANCING (pasar malam fishing pond):
//  1. Pick a bait — each fish has favourites (cacing / roti / pelet).
//  2. Cast: stop the power meter to choose how far the float lands.
//  3. Wait: fish circle; the float bobs, then dips hard — press ✕ fast!
//  4. Reel: hold ✕ to reel in. Keep the line tension inside the green
//     zone — the fish pulls in bursts; too much tension snaps the line,
//     too little lets it slip away.
// Score points per fish (rarer = more). Reach the target before time runs
// out. The golden carp is very rare.

const FISH = [
  { id: 'mas', pts: 1, pull: 0.5, bait: ['roti', 'pelet'], w: 40, color: '#ff8f3a' },
  { id: 'nila', pts: 1, pull: 0.6, bait: ['cacing', 'pelet'], w: 30, color: '#9aa3a6' },
  { id: 'lele', pts: 2, pull: 0.85, bait: ['cacing'], w: 18, color: '#4a4a48' },
  { id: 'koi', pts: 3, pull: 0.75, bait: ['roti', 'pelet'], w: 9, color: '#f6f3ea' },
  { id: 'emas', pts: 5, pull: 1.0, bait: ['pelet'], w: 3, color: '#f2c33d' },
];
const DIFF = { easy: { need: 5, react: 0.9, time: 150 }, normal: { need: 7, react: 0.65, time: 120 }, hard: { need: 10, react: 0.48, time: 110 } };

export class Fishing extends MiniGame {
  constructor(...a) { super(...a); this.hidePad = true; }

  setup() {
    const g = this.game;
    const L = g.env.layout?.pond;
    if (!L) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.c = new THREE.Vector3(L.pos[0], 0, L.pos[1]);
    this.R = L.r || 2.0;
    this.timeLeft = this.D.time; this.score = 0; this.caught = [];
    this.stand = new THREE.Vector3(this.c.x, 0, this.c.z + this.R + 0.6);
    g.player.object.position.copy(this.stand); g.player.object.rotation.y = Math.PI;
    this.float = new THREE.Group();
    const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), toon('#e2574c')); f1.position.y = 0.03; this.float.add(f1);
    const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon('#f6f3ea')); f2.position.y = 0.03; this.float.add(f2);
    this.float.visible = false; g.scene.add(this.float);
    this.line = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#f6f3ea' })); this.line.userData.noOutline = true; g.scene.add(this.line);
    this.rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 1.6, 6), toon('#8a5a3a')); g.scene.add(this.rod);
    this.hooked = null;
    this._toBait();
  }

  _toBait() { this.phase = 'bait'; this.float.visible = false; this._hud(true); if (this.autoplay) setTimeout(() => this._pickBait('pelet'), 100); }
  _pickBait(b) { if (this.phase !== 'bait') return; this.bait = b; this.phase = 'cast'; this.powT = 0; this.pow = 0; this.game.audio.play('select'); this._hud(true); }

  update(dt, input) {
    if (this.done || !this.float) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    const tap = this.takeTap();
    if (tap && tap.startsWith('bait:')) this._pickBait(tap.slice(5));
    const cam = g.cameraCtl.camera;
    cam.position.lerp(new THREE.Vector3(this.c.x + 0.9, 2.3, this.stand.z + 1.6), 1 - Math.exp(-dt * 3));
    cam.lookAt(this.c.x, 0.3, this.c.z);
    const frozen = this.paused || g.ui.modal;
    const P = g.player;
    P.model.update(dt, { pose: this.phase === 'cast' ? 'throw' : 'stand', poseAmt: this.phase === 'cast' ? 0 : 1 });
    this._rodLine();
    if (frozen || this.phase === 'over') return;
    if (this.autoplay && this.phase === 'bait') this._pickBait('pelet');
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) return this._end();
    const press = this.pressed(input), held = input.held.jump || input.held.interact || !!this.hold?.reel;
    if (this.phase === 'cast') {
      this.powT += dt * 0.9; const k = this.powT % 2; this.pow = k < 1 ? k : 2 - k;
      if (press || (this.autoplay && Math.abs(this.pow - 0.6) < 0.03)) this._cast();
    } else if (this.phase === 'wait') {
      this.waitT -= dt;
      const bob = Math.sin(performance.now() / 300) * 0.01;
      this.float.position.y = 0.47 + bob + (this.nibble > 0 ? Math.sin(performance.now() / 60) * 0.015 : 0);
      this.nibble = Math.max(0, this.nibble - dt);
      if (this.waitT < 1.2 && this.nibble <= 0 && Math.random() < dt * 1.5) { this.nibble = 0.3; this.game.audio.play('tick'); }
      if (this.waitT <= 0) { this.phase = 'bite'; this.biteT = this.D.react; this.game.audio.motif?.('splash'); this.msg(this.T('bite'), 'good', 0.6); this._hud(true); }
      else if (press) { this.msg(this.T('early'), 'bad', 0.9); this._reset(); }
    } else if (this.phase === 'bite') {
      this.biteT -= dt;
      this.float.position.y = 0.38;
      if (press || this.autoplay) { this._hook(); }
      else if (this.biteT <= 0) { this.msg(this.T('slow'), 'bad', 1.0); this._reset(); }
    } else if (this.phase === 'reel') {
      const f = this.hooked;
      f.burst -= dt;
      if (f.burst <= 0) { f.burst = 0.6 + Math.random() * 1.3; f.pulling = !f.pulling; }
      const pull = f.pulling ? f.def.pull * 0.9 : 0.15;
      const reeling = held || (this.autoplay && this.tension < 0.6);
      this.tension = clamp(this.tension + (reeling ? 0.55 : -0.45) * dt + pull * dt * (reeling ? 0.8 : 0.2), 0, 1.05);
      if (reeling && this.tension < 0.85) this.progress += dt * (0.3 - f.def.pull * 0.08) * (f.pulling ? 0.4 : 1);
      if (!reeling) this.progress -= dt * 0.04 * (f.pulling ? 1 : 0.3);
      this.progress = clamp(this.progress, 0, 1);
      // float swims toward the player as you reel
      const d = this.castPos.clone().lerp(this.stand.clone().setY(0.45), this.progress);
      d.x += Math.sin(performance.now() / 200) * 0.06 * (f.pulling ? 1 : 0.3);
      this.float.position.set(d.x, 0.42, Math.min(d.z, this.c.z + this.R - 0.05));
      if (this.tension >= 1.0) { this.msg(this.T('snap'), 'bad', 1.2); this.game.audio.play('fail'); return this._reset(); }
      if (this.tension <= 0.02 && this.progress < 0.05 && f.pulling) { this.msg(this.T('slip'), 'bad', 1.0); return this._reset(); }
      if (this.progress >= 1) return this._land();
      this._renderReel();
    }
    this._hudTick();
  }

  _cast() {
    this.phase = 'wait';
    const dist = 0.4 + this.pow * (this.R * 1.5);
    const ang = (Math.random() - 0.5) * 0.6;
    this.castPos = new THREE.Vector3(this.c.x + Math.sin(ang) * dist * 0.6, 0.45, this.stand.z - 0.7 - dist * 0.8);
    const r = Math.hypot(this.castPos.x - this.c.x, this.castPos.z - this.c.z);
    if (r > this.R - 0.15) { const k = (this.R - 0.15) / r; this.castPos.x = this.c.x + (this.castPos.x - this.c.x) * k; this.castPos.z = this.c.z + (this.castPos.z - this.c.z) * k; }
    this.float.position.copy(this.castPos); this.float.visible = true;
    this.waitT = 1.6 + Math.random() * 3.5; this.nibble = 0;
    this.game.audio.play('throw'); setTimeout(() => this.game.audio.motif?.('splash'), 300);
    this._hud(true);
  }

  _hook() {
    // choose the fish: bait favourites weigh 3×
    const pool = FISH.map((f) => ({ f, w: f.w * (f.bait.includes(this.bait) ? 3 : 0.6) }));
    let r = Math.random() * pool.reduce((a, b) => a + b.w, 0);
    let def = FISH[0];
    for (const p of pool) { r -= p.w; if (r <= 0) { def = p.f; break; } }
    this.hooked = { def, burst: 0.5, pulling: true };
    this.tension = 0.35; this.progress = 0.05;
    this.phase = 'reel';
    this.game.audio.play('correct');
    this._hud(true);
  }

  _land() {
    const f = this.hooked.def;
    this.score += f.pts; this.caught.push(f.id);
    this.msg(this.T('caught', { fish: this.T(`fish.${f.id}`), n: f.pts }), 'good', 1.5);
    this.game.audio.play(f.id === 'emas' ? 'success' : 'pickup');
    if (f.id === 'emas') this.game.achieve?.('a_fishing');
    // show the catch briefly
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), toon(f.color)); fish.scale.set(1.7, 0.7, 0.8);
    fish.position.copy(this.stand).add(new THREE.Vector3(0.3, 1.3, 0)); this.game.scene.add(fish);
    setTimeout(() => this.game.scene.remove(fish), 1300);
    if (this.score >= this.D.need) return this._end();
    this._reset();
  }

  _reset() { this.hooked = null; this.float.visible = false; this._toBait(); }

  _rodLine() {
    const P = this.game.player.object;
    const base = P.position.clone().add(new THREE.Vector3(0.25, 1.0, -0.1));
    const dir = new THREE.Vector3(0, 0.5, -1).normalize();
    const tip = base.clone().addScaledVector(dir, 1.6);
    this.rod.position.copy(base.clone().lerp(tip, 0.5));
    this.rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    if (this.float.visible) {
      const pts = [tip, tip.clone().lerp(this.float.position, 0.5).add(new THREE.Vector3(0, -0.2 * (1 - (this.tension || 0)), 0)), this.float.position.clone()];
      this.line.geometry.dispose();
      this.line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.004, 3);
      this.line.visible = true;
    } else this.line.visible = false;
  }

  _end() {
    if (this.phase === 'over') return;
    this.phase = 'over';
    const win = this.score >= this.D.need;
    this.msg(win ? this.T('winMsg') : this.T('loseMsg'), win ? 'good' : 'bad', 2);
    this._hud(true);
    setTimeout(() => this.finish(win ? 'win' : 'lose'), 1400);
  }

  _hud(full) {
    if (!this.hud) return;
    const s = Math.max(0, Math.ceil(this.timeLeft));
    this.top(`<div class="mg-chip me on"><b>${this.T('name')}</b><span>${this.T('scoreChip', { n: this.score, need: this.D.need })} · ⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</span></div>`);
    if (!full) return;
    const G = this.game.input.glyph('jump');
    if (this.phase === 'bait') this.controls({ prompt: this.T('promptBait'), buttons: ['cacing', 'roti', 'pelet'].map((b) => `<button class="mg-btn" data-tap="bait:${b}">${this.T(`bait.${b}`)}</button>`).join('') });
    else if (this.phase === 'cast') this.controls({ prompt: this.T('promptCast', { key: G }), meter: '<div class="bar power"><i class="fill"></i><i class="cursor"></i></div>', buttons: `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.cast')}</button>` });
    else if (this.phase === 'wait') this.controls({ prompt: this.T('promptWait', { key: G }), buttons: `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.strike')}</button>` });
    else if (this.phase === 'bite') this.controls({ prompt: this.T('promptBite', { key: G }), buttons: `<button class="mg-btn big hl" data-tap="go">✕ ${this.T('btn.strike')}</button>` });
    else if (this.phase === 'reel') this.controls({ prompt: this.T('promptReel', { key: G }), meter: '<div class="bar tension"><i class="zone" style="left:30%;width:52%"></i><i class="cursor"></i><i class="prog"></i></div>', buttons: `<button class="mg-btn big" data-hold="reel">✕ ${this.T('btn.reel')}</button>` });
    else this.controls({});
    if (this.phase === 'cast') { const f = () => { if (this.phase !== 'cast' || !this.hud) return; const c = this.hud.querySelector('.mg-meter .cursor'), fl = this.hud.querySelector('.mg-meter .fill'); if (c) c.style.left = `${this.pow * 100}%`; if (fl) fl.style.width = `${this.pow * 100}%`; requestAnimationFrame(f); }; f(); }
  }
  _renderReel() {
    const c = this.hud?.querySelector('.mg-meter .cursor'), p = this.hud?.querySelector('.mg-meter .prog');
    if (c) c.style.left = `${clamp(this.tension, 0, 1) * 100}%`;
    if (p) p.style.width = `${this.progress * 100}%`;
  }
  _hudTick() { const s = Math.ceil(this.timeLeft); if (s !== this._ls) { this._ls = s; this._hud(false); } }

  summary() { return { lines: [this.T('summary', { n: this.score, need: this.D.need }), this.caught.length ? this.caught.map((id) => this.T(`fish.${id}`)).join(', ') : this.T('none')] }; }
  teardownMatch() { for (const o of [this.float, this.line, this.rod]) if (o) this.game.scene.remove(o); }
  dispose() { super.dispose(); const g = this.game; if (this.stand) { g.player.place(this.stand.x, this.stand.z + 0.6, Math.PI); g.cameraCtl.snapBehind(g.player); } }
}
