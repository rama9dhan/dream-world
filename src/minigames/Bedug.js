import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { toon } from '../core/materials.js';
import { t } from '../i18n/i18n.js';

// LOMBA TABUH BEDUG — the Midnight Show's final competition (rhythm game).
// Beats scroll toward the hit line in two lanes:
//   DUNG (centre of the drum, low)  → ○ / left half of the screen / A
//   TAK  (rim, high)                → ✕ / right half of the screen / D
// Hit on time: PAS (100) / LUMAYAN (50). Miss: 0 and the combo breaks.
// Reach the score target to win the trophy. Patterns get busier near the end.

const DIFF = { easy: { bpm: 92, win: 0.16, need: 0.55 }, normal: { bpm: 108, win: 0.12, need: 0.65 }, hard: { bpm: 126, win: 0.09, need: 0.75 } };
// 1 = dung, 2 = tak, 3 = both, 0 = rest (eighth notes)
const PATTERN = [
  1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 1, 0, 0, 0,
  1, 0, 2, 0, 1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 0, 0,
  1, 0, 2, 2, 1, 0, 2, 0, 1, 0, 2, 0, 3, 0, 0, 0,
  1, 2, 1, 2, 1, 0, 2, 0, 1, 1, 2, 2, 1, 0, 3, 0,
  1, 0, 2, 0, 1, 2, 0, 2, 1, 0, 2, 0, 1, 2, 1, 2,
  3, 0, 2, 0, 1, 0, 3, 0, 1, 2, 1, 2, 3, 0, 3, 0,
];

export class Bedug extends MiniGame {
  constructor(...a) { super(...a); this.hidePad = true; }

