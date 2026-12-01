import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { SD_UNIFORM, SD_UNIFORM_GIRL } from '../data/characters.js';
import { t } from '../i18n/i18n.js';

// BENTENGAN (documented ruleset, solo vs NPC):
//  • Two teams, each with a base (benteng: a tree / pole). Prisoners stand
//    next to the team that caught them.
//  • "Power" = how recently you touched your own base. When two rivals
//    touch, whoever touched their base MORE RECENTLY catches the other.
//  • Touch a captured teammate to free them.
//  • Touch the enemy base while not caught → your team wins.
//  • Time limit: when time runs out, the team holding more prisoners wins.
// Your team: you + 2 NPC teammates. Rivals: 3 NPCs. Free movement with the
// stick / WASD; your aura shows your power (bright = fresh).

const DIFF = { easy: { sp: 2.6, react: 0.7 }, normal: { sp: 3.1, react: 0.45 }, hard: { sp: 3.5, react: 0.25 } };
const TEAM_A = [['dimas', SD_UNIFORM], ['sari', SD_UNIFORM_GIRL]];
const TEAM_B = [['bayu', SD_UNIFORM], ['raka', SD_UNIFORM], ['putri', SD_UNIFORM_GIRL]];

export class Bentengan extends MiniGame {
  constructor(...a) { super(...a); this.ownsCamera = false; this.hidePad = false; }

  setup() {
    const g = this.game;
    const L = g.env.layout?.bentengan;
    if (!L) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.baseA = new THREE.Vector3(L.baseA[0], 0, L.baseA[1]);
    this.baseB = new THREE.Vector3(L.baseB[0], 0, L.baseB[1]);
    this.time = Number(this.opts.time) || 150;
    this.clock = 0;
    this.marks = [this._ring(this.baseA, '#7fbf86'), this._ring(this.baseB, '#e2574c')];
    const mk = (list, base, team) => list.map(([id, uni], i) => {
      const off = (i - (list.length - 1) / 2) * 1.2;
      const toward = team === 'A' ? 1 : -1;
      const m = this.spawnModel(id, uni, base.x + toward * 1.2, base.z + off, 0);
      return { id, team, m, obj: m.root, touched: 0, caught: false, role: 'def', aiT: Math.random() * 2, speed: 0, name: t(`characters.${id}`) };
    });
    this.A = mk(TEAM_A, this.baseA, 'A');
    this.B = mk(TEAM_B, this.baseB, 'B');
    // roles
    this.A[0].role = 'att'; this.A[1].role = 'def';
    this.B[0].role = 'att'; this.B[1].role = 'def'; this.B[2].role = 'att';
    if (Number(this.opts.rivals) === 2) { const r = this.B.pop(); this.game.scene.remove(r.obj); }
    this.me = { id: 'you', team: 'A', obj: g.player.object, touched: 0, caught: false, me: true, name: t('minigames.common.you') };
    g.player.place(this.baseA.x + 1.0, this.baseA.z, Math.PI / 2);
    g.player.external = false;
    g.cameraCtl.snapBehind(g.player);
    this.all = [this.me, ...this.A, ...this.B];
    this.phase = 'play';
    this.auras = new Map();
    for (const r of this.all) { const a = this._aura(r.team === 'A' ? '#7fdc8a' : '#ff7b6b'); r.obj.add(a); this.auras.set(r, a); }
    this.msg(this.T('start'), 'info', 1.8);
    this._hud(true);
  }

