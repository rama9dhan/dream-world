import * as THREE from 'three';
import { CharacterModel } from './CharacterModel.js';
import { PLAYER_LOOK } from '../data/characters.js';

// Third-person movement relative to the camera, with acceleration,
// smooth turning, run, jump and circle-vs-box collision.

const WALK = 2.5, RUN = 4.6, ACCEL = 14, DECEL = 12, TURN = 12;
const GRAVITY = 16, JUMP_V = 4.6, RADIUS = 0.3;

export class PlayerController {
  constructor(collision, audio) {
    this.collision = collision;
    this.audio = audio;
    this.model = new CharacterModel(PLAYER_LOOK);
    this.model.setCardVisible(false);
    this.object = this.model.root;
    this.position = this.object.position;
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.vy = 0;
    this.grounded = true;
    this.speed = 0;
    this.frozen = false;
    this.noclip = false;     // dev: God Mode walks through walls
    this.seated = null;      // {x, z, yaw} while sitting on a chair/bench
    this.external = false;   // a mini-game is driving the model
    this._stepPhase = 0;
  }

  sit(seat) {
    this.seated = { ...seat, from: { x: this.position.x, z: this.position.z } };
    this.position.set(seat.x, 0, seat.z);
    this.yaw = seat.yaw; this.object.rotation.y = seat.yaw;
    this.velocity.set(0, 0, 0);
  }

  standUp() {
    if (!this.seated) return;
    const s = this.seated;
    this.seated = null;
    // step out in front of the seat
    const fx = this.position.x + Math.sin(s.yaw) * 0.55, fz = this.position.z + Math.cos(s.yaw) * 0.55;
    const res = this.collision.resolve(fx, fz, RADIUS);
    this.position.x = res.x; this.position.z = res.z;
  }

  place(x, z, yaw) {
    this.seated = null;
    this.position.set(x, 0, z);
    this.yaw = yaw; this.object.rotation.y = yaw;
    this.velocity.set(0, 0, 0); this.vy = 0;
  }

  update(dt, input, cameraYaw) {
    if (this.external) return;
    if (this.seated) {
      const wants = !this.frozen && (Math.hypot(input.move.x, input.move.y) > 0.35 || input.pressed.jump);
      if (wants) this.standUp();
      else { this.speed = 0; this.model.update(dt, { pose: 'sit' }); return; }
    }
    let mx = 0, my = 0, run = false, jump = false;
    if (!this.frozen) {
      mx = input.move.x; my = input.move.y;
      run = input.held.run; jump = input.pressed.jump;
    }
    // camera-relative direction. Camera looks along -Z at yaw 0.
    const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
    const dx = mx * cos - my * sin;
    const dz = -mx * sin - my * cos;
    const mag = Math.min(1, Math.hypot(mx, my));
    const target = (run ? RUN : WALK) * mag;
    const tx = mag > 0.01 ? (dx / Math.hypot(dx, dz)) * target : 0;
    const tz = mag > 0.01 ? (dz / Math.hypot(dx, dz)) * target : 0;
    const k = 1 - Math.exp(-(mag > 0.01 ? ACCEL : DECEL) * dt);
    this.velocity.x += (tx - this.velocity.x) * k;
    this.velocity.z += (tz - this.velocity.z) * k;

    // turn toward movement
    const hs = Math.hypot(this.velocity.x, this.velocity.z);
    if (hs > 0.15) {
      const want = Math.atan2(this.velocity.x, this.velocity.z);
      let d = want - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, TURN * dt);
    }
    this.object.rotation.y = this.yaw;

    // integrate + collide
    let nx = this.position.x + this.velocity.x * dt;
    let nz = this.position.z + this.velocity.z * dt;
    const res = this.noclip ? { x: nx, z: nz, hit: false } : this.collision.resolve(nx, nz, RADIUS);
    // kill velocity into walls so we slide instead of sticking
    const realVx = (res.x - this.position.x) / Math.max(dt, 1e-4);
    const realVz = (res.z - this.position.z) / Math.max(dt, 1e-4);
    if (res.hit) { this.velocity.x = realVx; this.velocity.z = realVz; }
    this.position.x = res.x; this.position.z = res.z;

    // vertical
    if (jump && this.grounded) { this.vy = JUMP_V; this.grounded = false; this.audio.play('step'); }
    this.vy -= GRAVITY * dt;
    this.position.y += this.vy * dt;
    if (this.position.y <= 0) {
      if (!this.grounded) this.audio.play('step');
      this.position.y = 0; this.vy = 0; this.grounded = true;
    }

    this.speed = Math.hypot(this.velocity.x, this.velocity.z);
    // footsteps synced to the stride
    if (this.grounded && this.speed > 0.4) {
      const prev = this._stepPhase;
      this._stepPhase = this.model.phase / Math.PI;
      if (Math.floor(prev) !== Math.floor(this._stepPhase)) this.audio.play('step');
    }
    this.model.update(dt, { speed: this.speed, airborne: !this.grounded });
  }
}
