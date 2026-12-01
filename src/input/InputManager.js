import { GamepadManager } from './GamepadManager.js';
import { VirtualController } from './VirtualController.js';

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
    this.dragging = false;
    this.touchLook = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
    this.gamepad = new GamepadManager();
    this.virtual = new VirtualController(uiRoot);
    this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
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

    // Mouse: drag to look (works everywhere, incl. iframes); pointer lock if granted.
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return this._touchDown(e);
      this.dragging = true;
      this.lastDevice = 'keyboard';
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return this._touchMove(e);
      if (this.dragging || document.pointerLockElement === canvas) {
        this.mouseDX += e.movementX || 0;
        this.mouseDY += e.movementY || 0;
      }
    });
    const up = (e) => {
      if (e.pointerType === 'touch') return this._touchUp(e);
      this.dragging = false;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // touch-drag anywhere on the 3D view also turns the camera
  _touchDown(e) {
    this.lastDevice = 'touch';
    if (this.touchLook.id !== null) return;
    this.touchLook = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  }
  _touchMove(e) {
    const t = this.touchLook;
    if (e.pointerId !== t.id) return;
    t.dx += e.clientX - t.x; t.dy += e.clientY - t.y;
    t.x = e.clientX; t.y = e.clientY;
  }
  _touchUp(e) { if (e.pointerId === this.touchLook.id) this.touchLook.id = null; }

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
      touch: { interact: '○', inspect: '□', focus: 'L1', inventory: '△', jump: '✕', pause: 'START' },
    };
    return (table[dev] || table.keyboard)[action] || '';
  }
}
