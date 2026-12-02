import { t, glyphify } from '../i18n/i18n.js';
import { CharacterModel } from '../player/CharacterModel.js';
import { CHARACTERS } from '../data/characters.js';

// Base class for every mini-game. A mini-game:
//   - is created with (game, def, options) — options come from the
//     auto-generated setup screen (def.options schema in registry.js)
//   - start() resolves 'win' | 'lose' | 'quit'
//   - update(dt, input) is called every frame while active
//   - restart(), forceResult(r), abort(), pause() power the dev tools
//     and the in-game pause menu.
// Mini-games own the camera while they run (ownsCamera = true).

export class MiniGame {
  constructor(game, def, options) {
    this.game = game;
    this.def = def;
    this.opts = options;
    this.ownsCamera = true;
    this.hidePad = true;
    this.paused = false;
    this.done = false;
    this.hud = null;
  }

  T(key, vars) { return t(`minigames.${this.def.id}.${key}`, vars); }

  start() {
    this.done = false;
    this.game.player.external = true;
    this.hud = this.game.ui.mgHud(this.def.id);
    this.setup();
    return new Promise((resolve) => { this._resolve = resolve; });
  }

  /** Build/reset the match. Subclasses override. */
  setup() {}

  update() {}

  restart() {
    if (this.done) return;
    this.teardownMatch?.();
    this.setup();
    this.game.ui.toast(t('minigames.common.restarted'), 'hint');
  }

  finish(result) {
    if (this.done) return;
    this.done = true;
    this.paused = false;
    this.game.audio.play(result === 'win' ? 'win' : result === 'lose' ? 'lose' : 'back');
    const r = this._resolve; this._resolve = null;
    r?.(result);
  }

  forceResult(result) { this.finish(result); }
  abort() { this.finish('quit'); this.dispose(); }

  async pause() {
    if (this.paused || this.done) return;
    this.paused = true;
    const a = await this.game.ui.minigamePause(this.def);
    this.paused = false;
    if (a === 'restart') this.restart();
    else if (a === 'quit') this.finish('quit');
  }

  summary() { return null; }

  // ── shared helpers for newer mini-games ─────────────────────
  /** Primary-action press from keyboard / pad / on-screen ✕ button. */
  pressed(input, tap = 'go') { return !!(input.pressed.jump || input.pressed.interact || this._tapNow === tap); }

  /** Read and clear the on-screen button tapped this frame. */
  takeTap() { this._tapNow = this.tap || null; this.tap = null; return this._tapNow; }

  /** Horizontal / vertical input combining stick, keys and on-screen holds. */
  axis(input) {
    const h = this.hold || {};
    return { x: input.move.x + (h.left ? -1 : 0) + (h.right ? 1 : 0), y: input.move.y + (h.up ? 1 : 0) + (h.down ? -1 : 0) };
  }

  msg(text, kind = 'info', sec = 1.5) {
    const el = this.hud?.querySelector('.mg-msg'); if (!el) return;
    el.textContent = text; el.className = `mg-msg show ${kind}`;
    clearTimeout(this._msgTimer); this._msgTimer = setTimeout(() => { if (el) el.className = 'mg-msg'; }, sec * 1000);
  }

  /** Top bar: title + chips HTML. */
  top(chips, extra = '') {
    const el = this.hud?.querySelector('.mg-top'); if (!el) return;
    el.innerHTML = `<div class="mg-title">${this.T('name')}${extra}</div><div class="mg-chips">${chips}</div>`;
  }

