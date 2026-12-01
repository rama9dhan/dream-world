// Standard-mapping browser gamepads (DualShock / Xbox / generic).
// Button indices follow the W3C "standard" layout.
const MAP = {
  jump: 0,      // Cross / A
  interact: 1,  // Circle / B
  inspect: 2,   // Square / X
  inventory: 3, // Triangle / Y
  focus: 4,     // L1 / LB
  run: 5,       // R1 / RB (hold)
  run2: 10,     // L3
  select: 8,
  pause: 9,     // Start
  up: 12, down: 13, left: 14, right: 15,
};

const DEAD = 0.16;

function dz(v) {
  const a = Math.abs(v);
  if (a < DEAD) return 0;
  return Math.sign(v) * (a - DEAD) / (1 - DEAD);
}

export class GamepadManager {
  constructor() {
    this.connected = false;
    this.prev = {};
    this.state = { moveX: 0, moveY: 0, lookX: 0, lookY: 0, buttons: {} };
    window.addEventListener('gamepadconnected', () => (this.connected = true));
    window.addEventListener('gamepaddisconnected', () => (this.connected = !!this._pad()));
  }

  _pad() {
    if (!navigator.getGamepads) return null;
    for (const p of navigator.getGamepads()) if (p && p.connected) return p;
    return null;
  }

  poll() {
    const s = this.state;
    s.moveX = s.moveY = s.lookX = s.lookY = 0;
    s.buttons = {};
    const p = this._pad();
    this.connected = !!p;
    if (!p) return s;
    s.moveX = dz(p.axes[0] || 0);
    s.moveY = dz(p.axes[1] || 0);
    s.lookX = dz(p.axes[2] || 0);
    s.lookY = dz(p.axes[3] || 0);
    for (const [name, idx] of Object.entries(MAP)) {
      const b = p.buttons[idx];
      s.buttons[name] = !!(b && (b.pressed || b.value > 0.5));
    }
    s.buttons.run = s.buttons.run || s.buttons.run2;
    return s;
  }
}
