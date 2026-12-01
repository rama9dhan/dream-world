// Touch "DualShock" overlay: two analog sticks, face buttons, L1, START.
// Semi-transparent, hideable, only auto-shown on touch devices.

const GLYPH = {
  triangle: '<svg viewBox="0 0 24 24"><path d="M12 5 L19.5 18 H4.5 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  circle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.8" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  cross: '<svg viewBox="0 0 24 24"><path d="M6.5 6.5 L17.5 17.5 M17.5 6.5 L6.5 17.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  square: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" rx="1"/></svg>',
};

class Stick {
  constructor(el) {
    this.el = el;
    this.knob = el.querySelector('.vc-knob');
    this.id = null;
    this.x = 0; this.y = 0;
    el.addEventListener('pointerdown', (e) => this._down(e));
    el.addEventListener('pointermove', (e) => this._move(e));
    el.addEventListener('pointerup', (e) => this._up(e));
    el.addEventListener('pointercancel', (e) => this._up(e));
  }
  _down(e) {
    if (this.id !== null) return;
    this.id = e.pointerId;
    this.el.setPointerCapture(e.pointerId);
    const r = this.el.getBoundingClientRect();
    this.cx = r.left + r.width / 2; this.cy = r.top + r.height / 2;
    this.rad = r.width * 0.36;
    this.el.classList.add('active');
    this._move(e);
    e.preventDefault();
  }
  _move(e) {
    if (e.pointerId !== this.id) return;
    let dx = (e.clientX - this.cx) / this.rad;
    let dy = (e.clientY - this.cy) / this.rad;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    this.x = dx; this.y = dy;
    this.knob.style.transform = `translate(${dx * this.rad}px, ${dy * this.rad}px)`;
  }
  _up(e) {
    if (e.pointerId !== this.id) return;
    this.id = null; this.x = 0; this.y = 0;
    this.knob.style.transform = '';
    this.el.classList.remove('active');
  }
}

const LAYOUT_KEY = 'dreamworld.padlayout.v1';
function defaultLayout() { return { opacity: 0.85, groups: {} }; }
function loadLayout() {
  try { const v = JSON.parse(localStorage.getItem(LAYOUT_KEY)); if (v && v.groups) return v; } catch { /* ignore */ }
  return defaultLayout();
}
function saveLayout(l) { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(l)); } catch { /* ignore */ } }

