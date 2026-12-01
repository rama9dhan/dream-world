// Interprets the episode's data-driven command lists.
// It never contains story text itself — every string is looked up in the
// locale files at display time (gameplay.<ep>.* and dialogue.<ep>.*).

import { t, tr } from '../i18n/i18n.js';

export class EpisodeManager {
  constructor(game) {
    this.game = game;
    this.depth = 0;
  }

  get ep() { return this.game.episode; }
  get busy() { return this.depth > 0; }
  get state() { return this.game.state; }

  k(path) { return `gameplay.${this.ep.id}.${path}`; }

  pickVariant(variants) {
    if (!variants) return null;
    return variants.find((v) => this.state.test(v.when)) || null;
  }

  async runVariants(variants) {
    const v = this.pickVariant(variants);
    if (v) await this.run(v.do);
  }

  dialogueLines(id) {
    const raw = tr(`dialogue.${this.ep.id}.${id}`);
    if (!Array.isArray(raw)) return [{ who: 'system', text: String(raw) }];
    return raw.map((l) => (Array.isArray(l) ? { who: l[0], text: l[1], hint: l[2] } : { who: 'system', text: String(l) }));
  }

  async run(commands = []) {
    const g = this.game;
    const ui = g.ui;
    const runToken = g.runToken;
    this.depth++;
    let lookAt = null;
    try {
      for (const c of commands) {
        if (g.runToken !== runToken) return; // a level change happened mid-script
        if (c.say) await ui.dialogue(this.dialogueLines(c.say), this.ep.speakers, g);
        else if (c.message) await ui.crt(tr(this.k(`crt.${c.message}`)));
        else if (c.document) await ui.document(this.documentFor(c.document));
        else if (c.note) await ui.thought(t(this.k(`notes.${c.note}`)), g);
        else if (c.narrate) await ui.dialogue(this.narration(c.narrate), this.ep.speakers, g);
        else if (c.if) { await this.run(this.state.test(c.if) ? (c.then || []) : (c.else || [])); if (g.runToken !== runToken) return; }
        else if (c.memory) g.giveMemory(c.memory);
        else if (c.choice) {
          const def = this.ep.choices?.[c.choice];
          if (def) {
            const pick = await ui.choice(t(this.k(`choices.${c.choice}.title`)), def.options.map((o) => ({ id: o.id, label: t(this.k(`choices.${c.choice}.${o.id}`)), sub: t(this.k(`choices.${c.choice}.${o.id}_sub`)) })));
            const opt = def.options.find((o) => o.id === pick);
            if (opt) { await this.run(opt.do); return; }
          }
        }
        else if (c.endGame) { await g.endGame(c.endGame); return; }
        else if (c.achieve) g.achieve(c.achieve);
        else if (c.flag) this.state.flags.add(c.flag);
        else if (c.unflag) this.state.flags.delete(c.unflag);
        else if (c.give) {
          this.state.give(c.give);
          ui.itemToast(this.itemInfo(c.give));
          if (c.give === 'id_card') g.player.model.setCardVisible(true);
        }
        else if (c.objective) {
          this.state.setObjective(c.objective);
          ui.objective(this.objectiveText(c.objective), true);
          g.audio.play('objective');
        }
        else if (c.complete) { const txt = this.objectiveText(c.complete); this.state.complete(c.complete); ui.objectiveDone(txt); }
        else if (c.stage) { this.state.stage = c.stage; ui.stageTitle(t(this.k(`stages.${c.stage}`))); }
        else if (c.puzzle) await g.openPuzzle(c.puzzle);
        else if (c.anomaly) await this.noteAnomaly(c.anomaly);
        else if (c.counter) await this.bumpCounter(c.counter);
        else if (c.reveal) g.revealEntity(c.reveal);
        else if (c.sfx) g.audio.play(c.sfx);
        else if (c.save) g.save();
        else if (c.wait) await new Promise((r) => setTimeout(r, c.wait));
        else if (c.lookAt) { lookAt = c.lookAt; g.cameraCtl.focusPoint = new g.THREE.Vector3(...c.lookAt); }
        else if (c.completeLevel) g.completeCurrentLevel();
        else if (c.nextLevel) { await g.offerNextLevel(); return; }
        else if (c.goto) { await g.gotoLevel(c.goto); return; }
        else if (c.minigame) {
          const r = await g.runMinigame(c.minigame);
          if (g.runToken !== runToken) return;
          if (r === 'win' && c.win) await this.run(c.win);
          else if (r === 'lose' && c.lose) await this.run(c.lose);
        }
        else if (c.endEpisode) { await g.endEpisode(c.endEpisode); return; }
        g.refreshWorld();
      }
    } finally {
      if (g.runToken === runToken) this.depth = Math.max(0, this.depth - 1);
      if (lookAt && g.runToken === runToken) g.cameraCtl.focusPoint = null;
      if (g.runToken === runToken) {
        g.refreshWorld();
        ui.objective(this.objectiveText(this.state.objectives.active), false);
      }
    }
  }

  narration(id) {
    const raw = tr(this.k(`narration.${id}`));
    const arr = Array.isArray(raw) ? raw : [String(raw)];
    return arr.map((text) => ({ who: 'system', text }));
  }

  documentFor(id) {
    const d = tr(this.k(`documents.${id}`));
    return { title: d.title || '', body: d.body || [], stamp: d.stamp || null };
  }

  itemInfo(id) {
    const it = this.ep.items[id];
    if (!it) return null;
    return { icon: it.icon, name: t(this.k(`items.${id}.name`)), desc: t(this.k(`items.${id}.desc`)), document: it.document };
  }

  objectiveText(id) {
    if (!id) return null;
    const o = this.ep.objectives[id];
    if (!o) return null;
    const text = t(this.k(`objectives.${id}`));
    if (o.counter === 'anomalies') return `${text}  (${this.state.anomalies.length}/${o.target})`;
    if (o.counter) {
      const flags = this.ep.counters?.[o.counter] || [];
      return `${text}  (${flags.filter((f) => this.state.flags.has(f)).length}/${o.target})`;
    }
    return text;
  }

  async bumpCounter(id) {
    const g = this.game;
    g.audio.play('correct');
    g.ui.objective(this.objectiveText(this.state.objectives.active), false);
    for (const rule of this.ep.onCounter?.[id] || []) {
      if (this.state.test(rule.when)) { await this.run(rule.do); break; }
    }
  }

  async noteAnomaly(id) {
    const g = this.game;
    if (!this.state.noteAnomaly(id)) return;
    g.audio.play('anomaly');
    g.pulseAnomaly();
    g.ui.anomalyCard(t(this.k(`anomalies.${id}`)), this.state.anomalies.length, this.ep.anomalies.length);
    g.ui.objective(this.objectiveText(this.state.objectives.active), false);
    g.save();
    for (const rule of this.ep.onAnomaly || []) {
      if (this.state.test(rule.when)) { await this.run(rule.do); break; }
    }
  }
}
