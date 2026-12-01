// Lightweight 2D (XZ) collision world: circle player vs. axis-aligned and
// rotated boxes. Reliable, cheap, and plenty for an indoor episodic game.
// Swap for a physics engine (Rapier) only if we ever need stacking/props.

export class CollisionWorld {
  constructor() { this.boxes = []; }

  clear() { this.boxes = []; }

  // center x,z ; half extents hx,hz ; rotation (y) in radians
  addBox(x, z, hx, hz, rot = 0, tag = null) {
    const b = { x, z, hx, hz, rot, cos: Math.cos(rot), sin: Math.sin(rot), tag, enabled: true };
    this.boxes.push(b);
    return b;
  }

  remove(b) { const i = this.boxes.indexOf(b); if (i >= 0) this.boxes.splice(i, 1); }

  // Push circle out of all boxes. Returns corrected {x,z} and whether it hit.
  resolve(px, pz, r) {
    let hit = false;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (const b of this.boxes) {
        if (!b.enabled) continue;
        // into box local space
        const dx = px - b.x, dz = pz - b.z;
        const lx = dx * b.cos - dz * b.sin;
        const lz = dx * b.sin + dz * b.cos;
        if (Math.abs(lx) > b.hx + r || Math.abs(lz) > b.hz + r) continue;
        const cx = Math.max(-b.hx, Math.min(b.hx, lx));
        const cz = Math.max(-b.hz, Math.min(b.hz, lz));
        let ox = lx - cx, oz = lz - cz;
        let d2 = ox * ox + oz * oz;
        let nlx, nlz;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          if (d >= r) continue;
          const push = r - d;
          nlx = lx + (ox / d) * push; nlz = lz + (oz / d) * push;
        } else {
          // centre inside the box: push out along the shallowest axis
          const px2 = b.hx - Math.abs(lx), pz2 = b.hz - Math.abs(lz);
          if (px2 < pz2) { nlx = Math.sign(lx || 1) * (b.hx + r); nlz = lz; }
          else { nlz = Math.sign(lz || 1) * (b.hz + r); nlx = lx; }
        }
        // back to world
        px = b.x + nlx * b.cos + nlz * b.sin;
        pz = b.z - nlx * b.sin + nlz * b.cos;
        hit = moved = true;
      }
      if (!moved) break;
    }
    return { x: px, z: pz, hit };
  }
}
