import { PLAYER_LOOK } from './characters.js';

// Player avatar: options → CharacterModel look. Persisted in localStorage and
// applied IN PLACE to PLAYER_LOOK so every scene that references it follows.

const KEY = 'dreamworld.avatar.v1';

export const AVATAR_OPTIONS = {
  gender: ['m', 'f'],
  skin: ['#f3d2b8', '#e8b48f', '#d4a07c', '#b9835d', '#8a5a3c', '#5f3d2a'],
  hairStyle: { m: ['shaggy', 'belahtengah', 'curly', 'undercut', 'quiff', 'spiky', 'neat', 'bald'], f: ['ponytail', 'braid', 'twinbun', 'hijab', 'long', 'bob', 'bun', 'pigtails'] },
  face: ['neutral', 'happy', 'smug', 'determined', 'sleepy', 'worried'],
  hair: ['#17171b', '#3a261c', '#6a3d24', '#a8794a', '#d9b45a', '#8b8a86', '#c0443f', '#4a6fb5', '#2f8f6a', '#e98aa8', '#f6f3ea'],
  top: ['#d23a34', '#2f6fb5', '#2f8f6a', '#f2c33d', '#f6f3ea', '#8a4fb0', '#e98aa8', '#2c2f36'],
  topType: ['tee', 'shirt'],
  bottomType: { m: ['pants', 'shorts'], f: ['pants', 'skirt', 'shorts'] },
  bottom: ['#1d1d22', '#2f4c75', '#6f7a3a', '#8a6a46', '#c8c2b0', '#7a3b4a'],
  shoes: ['#c8302f', '#2b2b2b', '#2f6fb5', '#f6f3ea', '#2f8f6a', '#f2c33d'],
  outer: ['none', 'jacket', 'cardigan'],
  outerColor: ['#2f4c75', '#2c2f36', '#8a4a3a', '#4f7a5a', '#c8c2b0'],
};

export const DEFAULT_AVATAR = {
  hero: true, gender: 'm', skin: '#e8b48f', hairStyle: 'shaggy', face: 'neutral', hair: '#17171b', top: '#d23a34', topType: 'tee',
  bottomType: 'pants', bottom: '#1d1d22', shoes: '#c8302f', outer: 'none', outerColor: '#2f4c75',
  highTop: true, watch: true, glasses: false, cap: false, backpack: false,
};

export function loadAvatar() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object') return { ...DEFAULT_AVATAR, ...v }; } catch { /* ignore */ }
  return { ...DEFAULT_AVATAR };
}
export function saveAvatar(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* ignore */ } }

export function buildLook(a) {
  const f = a.gender === 'f';
  const look = {
    height: f ? 0.98 : 1.04, build: f ? undefined : 'slim', skin: a.skin, hair: a.hair, hairStyle: a.hairStyle, brows: a.hair,
    top: { type: a.topType || 'tee', color: a.top },
    outer: a.outer && a.outer !== 'none' ? { type: a.outer, color: a.outerColor, rolled: a.outer === 'jacket' } : null,
    bottom: { type: a.bottomType || 'pants', color: a.bottom },
    socks: a.bottomType === 'skirt' ? '#f6f3ea' : null,
    shoes: a.shoes, sole: '#f4f1e8', blush: f,
    acc: { laces: '#f4f1e8' }, face: a.face || 'neutral',
  };
  if (a.hairStyle === 'hijab') look.acc.hijab = a.hair;
  if (a.highTop) look.acc.highTop = true;
  if (a.watch) look.acc.watch = f ? '#e98aa8' : '#d23a34';
  if (a.glasses) { look.acc.glasses = true; look.acc.glassesColor = '#2b2b2b'; }
  if (a.cap) { look.acc.cap = a.top; look.acc.capBackwards = false; }
  if (a.backpack) { look.acc.backpack = '#7a4a2c'; look.acc.backpackFlap = '#6a3e23'; }
  return look;
}

/** Rewrite PLAYER_LOOK in place and return it. */
export function applyAvatar(a) {
  const look = buildLook(a);
  for (const k of Object.keys(PLAYER_LOOK)) delete PLAYER_LOOK[k];
  Object.assign(PLAYER_LOOK, look);
  return PLAYER_LOOK;
}
