import * as THREE from 'three';
import { PALETTE } from '../data/palette.js';

// Illustrated cel ramp: one flat shadow tone, one lit tone, and a thin
// darker core where the surface turns fully away (Messenger-style flats).
const ramp = new Uint8Array([150, 150, 150, 255, 182, 182, 182, 255, 255, 255, 255, 255, 255, 255, 255, 255]);
export const toonRamp = new THREE.DataTexture(ramp, 4, 1, THREE.RGBAFormat);
toonRamp.minFilter = THREE.NearestFilter;
toonRamp.magFilter = THREE.NearestFilter;
toonRamp.generateMipmaps = false;
toonRamp.needsUpdate = true;

const cache = new Map();

export function toon(color, { unique = false, ...opts } = {}) {
  const key = `t:${color}:${opts.map ? opts.map.uuid : ''}:${opts.emissive || ''}:${opts.transparent || ''}:${opts.flatShading ? 'f' : ''}`;
  if (!unique && cache.has(key)) return cache.get(key);
  const { flatShading, ...rest } = opts; // toon materials don't support flat shading; low-poly geometry gives the facets
  const m = new THREE.MeshToonMaterial({ color, gradientMap: toonRamp, ...rest });
  if (!unique) cache.set(key, m);
  return m;
}

export function flat(color, { unique = false, ...opts } = {}) {
  const key = `b:${color}:${opts.map ? opts.map.uuid : ''}:${opts.transparent || ''}`;
  if (!unique && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, ...opts });
  if (!unique) cache.set(key, m);
  return m;
}

function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}

function rand(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export function carpetTexture(repeat) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = PALETTE.carpet;
    g.fillRect(0, 0, w, h);
    const r = rand(7);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
      g.fillRect(r() * w, r() * h, 2, 2);
    }
    // faint diamond weave
    g.strokeStyle = 'rgba(40,60,50,0.045)';
    g.lineWidth = 2;
    for (let i = -w; i < w * 2; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
      g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke();
    }
  }, { repeat });
}

export function wallTexture(repeat) {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = PALETTE.wall;
    g.fillRect(0, 0, w, h);
    // soft vertical tonal wash
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(255,255,255,0.10)');
    grd.addColorStop(1, 'rgba(0,0,0,0.05)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // panel seams (inked)
    g.fillStyle = 'rgba(37,48,44,0.55)';
    g.fillRect(0, 0, 2, h);
    // skirting
    g.fillStyle = PALETTE.wallTrim;
    g.fillRect(0, h - 26, w, 26);
    g.fillStyle = 'rgba(37,48,44,0.7)';
    g.fillRect(0, h - 27, w, 2);
  }, { repeat });
}

export function ceilingTexture(repeat) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = PALETTE.ceiling;
    g.fillRect(0, 0, w, h);
    const r = rand(3);
    for (let i = 0; i < 300; i++) {
      g.fillStyle = 'rgba(0,0,0,0.06)';
      g.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
    g.fillStyle = 'rgba(37,48,44,0.45)';
    g.fillRect(0, 0, w, 2);
    g.fillRect(0, 0, 2, h);
  }, { repeat });
}

export function skyTexture() {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = PALETTE.sky;
    g.fillRect(0, 0, w, h);
    // painterly flat cloud strokes, like brush swipes
    const r = rand(11);
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h * 0.9, len = 80 + r() * 260, th = 10 + r() * 26;
      g.fillStyle = r() > 0.4 ? PALETTE.skyCloud : '#78d3c0';
      g.beginPath();
      g.ellipse(x, y, len, th, -0.12 + r() * 0.1, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: [1, 1] });
}

export function textTexture(lines, {
  width = 512, height = 256, font = '48px "Patrick Hand"', color = PALETTE.ink,
  bg = null, align = 'center', lineHeight = 1.15, padding = 20,
} = {}) {
  return canvasTex(width, height, (g, w, h) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = color;
    g.font = font;
    g.textAlign = align;
    g.textBaseline = 'middle';
    const arr = Array.isArray(lines) ? lines : String(lines).split('\n');
    const size = parseInt(font, 10);
    const total = arr.length * size * lineHeight;
    arr.forEach((l, i) => {
      const x = align === 'center' ? w / 2 : padding;
      g.fillText(l, x, h / 2 - total / 2 + size * lineHeight * (i + 0.5));
    });
  }, { repeat: [1, 1] });
}

// Chalky scribble used by Focus Mode markings
export function scribbleTexture(text) {
  return canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '58px "Patrick Hand", "Comic Sans MS", cursive';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((l, i) => {
      const y = h / 2 + (i - (lines.length - 1) / 2) * 64;
      for (let k = 0; k < 3; k++) {
        g.fillStyle = `rgba(222,255,240,${0.35 + k * 0.2})`;
        g.fillText(l, w / 2 + (k - 1) * 1.2, y + (k - 1) * 0.8);
      }
    });
  });
}

export function screenTexture(lines) {
  return textTexture(lines, {
    width: 256, height: 192, font: '26px "VT323", monospace', color: PALETTE.phosphor,
    bg: PALETTE.crtScreen, align: 'left', padding: 14, lineHeight: 1.05,
  });
}
