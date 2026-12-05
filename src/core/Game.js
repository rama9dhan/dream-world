import * as THREE from 'three';
import { Renderer } from './Renderer.js';
import { applyAvatar, loadAvatar } from '../data/avatar.js';
import { preloadHero } from '../player/HeroModel.js';
import { InputManager } from '../input/InputManager.js';
import { CameraController } from '../camera/CameraController.js';
import { PlayerController } from '../player/PlayerController.js';
import { photoTexture } from '../world/props.js';
import { WORLD_TYPES } from '../world/worlds.js';
import { NPC } from '../systems/NPC.js';
import { InteractionSystem } from '../systems/InteractionSystem.js';
import { EpisodeManager } from '../systems/EpisodeManager.js';
import { GameState } from '../systems/GameState.js';
import { ProgressStore, Settings } from '../systems/SaveSystem.js';
import { AudioManager } from '../systems/AudioManager.js';
import { UI } from '../ui/UI.js';
import { DreamClassification } from '../puzzles/DreamClassification.js';
import { CardPuzzle } from '../puzzles/CardPuzzle.js';
import { MEMORIES, ACHIEVEMENTS, getMemory } from '../data/memories.js';
import { MINIGAMES } from '../minigames/registry.js';
import { EPISODES, getEpisode, getLevel, nextLevel } from '../data/registry.js';
import { CHARACTERS } from '../data/characters.js';
import { PALETTE } from '../data/palette.js';
import { t, onLangChange } from '../i18n/i18n.js';

const PUZZLES = { dream_classification: DreamClassification, card: CardPuzzle };

export class Game {
  constructor({ canvas, uiRoot }) {
    this.THREE = THREE;
    this.settings = new Settings();
    this.stores = { player: new ProgressStore('player'), dev: new ProgressStore('dev') };
    this.devEnabled = false;
    this.audio = new AudioManager(this.settings);
    this.renderer = new Renderer(canvas);
    this.input = new InputManager(canvas, uiRoot, this.settings);
    this.ui = new UI(uiRoot, this);
    document.body.classList.toggle('is-touch', this.input.isTouch);
    this.cameraCtl = new CameraController(this.renderer.aspect);
    this.cameraCtl.setAspect(this.renderer.aspect);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.ink);
    this.mode = 'boot';
    this.focusOn = false;
    this.focusAmt = 0;
    this.pulse = 0;
    this.saveTimer = 0;
    this._last = performance.now();
    this._muteRestore = null;
    this.runToken = 0;
    this.episode = EPISODES[0];
    this.state = new GameState(this.episode.id, this.episode.levels[0].id);
    this.npcs = [];
    this.shimmers = [];
    this.minigame = null;
    this.freeCam = null;
    this.godMode = false;
    this.fps = 0;
    this.maxDt = 1 / 20; // tests raise this so slow software rendering still runs in real time

    applyAvatar(loadAvatar());
    this.player = new PlayerController(null, this.audio);
    this.scene.add(this.player.object);
    this.interaction = new InteractionSystem(this);
    this.episodeMgr = new EpisodeManager(this);

