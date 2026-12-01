import * as THREE from 'three';
import { PALETTE } from '../data/palette.js';

// Stylised renderer: toon-lit scene + screen-space ink outlines
// (depth + normal edges), paper grain, vignette, Focus Mode and fades.

const COMPOSITE_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const COMPOSITE_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor;
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform vec2 resolution;
uniform float cameraNear;
uniform float cameraFar;
uniform vec3 inkColor;
uniform float lineWidth;
uniform float focus;      // 0..1
uniform float fade;       // 0 = visible, 1 = black
uniform float time;
uniform float anomalyPulse;

float linearDepth(vec2 uv) {
  float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
  return (2.0 * cameraNear * cameraFar) / (cameraFar + cameraNear - z * (cameraFar - cameraNear));
}
vec3 nrm(vec2 uv) { return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

void main() {
  vec2 px = lineWidth / resolution;
  vec3 col = texture2D(tColor, vUv).rgb;

  float d  = linearDepth(vUv);
  float dl = linearDepth(vUv - vec2(px.x, 0.0));
  float dr = linearDepth(vUv + vec2(px.x, 0.0));
  float du = linearDepth(vUv + vec2(0.0, px.y));
  float dd = linearDepth(vUv - vec2(0.0, px.y));
  // relative depth discontinuity (scale-independent)
  float dEdge = (abs(dl + dr - 2.0 * d) + abs(du + dd - 2.0 * d)) / max(d, 0.001);
  dEdge = smoothstep(0.04, 0.12, dEdge);

  vec3 n = nrm(vUv);
  float nEdge = 0.0;
  nEdge += 1.0 - dot(n, nrm(vUv - vec2(px.x, 0.0)));
  nEdge += 1.0 - dot(n, nrm(vUv + vec2(px.x, 0.0)));
  nEdge += 1.0 - dot(n, nrm(vUv + vec2(0.0, px.y)));
  nEdge += 1.0 - dot(n, nrm(vUv - vec2(0.0, px.y)));
  nEdge = smoothstep(0.35, 0.8, nEdge);

  // fade lines out with distance so the far room doesn't get noisy
  float distFade = 1.0 - smoothstep(18.0, 40.0, d);
  float edge = clamp(max(dEdge, nEdge) * distFade, 0.0, 1.0);
  // background (sky / clear) has depth 1 — don't outline against nothing
  if (texture2D(tDepth, vUv).x >= 0.99999) edge = 0.0;

  col = mix(col, inkColor, edge * 0.92);

  // paper grain
  float g = hash(floor(vUv * resolution / 1.5)) - 0.5;
  col += g * 0.025;

  // Focus Mode: quieter colour, cool tint, slow breathing vignette
  if (focus > 0.001) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 muted = mix(vec3(lum), col, 0.35) * vec3(0.92, 1.02, 1.0);
    col = mix(col, muted, focus);
    vec2 c = vUv - 0.5;
    float r = length(c * vec2(resolution.x / resolution.y, 1.0));
    float ring = smoothstep(0.02, 0.0, abs(fract(r * 1.6 - time * 0.18) - 0.5) - 0.48);
    col += vec3(0.25, 0.6, 0.5) * ring * 0.035 * focus;
    col *= 1.0 - focus * smoothstep(0.35, 0.95, r) * 0.55;
  }

  // gentle vignette
  vec2 v = vUv - 0.5;
  col *= 1.0 - dot(v, v) * 0.45;
  // anomaly sting
  col = mix(col, vec3(col.r * 1.1, col.g * 0.9, col.b * 0.95), anomalyPulse);

  col = toSRGB(max(col, 0.0));
  col = mix(col, vec3(0.03, 0.04, 0.04), fade);
  gl_FragColor = vec4(col, 1.0);
}
`;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.isMobile = matchMedia('(pointer: coarse)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // we convert in the composite pass
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 1.75);
    this.renderer.setPixelRatio(1);

    this.normalMaterial = new THREE.MeshNormalMaterial();
    this.colorRT = this._makeRT(true);
    this.normalRT = this._makeRT(false);

    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.composite = new THREE.ShaderMaterial({
      vertexShader: COMPOSITE_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tColor: { value: this.colorRT.texture },
        tNormal: { value: this.normalRT.texture },
        tDepth: { value: this.colorRT.depthTexture },
        resolution: { value: new THREE.Vector2(1, 1) },
        cameraNear: { value: 0.1 },
        cameraFar: { value: 80 },
        inkColor: { value: new THREE.Color(PALETTE.ink) },
        lineWidth: { value: 1 },
        focus: { value: 0 },
        fade: { value: 1 },
        time: { value: 0 },
        anomalyPulse: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.composite));
    this.resize();
  }

  _makeRT(withDepth) {
    const rt = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    if (withDepth) {
      rt.depthTexture = new THREE.DepthTexture(1, 1);
      rt.depthTexture.type = THREE.UnsignedIntType;
    }
    return rt;
  }

  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const pw = Math.floor(w * this.pixelRatio);
    const ph = Math.floor(h * this.pixelRatio);
    this.renderer.setSize(pw, ph, false);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.colorRT.setSize(pw, ph);
    this.normalRT.setSize(pw, ph);
    this.composite.uniforms.resolution.value.set(pw, ph);
    // keep the ink line around ~1.3 CSS px regardless of DPR
    this.composite.uniforms.lineWidth.value = Math.max(1, this.pixelRatio * 0.85);
    this.aspect = w / h;
  }

  render(scene, camera, dt) {
    const r = this.renderer;
    const u = this.composite.uniforms;
    u.cameraNear.value = camera.near;
    u.cameraFar.value = camera.far;
    u.time.value += dt;

    r.setRenderTarget(this.colorRT);
    r.render(scene, camera);

    // normal pass: hide things that shouldn't produce ink lines
    const bg = scene.background;
    scene.background = null;
    scene.overrideMaterial = this.normalMaterial;
    r.setClearColor(0x8080ff, 1);
    const hidden = [];
    scene.traverseVisible((o) => { if (o.userData.noOutline) { hidden.push(o); } });
    hidden.forEach((o) => (o.visible = false));
    r.setRenderTarget(this.normalRT);
    r.clear();
    r.render(scene, camera);
    hidden.forEach((o) => (o.visible = true));
    scene.overrideMaterial = null;
    scene.background = bg;
    r.setClearColor(0x000000, 1);

    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
  }

  set focus(v) { this.composite.uniforms.focus.value = v; }
  get focus() { return this.composite.uniforms.focus.value; }
  set fade(v) { this.composite.uniforms.fade.value = v; }
  get fade() { return this.composite.uniforms.fade.value; }
  set anomalyPulse(v) { this.composite.uniforms.anomalyPulse.value = v; }
}
