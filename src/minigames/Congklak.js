import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { t } from '../i18n/i18n.js';
import { CHARACTERS } from '../data/characters.js';

// CONGKLAK (dakon). 2 × 7 holes + 2 stores ("lumbung").
// Sow counter-clockwise from a hole on your side, one seed per hole,
// skipping the opponent's store.
//  • last seed in a non-empty hole → pick those up and keep sowing
//  • last seed in your store → another turn
//  • last seed in an empty hole on your side → capture ("nembak") the
//    opposite hole + that seed into your store (if the opposite has seeds)
//  • last seed in an empty hole on the opponent's side → turn ends
// When a player has no seeds on their side at their turn, the game ends
// and each side's remaining seeds go to its owner's store. Most seeds wins.
//
// Index layout: 0–6 your holes (left→right), 7 your store,
//               8–14 opponent holes (right→left from your view), 15 theirs.

const P_STORE = 7, O_STORE = 15;
const isMine = (i) => i >= 0 && i <= 6;
const isTheirs = (i) => i >= 8 && i <= 14;
const opposite = (i) => 14 - i; // 0↔14, 6↔8

export function simulate(board, hole, me) {
  // returns { board, extra, captured, steps:[{i, take?}] } — pure, for AI + animation
  const b = board.slice();
  const store = me === 'p' ? P_STORE : O_STORE;
  const skip = me === 'p' ? O_STORE : P_STORE;
  const steps = [];
  let hand = b[hole]; b[hole] = 0; steps.push({ i: hole, take: hand });
  let i = hole, guard = 0;
  for (;;) {
    while (hand > 0) {
      i = (i + 1) % 16;
      if (i === skip) continue;
      b[i]++; hand--; steps.push({ i });
    }
    if (++guard > 200) break;
    if (i === store) return { board: b, extra: true, captured: 0, steps };
    if (b[i] > 1) { hand = b[i]; b[i] = 0; steps.push({ i, take: hand }); continue; }
    // landed in an empty hole
    const own = me === 'p' ? isMine(i) : isTheirs(i);
    if (own && b[opposite(i)] > 0) {
      const cap = b[opposite(i)] + 1;
      b[store] += cap; b[opposite(i)] = 0; b[i] = 0;
      steps.push({ i: opposite(i), capture: true }); steps.push({ i: store, cap });
      return { board: b, extra: false, captured: cap, steps };
    }
    return { board: b, extra: false, captured: 0, steps };
  }
  return { board: b, extra: false, captured: 0, steps };
}
const sideHoles = (me) => (me === 'p' ? [0, 1, 2, 3, 4, 5, 6] : [8, 9, 10, 11, 12, 13, 14]);
const legal = (b, me) => sideHoles(me).filter((i) => b[i] > 0);
const score = (b) => b[O_STORE] - b[P_STORE];

function best(b, me, depth) {
  // simple minimax from the opponent's (AI = 'o') perspective
  const moves = legal(b, me);
  if (!moves.length || depth === 0) return { v: score(b) + (legal(b, 'o').length - legal(b, 'p').length) * 0.1, m: moves[0] };
  let bestV = me === 'o' ? -Infinity : Infinity, bestM = moves[0];
  for (const m of moves) {
    const r = simulate(b, m, me);
    const next = r.extra ? me : (me === 'o' ? 'p' : 'o');
    const v = best(r.board, next, depth - 1).v;
    if (me === 'o' ? v > bestV : v < bestV) { bestV = v; bestM = m; }
  }
  return { v: bestV, m: bestM };
}

export class Congklak extends MiniGame {
  setup() {
    const g = this.game;
    this.hidePad = true;
    const seeds = Number(this.opts.seeds) || 7;
    this.board = Array(16).fill(seeds); this.board[P_STORE] = 0; this.board[O_STORE] = 0;
    this.oppId = this.opts.opponent || 'mbah';
    this.oppName = t(CHARACTERS[this.oppId]?.name || this.oppId);
    const first = this.opts.first === 'random' ? (Math.random() < 0.5 ? 'player' : 'opponent') : this.opts.first || 'player';
    this.turn = first === 'player' ? 'p' : 'o';
    this.sel = 3;
    this.anim = null;
    this.speedUp = false;
    this.moves = 0;
    this._stage();
    this._renderBoard();
    this._status(this.turn === 'p' ? this.T('yourTurn') : this.T('theirTurn', { name: this.oppName }));
    if (this.turn === 'o') this._aiSoon();
  }

