import * as THREE from 'three';
import { t, tr, has } from '../i18n/i18n.js';
import { GENERIC } from './GenericInteractions.js';

// Picks the single best thing to interact with: close, in front of the
// player/camera, and visible. Handles story interactables, NPCs, Focus
// Mode anomalies, and the generic "interact with anything" props.

export class InteractionSystem {
  constructor(game) {
    this.game = game;
    this.current = null;
    this._v = new THREE.Vector3();
    this._cycle = new Map(); // generic id → line index
  }

  candidates() {
    const g = this.game;
    const list = [];
    const world = g.worldId;
    for (const def of g.episode.interactables) {
      if ((def.world || world) !== world) continue;
      const ent = g.env.entities.get(def.id);
      if (!ent) continue;
      if (def.visibleWhen && !g.state.test(def.visibleWhen)) continue;
      list.push({ kind: 'object', def, anchor: ent.anchor, radius: def.radius || 1.6 });
    }
    for (const npc of g.npcs) {
      if (npc.def.interactive === false || npc.external) continue;
      list.push({ kind: 'npc', npc, def: npc.def, anchor: npc.anchor, radius: npc.radius });
    }
    for (const gen of g.env.generics) {
      const spec = GENERIC[gen.type];
      if (!spec) continue;
      const anchor = gen.dynamic ? this._v.clone().copy(gen.dynamic.obj.position).setY(spec.anchorY ?? 0.5) : gen.anchor;
      list.push({ kind: 'generic', gen, spec, def: { id: gen.id }, anchor, radius: spec.radius || 1.4 });
    }
    return list;
  }

  update() {
    const g = this.game;
    const p = g.player.position;
    const fwd = new THREE.Vector3(Math.sin(g.player.yaw), 0, Math.cos(g.player.yaw));
    const camF = new THREE.Vector3(); g.cameraCtl.camera.getWorldDirection(camF); camF.y = 0; camF.normalize();
    let best = null, bestScore = Infinity;
    const dir = new THREE.Vector3();
    for (const c of this.candidates()) {
      const dx = c.anchor.x - p.x, dz = c.anchor.z - p.z;
      const dh = Math.hypot(dx, dz);
      const dy = Math.max(0, Math.abs(c.anchor.y - 1.2) - 0.8);
      const d = Math.hypot(dh, dy * 0.5);
      if (d > c.radius) continue;
      dir.set(dx, 0, dz).normalize();
      const facing = Math.max(fwd.dot(dir), camF.dot(dir));
      if (facing < -0.2 && dh > 0.9) continue;
      // people first, story objects next, generic props last
      const bias = c.kind === 'npc' ? 1.3 : c.kind === 'object' ? 0.5 : 0;
      const score = d - facing * 1.2 - bias;
      if (score < bestScore) { bestScore = score; best = c; }
    }
    this.current = best;
    return best;
  }

  anomalyFor(c) {
    const a = c && c.def && c.def.anomaly;
    if (!a) return null;
    const s = this.game.state;
    if (!s.test(a.activeWhen) || s.anomalies.includes(a.id)) return null;
    return a;
  }

  labelFor(c) {
    const g = this.game;
    if (c.kind === 'npc') return t(c.npc.nameKey || `characters.${c.npc.id}`);
    if (c.kind === 'generic') return t(`gameplay.generic.${c.gen.type}.label`);
    const k = `gameplay.${g.episode.id}.interact.${c.def.id}.label`;
    return has(k) ? t(k) : String(c.def.id).replace(/_/g, ' ');
  }

  promptFor(c, focusOn) {
    if (!c) return null;
    if (c.kind === 'npc') return { verb: t('common.verbs.talk'), label: this.labelFor(c) };
    if (c.kind === 'generic') return { verb: t(`common.verbs.${c.spec.prompt || 'look'}`), label: this.labelFor(c) };
    const a = this.anomalyFor(c);
    if (a && focusOn) return { verb: t('common.verbs.noteAnomaly'), label: this.labelFor(c), anomaly: true };
    return { verb: t(`common.verbs.${c.def.prompt || 'use'}`), label: this.labelFor(c) };
  }

  async interact(c, focusOn) {
    const g = this.game;
    if (g.player.bike) { g.player.dismount(); g.audio.play('step'); return; }
    if (!c) return;
    if (c.kind === 'npc') {
      c.npc.talking = true;
      g.cameraCtl.focusPoint = c.npc.anchor.clone();
      try { await g.episodeMgr.runVariants(c.def.interact); }
      finally { c.npc.talking = false; g.cameraCtl.focusPoint = null; }
      return;
    }
    if (c.kind === 'generic') return this.genericAction(c);
    const a = this.anomalyFor(c);
    if (a && focusOn) {
      await g.ui.thought(t(`gameplay.${g.episode.id}.interact.${c.def.id}.focus`), g);
      await g.episodeMgr.run([{ anomaly: a.id }]);
      return;
    }
    await g.episodeMgr.runVariants(c.def.interact);
  }

  nextLine(c) {
    const lines = tr(`gameplay.generic.${c.gen.type}.lines`);
    const arr = Array.isArray(lines) ? lines : [String(lines)];
    const i = this._cycle.get(c.gen.id) || 0;
    this._cycle.set(c.gen.id, i + 1);
    return arr[i % arr.length];
  }

  async genericAction(c) {
    const g = this.game;
    const spec = c.spec;
    if (spec.sfx) g.audio.play(spec.sfx);
    switch (spec.action) {
      case 'sit': {
        const seat = c.gen.seat;
        const taken = g.npcs.some((n) => Math.hypot(n.object.position.x - seat.x, n.object.position.z - seat.z) < 0.6);
        if (taken) { await g.ui.thought(t('gameplay.generic.seatTaken'), g); return; }
        g.player.sit(seat);
        g.audio.play('step');
        return;
      }
      case 'drink': g.audio.play('drink'); break;
      case 'knock': g.audio.play('knock'); break;
      case 'pet': g.audio.play('meow'); break;
      case 'ring': g.audio.play('bell'); break;
      case 'ride': {
        g.player.mount(c.gen.object);
        g.audio.play('bell');
        g.ui.toast?.(t('gameplay.generic.rideHint'), 'hint');
        return;
      }
      case 'kick': {
        if (c.gen.dynamic && g.env.kick) g.env.kick(c.gen.dynamic, g.player.position.x, g.player.position.z, 7);
        g.audio.play('kick');
        g.player.model.poseFlash = 0.3;
        return;
      }
      default: break;
    }
    await g.ui.thought(this.nextLine(c), g);
  }

  async inspect(c, focusOn) {
    const g = this.game;
    if (!c) return;
    if (c.kind === 'npc') return this.interact(c, focusOn);
    if (c.kind === 'generic') { await g.ui.thought(this.nextLine(c), g); return; }
    const a = this.anomalyFor(c);
    if (a && focusOn) return this.interact(c, focusOn);
    let text = t(`gameplay.${g.episode.id}.interact.${c.def.id}.inspect`);
    if (a && !focusOn) text += ' ' + t('gameplay.generic.feelsOff');
    await g.ui.thought(text, g);
  }
}