    // Robust resize: iOS URL-bar collapse, rotation, split-screen, desktop window drags.
    let rz = 0; const kick = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { this._resize(); setTimeout(() => this._resize(), 250); }); };
    window.addEventListener('resize', kick);
    window.addEventListener('orientationchange', () => setTimeout(kick, 120));
    window.visualViewport?.addEventListener('resize', kick);
    window.addEventListener('pageshow', kick);
    document.addEventListener('fullscreenchange', kick);
    this.settings.onChange((k) => { if (k === 'touchControls') this._applyTouchVisibility(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'play') this.save(); });
    onLangChange(() => this._onLanguageChanged());
  }

  /** The progress store in use: the dev store whenever Developer Mode is on. */
  get progress() { return this.devEnabled ? this.stores.dev : this.stores.player; }

  _resize() {
    this.renderer.resize();
    this.cameraCtl.setAspect(this.renderer.aspect);
  }

  // ── worlds ──────────────────────────────────────────────────
  _buildWorld(episode, worldId) {
    if (this.env && this.envKey === `${episode.id}:${worldId}`) return false;
    if (this.env) {
      this.scene.remove(this.env.group);
      this.env.dispose?.();
      this.shimmers.forEach((s) => this.scene.remove(s.sprite));
      this.shimmers = [];
    }
    const def = episode.worlds[worldId];
    const Type = WORLD_TYPES[def.type];
    const quality = this.renderer.isMobile ? 'low' : 'high';
    this.env = new Type(episode, worldId, def, { quality });
    this.envKey = `${episode.id}:${worldId}`;
    this.worldId = worldId;
    this.worldDef = def;
    this.scene.add(this.env.group);
    this.scene.fog = this.env.fog || null;
    this.scene.background = this.env.background || new THREE.Color(PALETTE.ink);
    this.renderer.setShadeTint(this.env.shadeTint || '#7fa7a4');
    this.player.collision = this.env.collision;
    this.cameraCtl.blockers = this.env.blockers;
    this.cameraCtl.roomHeight = this.env.roomHeight;
    this.cameraCtl.camera.far = this.env.outdoor ? 120 : 80;
    this.cameraCtl.camera.updateProjectionMatrix();
    this.audio.setAmbience(def.ambience || 'office');
    this.audio.setMusic(this.mode === 'menu' ? 'menu' : (episode.id || 'menu'));
    this._makeShimmers();
    return true;
  }

  _buildNpcs() {
    for (const n of this.npcs) { this.scene.remove(n.object); n.dispose(); }
    this.npcs = [];
    for (const d of this.episode.npcs) {
      if ((d.world || this.worldId) !== this.worldId) continue;
      if (d.levels && !d.levels.includes(this.state.level)) continue;
      const n = new NPC(d, this.env.collision);
      this.scene.add(n.object);
      this.npcs.push(n);
    }
  }

  // little rings that appear over unresolved anomalies in Focus Mode
  _makeShimmers() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.strokeStyle = 'rgba(220,255,240,0.9)'; g.lineWidth = 5;
    g.setLineDash([10, 9]);
    g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]); g.lineWidth = 2;
    g.beginPath(); g.arc(64, 64, 34, 0, Math.PI * 2); g.stroke();
    const tex = new THREE.CanvasTexture(c);
    this.shimmers = [];
    for (const def of this.episode.interactables) {
      if (!def.anomaly || (def.world || this.worldId) !== this.worldId) continue;
      const ent = this.env.entities.get(def.id);
      if (!ent) continue;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false }));
      s.position.copy(ent.anchor);
      s.scale.setScalar(0.7);
      s.renderOrder = 10;
      s.userData.noOutline = true;
      this.scene.add(s);
      this.shimmers.push({ sprite: s, def });
    }
  }

  async boot() {
    try { await preloadHero(); this.player.refreshLook(); } catch (e) { console.warn('[hero]', e); }
    // show the world of the last run behind the menu (or Episode 01)
    const last = this.progress.lastRun();
    const ep = (last && getEpisode(last.episode)) || EPISODES[0];
    const lvl = (last && getLevel(ep, last.level)) || ep.levels[0];
    this.episode = ep;
    this.state = GameState.fromPreset(ep.id, lvl);
    this._buildWorld(ep, lvl.world);
    this._buildNpcs();
    this.refreshWorld();
    this.player.place(lvl.spawn.pos[0], lvl.spawn.pos[1], lvl.spawn.facing);
    this.cameraCtl.snapBehind(this.player);
    this.loop();
    this.fadeTo(0, 1.2);
    const params = new URLSearchParams(location.search);
    if (params.has('unlock')) this.stores.player.setUnlockAll(params.get('unlock') !== '0');
    // deep link for testing: ?episode=ep02&level=l2 (dev mode only)
    if (this.devEnabled && params.get('episode')) {
      const e = params.get('episode'), l = params.get('level') || getEpisode(e)?.levels[0].id;
      if (getLevel(e, l)) {
        this.audio.start();
        if (params.get('minigame') === '1' && getLevel(e, l).minigame) return this.testMinigame(getLevel(e, l).minigame);
        return this.loadLevel(e, l, { fresh: true });
      }
    }
    await this.menuFlow();
  }

  // ── main loop ───────────────────────────────────────────────
  loop() {
    const tick = () => {
      requestAnimationFrame(tick);
      const now = performance.now();
      const raw = (now - this._last) / 1000;
      const dt = Math.min(raw, this.maxDt);
      this._last = now;
      this.fps += ((raw > 0 ? 1 / raw : 60) - this.fps) * 0.05;
      try { this.update(dt); } catch (err) { console.error(err); }
      this.renderer.render(this.scene, this.cameraCtl.camera, dt);
    };
    tick();
  }

  update(dt) {
    this.input.update(dt);
    const inPlay = this.mode === 'play';
    const modal = !!this.ui.modal;
    if (modal) this.ui.handleInput(this.input);
    this.input.virtual.el.classList.toggle('suspended', !!this.ui.modal && this.ui.modal.type !== 'bubble' && !this.ui.modal.allowPad);
    this.dev?.update(dt);

    this.player.object.visible = this.mode !== 'menu';
    if (this.mode === 'menu') {
      this._menuT = (this._menuT || 0) + dt;
      const mc = this.worldDef?.menuCam || { center: [0, 2, 6], radius: 4, look: [0, 1, -3] };
      const tt = this._menuT * 0.05;
      const cam = this.cameraCtl.camera;
      cam.position.set(mc.center[0] + Math.sin(tt) * mc.radius, mc.center[1] + Math.sin(tt * 2) * 0.2, mc.center[2] + Math.cos(tt) * mc.radius * 0.25);
      cam.lookAt(...mc.look);
    } else if (this.minigame) {
      this.input.gestureOwner = !!this.minigame.gestures;
      const cam0 = this.cameraCtl.camera;
      if (this._mgBase && this.minigame.ownsCamera) { cam0.position.copy(this._mgBase.p); cam0.quaternion.copy(this._mgBase.q); }
      this.minigame.update(dt, this.input);
      if (!this.minigame?.ownsCamera) this.cameraCtl.update(dt, this.input, this.player, { allowLook: !modal });
      else this._applyMgOrbit(dt, modal);
      this.state.playTime += dt;
    } else if (this.freeCam) {
      this.input.gestureOwner = false;
      this._updateFreeCam(dt);
    } else {
      this.input.gestureOwner = false; // a finished mini-game must not keep owning one-finger drags (camera lock)
      const busy = modal || this.episodeMgr.busy || !inPlay;
      this.player.frozen = busy;
      this.player.update(dt, this.input, this.cameraCtl.yaw);
      this.cameraCtl.update(dt, this.input, this.player, { allowLook: !modal || this.ui.modal?.type === 'bubble' });
      if (inPlay && !busy) this._gameplayInput();
      this.state.playTime += inPlay ? dt : 0;
      this.saveTimer += dt;
      if (inPlay && this.saveTimer > 15 && !busy) { this.saveTimer = 0; this.save(); }
    }

    for (const n of this.npcs) n.update(dt, this.player);
    this.env.update(dt, { clockFrozen: this.state.test(this.episode.world?.clockFrozen || ['__never']), player: this.player, onBounce: (v) => this.audio.play('kick', v) });

    // Focus Mode visuals
    this.focusAmt += ((this.focusOn ? 1 : 0) - this.focusAmt) * Math.min(1, dt * 4);
    this.renderer.focus = this.focusAmt;
    for (const m of this.env.markings) m.mesh.material.opacity = this.focusAmt * (this.state.test(m.when) ? 0.9 : 0);
    const tm = performance.now() / 1000;
    for (const s of this.shimmers) {
      const active = !!this.interaction.anomalyFor({ def: s.def });
      s.sprite.material.opacity = active ? this.focusAmt * (0.55 + Math.sin(tm * 3) * 0.25) : 0;
      s.sprite.material.rotation = tm * 0.4;
      s.sprite.scale.setScalar(0.6 + Math.sin(tm * 2) * 0.06);
    }
    this.pulse = Math.max(0, this.pulse - dt * 0.8);
    this.renderer.anomalyPulse = this.pulse;

    if (inPlay && !this.minigame && !this.freeCam) {
      const cand = modal || this.episodeMgr.busy || this.player.seated ? null : this.interaction.update();
      const info = this.interaction.promptFor(cand, this.focusOn);
      this.ui.prompt(info, cand?.anchor, this.input.glyph('interact'));
      this.ui.updateNpcBubbles(this.npcs, this.player.position, modal);
    } else {
      this.ui.prompt(null);
      this.ui.updateNpcBubbles(this.npcs, this.player.position, true);
    }
    this.ui.update();
  }

  _gameplayInput() {
    const p = this.input.pressed;
    if (p.pause) return this.pauseFlow();
    if (p.inventory) return this.openInventory();
    if (p.focus) this.toggleFocus();
    if (p.interact) this.interaction.interact(this.interaction.current, this.focusOn);
    else if (p.inspect) this.interaction.inspect(this.interaction.current, this.focusOn);
  }

  _updateFreeCam(dt) {
    const fc = this.freeCam;
    const i = this.input;
    fc.yaw -= i.look.x; fc.pitch = THREE.MathUtils.clamp(fc.pitch - i.look.y, -1.4, 1.4);
    const sp = (i.held.run ? 12 : 4.5) * dt;
    const f = new THREE.Vector3(-Math.sin(fc.yaw) * Math.cos(fc.pitch), Math.sin(fc.pitch), -Math.cos(fc.yaw) * Math.cos(fc.pitch));
    const r = new THREE.Vector3(Math.cos(fc.yaw), 0, -Math.sin(fc.yaw));
    fc.pos.addScaledVector(f, i.move.y * sp).addScaledVector(r, i.move.x * sp);
    if (i.held.jump) fc.pos.y += sp; if (i.held.inspect) fc.pos.y -= sp;
    const cam = this.cameraCtl.camera;
    cam.position.copy(fc.pos);
    cam.lookAt(fc.pos.clone().add(f));
    if (i.pressed.pause) this.setFreeCam(false);
  }

  setFreeCam(on) {
    if (on && !this.freeCam) {
      const cam = this.cameraCtl.camera;
      const d = new THREE.Vector3(); cam.getWorldDirection(d);
      this.freeCam = { pos: cam.position.clone(), yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y) };
    } else if (!on) this.freeCam = null;
    this.dev?.refresh();
  }

  toggleFocus(force) {
    this.focusOn = force === undefined ? !this.focusOn : force;
    this.audio.play(this.focusOn ? 'focusOn' : 'focusOff');
    this.ui.setFocus(this.focusOn);
  }

  pulseAnomaly() { this.pulse = 0.6; this.cameraCtl.shake = 0.35; }

  onHudButton(id) {
    this.audio.start();
    if (this.mode !== 'play' || this.ui.modal || (this.episodeMgr.busy && !this.minigame)) {
      if (id === 'pause' && this.minigame && !this.ui.modal) this.minigame.pause?.();
      return;
    }
    if (id === 'pause') this.pauseFlow();
    else if (id === 'inventory') this.openInventory();
    else if (id === 'focus') this.toggleFocus();
    else if (id === 'sound') {
      if (this._muteRestore == null) { this._muteRestore = this.settings.get('master') || 0.8; this.settings.set('master', 0); this.ui.setSoundIcon(true); }
      else { this.settings.set('master', this._muteRestore); this._muteRestore = null; this.ui.setSoundIcon(false); }
    } else if (id === 'pad') {
      this.settings.set('touchControls', this.input.virtual.visible ? 'off' : 'on');
    }
  }

  _applyTouchVisibility() {
    const pref = this.settings.get('touchControls');
    const want = pref === 'on' || (pref === 'auto' && this.input.isTouch);
    this.input.virtual.visible = this.mode === 'play' && want && !(this.minigame && this.minigame.hidePad);
    document.body.classList.toggle('touch-ui', this.input.virtual.visible);
  }

  // ── state → world ───────────────────────────────────────────
  refreshWorld() {
    if (!this.env) return;
    for (const def of this.episode.interactables) {
      if ((def.world || this.worldId) !== this.worldId) continue;
      if (def.visibleWhen) this.env.setEntityVisible(def.id, this.state.test(def.visibleWhen));
      if (def.openWhen && this.env.setEntityState) this.env.setEntityState(def.id, 'open', this.state.test(def.openWhen));
    }
    const w = this.episode.world || {};
    if (this.env.photo) {
      const pv = (w.photoVariant || []).find((r) => this.state.test(r.when));
      const variant = pv ? pv.variant : 'empty';
      if (this.env.photo.userData.variant !== variant) {
        const pic = this.env.photo.userData.picture;
        pic.material.map?.dispose();
        pic.material.map = photoTexture(variant);
        pic.material.needsUpdate = true;
        this.env.photo.userData.variant = variant;
      }
    }
    for (const npc of this.npcs) {
      const rule = (w.npcMood || []).find((r) => r.npc === npc.id && this.state.test(r.when));
      if (rule) { npc.pose = rule.pose; npc.stare = !!rule.stare; }
    }
  }

  revealEntity(id) {
    this.env.setEntityVisible(id, true);
    const e = this.env.entities.get(id);
    if (e?.object) {
      e.object.scale.set(1, 0.01, 1);
      const t0 = performance.now();
      const grow = () => {
        const k = Math.min(1, (performance.now() - t0) / 1600);
        e.object.scale.y = 0.01 + (1 - Math.pow(1 - k, 3)) * 0.99;
        if (k < 1) requestAnimationFrame(grow);
      };
      grow();
    }
    this.cameraCtl.shake = 0.6;
  }

  async openPuzzle(id) {
    const def = this.episode.puzzles[id];
    const P = PUZZLES[id] || (def && def.kind ? PUZZLES.card : null);
    if (!P || !def) return;
    if (this.focusOn) this.toggleFocus(false);
    const done = await this.ui.puzzle(new P(this, id, def));
    if (done) await this.episodeMgr.run(def.onComplete);
    else this.save();
    return done;
  }

  async openInventory() {
    this.audio.play('select');
    await this.ui.inventory(this.state, this.episode);
  }

  // ── levels ──────────────────────────────────────────────────
  /**
   * Load any episode/level directly.
   * opts.save  – a saved run payload to resume
   * opts.carry – keep the current run state (story transition between levels)
   * opts.fresh – start from the level's preset (direct level access)
   * opts.skipStart – don't run the level's start commands
   */
  async loadLevel(epId, levelId, opts = {}) {
    const ep = getEpisode(epId);
    const lvl = getLevel(ep, levelId);
    if (!ep || !lvl) { this.ui.toast(t('common.errors.levelMissing'), 'hint'); return; }
    this.abortFlows();
    const token = this.runToken;
    if (this.mode !== 'boot') await this.fadeTo(1, 0.45);
    if (token !== this.runToken) return;
    this.episode = ep;
    if (opts.save) this.state = GameState.from(opts.save.state);
    else if (opts.carry) { this.state = opts.carry; this.state.level = lvl.id; }
    else {
      this.state = GameState.fromPreset(ep.id, lvl);
      // direct level access: hand over the memories earlier levels would have given
      for (const m of lvl.preset?.memories || []) this.giveMemory(m, { quiet: true });
    }
    this.state.level = lvl.id;
    this._buildWorld(ep, lvl.world);
    this._buildNpcs();
    if (this.focusOn) this.toggleFocus(false);
    const sp = opts.save?.state?.player;
    if (sp) this.player.place(sp.x, sp.z, sp.yaw);
    else this.player.place(lvl.spawn.pos[0], lvl.spawn.pos[1], lvl.spawn.facing);
    this.player.model.setCardVisible(this.state.has('id_card'));
    this.player.noclip = this.godMode;
    this.cameraCtl.snapBehind(this.player);
    this.cameraCtl.pitch = 0.3;
    this.cameraCtl.focusPoint = null;
    this.refreshWorld();
    this.mode = 'play';
    this.ui.setHudVisible(true);
    this._applyTouchVisibility();
    this.ui.objective(this.episodeMgr.objectiveText(this.state.objectives.active), false);
    this.dev?.refresh();
    await this.fadeTo(0, 1.0);
    if (token !== this.runToken) return;
    this.ui.location(t(this.worldDef.name));
    if (!opts.save) this.save();
    if (!opts.save && !opts.skipStart) await this.episodeMgr.run(lvl.start || []);
  }

  restartLevel() {
    if (!this.state?.level) return;
    return this.loadLevel(this.episode.id, this.state.level, { fresh: true });
  }

  gotoLevel(levelId) {
    return this.loadLevel(this.episode.id, levelId, { carry: this.state });
  }

  /** Cancel scripts, modals and mini-games (used before loading a level). */
  abortFlows() {
    this.runToken++;
    this.episodeMgr.depth = 0;
    if (this.minigame) { const mg = this.minigame; this.minigame = null; mg.abort?.(); }
    this.ui.closeAll();
    this.player.external = false;
    this.player.frozen = false;
    this.cameraCtl.focusPoint = null;
    this.freeCam = null;
  }

  completeCurrentLevel() {
    const ep = this.episode, lvlId = this.state.level;
    if (!lvlId) return;
    this.progress.completeLevel(ep.id, lvlId);
    const flag = ep.levelFlags?.[lvlId];
    if (flag) this.state.flags.add(flag);
    this.ui.levelComplete(t(`episodes.${ep.id}.levels.${lvlId}.title`));
    this.audio.play('success');
    // story flows straight on inside the same world (Episode 01 levels 1→2→3)
    const nx = nextLevel(ep, lvlId);
    if (nx && nx.world === this.worldId && !nx.minigame && !ep.levelFlags) this.state.level = nx.id;
    this.dev?.refresh();
  }

  async offerNextLevel() {
    const ep = this.episode;
    const nx = nextLevel(ep, this.state.level);
    if (!nx) return;
    const go = await this.ui.confirm(t('menu.nextLevelPrompt', { level: t(`episodes.${ep.id}.levels.${nx.id}.title`) }), { yes: t('common.play'), no: t('common.later') });
    if (go) await this.gotoLevel(nx.id);
  }

  // ── mini-games ──────────────────────────────────────────────
  /** Runs a mini-game: setup → play → result (with retry). Resolves 'win' | 'lose' | 'quit'. */
  async runMinigame(id, { options = null, skipSetup = false, test = false } = {}) {
    const def = MINIGAMES[id];
    if (!def) { this.ui.toast(t('common.errors.minigameMissing'), 'hint'); return 'quit'; }
    const token = this.runToken;
    let opts = options;
    if (!skipSetup || !opts) {
      opts = await this.ui.minigameSetup(def, opts || this._lastMgOptions?.[id] || null, { test });
      if (!opts || token !== this.runToken) return 'quit';
    }
    this._lastMgOptions = { ...(this._lastMgOptions || {}), [id]: opts };
    if (this.focusOn) this.toggleFocus(false);
    for (;;) {
      const inst = new def.cls(this, def, opts);
      this.minigame = inst; this.mgOrbit = { yaw: 0, pitch: 0, zoom: 0 }; this._mgBase = null;
      this._applyTouchVisibility();
      this.dev?.refresh();
      let result;
      try { result = await inst.start(); } catch (err) { console.error('[minigame] ' + (err?.stack || err)); result = 'quit'; }
      if (this.minigame === inst) this.minigame = null;
      let summary = null; try { summary = inst.summary?.(); } catch (err) { console.warn('[minigame] summary', err); }
      inst.dispose?.();
      this._applyTouchVisibility();
      this.dev?.refresh();
      if (token !== this.runToken) return 'quit';
      if (result === 'quit') { this.player.external = false; return 'quit'; }
      this.progress.recordMinigame(id, result);
      this.player.model?.setExpression?.(result === 'win' ? 'cheer' : 'sad', 3.5);
      if (result === 'win') { const a = ACHIEVEMENTS.find((x) => x.minigame === id); if (a) this.achieve(a.id); }
      const again = await this.ui.minigameResult(def, result, summary);
      this.player.external = false;
      if (token !== this.runToken) return 'quit';
      if (again === 'retry') continue;
      if (again === 'setup') {
        const o2 = await this.ui.minigameSetup(def, opts, { test });
        if (!o2) return result;
        opts = o2; this._lastMgOptions[id] = opts;
        continue;
      }
      return result;
    }
  }

  /** Dev: jump straight into a mini-game's host level and open its setup. */
  async testMinigame(id) {
    const def = MINIGAMES[id];
    if (!def) return;
    const lvl = getLevel(def.host.episode, def.host.level);
    if (this.episode.id !== def.host.episode || this.worldId !== lvl.world || this.state.level !== lvl.id) {
      await this.loadLevel(def.host.episode, def.host.level, { fresh: true, skipStart: true });
    } else this.abortFlows();
    const r = await this.runMinigame(id, { test: true });
    if (r === 'win' && this.devEnabled) this.ui.toast(t('dev.status.minigameWon'), 'done');
  }

  /** Free Play: jump into any unlocked mini-game from the menu; returns to the menu after. */
  async freePlayMinigame(id) {
    const def = MINIGAMES[id];
    if (!def) return;
    const lvl = getLevel(def.host.episode, def.host.level);
    this.freePlay = true;
    await this.loadLevel(def.host.episode, def.host.level, { fresh: true, skipStart: true });
    this.freePlay = true;
    await this.runMinigame(id, {});
    this.freePlay = false;
    await this.fadeTo(1, 0.4);
    this.mode = 'menu';
    this.fadeTo(0, 0.6);
    return this.menuFlow();
  }

  /** A mini-game counts as unlocked for Free Play once its host level is reachable. */
  minigameUnlocked(id) {
    const def = MINIGAMES[id];
    if (!def) return false;
    if (this.devEnabled) return true;
    return this.progress.isLevelUnlocked(def.host.episode, def.host.level) || !!this.progress.data.minigames?.[id];
  }

  /** User orbit / zoom layered on top of whatever camera pose a mini-game set this frame. */
  _applyMgOrbit(dt, modal) {
    const cam = this.cameraCtl.camera, o = this.mgOrbit || (this.mgOrbit = { yaw: 0, pitch: 0, zoom: 0 });
    const inp = this.input;
    if (!modal) {
      o.yaw -= inp.look.x + (this._camDrag?.dx || 0);
      o.pitch = THREE.MathUtils.clamp(o.pitch + inp.look.y + (this._camDrag?.dy || 0), -0.7, 0.9);
      o.zoom = THREE.MathUtils.clamp(o.zoom + inp.zoomDelta * 2.2, -0.6, 1.4);
      if (this._camDrag) this._camDrag.dx = this._camDrag.dy = 0;
    }
    this._mgBase = this._mgBase || { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    this._mgBase.p.copy(cam.position); this._mgBase.q.copy(cam.quaternion);
    if (!o.yaw && !o.pitch && !o.zoom) return;
    cam.updateMatrixWorld();
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    // pivot: where the view ray meets the play-surface (y≈0.5), else 4m ahead
    let len = 4;
    if (fwd.y < -0.05) len = THREE.MathUtils.clamp((cam.position.y - 0.5) / -fwd.y, 1.2, 9);
    const pivot = cam.position.clone().addScaledVector(fwd, len);
    const off = cam.position.clone().sub(pivot);
    off.multiplyScalar(Math.exp(-o.zoom));
    const sph = new THREE.Spherical().setFromVector3(off);
    sph.theta -= o.yaw;
    sph.phi = THREE.MathUtils.clamp(sph.phi - o.pitch, 0.25, Math.PI / 2 + 0.25);
    off.setFromSpherical(sph);
    cam.position.copy(pivot).add(off);
    cam.position.y = Math.max(0.2, cam.position.y);
    cam.lookAt(pivot);
  }

  restartMinigame() { this.minigame?.restart?.(); }
  simulateMinigame(result) { this.minigame?.forceResult?.(result); }

  // ── dev / test helpers (used by the Developer Panel) ────────
  teleport(x, z, yaw) { this.player.place(x, z, yaw ?? this.player.yaw); this.cameraCtl.snapBehind(this.player); }
  resetPlayerPosition() { const l = getLevel(this.episode, this.state.level); if (l) this.teleport(l.spawn.pos[0], l.spawn.pos[1], l.spawn.facing); }
  setGodMode(v) { this.godMode = v; this.player.noclip = v; this.dev?.refresh(); }

  async skipObjective() {
    const id = this.state.objectives.active;
    if (!id) return false;
    const skip = this.episode.objectives[id]?.skip;
    if (skip) await this.episodeMgr.run(skip);
    else await this.episodeMgr.run([{ complete: id }]);
    return true;
  }

  async completeAllObjectives() {
    const l = getLevel(this.episode, this.state.level);
    if (l?.devComplete) await this.episodeMgr.run(l.devComplete);
    else this.completeCurrentLevel();
  }

  spawnNpc(characterId) {
    const ch = CHARACTERS[characterId];
    if (!ch) return null;
    const a = this.player.yaw;
    const x = this.player.position.x + Math.sin(a) * 1.6, z = this.player.position.z + Math.cos(a) * 1.6;
    const id = `dev_${characterId}_${Math.floor(Math.random() * 1e5)}`;
    const def = {
      id, character: characterId, world: this.worldId, position: [x, 0, z], facing: a + Math.PI, pose: 'stand', behavior: 'wander', wanderRadius: 1.5,
      interact: [{ do: [{ say: '__dev_hello' }] }], devSpawned: true,
    };
    const n = new NPC(def, this.env.collision);
    this.scene.add(n.object);
    this.npcs.push(n);
    return n;
  }

  removeNearestNpc() {
    let best = null, bd = Infinity;
    for (const n of this.npcs) {
      const d = n.object.position.distanceTo(this.player.position);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best) return null;
    this.scene.remove(best.object); best.dispose();
    this.npcs = this.npcs.filter((n) => n !== best);
    return best;
  }

  // ── save / load ─────────────────────────────────────────────
  save() {
    if (this.freePlay) return; // Free Play never touches the story save
    if (this.mode !== 'play' && this.mode !== 'paused') return;
    if (!this.state?.level) return;
    this.state.player = { x: this.player.position.x, z: this.player.position.z, yaw: this.player.yaw };
    this.progress.saveRun(this.episode.id, { level: this.state.level, world: this.worldId, state: this.state.serialize() });
  }

  fadeTo(target, seconds = 0.6) {
    return new Promise((resolve) => {
      const from = this.renderer.fade; const t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / (seconds * 1000));
        this.renderer.fade = from + (target - from) * k;
        if (k < 1) requestAnimationFrame(step); else resolve();
      };
      step();
    });
  }

  _onLanguageChanged() {
    // in-world signs and screens are drawn into textures: rebuild them
    if (this.env && (this.mode === 'play' || this.mode === 'paused')) {
      const pos = { x: this.player.position.x, z: this.player.position.z, yaw: this.player.yaw };
      const ep = this.episode;
      this.envKey = null;
      this._buildWorld(ep, this.worldId);
      // keep NPCs (and anything a mini-game placed) — just point them at the new collision world
      for (const n of this.npcs) { n.collision = this.env.collision; n.collider = this.env.collision.addBox(n.object.position.x, n.object.position.z, 0.28, 0.28, 0, `npc:${n.id}`); }
      this.player.place(pos.x, pos.z, pos.yaw);
      this.refreshWorld();
      this.ui.objective(this.episodeMgr.objectiveText(this.state.objectives.active), false);
      this.minigame?.onWorldRebuilt?.();
    }
    this.ui.onLanguageChanged();
    this.dev?.rebuild();
  }

  // ── flows ───────────────────────────────────────────────────
  async menuFlow() {
    this.freePlay = false;
    this.abortFlows();
    this.mode = 'menu';
    this.ui.setHudVisible(false);
    this._applyTouchVisibility();
    const token = this.runToken;
    for (;;) {
      if (token !== this.runToken) return;
      const last = this.progress.lastRun();
      const a = await this.ui.mainMenu({ hasSave: !!last, last });
      if (token !== this.runToken) return;
      this.audio.start();
      if (a === 'continue' && last) return this.loadLevel(last.episode, last.level, { save: last });
      if (a === 'new') {
        const first = EPISODES[0];
        if (this.progress.hasRun(first.id) && !(await this.ui.confirm(t('menu.confirmNew')))) continue;
        this.progress.clearRun(first.id);
        return this.loadLevel(first.id, first.levels[0].id, { fresh: true });
      }
      if (a === 'episodes') {
        const pick = await this.ui.episodeSelect();
        if (!pick) continue;
        if (pick.free && pick.minigame) return this.freePlayMinigame(pick.minigame);
        if (pick.test && pick.minigame) return this.testMinigame(pick.minigame);
        const run = this.progress.runFor(pick.episode);
        if (pick.resume && run) return this.loadLevel(pick.episode, run.level, { save: run });
        return this.loadLevel(pick.episode, pick.level, { fresh: true });
      }
      if (a === 'avatar') await this.ui.avatarScreen();
      if (a === 'settings') await this.ui.settings(this.settings);
      if (a === 'language') await this.ui.languagePicker();
      if (a === 'archive') await this.ui.archive();
      if (a === 'freeplay') { const id = await this.ui.freePlay(); if (id) return this.freePlayMinigame(id); }
      if (a === 'dev') this.dev?.toggle(true);
    }
  }

  async pauseFlow() {
    if (this.minigame) return this.minigame.pause?.();
    this.mode = 'paused';
    this.save();
    this._applyTouchVisibility();
    for (;;) {
      const a = await this.ui.pauseMenu();
      if (a === 'resume' || a == null) break;
      if (a === 'inventory') await this.ui.inventory(this.state, this.episode);
      if (a === 'archive') await this.ui.archive();
      if (a === 'avatar') await this.ui.avatarScreen();
      if (a === 'settings') await this.ui.settings(this.settings);
      if (a === 'language') await this.ui.languagePicker();
      if (a === 'controls') await this.ui.controls();
      if (a === 'restart') {
        if (await this.ui.confirm(t('menu.confirmRestart'))) { this.mode = 'play'; return this.restartLevel(); }
      }
      if (a === 'quit') {
        this.mode = 'play'; this.save();
        await this.fadeTo(1, 0.5);
        this.mode = 'menu';
        this._applyTouchVisibility();
        this.fadeTo(0, 0.8);
        return this.menuFlow();
      }
    }
    this.mode = 'play';
    this._applyTouchVisibility();
  }

  // ── Memory Archive & achievements (always the player store, except in Dev Mode) ──
  giveMemory(id, { quiet = false } = {}) {
    if (!getMemory(id)) return false;
    const fresh = this.progress.addMemory(id);
    if (fresh && !quiet) { this.ui.memoryToast(id); this.audio.play('pickup'); }
    const story = MEMORIES.filter((m) => m.story);
    if (MEMORIES.every((m) => this.progress.hasMemory(m.id))) this.achieve('a_collector');
    else if (story.every((m) => this.progress.hasMemory(m.id)) && fresh) { /* finale-ready */ }
    return fresh;
  }

  achieve(id) {
    if (!ACHIEVEMENTS.find((a) => a.id === id)) return false;
    const fresh = this.progress.addAchievement(id);
    if (fresh) { this.ui.achievementToast(id); this.audio.play('objective'); }
    return fresh;
  }

  /** The finale's last scene: ending lines, post-game summary, credits, menu. */
  async endGame(kind) {
    const ep = this.episode;
    this.state.flags.add('game_complete');
    this.giveMemory('m_name', { quiet: true });
    this.achieve('a_ep06');
    this.progress.addEnding(`${ep.id}:${kind}`);
    this.progress.completeLevel(ep.id, this.state.level);
    this.save();
    this.mode = 'cutscene';
    this.ui.setHudVisible(false);
    this._applyTouchVisibility();
    await this.fadeTo(1, 2.0);
    const base = `gameplay.${ep.id}.endings.${kind}`;
    await this.ui.endScreen({ lines: t(`${base}.lines`).split('\n'), title: t(`${base}.title`), sub: t(`${base}.sub`) });
    const P = this.progress;
    const mg = Object.values(P.data.minigames || {});
    await this.ui.summaryScreen({
      ending: kind,
      memories: [MEMORIES.filter((m) => P.hasMemory(m.id)).length, MEMORIES.length],
      achievements: [ACHIEVEMENTS.filter((a) => P.hasAchievement(a.id)).length, ACHIEVEMENTS.length],
      minigames: [mg.reduce((a, r) => a + r.won, 0), mg.reduce((a, r) => a + r.played, 0)],
      endings: P.data.endings.filter((e) => e.startsWith(`${ep.id}:`)).length,
      time: Math.round((this.state.playTime || 0) / 60),
    });
    this.progress.clearRun(ep.id);
    this.mode = 'menu';
    this.fadeTo(0, 1);
    this.menuFlow();
  }

  async endEpisode(kind) {
    const ep = this.episode;
    this.state.flags.add('episode_complete');
    this.achieve(`a_${ep.id}`);
    this.progress.addEnding(`${ep.id}:${kind}`);
    this.save();
    this.mode = 'cutscene';
    this.ui.setHudVisible(false);
    this._applyTouchVisibility();
    await this.fadeTo(1, 1.6);
    const base = `gameplay.${ep.id}.endings.${kind}`;
    await this.ui.endScreen({ lines: t(`${base}.lines`).split('\n'), title: t(`${base}.title`), sub: t(`${base}.sub`) });
    this.progress.clearRun(ep.id);
    this.mode = 'menu';
    this.fadeTo(0, 1);
    this.menuFlow();
  }
}
