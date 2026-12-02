// Local browser persistence. Everything is wrapped in try/catch because
// storage can be blocked (private mode, sandboxed iframes) — the game
// keeps working, it just won't remember.
//
// Two separate progress stores exist:
//   player → normal progression (dreamworld.progress.player.v2)
//   dev    → Developer Mode testing (dreamworld.progress.dev.v2)
// Developer Mode only ever reads/writes the dev store, so testing can
// never touch a player's real progress.

import { EPISODES, getEpisode } from '../data/registry.js';

const LEGACY_SAVE = 'dreamworld.save.v1';
const SETTINGS_KEY = 'dreamworld.settings.v1';

function safeGet(key) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function safeSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch { return false; }
}
function safeDel(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } }

const empty = () => ({ version: 3, episodes: {}, last: null, unlockAll: false, memories: [], achievements: [], minigames: {}, endings: [] });

export class ProgressStore {
  constructor(namespace = 'player') {
    this.namespace = namespace;
    this.key = `dreamworld.progress.${namespace}.v2`;
    this.data = safeGet(this.key) || null;
    this.memoryOnly = false;
    if (!this.data) {
      this.data = empty();
      if (namespace === 'player') this._migrateLegacy();
    }
    // v2 → v3: cross-episode memory archive, achievements, mini-game records, endings
    const e = empty();
    for (const k of ['memories', 'achievements', 'endings']) if (!Array.isArray(this.data[k])) this.data[k] = e[k];
    if (!this.data.minigames || typeof this.data.minigames !== 'object') this.data.minigames = {};
    this.data.version = 3;
  }

  _migrateLegacy() {
    const old = safeGet(LEGACY_SAVE);
    if (!old || old.episode !== 'ep01') return;
    const flags = new Set(old.flags || []);
    const level = flags.has('sup_after') ? 'l3' : flags.has('card') ? 'l2' : 'l1';
    const done = { l1: [], l2: ['l1'], l3: ['l1', 'l2'] }[level];
    const ep = this._ep('ep01');
    ep.completed = done;
    ep.save = { level, world: 'office', state: { ...old, level } };
    this.data.last = { episode: 'ep01', level };
    this.persist();
  }

  _ep(id) {
    if (!this.data.episodes[id]) this.data.episodes[id] = { completed: [], unlocked: [], save: null };
    return this.data.episodes[id];
  }

  persist() { if (!safeSet(this.key, this.data)) this.memoryOnly = true; }

  // ── queries
  isEpisodeUnlocked(epId) {
    if (this.data.unlockAll) return true;
    const ep = getEpisode(epId);
    if (!ep) return false;
    if (!ep.requires) return true;
    if (this._ep(epId).unlocked.length || this._ep(epId).completed.length) return true;
    return this.isLevelCompleted(ep.requires.episode, ep.requires.level);
  }
  isLevelCompleted(epId, levelId) { return this._ep(epId).completed.includes(levelId); }
  isLevelUnlocked(epId, levelId) {
    if (this.data.unlockAll) return true;
    if (!this.isEpisodeUnlocked(epId)) return false;
    const ep = getEpisode(epId);
    const i = ep.levels.findIndex((l) => l.id === levelId);
    if (i <= 0) return i === 0;
    const rec = this._ep(epId);
    return rec.unlocked.includes(levelId) || rec.completed.includes(levelId) || rec.completed.includes(ep.levels[i - 1].id);
  }
  episodeProgress(epId) {
    const ep = getEpisode(epId);
    const done = ep.levels.filter((l) => this.isLevelCompleted(epId, l.id)).length;
    return { done, total: ep.levels.length, ratio: ep.levels.length ? done / ep.levels.length : 0 };
  }
  hasRun(epId) { return !!(epId ? this._ep(epId).save : this.data.last && this._ep(this.data.last.episode).save); }
  lastRun() {
    const last = this.data.last;
    if (!last) return null;
    const save = this._ep(last.episode).save;
    return save ? { episode: last.episode, ...save } : null;
  }
  runFor(epId) { const s = this._ep(epId).save; return s ? { episode: epId, ...s } : null; }

  // ── mutations
  completeLevel(epId, levelId) {
    const rec = this._ep(epId);
    if (!rec.completed.includes(levelId)) rec.completed.push(levelId);
    const ep = getEpisode(epId);
    const i = ep.levels.findIndex((l) => l.id === levelId);
    const next = ep.levels[i + 1];
    if (next && !rec.unlocked.includes(next.id)) rec.unlocked.push(next.id);
    // finishing an episode unlocks episodes that require it
    for (const other of EPISODES) {
      if (other.requires && other.requires.episode === epId && other.requires.level === levelId) {
        const o = this._ep(other.id);
        if (!o.unlocked.includes(other.levels[0].id)) o.unlocked.push(other.levels[0].id);
      }
    }
    this.persist();
  }
  saveRun(epId, payload) {
    this._ep(epId).save = { ...payload, savedAt: Date.now() };
    this.data.last = { episode: epId, level: payload.level };
    this.persist();
  }
  clearRun(epId) { this._ep(epId).save = null; if (this.data.last?.episode === epId) this.data.last = null; this.persist(); }
  // ── memory archive / achievements / records (shared by all episodes)
  hasMemory(id) { return this.data.memories.includes(id); }
  addMemory(id) { if (this.hasMemory(id)) return false; this.data.memories.push(id); this.persist(); return true; }
  hasAchievement(id) { return this.data.achievements.includes(id); }
  addAchievement(id) { if (this.hasAchievement(id)) return false; this.data.achievements.push(id); this.persist(); return true; }
  recordMinigame(id, result) {
    const r = this.data.minigames[id] || (this.data.minigames[id] = { played: 0, won: 0 });
    r.played++; if (result === 'win') r.won++;
    this.persist();
    return r;
  }
  addEnding(id) { if (!this.data.endings.includes(id)) { this.data.endings.push(id); this.persist(); } }

  setUnlockAll(v) { this.data.unlockAll = !!v; this.persist(); }

  resetLevel(epId, levelId) {
    const rec = this._ep(epId);
    rec.completed = rec.completed.filter((l) => l !== levelId);
    if (rec.save && rec.save.level === levelId) rec.save = null;
    this.persist();
  }
  resetEpisode(epId) {
    this.data.episodes[epId] = { completed: [], unlocked: [], save: null };
    if (this.data.last?.episode === epId) this.data.last = null;
    this.persist();
  }
  resetAll() {
    const keepUnlock = this.namespace === 'dev' ? this.data.unlockAll : false;
    this.data = empty();
    this.data.unlockAll = keepUnlock;
    if (this.namespace === 'player') safeDel(LEGACY_SAVE);
    this.persist();
  }
  snapshot() { return JSON.parse(JSON.stringify(this.data)); }
}

const DEFAULT_SETTINGS = {
  master: 0.8,
  ambience: 0.6,
  music: 0.5,
  sfx: 0.8,
  sensitivity: 1,
  invertY: false,
  touchControls: 'auto', // auto | on | off
};

export class Settings {
  constructor() {
    this.values = { ...DEFAULT_SETTINGS, ...(safeGet(SETTINGS_KEY) || {}) };
    this.listeners = new Set();
  }
  get(k) { return this.values[k]; }
  set(k, v) {
    this.values[k] = v;
    safeSet(SETTINGS_KEY, this.values);
    this.listeners.forEach((fn) => fn(k, v));
  }
  onChange(fn) { this.listeners.add(fn); }
}
