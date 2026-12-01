import * as THREE from 'three';
import { MiniGame, clamp } from './MiniGame.js';
import { t } from '../i18n/i18n.js';

// PETAK UMPET — hide and seek around the kampung, with the "hong!" rule:
// a hider who reaches the base (the lamp post by the lapangan) before
// being called out is safe.
//
// SEEK (you are "jaga"): count at the base, then find the hiders before
//   time runs out. When you can see a hider (close, or in view with a clear
//   line of sight) press ✕ to call them out. Hiders may sneak for the base
//   when you wander far from it — catch them on the way or they're safe.
//   Round is won if you find more hiders than reach the base.
// HIDE: Dimas counts; pick a hiding place. He searches the usual spots.
//   Reach the base while he's away (✕ near the base = "hong!") or stay
//   hidden until time runs out to win the round. Get spotted and lose the
//   race to the base and you lose the round.
// Matches are 1–3 rounds; majority wins.

const DIFF = {
  easy: { view: 4.4, near: 1.9, sneak: 0.6, seekSpeed: 1.6, seekView: 3.8, bias: 0.15, time: 1.2 },
  normal: { view: 5.4, near: 1.6, sneak: 1.0, seekSpeed: 1.9, seekView: 4.6, bias: 0.35, time: 1.0 },
  hard: { view: 6.4, near: 1.3, sneak: 1.4, seekSpeed: 2.2, seekView: 5.4, bias: 0.6, time: 0.85 },
};
const POOL = ['putri', 'bayu', 'sari', 'raka'];

function labelSprite(text, color = '#25302c', bg = '#fffaf0') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.strokeStyle = '#25302c'; g.lineWidth = 6;
  g.beginPath(); g.roundRect(8, 8, 240, 70, 18); g.fill(); g.stroke();
  g.fillStyle = color; g.font = 'bold 44px "Patrick Hand", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 44);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(0.75, 0.28, 1); s.renderOrder = 10; s.userData.noOutline = true;
  return s;
}

export class PetakUmpet extends MiniGame {
  constructor(...a) { super(...a); this.ownsCamera = false; this.hidePad = false; }

  setup() {
    const g = this.game;
    const L = g.env.layout?.petak;
    if (!L) { g.ui.toast(t('common.errors.minigameWorld'), 'hint'); setTimeout(() => this.finish('quit'), 50); return; }
    this.L = L;
    this.D = DIFF[this.opts.difficulty] || DIFF.normal;
    this.role = this.opts.role === 'hide' ? 'hide' : 'seek';
    this.rounds = Number(this.opts.rounds) || 1;
    this.roundTime = (Number(this.opts.time) || 90) * (this.role === 'hide' ? 0.75 : 1);
    this.base = new THREE.Vector3(L.base[0], 0, L.base[1]);
    this.round = 0; this.won = 0; this.lost = 0;
    this.stats = { found: 0, hong: 0 };
    this.sprites = [];
    this.baseMark = this._ring(this.base, 1.0, '#ffd36b');
    this._newRound();
  }

