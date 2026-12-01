import * as THREE from 'three';
import { MiniGame } from './MiniGame.js';
import { SD_UNIFORM, SD_UNIFORM_GIRL } from '../data/characters.js';
import { VOCAB, validWord, wordsFor, norm } from '../data/vocab.js';
import { t, getLang } from '../i18n/i18n.js';

// ABC LIMA DASAR — classroom word game (documented ruleset):
//  1. Everyone chants "A-B-C lima dasar!" and shows 0–5 fingers.
//  2. Count the fingers from A: the total picks the letter (1 = A, 2 = B…).
//  3. Everyone writes one word per category starting with that letter.
//  4. Scoring: valid & unique 10 · valid but also written by someone else 5 ·
//     invalid / wrong letter / blank 0. Optional time limit per round.
// Validation uses a curated offline vocabulary (src/data/vocab.js).

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CATS5 = ['hewan', 'makanan', 'kota', 'benda', 'nama'];
const DIFF = { easy: 0.45, normal: 0.65, hard: 0.85 };
const RIVALS = [['dimas', SD_UNIFORM], ['putri', SD_UNIFORM_GIRL], ['bayu', SD_UNIFORM]];

export class AbcLimaDasar extends MiniGame {
  constructor(...a) { super(...a); this.hidePad = true; }

  setup() {
    const g = this.game;
    const L = g.env.layout?.abc;
    this.c = L ? new THREE.Vector3(L.center[0], 0, L.center[1]) : g.player.object.position.clone();
    this.lang = getLang() === 'en' ? 'en' : 'id';
    this.cats = this.opts.categories === 3 || this.opts.categories === '3' ? ['hewan', 'makanan', 'benda'] : CATS5;
    this.timeLimit = Number(this.opts.time) || 0;
    this.roundsTotal = Number(this.opts.rounds) || 3;
    this.skill = DIFF[this.opts.difficulty] || DIFF.normal;
    const n = Math.max(1, Math.min(3, Number(this.opts.rivals) || 2));
    this.players = [{ me: true, name: t('minigames.common.you'), score: 0 }];
    RIVALS.slice(0, n).forEach(([id, uni], i) => {
      const a = -0.6 + i * 0.6;
      const m = this.spawnModel(id, uni, this.c.x + Math.sin(a) * 1.3, this.c.z - Math.cos(a) * 1.3, 0);
      this.faceTo(m.root, this.c.x, this.c.z);
      this.players.push({ id, name: t(`characters.${id}`), score: 0, m });
    });
    this.round = 0;
    this.used = new Set();
    this._hud(true);
    this._nextRound();
  }

  _nextRound() {
    this.round++;
    if (this.round > this.roundsTotal) return this._end();
    this.phase = 'hands';
    this.answers = null;
    this._renderHands();
  }