  setup() {
    const g = this.game;
    const L = g.env.layout?.bedug;
    if (!L) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.c = new THREE.Vector3(L.pos[0], L.y || 1.0, L.pos[1]);
    // the drum
    this.drum = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 20), toon('#8a2a2a')); body.rotation.z = Math.PI / 2; this.drum.add(body);
    for (const s of [-1, 1]) { const skin = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.02, 20), toon('#e9d8b4')); skin.rotation.z = Math.PI / 2; skin.position.x = s * 0.56; this.drum.add(skin); }
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.6), toon('#5e3a24')); stand.position.y = -0.7; this.drum.add(stand);
    this.drum.position.copy(this.c).add(new THREE.Vector3(0, 0.3, 0));
    this.drum.traverse((m) => (m.castShadow = true));
    g.scene.add(this.drum);
    g.player.object.position.set(this.c.x + 1.0, L.y || 1.0, this.c.z); g.player.object.rotation.y = -Math.PI / 2;
    const spb = 60 / this.D.bpm / 2;
    this.notes = [];
    PATTERN.forEach((v, i) => { if (v & 1) this.notes.push({ t: 2 + i * spb, lane: 0 }); if (v & 2) this.notes.push({ t: 2 + i * spb, lane: 1 }); });
    this.maxScore = this.notes.length * 100;
    this.time = 0; this.score = 0; this.combo = 0; this.best = 0; this.hits = 0;
    this.phase = 'play';
    this._buildLanes();
  }

  _buildLanes() {
    const area = this.hud.querySelector('.mg-board-area');
    area.classList.add('bedug-area');
    area.innerHTML = `<div class="bd-lanes"><div class="bd-lane" data-lane="0"><span>${this.T('dung')}</span></div><div class="bd-lane" data-lane="1"><span>${this.T('tak')}</span></div><div class="bd-line"></div><div class="bd-judge"></div></div>`;
    this.laneEls = [...area.querySelectorAll('.bd-lane')];
    this.judgeEl = area.querySelector('.bd-judge');
    for (const n of this.notes) { n.el = document.createElement('i'); n.el.className = `bd-note l${n.lane}`; this.laneEls[n.lane].appendChild(n.el); }
    area.addEventListener('pointerdown', (e) => { e.preventDefault(); this._press(e.clientX < innerWidth / 2 ? 0 : 1); });
    this.controls({ prompt: this.T('prompt'), buttons: `<button class="mg-btn big" data-tap="l0">○ ${this.T('dung')}</button><button class="mg-btn big" data-tap="l1">✕ ${this.T('tak')}</button>` });
    this._hud();
  }

  _press(lane) {
    if (this.phase !== 'play') return;
    const cand = this.notes.filter((n) => !n.done && n.lane === lane).sort((a, b) => Math.abs(a.t - this.time) - Math.abs(b.t - this.time))[0];
    this.game.audio.motif?.(lane ? 'drumHi' : 'drum');
    this.laneEls[lane].classList.remove('hit'); void this.laneEls[lane].offsetWidth; this.laneEls[lane].classList.add('hit');
    this._swing = 0.15; this._swingLane = lane;
    if (!cand) return;
    const off = Math.abs(cand.t - this.time);
    if (off <= this.D.win) this._judge(cand, 100, 'pas');
    else if (off <= this.D.win * 2) this._judge(cand, 50, 'ok');
  }

  _judge(n, pts, kind) {
    n.done = true; n.el.remove();
    this.score += pts; this.hits++;
    this.combo = pts ? this.combo + 1 : 0; this.best = Math.max(this.best, this.combo);
    this.judgeEl.textContent = this.T(`j.${kind}`) + (this.combo > 3 ? ` ×${this.combo}` : '');
    this.judgeEl.className = `bd-judge ${kind}`;
    this._hud();
  }

  update(dt, input) {
    if (this.done || !this.drum) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    const tap = this.takeTap();
    const cam = g.cameraCtl.camera;
    cam.position.lerp(new THREE.Vector3(this.c.x + 2.6, this.c.y + 1.4, this.c.z + 2.2), 1 - Math.exp(-dt * 3));
    cam.lookAt(this.c.x, this.c.y + 0.5, this.c.z);
    this._swing = Math.max(0, (this._swing || 0) - dt);
    g.player.model.update(dt, { pose: this.phase === 'play' ? 'throw' : (this.result === 'win' ? 'cheer' : 'sad'), poseAmt: this._swing > 0 ? 1 : 0 });
    if (this.paused || g.ui.modal || this.phase !== 'play') return;
    const prevT = this.time; this.time += dt;
    if (tap === 'l0' || input.pressed.inspect || input.pressed.left) this._press(0);
    if (tap === 'l1' || input.pressed.jump || input.pressed.interact) this._press(1);
    if (this.autoplay) for (const n of this.notes) if (!n.done && n.t > prevT && n.t <= this.time) this._press(n.lane);
    const lead = 1.6; // seconds of look-ahead on screen
    for (const n of this.notes) {
      if (n.done) continue;
      const k = (n.t - this.time) / lead;
      if (k < -0.12) { n.done = true; n.el.remove(); this.combo = 0; this.judgeEl.textContent = this.T('j.miss'); this.judgeEl.className = 'bd-judge miss'; continue; }
      n.el.style.top = `${(1 - k) * 80}%`;
      n.el.style.opacity = k > 1 ? 0 : 1;
    }
    if (this.time > this.notes[this.notes.length - 1].t + 1.2) this._end();
  }

  _end() {
    this.phase = 'over';
    const win = this.score >= this.maxScore * this.D.need;
    this.result = win ? 'win' : 'lose';
    this.msg(win ? this.T('winMsg') : this.T('loseMsg'), win ? 'good' : 'bad', 2.2);
    this.game.audio.motif?.('gong');
    setTimeout(() => this.finish(this.result), 1600);
  }

  _hud() { this.top(`<div class="mg-chip me on"><b>${this.T('name')}</b><span>${this.T('scoreChip', { n: this.score, need: Math.round(this.maxScore * this.D.need) })}</span></div>`); }
  summary() { return { lines: [this.T('summary', { n: this.score, max: this.maxScore, combo: this.best })] }; }
  teardownMatch() { if (this.drum) this.game.scene.remove(this.drum); this.drum = null; }
  dispose() { super.dispose(); }
}
