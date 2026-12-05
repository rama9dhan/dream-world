import * as THREE from 'three';
import { MEMORY_ART } from './memoryArt.js';
import { MEMORIES, ACHIEVEMENTS, getMemory } from '../data/memories.js';
import { ICONS } from './icons.js';
import { thumb } from './thumbs.js';
import { AvatarPreview } from './AvatarPreview.js';
import { AVATAR_OPTIONS, DEFAULT_AVATAR, loadAvatar, saveAvatar, buildLook, applyAvatar } from '../data/avatar.js';
import { t, tr, has, getLang, setLang, LANGUAGES } from '../i18n/i18n.js';
import { EPISODES } from '../data/registry.js';
import { MINIGAMES, defaultOptions } from '../minigames/registry.js';

// All player-facing DOM: HUD, speech bubbles, terminals, documents, menus,
// the Episode Selector, mini-game setup/result screens.
// No hardcoded text: every label comes from t() (locales/*/common|menu|…).
// Every modal is a Promise; closeAll() cancels them (used on level loads).

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class UI {
  constructor(root, game) {
    this.root = root;
    this.game = game;
    this.modal = null;
    this.stack = [];
    this._v = new THREE.Vector3();
    root.insertAdjacentHTML('afterbegin', `
      <div class="hud">
        <div class="hud-obj hidden"><div class="hud-obj-k"></div><div class="hud-obj-t"></div></div>
        <div class="hud-toasts"></div>
        <div class="hud-icons">
          <button class="hud-ic" data-hud="pause">${ICONS.menu}<i class="dot hidden"></i></button>
        </div>
        <div class="hud-icons hud-icons-b">
          <button class="hud-ic" data-hud="sound">${ICONS.sound}</button>
          <button class="hud-ic" data-hud="inventory">${ICONS.bag}</button>
          <button class="hud-ic" data-hud="focus">${ICONS.eye}</button>
          <button class="hud-ic" data-hud="pad">${ICONS.pad}</button>
        </div>
        <div class="hud-loc"></div>
        <div class="hud-stage"></div>
        <div class="hud-prompt hidden"><span class="key"></span><span class="verb"></span></div>
        <div class="hud-bubbles"></div>
        <div class="hud-focus hidden"></div>
        <div class="hud-dev hidden">DEV</div>
      </div>
      <div class="layer-mg"></div>
      <div class="layer-bubble"></div>
      <div class="layer-modal"></div>
      <div class="layer-fade"></div>`);
    this.hud = root.querySelector('.hud');
    this.objEl = root.querySelector('.hud-obj');
    this.toasts = root.querySelector('.hud-toasts');
    this.locEl = root.querySelector('.hud-loc');
    this.stageEl = root.querySelector('.hud-stage');
    this.promptEl = root.querySelector('.hud-prompt');
    this.bubblesEl = root.querySelector('.hud-bubbles');
    this.focusEl = root.querySelector('.hud-focus');
    this.devEl = root.querySelector('.hud-dev');
    this.bubbleLayer = root.querySelector('.layer-bubble');
    this.modalLayer = root.querySelector('.layer-modal');
    this.mgLayer = root.querySelector('.layer-mg');
    this.dot = root.querySelector('.dot');
    root.querySelectorAll('[data-hud]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      game.onHudButton(b.dataset.hud);
    }));
    this.devEl.addEventListener('click', (e) => { e.stopPropagation(); game.dev?.toggle(); });
    this.npcBubbles = new Map();
    this.setHudVisible(false);
    this.onLanguageChanged();
  }

  onLanguageChanged() {
    this.objEl.querySelector('.hud-obj-k').textContent = t('hud.objective');
    this.focusEl.textContent = t('hud.focus');
    const labels = { pause: 'hud.menu', sound: 'hud.sound', inventory: 'hud.inventory', focus: 'hud.focusMode', pad: 'hud.touch' };
    for (const [k, v] of Object.entries(labels)) this.root.querySelector(`[data-hud="${k}"]`).setAttribute('aria-label', t(v));
    this.toasts.innerHTML = '';
    // re-render an open menu so it switches language immediately
    this.modal?.rerender?.();
  }

  setHudVisible(v) { this.hud.classList.toggle('hidden', !v); }
  setDevBadge(on, label) { this.devEl.classList.toggle('hidden', !on); if (label) this.devEl.textContent = label; }
  setSoundIcon(muted) { this.root.querySelector('[data-hud="sound"]').innerHTML = muted ? ICONS.mute : ICONS.sound; }

  project(v3) {
    const cam = this.game.cameraCtl.camera;
    const p = this._v.copy(v3).project(cam);
    const behind = p.z > 1;
    this.game.renderer.lensPoint?.(p);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, visible: !behind && Math.abs(p.x) < 1.15 && Math.abs(p.y) < 1.15 };
  }

  objective(text, isNew) {
    if (!text) { this.objEl.classList.add('hidden'); return; }
    this.objEl.classList.remove('hidden');
    this.objEl.querySelector('.hud-obj-t').textContent = text;
    if (isNew) {
      this.objEl.classList.remove('flash'); void this.objEl.offsetWidth; this.objEl.classList.add('flash');
      this.dot.classList.remove('hidden');
    }
  }
  objectiveDone(text) { if (text) this.toast(`<b>✓</b> ${esc(text.replace(/\s*\(.*\)$/, ''))}`, 'done'); }
  itemToast(item) { if (item) this.toast(`<span class="ti">${ICONS[item.icon] || ''}</span> ${esc(t('hud.received'))} <b>${esc(item.name)}</b>`, 'item'); }

  memoryToast(id) {
    const m = getMemory(id); if (!m) return;
    this.toast(`<span class="ti mem">${MEMORY_ART[m.art] || ''}</span> ${esc(t('memories.new'))} <b>${esc(t(`memories.${id}.title`))}</b>`, 'item memory');
  }
  achievementToast(id) {
    const a = ACHIEVEMENTS.find((x) => x.id === id); if (!a) return;
    this.toast(`<span class="ti mem">${MEMORY_ART[a.icon] || ''}</span> ${esc(t('achievements.unlocked'))} <b>${esc(t(`achievements.${id}.title`))}</b>`, 'done achievement');
  }

  /** Memory Archive + achievements screen (main menu & pause menu). */
  archive() {
    const g = this.game;
    let tab = 'memories', sel = null;
    const html = () => {
      const P = g.progress;
      const eps = EPISODES.map((e) => e.id);
      const mems = MEMORIES.filter((m) => eps.includes(m.episode));
      const got = mems.filter((m) => P.hasMemory(m.id)).length;
      const ach = ACHIEVEMENTS.filter((a) => P.hasAchievement(a.id)).length;
      let body = '';
      if (tab === 'memories') {
        body = `<div class="arc-grid">${eps.map((ep) => {
          const list = mems.filter((m) => m.episode === ep);
          if (!list.length) return '';
          return `<div class="arc-ep"><div class="arc-eph">${esc(t(`episodes.${ep}.short`))} · ${esc(t(`episodes.${ep}.title`))}</div><div class="arc-row">${list.map((m) => {
            const has = P.hasMemory(m.id);
            return `<button class="arc-card ${has ? '' : 'locked'} ${sel === m.id ? 'sel' : ''}" data-nav data-m="${m.id}">${has ? MEMORY_ART[m.art] : MEMORY_ART.locked}<span>${esc(has ? t(`memories.${m.id}.title`) : '???')}</span></button>`;
          }).join('')}</div></div>`;
        }).join('')}</div>
        <div class="arc-detail">${sel && P.hasMemory(sel) ? `<b>${esc(t(`memories.${sel}.title`))}</b><small>${esc(t(`memories.kinds.${getMemory(sel).kind}`))}</small><p>${esc(t(`memories.${sel}.desc`))}</p>` : `<p class="dim">${esc(t('memories.pick'))}</p>`}</div>`;
      } else {
        body = `<div class="arc-ach">${ACHIEVEMENTS.map((a) => {
          const has = P.hasAchievement(a.id);
          return `<div class="arc-a ${has ? '' : 'locked'}">${has ? MEMORY_ART[a.icon] : MEMORY_ART.locked}<div><b>${esc(t(`achievements.${a.id}.title`))}</b><small>${esc(t(`achievements.${a.id}.desc`))}</small></div></div>`;
        }).join('')}</div>`;
      }
      return `<div class="panel wide arc"><div class="panel-h">${esc(t('memories.title'))}</div>
        <div class="arc-tabs"><button class="ebtn ${tab === 'memories' ? 'primary' : ''}" data-nav data-tab="memories">${esc(t('memories.tab'))} ${got}/${mems.length}</button><button class="ebtn ${tab === 'ach' ? 'primary' : ''}" data-nav data-tab="ach">${esc(t('achievements.tab'))} ${ach}/${ACHIEVEMENTS.length}</button></div>
        ${body}
        <button class="btn" data-nav data-a="back">${esc(t('common.back'))}</button></div>`;
    };
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => finish();
      el.querySelector('[data-a]').addEventListener('click', () => finish());
      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; sel = null; m.rerender(); }));
      el.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { sel = b.dataset.m; this.game.audio.play('blip'); m.rerender(); el.querySelector(`[data-m="${sel}"]`)?.focus(); }));
    });
  }

  toast(html, kind = '') {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = html;
    this.toasts.appendChild(el);
    setTimeout(() => el.classList.add('out'), 3200);
    setTimeout(() => el.remove(), 3800);
  }

  location(name) {
    this.locEl.textContent = name;
    this.locEl.classList.remove('show'); void this.locEl.offsetWidth; this.locEl.classList.add('show');
  }

  stageTitle(text) {
    if (!text) return;
    this.stageEl.textContent = text;
    this.stageEl.classList.remove('show'); void this.stageEl.offsetWidth; this.stageEl.classList.add('show');
  }

  levelComplete(levelTitle) {
    const c = document.createElement('div');
    c.className = 'level-card';
    c.innerHTML = `<div class="lk">${esc(t('hud.levelComplete'))}</div><div class="lt">${esc(levelTitle)}</div>`;
    this.hud.appendChild(c);
    setTimeout(() => c.classList.add('out'), 2600);
    setTimeout(() => c.remove(), 3300);
  }

  anomalyCard(label, n, total) {
    const c = document.createElement('div');
    c.className = 'anomaly-card';
    c.innerHTML = `<div class="ak">${esc(t('hud.anomalyNoted'))}  ${n}/${total}</div><div class="at">${esc(label)}</div>`;
    this.hud.appendChild(c);
    setTimeout(() => c.classList.add('out'), 3600);
    setTimeout(() => c.remove(), 4300);
  }

  setFocus(on) { this.focusEl.classList.toggle('hidden', !on); }

  prompt(info, anchor, glyph) {
    if (!info || this.modal) { this.promptEl.classList.add('hidden'); return; }
    const p = this.project(anchor);
    if (!p.visible) { this.promptEl.classList.add('hidden'); return; }
    this.promptEl.classList.remove('hidden');
    this.promptEl.classList.toggle('anom', !!info.anomaly);
    this.promptEl.querySelector('.key').textContent = glyph;
    this.promptEl.querySelector('.verb').textContent = `${info.verb}${info.label ? ' · ' + info.label : ''}`;
    this.promptEl.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
  }

  updateNpcBubbles(npcs, playerPos, hideAll) {
    const seen = new Set();
    for (const npc of npcs) {
      seen.add(npc.id);
      let el = this.npcBubbles.get(npc.id);
      if (!el) {
        el = document.createElement('div'); el.className = 'npc-dots'; el.innerHTML = '<i></i><i></i><i></i>';
        this.bubblesEl.appendChild(el); this.npcBubbles.set(npc.id, el);
      }
      const d = Math.hypot(npc.object.position.x - playerPos.x, npc.object.position.z - playerPos.z);
      const show = !hideAll && !npc.talking && !npc.external && npc.def.interactive !== false && d < 7;
      const p = this.project(npc.anchor);
      el.classList.toggle('hidden', !show || !p.visible);
      if (show && p.visible) el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y - 8)}px)`;
    }
    for (const [id, el] of this.npcBubbles) if (!seen.has(id)) { el.remove(); this.npcBubbles.delete(id); }
  }

  // ── modal plumbing ───────────────────────────────────────────
  _open(type, el, handlers = {}) {
    const m = { type, el, ...handlers, openedAt: performance.now() };
    if (this.modal) this.stack.push(this.modal);
    this.modal = m;
    if (el) this.navRefresh();
    this.promptEl.classList.add('hidden');
    return m;
  }
  _close(m) {
    if (this.modal === m) this.modal = this.stack.pop() || null;
    else this.stack = this.stack.filter((x) => x !== m);
  }

  /** Cancel every open modal (their promises resolve with a "cancel" value). */
  closeAll() {
    this._cancelBubbles = true;
    let guard = 0;
    while (this.modal && guard++ < 20) {
      const m = this.modal;
      if (m.cancel) m.cancel(); else if (m.onBack) m.onBack(); else if (m.advance) { m.force = true; m.advance(); m.advance?.(); }
      if (this.modal === m) { this._close(m); m.el?.remove(); }
    }
    this.stack = [];
    this.modalLayer.innerHTML = '';
    this.bubbleLayer.innerHTML = '';
    this.mgLayer.innerHTML = '';
    setTimeout(() => { this._cancelBubbles = false; }, 0);
  }

  navItems() {
    const el = this.modal?.el;
    if (!el) return [];
    return [...el.querySelectorAll('[data-nav]')].filter((b) => !b.disabled && b.offsetParent !== null);
  }
  navRefresh(prefer) {
    requestAnimationFrame(() => {
      const items = this.navItems();
      const target = prefer && items.includes(prefer) ? prefer : (items.includes(document.activeElement) ? document.activeElement : items[0]);
      if (target && this.game.input.lastDevice !== 'touch') target.focus({ preventScroll: true });
    });
  }
  _move(dx, dy) {
    const items = this.navItems();
    if (!items.length) return;
    const cur = items.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) { items[0].focus(); return; }
    if (cur.type === 'range' && dx) {
      cur.value = Number(cur.value) + dx * Number(cur.step || 0.1);
      cur.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const a = cur.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bestS = Infinity;
    for (const it of items) {
      if (it === cur) continue;
      const b = it.getBoundingClientRect();
      const bx = b.left + b.width / 2 - ax, by = b.top + b.height / 2 - ay;
      const along = bx * dx + by * dy;
      if (along <= 4) continue;
      const across = Math.abs(bx * dy) + Math.abs(by * dx);
      const s = along + across * 2.2;
      if (s < bestS) { bestS = s; best = it; }
    }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView?.({ block: 'nearest' }); this.game.audio.play('blip'); }
  }

  handleInput(input) {
    const m = this.modal;
    if (!m || performance.now() - m.openedAt < 160) return;
    const p = input.pressed;
    if (m.advance) {
      if (p.interact || p.jump || p.confirm || p.inspect) m.advance();
      else if (p.pause || p.back) m.skip ? m.skip() : m.advance();
      return;
    }
    if (m.passive) return;
    if (p.up) this._move(0, -1);
    if (p.down) this._move(0, 1);
    if (p.left) this._move(-1, 0);
    if (p.right) this._move(1, 0);
    if (p.uiConfirm || (p.jump && input.lastDevice === 'gamepad')) {
      const a = document.activeElement;
      if (a && this.navItems().includes(a)) { a.click(); this.game.audio.play('select'); }
    }
    if ((p.back || p.pause || (p.inventory && m.type === 'inventory')) && m.onBack) { this.game.audio.play('back'); m.onBack(); }
  }

  // ── speech ───────────────────────────────────────────────────
  _typeInto(el, text, voice = 'talk') {
    return new Promise((resolve) => {
      let i = 0;
      el.textContent = '';
      const tick = () => {
        i += 1;
        el.textContent = text.slice(0, i);
        if (i % 2 === 0 && voice) this.game.audio.play(voice);
        if (i >= text.length) { resolve(); return; }
        this._typeTimer = setTimeout(tick, 22);
      };
      this._finishType = () => { clearTimeout(this._typeTimer); el.textContent = text; resolve(); };
      tick();
    });
  }

  async _bubbleSequence(lines, resolveAnchor) {
    for (const line of lines) {
      if (this._cancelBubbles) return;
      const b = document.createElement('div');
      b.className = `bubble ${line.who === 'system' ? 'sys' : ''} ${line.who === 'player' ? 'thought' : ''}`;
      b.innerHTML = `${line.name ? `<div class="bn">${esc(line.name)}</div>` : ''}<div class="bt"></div><div class="bnext">▾</div>`;
      this.bubbleLayer.appendChild(b);
      const place = () => {
        if (line.who === 'system') return;
        const a = resolveAnchor(line.who);
        if (!a) { b.classList.add('center'); return; }
        const p = this.project(a);
        const w = b.offsetWidth, h = b.offsetHeight;
        const x = Math.min(innerWidth - w / 2 - 12, Math.max(w / 2 + 12, p.x));
        const y = Math.min(innerHeight - h - 160, Math.max(64 + h, p.y - 14));
        b.style.left = `${x}px`; b.style.top = `${y}px`;
      };
      this._placeBubble = place;
      place();
      let typing = true;
      let m;
      const done = new Promise((resolve) => {
        m = this._open('bubble', null, {
          advance: () => {
            if (typing && !m.force) { this._finishType?.(); return; }
            this._close(m); resolve();
          },
        });
        b.addEventListener('pointerdown', (e) => { e.stopPropagation(); m.advance(); });
      });
      await this._typeInto(b.querySelector('.bt'), line.text, line.who === 'system' ? 'type' : 'talk');
      typing = false;
      b.classList.add('ready');
      if (line.hint === 'focus') this.toast(t('hud.tryFocus', { key: `<span class="kbd">${esc(this.game.input.glyph('focus'))}</span>` }), 'hint');
      await done;
      b.classList.add('out');
      setTimeout(() => b.remove(), 180);
      this._placeBubble = null;
    }
  }

  dialogue(lines, speakers, game) {
    const enriched = lines.map((l) => ({ ...l, name: l.who === 'player' ? t('characters.player') : (speakers[l.who] ? t(speakers[l.who]) : '') }));
    return this._bubbleSequence(enriched, (who) => {
      if (who === 'player') return game.player.position.clone().add(new THREE.Vector3(0, 1.95, 0));
      return game.npcs.find((n) => n.id === who || n.def.character === who)?.anchor;
    });
  }

  thought(text, game) {
    return this._bubbleSequence([{ who: 'player', text }], () => game.player.position.clone().add(new THREE.Vector3(0, 1.95, 0)));
  }

  crt(lines) {
    const arr = Array.isArray(lines) ? lines : String(lines).split('\n');
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'modal crt';
      el.innerHTML = `<div class="crt-screen"><div class="crt-text"></div><div class="crt-cursor">█</div><div class="crt-hint">${esc(t('hud.pressToContinue', { key: this.game.input.glyph('interact') }))}</div></div>`;
      this.modalLayer.appendChild(el);
      const txt = el.querySelector('.crt-text');
      let i = 0; let done = false;
      const full = arr.join('\n');
      const timer = setInterval(() => {
        i += 1; txt.textContent = full.slice(0, i);
        if (i % 2) this.game.audio.play('type');
        if (i >= full.length) { clearInterval(timer); done = true; el.classList.add('ready'); }
      }, 28);
      const m = this._open('crt', null, {
        advance: () => {
          if (!done && !m.force) { clearInterval(timer); txt.textContent = full; done = true; el.classList.add('ready'); return; }
          clearInterval(timer);
          this._close(m); el.classList.add('out'); setTimeout(() => el.remove(), 220); resolve();
        },
      });
      el.addEventListener('pointerdown', () => m.advance());
    });
  }

  document(doc) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'modal doc-wrap';
      el.innerHTML = `<div class="doc">
        <div class="doc-h">${esc(doc.title)}</div>
        <div class="doc-b">${(doc.body || []).map((l) => (l ? `<p>${esc(l)}</p>` : '<br>')).join('')}</div>
        ${doc.stamp ? `<div class="doc-stamp">${esc(doc.stamp)}</div>` : ''}
        <button class="btn" data-nav>${esc(t('common.close'))}</button></div>`;
      this.modalLayer.appendChild(el);
      const close = () => { this._close(m); el.remove(); resolve(); };
      el.querySelector('button').addEventListener('click', close);
      const m = this._open('document', el, { onBack: close });
    });
  }

  puzzle(instance) {
    const el = document.createElement('div');
    el.className = 'modal term-wrap';
    el.innerHTML = '<div class="term"></div>';
    this.modalLayer.appendChild(el);
    const promise = instance.mount(el.querySelector('.term'));
    const m = this._open('puzzle', el, { onBack: () => instance.close(false) });
    return promise.then((r) => { this._close(m); el.remove(); return r; });
  }

  inventory(state, episode) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'modal inv-wrap';
      const mgr = this.game.episodeMgr;
      const items = state.inventory.map((id) => mgr.itemInfo(id)).filter(Boolean);
      const notes = state.anomalies.map((id) => t(`gameplay.${episode.id}.anomalies.${id}`));
      el.innerHTML = `<div class="inv">
        <div class="inv-tab">${esc(t('inventory.title'))}</div>
        <div class="inv-cols">
          <div><div class="inv-h">${esc(t('inventory.items'))}</div>${items.length ? items.map((it, i) => `
            <button class="inv-item" data-nav data-i="${i}"><span class="ii">${ICONS[it.icon] || ''}</span><span><b>${esc(it.name)}</b><small>${esc(it.desc)}</small></span></button>`).join('') : `<div class="inv-empty">${esc(t('inventory.empty'))}</div>`}
          </div>
          <div><div class="inv-h">${esc(t('inventory.notes'))}</div>${notes.length ? notes.map((n) => `<div class="inv-note">— ${esc(n)}</div>`).join('') : `<div class="inv-empty">${esc(t('inventory.noNotes'))}</div>`}</div>
        </div>
        <button class="btn" data-nav data-close>${esc(t('common.close'))}</button></div>`;
      this.modalLayer.appendChild(el);
      const close = () => { this._close(m); el.remove(); resolve(); };
      el.querySelector('[data-close]').addEventListener('click', close);
      el.querySelectorAll('.inv-item').forEach((b) => b.addEventListener('click', async () => {
        const it = items[Number(b.dataset.i)];
        if (it.document) { el.style.display = 'none'; await this.document(mgr.documentFor(it.document)); el.style.display = ''; this.navRefresh(b); }
      }));
      const m = this._open('inventory', el, { onBack: close });
    });
  }

  // ── menus ────────────────────────────────────────────────────
  /** Generic menu helper: html is a function so it can re-render on language change. */
  _menu(className, htmlFn, bind, { allowPad = false } = {}) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = `modal ${className}`;
      this.modalLayer.appendChild(el);
      const finish = (val) => { this._close(m); el.remove(); resolve(val); };
      const m = this._open(className, el, { cancel: () => finish(null), allowPad });
      const render = () => { el.innerHTML = htmlFn(); bind(el, finish, m); this.navRefresh(); };
      m.rerender = render;
      render();
    });
  }

  mainMenu({ hasSave, last }) {
    const g = this.game;
    const html = () => {
      const lastLabel = last ? `${t(`episodes.${last.episode}.short`)} · ${t(`episodes.${last.episode}.levels.${last.level}.title`)}` : '';
      return `
      <div class="menu-title">
        <div class="mt-k">${esc(t('menu.kicker'))}</div>
        <h1>DREAM WORLD</h1>
        <div class="mt-s">${esc(t('menu.tagline'))}</div>
      </div>
      <div class="menu-list">
        <button class="mbtn" data-nav data-a="continue" ${hasSave ? '' : 'disabled'}>${esc(t('menu.continue'))}${lastLabel ? `<small>${esc(lastLabel)}</small>` : ''}</button>
        <button class="mbtn" data-nav data-a="new">${esc(t('menu.newGame'))}</button>
        <button class="mbtn" data-nav data-a="episodes">${esc(t('menu.selectEpisode'))}</button>
        <button class="mbtn" data-nav data-a="freeplay">${esc(t('menu.freePlay'))}</button>
        <button class="mbtn" data-nav data-a="archive">${esc(t('memories.title'))}</button>
        <button class="mbtn" data-nav data-a="avatar">${esc(t('avatar.title'))}</button>
        <button class="mbtn" data-nav data-a="settings">${esc(t('menu.settings'))}</button>
        <button class="mbtn" data-nav data-a="language">${esc(t('menu.language'))} <small class="inline">${esc(LANGUAGES.find((l) => l.id === getLang())?.label || '')}</small></button>
        ${g.devEnabled ? `<button class="mbtn dev" data-nav data-a="dev">${esc(t('dev.openPanel'))}</button>` : ''}
      </div>
      <div class="menu-foot">${esc(t('menu.build'))} · ${esc(g.input.isTouch ? t('menu.footTouch') : t('menu.footKeys'))}${g.devEnabled ? ` · <b class="devtag">${esc(t('dev.modeOn'))}</b>` : ''}</div>`;
    };
    return this._menu('main-menu', html, (el, finish) => {
      el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.a)));
    });
  }

  /** Episode + level selection. Resolves { episode, level, resume?, test?, minigame? } or null. */
  episodeSelect() {
    const g = this.game;
    const store = () => g.progress;
    let epIdx = Math.max(0, EPISODES.findIndex((e) => e.id === (store().lastRun()?.episode || EPISODES[0].id)));
    let lvlIdx = 0;
    const status = (ep, lvl) => {
      const s = store();
      if (s.isLevelCompleted(ep.id, lvl.id)) return 'done';
      const run = s.runFor(ep.id);
      if (run && run.level === lvl.id) return 'current';
      return s.isLevelUnlocked(ep.id, lvl.id) ? 'open' : 'locked';
    };
    const canPlay = (ep, lvl) => g.devEnabled || status(ep, lvl) !== 'locked';
    const html = () => {
      const s = store();
      const ep = EPISODES[epIdx];
      const epOpen = g.devEnabled || s.isEpisodeUnlocked(ep.id);
      const lvl = ep.levels[lvlIdx] || ep.levels[0];
      const prog = s.episodeProgress(ep.id);
      const run = s.runFor(ep.id);
      const st = status(ep, lvl);
      const mg = lvl.minigame ? MINIGAMES[lvl.minigame] : null;
      const req = ep.requires ? t('select.requires', { episode: t(`episodes.${ep.requires.episode}.short`), level: t(`episodes.${ep.requires.episode}.levels.${ep.requires.level}.title`) }) : '';
      return `
      <div class="es">
        <div class="es-head">
          <div class="es-k">${esc(t('select.kicker'))}</div>
          <h2>${esc(t('select.title'))}</h2>
          ${g.devEnabled ? `<div class="es-dev">${ICONS.dev}<span>${esc(t('select.devNote'))}</span></div>` : ''}
        </div>
        <div class="es-body">
          <div class="es-eps">
            ${EPISODES.map((e, i) => {
              const open = g.devEnabled || s.isEpisodeUnlocked(e.id);
              const p = s.episodeProgress(e.id);
              return `<button class="es-ep ${i === epIdx ? 'sel' : ''} ${open ? '' : 'locked'}" data-nav data-ep="${i}" style="--accent:${e.accent}">
                <span class="es-thumb">${thumb(e.thumb)}</span>
                <span class="es-ep-txt"><small>${e.finale ? esc(t('select.finale')) : `${esc(t('select.episode'))} ${String(e.number).padStart(2, '0')}`}</small><b>${esc(t(`episodes.${e.id}.title`))}</b>
                <span class="es-bar"><i style="width:${p.ratio * 100}%"></i></span><em>${open ? esc(t('select.progress', { done: p.done, total: p.total })) : `${ICONS.lock} ${esc(t('select.locked'))}`}</em></span>
              </button>`;
            }).join('')}
          </div>
          <div class="es-detail" style="--accent:${ep.accent}">
            <div class="es-hero">${thumb(lvl.thumb || ep.thumb)}<div class="es-hero-tag">${ep.finale ? esc(t('select.finale')) : `${esc(t('select.episode'))} ${String(ep.number).padStart(2, '0')}`}</div></div>
            <div class="es-info">
              <h3>${esc(t(`episodes.${ep.id}.title`))}</h3>
              <p>${esc(t(`episodes.${ep.id}.desc`))}</p>
              ${!epOpen ? `<p class="es-req">${ICONS.lock} ${esc(req)}</p>` : ''}
              <div class="es-prog"><span class="es-bar big"><i style="width:${prog.ratio * 100}%"></i></span><b>${Math.round(prog.ratio * 100)}%</b></div>
            </div>
            <div class="es-levels">
              ${ep.levels.map((l, i) => {
                const stt = status(ep, l);
                const ok = canPlay(ep, l) && epOpen;
                return `<button class="es-lv ${i === lvlIdx ? 'sel' : ''} st-${stt}" data-nav data-lv="${i}" ${(!ok && !g.devEnabled) ? 'aria-disabled="true"' : ''}>
                  <span class="es-lv-n">${String(i + 1).padStart(2, '0')}</span>
                  <span class="es-lv-t"><b>${esc(t(`episodes.${ep.id}.levels.${l.id}.title`))}</b><small>${esc(t(`episodes.${ep.id}.levels.${l.id}.desc`))}</small></span>
                  ${l.minigame || l.activities ? `<span class="es-badge">${l.activities ? `${l.activities.length}× ` : ''}${esc(t('select.minigame'))}</span>` : ''}
                  <span class="es-st">${stt === 'done' ? ICONS.check : stt === 'locked' ? ICONS.lock : stt === 'current' ? '●' : ''}</span>
                </button>`;
              }).join('')}
            </div>
            ${(() => { const acts = lvl.activities || (lvl.minigame ? [lvl.minigame] : []); if (!acts.length) return ''; const open = (canPlay(ep, lvl) && epOpen) || g.devEnabled; return `<div class="es-acts"><span>${esc(t('select.playDirect'))}</span>${acts.map((id) => `<button class="ebtn small" data-nav data-mg="${id}" ${open ? '' : 'disabled'}>${ICONS.play} ${esc(t(`minigames.${id}.name`))}</button>`).join('')}</div>`; })()}
            <div class="es-actions">
              <button class="ebtn primary" data-nav data-act="play" ${(canPlay(ep, lvl) && epOpen) || g.devEnabled ? '' : 'disabled'}>${ICONS.play} ${esc(t('select.play'))} <small>${esc(t(`episodes.${ep.id}.levels.${lvl.id}.title`))}</small></button>
              ${run && epOpen ? `<button class="ebtn" data-nav data-act="resume">${esc(t('select.resume'))} <small>${esc(t(`episodes.${ep.id}.levels.${run.level}.title`))}</small></button>` : ''}
              ${mg && g.devEnabled ? `<button class="ebtn dev" data-nav data-act="test">${ICONS.dev} ${esc(t('select.testMinigame'))}</button>` : ''}
              <button class="ebtn ghost" data-nav data-act="back">${esc(t('common.back'))}</button>
            </div>
            ${st === 'locked' && !g.devEnabled ? `<div class="es-hint">${esc(t('select.lockedHint'))}</div>` : ''}
          </div>
        </div>
      </div>`;
    };
    return this._menu('episode-select', html, (el, finish, m) => {
      m.onBack = () => finish(null);
      el.querySelectorAll('[data-ep]').forEach((b) => b.addEventListener('click', () => { epIdx = Number(b.dataset.ep); lvlIdx = 0; m.rerender(); el.querySelector(`[data-ep="${epIdx}"]`)?.focus(); }));
      el.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => {
        const same = lvlIdx === Number(b.dataset.lv);
        lvlIdx = Number(b.dataset.lv);
        if (same && b.matches('.sel')) { el.querySelector('[data-act="play"]')?.click(); return; }
        m.rerender(); el.querySelector(`[data-lv="${lvlIdx}"]`)?.focus();
      }));
      const ep = EPISODES[epIdx], lvl = ep.levels[lvlIdx];
      el.querySelector('[data-act="play"]')?.addEventListener('click', () => finish({ episode: ep.id, level: lvl.id }));
      el.querySelector('[data-act="resume"]')?.addEventListener('click', () => finish({ episode: ep.id, resume: true }));
      el.querySelector('[data-act="test"]')?.addEventListener('click', () => finish({ episode: ep.id, level: lvl.id, test: true, minigame: lvl.minigame }));
      el.querySelector('[data-act="back"]').addEventListener('click', () => finish(null));
      el.querySelectorAll('[data-mg]').forEach((b) => b.addEventListener('click', () => finish({ episode: ep.id, level: lvl.id, free: true, minigame: b.dataset.mg })));
    });
  }

  /** Free Play: every mini-game, grouped by episode. Resolves an id or null. */
  freePlay() {
    const g = this.game;
    const html = () => `<div class="panel wide arc"><div class="panel-h">${esc(t('menu.freePlay'))}</div>
      <p class="panel-note">${esc(t('select.freeNote'))}</p>
      <div class="arc-grid">${EPISODES.map((e) => {
        const ids = Object.values(MINIGAMES).filter((d) => d.host.episode === e.id).map((d) => d.id);
        if (!ids.length) return '';
        return `<div class="arc-ep"><div class="arc-eph">${esc(t(`episodes.${e.id}.short`))} · ${esc(t(`episodes.${e.id}.title`))}</div><div class="arc-row">${ids.map((id) => {
          const ok = g.minigameUnlocked(id);
          const rec = g.progress.data.minigames?.[id];
          return `<button class="arc-card fp ${ok ? '' : 'locked'}" data-nav data-id="${id}" ${ok ? '' : 'disabled'}>${ok ? (MEMORY_ART[ACHIEVEMENTS.find((a) => a.minigame === id)?.icon] || MEMORY_ART.token) : MEMORY_ART.locked}<span>${esc(t(`minigames.${id}.name`))}</span>${rec ? `<small>${esc(t('select.record', { won: rec.won, played: rec.played }))}</small>` : ''}</button>`;
        }).join('')}</div></div>`;
      }).join('')}</div>
      <button class="btn" data-nav data-a="back">${esc(t('common.back'))}</button></div>`;
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => finish(null);
      el.querySelector('[data-a]').addEventListener('click', () => finish(null));
      el.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.id)));
    });
  }

  /** Character customisation. Resolves true when the look was saved. */
  avatarScreen() {
    const g = this.game;
    let a = loadAvatar();
    const O = AVATAR_OPTIONS;
    const prev = new AvatarPreview();
    const sw = (key, list) => `<div class="av-sw">${list.map((c) => `<button data-nav class="av-c ${a[key] === c ? 'sel' : ''}" data-k="${key}" data-v="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</div>`;
    const ch = (key, list, label) => `<div class="av-ch">${list.map((v) => `<button data-nav class="av-o ${String(a[key]) === String(v) ? 'sel' : ''}" data-k="${key}" data-v="${v}">${esc(label(v))}</button>`).join('')}</div>`;
    const tg = (key) => `<button data-nav class="av-o ${a[key] ? 'sel' : ''}" data-tg="${key}">${esc(t(`avatar.${key}`))}</button>`;
    const html = () => {
      const f = a.gender === 'f';
      const hs = O.hairStyle[f ? 'f' : 'm'], bt = O.bottomType[f ? 'f' : 'm'];
      return `<div class="panel wide av-panel"><div class="panel-h">${esc(t('avatar.title'))}</div>
        <div class="av-body">
          <div class="av-prev"></div>
          <div class="av-opts">
            <div class="av-row"><b>${esc(t('avatar.model'))}</b><div class="av-ch"><button data-nav class="av-o ${a.hero !== false ? 'sel' : ''}" data-md="hero">${esc(t('avatar.m_hero'))}</button><button data-nav class="av-o ${a.hero === false ? 'sel' : ''}" data-md="custom">${esc(t('avatar.m_custom'))}</button></div></div>
            ${a.hero !== false ? `<p class="av-note">${esc(t('avatar.heroNote'))}</p>` : `
            <div class="av-row"><b>${esc(t('avatar.gender'))}</b>${ch('gender', O.gender, (v) => t(`avatar.g_${v}`))}</div>
            <div class="av-row"><b>${esc(t('avatar.skin'))}</b>${sw('skin', O.skin)}</div>
            <div class="av-row"><b>${esc(t('avatar.hairStyle'))}</b>${ch('hairStyle', hs, (v) => t(`avatar.h_${v}`))}</div>
            <div class="av-row"><b>${esc(t('avatar.hair'))}</b>${sw('hair', O.hair)}</div>
            <div class="av-row"><b>${esc(t('avatar.face'))}</b>${ch('face', O.face, (v) => t(`avatar.f_${v}`))}</div>
            <div class="av-row"><b>${esc(t('avatar.topType'))}</b>${ch('topType', O.topType, (v) => t(`avatar.t_${v}`))}${sw('top', O.top)}</div>
            <div class="av-row"><b>${esc(t('avatar.outer'))}</b>${ch('outer', O.outer, (v) => t(`avatar.o_${v}`))}${a.outer !== 'none' ? sw('outerColor', O.outerColor) : ''}</div>
            <div class="av-row"><b>${esc(t('avatar.bottom'))}</b>${ch('bottomType', bt, (v) => t(`avatar.b_${v}`))}${sw('bottom', O.bottom)}</div>
            <div class="av-row"><b>${esc(t('avatar.shoes'))}</b>${sw('shoes', O.shoes)}${tg('highTop')}</div>
            <div class="av-row"><b>${esc(t('avatar.extras'))}</b><div class="av-ch">${tg('watch')}${tg('glasses')}${tg('cap')}${tg('backpack')}</div></div>`}
          </div>
        </div>
        <div class="av-foot"><button class="btn" data-nav data-a="reset">${esc(t('avatar.reset'))}</button><button class="btn" data-nav data-a="done">${esc(t('avatar.done'))}</button></div></div>`;
    };
    const update = () => { prev.setLook(buildLook(a), a.hero !== false); };
    return this._menu('sub-menu', html, (el, finish, m) => {
      el.querySelector('.av-prev').appendChild(prev.canvas);
      if (!prev.model) update();
      m.onBack = () => { saveAvatar(a); applyAvatar(a); g.player.refreshLook(); prev.dispose(); finish(true); };
      const redo = () => { update(); m.rerender(); };
      el.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.k; let v = b.dataset.v;
        a[k] = v;
        if (k === 'gender') { // swap to a sensible default set for the new gender
          const f = v === 'f';
          a.hairStyle = f ? 'ponytail' : 'shaggy'; a.bottomType = 'pants'; a.build = undefined;
        }
        redo();
      }));
      el.querySelectorAll('[data-md]').forEach((b) => b.addEventListener('click', () => { a.hero = b.dataset.md === 'hero'; redo(); }));
      el.querySelectorAll('[data-tg]').forEach((b) => b.addEventListener('click', () => { a[b.dataset.tg] = !a[b.dataset.tg]; redo(); }));
      el.querySelector('[data-a="reset"]').addEventListener('click', () => { a = { ...DEFAULT_AVATAR }; redo(); });
      el.querySelector('[data-a="done"]').addEventListener('click', () => m.onBack());
    });
  }

  pauseMenu() {
    this.dot.classList.add('hidden');
    const html = () => `<div class="panel"><div class="panel-h">${esc(t('pause.title'))}</div>
      <button class="mbtn" data-nav data-a="resume">${esc(t('pause.resume'))}</button>
      <button class="mbtn" data-nav data-a="inventory">${esc(t('pause.caseFile'))}</button>
      <button class="mbtn" data-nav data-a="archive">${esc(t('memories.title'))}</button>
      <button class="mbtn" data-nav data-a="avatar">${esc(t('avatar.title'))}</button>
      <button class="mbtn" data-nav data-a="settings">${esc(t('menu.settings'))}</button>
      <button class="mbtn" data-nav data-a="language">${esc(t('menu.language'))}</button>
      <button class="mbtn" data-nav data-a="controls">${esc(t('pause.controls'))}</button>
      <button class="mbtn" data-nav data-a="restart">${esc(t('pause.restartLevel'))}</button>
      <button class="mbtn" data-nav data-a="quit">${esc(t('pause.quit'))}</button></div>`;
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => finish('resume');
      el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.a)));
    });
  }

  controls() {
    const html = () => `<div class="panel wide"><div class="panel-h">${esc(t('controls.title'))}</div>
      <div class="ctl-grid">
        <div><h4>${esc(t('controls.kb'))}</h4>${tr('controls.kbLines').map((l) => `<p>${l}</p>`).join('')}</div>
        <div><h4>${esc(t('controls.pad'))}</h4>${tr('controls.padLines').map((l) => `<p>${l}</p>`).join('')}</div>
        <div><h4>${esc(t('controls.touch'))}</h4>${tr('controls.touchLines').map((l) => `<p>${l}</p>`).join('')}</div>
      </div><button class="btn" data-nav data-a="back">${esc(t('common.back'))}</button></div>`;
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => finish();
      el.querySelector('[data-a]').addEventListener('click', () => finish());
    });
  }

  settings(settings) {
    const g = this.game;
    const html = () => {
      const v = settings.values;
      const slider = (k, min, max, step) => `<label class="set-row"><span>${esc(t(`settings.${k}`))}</span><input data-nav type="range" min="${min}" max="${max}" step="${step}" value="${v[k]}" data-k="${k}"></label>`;
      return `<div class="panel"><div class="panel-h">${esc(t('menu.settings'))}</div>
      ${slider('master', 0, 1, 0.05)}${slider('ambience', 0, 1, 0.05)}${slider('music', 0, 1, 0.05)}${slider('sfx', 0, 1, 0.05)}${slider('sensitivity', 0.3, 2.5, 0.1)}
      <button class="set-row set-tog" data-nav data-t="invertY"><span>${esc(t('settings.invertY'))}</span><b>${esc(v.invertY ? t('common.on') : t('common.off'))}</b></button>
      <button class="set-row set-tog" data-nav data-t="touchControls"><span>${esc(t('settings.touchControls'))}</span><b>${esc(t(`settings.touch_${v.touchControls}`))}</b></button>
      ${document.fullscreenEnabled ? `<button class="set-row set-tog" data-nav data-fs><span>${esc(t('settings.fullscreen'))}</span><b>${esc(document.fullscreenElement ? t('common.on') : t('common.off'))}</b></button>` : ''}
      <button class="set-row set-tog" data-nav data-pad><span>${esc(t('settings.padLayout'))}</span><b>✥</b></button>
      <button class="set-row set-tog" data-nav data-lang><span>${esc(t('menu.language'))}</span><b>${esc(LANGUAGES.find((l) => l.id === getLang())?.label)}</b></button>
      <button class="set-row set-tog" data-nav data-unlock><span>${esc(t('settings.unlockAll'))}</span><b>${esc(g.progress.data.unlockAll ? t('common.on') : t('common.off'))}</b></button>
      ${g.mode === 'menu' ? `<button class="set-row set-tog danger" data-nav data-reset><span>${esc(g.devEnabled ? t('settings.resetDev') : t('settings.resetProgress'))}</span><b>↺</b></button>` : ''}
      <button class="btn" data-nav data-a="back">${esc(t('common.back'))}</button></div>`;
    };
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => finish();
      el.querySelectorAll('input[type=range]').forEach((r) => r.addEventListener('input', () => settings.set(r.dataset.k, Number(r.value))));
      el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.t;
        if (k === 'invertY') settings.set(k, !settings.get(k));
        else { const order = ['auto', 'on', 'off']; settings.set(k, order[(order.indexOf(settings.get(k)) + 1) % 3]); }
        m.rerender(); el.querySelector(`[data-t="${k}"]`)?.focus();
      }));
      el.querySelector('[data-fs]')?.addEventListener('click', async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => {}); }
        } catch { /* not allowed */ }
        setTimeout(() => { m.rerender(); el.querySelector('[data-fs]')?.focus(); }, 150);
      });
      el.querySelector('[data-pad]').addEventListener('click', async () => {
        el.style.visibility = 'hidden';
        await g.input.virtual.edit({ title: t('settings.padTitle'), hint: t('settings.padHint'), size: t('settings.padSize'), opacity: t('settings.padOpacity'), reset: t('settings.padReset'), done: t('settings.padDone') });
        el.style.visibility = '';
        g._applyTouchVisibility();
      });
      el.querySelector('[data-lang]').addEventListener('click', () => {
        const i = LANGUAGES.findIndex((l) => l.id === getLang());
        setLang(LANGUAGES[(i + 1) % LANGUAGES.length].id);
        el.querySelector('[data-lang]')?.focus();
      });
      el.querySelector('[data-unlock]').addEventListener('click', () => {
        g.progress.setUnlockAll(!g.progress.data.unlockAll);
        m.rerender(); el.querySelector('[data-unlock]')?.focus();
      });
      el.querySelector('[data-reset]')?.addEventListener('click', async () => {
        if (await this.confirm(g.devEnabled ? t('settings.resetDevConfirm') : t('settings.resetConfirm'))) {
          g.progress.resetAll(); this.toast(t('settings.resetDone'), 'done');
        }
      });
      el.querySelector('[data-a]').addEventListener('click', () => finish());
    });
  }

  languagePicker() {
    const html = () => `<div class="panel"><div class="panel-h">${ICONS.globe} ${esc(t('menu.language'))}</div>
      ${LANGUAGES.map((l) => `<button class="mbtn lang ${l.id === getLang() ? 'on' : ''}" data-nav data-l="${l.id}">${esc(l.label)}${l.id === getLang() ? ' ✓' : ''}</button>`).join('')}
      <p class="panel-note">${esc(t('settings.languageNote'))}</p>
      <button class="btn" data-nav data-a="back">${esc(t('common.back'))}</button></div>`;
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => finish();
      el.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => { setLang(b.dataset.l); m.rerender(); el.querySelector(`[data-l="${b.dataset.l}"]`)?.focus(); }));
      el.querySelector('[data-a]').addEventListener('click', () => finish());
    });
  }

  confirm(text, { yes, no } = {}) {
    const html = () => `<div class="panel"><div class="panel-h">${esc(text)}</div>
      <button class="mbtn" data-nav data-a="yes">${esc(yes || t('common.yes'))}</button><button class="mbtn" data-nav data-a="no">${esc(no || t('common.no'))}</button></div>`;
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => finish(false);
      m.cancel = () => finish(false);
      el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.a === 'yes')));
    });
  }

  // ── mini-game screens ────────────────────────────────────────
  minigameSetup(def, current, { test = false } = {}) {
    const g = this.game;
    const opts = { ...defaultOptions(def), ...(current || {}) };
    let showRules = false;
    const visible = (o) => !o.showIf || Object.entries(o.showIf).every(([k, vals]) => vals.includes(opts[k]));
    const fixMulti = () => {
      for (const o of def.options) if (o.type === 'multi') {
        const n = o.count ? o.count(opts) : o.values.length;
        let cur = (opts[o.id] || []).filter((v) => o.values.includes(v)).slice(0, n);
        for (const v of o.values) { if (cur.length >= n) break; if (!cur.includes(v)) cur.push(v); }
        opts[o.id] = cur;
      }
    };
    fixMulti();
    const optLabel = (o, v) => {
      const key = `minigames.${def.id}.options.${o.id}.${v}`;
      return has(key) ? t(key) : (typeof v === 'string' && has(`characters.${v}`) ? t(`characters.${v}`) : String(v));
    };
    const html = () => {
      const rules = tr(`minigames.${def.id}.rules`);
      return `<div class="panel wide mg-setup">
        <div class="panel-h">${test ? `<span class="devtag">${esc(t('dev.test'))}</span> ` : ''}${esc(t(`minigames.${def.id}.name`))}</div>
        <p class="mg-desc">${esc(t(`minigames.${def.id}.desc`))}</p>
        <div class="mg-opts">
          ${def.options.filter(visible).map((o) => `<div class="mg-opt"><span>${esc(t(`minigames.${def.id}.options.${o.id}.label`))}${o.type === 'multi' ? ` <small>(${(opts[o.id] || []).length}/${o.count ? o.count(opts) : o.values.length})</small>` : ''}</span>
            <div class="seg">${o.values.map((v) => {
              const on = o.type === 'multi' ? (opts[o.id] || []).includes(v) : opts[o.id] === v;
              return `<button class="seg-b ${on ? 'on' : ''}" data-nav data-o="${o.id}" data-v="${esc(String(v))}">${esc(optLabel(o, v))}</button>`;
            }).join('')}</div></div>`).join('')}
        </div>
        <button class="mg-rules-t" data-nav data-rules>${esc(t('minigames.common.howTo'))} ${showRules ? '▴' : '▾'}</button>
        ${showRules ? `<div class="mg-rules">${(Array.isArray(rules) ? rules : [String(rules)]).map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
        <div class="mg-act"><button class="ebtn primary" data-nav data-go>${ICONS.play} ${esc(t('minigames.common.start'))}</button><button class="ebtn ghost" data-nav data-back>${esc(t('common.back'))}</button></div>
      </div>`;
    };
    return this._menu('sub-menu mg-setup-wrap', html, (el, finish, m) => {
      m.onBack = () => finish(null);
      el.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
        const o = def.options.find((x) => x.id === b.dataset.o);
        const raw = b.dataset.v;
        const v = typeof o.values[0] === 'number' ? Number(raw) : raw;
        if (o.type === 'multi') {
          const n = o.count ? o.count(opts) : o.values.length;
          let cur = [...(opts[o.id] || [])];
          if (cur.includes(v)) { if (cur.length > 1) cur = cur.filter((x) => x !== v); }
          else { cur.push(v); if (cur.length > n) cur.shift(); }
          opts[o.id] = cur;
        } else opts[o.id] = v;
        fixMulti();
        g.audio.play('blip');
        m.rerender();
        el.querySelector(`[data-o="${o.id}"][data-v="${CSS.escape(raw)}"]`)?.focus();
      }));
      el.querySelector('[data-rules]').addEventListener('click', () => { showRules = !showRules; m.rerender(); el.querySelector('[data-rules]')?.focus(); });
      el.querySelector('[data-go]').addEventListener('click', () => finish({ ...opts }));
      el.querySelector('[data-back]').addEventListener('click', () => finish(null));
    });
  }

  minigameResult(def, result, summary) {
    const win = result === 'win';
    const html = () => `<div class="mg-result ${win ? 'win' : 'lose'}">
      <div class="mr-k">${esc(t(`minigames.${def.id}.name`))}</div>
      <div class="mr-big">${esc(t(win ? 'minigames.common.victory' : 'minigames.common.defeat'))}</div>
      <div class="mr-sub">${esc(t(win ? `minigames.${def.id}.winLine` : `minigames.${def.id}.loseLine`))}</div>
      ${summary?.lines ? `<div class="mr-sum">${summary.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>` : ''}
      <div class="mr-act">
        <button class="ebtn primary" data-nav data-a="continue">${esc(t('minigames.common.continue'))}</button>
        <button class="ebtn" data-nav data-a="retry">${esc(t('minigames.common.retry'))}</button>
        <button class="ebtn ghost" data-nav data-a="setup">${esc(t('minigames.common.changeSetup'))}</button>
      </div></div>`;
    return this._menu('mg-result-wrap', html, (el, finish, m) => {
      m.onBack = () => finish('continue');
      el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.a)));
    });
  }

  async minigamePause(def) {
    for (;;) {
      const html = () => `<div class="panel"><div class="panel-h">${esc(t(`minigames.${def.id}.name`))} · ${esc(t('pause.title'))}</div>
        <button class="mbtn" data-nav data-a="resume">${esc(t('pause.resume'))}</button>
        <button class="mbtn" data-nav data-a="restart">${esc(t('minigames.common.restart'))}</button>
        <button class="mbtn" data-nav data-a="rules">${esc(t('minigames.common.howTo'))}</button>
        <button class="mbtn" data-nav data-a="language">${esc(t('menu.language'))}</button>
        <button class="mbtn" data-nav data-a="quit">${esc(t('minigames.common.quit'))}</button></div>`;
      const a = await this._menu('sub-menu', html, (el, finish, m) => {
        m.onBack = () => finish('resume');
        el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.a)));
      });
      if (a === 'rules') { await this.document({ title: t(`minigames.${def.id}.name`), body: tr(`minigames.${def.id}.rules`) }); continue; }
      if (a === 'language') { await this.languagePicker(); continue; }
      return a;
    }
  }

  /** Container for a mini-game's own HUD. */
  mgHud(id) {
    const el = document.createElement('div');
    el.className = `mg-hud mg-${id}`;
    el.innerHTML = `<div class="mg-top"></div><div class="mg-msg"></div><div class="mg-board-area"></div>
      <div class="mg-bottom"><div class="mg-prompt"></div><div class="mg-meter"></div><div class="mg-btns"></div></div>
      <button class="mg-pause" aria-label="${esc(t('hud.menu'))}">${ICONS.menu}</button>
      <button class="mg-cam" aria-label="Kamera" title="Geser untuk putar kamera · scroll/cubit untuk zoom"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></button>`;
    const cb = el.querySelector('.mg-cam'); let drag = null;
    cb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cb.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; this.game._camDrag = this.game._camDrag || { dx: 0, dy: 0 }; cb.classList.add('on'); });
    cb.addEventListener('pointermove', (e) => { if (!drag) return; const d = this.game._camDrag; d.dx += (e.clientX - drag.x) * 0.0075; d.dy += (e.clientY - drag.y) * 0.006; drag.x = e.clientX; drag.y = e.clientY; });
    for (const ev of ['pointerup', 'pointercancel']) cb.addEventListener(ev, () => { drag = null; cb.classList.remove('on'); });
    el.addEventListener('wheel', (e) => { this.game.input._zoomAcc += -Math.sign(e.deltaY) * 0.09; }, { passive: true });
    el.querySelector('.mg-pause').addEventListener('click', (e) => { e.stopPropagation(); this.game.minigame?.pause(); });
    this.mgLayer.appendChild(el);
    return el;
  }

  /** Big two-option choice (finale). Resolves the option id. */
  choice(title, options) {
    const html = () => `<div class="panel choice-panel"><div class="panel-h">${esc(title)}</div>
      ${options.map((o) => `<button class="mbtn choice" data-nav data-o="${o.id}">${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`).join('')}</div>`;
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => {};
      el.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.o)));
    });
  }

  /** Post-game summary after the finale. */
  summaryScreen(s) {
    const row = (k, v) => `<div class="sum-row"><span>${esc(t(`summary.${k}`))}</span><b>${esc(v)}</b></div>`;
    const html = () => `<div class="panel summary-panel"><div class="panel-h">${esc(t('summary.title'))}</div>
      <div class="sum-end">${esc(t(`summary.ending_${s.ending}`))}</div>
      ${row('memories', `${s.memories[0]} / ${s.memories[1]}`)}
      ${row('achievements', `${s.achievements[0]} / ${s.achievements[1]}`)}
      ${row('minigames', `${s.minigames[0]} / ${s.minigames[1]}`)}
      ${row('endings', `${s.endings} / 2`)}
      ${row('time', t('summary.minutes', { n: s.time }))}
      <p class="sum-thanks">${esc(t('summary.thanks'))}</p>
      <button class="btn" data-nav data-a="ok">${esc(t('menu.returnToMenu'))}</button></div>`;
    return this._menu('sub-menu', html, (el, finish, m) => {
      m.onBack = () => finish();
      el.querySelector('[data-a]').addEventListener('click', () => finish());
    });
  }

  async endScreen(ending) {
    const el = document.createElement('div');
    el.className = 'modal end';
    el.innerHTML = `<div class="end-lines"></div><div class="end-title"></div><div class="end-sub"></div><button class="mbtn" data-nav>${esc(t('menu.returnToMenu'))}</button>`;
    this.modalLayer.appendChild(el);
    const lines = el.querySelector('.end-lines');
    let skip = false;
    const m = this._open('end', el, { passive: true });
    el.addEventListener('pointerdown', () => { skip = true; });
    for (const l of ending.lines) {
      const d = document.createElement('div'); lines.appendChild(d);
      for (let i = 1; i <= l.length; i++) { d.textContent = l.slice(0, i); if (i % 2) this.game.audio.play('type'); if (!skip) await wait(42); }
      if (!skip) await wait(500);
    }
    if (!skip) await wait(700);
    el.querySelector('.end-title').textContent = ending.title;
    el.querySelector('.end-sub').textContent = ending.sub;
    el.classList.add('ready');
    m.passive = false;
    return new Promise((resolve) => {
      const done = () => { this._close(m); el.remove(); resolve(); };
      el.querySelector('button').addEventListener('click', done);
      m.onBack = done; m.cancel = done;
      this.navRefresh();
    });
  }

  update() {
    this._placeBubble?.();
    this.hud.classList.toggle('in-mg', !!this.game.minigame);
  }
}