  /** Bottom area: prompt text, meter HTML and on-screen buttons. Buttons use
   *  data-tap="id" (one-shot) or data-hold="left|right|up|down" (held). */
  controls({ prompt = '', meter = '', buttons = '' } = {}) {
    if (!this.hud) return;
    this.hud.querySelector('.mg-prompt').innerHTML = glyphify(prompt);
    this.hud.querySelector('.mg-meter').innerHTML = meter;
    const btns = this.hud.querySelector('.mg-btns');
    btns.innerHTML = glyphify(buttons);
    this.hold = this.hold || {};
    for (const k of Object.keys(this.hold)) this.hold[k] = false;
    btns.querySelectorAll('[data-tap]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.tap = b.dataset.tap; }));
    btns.querySelectorAll('[data-hold]').forEach((b) => {
      const k = b.dataset.hold;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.hold[k] = true; });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { this.hold[k] = false; });
    });
  }

  /** Take an NPC over for the match; it returns home on teardown. */
  borrow(id) {
    const n = this.game.npcs.find((q) => q.id === id);
    if (!n) return null;
    this._borrowed = this._borrowed || [];
    if (!this._borrowed.includes(n)) {
      n._mgHome = n.object.position.clone(); n._mgYaw = n.object.rotation.y;
      this._borrowed.push(n);
    }
    n.external = true; n.drive = { pose: 'stand', speed: 0 };
    return n;
  }

  /** Spawn a temporary character (removed on teardown). Returns its CharacterModel; root = .root */
  spawnModel(charId, lookOverride = {}, x = 0, z = 0, yaw = 0) {
    const look = { ...(CHARACTERS[charId]?.look || {}), ...lookOverride };
    const m = new CharacterModel(look);
    m.root.position.set(x, 0, z); m.root.rotation.y = yaw;
    m.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.game.scene.add(m.root);
    (this._spawned = this._spawned || []).push(m);
    m.charId = charId;
    return m;
  }
  clearSpawned() { for (const m of this._spawned || []) m.root.parent?.remove(m.root); this._spawned = []; }

  /** Move bystander NPCs out of a play area so they watch from the edge. */
  clearArea(cx, cz, r) {
    for (const n of this.game.npcs) {
      if ((this._borrowed || []).includes(n)) continue;
      const p = n.object.position;
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      this.borrow(n.id);
      const a = d > 0.01 ? Math.atan2(dz, dx) : Math.random() * Math.PI * 2;
      n.setPosition(cx + Math.cos(a) * (r + 0.4), cz + Math.sin(a) * (r + 0.4));
      this.faceTo(n.object, cx, cz);
      n.drive = { pose: n.def.pose === 'sit' ? 'sit' : 'stand', speed: 0 };
    }
  }

  returnBorrowed() {
    for (const n of this._borrowed || []) {
      n.external = false; n.drive = { pose: 'stand', speed: 0 };
      n.object.position.y = 0;
      n.setPosition(n._mgHome.x, n._mgHome.z); n.object.rotation.y = n._mgYaw;
    }
    this._borrowed = [];
  }

  /** Step an object toward (x,z). Returns true when it has arrived. */
  walkTo(obj, x, z, speed, dt, drive) {
    const p = obj.position;
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.06) { if (drive) drive.speed = 0; return true; }
    const yaw = Math.atan2(dx, dz);
    let dy = yaw - obj.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    obj.rotation.y += dy * Math.min(1, dt * 8);
    const step = Math.min(d, speed * dt);
    p.x += dx / d * step; p.z += dz / d * step;
    if (drive) drive.speed = speed;
    return false;
  }

  faceTo(obj, x, z, dt = 1) {
    const yaw = Math.atan2(x - obj.position.x, z - obj.position.z);
    let dy = yaw - obj.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    obj.rotation.y += dy * Math.min(1, dt * 6);
  }

  dispose() {
    clearTimeout(this._msgTimer);
    this.clearSpawned();
    this.returnBorrowed();
    this.hud?.remove();
    this.hud = null;
    this.teardownMatch?.();
    this.game.player.external = false;
  }
}

// ── small shared helpers ─────────────────────────────────────
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (k) => 1 - Math.pow(1 - k, 3);
export function tween(seconds, fn) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / (seconds * 1000));
      fn(k);
      if (k < 1) requestAnimationFrame(step); else resolve();
    };
    step();
  });
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
