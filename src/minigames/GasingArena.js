import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { t } from '../i18n/i18n.js';

// ARENA GASING — spinning-top battle in a tin basin.
// 1) Launch: aim (← →) and time the power meter for a strong first spin.
// 2) Battle: steer your top (move input); ✕ / Space = dash toward the
//    nearest rival (cooldown). Collisions cost spin — the faster spinner
//    hurts the other more. Hitting the rim hard can knock a top out.
// A top is out when its spin reaches zero or it leaves the basin.
// Last top spinning wins the round. Best of 1 or 3.

const DIFF = {
  easy: { ai: 0.55, aiSpin: 0.85, power: 0.7 },
  normal: { ai: 0.85, aiSpin: 0.95, power: 1.0 },
  hard: { ai: 1.15, aiSpin: 1.05, power: 1.3 },
};
const COLORS = { red: '#e2574c', blue: '#4a90d9', yellow: '#f2c33d', green: '#5fb36a', purple: '#9b6ad9' };
const RIVALS = [{ name: 'bayu', color: 'blue' }, { name: 'dimas', color: 'green' }, { name: 'putri', color: 'purple' }];

function makeTop(color) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const mat = new THREE.MeshToonMaterial({ color });
  const wood = new THREE.MeshToonMaterial({ color: '#c99a62' });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 10), wood); cone.rotation.x = Math.PI; cone.position.y = 0.11; body.add(cone);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.07, 12), mat); disc.position.y = 0.23; body.add(disc);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.072, 12), new THREE.MeshToonMaterial({ color: '#f6f1e4' })); ring.position.y = 0.235; body.add(ring);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.12, 6), wood); stem.position.y = 0.32; body.add(stem);
  for (let i = 0; i < 4; i++) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.02), mat); const a = (i / 4) * Math.PI * 2;
    mark.position.set(Math.cos(a) * 0.17, 0.23, Math.sin(a) * 0.17); mark.rotation.y = -a; body.add(mark);
  }
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  g.userData.body = body;
  return g;
}

export class GasingArena extends MiniGame {
  setup() {
    const g = this.game;
    const env = g.env;
    if (!env.basin) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.center = env.basin.position.clone();
    this.R = (env.layout.basin?.radius || 1.35) - 0.12;
    this.rounds = Number(this.opts.rounds) || 1;
    this.need = Math.ceil(this.rounds / 2) + (this.rounds === 1 ? 0 : 0);
    this.score = { me: 0, them: 0 };
    this.round = 0;
    this.stats = { hits: 0, dashes: 0 };
    // player stands at the basin, watching
    g.player.object.position.set(this.center.x + 1.5, 0, this.center.z - 1.5);
    g.player.object.rotation.y = Math.atan2(-1.5, 1.5);
    this.bayu = g.npcs.find((n) => n.id === 'bayu');
    if (this.bayu) { this.bayu._home = this.bayu.object.position.clone(); this.bayu._homeYaw = this.bayu.object.rotation.y; this.bayu.external = true; this.bayu.object.position.set(this.center.x - 1.9, 0, this.center.z); this.bayu.object.rotation.y = Math.PI / 2; this.bayu.drive = { pose: 'stand' }; }
    this._newRound();
  }

  _clearTops() { for (const tp of this.tops || []) this.game.scene.remove(tp.obj); this.tops = []; }

  _newRound() {
    this.round++;
    this._clearTops();
    const n = clamp(Number(this.opts.opponents) || 1, 1, 3);
    const mine = COLORS[this.opts.top] || COLORS.red;
    const list = [{ me: true, name: t('minigames.common.you'), color: mine }, ...RIVALS.slice(0, n).map((r) => ({ me: false, name: t(`characters.${r.name}`), color: COLORS[r.color] }))];
    this.tops = list.map((d, i) => {
      const a = (i / list.length) * Math.PI * 2 + Math.PI;
      const obj = makeTop(d.color);
      const r = this.R * 0.62;
      obj.position.set(this.center.x + Math.cos(a) * r, 0.3, this.center.z + Math.sin(a) * r);
      obj.visible = false;
      this.game.scene.add(obj);
      return { ...d, obj, x: Math.cos(a) * r, z: Math.sin(a) * r, vx: 0, vz: 0, spin: 0, out: false, angle: 0, dashCd: 0, aiPhase: Math.random() * 6, a };
    });
    this.phase = 'aim';
    this.aim = 0; this.aimT = 0; this.pow = 0; this.powT = 0;
    this._hud(true);
    this._msg(this.rounds > 1 ? this.T('roundN', { n: this.round }) : this.T('ready'), 'info', 1.4);
  }