  _stage() {
    // sit both players at the bale; camera above the board
    const g = this.game;
    const bale = g.env.entities.get('bale');
    if (!bale) return;
    const o = bale.object.position;
    this.center = new THREE.Vector3(o.x, 0.55, o.z);
    g.player.object.position.set(o.x - 0.95, 0, o.z);
    g.player.object.rotation.y = Math.PI / 2;
    const npc = g.npcs.find((n) => n.id === this.oppId);
    if (npc) {
      this.npc = npc; npc._home = npc.object.position.clone(); npc._homeYaw = npc.object.rotation.y;
      npc.external = true; npc.object.position.set(o.x + 0.95, 0, o.z); npc.object.rotation.y = -Math.PI / 2;
      npc.drive = { pose: 'sit' };
    }
  }

  // ── turn logic ───────────────────────────────────────────────
  _aiSoon() { clearTimeout(this._aiT); this._aiT = setTimeout(() => this._aiMove(), this.speedUp ? 250 : 900); }

  _aiMove() {
    if (this.done || this.turn !== 'o' || this.anim) return;
    if (this.paused || this.game.ui.modal) { this._aiSoon(); return; }
    const moves = legal(this.board, 'o');
    if (!moves.length) return this._endGame();
    const diff = this.opts.difficulty || 'normal';
    let m;
    if (diff === 'easy') m = Math.random() < 0.7 ? moves[Math.floor(Math.random() * moves.length)] : best(this.board, 'o', 1).m;
    else if (diff === 'normal') m = best(this.board, 'o', 1).m;
    else m = best(this.board, 'o', 3).m;
    this._play(m, 'o');
  }

  _play(hole, who) {
    if (this.anim || this.done) return;
    const r = simulate(this.board, hole, who);
    this.moves++;
    this.anim = { steps: r.steps, i: 0, t: 0, result: r, who, work: this.board.slice() };
    this._renderBoard();
  }

  _step() {
    const a = this.anim;
    const s = a.steps[a.i];
    const w = a.work;
    if (s.take !== undefined) { w[s.i] = 0; a.hand = s.take; this.game.audio.play('blip'); }
    else if (s.capture) { this.game.audio.play('correct'); this._flash(s.i); w[s.i] = 0; }
    else if (s.cap !== undefined) { w[s.i] += s.cap; }
    else { w[s.i]++; a.hand = Math.max(0, (a.hand || 1) - 1); this.game.audio.play('shell'); }
    a.cursor = s.i;
    this.board = w;
    this._renderBoard();
    a.i++;
    if (a.i >= a.steps.length) this._afterMove();
  }

  _afterMove() {
    const { result, who } = this.anim;
    this.board = result.board;
    this.anim = null;
    if (result.captured) this._status(this.T(who === 'p' ? 'youCaptured' : 'theyCaptured', { n: result.captured, name: this.oppName }));
    if (result.extra) this._status(this.T(who === 'p' ? 'extraYou' : 'extraThem', { name: this.oppName }));
    if (!result.extra) this.turn = who === 'p' ? 'o' : 'p';
    // game over when the player to move has no seeds on their side
    if (!legal(this.board, this.turn).length) return this._endGame();
    if (this.turn === 'o') { if (!result.extra && !result.captured) this._status(this.T('theirTurn', { name: this.oppName })); this._aiSoon(); }
    else if (!result.extra && !result.captured) this._status(this.T('yourTurn'));
    if (this.turn === 'p') { const l = legal(this.board, 'p'); if (!l.includes(this.sel)) this.sel = l[0]; }
    this._renderBoard();
  }

  _endGame() {
    for (const i of sideHoles('p')) { this.board[P_STORE] += this.board[i]; this.board[i] = 0; }
    for (const i of sideHoles('o')) { this.board[O_STORE] += this.board[i]; this.board[i] = 0; }
    this._renderBoard();
    const p = this.board[P_STORE], o = this.board[O_STORE];
    const res = p > o ? 'win' : 'lose';
    this._status(p > o ? this.T('won', { p, o }) : p === o ? this.T('draw', { p, o }) : this.T('lost', { p, o }));
    if (this.npc) this.npc.drive = { pose: res === 'win' ? 'sit' : 'cheer' };
    setTimeout(() => this.finish(res), 1800);
    this.over = true;
  }

  forceResult(r) {
    if (r === 'win') { this.board[P_STORE] = 60; this.board[O_STORE] = 10; }
    else { this.board[P_STORE] = 10; this.board[O_STORE] = 60; }
    this.finish(r);
  }

