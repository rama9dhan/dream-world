import * as THREE from 'three';
import { toon, flat, carpetTexture, wallTexture, ceilingTexture, skyTexture, scribbleTexture } from '../core/materials.js';
import { PALETTE as P } from '../data/palette.js';
import { CollisionWorld } from './Collision.js';
import { t, tr } from '../i18n/i18n.js';
import { GENERIC } from '../systems/GenericInteractions.js';
import * as Props from './props.js';

// Builds an interior room ("room" world type) from episode + world data.
// Interface shared by every world builder (see worlds.js):
//   group, collision, blockers, entities(Map id → {object, anchor}),
//   generics[], markings[], spawnHeight, update(dt, ctx), setEntityVisible()

function linoTexture(repeat) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#cfc9b4'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#bfb9a3'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.fillStyle = 'rgba(37,48,44,0.25)'; g.fillRect(0, 0, 128, 1); g.fillRect(0, 0, 1, 128); g.fillRect(0, 64, 128, 1); g.fillRect(64, 0, 1, 128);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(...repeat);
  return tx;
}

export class Environment {
  constructor(episode, worldId, worldDef, { quality = 'high' } = {}) {
    this.episode = episode;
    this.worldId = worldId;
    this.def = worldDef;
    this.layout = worldDef.layout;
    this.quality = quality;
    this.group = new THREE.Group();
    this.collision = new CollisionWorld();
    this.blockers = [];
    this.entities = new Map();
    this.generics = [];
    this.markings = [];
    this.time = 0;
    this.roomHeight = worldDef.room.height;
    this._build();
  }

  T(key) { return t(`gameplay.${this.episode.id}.world.${key}`); }
  lines(key) { const v = tr(`gameplay.${this.episode.id}.world.${key}`); return Array.isArray(v) ? v : String(v).split('\n'); }

