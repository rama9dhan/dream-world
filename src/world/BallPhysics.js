import * as THREE from 'three';

// Shared football physics (XZ collision world + vertical axis):
// gravity, ground bounce, rolling friction, spin, wall reflection with
// restitution, sub-stepping so a hard kick never tunnels, and a blob shadow.

const R = 0.17, G = 9.8, E_WALL = 0.55, E_GROUND = 0.52;
let shadowMat = null;

export function initBall(d) {
  d.h = d.h || 0; d.vy = d.vy || 0; d.R = R;
  if (!shadowMat) shadowMat = new THREE.MeshBasicMaterial({ color: '#1b2420', transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 });
  const s = new THREE.Mesh(new THREE.CircleGeometry(R * 1.05, 16), shadowMat);
  s.rotation.x = -Math.PI / 2; s.position.y = 0.025; s.userData.noOutline = true; s.renderOrder = 1;
  d.obj.add(s); d.shadow = s;
}

export function kickBall(d, fromX, fromZ, power = 6, loft = 0.28) {
  const o = d.obj.position;
  const dir = new THREE.Vector2(o.x - fromX, o.z - fromZ);
  if (dir.lengthSq() < 1e-4) dir.set(0, 1);
  dir.normalize().multiplyScalar(power);
  d.vel.copy(dir);
  d.vy = power * loft * (0.7 + Math.random() * 0.5);
  d.h = Math.max(d.h || 0, 0.001);
}

export function stepBall(d, dt, collision, onBounce) {
  if (!d.shadow) initBall(d);
  const p = d.obj.position;
  const speed0 = d.vel.length();
  const n = Math.max(1, Math.ceil((speed0 * dt) / 0.07));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    // horizontal
    const nx = p.x + d.vel.x * h, nz = p.z + d.vel.y * h;
    const res = collision.resolve(nx, nz, R);
    if (res.hit) {
      let nrx = res.x - nx, nrz = res.z - nz; const nl = Math.hypot(nrx, nrz);
      if (nl > 1e-5) {
        nrx /= nl; nrz /= nl;
        const vn = d.vel.x * nrx + d.vel.y * nrz;
        if (vn < 0) { d.vel.x -= (1 + E_WALL) * vn * nrx; d.vel.y -= (1 + E_WALL) * vn * nrz; d.vel.multiplyScalar(0.92); if (-vn > 1.2) onBounce?.(Math.min(1, -vn / 6)); }
      }
    }
    p.x = res.x; p.z = res.z;
    // vertical
    if (d.h > 0 || d.vy !== 0) {
      d.vy -= G * h; d.h += d.vy * h;
      if (d.h <= 0) {
        d.h = 0;
        if (d.vy < -0.9) { if (-d.vy > 1.4) onBounce?.(Math.min(1, -d.vy / 6)); d.vy = -d.vy * E_GROUND; d.vel.multiplyScalar(0.9); } else d.vy = 0;
      }
    }
    const onGround = d.h <= 0.002;
    d.vel.multiplyScalar(Math.exp(-h * (onGround ? 1.15 : 0.12)));
  }
  if (d.vel.lengthSq() < 4e-4 && d.h <= 0.002) { d.vel.set(0, 0); d.vy = 0; }
  p.y = d.h;
  // keep the whole ball above ground (no sinking): ball body is built with its centre at y = R
  const sp = d.vel.length();
  const inner = d.obj.userData.inner;
  if (inner && sp > 0.01) {
    const axis = new THREE.Vector3(d.vel.y, 0, -d.vel.x).normalize();
    inner.rotateOnWorldAxis(axis, -(sp * dt) / R);
  }
  if (d.shadow) {
    d.shadow.position.y = 0.025 - p.y;
    const k = 1 / (1 + d.h * 1.4);
    d.shadow.scale.setScalar(k); d.shadow.material.opacity = 0.38 * k;
  }
}