  update(dt, input) {
    if (this.done) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    this._camera(dt);
    g.player.model.update(dt, { pose: 'sit' });
    if (this.paused || g.ui.modal || this.over) return;
    if (this.anim) {
      this.anim.t += dt * (this.speedUp || input.held.jump ? 5 : 1);
      while (this.anim && this.anim.t > 0.22) { this.anim.t -= 0.22; this._step(); }
      return;
    }
    if (this.turn === 'p') {
      const p = input.pressed;
      const l = legal(this.board, 'p');
      if (!l.length) return;
      if (p.left) { this.sel = l[(l.indexOf(this.sel) - 1 + l.length) % l.length] ?? l[0]; this._renderBoard(); g.audio.play('blip'); }
      if (p.right) { this.sel = l[(l.indexOf(this.sel) + 1) % l.length] ?? l[0]; this._renderBoard(); g.audio.play('blip'); }
      if (!l.includes(this.sel)) this.sel = l[0];
      if (p.jump || p.interact || p.confirm) this._play(this.sel, 'p');
    }
  }

  _camera(dt) {
    if (!this.center) return;
    const cam = this.game.cameraCtl.camera;
    const want = new THREE.Vector3(this.center.x - 1.1, 2.1, this.center.z + 0.25);
    cam.position.lerp(want, 1 - Math.exp(-dt * 3));
    cam.lookAt(this.center.x + 0.3, 0.5, this.center.z);
  }

  // ── DOM board ────────────────────────────────────────────────
  _status(text) { const el = this.hud?.querySelector('.mg-msg'); if (el) { el.textContent = text; el.className = 'mg-msg show info'; } }
  _flash(i) { const el = this.hud?.querySelector(`[data-i="${i}"]`); if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } }

  _renderBoard() {
    if (!this.hud) return;
    const b = this.board;
    const cursor = this.anim?.cursor;
    const pit = (i, cls = '') => {
      const n = b[i];
      const dots = Array.from({ length: Math.min(n, 14) }, (_, k) => `<i style="--a:${(k * 137) % 360}deg;--r:${4 + (k % 4) * 3}px"></i>`).join('');
      const can = this.turn === 'p' && !this.anim && isMine(i) && n > 0;
      return `<button class="ck-pit ${cls} ${can ? 'can' : ''} ${i === this.sel && can ? 'sel' : ''} ${i === cursor ? 'hand' : ''}" data-i="${i}" ${can ? '' : 'tabindex="-1"'}><span class="ck-seeds">${dots}</span><b>${n}</b></button>`;
    };
    const top = [8, 9, 10, 11, 12, 13, 14].reverse().map((i) => pit(i, 'top')).join('');
    const bot = [0, 1, 2, 3, 4, 5, 6].map((i) => pit(i, 'bot')).join('');
    this.hud.querySelector('.mg-top').innerHTML = `<div class="mg-title">${this.T('name')}</div><div class="mg-chips"><div class="mg-chip me ${this.turn === 'p' ? 'on' : ''}"><b>${t('minigames.common.you')}</b><span>${b[P_STORE]}</span></div><div class="mg-chip ${this.turn === 'o' ? 'on' : ''}"><b>${this.oppName}</b><span>${b[O_STORE]}</span></div></div>`;
    const board = this.hud.querySelector('.mg-board-area');
    board.innerHTML = `
      <div class="ck-board">
        <div class="ck-store them" data-i="${O_STORE}"><b>${b[O_STORE]}</b><small>${this.oppName}</small></div>
        <div class="ck-rows"><div class="ck-row">${top}</div><div class="ck-row">${bot}</div></div>
        <div class="ck-store mine" data-i="${P_STORE}"><b>${b[P_STORE]}</b><small>${t('minigames.common.you')}</small></div>
      </div>
      <div class="ck-help">${this.T('help', { key: this.game.input.glyph('jump') })}</div>`;
    board.querySelectorAll('.ck-pit.can').forEach((el) => el.addEventListener('click', () => { this.sel = Number(el.dataset.i); this._play(this.sel, 'p'); }));
  }

  summary() { return { lines: [this.T('summary', { p: this.board[P_STORE], o: this.board[O_STORE], name: this.oppName }), this.T('summaryMoves', { n: this.moves })] }; }

  teardownMatch() {
    clearTimeout(this._aiT);
    this.over = false;
    if (this.npc) { this.npc.external = false; this.npc.setPosition(this.npc._home.x, this.npc._home.z); this.npc.object.rotation.y = this.npc._homeYaw; this.npc = null; }
  }

  dispose() {
    super.dispose();
    const g = this.game;
    const bale = g.env.entities.get('bale');
    if (bale) { const o = bale.object.position; g.player.place(o.x - 1.4, o.z, -Math.PI / 2); g.cameraCtl.snapBehind(g.player); }
  }
}

export { clamp };
