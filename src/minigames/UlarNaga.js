import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { SD_UNIFORM, SD_UNIFORM_GIRL } from '../data/characters.js';
import { t, tr } from '../i18n/i18n.js';

// ULAR NAGA (Betawi "ular naga panjangnya" variant, documented):
//  • Two kids hold hands up as the GATE. Everyone else forms the SNAKE,
//    hands on the shoulders of the kid in front, walking a loop through the
//    gate while the song is sung.
//  • When the song ends the gate drops: whoever is under it is caught and
//    joins the gate's side.
// Player turns:
//  • As the TAIL of the snake: tap ✕ on every beat to keep your grip
//    (miss too many and you let go), and use ◀ ▶ to hang back or close up so
//    you are not under the gate when the last word is sung.
//  • As the GATE (final round): press ✕ to drop your arms — catch a kid
//    under the gate to win the round.
// Rounds: 3 (tail, tail, gate) — win 2.

const DIFF = { easy: { bpm: 84, win: 0.2, lines: [3, 4] }, normal: { bpm: 100, win: 0.15, lines: [3, 5] }, hard: { bpm: 118, win: 0.11, lines: [4, 6] } };
const KIDS = [['bayu', SD_UNIFORM], ['sari', SD_UNIFORM_GIRL], ['raka', SD_UNIFORM], ['putri', SD_UNIFORM_GIRL]];
const GATE = [['dimas', SD_UNIFORM], ['putri', SD_UNIFORM_GIRL]];

export class UlarNaga extends MiniGame {
  setup() {
    const g = this.game;
    const L = g.env.layout?.ularnaga;
    if (!L) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.c = new THREE.Vector3(L.center[0], 0, L.center[1]);
    this.rx = 3.0; this.rz = 1.8;
    this.clearArea(this.c.x, this.c.z, 4.6);
    this.rounds = 3; this.round = 0; this.won = 0; this.lost = 0;
    this.stats = { hits: 0, misses: 0, caught: 0 };
    this.gateU = 0; // loop parameter of the gate (rightmost point)
    this._newRound();
  }

  _pos(u) { const a = u * Math.PI * 2; return new THREE.Vector3(this.c.x + Math.cos(a) * this.rx, 0, this.c.z + Math.sin(a) * this.rz); }

