import * as THREE from 'three';
import { CharacterModel } from '../player/CharacterModel.js';
import { HeroModel, heroReady } from '../player/HeroModel.js';

// Tiny self-contained 3D preview for the avatar screen (own WebGL context so
// it never touches the game's renderer). Drag to turn the character.

export class AvatarPreview {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'av-canvas';
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight('#fff8e6', '#7f9f8c', 1.5));
    const sun = new THREE.DirectionalLight('#ffeccc', 2.2); sun.position.set(2, 4, 4); this.scene.add(sun);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 28), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18 }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.002; this.scene.add(disc);
    this.cam = new THREE.PerspectiveCamera(28, 0.8, 0.1, 30);
    this.cam.position.set(0, 1.12, 4.1); this.cam.lookAt(0, 0.92, 0);
    this.yaw = 0.4; this.model = null; this.alive = true; this.pose = 'stand';
    let drag = null;
    this.canvas.style.touchAction = 'none';
    this.canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => { if (drag != null) { this.yaw += (e.clientX - drag) * 0.012; drag = e.clientX; } });
    for (const ev of ['pointerup', 'pointercancel']) this.canvas.addEventListener(ev, () => { drag = null; });
    this._last = performance.now();
    const loop = () => {
      if (!this.alive) return;
      requestAnimationFrame(loop);
      const now = performance.now(), dt = Math.min(0.05, (now - this._last) / 1000); this._last = now;
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      if (w && h && (this._w !== w || this._h !== h)) { this._w = w; this._h = h; this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
      if (this.model) { this.model.root.rotation.y = this.yaw; this.model.update(dt, { pose: this.pose, speed: this.pose === 'walk' ? 2 : 0 }); }
      this.renderer.render(this.scene, this.cam);
    };
    loop();
  }

  setLook(look, hero = false) {
    if (this.model) this.scene.remove(this.model.root);
    this.model = hero && heroReady() ? new HeroModel() : new CharacterModel(look);
    this.model.setCardVisible?.(false);
    this.scene.add(this.model.root);
  }

  dispose() { this.alive = false; this.renderer.dispose(); }
}
