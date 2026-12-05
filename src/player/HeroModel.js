import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { toonRamp } from '../core/materials.js';
import { CharacterModel } from './CharacterModel.js';

// The hero: a rigged GLB (public/models/hero.glb, made from the supplied character
// reference) wearing the game's toon material. It reuses CharacterModel's whole
// pose library (walk, run, sit, ride, throw, arch, flick…): update() runs the
// same procedural pivot logic on invisible proxy pivots, then each pivot's
// rotation is retargeted onto the matching skeleton bone.

const HERO_SCALE = 0.92;          // model is 1.76 m tall; the game world is ~1.8 m adults, slightly chibi
const ARM_DOWN = 0.72;            // the GLB rests in an A-pose; bring the arms down to the procedural rest
const UNIT = 1.04;                // CharacterModel world height factor used by the player

let cached = null;
let loading = null;

export function heroReady() { return !!cached; }

export function preloadHero() {
  if (cached) return Promise.resolve(cached);
  if (loading) return loading;
  const url = new URL('models/hero.glb', document.baseURI).href;
  loading = new Promise((resolve) => {
    new GLTFLoader().load(url, (gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        const cut = m.transparent || m.alphaTest > 0;
        o.material = new THREE.MeshToonMaterial({
          map: m.map || null, color: m.map ? 0xffffff : m.color, gradientMap: toonRamp,
          alphaTest: cut ? 0.4 : 0, side: m.side,
        });
        o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      });
      cached = gltf.scene;
      resolve(cached);
    }, undefined, (err) => { console.warn('[hero] GLB failed, using procedural model', err); resolve(null); });
  });
  return loading;
}

const norm = (n) => n.replace(/[^a-z0-9]/gi, '').toLowerCase();

export class HeroModel {
  constructor() {
    this.root = new THREE.Group();
    this.holder = new THREE.Group();
    this.root.add(this.holder);
    this.model = SkeletonUtils.clone(cached);
    this.holder.add(this.model);
    this.look = { height: 1 };
    // invisible proxies CharacterModel.update() writes into
    const P = () => new THREE.Object3D();
    this.body = P(); this.hips = P(); this.spine = P(); this.neck = P(); this.head = P();
    this.legL = { hip: P(), knee: P(), ankle: P() }; this.legR = { hip: P(), knee: P(), ankle: P() };
    this.armL = { sh: P(), elbow: P() }; this.armR = { sh: P(), elbow: P() };
    this.hips.position.y = 0.8;
    this.phase = 0; this.blend = 0; this.time = Math.random() * 10; this.headYaw = 0; this.poseT = 0;
    this.mouth = null; this.pupils = null; this.phone = null;

    const by = {};
    this.model.traverse((o) => { if (o.isBone) by[norm(o.name)] = o; });
    this.model.updateMatrixWorld(true);
    const rest = (name) => {
      const b = by[norm(name)];
      if (!b) return null;
      const Wb = b.getWorldQuaternion(new THREE.Quaternion());
      const Wp = (b.parent || this.model).getWorldQuaternion(new THREE.Quaternion());
      return { b, Wb, WpInv: Wp.clone().invert() };
    };
    this.R = {
      hips: rest('Hips'), spine: rest('Spine'), chest: rest('Chest'), neck: rest('Neck'), head: rest('Head'),
      uaL: rest('UpperArm.L'), laL: rest('LowerArm.L'), uaR: rest('UpperArm.R'), laR: rest('LowerArm.R'),
      ulL: rest('UpLeg.L'), llL: rest('LowLeg.L'), fL: rest('Foot.L'),
      ulR: rest('UpLeg.R'), llR: rest('LowLeg.R'), fR: rest('Foot.R'),
    };
    const h = this.R.hips;
    this._hipsWorld = h.b.getWorldPosition(new THREE.Vector3());
    this._hipsParentInv = (h.b.parent || this.model).matrixWorld.clone().invert();
    this.holder.scale.setScalar(HERO_SCALE);
    this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._c = new THREE.Quaternion();
  }

  setCardVisible() { /* the hero carries no lanyard card */ }

  update(dt, s = {}) {
    CharacterModel.prototype.update.call(this, dt, s);
    this._apply();
  }

  _set(r, D) {
    if (!r) return;
    r.b.quaternion.copy(r.WpInv).multiply(D).multiply(r.Wb);
  }

  _D(o, k = 1, extra = null) {
    this._e.set(o.rotation.x * k, o.rotation.y * k, o.rotation.z * k, 'XYZ');
    const q = this._q.setFromEuler(this._e);
    if (extra) q.multiply(extra);
    return q;
  }

  _apply() {
    const R = this.R;
    // hips: lowered/raised by the pose, in metres of the procedural rig
    const dy = (this.hips.position.y - 0.8) * UNIT / HERO_SCALE;
    const p = this._hipsWorld.clone(); p.y += dy;
    R.hips.b.position.copy(p.applyMatrix4(this._hipsParentInv));
    this._set(R.hips, this._D(this.hips));
    // spine: split between the two spine bones
    this._set(R.spine, this._D(this.spine, 0.45).clone());
    this._set(R.chest, this._D(this.spine, 0.55).clone());
    // neck carries the look yaw, head the nod
    this._set(R.neck, this._D(this.neck).clone());
    this._set(R.head, this._D(this.head).clone());
    // arms: bring the A-pose arms down first, then the pose rotation
    for (const side of [1, -1]) {
      const A = side === 1 ? this.armL : this.armR;
      this._c.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -ARM_DOWN * side);
      this._set(side === 1 ? R.uaL : R.uaR, this._D(A.sh, 1, this._c).clone());
      this._set(side === 1 ? R.laL : R.laR, this._D(A.elbow).clone());
      const Lg = side === 1 ? this.legL : this.legR;
      this._set(side === 1 ? R.ulL : R.ulR, this._D(Lg.hip).clone());
      this._set(side === 1 ? R.llL : R.llR, this._D(Lg.knee).clone());
      this._set(side === 1 ? R.fL : R.fR, this._D(Lg.ankle).clone());
    }
  }
}

export function makeHero() { return new HeroModel(); }