export class VirtualController {
  constructor(root) {
    this.buttons = {};
    this.taps = {}; // latched so a very quick tap still lasts one frame
    this.lookDX = 0; this.lookDY = 0;
    this.el = document.createElement('div');
    this.el.className = 'vc';
    this.el.innerHTML = `
      <button class="vc-shoulder vc-l1" data-b="focus"><span>L1</span><small>FOCUS</small></button>
      <div class="vc-center">
        <button class="vc-pill" data-b="inventory-alt" aria-label="Select">SELECT</button>
        <button class="vc-pill" data-b="pause" aria-label="Start">START</button>
      </div>
      <div class="vc-stick vc-left"><div class="vc-ring"></div><div class="vc-knob"></div></div>
      <div class="vc-right">
        <div class="vc-face">
          <button class="vc-btn vc-tri" data-b="inventory" aria-label="Inventory">${GLYPH.triangle}</button>
          <button class="vc-btn vc-cir" data-b="interact" aria-label="Interact">${GLYPH.circle}</button>
          <button class="vc-btn vc-crs" data-b="jump" aria-label="Jump">${GLYPH.cross}</button>
          <button class="vc-btn vc-sqr" data-b="inspect" aria-label="Inspect">${GLYPH.square}</button>
        </div>
        <div class="vc-stick vc-rstick"><div class="vc-ring"></div><div class="vc-knob"></div></div>
      </div>`;
    root.appendChild(this.el);
    this.groups = {
      left: this.el.querySelector('.vc-left'),
      right: this.el.querySelector('.vc-right'),
      l1: this.el.querySelector('.vc-shoulder'),
      center: this.el.querySelector('.vc-center'),
    };
    this.layout = loadLayout();
    this.applyLayout();
    this.left = new Stick(this.el.querySelector('.vc-left'));
    this.right = new Stick(this.el.querySelector('.vc-rstick'));

    this.el.querySelectorAll('[data-b]').forEach((b) => {
      const name = b.dataset.b === 'inventory-alt' ? 'inventory' : b.dataset.b;
      const on = (e) => { e.preventDefault(); this.buttons[name] = true; this.taps[name] = true; b.classList.add('down'); };
      const off = () => { this.buttons[name] = false; b.classList.remove('down'); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    });
    this.visible = false;
  }

  // ── adjustable layout (position, size, opacity) ─────────────
  applyLayout() {
    const L = this.layout;
    this.el.style.setProperty('--vc-opacity', L.opacity);
    for (const [k, el] of Object.entries(this.groups)) {
      const g = L.groups[k];
      if (g && g.x != null) {
        el.style.left = `${g.x * 100}%`; el.style.top = `${g.y * 100}%`;
        el.style.right = 'auto'; el.style.bottom = 'auto';
        el.style.transform = `translate(-50%, -50%) scale(${g.scale || 1})`;
      } else {
        el.style.left = el.style.top = el.style.right = el.style.bottom = '';
        el.style.transform = g && g.scale && g.scale !== 1 ? `scale(${g.scale})` : '';
      }
      el.style.transformOrigin = 'center';
    }
  }

  resetLayout() { this.layout = defaultLayout(); saveLayout(this.layout); this.applyLayout(); }

  /**
   * Interactive editor: drag any part of the controller, pick a part to
   * resize it, set the overall opacity. Resolves when the player taps Done.
   * `labels` are already-translated strings from the UI.
   */
  edit(labels) {
    return new Promise((resolve) => {
      const wasVisible = this.visible;
      this.visible = true;
      this.editing = true;
      this.el.classList.add('editing');
      let sel = 'left';
      const bar = document.createElement('div');
      bar.className = 'vc-editbar';
      const render = () => {
        const g = this.layout.groups[sel] || {};
        bar.innerHTML = `<b>${labels.title}</b><span>${labels.hint}</span>
          <label>${labels.size} <input type="range" min="0.6" max="1.6" step="0.05" value="${g.scale || 1}" data-k="scale"></label>
          <label>${labels.opacity} <input type="range" min="0.2" max="1" step="0.05" value="${this.layout.opacity}" data-k="opacity"></label>
          <div class="vc-editbtns"><button data-a="reset">${labels.reset}</button><button data-a="done" class="pri">${labels.done}</button></div>`;
        bar.querySelector('[data-k="scale"]').addEventListener('input', (e) => {
          const g = (this.layout.groups[sel] = this.layout.groups[sel] || {});
          if (g.x == null) { const r = this.groups[sel].getBoundingClientRect(); g.x = (r.left + r.width / 2) / innerWidth; g.y = (r.top + r.height / 2) / innerHeight; }
          g.scale = Number(e.target.value); this.applyLayout();
        });
        bar.querySelector('[data-k="opacity"]').addEventListener('input', (e) => { this.layout.opacity = Number(e.target.value); this.applyLayout(); });
        bar.querySelector('[data-a="reset"]').addEventListener('click', () => { this.layout = defaultLayout(); this.applyLayout(); render(); });
        bar.querySelector('[data-a="done"]').addEventListener('click', finish);
        for (const [k, el] of Object.entries(this.groups)) el.classList.toggle('vc-sel', k === sel);
      };
      const drags = [];
      for (const [k, el] of Object.entries(this.groups)) {
        const down = (e) => {
          e.preventDefault(); e.stopPropagation();
          sel = k; render();
          const r = el.getBoundingClientRect();
          const off = { x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2) };
          const move = (ev) => {
            const g = (this.layout.groups[k] = this.layout.groups[k] || { scale: 1 });
            g.x = Math.min(0.97, Math.max(0.03, (ev.clientX - off.x) / innerWidth));
            g.y = Math.min(0.97, Math.max(0.03, (ev.clientY - off.y) / innerHeight));
            this.applyLayout();
          };
          const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
          window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
        };
        el.addEventListener('pointerdown', down, true);
        drags.push([el, down]);
      }
      const finish = () => {
        drags.forEach(([el, fn]) => el.removeEventListener('pointerdown', fn, true));
        for (const el of Object.values(this.groups)) el.classList.remove('vc-sel');
        bar.remove();
        this.editing = false;
        this.el.classList.remove('editing');
        saveLayout(this.layout);
        this.visible = wasVisible;
        resolve();
      };
      document.body.appendChild(bar);
      render();
    });
  }

  set visible(v) {
    this._visible = v;
    this.el.classList.toggle('hidden', !v);
    if (!v) { this.left._up({ pointerId: this.left.id }); this.right._up({ pointerId: this.right.id }); this.buttons = {}; }
  }
  get visible() { return this._visible; }

  read() {
    if (this.editing) return { moveX: 0, moveY: 0, lookX: 0, lookY: 0, buttons: {} };
    const out = this._read();
    this.taps = {};
    return out;
  }

  _read() {
    return {
      moveX: this.left.x, moveY: this.left.y,
      // right stick → continuous camera turn; magnitude past 0.9 = full speed
      lookX: this.right.x, lookY: this.right.y,
      run: Math.hypot(this.left.x, this.left.y) > 0.92,
      buttons: { ...this.taps, ...Object.fromEntries(Object.entries(this.buttons).filter(([, v]) => v)) },
    };
  }
}
