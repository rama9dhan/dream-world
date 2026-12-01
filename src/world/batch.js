import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Static batching: merges every plain mesh under `root` that shares a
// material (and shadow flags) into one mesh. Turns ~1000 draw calls into
// a few dozen — important for phones. Skips anything flagged
// userData.dynamic / keep, multi-material meshes and non-indexed mixes.

export function batchStatic(root, target) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  const consumed = [];
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.isInstancedMesh || o.isSkinnedMesh) return;
    let p = o; let skip = false;
    while (p && p !== root) { if (p.userData.dynamic || p.userData.keep) { skip = true; break; } p = p.parent; }
    if (skip || !o.geometry.index) return;
    const key = `${o.material.uuid}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}|${o.userData.noOutline ? 1 : 0}|${o.renderOrder}`;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, noOutline: !!o.userData.noOutline, ro: o.renderOrder, geos: [] });
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    // keep a consistent attribute set
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    buckets.get(key).geos.push(g);
    consumed.push(o);
  });
  for (const o of consumed) o.parent.remove(o);
  let count = 0;
  for (const b of buckets.values()) {
    const merged = mergeGeometries(b.geos, false);
    b.geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const m = new THREE.Mesh(merged, b.mat);
    m.castShadow = b.cast; m.receiveShadow = b.recv; m.renderOrder = b.ro;
    if (b.noOutline) m.userData.noOutline = true;
    target.add(m);
    count++;
  }
  return { meshes: consumed.length, batches: count };
}
