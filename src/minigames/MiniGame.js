import { t } from '../i18n/i18n.js';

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

  dispose() {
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
