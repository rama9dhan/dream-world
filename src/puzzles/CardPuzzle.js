import { t, tr, has } from '../i18n/i18n.js';
import { MEMORY_ART, OBJECT_ART } from '../ui/memoryArt.js';
import { getMemory } from '../data/memories.js';

// Generic card-based puzzles used by Episodes 03–06. One class, several kinds
// (episode data: puzzles.<id> = { kind, ... , onComplete }):
//   match   – put each item on its slot (photo→place, object→owner, furniture→spot)
//   order   – arrange cards in the right sequence (timeline); swap two cards, then check
//   sound   – listen to a sound and pick what made it, several rounds
//   code    – dial a number code found in clues
//   quiz    – answer questions by picking evidence
//   connect – Memory Board: join memories that belong together (red thread)
// Text: gameplay.<ep>.puzzles.<id>.{title, intro, items.<id>, slots.<id>, q.<id>, ...}
// Wrong answers shake and count as errors; nothing ever soft-locks.

const art = (key) => MEMORY_ART[key] || OBJECT_ART[key] || `<svg viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" rx="6" fill="#f6f3ea" stroke="#25302c" stroke-width="3"/><text x="32" y="38" text-anchor="middle" font-size="12" fill="#25302c">${key}</text></svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a, seed = 7) => { const r = [...a]; let s = seed; for (let i = r.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };

export class CardPuzzle {
  constructor(game, id, def) {
    this.game = game; this.id = id; this.def = def;
    const st = game.state.puzzles;
    st[id] = st[id] || { errors: 0, placed: {}, order: null, round: 0, links: [] };
    this.p = st[id];
    this.sel = null;
  }

  K(k) { return `gameplay.${this.game.episode.id}.puzzles.${this.id}.${k}`; }
  L(k, vars) { const key = this.K(k); return has(key) ? t(key, vars) : ''; }

  mount(container) {
    this.el = container;
    container.classList.add('cp');
    container.innerHTML = `
      <div class="term-head"><span>${esc(this.L('title'))}</span><span class="term-err">${esc(t('puzzle.errors'))} <b>${this.p.errors}</b></span></div>
      <div class="cp-intro">${esc(this.L('intro'))}</div>
      <div class="cp-body"></div>
      <div class="cp-msg"></div>
      <div class="term-foot"><button class="term-btn" data-nav data-act="close">${esc(t('puzzle.exit'))}</button></div>`;
    this.body = container.querySelector('.cp-body');
    this.msgEl = container.querySelector('.cp-msg');
    container.querySelector('[data-act="close"]').addEventListener('click', () => this.close(false));
    this.render();
    return new Promise((res) => (this._done = res));
  }

  msg(text, kind = '') { this.msgEl.textContent = text; this.msgEl.className = `cp-msg ${kind}`; }
  wrong(text) {
    this.p.errors++;
    this.el.querySelector('.term-err b').textContent = this.p.errors;
    this.game.audio.play('error');
    this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake');
    this.msg(text || t('puzzle.notQuite'), 'bad');
  }
  right(text) { this.game.audio.play('correct'); this.msg(text || '', 'good'); }
  solved() {
    this.msg(this.L('solved') || t('puzzle.solved'), 'good big');
    this.game.audio.play('objective');
    this.p.solved = true;
    if (this.def.perfect && this.p.errors === 0) this.game.achieve?.(this.def.perfect);
    setTimeout(() => this.close(true), 1300);
  }

  render() {
    const k = this.def.kind;
    this[`_${k}`]?.();
    this.game.ui.navRefresh(this.body.querySelector('[data-nav]:not([disabled])'));
  }

  // ── match ──────────────────────────────────────────────────
  _match() {
    const d = this.def;
    const items = d.items.filter((it) => !this.p.placed[it.id]);
    const slotHtml = d.slots.map((s) => {
      const placed = d.items.find((it) => this.p.placed[it.id] === s.id);
      return `<button class="cp-slot ${placed ? 'filled' : ''}" data-nav data-slot="${s.id}" ${placed ? 'disabled' : ''}>
        <div class="cp-art">${art(s.art)}</div><span>${esc(this.L(`slots.${s.id}`))}</span>
        ${placed ? `<div class="cp-on">${art(placed.art)}</div>` : ''}</button>`;
    }).join('');
    this.body.innerHTML = `
      ${d.ref ? `<div class="cp-ref"><div class="cp-reft">${esc(this.L('refLabel'))}</div>${art(d.ref)}<p>${esc(this.L('refText'))}</p></div>` : ''}
      <div class="cp-row cp-items">${items.map((it) => `<button class="cp-card ${this.sel === it.id ? 'sel' : ''}" data-nav data-item="${it.id}"><div class="cp-art">${art(it.art)}</div><span>${esc(this.L(`items.${it.id}`))}</span></button>`).join('') || `<div class="cp-empty">✓</div>`}</div>
      <div class="cp-arrow">${esc(this.sel ? this.L('pickSlot') || t('puzzle.pickSlot') : this.L('pickItem') || t('puzzle.pickItem'))}</div>
      <div class="cp-row cp-slots">${slotHtml}</div>`;
    this.body.querySelectorAll('[data-item]').forEach((b) => b.addEventListener('click', () => { this.sel = b.dataset.item; this.game.audio.play('blip'); this.render(); this.game.ui.navRefresh(this.body.querySelector('[data-slot]:not([disabled])')); }));
    this.body.querySelectorAll('[data-slot]').forEach((b) => b.addEventListener('click', () => {
      if (!this.sel) { this.msg(t('puzzle.pickItem')); return; }
      const it = d.items.find((x) => x.id === this.sel);
      if (it.answer === b.dataset.slot) {
        this.p.placed[it.id] = it.answer; this.sel = null;
        this.right(this.L(`ok.${it.id}`));
        if (d.items.every((x) => this.p.placed[x.id])) { this.render(); return this.solved(); }
      } else this.wrong(this.L(`no.${it.id}`));
      this.render();
    }));
  }

  // ── order ──────────────────────────────────────────────────
  _order() {
    const d = this.def;
    if (!this.p.order) this.p.order = shuffle(d.order, d.seed || 11);
    if (this.p.order.join() === d.order.join()) this.p.order = [...d.order].reverse();
    const cards = this.p.order;
    this.body.innerHTML = `
      <div class="cp-row cp-timeline">${cards.map((id, i) => {
        const it = d.items.find((x) => x.id === id);
        return `<button class="cp-card ${this.sel === i ? 'sel' : ''}" data-nav data-i="${i}"><div class="cp-num">${i + 1}</div><div class="cp-art">${art(it.art)}</div><span>${esc(this.L(`items.${id}`))}</span></button>`;
      }).join('')}</div>
      <div class="cp-arrow">${esc(this.L('hint') || t('puzzle.swapHint'))}</div>
      <button class="term-btn cp-check" data-nav data-act="check">${esc(t('puzzle.check'))}</button>`;
    this.body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.i);
      if (this.sel === null || this.sel === undefined) { this.sel = i; this.game.audio.play('blip'); }
      else { const o = this.p.order; [o[this.sel], o[i]] = [o[i], o[this.sel]]; this.sel = null; this.game.audio.play('tick'); }
      this.render();
      this.game.ui.navRefresh(this.body.querySelector(`[data-i="${i}"]`));
    }));
    this.body.querySelector('[data-act="check"]').addEventListener('click', () => {
      const ok = this.p.order.filter((id, i) => d.order[i] === id).length;
      if (ok === d.order.length) { this.render(); this.solved(); }
      else this.wrong(t('puzzle.orderCount', { n: ok, total: d.order.length }));
    });
  }

  // ── sound ──────────────────────────────────────────────────
  _sound() {
    const d = this.def;
    const r = d.rounds[this.p.round];
    if (!r) return this.solved();
    this.body.innerHTML = `
      <div class="cp-sound"><button class="term-btn big" data-nav data-act="play">♪ ${esc(t('puzzle.listen'))}</button><div class="cp-round">${this.p.round + 1}/${d.rounds.length}</div></div>
      <div class="cp-q">${esc(this.L(`q.${r.id}`) || t('puzzle.whatSound'))}</div>
      <div class="cp-row">${r.options.map((o) => `<button class="cp-card" data-nav data-o="${o}"><div class="cp-art">${art(o)}</div><span>${esc(this.L(`items.${o}`))}</span></button>`).join('')}</div>`;
    const play = () => this.game.audio.motif?.(r.sound);
    this.body.querySelector('[data-act="play"]').addEventListener('click', play);
    setTimeout(play, 350);
    this.body.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.o === r.answer) { this.p.round++; this.right(this.L(`ok.${r.id}`)); setTimeout(() => this.render(), 700); }
      else this.wrong();
    }));
  }

  // ── code ───────────────────────────────────────────────────
  _code() {
    const d = this.def;
    this.p.dial = this.p.dial || Array(d.answer.length).fill(0);
    this.body.innerHTML = `
      <div class="cp-hint">${esc(this.L('hint'))}</div>
      <div class="cp-dials">${this.p.dial.map((v, i) => `<div class="cp-dial"><button class="term-btn" data-nav data-up="${i}">▲</button><b>${v}</b><button class="term-btn" data-nav data-dn="${i}">▼</button></div>`).join('')}</div>
      <button class="term-btn cp-check" data-nav data-act="check">${esc(t('puzzle.open'))}</button>`;
    const step = (i, s) => { this.p.dial[i] = (this.p.dial[i] + s + 10) % 10; this.game.audio.play('tick'); this.render(); this.game.ui.navRefresh(this.body.querySelector(`[data-${s > 0 ? 'up' : 'dn'}="${i}"]`)); };
    this.body.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.up), 1)));
    this.body.querySelectorAll('[data-dn]').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.dn), -1)));
    this.body.querySelector('[data-act="check"]').addEventListener('click', () => {
      if (this.p.dial.join('') === d.answer) this.solved(); else this.wrong();
    });
  }

  // ── quiz ───────────────────────────────────────────────────
  _quiz() {
    const d = this.def;
    const q = d.questions[this.p.round];
    if (!q) return this.solved();
    this.body.innerHTML = `
      <div class="cp-round">${this.p.round + 1}/${d.questions.length}</div>
      <div class="cp-q">${esc(this.L(`q.${q.id}`))}</div>
      <div class="cp-row">${q.options.map((o) => `<button class="cp-card" data-nav data-o="${o}"><div class="cp-art">${art(d.art?.[o] || o)}</div><span>${esc(this.L(`items.${o}`))}</span></button>`).join('')}</div>`;
    this.body.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.o === q.answer) { this.p.round++; this.right(this.L(`ok.${q.id}`)); setTimeout(() => this.render(), 900); }
      else this.wrong(this.L(`no.${q.id}`));
    }));
  }

  // ── connect (Memory Board) ─────────────────────────────────
  _connect() {
    const d = this.def;
    const links = d.links;
    const done = new Set(this.p.links);
    const left = links.map((l) => l.a), right = shuffle(links.map((l) => l.b), 5);
    const card = (id, side) => {
      const m = getMemory(id);
      const linked = links.find((l) => (l.a === id || l.b === id) && done.has(l.a));
      return `<button class="cp-card mem ${this.sel === id ? 'sel' : ''} ${linked ? 'linked' : ''}" data-nav data-side="${side}" data-m="${id}" ${linked ? 'disabled' : ''}><div class="cp-art">${art(m?.art || id)}</div><span>${esc(t(`memories.${id}.title`))}</span>${linked ? `<em>${esc(this.L(`rel.${linked.rel}`))}</em>` : ''}</button>`;
    };
    this.body.innerHTML = `
      <div class="cp-board">
        <div class="cp-col">${left.map((id) => card(id, 'a')).join('')}</div>
        <div class="cp-threads">${[...done].map((a) => { const l = links.find((x) => x.a === a); return `<div class="cp-thread">— ${esc(this.L(`rel.${l.rel}`))} —</div>`; }).join('')}</div>
        <div class="cp-col">${right.map((id) => card(id, 'b')).join('')}</div>
      </div>`;
    this.body.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.m, side = b.dataset.side;
      if (!this.sel || this._selSide === side) { this.sel = id; this._selSide = side; this.game.audio.play('blip'); this.render(); return; }
      const a = side === 'a' ? id : this.sel, bb = side === 'b' ? id : this.sel;
      const link = links.find((l) => l.a === a && l.b === bb);
      this.sel = null;
      if (link) { this.p.links.push(a); this.right(this.L(`ok.${link.rel}`)); if (this.p.links.length === links.length) { this.render(); return this.solved(); } }
      else this.wrong(this.L('no'));
      this.render();
    }));
  }

  close(done) { this._done?.(done); this._done = null; }
}