  _build() {
    const [W, D] = this.def.room.size;
    const H = this.def.room.height;
    this.W = W; this.D = D; this.H = H;
    const hw = W / 2, hd = D / 2;
    const dim = !!this.def.dim;

    // ── floor
    const floorMap = this.def.floor === 'lino' ? linoTexture([W / 1.2, D / 1.2]) : carpetTexture([W / 3, D / 3]);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), toon('#ffffff', { map: floorMap, unique: true }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    this.group.add(floor);
    const inset = this.layout.floorInset;
    if (inset) {
      const lino = new THREE.Mesh(new THREE.PlaneGeometry(inset.w, inset.d), toon('#d9d4c2', { unique: true }));
      lino.rotation.x = -Math.PI / 2; lino.material.polygonOffset = true; lino.material.polygonOffsetFactor = -2; lino.material.polygonOffsetUnits = -8;
      lino.position.set(inset.x, 0.02, inset.z); lino.receiveShadow = true;
      this.group.add(lino);
      for (let i = 0; i < 7; i++) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(inset.w, 0.015), flat('#b9b3a0', { unique: true }));
        line.rotation.x = -Math.PI / 2; line.material.polygonOffset = true; line.material.polygonOffsetFactor = -3; line.material.polygonOffsetUnits = -12;
        line.position.set(inset.x, 0.03, inset.z - inset.d / 2 + i * 1.1); this.group.add(line);
      }
    }

    // ── ceiling
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), toon(dim ? '#9aa198' : '#ffffff', { map: ceilingTexture([W / 1.2, D / 1.2]), unique: true }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = H;
    this.group.add(ceil);
    const lights = this.layout.lights;
    if (lights) for (const z of lights.rows) for (const x of lights.cols) {
      const l = Props.ceilingLight(); l.position.set(x, H - 0.03, z); this.group.add(l);
    }

    // ── walls
    const wallColor = dim ? '#b9b8a8' : '#ffffff';
    const wallMat = (len) => toon(wallColor, { map: wallTexture([len / 1.6, 1]), unique: true });
    const addWall = (x, z, len, rot) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, H, 0.24), wallMat(len));
      m.position.set(x, H / 2, z); m.rotation.y = rot;
      m.castShadow = true; m.receiveShadow = true;
      this.group.add(m); this.blockers.push(m);
    };
    const win = this.layout.windows;
    if (!win || win.wall !== 'north') addWall(0, -hd - 0.12, W + 0.48, 0);
    addWall(0, hd + 0.12, W + 0.48, Math.PI);
    addWall(-hw - 0.12, 0, D, Math.PI / 2);
    if (!win || win.wall !== 'east') addWall(hw + 0.12, 0, D, -Math.PI / 2);
    if (win) this._windowWall(win, hw, hd, H, wallColor);
    this.collision.addBox(0, -hd - 0.5, hw + 1, 0.5);
    this.collision.addBox(0, hd + 0.5, hw + 1, 0.5);
    this.collision.addBox(-hw - 0.5, 0, 0.5, hd + 1);
    this.collision.addBox(hw + 0.5, 0, 0.5, hd + 1);

    // ── props
    this.layout.props.forEach((p, i) => this._placeProp(p, i));
    for (const [id, e] of Object.entries(this.layout.extraEntities || {})) {
      this.entities.set(id, { id, object: null, anchor: new THREE.Vector3(...e.anchor) });
    }
    if (this.layout.playerTerminal) this.entities.set('terminal', { id: 'terminal', object: this.playerCrt, anchor: new THREE.Vector3(...this.layout.playerTerminal.anchor) });
    if (this.layout.terminal) this.entities.set(this.layout.terminal.id, { id: this.layout.terminal.id, object: null, anchor: new THREE.Vector3(...this.layout.terminal.anchor) });

    // ── focus-mode scribbles
    for (const m of this.episode.markings || []) {
      if ((m.world || 'office') !== this.worldId) continue;
      const tex = scribbleTexture(t(`gameplay.${this.episode.id}.markings.${m.id}`));
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(m.size, m.size / 2), mat);
      mesh.position.set(...m.pos); mesh.rotation.set(...m.rot);
      mesh.userData.noOutline = true;
      mesh.renderOrder = 2;
      this.group.add(mesh);
      this.markings.push({ mesh, when: m.when });
    }

    this._lighting(hw, hd, H, dim);
  }

  _windowWall(win, hw, hd, H, wallColor) {
    const north = win.wall === 'north';
    const mat = toon(wallColor, { map: wallTexture([1, 1]), unique: true });
    const span = north ? hw : hd;
    const centers = north ? win.x : win.z;
    const add = (c, len, y0, y1) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(north ? len : 0.24, y1 - y0, north ? 0.24 : len), mat);
      if (north) m.position.set(c, (y0 + y1) / 2, -hd - 0.12);
      else m.position.set(hw + 0.12, (y0 + y1) / 2, c);
      m.castShadow = true; m.receiveShadow = true;
      this.group.add(m); this.blockers.push(m);
    };
    const edges = [-span];
    centers.forEach((c) => { edges.push(c - win.width / 2, c + win.width / 2); });
    edges.push(span);
    for (let i = 0; i < edges.length; i += 2) add((edges[i] + edges[i + 1]) / 2, edges[i + 1] - edges[i], 0, H);
    const frameM = toon('#6f7d78');
    centers.forEach((c) => {
      if (win.sill > 0.05) add(c, win.width, 0, win.sill);
      add(c, win.width, win.top, H);
      if (north) {
        this.group.add(Props.box(win.width + 0.1, 0.08, 0.3, toon(P.desk), c, win.sill, -hd - 0.05));
        for (let k = -1; k <= 1; k++) this.group.add(Props.box(0.06, win.top - win.sill, 0.08, frameM, c + k * win.width / 3, (win.sill + win.top) / 2, -hd - 0.1));
      } else {
        this.group.add(Props.box(0.3, 0.08, win.width + 0.1, toon(P.desk), hw + 0.07, win.sill, c));
        this.group.add(Props.box(0.08, win.top - win.sill, 0.06, frameM, hw + 0.02, (win.sill + win.top) / 2, c));
        this.group.add(Props.box(0.08, 0.06, win.width, frameM, hw + 0.02, (win.sill + win.top) / 2 + 0.3, c));
      }
    });
    if (win.outside === 'sky') {
      this.skyTex = skyTexture();
      this.skyTex.repeat.set(1.4, 1);
      const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), flat('#ffffff', { map: this.skyTex, unique: true }));
      sky.position.set(hw + 9, 3, 0); sky.rotation.y = -Math.PI / 2;
      this.group.add(sky);
      const ghost = new THREE.Group();
      const gm = toon('#a9d9cd');
      for (let i = 0; i < 3; i++) ghost.add(Props.box(1.6, 0.9 + i * 0.4, 1.4, gm, 0, i * 1.0, i * 1.6 - 1.6));
      ghost.position.set(hw + 8, 1.5, 3.5);
      this.group.add(ghost);
      this.ghost = ghost;
    } else if (win.outside === 'officeBelow') {
      // a whole office floor, one storey down, seen from above
      const y = -2.4;
      const below = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), toon('#ffffff', { map: carpetTexture([9, 7]), unique: true }));
      below.rotation.x = -Math.PI / 2; below.position.set(0, y, -hd - 10.5); below.receiveShadow = true;
      this.group.add(below);
      const wallM = toon('#ffffff', { map: wallTexture([16, 1]), unique: true });
      for (const [x, z, w, r] of [[0, -hd - 20.5, 26, 0], [-13, -hd - 10.5, 20, Math.PI / 2], [13, -hd - 10.5, 20, -Math.PI / 2]]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 6, 0.24), wallM); m.position.set(x, y + 3, z); m.rotation.y = r; this.group.add(m);
      }
      for (const z of [-hd - 4, -hd - 9, -hd - 14]) for (const x of [-6, 0, 6]) {
        const l = Props.ceilingLight(); l.position.set(x, y + 3.6, z); l.rotation.x = Math.PI; this.group.add(l);
      }
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(win.width, win.top - win.sill), new THREE.MeshBasicMaterial({ color: '#a8d8cf', transparent: true, opacity: 0.12, depthWrite: false }));
      glass.position.set(0, (win.sill + win.top) / 2, -hd - 0.08); glass.userData.noOutline = true;
      this.group.add(glass);
      const light = new THREE.PointLight('#f4f8e6', 30, 24, 1.2); light.position.set(0, y + 3.4, -hd - 9); this.group.add(light);
    }
  }

  _placeProp(p, index) {
    const o = p.opts || {};
    const builder = {
      deskPod: () => Props.deskPod({ ...o, screens: o.screens && o.screens.map((s) => (s ? this.lines(s) : null)) }),
      supervisorDesk: () => Props.supervisorDesk(this.T('nameplate')),
      photoFrame: Props.photoFrame,
      chair: () => Props.chair(),
      plant: () => Props.plant(p.scale || 1),
      receptionCounter: Props.receptionCounter,
      idCard: Props.idCard,
      memo: Props.memo,
      elevator: Props.elevator,
      letterBoard: () => Props.letterBoard(this.lines('directory_board')),
      coatRack: Props.coatRack,
      column: Props.column,
      filingCabinet: () => Props.filingCabinet(o),
      waterCooler: Props.waterCooler,
      trashBin: Props.trashBin,
      wallClock: Props.wallClock,
      framedPrint: () => Props.framedPrint(...(p.colors || [])),
      hiddenDoor: () => Props.hiddenDoor(o.sign ? this.T(o.sign) : 'ROOM 9'),
      archiveRow: () => Props.archiveRow(o),
      archiveDesk: () => Props.archiveDesk({ screenLines: o.screen ? this.lines(o.screen) : undefined }),
      deskLamp: Props.deskLamp,
      railing: () => Props.railing(o),
    }[p.type];
    if (!builder) { console.warn('Unknown prop', p.type); return; }
    const obj = builder();
    const [x, a, b] = p.pos;
    if (p.pos.length === 3) obj.position.set(x, a, b); else obj.position.set(x, 0, a);
    obj.rotation.y = p.rot || 0;
    this.group.add(obj);

    const cols = obj.userData.colliders || [];
    const below = obj.position.y < -0.5; // decorative, out of reach
    obj.userData.colliderRefs = below ? [] : cols.map((c) => {
      const cos = Math.cos(obj.rotation.y), sin = Math.sin(obj.rotation.y);
      const wx = obj.position.x + c.x * cos + c.z * sin;
      const wz = obj.position.z - c.x * sin + c.z * cos;
      return this.collision.addBox(wx, wz, c.hx * (p.scale || 1), c.hz * (p.scale || 1), obj.rotation.y, p.entity || p.type);
    });
    if (p.type === 'column' || p.type === 'archiveRow') obj.traverse((m) => m.isMesh && this.blockers.push(m));

    if (p.type === 'deskPod' && o.playerSlot !== undefined) this.playerCrt = obj.userData.crts[o.playerSlot];
    if (p.type === 'deskPod' && o.cardigan) {
      const seat = obj.userData.seats[0];
      const c = Props.box(0.48, 0.5, 0.08, toon(P.mustard), 0, 0.72, -0.24); c.rotation.x = 0.15; seat.add(c);
      seat.add(Props.box(0.5, 0.05, 0.3, toon(P.mustard), 0, 0.5, -0.05));
    }
    if (p.type === 'wallClock' && !this.clock) this.clock = obj;
    if (p.type === 'photoFrame') this.photo = obj;
    if (p.type === 'hiddenDoor' && p.entity === 'hidden_door') this.door = obj;

    if (p.entity) {
      this.entities.set(p.entity, { id: p.entity, object: obj, anchor: new THREE.Vector3(...(p.anchor || [obj.position.x, 1, obj.position.z])) });
    } else if (!below) {
      this._registerGeneric(p.type, obj, index);
    }
    // seats inside desk pods are sittable too
    if (!below && obj.userData.seats && !o.cardigan) {
      obj.updateMatrixWorld(true);
      obj.userData.seats.forEach((seat, si) => {
        const wp = new THREE.Vector3(); seat.getWorldPosition(wp);
        this.generics.push({ id: `g:seat:${index}:${si}`, type: 'chair', object: seat, anchor: new THREE.Vector3(wp.x, 0.9, wp.z), seat: { x: wp.x, z: wp.z, yaw: obj.rotation.y + seat.rotation.y } });
      });
    }
  }

  _registerGeneric(type, obj, index) {
    const g = GENERIC[type];
    if (!g) return;
    const anchor = new THREE.Vector3(obj.position.x, Math.max(0.8, obj.position.y + (g.anchorY ?? 1.0)), obj.position.z);
    const entry = { id: `g:${type}:${index}`, type, object: obj, anchor };
    if (g.action === 'sit') entry.seat = { x: obj.position.x, z: obj.position.z, yaw: obj.rotation.y };
    this.generics.push(entry);
  }

  _lighting(hw, hd, H, dim) {
    const hemi = new THREE.HemisphereLight(dim ? '#d6dccb' : '#fff8e6', dim ? '#4a5a52' : '#7f9f8c', dim ? 0.75 : 1.15);
    this.group.add(hemi);
    const sun = new THREE.DirectionalLight(dim ? '#e8f0dc' : '#ffeccc', dim ? 1.2 : 2.7);
    sun.position.set(hw + 10, 14, -3);
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    const s = this.quality === 'low' ? 1024 : 2048;
    sun.shadow.mapSize.set(s, s);
    const c = sun.shadow.camera;
    const ext = Math.max(hw, hd) + 4;
    c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 1; c.far = 60;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    this.group.add(sun, sun.target);
    this.sun = sun;
    const fill = new THREE.DirectionalLight('#bfe8dd', dim ? 0.35 : 0.55);
    fill.position.set(-10, 6, 8);
    this.group.add(fill);
  }

  setEntityVisible(id, visible) {
    const e = this.entities.get(id);
    if (!e || !e.object) return;
    e.object.visible = visible;
    (e.object.userData.colliderRefs || []).forEach((c) => (c.enabled = visible));
  }

  update(dt, { clockFrozen = false } = {}) {
    this.time += dt;
    if (this.skyTex) this.skyTex.offset.x = (this.time * 0.004) % 1;
    if (this.ghost) this.ghost.position.y = 1.5 + Math.sin(this.time * 0.25) * 0.2;
    if (this.clock) {
      const u = this.clock.userData;
      const sec = this.time;
      const minutes = clockFrozen ? 14 : 14 + sec / 60;
      const hours = 9 + minutes / 60;
      u.second.rotation.z = -(sec % 60) / 60 * Math.PI * 2;
      u.minute.rotation.z = -(minutes / 60) * Math.PI * 2;
      u.hour.rotation.z = -(hours / 12) * Math.PI * 2;
    }
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      for (const m of mats) { if (m.map && m.map.isCanvasTexture) m.map.dispose(); }
    });
  }
}
