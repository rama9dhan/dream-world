import * as THREE from 'three';

// Over-the-shoulder follow camera:
// - orbit with mouse / right stick / touch drag
// - gently swings behind the player while walking (Messenger-style)
// - pulls in when a wall or column is between camera and player
// - can "frame" a point of interest during dialogue

export class CameraController {
  constructor(aspect) {
    this.camera = new THREE.PerspectiveCamera(66, aspect, 0.25, 80);
    this.yaw = Math.PI;      // camera sits behind the player
    this.pitch = 0.32;       // radians, looking slightly down
    this.distance = 3.6;
    this.currentDist = 3.6;
    this.target = new THREE.Vector3();
    this.smoothTarget = new THREE.Vector3();
    this.idleLook = 0;
    this.ray = new THREE.Raycaster();
    this.blockers = [];
    this.focusPoint = null;   // optional Vector3 to look at (dialogue)
    this.shake = 0;
    this.roomHeight = 3.8;
    this._tmp = new THREE.Vector3();
  }

  setAspect(a) {
    this.camera.aspect = a;
    // a little wider on portrait phones so you can still see the room
    this.camera.fov = a < 1 ? 82 : 74;
    this.camera.updateProjectionMatrix();
  }

  snapBehind(player) {
    this.yaw = player.yaw + Math.PI;
    this.smoothTarget.copy(player.position).add(new THREE.Vector3(0, 1.45, 0));
  }

  update(dt, input, player, { allowLook = true } = {}) {
    const lx = allowLook ? input.look.x : 0;
    const ly = allowLook ? input.look.y : 0;
    this.yaw -= lx;
    this.pitch = THREE.MathUtils.clamp(this.pitch + ly, -0.25, 1.05);
    if (Math.abs(lx) + Math.abs(ly) > 0.0005) this.idleLook = 0; else this.idleLook += dt;

    // auto-follow: when moving and the player hasn't touched the camera for a bit,
    // ease the camera back behind them
    if (player.speed > 1.0 && this.idleLook > 1.2 && !this.focusPoint) {
      const behind = player.yaw + Math.PI;
      let d = behind - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 1.1 * Math.min(1, player.speed / 3));
      this.pitch += (0.3 - this.pitch) * Math.min(1, dt * 0.8);
    }

    // follow target (head height), slightly to the right for a shoulder framing
    const head = this._tmp.copy(player.position); head.y += 1.42;
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    head.addScaledVector(right, 0.32);
    this.smoothTarget.lerp(head, 1 - Math.exp(-dt * 12));
    this.target.copy(this.smoothTarget);

    let lookAt = this.target;
    let dist = this.distance;
    if (this.focusPoint) {
      // dialogue framing: pull closer and bias the look toward the speaker
      lookAt = this.target.clone().lerp(this.focusPoint, 0.45);
      dist = 2.7;
    }

    const cp = Math.cos(this.pitch);
    const dir = new THREE.Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);

    // collision: shorten the boom if something is in the way
    this.ray.set(this.target, dir);
    this.ray.far = dist + 0.3;
    const hits = this.ray.intersectObjects(this.blockers, false);
    let want = dist;
    if (hits.length) want = Math.max(0.6, hits[0].distance - 0.3);
    // pull in fast, ease out slowly
    const k = want < this.currentDist ? 18 : 3.5;
    this.currentDist += (want - this.currentDist) * Math.min(1, dt * k);

    const pos = this.target.clone().addScaledVector(dir, this.currentDist);
    pos.y = Math.min(pos.y, this.roomHeight - 0.25);
    pos.y = Math.max(pos.y, 0.25);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      pos.x += (Math.random() - 0.5) * this.shake * 0.08;
      pos.y += (Math.random() - 0.5) * this.shake * 0.08;
    }
    this.camera.position.copy(pos);
    this.camera.lookAt(lookAt);
  }
}
