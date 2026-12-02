// Fully synthesised audio (no files yet): fluorescent hum, room tone,
// UI blips, footsteps and story stings. Real recorded assets can replace
// any of these later by swapping the method bodies.

export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.started = false;
    settings.onChange(() => this._applyVolumes());
    const unlock = () => this.start();
    window.addEventListener('pointerdown', unlock, { once: false });
    window.addEventListener('keydown', unlock, { once: false });
  }

  start() {
    if (this.started) { if (this.ctx?.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.started = true;
    const c = this.ctx;
    this.master = c.createGain();
    this.master.connect(c.destination);
    this.ambBus = c.createGain(); this.ambBus.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
    // music bus: soft low-pass + a simple feedback delay for a roomy, relaxed sound
    this.musBus = c.createGain(); this.musBus.connect(this.master);
    const mlp = c.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 3200;
    const dl = c.createDelay(1.5); dl.delayTime.value = 0.42; const fb = c.createGain(); fb.gain.value = 0.38; const wet = c.createGain(); wet.gain.value = 0.35;
    this.musIn = c.createGain(); this.musIn.connect(mlp); mlp.connect(this.musBus);
    mlp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(this.musBus);
    this._applyVolumes();
    this._ambience();
    if (this.musicKind) setTimeout(() => this.setMusic(this.musicKind), 30);
  }

  _applyVolumes() {
    if (!this.ctx) return;
    const s = this.settings;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.get('master'), t, 0.05);
    this.ambBus.gain.setTargetAtTime(s.get('ambience') * 0.9, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(s.get('sfx'), t, 0.05);
    this.musBus.gain.setTargetAtTime((s.get('music') ?? 0.5) * 0.9, t, 0.05);
  }

  _noiseBuffer(seconds = 2) {
    const c = this.ctx;
    const b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    return b;
  }

  /** office | archive | kampung — crossfades the ambience layers. */
  setAmbience(kind) {
    this.kind = kind;
    if (!this.ctx || !this.humGain) return;
    const t = this.ctx.currentTime;
    const outdoor = ['kampung', 'school', 'festival'].includes(kind);
    const hum = { office: 0.018, archive: 0.03, house: 0.004, dream: 0, school: 0, kampung: 0, festival: 0 }[kind] ?? 0.018;
    this.humGain.gain.setTargetAtTime(hum, t, 0.8);
    this.roomGain.gain.setTargetAtTime(outdoor ? 0.03 : kind === 'dream' ? 0.02 : 0.08, t, 0.8);
    this.nightGain.gain.setTargetAtTime(['kampung', 'school', 'festival', 'house', 'dream'].includes(kind) ? 0.5 : 0, t, 1.2);
    if (this.pad) this.pad.gain.setTargetAtTime(kind === 'dream' ? 1.2 : kind === 'festival' ? 0.15 : 0.5, t, 2);
  }

  /**
   * Relaxed generative background music, a different mood per episode.
   * kind: ep01..ep06 | menu | null (silence). Notes are scheduled a few
   * seconds ahead so it never glitches when the tab is busy.
   */
  setMusic(kind) {
    this.musicKind = kind;
    if (!this.ctx) return;
    clearInterval(this._musT);
    if (!kind) return;
    const SCORES = {
      // office: slow, dusty minor-pentatonic piano
      ep01: { bpm: 54, root: 220, scale: [0, 3, 5, 7, 10], oct: [0, 1], type: 'triangle', vol: 0.05, dens: 0.42, chords: [[0, 7, 15], [-4, 3, 10], [-2, 5, 12]], pad: 0.014 },
      // kampung at dusk: slendro-style bell tones
      ep02: { bpm: 66, root: 261.6, scale: [0, 2.4, 5.2, 7.2, 9.6], oct: [0, 1], type: 'sine', vol: 0.055, dens: 0.5, chords: [[0, 7.2], [2.4, 9.6], [0, 5.2]], pad: 0.01, bell: true },
      // school: bouncy major pentatonic marimba
      ep03: { bpm: 96, root: 293.7, scale: [0, 2, 4, 7, 9], oct: [0, 1], type: 'triangle', vol: 0.055, dens: 0.62, chords: [[0, 4, 7], [-3, 4, 9], [-5, 2, 7]], pad: 0.008, pluck: true },
      // family house: music-box lullaby
      ep04: { bpm: 60, root: 329.6, scale: [0, 2, 3, 7, 8], oct: [0, 1, 2], type: 'sine', vol: 0.045, dens: 0.38, chords: [[0, 7, 12], [-4, 3, 8], [-7, 0, 7]], pad: 0.012, bell: true },
      // pasar malam: warm, lively festival arps
      ep05: { bpm: 104, root: 246.9, scale: [0, 2, 4, 7, 9], oct: [0, 1], type: 'square', vol: 0.02, dens: 0.72, chords: [[0, 4, 7], [5, 9, 12], [-5, 2, 7]], pad: 0.01, pluck: true },
      // dream / finale: floating lydian pads
      ep06: { bpm: 48, root: 196, scale: [0, 2, 4, 6, 7, 11], oct: [0, 1, 2], type: 'sine', vol: 0.05, dens: 0.3, chords: [[0, 7, 11], [2, 9, 14], [-5, 4, 11]], pad: 0.02 },
      menu: { bpm: 58, root: 261.6, scale: [0, 2, 4, 7, 9], oct: [0, 1], type: 'sine', vol: 0.045, dens: 0.4, chords: [[0, 4, 7], [-3, 4, 9]], pad: 0.012, bell: true },
    };
    const S = SCORES[kind] || SCORES.menu;
    const c = this.ctx; const spb = 60 / S.bpm; let next = c.currentTime + 0.3; let beat = 0; let chordI = 0;
    const hz = (semi) => S.root * Math.pow(2, semi / 12);
    const note = (f, t0, dur, vol, type = S.type) => {
      const o = c.createOscillator(); o.type = type; o.frequency.value = f;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + (S.pluck ? 0.008 : 0.04));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(this.musIn); o.start(t0); o.stop(t0 + dur + 0.05);
      if (S.bell) { const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.76; const g2 = c.createGain(); g2.gain.setValueAtTime(0.0001, t0); g2.gain.linearRampToValueAtTime(vol * 0.25, t0 + 0.005); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.4); o2.connect(g2).connect(this.musIn); o2.start(t0); o2.stop(t0 + dur * 0.5); }
    };
    const tick = () => {
      if (!this.ctx || this.musicKind !== kind) return;
      while (next < c.currentTime + 2.5) {
        if (beat % 4 === 0) { // a new chord: soft swell pad
          const ch = S.chords[chordI++ % S.chords.length];
          ch.forEach((st) => note(hz(st - 12), next, spb * 4.2, S.pad * 1.6, 'sine'));
        }
        if (Math.random() < S.dens) {
          const st = S.scale[Math.floor(Math.random() * S.scale.length)] + 12 * S.oct[Math.floor(Math.random() * S.oct.length)];
          const dur = (S.pluck ? 0.5 : 1.6) + Math.random() * spb;
          note(hz(st), next + (Math.random() < 0.3 ? spb * 0.5 : 0), dur, S.vol * (0.6 + Math.random() * 0.5));
        }
        next += spb; beat++;
      }
    };
    tick(); this._musT = setInterval(tick, 500);
  }

  /** Short recognisable sound motifs (Episode 04 sound puzzle, ambience beds). */
  motif(name) {
    if (!this.ctx) return;
    const N = (d, o) => this._noise(d, o), T = (f, d, o) => this._tone(f, d, o);
    switch (name) {
      case 'clock': for (let i = 0; i < 6; i++) T(i % 2 ? 1900 : 2300, 0.03, { type: 'square', vol: 0.04, delay: i * 0.5 }); break;
      case 'kettle': T(1700, 2.2, { vol: 0.05, slide: 500 }); T(1720, 2.2, { vol: 0.03, slide: 520 }); N(2.2, { freq: 3000, q: 2, vol: 0.03 }); break;
      case 'radio': N(0.6, { freq: 2500, q: 0.4, vol: 0.05 }); [440, 494, 523, 587, 523, 494].forEach((f, i) => T(f, 0.25, { type: 'square', vol: 0.025, delay: 0.6 + i * 0.27 })); break;
      case 'rooster': T(600, 0.25, { type: 'sawtooth', vol: 0.04, slide: 400 }); T(1000, 0.25, { type: 'sawtooth', vol: 0.04, delay: 0.25 }); T(1000, 0.6, { type: 'sawtooth', vol: 0.04, slide: -500, delay: 0.5 }); break;
      case 'bell': [0, 0.35, 0.7, 1.05].forEach((d) => { T(1320, 0.3, { vol: 0.06, delay: d }); T(1980, 0.2, { vol: 0.03, delay: d }); }); break;
      case 'rain': N(2.5, { freq: 4000, q: 0.3, vol: 0.06 }); for (let i = 0; i < 14; i++) N(0.02, { freq: 2000 + Math.random() * 2000, q: 3, vol: 0.06 }); break;
      case 'sewing': for (let i = 0; i < 16; i++) { T(140, 0.05, { type: 'square', vol: 0.03, delay: i * 0.12 }); } break;
      case 'school': T(784, 0.4, { vol: 0.07 }); T(659, 0.4, { vol: 0.07, delay: 0.45 }); T(784, 0.4, { vol: 0.07, delay: 0.9 }); T(523, 0.8, { vol: 0.07, delay: 1.35 }); break;
      case 'gong': T(110, 2.5, { vol: 0.14, slide: -6 }); T(220, 2.0, { vol: 0.05 }); break;
      case 'drum': T(90, 0.25, { vol: 0.2, slide: -40 }); N(0.08, { freq: 200, q: 1, vol: 0.3, type: 'lowpass' }); break;
      case 'drumHi': T(220, 0.15, { vol: 0.12, slide: -60 }); N(0.05, { freq: 900, q: 1, vol: 0.2 }); break;
      case 'splash': N(0.4, { freq: 1500, q: 0.6, vol: 0.12 }); break;
      case 'pop': N(0.06, { freq: 3000, q: 2, vol: 0.3 }); T(1200, 0.05, { type: 'square', vol: 0.03 }); break;
      case 'chant': [523, 587, 659, 587, 523, 440].forEach((f, i) => T(f, 0.28, { type: 'triangle', vol: 0.05, delay: i * 0.32 })); break;
      default: break;
    }
  }

  _crickets() {
    const c = this.ctx;
    this.nightGain = c.createGain(); this.nightGain.gain.value = 0; this.nightGain.connect(this.ambBus);
    const chirp = () => {
      if (!this.ctx) return;
      if (['kampung', 'school', 'festival', 'house', 'dream'].includes(this.kind)) {
        const t = c.currentTime;
        const f = 4200 + Math.random() * 600;
        for (let i = 0; i < 3; i++) {
          const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
          const g = c.createGain(); g.gain.setValueAtTime(0, t + i * 0.06);
          g.gain.linearRampToValueAtTime(0.018, t + i * 0.06 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.06 + 0.04);
          o.connect(g).connect(this.nightGain); o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.06);
        }
        // distant evening sounds: a far-off motorbike, a gamelan-ish chime
        const k = this.kind;
        if (k === 'kampung' && Math.random() < 0.04) this._tone(80 + Math.random() * 20, 1.8, { type: 'sawtooth', vol: 0.006, slide: 30 });
        if ((k === 'kampung' || k === 'dream') && Math.random() < 0.05) [392, 440, 523].forEach((fr, i) => this._tone(fr * (Math.random() > 0.5 ? 1 : 2), 1.2, { vol: 0.012, delay: i * 0.4 }));
        if (k === 'school' && Math.random() < 0.05) this._noise(0.5, { freq: 1500, q: 0.5, vol: 0.02 });           // kids far away
        if (k === 'house' && Math.random() < 0.12) this._tone(2100, 0.025, { type: 'square', vol: 0.012 });       // the old clock
        if (k === 'festival' && Math.random() < 0.3) { this._noise(0.8, { freq: 900, q: 0.4, vol: 0.025 }); if (Math.random() < 0.25) [523, 659, 784, 659].forEach((f, i) => this._tone(f, 0.18, { type: 'square', vol: 0.012, delay: i * 0.2 })); }
      }
      this._cricketT = setTimeout(chirp, 260 + Math.random() * 700);
    };
    chirp();
  }

  _ambience() {
    const c = this.ctx;
    this._crickets();
    // fluorescent hum: 120 Hz + harmonics, very quiet, slight wobble
    const hum = c.createGain(); hum.gain.value = 0.018; hum.connect(this.ambBus);
    this.humGain = hum;
    [120, 240, 360].forEach((f, i) => {
      const o = c.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f;
      const g = c.createGain(); g.gain.value = [1, 0.35, 0.12][i];
      o.connect(g).connect(hum); o.start();
    });
    const lfo = c.createOscillator(); lfo.frequency.value = 0.13;
    const lfoG = c.createGain(); lfoG.gain.value = 0.006;
    lfo.connect(lfoG).connect(hum.gain); lfo.start();
    // room tone: brown noise through a low-pass
    const n = c.createBufferSource(); n.buffer = this._noiseBuffer(4); n.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const ng = c.createGain(); ng.gain.value = 0.08; this.roomGain = ng;
    n.connect(lp).connect(ng).connect(this.ambBus); n.start();
    // a soft, distant pad that drifts between two chords
    this.pad = c.createGain(); this.pad.gain.value = 0.0; this.pad.connect(this.ambBus);
    const notes = [196, 233.08, 293.66];
    this.padOsc = notes.map((f) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = c.createGain(); g.gain.value = 0.02; o.connect(g).connect(this.pad); o.start(); return o;
    });
    this.pad.gain.setTargetAtTime(0.5, c.currentTime + 1, 4);
    if (this.kind) setTimeout(() => this.setAmbience(this.kind), 50);
    this._padTimer = setInterval(() => {
      if (!this.ctx) return;
      const alt = Math.random() > 0.5;
      const target = alt ? [174.61, 220, 261.63] : notes;
      this.padOsc.forEach((o, i) => o.frequency.setTargetAtTime(target[i], this.ctx.currentTime, 3));
    }, 14000);
  }

  _tone(freq, dur, { type = 'sine', vol = 0.15, slide = 0, delay = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }

  _noise(dur, { freq = 1200, q = 1, vol = 0.2, type = 'bandpass' } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    if (!this._nb) this._nb = this._noiseBuffer(1);
    const s = c.createBufferSource(); s.buffer = this._nb;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  play(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'step': this._noise(0.07, { freq: 380 + Math.random() * 120, q: 0.8, vol: 0.22, type: 'lowpass' }); break;
      case 'blip': this._tone(880, 0.05, { type: 'square', vol: 0.03 }); break;
      case 'type': this._tone(1400 + Math.random() * 300, 0.02, { type: 'square', vol: 0.015 }); break;
      case 'select': this._tone(660, 0.07, { type: 'triangle', vol: 0.08 }); this._tone(990, 0.08, { type: 'triangle', vol: 0.06, delay: 0.05 }); break;
      case 'back': this._tone(520, 0.08, { type: 'triangle', vol: 0.07, slide: -160 }); break;
      case 'talk': this._tone(300 + Math.random() * 80, 0.04, { type: 'triangle', vol: 0.05 }); break;
      case 'pickup': [523, 659, 784].forEach((f, i) => this._tone(f, 0.18, { type: 'triangle', vol: 0.09, delay: i * 0.06 })); break;
      case 'error': this._tone(180, 0.22, { type: 'square', vol: 0.06, slide: -60 }); break;
      case 'correct': this._tone(740, 0.1, { type: 'triangle', vol: 0.08 }); this._tone(1108, 0.16, { type: 'triangle', vol: 0.07, delay: 0.07 }); break;
      case 'success': [392, 494, 587, 784].forEach((f, i) => this._tone(f, 0.35, { type: 'sine', vol: 0.1, delay: i * 0.09 })); break;
      case 'deny': this._tone(220, 0.12, { type: 'square', vol: 0.04 }); this._tone(220, 0.12, { type: 'square', vol: 0.04, delay: 0.16 }); break;
      case 'door': this._noise(0.6, { freq: 160, q: 0.7, vol: 0.5, type: 'lowpass' }); this._tone(70, 0.6, { vol: 0.15, slide: -20 }); break;
      case 'focusOn': this._tone(330, 0.5, { vol: 0.05, slide: 220 }); break;
      case 'focusOff': this._tone(550, 0.35, { vol: 0.04, slide: -220 }); break;
      case 'anomaly':
        this._tone(466, 1.4, { vol: 0.08, slide: -120 });
        this._tone(494, 1.4, { vol: 0.06, slide: -140 });
        this._noise(0.9, { freq: 2600, q: 6, vol: 0.05 });
        break;
      case 'reveal': this._tone(98, 2.2, { vol: 0.16, slide: -30 }); this._tone(147, 2.2, { vol: 0.08 }); break;
      case 'objective': this._tone(587, 0.12, { type: 'triangle', vol: 0.06 }); this._tone(880, 0.2, { type: 'triangle', vol: 0.05, delay: 0.1 }); break;
      case 'drink': [0, 0.12, 0.24].forEach((d) => this._tone(300 + Math.random() * 60, 0.08, { vol: 0.06, slide: 120, delay: d })); break;
      case 'knock': [0, 0.18, 0.36].forEach((d) => { this._noise(0.06, { freq: 220, q: 1.5, vol: 0.5, type: 'lowpass' }); this._tone(110, 0.06, { vol: 0.12, delay: d }); }); break;
      case 'meow': this._tone(700, 0.35, { type: 'triangle', vol: 0.06, slide: 300 }); this._tone(1000, 0.3, { type: 'triangle', vol: 0.05, slide: -500, delay: 0.25 }); break;
      case 'bell': this._tone(1568, 0.9, { vol: 0.08 }); this._tone(2349, 0.6, { vol: 0.03 }); break;
      case 'kick': this._noise(0.08, { freq: 260, q: 1, vol: 0.5, type: 'lowpass' }); this._tone(140, 0.1, { vol: 0.12, slide: -60 }); break;
      case 'radio': [523, 659, 587, 523, 440, 494, 523].forEach((f, i) => this._tone(f, 0.16, { type: 'square', vol: 0.025, delay: i * 0.17 })); this._noise(1.2, { freq: 3000, q: 0.5, vol: 0.02 }); break;
      case 'hop': this._tone(420 + Math.random() * 40, 0.08, { type: 'triangle', vol: 0.05, slide: 200 }); break;
      case 'land': this._noise(0.08, { freq: 300, q: 0.8, vol: 0.32, type: 'lowpass' }); break;
      case 'throw': this._noise(0.25, { freq: 1400, q: 1.2, vol: 0.08 }); break;
      case 'clack': this._noise(0.05, { freq: 1800, q: 3, vol: 0.35 }); this._tone(900, 0.05, { type: 'square', vol: 0.03 }); break;
      case 'shell': this._noise(0.03, { freq: 2600, q: 4, vol: 0.18 }); this._tone(1800 + Math.random() * 600, 0.03, { type: 'triangle', vol: 0.03 }); break;
      case 'whirr': this._tone(180, 0.6, { type: 'sawtooth', vol: 0.03, slide: 240 }); break;
      case 'fail': this._tone(330, 0.18, { type: 'triangle', vol: 0.07, slide: -120 }); this._tone(220, 0.3, { type: 'triangle', vol: 0.07, slide: -80, delay: 0.16 }); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this._tone(f, 0.22, { type: 'triangle', vol: 0.08, delay: i * 0.11 })); break;
      case 'lose': [392, 349, 311, 262].forEach((f, i) => this._tone(f, 0.3, { type: 'triangle', vol: 0.07, delay: i * 0.18 })); break;
      case 'cheer': this._noise(1.0, { freq: 1200, q: 0.4, vol: 0.12 }); break;
      case 'tick': this._tone(1200, 0.03, { type: 'square', vol: 0.02 }); break;
      default: break;
    }
  }
}
