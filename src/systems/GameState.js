// Progress state for one episode run. Serializable for the save system.
// Objective, Inventory and Anomaly systems are thin views over this state.

export class GameState {
  constructor(episodeId, levelId = null) {
    this.episode = episodeId;
    this.level = levelId;
    this.stage = null;
    this.flags = new Set();
    this.inventory = [];
    this.objectives = { active: null, done: [] };
    this.anomalies = [];
    this.puzzles = {};       // puzzleId -> progress object
    this.player = null;      // {x,z,yaw}
    this.playTime = 0;
  }

  // ── conditions
  test(cond) {
    if (!cond || !cond.length) return true;
    return cond.every((c) => this._one(c));
  }
  _one(c) {
    if (c.startsWith('!')) return !this._one(c.slice(1));
    if (c.startsWith('item:')) return this.inventory.includes(c.slice(5));
    if (c.startsWith('anomaly:')) return this.anomalies.includes(c.slice(8));
    const m = c.match(/^(\w+)\s*(>=|<=|==|>|<)\s*(\d+)$/);
    if (m) {
      const v = m[1] === 'anomalies' ? this.anomalies.length : (this.counters?.[m[1]] ?? Number(this.flags.has(m[1])));
      const n = Number(m[3]);
      return { '>=': v >= n, '<=': v <= n, '==': v === n, '>': v > n, '<': v < n }[m[2]];
    }
    return this.flags.has(c);
  }

  // ── inventory
  give(id) { if (!this.inventory.includes(id)) this.inventory.push(id); }
  has(id) { return this.inventory.includes(id); }

  // ── objectives
  setObjective(id) { this.objectives.active = id; }
  complete(id) {
    if (!this.objectives.done.includes(id)) this.objectives.done.push(id);
    if (this.objectives.active === id) this.objectives.active = null;
  }

  // ── anomalies
  noteAnomaly(id) {
    if (this.anomalies.includes(id)) return false;
    this.anomalies.push(id);
    return true;
  }

  serialize() {
    return {
      episode: this.episode, level: this.level, stage: this.stage, flags: [...this.flags], inventory: [...this.inventory],
      objectives: { active: this.objectives.active, done: [...this.objectives.done] },
      anomalies: [...this.anomalies], puzzles: this.puzzles, player: this.player, playTime: this.playTime,
    };
  }

  /** Fresh state for starting a level directly (the level's `preset`). */
  static fromPreset(episodeId, level) {
    const s = new GameState(episodeId, level.id);
    const p = level.preset || {};
    s.flags = new Set(p.flags || []);
    s.inventory = [...(p.items || [])];
    s.objectives = { active: null, done: [...(p.done || [])] };
    s.anomalies = [...(p.anomalies || [])];
    s.stage = p.stage || null;
    return s;
  }

  static from(data) {
    const s = new GameState(data.episode, data.level || null);
    s.stage = data.stage;
    s.flags = new Set(data.flags || []);
    s.inventory = data.inventory || [];
    s.objectives = data.objectives || { active: null, done: [] };
    s.anomalies = data.anomalies || [];
    s.puzzles = data.puzzles || {};
    s.player = data.player || null;
    s.playTime = data.playTime || 0;
    return s;
  }
}