  // ── step 1: fingers ─────────────────────────────────────────
  _renderHands() {
    const board = this.hud.querySelector('.mg-board-area');
    board.innerHTML = `<div class="abc">
      <div class="abc-h">${this.T('roundN', { n: this.round, total: this.roundsTotal })}</div>
      <div class="abc-chant">${this.T('chant')}</div>
      <div class="abc-q">${this.T('pickFingers')}</div>
      <div class="abc-fingers">${[0, 1, 2, 3, 4, 5].map((n) => `<button class="mg-btn" data-f="${n}">${'✋'.slice(0, 1)} ${n}</button>`).join('')}</div>
    </div>`;
    board.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this._fingers(Number(b.dataset.f)); }));
    if (this.autoplay) setTimeout(() => this._fingers(2), 200);
  }

  _fingers(mine) {
    if (this.phase !== 'hands') return;
    this.phase = 'count';
    const shown = this.players.map((p) => (p.me ? mine : Math.floor(Math.random() * 6)));
    let total = shown.reduce((a, b) => a + b, 0);
    if (total === 0) total = 1;
    // skip letters already used this match and letters with no words in some category
    let idx = (total - 1) % LETTERS.length;
    for (let k = 0; k < 26; k++) {
      const L = LETTERS[(idx + k) % 26];
      if (!this.used.has(L) && this.cats.every((c) => wordsFor(this.lang, c, L).length >= 2)) { idx = (idx + k) % 26; break; }
    }
    this.letter = LETTERS[idx];
    this.used.add(this.letter);
    const board = this.hud.querySelector('.mg-board-area');
    board.innerHTML = `<div class="abc"><div class="abc-chant">${this.T('chant')}</div>
      <div class="abc-hands">${this.players.map((p, i) => `<div class="abc-hand"><b>${p.name}</b><span>${shown[i]}</span></div>`).join('')}</div>
      <div class="abc-count"></div></div>`;
    this.game.audio.motif?.('chant');
    const cnt = board.querySelector('.abc-count');
    let k = 0;
    const steps = Math.min(total, 26);
    const tick = () => {
      if (this.done) return;
      k++;
      cnt.innerHTML = `${this.T('counting')} <b>${LETTERS.slice(0, k).split('').join(' ')}</b>`;
      this.game.audio.play('tick');
      if (k < steps) setTimeout(tick, this.autoplay ? 30 : 160);
      else setTimeout(() => { cnt.innerHTML += `<div class="abc-letter">${this.letter}</div>`; this.game.audio.play('success'); setTimeout(() => this._renderAnswers(), this.autoplay ? 100 : 1100); }, 300);
    };
    setTimeout(tick, this.autoplay ? 50 : 900);
  }

  // ── step 2: answers ─────────────────────────────────────────
  _renderAnswers() {
    if (this.done) return;
    this.phase = 'write';
    this.left = this.timeLimit;
    const board = this.hud.querySelector('.mg-board-area');
    board.innerHTML = `<div class="abc">
      <div class="abc-top"><div class="abc-letter sm">${this.letter}</div><div class="abc-timer">${this.timeLimit ? `⏱ <b>${this.timeLimit}</b>` : ''}</div></div>
      <div class="abc-form">${this.cats.map((c) => `<label><span>${this.T(`cats.${c}`)}</span><input data-c="${c}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${this.letter}…"></label>`).join('')}</div>
      <button class="mg-btn big" data-done>✓ ${this.T('btn.done')}</button>
    </div>`;
    board.querySelector('[data-done]').addEventListener('click', () => this._score());
    board.querySelectorAll('input').forEach((inp) => inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { const next = inp.closest('label').nextElementSibling?.querySelector('input'); if (next) next.focus(); else this._score(); } }));
    if (!this.game.input.isTouch) board.querySelector('input')?.focus();
    if (this.autoplay) {
      board.querySelectorAll('input').forEach((inp) => { const w = wordsFor(this.lang, inp.dataset.c, this.letter); inp.value = w[w.length - 1] || ''; });
      setTimeout(() => this._score(), 150);
    }
    clearInterval(this._timer);
    if (this.timeLimit) this._timer = setInterval(() => {
      if (this.paused || this.game.ui.modal) return;
      this.left--;
      const el = board.querySelector('.abc-timer b'); if (el) el.textContent = this.left;
      if (this.left <= 5) this.game.audio.play('tick');
      if (this.left <= 0) this._score();
    }, 1000);
  }

  _npcAnswer(cat) {
    if (Math.random() > this.skill) return Math.random() < 0.3 ? `${this.letter.toLowerCase()}${'aeiou'[Math.floor(Math.random() * 5)]}…` : '';
    const list = wordsFor(this.lang, cat, this.letter);
    // NPCs favour the most common (first) words → realistic duplicates
    const pick = list[Math.floor(Math.pow(Math.random(), 1.8) * list.length)];
    return pick || '';
  }

  _score() {
    if (this.phase !== 'write') return;
    this.phase = 'score';
    clearInterval(this._timer);
    const board = this.hud.querySelector('.mg-board-area');
    const mine = {};
    board.querySelectorAll('input').forEach((inp) => (mine[inp.dataset.c] = inp.value.trim()));
    const rows = this.cats.map((c) => {
      const raw = this.players.map((p) => (p.me ? mine[c] || '' : this._npcAnswer(c)));
      const valid = raw.map((w) => validWord(this.lang, c, this.letter, w));
      const counts = {};
      valid.forEach((v) => { if (v) counts[norm(v)] = (counts[norm(v)] || 0) + 1; });
      const pts = valid.map((v) => (!v ? 0 : counts[norm(v)] > 1 ? 5 : 10));
      pts.forEach((pp, i) => (this.players[i].score += pp));
      return { c, raw, valid, pts };
    });
    const mineRound = rows.reduce((a, r) => a + r.pts[0], 0);
    board.innerHTML = `<div class="abc">
      <div class="abc-top"><div class="abc-letter sm">${this.letter}</div><div class="abc-q">${this.T('results')}</div></div>
      <table class="abc-table"><tr><th></th>${this.players.map((p) => `<th>${p.name}</th>`).join('')}</tr>
      ${rows.map((r) => `<tr><td>${this.T(`cats.${r.c}`)}</td>${r.raw.map((w, i) => `<td class="${r.pts[i] === 10 ? 'ok' : r.pts[i] === 5 ? 'dup' : 'no'}">${w ? w.replace(/[<>&]/g, '') : '—'} <small>${r.pts[i]}</small></td>`).join('')}</tr>`).join('')}
      <tr class="tot"><td>${this.T('total')}</td>${this.players.map((p) => `<td>${p.score}</td>`).join('')}</tr></table>
      <div class="abc-legend">${this.T('legend')}</div>
      <button class="mg-btn big" data-next>${this.round >= this.roundsTotal ? this.T('btn.finish') : this.T('btn.next')}</button></div>`;
    this.game.audio.play(mineRound >= 30 ? 'correct' : 'tick');
    board.querySelector('[data-next]').addEventListener('click', () => this._nextRound());
    if (this.autoplay) setTimeout(() => this._nextRound(), 150);
    this._hud(false);
    for (const p of this.players) if (p.m) p.m.update(0.016, { pose: 'stand' });
  }

  _end() {
    const me = this.players[0];
    const best = Math.max(...this.players.slice(1).map((p) => p.score));
    this.result = me.score > best ? 'win' : 'lose';
    this.finish(this.result);
  }

  update(dt, input) {
    if (this.autoplay && this.phase === 'hands' && !this._apick) { this._apick = true; setTimeout(() => { this._apick = false; this._fingers(2); }, 200); }
    if (this.done) return;
    if (input.pressed.pause && !this.game.ui.modal && this.phase !== 'write') { this.pause(); return; }
    const cam = this.game.cameraCtl.camera;
    cam.position.lerp(new THREE.Vector3(this.c.x, 1.9, this.c.z + 2.4), 1 - Math.exp(-dt * 3));
    cam.lookAt(this.c.x, 0.9, this.c.z - 0.6);
    const pl = this.game.player;
    pl.object.position.set(this.c.x, 0, this.c.z + 0.9); pl.object.rotation.y = Math.PI;
    pl.model.update(dt, { pose: 'sit' });
    for (const p of this.players) if (p.m) p.m.update(dt, { pose: 'sit', talking: this.phase === 'count' });
  }

  _hud() {
    if (!this.hud) return;
    this.top(this.players.map((p) => `<div class="mg-chip ${p.me ? 'me on' : ''}"><b>${p.name}</b><span>${this.T('pts', { n: p.score })}</span></div>`).join(''));
    this.controls({});
  }

  summary() { return { lines: this.players.map((p) => this.T('summaryLine', { name: p.name, n: p.score })) }; }
  teardownMatch() { clearInterval(this._timer); this.clearSpawned(); }
  dispose() { clearInterval(this._timer); super.dispose(); }
}
