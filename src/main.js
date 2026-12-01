import '@fontsource/vt323/latin-400.css';
import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/silkscreen/latin-400.css';
import './style.css';
import { Game } from './core/Game.js';
import { DevMode } from './dev/DevMode.js';
import { t } from './i18n/i18n.js';

async function start() {
  const loading = document.createElement('div');
  loading.className = 'loading';
  loading.innerHTML = `<div>${t('common.loadingTitle')}</div><small>${t('common.loading')}</small>`;
  document.body.appendChild(loading);

  // canvas textures draw text, so fonts must be ready first
  try {
    await Promise.race([
      Promise.all(['26px "VT323"', '48px "Patrick Hand"', '30px "Silkscreen"'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch { /* fall back to system fonts */ }

  let game;
  try {
    game = new Game({ canvas: document.getElementById('game'), uiRoot: document.getElementById('ui') });
  } catch (err) {
    loading.innerHTML = `<div>${t('common.errors.webgl')}</div><small>${String(err.message || err)}</small>`;
    throw err;
  }
  game.dev = new DevMode(game, document.getElementById('ui'));
  const params = new URLSearchParams(location.search);
  if (params.get('debug') === '1') { game.dev.enable(); if (params.get('panel') !== '0') game.dev.toggle(true); }
  window.__game = game; // handy for debugging & automated tests
  loading.classList.add('out');
  setTimeout(() => loading.remove(), 600);
  game.boot();
}

start();
