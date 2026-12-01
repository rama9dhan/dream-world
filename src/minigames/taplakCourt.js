import * as THREE from 'three';

// Shared geometry for the Taplak Gunung court so the world (which paints
// it on the ground) and the mini-game (which checks throws and hops) agree.
//
// Court local space: u runs from the start line (u = 0) toward the
// "gunung" (mountain, cell 9); v is lateral. Layout (rows):
//   1 · 2 · 3 · [4|5] · 6 · [7|8] · (9)
// Pairs have two cells side by side; singles are one wide cell.

export const ROWS = [[1], [2], [3], [4, 5], [6], [7, 8], [9]];

export function makeCourt({ origin = [0, 0], yaw = 0, cell = 0.62 } = {}) {
  const cells = {};
  ROWS.forEach((row, i) => {
    const u0 = i * cell, u1 = (i + 1) * cell;
    if (row[0] === 9) {
      cells[9] = { id: 9, row: i, kind: 'gunung', u0, u1: u0 + cell * 1.05, v0: -cell, v1: cell, cu: u0 + cell * 0.42, cv: 0, r: cell * 1.05 };
    } else if (row.length === 2) {
      // left (+v) gets the lower number
      cells[row[0]] = { id: row[0], row: i, kind: 'pair', u0, u1, v0: 0, v1: cell, cu: (u0 + u1) / 2, cv: cell / 2 };
      cells[row[1]] = { id: row[1], row: i, kind: 'pair', u0, u1, v0: -cell, v1: 0, cu: (u0 + u1) / 2, cv: -cell / 2 };
    } else {
      cells[row[0]] = { id: row[0], row: i, kind: 'single', u0, u1, v0: -cell * 0.6, v1: cell * 0.6, cu: (u0 + u1) / 2, cv: 0 };
    }
  });
  const fwd = new THREE.Vector2(Math.sin(yaw), Math.cos(yaw));     // +u in world xz
  const side = new THREE.Vector2(Math.cos(yaw), -Math.sin(yaw));   // +v in world xz
  const toWorld = (u, v) => ({ x: origin[0] + fwd.x * u + side.x * v, z: origin[1] + fwd.y * u + side.y * v });
  const toLocal = (x, z) => {
    const dx = x - origin[0], dz = z - origin[1];
    return { u: dx * fwd.x + dz * fwd.y, v: dx * side.x + dz * side.y };
  };
  const line = cell * 0.07; // painted line half-width tolerance

  /** Which cell is (u,v) in? Returns {cell, onLine} or null if outside. */
  function hit(u, v, tolerance = line) {
    for (const c of Object.values(cells)) {
      if (c.kind === 'gunung') {
        if (u < c.u0 - tolerance) continue;
        const d = Math.hypot(u - c.u0, v);
        if (d > c.r + tolerance) continue;
        const edge = Math.min(Math.abs(d - c.r), Math.abs(u - c.u0));
        return { cell: c.id, onLine: edge < tolerance };
      }
      if (u < c.u0 - tolerance || u > c.u1 + tolerance || v < c.v0 - tolerance || v > c.v1 + tolerance) continue;
      const edge = Math.min(Math.abs(u - c.u0), Math.abs(u - c.u1), Math.abs(v - c.v0), Math.abs(v - c.v1));
      // inside one cell but near its border
      const inside = u > c.u0 && u < c.u1 && v > c.v0 && v < c.v1;
      if (!inside) continue;
      return { cell: c.id, onLine: edge < tolerance };
    }
    return null;
  }

  return { cells, cell, origin, yaw, fwd, side, toWorld, toLocal, hit, length: 7 * cell + cell * 0.1, width: cell * 2 };
}

/** Painted court texture (pink + green like a schoolyard court). */
export function courtTexture(court, { scale = 160 } = {}) {
  const c = court.cell;
  const pad = c * 0.3;
  const W = Math.ceil((court.length + pad * 2) * scale);
  const H = Math.ceil((court.width + pad * 2) * scale);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, W, H);
  const X = (u) => (u + pad) * scale;
  const Y = (v) => (court.width / 2 - v + pad) * scale;
  const fills = ['#d9879a', '#7fbf86'];
  g.lineWidth = c * 0.09 * scale;
  g.strokeStyle = '#f6f1e4';
  g.lineJoin = 'round';
  for (const cell of Object.values(court.cells)) {
    g.fillStyle = fills[cell.id % 2];
    g.beginPath();
    if (cell.kind === 'gunung') {
      g.moveTo(X(cell.u0), Y(cell.r));
      g.arc(X(cell.u0), Y(0), cell.r * scale, -Math.PI / 2, Math.PI / 2, false);
      g.closePath();
    } else {
      g.rect(X(cell.u0), Y(cell.v1), (cell.u1 - cell.u0) * scale, (cell.v1 - cell.v0) * scale);
    }
    g.fill(); g.stroke();
    // number
    g.save();
    g.translate(X(cell.cu), Y(cell.cv));
    g.rotate(Math.PI / 2);
    g.fillStyle = 'rgba(40,50,46,0.75)';
    g.font = `${Math.round(c * 0.5 * scale)}px "Patrick Hand", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(cell.id), 0, 0);
    g.restore();
  }
  // start line
  g.fillStyle = '#f6f1e4';
  g.fillRect(X(-c * 0.25), Y(c * 0.7), c * 0.06 * scale, c * 1.4 * scale);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, w: court.length + pad * 2, h: court.width + pad * 2, centerU: court.length / 2, pad };
}