  _launch() {
    const me = this.tops[0];
    const D = this.D;
    // sweet spot around 0.85
    const q = 1 - Math.min(1, Math.abs(this.pow - 0.85) / 0.85);
    me.spin = clamp(0.55 + q * 0.5, 0.4, 1.05);
    const ang = me.a + Math.PI + this.aim * 0.9;
    me.vx = Math.cos(ang) * 0.9; me.vz = Math.sin(ang) * 0.9;
    for (const tp of this.tops.slice(1)) {
      tp.spin = clamp((0.72 + Math.random() * 0.28) * D.aiSpin, 0.4, 1.05);
      const a2 = tp.a + Math.PI + (Math.random() - 0.5) * 0.8;
      tp.vx = Math.cos(a2) * 0.8; tp.vz = Math.sin(a2) * 0.8;
    }
    this.tops.forEach((tp) => (tp.obj.visible = true));
    this.game.audio.play('whirr');
    this._msg(q > 0.85 ? this.T('perfect') : q > 0.5 ? this.T('good') : this.T('weak'), q > 0.5 ? 'good' : 'bad', 1.0);
    this.phase = 'battle';
    this._hud(true);
  }

  update(dt, input) {
    if (this.done || !this.tops) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    this._camera(dt);
    g.player.model.update(dt, { pose: this.phase === 'battle' ? 'cheer' : 'stand' });
    if (this.paused || g.ui.modal) return;
    const tap = this.tap; this.tap = null;
    const press = input.pressed.jump || input.pressed.interact || tap === 'go';
    if (this.phase === 'aim') {
      this.aim = clamp(this.aim + (input.move.x + (this.hold?.left ? -1 : 0) + (this.hold?.right ? 1 : 0)) * dt * 1.4, -1, 1);
      if (press) { this.phase = 'power'; this.powT = 0; g.audio.play('tick'); this._hud(true); }
    } else if (this.phase === 'power') {
      this.powT += dt * this.D.power * 1.1;
      const k = this.powT % 2; this.pow = k < 1 ? k : 2 - k;
      if (press) this._launch();
    } else if (this.phase === 'battle') {
      this._physics(dt, input, press || tap === 'dash');
    }
    this._renderMeter();
  }

