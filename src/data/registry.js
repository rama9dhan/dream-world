// Episode registry. To add Episode 03: create src/data/episodes/ep03.js
// (same shape as ep01/ep02), add its text under locales/*/episodes.json,
// gameplay.json and dialogue.json, then list it here. The main menu,
// Episode Selector, Developer Panel and save system pick it up from this
// list — no UI code changes needed.

import { EPISODE_01 } from './episodes/ep01.js';
import { EPISODE_02 } from './episodes/ep02.js';

export const EPISODES = [EPISODE_01, EPISODE_02];

export function getEpisode(id) { return EPISODES.find((e) => e.id === id) || null; }
export function getLevel(ep, levelId) {
  const e = typeof ep === 'string' ? getEpisode(ep) : ep;
  return e ? e.levels.find((l) => l.id === levelId) || null : null;
}
export function nextLevel(ep, levelId) {
  const e = typeof ep === 'string' ? getEpisode(ep) : ep;
  const i = e.levels.findIndex((l) => l.id === levelId);
  return i >= 0 ? e.levels[i + 1] || null : null;
}
