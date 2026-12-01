import { t, getLang, setLang, LANGUAGES, missingKeys } from '../i18n/i18n.js';
import { EPISODES, getEpisode, getLevel } from '../data/registry.js';
import { MINIGAMES } from '../minigames/registry.js';
import { SPAWN_POOL, CHARACTERS } from '../data/characters.js';

// Developer Mode — F1 or ?debug=1.
// While on, the game reads/writes ONLY the dev progress store
// (dreamworld.progress.dev.v2), so testing never touches real progress.
// Everything listed here is driven by the registries (episodes, levels,
// mini-games, characters): new content shows up automatically.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class DevMode {
  constructor(game, root) {
    this.game = game;
    this.root = root;
    this.open = false;
    this.sel = { ep: EPISODES[0].id, lvl: EPISODES[0].levels[0].id, npc: SPAWN_POOL[0], mg: Object.keys(MINIGAMES)[0] };
    this.el = document.createElement('div');
    this.el.className = 'devpanel hidden';
    root.appendChild(this.el);
    this._t = 0;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F1') { e.preventDefault(); this.toggle(); }
    });
  }

  /** Turn Developer Mode on (switches to the dev progress store). */
  enable() {
    const g = this.game;
    if (g.devEnabled) return;
    if (g.mode === 'play') g.save(); // last save on the player store, then switch
    g.devEnabled = true;
    g.ui.setDevBadge(true, t('dev.badge'));
    g.ui.toast(t('dev.enabledToast'), 'hint');
    g.ui.modal?.rerender?.();
    this.rebuild();
  }

  async disable() {
    const g = this.game;
    if (!g.devEnabled) return;
    if (!(await g.ui.confirm(t('dev.exitConfirm')))) return;
    g.devEnabled = false;
    g.setGodMode(false);
    g.setFreeCam(false);
    g.ui.setDevBadge(false);
    this.toggle(false);
    g.menuFlow();
  }

  toggle(force) {
    if (!this.game.devEnabled) { this.enable(); this.open = true; }
    else this.open = force === undefined ? !this.open : force;
    this.el.classList.toggle('hidden', !this.open);
    if (this.open) this.rebuild();
  }

  // ── render ───────────────────────────────────────────────────
  rebuild() {
    if (!this.open) return;
    const g = this.game;
    const s = this.sel;
    if (g.episode && g.state?.level && this._followed !== `${g.episode.id}:${g.state.level}`) {
      s.ep = g.episode.id; s.lvl = g.state.level; this._followed = `${g.episode.id}:${g.state.level}`;
    }
    const ep = getEpisode(s.ep) || EPISODES[0];
    if (!getLevel(ep, s.lvl)) s.lvl = ep.levels[0].id;
    const curLvl = getLevel(g.episode, g.state?.level);
    const points = Object.entries(curLvl?.points || {});
    const opt = (v, label, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(label)}</option>`;
    const btn = (act, label, cls = '') => `<button class="dv-b ${cls}" data-act="${act}">${esc(label)}</button>`;
    const D = (k, v) => t(`dev.${k}`, v);
    const miss = missingKeys(getLang());
    this.el.innerHTML = `
      <div class="dv-head"><b>${esc(D('title'))}</b><span class="dv-store">${esc(D('store'))}</span><button class="dv-x" data-act="close">✕</button></div>
      <div class="dv-status"></div>
      <section><h5>${esc(D('sec.episode'))}</h5>
        <label>${esc(D('episode'))}<select data-sel="ep">${EPISODES.map((e) => opt(e.id, `${String(e.number).padStart(2, '0')} · ${t(`episodes.${e.id}.title`)}`, e.id === s.ep)).join('')}</select></label>
        <label>${esc(D('level'))}<select data-sel="lvl">${ep.levels.map((l, i) => opt(l.id, `${i + 1}. ${t(`episodes.${ep.id}.levels.${l.id}.title`)}${l.minigame ? ' ★' : ''}`, l.id === s.lvl)).join('')}</select></label>
        <div class="dv-row">${btn('load', D('load'), 'pri')}${btn('restart', D('restart'))}</div>
        <div class="dv-row">${btn('unlockEps', D('unlockEpisodes'))}${btn('unlockLvls', D('unlockLevels'))}</div>
        <div class="dv-row">${btn('lockAll', D('lockAll'), 'ghost')}${btn('selector', D('openSelector'), 'ghost')}</div>
      </section>
      <section><h5>${esc(D('sec.player'))}</h5>
        <label>${esc(D('teleport'))}<select data-sel="pt">${points.map(([k, v]) => opt(k, `${k} (${v[0]}, ${v[1]})`)).join('') || opt('', '—')}</select></label>
        <div class="dv-row">${btn('tpPoint', D('teleportGo'))}<input class="dv-in" data-in="x" type="number" step="0.5" placeholder="x"><input class="dv-in" data-in="z" type="number" step="0.5" placeholder="z">${btn('tpXY', D('go'))}</div>
        <div class="dv-row">${btn('freecam', `${D('freeCam')}: ${g.freeCam ? t('common.on') : t('common.off')}`, g.freeCam ? 'on' : '')}${btn('god', `${D('godMode')}: ${g.godMode ? t('common.on') : t('common.off')}`, g.godMode ? 'on' : '')}</div>
        <div class="dv-row">${btn('resetPos', D('resetPos'))}</div>
      </section>
      <section><h5>${esc(D('sec.gameplay'))}</h5>
        <div class="dv-row">${btn('skipObj', D('skipObjective'))}${btn('allObj', D('completeAll'))}</div>
        <label>${esc(D('npc'))}<select data-sel="npc">${SPAWN_POOL.map((id) => opt(id, t(CHARACTERS[id].name), id === s.npc)).join('')}</select></label>
        <div class="dv-row">${btn('spawn', D('spawnNpc'))}${btn('despawn', D('removeNpc'))}</div>
        <label>${esc(D('minigame'))}<select data-sel="mg">${Object.keys(MINIGAMES).map((id) => opt(id, t(`minigames.${id}.name`), id === s.mg)).join('')}</select></label>
        <div class="dv-row">${btn('mgStart', D('startMinigame'), 'pri')}${btn('mgRestart', D('restartMinigame'))}</div>
        <div class="dv-row">${btn('win', D('simWin'), 'good')}${btn('lose', D('simLose'), 'bad')}</div>
      </section>
      <section><h5>${esc(D('sec.progress'))}</h5>
        <p class="dv-note">${esc(D('progressNote'))}</p>
        <div class="dv-row">${btn('resetLvl', D('resetLevel'))}${btn('resetEp', D('resetEpisode'))}</div>
        <div class="dv-row">${btn('resetAll', D('resetAll'), 'bad')}</div>
      </section>
      <section><h5>${esc(D('sec.misc'))}</h5>
        <label>${esc(t('menu.language'))}<select data-sel="lang">${LANGUAGES.map((l) => opt(l.id, l.label, l.id === getLang())).join('')}</select></label>
        <p class="dv-note">${esc(D('missingKeys', { n: miss.length }))}${miss.length ? `: ${esc(miss.slice(0, 4).join(', '))}…` : ''}</p>
        <div class="dv-row">${btn('preview', D('characterViewer'), 'ghost')}${btn('exit', D('exit'), 'bad')}</div>
      </section>`;
    this._bind();
    this.refresh();
  }

  _bind() {
    const g = this.game;
    const q = (sel) => this.el.querySelector(sel);
    this.el.querySelectorAll('select[data-sel]').forEach((s) => s.addEventListener('change', () => {
      const k = s.dataset.sel;
      if (k === 'lang') { setLang(s.value); return; }
      if (k === 'pt') return;
      this.sel[k] = s.value;
      if (k === 'ep') { this.sel.lvl = getEpisode(s.value).levels[0].id; this.rebuild(); }
    }));
    const act = {
      close: () => this.toggle(false),
      load: () => g.loadLevel(this.sel.ep, this.sel.lvl, { fresh: true }),
      restart: () => g.restartLevel(),
      unlockEps: () => { for (const e of EPISODES) { const r = g.stores.dev._ep(e.id); if (!r.unlocked.includes(e.levels[0].id)) r.unlocked.push(e.levels[0].id); } g.stores.dev.persist(); this._toast(t('dev.done.unlockEps')); },
      unlockLvls: () => { g.stores.dev.setUnlockAll(true); this._toast(t('dev.done.unlockLvls')); },
      lockAll: () => { g.stores.dev.setUnlockAll(false); for (const e of EPISODES) { const r = g.stores.dev._ep(e.id); r.unlocked = []; } g.stores.dev.persist(); this._toast(t('dev.done.locked')); },
      selector: async () => { if (g.mode !== 'menu') { g.mode = 'play'; await g.menuFlow(); } },
      tpPoint: () => { const k = q('[data-sel="pt"]').value; const p = getLevel(g.episode, g.state.level)?.points?.[k]; if (p) g.teleport(p[0], p[1]); },
      tpXY: () => { const x = parseFloat(q('[data-in="x"]').value), z = parseFloat(q('[data-in="z"]').value); if (Number.isFinite(x) && Number.isFinite(z)) g.teleport(x, z); },
      freecam: () => g.setFreeCam(!g.freeCam),
      god: () => g.setGodMode(!g.godMode),
      resetPos: () => g.resetPlayerPosition(),
      skipObj: async () => { const ok = await g.skipObjective(); this._toast(ok ? t('dev.done.skipped') : t('dev.done.noObjective')); },
      allObj: () => g.completeAllObjectives(),
      spawn: () => { const n = g.spawnNpc(this.sel.npc); if (n) this._toast(t('dev.done.spawned', { name: t(CHARACTERS[this.sel.npc].name) })); },
      despawn: () => { const n = g.removeNearestNpc(); this._toast(n ? t('dev.done.removed', { name: t(n.nameKey || n.id) }) : t('dev.done.noNpc')); },
      mgStart: () => g.testMinigame(this.sel.mg),
      mgRestart: () => { if (g.minigame) g.restartMinigame(); else this._toast(t('dev.done.noMinigame')); },
      win: () => { if (g.minigame) g.simulateMinigame('win'); else this._toast(t('dev.done.noMinigame')); },
      lose: () => { if (g.minigame) g.simulateMinigame('lose'); else this._toast(t('dev.done.noMinigame')); },
      resetLvl: () => { g.stores.dev.resetLevel(g.episode.id, g.state.level); this._toast(t('dev.done.resetLevel')); g.restartLevel(); },
      resetEp: () => { g.stores.dev.resetEpisode(g.episode.id); this._toast(t('dev.done.resetEpisode')); },
      resetAll: async () => { if (await g.ui.confirm(t('dev.resetAllConfirm'))) { g.stores.dev.resetAll(); this._toast(t('dev.done.resetAll')); } },
      preview: () => window.open('./preview.html', '_blank'),
      exit: () => this.disable(),
    };
    this.el.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); g.audio.start(); act[b.dataset.act]?.(); setTimeout(() => this.refresh(), 50); }));
    // keep keyboard input inside the panel from steering the player
    this.el.addEventListener('keydown', (e) => e.stopPropagation());
  }

  _toast(msg) { this.game.ui.toast(`<b>DEV</b> ${esc(msg)}`, 'dev'); }

  refresh() {
    if (!this.open) return;
    const g = this.game;
    const el = this.el.querySelector('.dv-status');
    if (!el) return;
    const s = g.state || {};
    const lvlTitle = g.episode && s.level ? t(`episodes.${g.episode.id}.levels.${s.level}.title`) : '—';
    const obj = s.objectives?.active ? t(`gameplay.${g.episode.id}.objectives.${s.objectives.active}`) : '—';
    const p = g.player.position;
    const prog = g.episode ? g.progress.episodeProgress(g.episode.id) : { done: 0, total: 0 };
    el.innerHTML = `
      <div><i class="dot ${g.mode === 'play' ? 'ok' : ''}"></i>${esc(t('dev.status.mode'))}: <b>${esc(g.mode)}</b>${g.minigame ? ` · <b class="mg">${esc(t(`minigames.${g.minigame.def.id}.name`))}</b>` : ''}</div>
      <div>${esc(t('dev.status.where'))}: <b>${esc(g.episode?.id || '')} / ${esc(s.level || '')}</b> — ${esc(lvlTitle)}</div>
      <div>${esc(t('dev.status.world'))}: <b>${esc(g.worldId || '')}</b> · NPC: <b>${g.npcs.length}</b> · ${esc(t('dev.status.progress'))}: <b>${prog.done}/${prog.total}</b></div>
      <div>${esc(t('dev.status.objective'))}: <b>${esc(obj)}</b></div>
      <div class="dv-live">FPS <b data-live="fps">0</b> · XZ <b data-live="pos">${p.x.toFixed(1)}, ${p.z.toFixed(1)}</b>${g.godMode ? ' · <b class="on">GOD</b>' : ''}${g.freeCam ? ' · <b class="on">FREECAM</b>' : ''}</div>`;
    this.el.querySelectorAll('.dv-b[data-act="freecam"]').forEach((b) => { b.textContent = `${t('dev.freeCam')}: ${g.freeCam ? t('common.on') : t('common.off')}`; b.classList.toggle('on', !!g.freeCam); });
    this.el.querySelectorAll('.dv-b[data-act="god"]').forEach((b) => { b.textContent = `${t('dev.godMode')}: ${g.godMode ? t('common.on') : t('common.off')}`; b.classList.toggle('on', g.godMode); });
  }

  update(dt) {
    if (!this.open) return;
    this._t += dt;
    if (this._t < 0.25) return;
    this._t = 0;
    const f = this.el.querySelector('[data-live="fps"]');
    if (f) f.textContent = Math.round(this.game.fps);
    const p = this.el.querySelector('[data-live="pos"]');
    if (p) { const v = this.game.freeCam ? this.game.freeCam.pos : this.game.player.position; p.textContent = `${v.x.toFixed(1)}, ${v.z.toFixed(1)}`; }
    const key = `${this.game.episode?.id}:${this.game.state?.level}:${this.game.mode}:${!!this.game.minigame}:${this.game.state?.objectives?.active}`;
    if (key !== this._lastKey) { this._lastKey = key; this.rebuild(); }
  }
}
