import * as THREE from 'three/webgpu';
import {
  Fn, uniform, texture, uv, vec2, vec3, vec4, float, dot, mix, smoothstep, step, clamp, max,
  abs, floor, fract, sin, pow, length, normalView, positionView,
} from 'three/tsl';
import { PALETTE } from '../data/palette.js';

// Stylised renderer on WebGPU (WebGPURenderer falls back to WebGL2 by itself
// when the browser has no WebGPU). Toon-lit scene + a TSL composite pass:
// screen-space ink outlines (normal + linear depth), hand-drawn wobble,
// shadow hatching, illustrated colour grade, paper, lens, Focus Mode, fades.

const hash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
const vnoise = Fn(([p]) => {
  const i = floor(p); const f0 = fract(p); const f = f0.mul(f0).mul(float(3).sub(f0.mul(2)));
  const a = hash(i), b = hash(i.add(vec2(1, 0))), c = hash(i.add(vec2(0, 1))), d = hash(i.add(vec2(1, 1)));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
});
const toSRGB = Fn(([c]) => mix(c.mul(12.92), pow(c, vec3(1 / 2.4)).mul(1.055).sub(0.055), step(vec3(0.0031308), c)));

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.isMobile = matchMedia('(pointer: coarse)').matches;
    let forceWebGL = new URLSearchParams(location.search).has('webgl');
    try { if (localStorage.getItem('dw-gpu-fallback') === '1') forceWebGL = true; } catch { /* storage off */ }
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the composite converts to sRGB itself
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 1.75);
    this.renderer.setPixelRatio(1);
    this.ready = false;
    this.backend = 'starting';
    this.whenReady = this.renderer.init().then(() => {
      this.ready = true;
      this.backend = this.renderer.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2';
      document.documentElement.dataset.gpu = this.backend;
      // if the WebGPU device reports a validation/shader error, fall back to
      // WebGL2 for good (once) rather than leaving the player on a black screen
      const dev = this.renderer.backend?.device;
      if (dev) {
        dev.addEventListener?.('uncapturederror', (ev) => {
          console.error('[renderer] WebGPU error', ev.error?.message);
          try { if (localStorage.getItem('dw-gpu-fallback') !== '1') { localStorage.setItem('dw-gpu-fallback', '1'); location.reload(); } } catch { /* ignore */ }
        });
        dev.lost?.then((info) => { if (info.reason !== 'destroyed') { try { localStorage.setItem('dw-gpu-fallback', '1'); } catch { /* ignore */ } location.reload(); } });
      }
    }).catch((e) => { console.error('[renderer] init failed', e); this.backend = 'failed'; });

    const u = this.u = {
      res: uniform(new THREE.Vector2(1, 1)),
      far: uniform(80),
      ink: uniform(new THREE.Color(PALETTE.ink)),
      lineWidth: uniform(1),
      focus: uniform(0),
      fade: uniform(1),
      time: uniform(0),
      pulse: uniform(0),
      lens: uniform(0.16),
      wobble: uniform(1.8),
      grade: uniform(1),
      hatch: uniform(1),
      shadeTint: uniform(new THREE.Color('#7fa7a4')),
    };

    this.colorRT = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    // view normal xy (rg) + linear depth / far (b)
    this.ndRT = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });

    this.ndMaterial = new THREE.MeshBasicNodeMaterial();
    // normal.xy in rg (z rebuilt), linear depth / far in b — opaque materials
    // force alpha to 1, so nothing is stored there
    this.ndMaterial.colorNode = vec4(normalView.xy.mul(0.5).add(0.5), clamp(positionView.z.negate().div(u.far), 0, 1), 1);
    this.ndMaterial.fog = false;
    this.ndMaterial.toneMapped = false;

    this.quad = new THREE.QuadMesh(new THREE.NodeMaterial());
    this.quad.material.fragmentNode = this._composite();
    this.quad.material.needsUpdate = true;
    this._clearN = new THREE.Color(0.5, 0.5, 1.0); // flat normal, depth = far (sky)
    this._clear0 = new THREE.Color(0, 0, 0);
    this.resize();
  }

  _composite() {
    const u = this.u;
    const cTex = this.colorRT.texture, nTex = this.ndRT.texture;
    return Fn(() => {
      const vUv = uv();
      const res = u.res;
      const aspect = res.x.div(res.y);
      // wide-angle barrel lens: corners stay pinned, the centre swells a little
      const d0 = vUv.sub(0.5).mul(vec2(aspect, 1));
      const am = vec2(aspect, 1).mul(0.5);
      const k = float(1).add(u.lens.mul(dot(d0, d0))).div(float(1).add(u.lens.mul(dot(am, am))));
      const p = vUv.sub(0.5).mul(k).add(0.5).toVar();
      const pix = p.mul(res);

      const ND = (q) => texture(nTex, q);
      const depth = (q) => ND(q).b.mul(u.far);
      const unpack = (v) => { const xy = v.xy.mul(2).sub(1); return vec3(xy, max(float(1).sub(dot(xy, xy)), 0).sqrt()); };
      const nrm = (q) => unpack(ND(q));

      // hand-drawn wobble + breathing stroke width
      const wob = vec2(vnoise(pix.div(38)), vnoise(pix.div(38).add(17.3))).sub(0.5).mul(u.wobble).div(res);
      const widthVar = float(0.75).add(vnoise(pix.div(23).add(5.1)).mul(0.6));
      const px = vec2(u.lineWidth).div(res).mul(widthVar);
      const e = p.add(wob);

      const c0 = ND(p);
      const d = c0.b.mul(u.far);
      const isSky = step(0.999, c0.b);
      const dl = depth(e.sub(vec2(px.x, 0))), dr = depth(e.add(vec2(px.x, 0)));
      const du = depth(e.add(vec2(0, px.y))), dd = depth(e.sub(vec2(0, px.y)));
      const dEdge = smoothstep(0.04, 0.12, abs(dl.add(dr).sub(d.mul(2))).add(abs(du.add(dd).sub(d.mul(2)))).div(max(d, 0.001)));
      const n = unpack(c0);
      const nSum = float(4).sub(dot(n, nrm(e.sub(vec2(px.x, 0))))).sub(dot(n, nrm(e.add(vec2(px.x, 0)))))
        .sub(dot(n, nrm(e.add(vec2(0, px.y))))).sub(dot(n, nrm(e.sub(vec2(0, px.y)))));
      const nEdge = smoothstep(0.3, 0.75, nSum);
      const distFade = float(1).sub(smoothstep(20, 44, d));
      const edge = clamp(max(dEdge, nEdge).mul(distFade), 0, 1).mul(float(1).sub(isSky));

      const col = texture(cTex, p).rgb.toVar();
      // illustrated grade: a little desaturated, tinted darks, creamy lights
      const lum0 = dot(col, vec3(0.299, 0.587, 0.114));
      const g0 = mix(vec3(lum0), col, 0.84);
      const g1 = mix(g0.mul(mix(vec3(1), vec3(u.shadeTint).mul(1.3), 0.65)), g0, smoothstep(0.05, 0.5, lum0));
      const g2 = g1.mul(0.93).add(vec3(0.04, 0.035, 0.025));
      col.assign(mix(col, g2, u.grade.mul(float(1).sub(isSky))));

      // shadow hatching: diagonal pen strokes in the darks, cross-hatch deeper
      const lum = dot(col, vec3(0.299, 0.587, 0.114));
      const hw = float(1).sub(smoothstep(0.025, 0.11, lum)).mul(u.hatch).mul(float(1).sub(isSky)).mul(distFade);
      const s1 = abs(fract(pix.x.add(pix.y).add(vnoise(pix.div(60)).mul(4)).div(7)).sub(0.5)).mul(2);
      const s2 = abs(fract(pix.x.sub(pix.y).div(7)).sub(0.5)).mul(2);
      const h1 = float(1).sub(smoothstep(0.1, 0.26, s1));
      const h2 = float(1).sub(smoothstep(0.1, 0.26, s2)).mul(float(1).sub(smoothstep(0.008, 0.035, lum)));
      const inkC = mix(vec3(u.ink), col.mul(0.3), 0.25);
      col.assign(mix(col, inkC, max(h1, h2).mul(hw).mul(0.42)));

      // ink lines
      col.assign(mix(col, inkC, edge.mul(0.95)));

      // paper: fine grain + soft blotches
      col.addAssign(hash(floor(pix.div(1.5))).sub(0.5).mul(0.03));
      col.mulAssign(float(0.965).add(vnoise(pix.div(170)).mul(0.07)));

      // Focus Mode
      const c = p.sub(0.5);
      const r = length(c.mul(vec2(aspect, 1)));
      const fl = dot(col, vec3(0.299, 0.587, 0.114));
      const muted = mix(vec3(fl), col, 0.35).mul(vec3(0.92, 1.02, 1.0));
      col.assign(mix(col, muted, u.focus));
      const ring = smoothstep(0.02, 0, abs(fract(r.mul(1.6).sub(u.time.mul(0.18))).sub(0.5)).sub(0.48));
      col.addAssign(vec3(0.25, 0.6, 0.5).mul(ring).mul(0.035).mul(u.focus));
      col.mulAssign(float(1).sub(u.focus.mul(smoothstep(0.35, 0.95, r)).mul(0.55)));

      // vignette + anomaly sting
      col.mulAssign(float(1).sub(dot(c, c).mul(0.5)));
      col.assign(mix(col, col.mul(vec3(1.1, 0.9, 0.95)), u.pulse));

      const dbg = new URLSearchParams(location.search).get('dbg');
      if (dbg === 'nd') return vec4(c0.rgb, 1);
      if (dbg === 'a') return vec4(vec3(c0.b), 1);
      if (dbg === 'col') return vec4(texture(cTex, p).rgb, 1);
      const out = mix(toSRGB(max(col, vec3(0))), vec3(0.03, 0.04, 0.04), u.fade);
      return vec4(out, 1);
    })();
  }

  resize() {
    const vv = window.visualViewport;
    const w = Math.max(1, Math.round(Math.max(window.innerWidth, vv ? vv.width : 0) || window.innerWidth));
    const h = Math.max(1, Math.round(Math.max(window.innerHeight, vv ? vv.height : 0) || window.innerHeight));
    const pw = Math.floor(w * this.pixelRatio);
    const ph = Math.floor(h * this.pixelRatio);
    this.renderer.setSize(pw, ph, false);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.colorRT.setSize(pw, ph);
    this.ndRT.setSize(pw, ph);
    this.u.res.value.set(pw, ph);
    // ink line ~1.6 CSS px regardless of DPR (bolder, more illustrated)
    this.u.lineWidth.value = Math.max(1.2, this.pixelRatio * 1.6);
    this.aspect = w / h;
  }

  render(scene, camera, dt) {
    if (!this.ready) return;
    const r = this.renderer;
    this.u.far.value = camera.far;
    this.u.time.value += dt;

    r.setRenderTarget(this.colorRT);
    r.setClearColor(this._clear0, 1);
    r.render(scene, camera);

    // normal + depth pass: things flagged noOutline stay out of it
    const bg = scene.background;
    scene.background = null;
    scene.overrideMaterial = this.ndMaterial;
    const hidden = [];
    scene.traverseVisible((o) => { if (o.userData.noOutline) hidden.push(o); });
    hidden.forEach((o) => (o.visible = false));
    r.setRenderTarget(this.ndRT);
    r.setClearColor(this._clearN, 1);
    r.clear();
    r.render(scene, camera);
    hidden.forEach((o) => (o.visible = true));
    scene.overrideMaterial = null;
    scene.background = bg;

    r.setRenderTarget(null);
    r.setClearColor(this._clear0, 1);
    this.quad.render(r);
  }

  set focus(v) { this.u.focus.value = v; }
  get focus() { return this.u.focus.value; }
  set fade(v) { this.u.fade.value = v; }
  get fade() { return this.u.fade.value; }
  /** Map an NDC point (in place) through the composite's barrel lens, so HUD
   *  anchors line up with what's on screen. Inverts uv = 0.5 + d·k(d). */
  lensPoint(p) {
    const L = this.u.lens.value;
    if (!L) return p;
    const a = this.aspect || 1;
    const rmax2 = (a * a + 1) * 0.25;
    const tx = p.x * 0.5, ty = p.y * 0.5;
    let x = tx, y = ty;
    for (let i = 0; i < 6; i++) {
      const k = (1 + L * ((x * a) ** 2 + y * y)) / (1 + L * rmax2);
      x = tx / k; y = ty / k;
    }
    p.x = x * 2; p.y = y * 2;
    return p;
  }

  set lens(v) { this.u.lens.value = v; }
  set grade(v) { this.u.grade.value = v; }
  set hatch(v) { this.u.hatch.value = v; }
  setShadeTint(c) { this.u.shadeTint.value.set(c); }
  set anomalyPulse(v) { this.u.pulse.value = v; }
}
