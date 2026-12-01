import * as THREE from 'three';
import { CharacterModel } from '../player/CharacterModel.js';
import { CHARACTERS } from '../data/characters.js';

// A placed, talkable character. Behaviour is light: idle pose,
// head-tracking the player, a "…" bubble when in range, optional
// wandering. Mini-games can take control by setting `external = true`
// and driving `object` / `drive` themselves.

export class NPC {
  constructor(def, collision) {
    this.def = def;
    this.id = def.id;
    const ch = CHARACTERS[def.character || def.id];
    this.look = { ...(ch?.look || {}), ...(def.look || {}) };
    this.nameKey = def.name || ch?.name || null;
    this.model = new CharacterModel(this.look);
    this.object = this.model.root;
    this.object.position.set(...def.position);
    this.home = new THREE.Vector3(...def.position);
    this.baseYaw = def.facing || 0;
    this.object.rotation.y = this.baseYaw;
    this.pose = def.pose || 'stand';
    this.behavior = def.behavior || 'idle';
    this.stare = false;
    this.talking = false;
    this.external = false;
    this.drive = { pose: 'stand', speed: 0, airborne: false, poseAmt: 0, wobble: 0 };
    this.anchor = new THREE.Vector3();
    this.radius = def.radius || 2.5;
    this.collision = collision;
    this.collider = collision.addBox(def.position[0], def.position[2], 0.28, 0.28, 0, `npc:${def.id}`);
    this._wander = { t: 2 + Math.random() * 3, target: null };
    this._updateAnchor();
  }

  get height() { return (this.look.height || 1); }

  _updateAnchor() {
    const sitting = this.pose === 'sit' || this.pose === 'type' || this.pose === 'sitFloor';
    const h = this.height * (sitting ? (this.pose === 'sitFloor' ? 1.05 : 1.45) : 1.95) * (0.92 + 0.08 * (this.look.headScale || 1));
    this.anchor.set(this.object.position.x, h, this.object.position.z);
  }

  setPosition(x, z) {
    this.object.position.x = x; this.object.position.z = z;
    this.collider.x = x; this.collider.z = z;
  }

  dispose() { this.collision.remove(this.collider); }

  update(dt, player) {
    if (this.external) {
      this.model.update(dt, this.drive);
      this.collider.enabled = false;
      this._updateAnchor();
      return;
    }
    this.collider.enabled = true;
    const dx = player.position.x - this.object.position.x;
    const dz = player.position.z - this.object.position.z;
    const dist = Math.hypot(dx, dz);
    let lookAt = null;
    if (dist < 4.5 || this.stare || this.talking) {
      const ang = Math.atan2(dx, dz) - this.object.rotation.y;
      lookAt = Math.atan2(Math.sin(ang), Math.cos(ang));
    }
    let speed = 0;
    const standing = this.pose === 'stand' || this.pose === 'wave' || this.pose === 'cheer';
    if (this.behavior === 'wander' && standing && !this.talking && dist > 2.2) {
      const w = this._wander;
      if (!w.target) {
        w.t -= dt;
        if (w.t <= 0) {
          const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * (this.def.wanderRadius || 2);
          w.target = new THREE.Vector2(this.home.x + Math.cos(a) * r, this.home.z + Math.sin(a) * r);
        }
      } else {
        const tx = w.target.x - this.object.position.x, tz = w.target.y - this.object.position.z;
        const d = Math.hypot(tx, tz);
        if (d < 0.1) { w.target = null; w.t = 2 + Math.random() * 4; }
        else {
          speed = 1.1;
          const yaw = Math.atan2(tx, tz);
          let dy = yaw - this.object.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          this.object.rotation.y += dy * Math.min(1, dt * 5);
          const nx = this.object.position.x + Math.sin(this.object.rotation.y) * speed * dt;
          const nz = this.object.position.z + Math.cos(this.object.rotation.y) * speed * dt;
          this.collider.enabled = false;
          const res = this.collision.resolve(nx, nz, 0.28);
          this.collider.enabled = true;
          if (res.hit && Math.hypot(res.x - nx, res.z - nz) > 0.05) { w.target = null; w.t = 1; }
          this.setPosition(res.x, res.z);
          lookAt = null;
        }
      }
    }
    if (standing && speed === 0) {
      if (this.talking) {
        const want = Math.atan2(dx, dz);
        let d = want - this.object.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.object.rotation.y += d * Math.min(1, dt * 3);
      } else if (this.behavior !== 'wander') {
        let d = this.baseYaw - this.object.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.object.rotation.y += d * Math.min(1, dt * 1.5);
      }
    }
    let pose = this.talking && this.pose === 'type' ? 'sit' : this.pose;
    if (this.talking && (pose === 'wave' || pose === 'cheer')) pose = 'stand';
    this.model.update(dt, {
      speed, pose, lookAt, talking: this.talking,
      handsBehind: this.def.handsBehind && !this.talking,
      phone: this.behavior === 'phone' && !this.talking && dist > 3,
    });
    this._updateAnchor();
  }
}
