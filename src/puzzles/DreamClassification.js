import { FRAGMENT_ART } from '../ui/icons.js';
import { t, tr } from '../i18n/i18n.js';

// Terminal logic puzzle: file six dream fragments into three categories
// following a priority rule. Wrong answers shake + log an error.
// Progress is stored in state.puzzles[id] so Continue resumes mid-puzzle.

export class DreamClassification {
  constructor(game, id, def) {
    this.game = game;
    this.id = id;
    this.def = def;
    const st = game.state.puzzles;
    st[id] = st[id] || { filed: {}, errors: 0, looked: {} };
    this.progress = st[id];
    this.selected = null;
  }

  // all text: gameplay.<ep>.puzzles.<id>.*
  P(k) { return `gameplay.${this.game.episode.id}.puzzles.${this.id}.${k}`; }
  frag(f) { const x = tr(this.P(`fragments.${f.id}`)); return { title: x.title || f.id, desc: x.desc || '', closer: x.closer || '' }; }
  cat(id) { return t(this.P(`categories.${id}`)); }

  mount(container) {
    const d = this.def;
    const manual = tr(this.P('manual'));
    container.innerHTML = `
      <div class="term-head"><span>${t(this.P('title'))}</span><span class="term-err">${t('puzzle.errors')} <b>0</b></span></div>
      <div class="dc">
        <div class="dc-grid"></div>
        <div class="dc-side">
          <div class="dc-manual">${(Array.isArray(manual) ? manual : []).map((l, i) => `<div class="${i === 0 ? 'dc-mtitle' : ''}">${l}</div>`).join('')}</div>
          <div class="dc-detail"><div class="dc-empty">${t('puzzle.select')}</div></div>
        </div>
      </div>
      <div class="term-foot"><button class="term-btn" data-nav data-act="close">${t('puzzle.exit')}</button></div>`;
    this.el = container;
    this.grid = container.querySelector('.dc-grid');
    this.detail = container.querySelector('.dc-detail');
    this.errEl = container.querySelector('.term-err b');
    d.fragments.forEach((f, i) => {
      const b = document.createElement('button');
      b.className = 'dc-card';
      b.dataset.nav = '';
      b.dataset.frag = f.id;
      b.innerHTML = `<div class="dc-art">${FRAGMENT_ART[f.art] || ''}</div><div class="dc-label">${t('puzzle.fragment')} ${String(i + 1).padStart(2, '0')}</div><div class="dc-stamp"></div>`;
      b.addEventListener('click', () => this.select(f.id));
      this.grid.appendChild(b);
    });
    container.querySelector('[data-act="close"]').addEventListener('click', () => this.close(false));
    this.refresh();
    return new Promise((res) => (this._resolve = res));
  }

  refresh() {
    this.errEl.textContent = this.progress.errors;
    this.grid.querySelectorAll('.dc-card').forEach((b) => {
      const cat = this.progress.filed[b.dataset.frag];
      b.classList.toggle('filed', !!cat);
      b.classList.toggle('sel', b.dataset.frag === this.selected);
      b.querySelector('.dc-stamp').textContent = cat ? this.cat(cat) : '';
    });
  }

  select(fid) {
    const g = this.game;
    if (this.progress.filed[fid]) { g.audio.play('deny'); return; }
    g.audio.play('blip');
    this.selected = fid;
    const f = this.def.fragments.find((x) => x.id === fid);
    const tx = this.frag(f);
    const looked = !!this.progress.looked[fid];
    this.detail.innerHTML = `
      <div class="dc-dart">${FRAGMENT_ART[f.art] || ''}</div>
      <div class="dc-dtitle">${tx.title.toUpperCase()}</div>
      <div class="dc-desc">${tx.desc}</div>
      <div class="dc-closer ${looked ? 'show' : ''}">${looked ? '» ' + tx.closer : ''}</div>
      <button class="term-btn dc-look" data-nav ${looked ? 'disabled' : ''}>${t('puzzle.look')}</button>
      <div class="dc-cats">${this.def.categories.map((c) => `<button class="term-btn dc-cat" data-nav data-cat="${c}">${this.cat(c)}</button>`).join('')}</div>`;
    this.detail.querySelector('.dc-look').addEventListener('click', () => {
      this.progress.looked[fid] = true;
      g.audio.play('type');
      const el = this.detail.querySelector('.dc-closer');
      el.classList.add('show');
      this._type(el, '» ' + tx.closer);
      this.detail.querySelector('.dc-look').disabled = true;
      this.detail.querySelector('.dc-cat')?.focus();
    });
    this.detail.querySelectorAll('.dc-cat').forEach((b) => b.addEventListener('click', () => this.file(fid, b.dataset.cat, b)));
    this.refresh();
    g.ui.navRefresh(this.detail.querySelector(looked ? '.dc-cat' : '.dc-look'));
  }

  _type(el, text) {
    let i = 0;
    clearInterval(this._ti);
    this._ti = setInterval(() => {
      el.textContent = text.slice(0, ++i);
      if (i % 3 === 0) this.game.audio.play('type');
      if (i >= text.length) clearInterval(this._ti);
    }, 18);
  }

  file(fid, cat, btn) {
    const g = this.game;
    const f = this.def.fragments.find((x) => x.id === fid);
    if (f.answer === cat) {
      this.progress.filed[fid] = cat;
      g.audio.play('correct');
      this.selected = null;
      this.detail.innerHTML = `<div class="dc-ok">${t('puzzle.filed')} ${this.frag(f).title.toUpperCase()} → ${this.cat(cat)}</div>`;
      this.refresh();
      const remaining = this.def.fragments.filter((x) => !this.progress.filed[x.id]);
      if (!remaining.length) {
        this.detail.innerHTML = `<div class="dc-ok big">${t('puzzle.allFiled')}</div>`;
        setTimeout(() => this.close(true), 1400);
      } else {
        const next = this.grid.querySelector(`[data-frag="${remaining[0].id}"]`);
        g.ui.navRefresh(next);
      }
    } else {
      this.progress.errors++;
      g.audio.play('error');
      g.cameraCtl.shake = 0.25;
      btn.classList.add('wrong');
      this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake');
      const msg = document.createElement('div');
      msg.className = 'dc-misfile';
      msg.textContent = t('puzzle.misfiled') + (this.progress.looked[fid] ? '' : ' ' + t('puzzle.lookCloser'));
      this.detail.appendChild(msg);
      setTimeout(() => { btn.classList.remove('wrong'); msg.remove(); }, 1600);
      this.refresh();
    }
  }

  close(done) {
    clearInterval(this._ti);
    this._resolve?.(done);
    this._resolve = null;
  }
}