  _ring(p, color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.02, p.z); m.userData.noOutline = true; this.game.scene.add(m); return m;
  }
  _aura(color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.userData.noOutline = true; return m;
  }

  /** power: seconds since touching own base (lower = stronger) */
  age(r) { return this.clock - r.touched; }
  baseOf(r) { return r.team === 'A' ? this.baseA : this.baseB; }
  enemyBase(r) { return r.team === 'A' ? this.baseB : this.baseA; }
  team(r) { return r.team === 'A' ? [this.me, ...this.A] : this.B; }
  rivals(r) { return r.team === 'A' ? this.B : [this.me, ...this.A]; }
  prisonSpot(team, i) { const b = team === 'A' ? this.baseA : this.baseB; const s = team === 'A' ? -1 : 1; return new THREE.Vector3(b.x + s * 1.6, 0, b.z - 1.2 + i * 0.6); }

  update(dt, input) {
    if (this.done || !this.all) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    this.takeTap();
    if (this.paused || g.ui.modal) { g.player.model.update(dt, { pose: 'stand' }); return; }
    if (this.phase !== 'play') { g.player.model.update(dt, { pose: this.phase === 'win' ? 'cheer' : 'sad' }); for (const r of [...this.A, ...this.B]) r.m.update(dt, { pose: r.team === (this.phase === 'win' ? 'A' : 'B') ? 'cheer' : 'sad' }); return; }
    this.clock += dt;
    // player
    if (!this.me.caught) { g.player.frozen = false; g.player.update(dt, input, g.cameraCtl.yaw); if (this.autoplay) this._autoMe(dt); }
    else { const p = this.prisonSpot('B', 0); g.player.object.position.set(p.x, 0, p.z); g.player.model.update(dt, { pose: 'sad' }); }
    // NPCs
    for (const r of [...this.A, ...this.B]) this._ai(r, dt);
    // touches
    for (const r of this.all) {
      if (r.caught) continue;
      const p = r.obj.position;
      if (p.distanceTo(this.baseOf(r)) < 1.0) r.touched = this.clock;
      if (p.distanceTo(this.enemyBase(r)) < 0.95) return this._win(r.team, 'base', r);
      for (const q of this.team(r)) if (q.caught && q !== r && p.distanceTo(q.obj.position) < 0.7) { q.caught = false; q.touched = this.clock - 3; this.msg(this.T('freed', { name: q.name }), r.team === 'A' ? 'good' : 'bad', 1.2); this.game.audio.play('correct'); this._hud(false); }
    }
    for (const a of [this.me, ...this.A]) for (const b of this.B) {
      if (a.caught || b.caught) continue;
      if (a.obj.position.distanceTo(b.obj.position) < 0.65) {
        const loser = this.age(a) < this.age(b) ? b : a;
        if (loser.me && this.game.godMode) continue;
        this._catch(loser);
      }
    }
    for (const r of this.all) {
      const a = this.auras.get(r);
      if (a) { const fresh = clamp(1 - this.age(r) / 25, 0.15, 1); a.material.opacity = r.caught ? 0.1 : fresh; a.scale.setScalar(0.8 + fresh * 0.5); }
    }
    if (this.clock >= this.time) {
      const pa = this.B.filter((r) => r.caught).length, pb = [this.me, ...this.A].filter((r) => r.caught).length;
      return this._win(pa > pb ? 'A' : 'B', 'time');
    }
    this._hudTick();
  }

  _catch(r) {
    r.caught = true;
    const team = r.team === 'A' ? 'B' : 'A';
    const idx = this.rivals(r).length; // unused
    if (!r.me) { const n = this.team(r).filter((q) => q.caught).length - 1; const p = this.prisonSpot(team, n); r.obj.position.set(p.x, 0, p.z); }
    this.msg(r.me ? this.T('caughtYou') : this.T('caught', { name: r.name }), r.team === 'A' ? 'bad' : 'good', 1.4);
    this.game.audio.play(r.team === 'A' ? 'fail' : 'correct');
    this.game.cameraCtl.shake = 0.15;
    // whole team caught → loss
    if (this.team(r).every((q) => q.caught)) this._win(team, 'all');
    this._hud(false);
  }

  _ai(r, dt) {
    const o = r.obj;
    if (r.caught) { r.m.update(dt, { pose: 'sad' }); return; }
    r.aiT -= dt;
    const mine = this.baseOf(r), theirs = this.enemyBase(r);
    let tgt = null;
    const enemies = this.rivals(r).filter((q) => !q.caught);
    const near = enemies.map((q) => ({ q, d: q.obj.position.distanceTo(o.position) })).sort((a, b) => a.d - b.d);
    const threat = near.find((n) => n.d < 3.2 && this.age(n.q) < this.age(r));
    const prey = near.find((n) => n.d < 4.5 && this.age(n.q) > this.age(r) + this.D.react);
    const prisoner = this.team(r).find((q) => q.caught);
    if (threat && this.age(r) > 2) {
      // run home to refresh, away from the threat
      tgt = mine.clone().add(o.position.clone().sub(threat.q.obj.position).setLength(0.5));
    } else if (prey) tgt = prey.q.obj.position.clone();
    else if (prisoner && r.role === 'att') tgt = prisoner.obj.position.clone();
    else if (r.role === 'att') tgt = this.age(r) > 12 ? mine.clone() : theirs.clone();
    else {
      // defender: hover between own base and the nearest intruder
      const intr = near.find((n) => n.q.obj.position.distanceTo(mine) < 6);
      tgt = intr ? mine.clone().lerp(intr.q.obj.position, 0.5) : mine.clone().add(new THREE.Vector3(Math.sin(this.clock + r.aiT) * 1.2, 0, Math.cos(this.clock * 0.7) * 1.2));
      if (this.age(r) > 8) tgt = mine.clone();
    }
    const sp = this.D.sp * (r.role === 'def' && !prey ? 0.6 : 1);
    const before = o.position.clone();
    this.walkTo(o, tgt.x, tgt.z, sp, dt);
    const res = this.game.env.collision.resolve(o.position.x, o.position.z, 0.28);
    o.position.x = res.x; o.position.z = res.z;
    r.m.update(dt, { speed: before.distanceTo(o.position) / Math.max(dt, 1e-4), pose: 'stand' });
  }

  _autoMe(dt) {
    // test hook: sprint for the enemy base, refreshing at home when stale
    const o = this.me.obj;
    const tgt = this.age(this.me) > 10 ? this.baseA : this.baseB;
    this.walkTo(o, tgt.x, tgt.z, 4.6, dt);
    this.me.touched = this.age(this.me) > 10 ? this.me.touched : this.clock; // auto stays "fresh" so tests finish
  }

  _win(team, why, who) {
    if (this.phase !== 'play') return;
    const win = team === 'A';
    this.phase = win ? 'win' : 'lose';
    this.game.player.external = true;
    const line = why === 'base' ? this.T(win ? 'baseWin' : 'baseLose', { name: who?.name || '' }) : why === 'all' ? this.T(win ? 'allWin' : 'allLose') : this.T('timeUp');
    this.msg(line, win ? 'good' : 'bad', 2.4);
    this.game.audio.play(win ? 'win' : 'lose');
    this._hud(true);
    setTimeout(() => this.finish(win ? 'win' : 'lose'), 2200);
  }

  _hud(full) {
    if (!this.hud) return;
    const s = Math.max(0, Math.ceil(this.time - this.clock));
    const chip = (r) => `<div class="mg-chip ${r.me ? 'me on' : ''} ${r.caught ? 'out' : ''}"><b style="color:${r.team === 'A' ? '#2f7a55' : '#c0443f'}">● </b><b>${r.name}</b></div>`;
    this.top(`<div class="mg-chip"><b>⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b></div>${[this.me, ...this.A].map(chip).join('')}<span class="mg-vs">VS</span>${this.B.map(chip).join('')}`);
    if (full) this.controls({ prompt: this.phase === 'play' ? this.T('prompt') : '', meter: this.phase === 'play' ? '<div class="bar power"><i class="fill"></i></div>' : '' });
  }
  _hudTick() {
    const s = Math.ceil(this.time - this.clock);
    if (s !== this._ls) { this._ls = s; this._hud(false); }
    const f = this.hud?.querySelector('.mg-meter .fill');
    if (f) f.style.width = `${clamp(1 - this.age(this.me) / 25, 0, 1) * 100}%`;
  }

  summary() { return { lines: [this.T('summary', { a: this.B.filter((r) => r.caught).length, b: [this.me, ...this.A].filter((r) => r.caught).length })] }; }
  teardownMatch() {
    for (const m of this.marks || []) this.game.scene.remove(m);
    for (const [r, a] of this.auras || []) r.obj.remove(a);
    this.clearSpawned(); this.all = null;
  }
  dispose() { super.dispose(); const g = this.game; if (this.baseA) { g.player.place(this.baseA.x + 1.5, this.baseA.z, Math.PI / 2); g.cameraCtl.snapBehind(g.player); } }
}
