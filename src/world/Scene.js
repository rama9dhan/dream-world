import * as THREE from 'three';
import { toon, flat } from '../core/materials.js';
import { kickBall, stepBall } from './BallPhysics.js';
import { CollisionWorld } from './Collision.js';
import { t, tr } from '../i18n/i18n.js';
import { GENERIC } from '../systems/GenericInteractions.js';
import { KampungBuilder, canvasTex, rng, pavingTexture } from './Kampung.js';
import { PropKit } from './props2.js';
import * as Props from './props.js';
import { paintedSkyDome } from './sky.js';
import { batchStatic } from './batch.js';

// "scene" world type — a declarative builder used by Episodes 03–06.
// Layout keys (all optional):
//   sky: 'day'|'dusk'|'night'|'dream'   bg / fog: [color, near, far]   shade
//   light: { hemi:[sky, ground, i], sun:[color, i, [x,y,z]], fill:[color,i], points:[[x,y,z,color,i,dist]] }
//   ground: [{ size:[w,d], pos:[x,z], tex, color, y }]
//   rooms:  [{ pos:[x,z], size:[w,d], h, wall, floor, ceiling, doors:[{side:'n'|'s'|'e'|'w', at, w}], windows:[{side, at, w}] }]
//   props:  [{ type, pos:[x,z]|[x,y,z], rot, entity, anchor, opts, scale }]
//   lines:  string lights [[x0,y0,z0,x1,y1,z1]]
//   bounds: [x0, x1, z0, z1]   (invisible walls)
// Interface matches Environment / Kampung (see worlds.js).

function groundTex(kind, size) {
  const [w, d] = size;
  if (kind === 'paving') { const tx = pavingTexture(); tx.repeat.set(w / 6, d / 6); return tx; }
  return canvasTex(256, 256, (g, W, H) => {
    const r = rng(kind.length * 13);
    if (kind === 'tiles' || kind === 'checker') {
      const n = kind === 'checker' ? 4 : 8;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? (kind === 'checker' ? '#c0443f' : '#e9e2d0') : (kind === 'checker' ? '#f2c33d' : '#d6cdb8');
        g.fillRect(x * W / n, y * H / n, W / n, H / n);
      }
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * W / n, 0); g.lineTo(i * W / n, H); g.moveTo(0, i * H / n); g.lineTo(W, i * H / n); g.stroke(); }
    } else if (kind === 'wood') {
      g.fillStyle = '#b08458'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(60,30,10,${0.08 + r() * 0.1})`; g.fillRect(0, i * 32, W, 30); g.fillStyle = 'rgba(40,20,10,0.4)'; g.fillRect(0, i * 32, W, 2); }
    } else if (kind === 'hex') {
      g.fillStyle = '#c9b49a'; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(80,60,40,0.35)'; g.lineWidth = 3;
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
        const cx = x * 48 + (y % 2) * 24, cy = y * 42;
        g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24); } g.closePath(); g.stroke();
      }
    } else if (kind === 'grass') {
      g.fillStyle = '#7fae6a'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(40,90,40,0.25)' : 'rgba(200,230,150,0.2)'; g.fillRect(r() * W, r() * H, 2, 5); }
    } else {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.1})`; g.fillRect(r() * W, r() * H, 2, 2); }
    }
  }, [w / 4, d / 4]);
}