  _ring(p, r, color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.05, r, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.02, p.z); m.userData.noOutline = true;
    this.game.scene.add(m);
    return m;
  }

  _clearSprites() { for (const s of this.sprites) s.parent?.remove(s); this.sprites = []; }

  _newRound() {
    this.round++;
    this._clearSprites();
    this.returnBorrowed();
    const g = this.game;
    this.timer = this.roundTime * this.D.time;
    this.countT = 0;
    this.phase = 'count';
    this.result = null;
    const spots = [...this.L.spots].sort(() => Math.random() - 0.5);
    if (this.role === 'seek') {
      const n = clamp(Number(this.opts.hiders) || 3, 1, POOL.length);
      this.hiders = POOL.slice(0, n).map((id, i) => {
        const npc = this.borrow(id);
        const spot = spots[i];
        if (npc) { npc.setPosition(this.base.x + (i - n / 2) * 0.6, this.base.z - 1.2); npc.drive = { pose: 'stand', speed: 0 }; }
        return { id, npc, spot, state: 'going', t: 0, sneakAt: 18 + Math.random() * 22 / this.D.sneak, name: t(`characters.${id}`), seen: false, hint: 4 + Math.random() * 5 };
      });
      // player counts at the base, facing the post
      g.player.place(this.base.x + 0.55, this.base.z + 0.3, Math.atan2(-0.55, -0.3));
      g.player.external = true;
      g.cameraCtl.snapBehind(g.player);
    } else {
      this.seeker = this.borrow('dimas');
      if (this.seeker) { this.seeker.setPosition(this.base.x + 0.5, this.base.z + 0.3); this.faceTo(this.seeker.object, this.base.x, this.base.z); this.seeker.drive = { pose: 'cover' }; }
      this.route = this._route(spots);
      this.routeIdx = 0; this.lookT = 0; this.alert = 0;
      g.player.place(this.base.x - 1.6, this.base.z - 1.6, Math.PI);
      g.player.external = false;
      this.leftBase = false;
      g.cameraCtl.snapBehind(g.player);
    }
    this.msg(this.rounds > 1 ? this.T('roundN', { n: this.round }) : this.T(this.role === 'seek' ? 'introSeek' : 'introHide'), 'info', 1.6);
    this._hud(true);
  }

  _route(spots) {
    // seeker visits hiding spots; harder seekers lean toward the player's area later
    return spots.map((s) => ({ x: s.pos[0], z: s.pos[1] }));
  }

  update(dt, input) {
    if (this.done || !this.L) return;
    const g = this.game;
    if (input.pressed.pause && !g.ui.modal) { this.pause(); return; }
    const tap = this.takeTap();
    const frozen = this.paused || g.ui.modal;
    const P = g.player;
    if (frozen) { P.model.update(dt, { pose: 'stand' }); return; }
    let act = input.pressed.interact || input.pressed.jump || tap === 'go';
    if (this.autoplay) act = this._auto(dt) || act;
    if (this.role === 'seek') this._seek(dt, act); else this._hide(dt, act);
    // player movement while free
    if (!P.external) { P.frozen = false; P.update(dt, input, g.cameraCtl.yaw); }
    else P.model.update(dt, { pose: this.phase === 'count' && this.role === 'seek' ? 'cover' : 'stand' });
    this._hudTick();
  }

  // test hook: walk straight to the nearest open hider and call them
  _auto(dt) {
    if (this.role !== 'seek' || this.phase !== 'search') return false;
    const P = this.game.player;
    const open = (this.hiders || []).filter((h) => h.npc && (h.state === 'hidden' || h.state === 'run'));
    if (!open.length) return false;
    const pp = P.object.position;
    open.sort((a, b) => a.npc.object.position.distanceTo(pp) - b.npc.object.position.distanceTo(pp));
    const tgt = open[0].npc.object.position;
    this.walkTo(P.object, tgt.x, tgt.z, 4.2, dt);
    return !!this.target;
  }

  // ── SEEK ────────────────────────────────────────────────────
  _seek(dt, act) {
    const g = this.game, P = g.player;
    if (this.phase === 'count') {
      this.countT += dt;
      const n = Math.min(10, Math.floor(this.countT / 0.45) + 1);
      if (n !== this._lastN) { this._lastN = n; g.audio.play('tick'); this._hud(true); }
      // hiders walk off to their spots meanwhile
      for (const h of this.hiders) this._hiderGo(h, dt, 3.2);
      this.game.renderer.fade = Math.min(0.82, this.countT * 2) * (this.countT > 4.3 ? Math.max(0, (4.6 - this.countT) / 0.3) : 1);
      if (this.countT > 4.6) {
        this.game.renderer.fade = 0;
        for (const h of this.hiders) if (h.npc) { h.npc.setPosition(h.spot.pos[0], h.spot.pos[1]); h.npc.object.rotation.y = h.spot.face ?? 0; h.npc.drive = { pose: 'crouch', poseAmt: 1 }; h.state = 'hidden'; }
        this.phase = 'search';
        P.external = false;
        this.msg(this.T('readyOrNot'), 'good', 1.6);
        g.audio.play('objective');
        this._hud(true);
      }
      return;
    }
    if (this.phase !== 'search') return;
    this.timer -= dt;
    const pp = P.object.position;
    const distBase = Math.hypot(pp.x - this.base.x, pp.z - this.base.z);
    let target = null, bestD = Infinity;
    for (const h of this.hiders) {
      if (!h.npc || h.state === 'found' || h.state === 'safe') continue;
      h.t += dt;
      const np = h.npc.object.position;
      const d = Math.hypot(np.x - pp.x, np.z - pp.z);
      const visible = this._canSee(pp, np, d, this.D.view, true);
      h.seen = visible;
      if (visible && d < bestD) { bestD = d; target = h; }
      if (h.state === 'hidden') {
        // giggle hint now and then when you're close-ish
        h.hint -= dt;
        if (h.hint <= 0) { h.hint = 7 + Math.random() * 6; if (d < 9) this._pop(h.npc, this.T('giggle'), 1.2); }
        // sneak for the base when the seeker is far away and not looking
        if (h.t > h.sneakAt && distBase > 6.5 && !visible) { h.state = 'run'; h.npc.drive = { pose: 'stand', speed: 0 }; }
      } else if (h.state === 'run') {
        const arrived = this.walkTo(h.npc.object, this.base.x + 0.4, this.base.z - 0.6, 3.3 * this.D.sneak ** 0.3, dt, h.npc.drive);
        h.npc.setPosition(h.npc.object.position.x, h.npc.object.position.z);
        if (arrived) { h.state = 'safe'; this.stats.hong++; h.npc.drive = { pose: 'cheer' }; this._pop(h.npc, this.T('hong'), 1.6); this.msg(this.T('hongBy', { name: h.name }), 'bad', 1.4); g.audio.play('fail'); this._hud(true); }
      }
    }
    if (target !== this.target) { this.target = target; this._hud(true); }
    if (act && target) {
      target.state = 'found'; this.stats.found++;
      target.npc.drive = { pose: 'sad' };
      this._pop(target.npc, this.T('foundPop', { name: target.name }), 1.6);
      this.msg(this.T('found', { name: target.name }), 'good', 1.2);
      g.audio.play('correct');
      this.target = null;
      this._hud(true);
      // found kids walk back to the base
      setTimeout(() => { if (!this.done && target.npc) target.state = 'walkBack'; }, 900);
    }
    for (const h of this.hiders) if (h.state === 'walkBack' && h.npc) {
      if (this.walkTo(h.npc.object, this.base.x - 1 + Math.random() * 0.01, this.base.z - 1.4, 1.4, dt, h.npc.drive)) { h.state = 'found'; h.npc.drive = { pose: 'stand' }; }
    }
    const open = this.hiders.filter((h) => h.state === 'hidden' || h.state === 'run');
    if (!open.length || this.timer <= 0) {
      if (this.timer <= 0) for (const h of open) { h.state = 'safe'; this.stats.hong++; }
      const found = this.hiders.filter((h) => h.state === 'found' || h.state === 'walkBack').length;
      const safe = this.hiders.length - found;
      this._endRound(found > safe, this.T('roundSeekSum', { found, safe }));
    }
  }

  _hiderGo(h, dt, speed) {
    if (!h.npc || h.state !== 'going') return;
    const arrived = this.walkTo(h.npc.object, h.spot.pos[0], h.spot.pos[1], speed, dt, h.npc.drive);
    if (arrived) h.state = 'hidden';
  }

  // ── HIDE ────────────────────────────────────────────────────
  _hide(dt, act) {
    const g = this.game, P = g.player, S = this.seeker;
    if (!S) { this._endRound(true, ''); return; }
    const pp = P.object.position, sp = S.object.position;
    const distBase = Math.hypot(pp.x - this.base.x, pp.z - this.base.z);
    if (distBase > 5) this.leftBase = true;
    if (this.phase === 'count') {
      this.countT += dt;
      const n = Math.min(10, Math.floor(this.countT / 0.8) + 1);
      if (this.countT > 8.2 && distBase < 3.5) {
        S.drive = { pose: 'stand' };
        this._pop(S, this.T('spottedPop'), 1.4);
        return this._endRound(false, this.T('roundHideLazy'));
      }
      if (n !== this._lastN) { this._lastN = n; g.audio.play('tick'); this._hud(true); }
      if (this.countT > 8.2) {
        this.phase = 'search'; S.drive = { pose: 'stand', speed: 0 };
        this._pop(S, this.T('comingPop'), 1.6);
        this.msg(this.T('seekerComing'), 'info', 1.4);
        // bias: insert a point near the player into the route
        if (Math.random() < this.D.bias) this.route.splice(1, 0, { x: pp.x + (Math.random() - 0.5) * 3, z: pp.z + (Math.random() - 0.5) * 3 });
        this._hud(true);
      }
      return;
    }
    if (this.phase === 'search') {
      this.timer -= dt;
      const ds = Math.hypot(pp.x - sp.x, pp.z - sp.z);
      const sees = this._seekerSees(S, pp, ds);
      if (sees && !g.godMode) {
        this.phase = 'race'; S.drive = { pose: 'stand' };
        this._pop(S, this.T('spottedPop'), 1.4);
        this.msg(this.T('spotted'), 'bad', 1.6);
        g.audio.play('anomaly');
        this._hud(true);
        return;
      }
      // patrol
      const wp = this.route[this.routeIdx % this.route.length];
      if (this.lookT > 0) {
        this.lookT -= dt;
        S.object.rotation.y += Math.sin(this.lookT * 3) * dt * 2.2;
        S.drive = { pose: 'stand', speed: 0 };
        if (this.lookT <= 0) this.routeIdx++;
      } else if (this.walkTo(S.object, wp.x, wp.z, this.D.seekSpeed, dt, S.drive)) {
        this.lookT = 1.2;
      }
      S.setPosition(sp.x, sp.z);
      if (distBase < 1.15 && act && this.leftBase) return this._hong();
      if (this.timer <= 0) return this._endRound(true, this.T('roundHideTime'));
    } else if (this.phase === 'race') {
      this.walkTo(S.object, this.base.x + 0.4, this.base.z + 0.4, 3.4, dt, S.drive);
      S.setPosition(S.object.position.x, S.object.position.z);
      if (distBase < 1.15 && this.leftBase) return this._hong();
      if (Math.hypot(S.object.position.x - this.base.x - 0.4, S.object.position.z - this.base.z - 0.4) < 0.15) {
        S.drive = { pose: 'cheer' };
        this._pop(S, this.T('baseFirst'), 1.6);
        return this._endRound(false, this.T('roundHideLose'));
      }
    }
  }

  _hong() {
    this.stats.hong++;
    this._pop(this.game.player, this.T('hong'), 1.6, 2.2);
    this.game.audio.play('correct');
    if (this.seeker) this.seeker.drive = { pose: 'sad' };
    this._endRound(true, this.T('roundHideHong'));
  }

  _seekerSees(S, pp, d) {
    if (d < this.D.near * 0.85) return true;
    if (d > this.D.seekView) return false;
    const yaw = S.object.rotation.y;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const dx = (pp.x - S.object.position.x) / d, dz = (pp.z - S.object.position.z) / d;
    if (fx * dx + fz * dz < 0.5) return false;
    return this._clear(S.object.position, pp);
  }

  /** Can the human seeker see this point? Close range always counts; further
   *  away it must be on screen-ish (camera forward) with a clear line. */
  _canSee(pp, np, d, range) {
    if (d < this.D.near) return true;
    if (d > range) return false;
    const cam = this.game.cameraCtl.camera;
    const f = new THREE.Vector3(); cam.getWorldDirection(f);
    const dx = (np.x - cam.position.x), dz = (np.z - cam.position.z), dl = Math.hypot(dx, dz) || 1;
    if ((f.x * dx + f.z * dz) / (Math.hypot(f.x, f.z) * dl) < 0.62) return false;
    return this._clear(pp, np);
  }

  /** Line of sight on the XZ plane against the collision boxes. */
  _clear(a, b) {
    const boxes = this.game.env.collision.boxes;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    const n = Math.ceil(d / 0.2);
    for (let i = 2; i < n - 1; i++) {
      const k = i / n;
      if (d * (1 - k) < 0.32) break; // don't count the hider's own hiding prop edge
      const x = a.x + dx * k, z = a.z + dz * k;
      for (const bx of boxes) {
        if (!bx.enabled || (bx.tag && String(bx.tag).startsWith('npc:'))) continue;
        const lx = (x - bx.x) * bx.cos - (z - bx.z) * bx.sin, lz = (x - bx.x) * bx.sin + (z - bx.z) * bx.cos;
        if (Math.abs(lx) < bx.hx && Math.abs(lz) < bx.hz) return false;
      }
    }
    return true;
  }

  _pop(who, text, sec = 1.4, y = 1.9) {
    const s = labelSprite(text);
    const host = who.object || who;
    s.position.set(0, y, 0);
    host.add(s);
    this.sprites.push(s);
    setTimeout(() => { s.parent?.remove(s); }, sec * 1000);
  }

  _endRound(win, line) {
    if (this.phase === 'roundEnd') return;
    this.phase = 'roundEnd';
    if (win) this.won++; else this.lost++;
    this.game.player.external = true;
    this.msg(`${win ? this.T('roundWin') : this.T('roundLose')} ${line}`, win ? 'good' : 'bad', 2.4);
    this.game.audio.play(win ? 'objective' : 'fail');
    this._hud(true);
    const need = Math.floor(this.rounds / 2) + 1;
    setTimeout(() => {
      if (this.done) return;
      if (this.won >= need) this.finish('win');
      else if (this.lost >= need) this.finish('lose');
      else this._newRound();
    }, 2600);
  }

  // ── HUD ─────────────────────────────────────────────────────
  _hud(full) {
    if (!this.hud) return;
    const mm = Math.max(0, Math.ceil(this.timer));
    const clock = `${Math.floor(mm / 60)}:${String(mm % 60).padStart(2, '0')}`;
    let chips = `<div class="mg-chip me on"><b>⏱ ${clock}</b><span>${this.rounds > 1 ? this.T('roundsChip', { w: this.won, l: this.lost }) : this.T(this.role === 'seek' ? 'roleSeek' : 'roleHide')}</span></div>`;
    if (this.role === 'seek' && this.hiders) {
      chips += this.hiders.map((h) => `<div class="mg-chip ${h.state === 'found' || h.state === 'walkBack' ? 'out' : ''}"><b>${h.name}</b><span>${this.T(`st.${h.state === 'walkBack' ? 'found' : h.state === 'going' ? 'hidden' : h.state}`)}</span></div>`).join('');
    }
    this.top(chips);
    this._clockEl = this.hud.querySelector('.mg-chip.me b');
    if (!full) return;
    const G = this.game.input.glyph('interact');
    if (this.phase === 'count') {
      const n = this._lastN || 1;
      this.controls({ prompt: this.T(this.role === 'seek' ? 'countSeek' : 'countHide', { n }) });
    } else if (this.phase === 'search' && this.role === 'seek') {
      this.controls({
        prompt: this.target ? this.T('promptCall', { key: G, name: this.target.name }) : this.T('promptSeek'),
        buttons: this.target ? `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.call', { name: this.target.name })}</button>` : '',
      });
    } else if (this.role === 'hide' && (this.phase === 'search' || this.phase === 'race')) {
      const near = this._nearBase;
      this.controls({
        prompt: this.phase === 'race' ? this.T('promptRace', { key: G }) : this.T('promptHide', { key: G }),
        buttons: near ? `<button class="mg-btn big" data-tap="go">✕ ${this.T('btn.hong')}</button>` : '',
      });
    } else this.controls({});
  }

  _hudTick() {
    if (!this.hud) return;
    if (this.role === 'hide') {
      const pp = this.game.player.object.position;
      const near = this.leftBase && Math.hypot(pp.x - this.base.x, pp.z - this.base.z) < 1.15;
      if (near !== this._nearBase) { this._nearBase = near; this._hud(true); }
    }
    const s = Math.ceil(this.timer);
    if (s !== this._lastSec) { this._lastSec = s; this._hud(false); }
  }

  summary() {
    return { lines: [this.T('summaryRounds', { w: this.won, l: this.lost }), this.role === 'seek' ? this.T('summarySeek', { found: this.stats.found, hong: this.stats.hong }) : this.T('summaryHide', { hong: this.stats.hong })] };
  }

  forceResult(r) { this.finish(r); }

  teardownMatch() {
    this.game.renderer.fade = 0;
    this._clearSprites();
    if (this.baseMark) { this.game.scene.remove(this.baseMark); this.baseMark = null; }
    this.returnBorrowed();
    this.hiders = null; this.seeker = null;
  }

  dispose() {
    super.dispose();
    const g = this.game;
    if (this.base) { g.player.place(this.base.x - 0.6, this.base.z - 1.0, Math.PI); g.cameraCtl.snapBehind(g.player); }
  }
}
