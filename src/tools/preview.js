// Character lineup viewer (dev tool): /preview.html
import * as THREE from 'three';
import { Renderer } from '../core/Renderer.js';
import { CharacterModel } from '../player/CharacterModel.js';
import { CHARACTERS, PLAYER_LOOK } from '../data/characters.js';
import { toon } from '../core/materials.js';

const r = new Renderer(document.getElementById('game'));
r.fade = 0;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9e4d4');
scene.add(new THREE.HemisphereLight('#fff8e6', '#7f9f8c', 1.2));
const sun = new THREE.DirectionalLight('#ffeccc', 2.4); sun.position.set(4, 8, 6); sun.castShadow = true; scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), toon('#cfc8b2')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const looks = [['player', PLAYER_LOOK], ...Object.entries(CHARACTERS).map(([k, v]) => [k, v.look])];
const params = new URLSearchParams(location.search);
const only = params.get('only');
const list = only ? looks.filter(([k]) => only.split(',').includes(k)) : looks;
const models = list.map(([k, look], i) => {
  const m = new CharacterModel(look);
  m.root.position.x = (i - (list.length - 1) / 2) * 1.0;
  m.root.rotation.y = params.has('side') ? Math.PI / 2 : 0.25;
  scene.add(m.root);
  return m;
});
const cam = new THREE.PerspectiveCamera(30, r.aspect, 0.1, 80);
const dist = only ? 3.2 : Math.max(6, list.length * 0.95);
cam.position.set(0, 1.2, dist); cam.lookAt(0, only ? 1.0 : 0.85, 0);
const pose = params.get('pose') || 'stand';
let last = performance.now();
function tick() {
  requestAnimationFrame(tick);
  const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now;
  models.forEach((m) => m.update(dt, { pose, speed: params.has('walk') ? 2 : 0 }));
  cam.aspect = r.aspect; cam.updateProjectionMatrix();
  r.render(scene, cam, dt);
}
tick();
addEventListener('resize', () => r.resize());
