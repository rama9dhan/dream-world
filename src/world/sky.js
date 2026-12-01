import * as THREE from 'three';

// Painted sky dome texture in the illustrated "Messenger" manner: a flat
// gradient with wind-stretched paint blotches, each with a lighter rim, like
// gouache laid on in two passes. Seamless around the horizon (noise sampled
// on a cylinder). Generated once per palette and cached.
//
// Palette keys: top, mid, horizon, below (ground fog colour), dark (blotch),
// rim (blotch edge), cover (0..1 amount of cloud).

const cache = new Map();

function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(
    L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
function fbm(x, y, z) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < 5; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; }
  return s;
}
const hex = (c) => { const k = new THREE.Color(c); return [k.r * 255, k.g * 255, k.b * 255]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const SKIES = {
  day: { top: '#4fb6ad', mid: '#6cc8bb', horizon: '#a9e0d2', below: '#cfe9df', dark: '#3d9a95', rim: '#c4f0e4', cover: 0.5 },
  dusk: { top: '#4fa4a8', mid: '#7cc0b4', horizon: '#f4cfa2', below: '#e6c3a0', dark: '#6aaeb0', rim: '#ffe2bd', cover: 0.44 },
  night: { top: '#14203a', mid: '#23335a', horizon: '#5b4a7a', below: '#2a2440', dark: '#1d2a4a', rim: '#6e7fb8', cover: 0.36 },
  dream: { top: '#5a7fc0', mid: '#8fb4d8', horizon: '#f0d7e6', below: '#d9c8e0', dark: '#4d6aa8', rim: '#e6f2ff', cover: 0.55 },
};

export function paintedSkyTexture(name = 'day') {
  if (cache.has(name)) return cache.get(name);
  const P = SKIES[name] || SKIES.day;
  const W = 1024, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const top = hex(P.top), mid = hex(P.mid), hor = hex(P.horizon), below = hex(P.below), dark = hex(P.dark), rim = hex(P.rim);
  const thr = 1 - P.cover;
  for (let y = 0; y < H; y++) {
    const v = y / H; // 0 = zenith, 0.5 = horizon
    let base;
    if (v < 0.32) base = mix(top, mid, v / 0.32);
    else if (v < 0.5) base = mix(mid, hor, (v - 0.32) / 0.18);
    else base = mix(hor, below, Math.min(1, (v - 0.5) / 0.06));
    // clouds live in a band above the horizon, thinning toward the zenith
    const band = v < 0.5 ? Math.min(1, Math.max(0, (v - 0.06) / 0.18)) * Math.min(1, Math.max(0, (0.5 - v) / 0.06)) : 0;
    for (let x = 0; x < W; x++) {
      let col = base;
      if (band > 0) {
        const a = (x / W) * Math.PI * 2;
        // stretched sideways: low frequency around, higher frequency up/down
        const n = fbm(Math.cos(a) * 1.6 + 7, Math.sin(a) * 1.6 + 3, v * 9.0);
        const warp = fbm(Math.cos(a) * 3.1, Math.sin(a) * 3.1, v * 14 + 11) * 0.12;
        const k = (n + warp) * (0.55 + band * 0.55) - 0.12;
        // anti-aliased two-pass paint: rim first, dark body on top
        const sm = (e0, e1, t) => { const q = Math.min(1, Math.max(0, (t - e0) / (e1 - e0))); return q * q * (3 - 2 * q); };
        const aRim = sm(thr - 0.006, thr + 0.006, k), aDark = sm(thr + 0.03, thr + 0.042, k);
        if (aRim > 0) col = mix(mix(base, rim, aRim), dark, aDark);
      }
      const i = (y * W + x) * 4;
      img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  cache.set(name, tex);
  return tex;
}

/** Sky dome mesh using a painted sky; no outlines, never writes depth. */
export function paintedSkyDome(name = 'day', radius = 70) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 18),
    new THREE.MeshBasicMaterial({ map: paintedSkyTexture(name), side: THREE.BackSide, fog: false, depthWrite: false }));
  m.userData.noOutline = true; m.userData.keep = true; m.renderOrder = -1;
  return m;
}
