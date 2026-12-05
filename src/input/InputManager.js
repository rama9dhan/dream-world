import { GamepadManager } from './GamepadManager.js';
import { VirtualController } from './VirtualController.js';
import { setGlyphMap } from '../i18n/i18n.js';

// Merges keyboard + mouse, physical gamepad and the touch controller into one
// per-frame state. Gameplay reads `move`, `look`, `held` and `pressed`.

const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyE: 'interact',
  KeyQ: 'inspect', KeyF: 'focus', Tab: 'inventory', KeyI: 'inventory',
  Escape: 'pause', KeyP: 'pause', Enter: 'confirm', Backspace: 'back',
};

const ACTIONS = ['jump', 'interact', 'inspect', 'inventory', 'focus', 'pause', 'run',
  'up', 'down', 'left', 'right', 'confirm', 'back'];

export class InputManager {
  constructor(canvas, uiRoot, settings) {
    this.canvas = canvas;
    this.settings = settings;
    this.keys = {};
    this.keyTaps = {};
    this.mouseDX = 0; this.mouseDY = 0;
    this.touchLook = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
    this.gamepad = new GamepadManager();
    this.virtual = new VirtualController(uiRoot);
    this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this._device = null;
    this.lastDevice = this.isTouch ? 'touch' : 'keyboard';
    this.prevHeld = {};
    this.held = {}; this.pressed = {};
    this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 };
    this.enabled = true;
    this._padNav = { x: 0, y: 0 };

    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Tab') e.preventDefault();
      if (e.code === 'Space' && e.target === document.body) e.preventDefault();
      this.keys[e.code] = true;
      this.keyTaps[e.code] = true;
      this.lastDevice = 'keyboard';
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = {}; });

    // Pointer surface (canvas): one finger / left mouse = look (or a game gesture),
    // two fingers = pinch-zoom + orbit, right mouse = orbit, wheel = zoom.
    this.pointers = new Map();
    this.pinchDist = 0; this.pinchCX = 0; this.pinchCY = 0;
    this.zoomDelta = 0; this._zoomAcc = 0;
    this.gestureOwner = false;          // set by a mini-game that reads one-finger swipes itself
    this.cameraMode = false;            // HUD toggle: one finger orbits even when a game owns gestures
    this.gesture = { down: false, x: 0, y: 0, sx: 0, sy: 0, dx: 0, dy: 0, moved: false, tap: false, release: null, t0: 0 };
    this.hover = { x: 0, y: 0, valid: false };
    this.downs = []; this._downs = [];
    this._gTap = false; this._gRelease = null; this._samples = [];
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => this._pDown(e));
    canvas.addEventListener('pointermove', (e) => this._pMove(e));
    canvas.addEventListener('pointerup', (e) => this._pUp(e));
    canvas.addEventListener('pointercancel', (e) => this._pUp(e, true));
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this._zoomAcc += -Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 100) * 0.09; }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get lastDevice() { return this._device; }
  set lastDevice(d) {
    if (d === this._device) return;
    this._device = d;
    setGlyphMap(d === 'touch' ? { '✕': 'B', '○': 'A', '△': '', '□': '' } : null);
  }

  get _oneFingerOrbits() { return !this.gestureOwner || this.cameraMode; }

  _pDown(e) {
    this.lastDevice = e.pointerType === 'mouse' ? 'keyboard' : 'touch';
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const p = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), moved: false, right: e.pointerType === 'mouse' && (e.button === 2 || e.button === 1), type: e.pointerType };
    // mini-games that own one-finger drags still get a free-look strip: dragging the top of the screen orbits
    if (this.gestureOwner && !this.cameraMode && !p.right && e.clientY < innerHeight * 0.3) p.orbit = true;
    this.pointers.set(e.pointerId, p);
    this._downs.push({ x: e.clientX, y: e.clientY, type: e.pointerType });
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y); this.pinchCX = (a.x + b.x) / 2; this.pinchCY = (a.y + b.y) / 2;
      a.moved = b.moved = true;
      if (this.gesture.down) { this.gesture.down = false; this._gRelease = null; } // two fingers cancel a swipe
    } else if (this.pointers.size === 1 && !p.right && !p.orbit) {
      Object.assign(this.gesture, { down: true, x: p.x, y: p.y, sx: p.x, sy: p.y, dx: 0, dy: 0, moved: false, t0: p.t0 });
      this._samples = [{ x: p.x, y: p.y, t: p.t0 }];
    }
  }

  _pMove(e) {
    this.hover.x = e.clientX; this.hover.y = e.clientY; this.hover.valid = e.pointerType === 'mouse';
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      this._zoomAcc += (d - this.pinchDist) * 0.0042;
      const pk = this.gestureOwner ? 1.1 : 0.5;
      this.touchLook.dx += (cx - this.pinchCX) * pk; this.touchLook.dy += (cy - this.pinchCY) * pk;
      this.pinchDist = d; this.pinchCX = cx; this.pinchCY = cy;
      return;
    }
    if (!p.moved && Math.hypot(p.x - p.sx, p.y - p.sy) > 9) p.moved = true;
    if (p.right) { this.mouseDX += e.movementX || dx; this.mouseDY += e.movementY || dy; return; }
    const g = this.gesture;
    if (g.down) {
      g.x = p.x; g.y = p.y; g.moved = p.moved; g.dx = p.x - g.sx; g.dy = p.y - g.sy;
      const now = performance.now(); this._samples.push({ x: p.x, y: p.y, t: now });
      while (this._samples.length > 2 && now - this._samples[0].t > 140) this._samples.shift();
    }
    if (p.moved && (p.orbit || this._oneFingerOrbits)) {
      if (p.type === 'mouse') { this.mouseDX += e.movementX || dx; this.mouseDY += e.movementY || dy; }
      else { const k = p.orbit ? 1.4 : 1; this.touchLook.dx += dx * k; this.touchLook.dy += dy * k; }
    }
  }

  _pUp(e, cancel = false) {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (!p) return;
    if (this.pointers.size < 2) this.pinchDist = 0;
    const g = this.gesture;
    if (g.down && !p.right && this.pointers.size === 0 && !(p.moved && this.pointers.size)) {
      g.down = false;
      if (!cancel) {
        const now = performance.now(), dt = now - p.t0;
        const first = this._samples[0] || { x: p.sx, y: p.sy, t: p.t0 }, last = this._samples[this._samples.length - 1] || first;
        const span = Math.max(16, last.t - first.t);
        this._gRelease = { sx: p.sx, sy: p.sy, x: p.x, y: p.y, dt, dist: Math.hypot(p.x - p.sx, p.y - p.sy), vx: (last.x - first.x) / span * 1000, vy: (last.y - first.y) / span * 1000, moved: p.moved };
        if (!p.moved && dt < 450) this._gTap = { x: p.x, y: p.y };
      }
    }
  }

  update(dt) {
    const k = this.keys;
    const kb = {};
    for (const [code, act] of Object.entries(KEYS)) if (k[code] || this.keyTaps[code]) kb[act] = true;
    this.keyTaps = {};
    const gp = this.gamepad.poll();
    const vc = this.virtual.visible ? this.virtual.read() : { moveX: 0, moveY: 0, lookX: 0, lookY: 0, buttons: {} };
    if (gp.moveX || gp.moveY || gp.lookX || gp.lookY || Object.values(gp.buttons).some(Boolean)) this.lastDevice = 'gamepad';
    if (vc.moveX || vc.moveY || Object.values(vc.buttons).some(Boolean)) this.lastDevice = 'touch';

    // movement vector (x: right, y: forward)
    let mx = (kb.right ? 1 : 0) - (kb.left ? 1 : 0);
    let my = (kb.up ? 1 : 0) - (kb.down ? 1 : 0);
    if (mx && my) { mx *= Math.SQRT1_2; my *= Math.SQRT1_2; }
    mx += gp.moveX + vc.moveX;
    my += -gp.moveY - vc.moveY;
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }
    this.move.x = mx; this.move.y = my;

    // camera look in radians this frame
    const sens = this.settings.get('sensitivity');
    const inv = this.settings.get('invertY') ? -1 : 1;
    let lx = this.mouseDX * 0.0042 * sens + (this.touchLook.dx * 0.0065 * sens);
    let ly = this.mouseDY * 0.0036 * sens + (this.touchLook.dy * 0.0055 * sens);
    lx += (gp.lookX * 2.6 + vc.lookX * 2.4) * dt * sens;
    ly += (gp.lookY * 1.8 + vc.lookY * 1.6) * dt * sens;
    this.look.x = lx; this.look.y = ly * inv;
    this.mouseDX = this.mouseDY = 0;
    this.touchLook.dx = this.touchLook.dy = 0;
    this.zoomDelta = this._zoomAcc; this._zoomAcc = 0;
    this.gesture.tap = this._gTap; this.gesture.release = this._gRelease; this._gTap = false; this._gRelease = null;
    this.downs = this._downs; this._downs = [];

    // buttons
    const held = {};
    for (const a of ACTIONS) held[a] = !!(kb[a] || gp.buttons[a] || vc.buttons[a]);
    held.run = held.run || !!vc.run;
    // gamepad UI navigation from d-pad and left stick
    held.up = held.up || gp.buttons.up || gp.moveY < -0.6;
    held.down = held.down || gp.buttons.down || gp.moveY > 0.6;
    held.left = held.left || gp.buttons.left || gp.moveX < -0.6;
    held.right = held.right || gp.buttons.right || gp.moveX > 0.6;
    held.confirm = held.confirm || gp.buttons.jump;
    held.back = held.back || gp.buttons.interact || gp.buttons.inventory;

    const pressed = {};
    for (const a of ACTIONS) pressed[a] = held[a] && !this.prevHeld[a];
    // space/E also confirm in UI
    pressed.uiConfirm = pressed.confirm || (pressed.jump && this.lastDevice === 'keyboard') || (pressed.interact && this.lastDevice === 'keyboard');
    this.prevHeld = held;
    this.held = held;
    this.pressed = pressed;
  }

  // glyph for prompts based on the last device used
  glyph(action) {
    const dev = this.lastDevice;
    const table = {
      keyboard: { interact: 'E', inspect: 'Q', focus: 'F', inventory: 'TAB', jump: 'SPACE', pause: 'ESC' },
      gamepad: { interact: '○', inspect: '□', focus: 'L1', inventory: '△', jump: '✕', pause: 'START' },
      touch: { interact: 'A', inspect: '', focus: 'FOKUS', inventory: '', jump: 'B', pause: 'START' },
    };
    return (table[dev] || table.keyboard)[action] || '';
  }
}