  _physics(dt, input, dash) {
    const me = this.tops[0];
    const live = this.tops.filter((tp) => !tp.out);
    // player steering
    if (!me.out) {
      const camYaw = Math.atan2(this.game.cameraCtl.camera.position.x - this.center.x, this.game.cameraCtl.camera.position.z - this.center.z);
      const mx = input.move.x + (this.hold?.left ? -1 : 0) + (this.hold?.right ? 1 : 0);
      const my = input.move.y + (this.hold?.up ? 1 : 0) + (this.hold?.down ? -1 : 0);
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      me.vx += (mx * cos - my * sin) * 2.6 * dt;
      me.vz += (-mx * sin - my * cos) * 2.6 * dt;
      me.dashCd = Math.max(0, me.dashCd - dt);
      if (dash && me.dashCd <= 0) {
        const tgt = this._nearest(me);
        if (tgt) { const d = Math.hypot(tgt.x - me.x, tgt.z - me.z) || 1; me.vx += (tgt.x - me.x) / d * 1.8; me.vz += (tgt.z - me.z) / d * 1.8; me.dashCd = 2.2; me.spin -= 0.02; this.stats.dashes++; this.game.audio.play('whirr'); }
      }
    }
    // AI
    for (const tp of this.tops.slice(1)) {
      if (tp.out) continue;
      tp.aiPhase += dt;
      const tgt = this._nearest(tp);
      if (tgt) {
        const d = Math.hypot(tgt.x - tp.x, tgt.z - tp.z) || 1;
        const aggressive = tp.spin > tgt.spin * 0.9;
        const s = (aggressive ? 1.6 : -0.6) * this.D.ai;
        tp.vx += ((tgt.x - tp.x) / d * s + Math.cos(tp.aiPhase) * 0.6) * dt;
        tp.vz += ((tgt.z - tp.z) / d * s + Math.sin(tp.aiPhase) * 0.6) * dt;
        tp.dashCd = Math.max(0, tp.dashCd - dt);
        if (aggressive && d < 0.9 && tp.dashCd <= 0 && Math.random() < 0.02 * this.D.ai) { tp.vx += (tgt.x - tp.x) / d * 1.4; tp.vz += (tgt.z - tp.z) / d * 1.4; tp.dashCd = 3; }
      }
    }
    // bowl + friction + spin decay
    for (const tp of live) {
      tp.vx += -tp.x * 1.3 * dt; tp.vz += -tp.z * 1.3 * dt;
      tp.vx *= Math.exp(-dt * 0.35); tp.vz *= Math.exp(-dt * 0.35);
      tp.x += tp.vx * dt; tp.z += tp.vz * dt;
      tp.spin -= dt * (0.028 + (1 - tp.spin) * 0.012) * (tp.me && this.game.godMode ? 0 : 1);
      const r = Math.hypot(tp.x, tp.z);
      if (r > this.R) {
        const nx = tp.x / r, nz = tp.z / r;
        const vn = tp.vx * nx + tp.vz * nz;
        if (vn > 1.55 && !(tp.me && this.game.godMode)) { this._knockOut(tp, 'out'); continue; }
        tp.x = nx * this.R; tp.z = nz * this.R;
        if (vn > 0) { tp.vx -= 1.7 * vn * nx; tp.vz -= 1.7 * vn * nz; tp.spin -= vn * 0.03; this.game.audio.play('clack'); }
      }
    }
    // top vs top
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = 0.36;
      if (d < min && d > 1e-5) {
        const nx = dx / d, nz = dz / d;
        const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        const push = (min - d) / 2;
        a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
        if (rel > 0) {
          const imp = rel * 1.15 + 0.35;
          const sa = Math.max(0.2, a.spin), sb = Math.max(0.2, b.spin);
          a.vx -= nx * imp * (sb / (sa + sb)) * 1.6; a.vz -= nz * imp * (sb / (sa + sb)) * 1.6;
          b.vx += nx * imp * (sa / (sa + sb)) * 1.6; b.vz += nz * imp * (sa / (sa + sb)) * 1.6;
          const dmg = 0.035 + rel * 0.05;
          if (!(a.me && this.game.godMode)) a.spin -= dmg * (sb / sa) * 0.6;
          if (!(b.me && this.game.godMode)) b.spin -= dmg * (sa / sb) * 0.6;
          if (a.me || b.me) this.stats.hits++;
          this.game.audio.play('clack');
          this.game.cameraCtl.shake = Math.min(0.3, rel * 0.2);
        }
      }
    }
    for (const tp of live) {
      if (!tp.out && tp.spin <= 0) this._knockOut(tp, 'stop');
      if (tp.out) continue;
      tp.angle += dt * (8 + tp.spin * 30);
      const wobble = (1 - clamp(tp.spin, 0, 1)) * 0.5;
      const r = Math.hypot(tp.x, tp.z) / (this.R + 0.12);
      tp.obj.position.set(this.center.x + tp.x, 0.04 + Math.pow(r, 2.2) * 0.38, this.center.z + tp.z);
      tp.obj.userData.body.rotation.set(Math.sin(tp.angle * 0.3) * wobble + tp.vz * 0.05, tp.angle, Math.cos(tp.angle * 0.3) * wobble - tp.vx * 0.05);
    }
    this._renderMeter();
    const alive = this.tops.filter((tp) => !tp.out);
    if (alive.length <= 1 && this.phase === 'battle') {
      this.phase = 'roundEnd';
      const meWon = alive.length === 1 && alive[0].me;
      if (meWon) this.score.me++; else this.score.them++;
      this._msg(meWon ? this.T('roundWin') : this.T('roundLose'), meWon ? 'good' : 'bad', 2);
      if (this.bayu) this.bayu.drive = { pose: meWon ? 'sad' : 'cheer' };
      this._hud(true);
      const target = Math.floor(this.rounds / 2) + 1;
      setTimeout(() => {
        if (this.done) return;
        if (this.score.me >= target) this.finish('win');
        else if (this.score.them >= target) this.finish('lose');
        else { if (this.bayu) this.bayu.drive = { pose: 'stand' }; this._newRound(); }
      }, 2000);
    }
  }

  _nearest(tp) {
    let best = null, bd = Infinity;
    for (const o of this.tops) { if (o === tp || o.out) continue; const d = Math.hypot(o.x - tp.x, o.z - tp.z); if (d < bd) { bd = d; best = o; } }
    return best;
  }

  _knockOut(tp, why) {
    tp.out = true; tp.spin = 0;
    this._msg(why === 'out' ? this.T('ringOut', { name: tp.name }) : this.T('stopped', { name: tp.name }), tp.me ? 'bad' : 'good', 1.4);
    this.game.audio.play(tp.me ? 'fail' : 'correct');
    const o = tp.obj;
    // topple
    const t0 = performance.now();
    const fall = () => { const k = Math.min(1, (performance.now() - t0) / 500); o.userData.body.rotation.x = k * 1.4; if (why === 'out') { o.position.x += tp.vx * 0.02; o.position.z += tp.vz * 0.02; } if (k < 1 && o.parent) requestAnimationFrame(fall); };
    fall();
    this._hud(false);
  }

  _camera(dt) {
    const cam = this.game.cameraCtl.camera;
    const want = new THREE.Vector3(this.center.x + 0.8, 3.1, this.center.z + 2.9);
    cam.position.lerp(want, 1 - Math.exp(-dt * 3));
    cam.lookAt(this.center.x, 0.1, this.center.z);
  }

  forceResult(r) { this.finish(r); }

  _msg(text, kind, sec = 1.5) {
    const el = this.hud?.querySelector('.mg-msg'); if (!el) return;
    el.textContent = text; el.className = `mg-msg show ${kind}`;
    clearTimeout(this._mt); this._mt = setTimeout(() => { if (el) el.className = 'mg-msg'; }, sec * 1000);
  }

  _hud(full) {
    if (!this.hud) return;
    const chips = this.tops.map((tp) => `<div class="mg-chip ${tp.me ? 'me' : ''} ${tp.out ? 'out' : ''}"><b style="color:${tp.color}">● </b><b>${tp.name}</b><span class="spin"><i data-spin="${this.tops.indexOf(tp)}"></i></span></div>`).join('');
    this.hud.querySelector('.mg-top').innerHTML = `<div class="mg-title">${this.T('name')}${this.rounds > 1 ? ` · ${this.score.me}–${this.score.them}` : ''}</div><div class="mg-chips">${chips}</div>`;
    if (!full) return;
    const G = (a) => this.game.input.glyph(a);
    const prompt = this.hud.querySelector('.mg-prompt'), meter = this.hud.querySelector('.mg-meter'), btns = this.hud.querySelector('.mg-btns');
    this.hold = this.hold || {};
    if (this.phase === 'aim') {
      prompt.innerHTML = this.T('prompt.aim', { key: G('jump') });
      meter.innerHTML = '<div class="bar aim"><i class="zone" style="left:42%;width:16%"></i><i class="cursor"></i></div>';
      btns.innerHTML = `<button class="mg-btn hold" data-hold="left">◀</button><button class="mg-btn big" data-tap="go">✕ ${this.T('btn.lock')}</button><button class="mg-btn hold" data-hold="right">▶</button>`;
    } else if (this.phase === 'power') {
      prompt.innerHTML = this.T('prompt.power', { key: G('jump') });
      meter.innerHTML = '<div class="bar power"><i class="zone" style="left:78%;width:14%"></i><i class="fill"></i><i class="cursor"></i></div>';
      btns.innerHTML = `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.launch')}</button>`;
    } else if (this.phase === 'battle') {
      prompt.innerHTML = this.T('prompt.battle', { key: G('jump') });
      meter.innerHTML = '<div class="bar dash"><i class="fill"></i></div>';
      btns.innerHTML = `<div class="mg-dpad"><button class="mg-btn hold" data-hold="up">▲</button><button class="mg-btn hold" data-hold="left">◀</button><button class="mg-btn hold" data-hold="down">▼</button><button class="mg-btn hold" data-hold="right">▶</button></div><button class="mg-btn big" data-tap="dash">✕ ${this.T('btn.dash')}</button>`;
    } else { prompt.innerHTML = ''; meter.innerHTML = ''; btns.innerHTML = ''; }
    btns.querySelectorAll('[data-tap]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.tap = b.dataset.tap; }));
    btns.querySelectorAll('[data-hold]').forEach((b) => {
      const k = b.dataset.hold;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.hold[k] = true; });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { this.hold[k] = false; });
    });
  }

  _renderMeter() {
    if (!this.hud) return;
    this.tops.forEach((tp, i) => { const el = this.hud.querySelector(`[data-spin="${i}"]`); if (el) el.style.width = `${clamp(tp.spin, 0, 1) * 100}%`; });
    const cur = this.hud.querySelector('.mg-meter .cursor');
    if (this.phase === 'aim' && cur) cur.style.left = `${(this.aim * 0.5 + 0.5) * 100}%`;
    if (this.phase === 'power' && cur) { cur.style.left = `${this.pow * 100}%`; const f = this.hud.querySelector('.mg-meter .fill'); if (f) f.style.width = `${this.pow * 100}%`; }
    if (this.phase === 'battle') { const f = this.hud.querySelector('.mg-meter .fill'); if (f) f.style.width = `${(1 - this.tops[0].dashCd / 2.2) * 100}%`; }
  }

  summary() { return { lines: [this.T('summary', { me: this.score.me, them: this.score.them }), this.T('summaryHits', { n: this.stats.hits })] }; }

  teardownMatch() {
    this._clearTops();
    if (this.bayu) { this.bayu.external = false; this.bayu.setPosition(this.bayu._home.x, this.bayu._home.z); this.bayu.object.rotation.y = this.bayu._homeYaw; this.bayu = null; }
  }

  dispose() {
    super.dispose();
    clearTimeout(this._mt);
    const g = this.game;
    if (this.center) { g.player.place(this.center.x + 2.2, this.center.z, -Math.PI / 2); g.cameraCtl.snapBehind(g.player); }
  }
}