export class Scene {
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
    this.dynamics = [];
    this.animated = [];
    this.time = 0;
    const L = this.layout;
    this.outdoor = !!L.sky;
    this.roomHeight = L.roomHeight || (this.outdoor ? 30 : 3.2);
    this.shadeTint = L.shade || '#7fa7a4';
    const bg = L.bg || (L.sky === 'night' ? '#1b2240' : '#cfe9df');
    this.background = new THREE.Color(bg);
    this.fog = L.fog ? new THREE.Fog(...L.fog) : (this.outdoor ? new THREE.Fog(bg, 26, 70) : null);
    this.B = new KampungBuilder(this);
    this.K = new PropKit(this, this.B);
    this._build();
  }

  T(key) { return t(`gameplay.${this.episode.id}.world.${key}`); }
  lines(key) { const v = tr(`gameplay.${this.episode.id}.world.${key}`); return Array.isArray(v) ? v : String(v).split('\n'); }

  _build() {
    const L = this.layout;
    if (L.sky) { this.sky = paintedSkyDome(L.sky); this.group.add(this.sky); }
    // ground layers stack with a real gap + polygon offset so overlapping
    // planes (grass under paving, etc.) never z-fight at distance
    (L.ground || []).forEach((gdef, gi) => {
      const mat = toon(gdef.color || '#ffffff', { map: gdef.tex ? groundTex(gdef.tex, gdef.size) : null, unique: true });
      mat.polygonOffset = true; mat.polygonOffsetFactor = -gi; mat.polygonOffsetUnits = -gi * 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(...gdef.size), mat);
      m.rotation.x = -Math.PI / 2; m.position.set(gdef.pos?.[0] || 0, (gdef.y ?? 0) + gi * 0.014, gdef.pos?.[1] || 0); m.receiveShadow = true;
      this.group.add(m);
    });
    for (const r of L.rooms || []) this._room(r);
    (L.props || []).forEach((p, i) => this._prop(p, i));
    for (const ln of L.lines || []) this._stringLights(...ln);
    if (L.bounds) {
      const [x0, x1, z0, z1] = L.bounds;
      this.collision.addBox((x0 + x1) / 2, z0 - 0.5, (x1 - x0) / 2 + 1, 0.5);
      this.collision.addBox((x0 + x1) / 2, z1 + 0.5, (x1 - x0) / 2 + 1, 0.5);
      this.collision.addBox(x0 - 0.5, (z0 + z1) / 2, 0.5, (z1 - z0) / 2 + 1);
      this.collision.addBox(x1 + 0.5, (z0 + z1) / 2, 0.5, (z1 - z0) / 2 + 1);
    }
    this._lighting();
    if (L.batch !== false) {
      const stat = new THREE.Group();
      this.batchInfo = batchStatic(this.group, stat);
      this.group.add(stat);
    }
  }

  _room(r) {
    const [cx, cz] = r.pos || [0, 0];
    const [w, d] = r.size;
    const h = r.h || 3.0;
    const wallM = this.B.wall(r.wall || '#e7dcc4');
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon(r.floorColor || '#ffffff', { map: groundTex(r.floor || 'tiles', [w, d]), unique: true }));
    floor.material.polygonOffset = true; floor.material.polygonOffsetFactor = -6; floor.material.polygonOffsetUnits = -24;
    floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0.03, cz); floor.receiveShadow = true; this.group.add(floor);
    if (r.ceiling !== false) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon(r.ceiling || '#efe9da'));
      c.rotation.x = Math.PI / 2; c.position.set(cx, h, cz); c.userData.noOutline = true; this.group.add(c);
    }
    const sides = { n: { len: w, x: cx, z: cz - d / 2, rot: 0 }, s: { len: w, x: cx, z: cz + d / 2, rot: Math.PI }, w: { len: d, x: cx - w / 2, z: cz, rot: Math.PI / 2 }, e: { len: d, x: cx + w / 2, z: cz, rot: -Math.PI / 2 } };
    for (const [side, S] of Object.entries(sides)) {
      if ((r.open || []).includes(side)) continue;
      const sgn = side === 'n' || side === 'e' ? 1 : -1; // world offset → local wall axis
      const gaps = [...(r.doors || []).filter((q) => q.side === side).map((q) => ({ at: sgn * (q.at || 0), w: q.w || 1.2, door: true })),
        ...(r.windows || []).filter((q) => q.side === side).map((q) => ({ at: sgn * (q.at || 0), w: q.w || 1.4, window: true }))].sort((a, b) => a.at - b.at);
      // build wall segments around gaps (along local x from -len/2 to len/2)
      let x = -S.len / 2;
      const seg = (a, b, y0, y1) => {
        if (b - a < 0.02) return;
        const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, 0.16), wallM);
        m.castShadow = true; m.receiveShadow = true;
        const lx = (a + b) / 2;
        m.position.set(S.x + Math.cos(S.rot) * lx, (y0 + y1) / 2, S.z - Math.sin(S.rot) * lx);
        m.rotation.y = S.rot; this.group.add(m);
        if (y0 < 1) this.collision.addBox(m.position.x, m.position.z, (b - a) / 2, 0.1, S.rot, 'wall');
      };
      for (const gp of gaps) {
        seg(x, gp.at - gp.w / 2, 0, h);
        if (gp.door) seg(gp.at - gp.w / 2, gp.at + gp.w / 2, 2.25, h);
        if (gp.window) {
          seg(gp.at - gp.w / 2, gp.at + gp.w / 2, 0, 0.95); seg(gp.at - gp.w / 2, gp.at + gp.w / 2, 2.2, h);
          const glass = new THREE.Mesh(new THREE.PlaneGeometry(gp.w, 1.25), toon(r.glass || '#bfe3e0', { emissive: r.glass || '#bfe3e0', emissiveIntensity: 0.25 }));
          const lx = gp.at; glass.position.set(S.x + Math.cos(S.rot) * lx, 1.575, S.z - Math.sin(S.rot) * lx); glass.rotation.y = S.rot; glass.userData.noOutline = true; this.group.add(glass);
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.25, 0.18), toon('#5e3a24')); bar.position.copy(glass.position); bar.rotation.y = S.rot; this.group.add(bar);
        }
        x = gp.at + gp.w / 2;
      }
      seg(x, S.len / 2, 0, h);
      // skirting
      const sk = new THREE.Mesh(new THREE.BoxGeometry(S.len, 0.12, 0.18), toon(r.skirt || '#8a7a66'));
      sk.position.set(S.x, 0.06, S.z); sk.rotation.y = S.rot; this.group.add(sk);
    }
    if (r.lamp !== false) {
      const l = new THREE.PointLight(r.lampColor || '#fff1d6', r.lampI ?? 6, Math.max(w, d) * 1.1, 1.6);
      l.position.set(cx, h - 0.3, cz); this.group.add(l);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), toon('#fff6dc', { emissive: '#fff6dc', emissiveIntensity: 1.5 })); bulb.position.copy(l.position); bulb.userData.noOutline = true; this.group.add(bulb);
    }
  }

  _prop(p, index) {
    const K = this.K, B = this.B, o = p.opts || {};
    const builders = {
      // reused from Episode 02 / 01
      bench: () => B.bench(), stool: () => B.stool(), table: () => B.table(), radio: () => B.radio(), cat: () => B.cat(),
      bicycle: () => B.bicycle(), potPlant: () => B.potPlant(o), palm: () => B.palm(o), bigTree: () => B.bigTree(), lampPost: () => B.lampPost(),
      cart: () => B.cart(o), sandals: () => B.sandals(), jerrycan: () => B.jerrycan(), basin: () => B.basin(o.r || 1.35), lantern: () => B.lantern(), house: () => B.house(o), ball: () => B.ball(),
      chair: () => Props.chair(), plant: () => Props.plant(p.scale || 1), filingCabinet: () => Props.filingCabinet(o), archiveRow: () => Props.archiveRow(o),
      archiveDesk: () => Props.archiveDesk({ screenLines: o.screen ? this.lines(o.screen) : undefined }), wallClock: () => Props.wallClock(), deskLamp: () => Props.deskLamp(),
      waterCooler: () => Props.waterCooler(), trashBin: () => Props.trashBin(), column: () => Props.column(),
    };
    const build = builders[p.type] || (K[p.type] ? () => K[p.type](o) : null);
    if (!build) { console.warn('Unknown scene prop', p.type); return; }
    const obj = build();
    const [x, a, b] = p.pos;
    if (p.pos.length === 3) obj.position.set(x, a, b); else obj.position.set(x, 0, a);
    obj.rotation.y = p.rot || 0;
    if (p.scale) obj.scale.setScalar(p.scale);
    this.group.add(obj);
    if (obj.userData.animate) { this.animated.push(obj); obj.userData.keep = true; }
    if (p.entity || p.keep) obj.userData.keep = true;
    const cos = Math.cos(obj.rotation.y), sin = Math.sin(obj.rotation.y), sc = p.scale || 1;
    const solid = p.solid !== false && obj.position.y < 0.6;
    obj.userData.colliderRefs = solid ? (obj.userData.colliders || []).map((c) => this.collision.addBox(
      obj.position.x + (c.x * cos + c.z * sin) * sc, obj.position.z + (-c.x * sin + c.z * cos) * sc, c.hx * sc, c.hz * sc, obj.rotation.y, p.entity || p.type)) : [];
    if (p.block) obj.traverse((m) => m.isMesh && this.blockers.push(m));
    if (p.type === 'door' && o.open) obj.userData.setOpen(true);
    if (p.entity) {
      this.entities.set(p.entity, { id: p.entity, object: obj, anchor: new THREE.Vector3(...(p.anchor || [obj.position.x, obj.position.y + 1, obj.position.z])) });
    } else {
      const gen = GENERIC[p.generic || p.type];
      if (gen) {
        const anchor = new THREE.Vector3(obj.position.x, Math.max(0.6, obj.position.y + (gen.anchorY ?? 1.0)), obj.position.z);
        const entry = { id: `g:${p.type}:${index}`, type: p.generic || p.type, object: obj, anchor };
        if (gen.action === 'sit') entry.seat = { x: obj.position.x, z: obj.position.z, yaw: obj.rotation.y };
        if (p.type === 'ball') { const dyn = { type: 'ball', obj, vel: new THREE.Vector2(), home: new THREE.Vector2(obj.position.x, obj.position.z) }; this.dynamics.push(dyn); entry.dynamic = dyn; obj.userData.keep = true; }
        this.generics.push(entry);
      }
    }
    return obj;
  }

  _stringLights(x0, y0, z0, x1, y1, z1, colors) {
    const n = Math.max(6, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.6));
    const pts = [];
    for (let i = 0; i <= n; i++) { const k = i / n; pts.push(new THREE.Vector3(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 0.5, z0 + (z1 - z0) * k)); }
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.01, 3), toon('#2c2a28'));
    wire.userData.noOutline = true; this.group.add(wire);
    const cs = colors || ['#ffd36b', '#ff8fa3', '#9be3ff', '#b8ffcf'];
    pts.forEach((p, i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 4), toon(cs[i % cs.length], { emissive: cs[i % cs.length], emissiveIntensity: 2 })); b.position.copy(p); b.position.y -= 0.06; b.userData.noOutline = true; this.group.add(b); });
  }

  _lighting() {
    const L = this.layout.light || {};
    const [hs, hg, hi] = L.hemi || (this.outdoor ? ['#fff4e2', '#86a29e', 1.35] : ['#fff8e6', '#7f8f84', 1.0]);
    this.group.add(new THREE.HemisphereLight(hs, hg, hi));
    const [sc, si, sp] = L.sun || ['#ffeccc', this.outdoor ? 2.4 : 1.6, [12, 16, 8]];
    const sun = new THREE.DirectionalLight(sc, si);
    sun.position.set(...sp); sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    const s = this.quality === 'low' ? 1024 : 2048;
    sun.shadow.mapSize.set(s, s);
    const ext = this.layout.shadowExtent || 22;
    Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 90 });
    sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.04;
    this.group.add(sun, sun.target);
    this.sun = sun;
    if (L.fill !== null) { const [fc, fi] = L.fill || ['#bfe8dd', 0.5]; const f = new THREE.DirectionalLight(fc, fi); f.position.set(-10, 8, -6); this.group.add(f); }
    const cap = this.quality === 'low' ? 3 : 8;
    (L.points || []).slice(0, cap).forEach(([x, y, z, c = '#ffcf86', i = 4, dist = 7]) => { const pl = new THREE.PointLight(c, i, dist, 1.4); pl.position.set(x, y, z); this.group.add(pl); });
  }

  setEntityVisible(id, visible) {
    const e = this.entities.get(id);
    if (!e || !e.object) return;
    e.object.visible = visible;
    (e.object.userData.colliderRefs || []).forEach((c) => (c.enabled = visible));
  }

  /** Doors and other stateful entities: called by Game.refreshWorld via world.state rules. */
  setEntityState(id, key, value) {
    const e = this.entities.get(id);
    if (!e) return;
    if (key === 'open' && e.object.userData.setOpen) e.object.userData.setOpen(value);
  }

  kick(dyn, fromX, fromZ, power = 5) { kickBall(dyn, fromX, fromZ, power); }

  update(dt, ctx = {}) {
    this.time += dt;
    for (const a of this.animated) a.userData.animate(this.time, dt);
    if (this.sky) this.sky.rotation.y = this.time * 0.003;
    for (const d of this.dynamics) {
      const pl = ctx.player;
      if (pl && d.type === 'ball') {
        const p = d.obj.position;
        if (Math.hypot(p.x - pl.position.x, p.z - pl.position.z) < 0.5 && pl.speed > 0.5 && d.h < 0.35) kickBall(d, pl.position.x, pl.position.z, Math.min(6, pl.speed * 1.3), 0.12);
      }
      if (d.vel.lengthSq() > 4e-4 || d.h > 0 || d.vy) stepBall(d, dt, this.collision, ctx.onBounce);
    }
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      for (const m of mats) { if (m.map && m.map.isCanvasTexture && m.map !== this.sky?.material?.map) m.map.dispose(); }
    });
  }
}