  _newRound() {
    this.round++;
    this.clearSpawned();
    this.role = this.round === 3 ? 'gate' : 'tail';
    const n = this.role === 'gate' ? 5 : 4;
    const pool = [...KIDS, ['dimas', SD_UNIFORM]].slice(0, n);
    // gate: two models facing each other across the path at u = 0
    const gp = this._pos(this.gateU);
    // the two gate kids stand on either side of the path, facing each other, hands clasped overhead
    this.gateX = 0.4;
    this.gateModels = (this.role === 'gate' ? [GATE[1]] : GATE).map(([id, uni], i) => {
      const side = i ? -1 : 1;
      return this.spawnModel(id, uni, gp.x + side * this.gateX, gp.z, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    });
    if (this.role === 'gate') { this.game.player.object.position.set(gp.x - this.gateX, 0, gp.z); this.game.player.object.rotation.y = Math.PI / 2; }
    this.snake = pool.map(([id, uni], i) => ({ m: this.spawnModel(id, uni), u: 0.5 - i * 0.07, id }));
    if (this.role === 'tail') this.snake.push({ player: true, u: 0.5 - pool.length * 0.07, lag: 0 });
    this.speed = 0;                // loop units / s (set from tempo)
    this.grip = 1;
    this.beat = 0; this.beatT = 0;
    const [a, b] = this.D.lines;
    this.lines = a + Math.floor(Math.random() * (b - a + 1));
    this.totalBeats = this.lines * 8;
    this.phase = 'intro'; this.introT = 0;
    this.dropT = 0; this.dropped = false;
    this.msg(this.T(this.role === 'gate' ? 'introGate' : 'introTail', { n: this.round }), 'info', 1.8);
    this._hud(true);
  }

  update(dt, input) {
    if (this.done || !this.snake) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    const tap = this.takeTap();
    const frozen = this.paused || g.ui.modal;
    if (!frozen) this._step(dt, input, tap);
    this._animate(dt);
    this._camera(dt);
  }

  _step(dt, input, tap) {
    const spb = 60 / this.D.bpm;
    if (this.phase === 'intro') { this.introT += dt; if (this.introT > 1.6) { this.phase = 'sing'; this.beatT = 0; this._hud(true); } return; }
    if (this.phase === 'sing') {
      this.speed = 0.055 * (this.D.bpm / 100);
      this.beatT += dt;
      // judge presses against the nearest beat
      const press = this.pressed(input) || (this.autoplay && this._autoBeat(spb));
      const phase = this.beatT / spb, nearest = Math.round(phase), off = Math.abs(phase - nearest) * spb;
      if (this.role === 'tail' && press) {
        if (off < this.D.win && nearest !== this._judged) { this._judged = nearest; this.grip = Math.min(1, this.grip + 0.08); this.stats.hits++; this.game.audio.play('tick'); this._flash('good'); }
        else { this.grip -= 0.12; this.stats.misses++; this._flash('bad'); }
      }
      const b = Math.floor(phase);
      if (b !== this.beat) {
        if (this.role === 'tail' && this._judged !== b && b > 0) { this.grip -= 0.1; this.stats.misses++; this._flash('bad'); }
        this.beat = b;
        if (b % 2 === 0) this.game.audio.motif?.(b % 8 === 0 ? 'drum' : 'drumHi');
        this._lyric();
      }
      // tail spacing: ◀ hang back / ▶ close up
      const tail = this.snake.find((s) => s.player);
      if (tail) {
        const ax = this.axis(input).x;
        tail.lag = clamp(tail.lag + (-ax) * dt * 0.06 + (this.autoplay ? this._autoLag(dt) : 0), -0.02, 0.07);
      }
      for (const s of this.snake) s.u += this.speed * dt;
      if (this.role === 'tail' && this.grip <= 0) return this._endRound(false, this.T('letGo'));
      if (this.beat >= this.totalBeats) return this._drop();
      if (this.role === 'gate' && (this.pressed(input) || (this.autoplay && this._autoGate())) && this.beat >= 4) return this._drop();
      this._renderMeter(phase);
      return;
    }
    if (this.phase === 'drop') {
      this.dropT += dt;
      if (this.dropT > 2.4) {
        if (this.round >= this.rounds || this.won >= 2 || this.lost >= 2) this.finish(this.won >= 2 ? 'win' : 'lose');
        else this._newRound();
      }
    }
  }

  _under() {
    // who is closest to the gate (u = 0 mod 1) within reach
    let best = null, bd = 0.045;
    for (const s of this.snake) {
      const u = (s.player ? s.u - s.lag : s.u);
      let d = ((u % 1) + 1) % 1; d = Math.min(d, 1 - d);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  _drop() {
    this.phase = 'drop'; this.dropT = 0; this.dropped = true;
    this.game.audio.motif?.('gong');
    const caught = this._under();
    if (this.role === 'tail') {
      if (caught?.player) return this._endRound(false, this.T('caughtYou'));
      this._endRound(true, caught ? this.T('caughtOther', { name: t(`characters.${caught.id}`) }) : this.T('caughtNone'));
    } else {
      if (caught) { this.stats.caught++; this._endRound(true, this.T('gateGot', { name: t(`characters.${caught.id}`) })); }
      else this._endRound(false, this.T('gateMiss'));
    }
    if (caught && !caught.player) caught.caught = true;
  }

  _endRound(win, line) {
    if (this.phase !== 'drop') { this.phase = 'drop'; this.dropT = 0; }
    if (win) this.won++; else this.lost++;
    this.msg(`${win ? this.T('roundWin') : this.T('roundLose')} ${line}`, win ? 'good' : 'bad', 2.3);
    this.game.audio.play(win ? 'correct' : 'fail');
    this._hud(true);
  }

  _lyric() {
    const lines = tr(`minigames.ularnaga.song`);
    const arr = Array.isArray(lines) ? lines : [];
    const li = Math.floor(this.beat / 8);
    const last = li >= this.lines - 1;
    const text = last ? this.T('lastLine') : arr[li % arr.length] || '';
    const el = this.hud?.querySelector('.mg-prompt');
    if (el && el.dataset.li !== String(li)) { el.dataset.li = String(li); el.innerHTML = `♪ ${text}`; el.classList.toggle('warn', last); }
  }

  _flash(kind) { const el = this.hud?.querySelector('.mg-meter .bar'); if (!el) return; el.classList.remove('good', 'bad'); void el.offsetWidth; el.classList.add(kind); }

  _autoBeat(spb) { const ph = this.beatT / spb; const near = Math.round(ph); return Math.abs(ph - near) * spb < 0.03 && near !== this._judged; }
  _autoLag(dt) {
    const tail = this.snake.find((s) => s.player); if (!tail) return 0;
    const remaining = (this.totalBeats - this.beatT / (60 / this.D.bpm)) * (60 / this.D.bpm) * this.speed;
    let u = (((tail.u - tail.lag + remaining) % 1) + 1) % 1; u = Math.min(u, 1 - u);
    return u < 0.06 ? dt * 0.06 : 0;
  }
  _autoGate() { const c = this._under(); return !!c && !c.player; }

  _animate(dt) {
    const T = performance.now() / 1000;
    for (let i = 0; i < this.snake.length; i++) {
      const s = this.snake[i];
      if (s.caught) {
        // caught kid walks behind the gate keeper
        const gp = this._pos(this.gateU);
        const tgt = new THREE.Vector3(gp.x + 1.4, 0, gp.z + (i % 2 ? 0.9 : -0.9));
        const o = s.m.root;
        this.walkTo(o, tgt.x, tgt.z, 1.4, dt);
        s.m.update(dt, { pose: o.position.distanceTo(tgt) > 0.1 ? 'stand' : 'sad', speed: o.position.distanceTo(tgt) > 0.1 ? 1.4 : 0 });
        continue;
      }
      const u = s.player ? s.u - s.lag : s.u;
      const p = this._pos(u), ahead = this._pos(u + 0.01);
      const obj = s.player ? this.game.player.object : s.m.root;
      obj.position.set(p.x, 0, p.z);
      obj.rotation.y = Math.atan2(ahead.x - p.x, ahead.z - p.z);
      const walking = this.phase === 'sing';
      const st = { speed: walking ? 1.3 : 0, pose: this.phase === 'drop' ? (s.player ? (this.won > this.lost ? 'cheer' : 'stand') : 'stand') : 'stand' };
      if (s.player) this.game.player.model.update(dt, st); else s.m.update(dt, st);
    }
    // gate arms: raised and clasped while singing, lowered at the drop
    const down = this.dropped ? Math.min(1, this.dropT * 3.5) : 0;
    for (const m of this.gateModels) m.update(dt, { pose: 'arch', poseAmt: down });
    if (this.role === 'gate') this.game.player.model.update(dt, { pose: 'arch', poseAmt: down });
  }

  _camera(dt) {
    const cam = this.game.cameraCtl.camera;
    const want = new THREE.Vector3(this.c.x + 1.2, 4.4, this.c.z + 5.6);
    cam.position.lerp(want, 1 - Math.exp(-dt * 3));
    cam.lookAt(this.c.x + 0.6, 0.4, this.c.z);
  }

  _hud(full) {
    if (!this.hud) return;
    this.top(`<div class="mg-chip me on"><b>${t('minigames.common.you')}</b><span>${this.T(this.role === 'gate' ? 'roleGate' : 'roleTail')}</span></div><div class="mg-chip"><b>${this.T('roundsChip', { n: this.round, total: this.rounds })}</b><span>${this.won}–${this.lost}</span></div>`);
    if (!full) return;
    const G = this.game.input.glyph('jump');
    if (this.phase === 'sing' || this.phase === 'intro') {
      this.controls({
        prompt: this.T(this.role === 'gate' ? 'promptGate' : 'promptTail', { key: G }),
        meter: `<div class="bar beat"><i class="zone" style="left:44%;width:12%"></i><i class="cursor"></i>${this.role === 'tail' ? '<i class="prog grip"></i>' : ''}</div>`,
        buttons: this.role === 'tail'
          ? `<button class="mg-btn hold" data-hold="left">◀ ${this.T('btn.back')}</button><button class="mg-btn big" data-tap="go">✕ ${this.T('btn.step')}</button><button class="mg-btn hold" data-hold="right">${this.T('btn.close')} ▶</button>`
          : `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.drop')}</button>`,
      });
    } else this.controls({});
  }

  _renderMeter(phase) {
    if (!this.hud) return;
    const cur = this.hud.querySelector('.mg-meter .cursor');
    if (cur) cur.style.left = `${((phase + 0.5) % 1) * 100}%`;
    const gr = this.hud.querySelector('.mg-meter .grip');
    if (gr) gr.style.width = `${clamp(this.grip, 0, 1) * 100}%`;
  }

  summary() { return { lines: [this.T('summary', { w: this.won, l: this.lost }), this.T('summaryBeats', { hits: this.stats.hits, misses: this.stats.misses })] }; }
  teardownMatch() { this.clearSpawned(); this.returnBorrowed(); this.snake = null; }
  dispose() { super.dispose(); const g = this.game; if (this.c) { g.player.place(this.c.x, this.c.z + 3.0, 0); g.cameraCtl.snapBehind(g.player); } }
}
