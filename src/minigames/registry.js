// Mini-game registry. Each entry declares:
//   cls      – the MiniGame subclass
//   host     – the level whose world hosts it (used by "test mini-game")
//   options  – schema for the auto-generated setup screen (values are
//              localised via minigames.<id>.options.<optId>.*)
// New mini-games only need an entry here + their locale text: the setup
// screen, the Episode Selector's TEST button and the Developer Panel list
// them automatically.

import { TaplakGunung } from './TaplakGunung.js';
import { Congklak } from './Congklak.js';
import { GasingArena } from './GasingArena.js';
import { PetakUmpet } from './PetakUmpet.js';
import { Kelereng } from './Kelereng.js';
import { LompatTali } from './LompatTali.js';
import { UlarNaga } from './UlarNaga.js';
import { AbcLimaDasar } from './AbcLimaDasar.js';
import { Bentengan } from './Bentengan.js';
import { BoothGame } from './BoothGame.js';
import { Fishing } from './Fishing.js';
import { Bedug } from './Bedug.js';

export const MINIGAMES = {
  petak: {
    id: 'petak', cls: PetakUmpet, host: { episode: 'ep02', level: 'l1' },
    options: [
      { id: 'role', values: ['seek', 'hide'], default: 'seek' },
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' },
      { id: 'hiders', values: [2, 3, 4], default: 3, showIf: { role: ['seek'] } },
      { id: 'time', values: [60, 90, 120], default: 90 },
      { id: 'rounds', values: [1, 3], default: 1 },
    ],
  },
  kelereng: {
    id: 'kelereng', cls: Kelereng, host: { episode: 'ep02', level: 'l1' },
    options: [
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' },
      { id: 'count', values: [1, 2], default: 1 },
      { id: 'opponents', type: 'multi', values: ['bayu', 'dimas', 'raka'], default: ['bayu'], count: (o) => Number(o.count) || 1 },
      { id: 'marbles', values: [7, 9, 13], default: 9 },
      { id: 'bonus', values: ['on', 'off'], default: 'on' },
    ],
  },
  tali: {
    id: 'tali', cls: LompatTali, host: { episode: 'ep02', level: 'l1' },
    options: [
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' },
      { id: 'target', values: [15, 25, 40], default: 25 },
      { id: 'lives', values: [1, 3], default: 3 },
    ],
  },
  taplak: {
    id: 'taplak', cls: TaplakGunung, host: { episode: 'ep02', level: 'l2' },
    options: [
      { id: 'mode', values: ['tutorial', 'solo', 'duo', 'team'], default: 'duo' },
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal', showIf: { mode: ['solo', 'duo', 'team'] } },
      { id: 'players', values: [2, 3, 4], default: 2, showIf: { mode: ['duo'] } },
      { id: 'opponents', type: 'multi', values: ['dimas', 'putri', 'bayu', 'sari'], default: ['dimas'], showIf: { mode: ['duo', 'team'] },
        count: (o) => (o.mode === 'team' ? 3 : Math.max(1, Number(o.players) - 1)) },
      { id: 'length', values: ['short', 'full'], default: 'full', showIf: { mode: ['solo', 'duo', 'team'] } },
    ],
  },
  congklak: {
    id: 'congklak', cls: Congklak, host: { episode: 'ep02', level: 'l3' },
    options: [
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' },
      { id: 'opponent', values: ['mbah', 'putri', 'dimas'], default: 'mbah' },
      { id: 'seeds', values: [4, 7], default: 7 },
      { id: 'first', values: ['player', 'opponent', 'random'], default: 'player' },
    ],
  },
  gasing: {
    id: 'gasing', cls: GasingArena, host: { episode: 'ep02', level: 'l4' },
    options: [
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' },
      { id: 'opponents', values: [1, 2, 3], default: 1 },
      { id: 'top', values: ['red', 'yellow', 'blue'], default: 'red' },
      { id: 'rounds', values: [1, 3], default: 1 },
    ],
  },
};

// ── Episode 03 — The Last Class
Object.assign(MINIGAMES, {
  ularnaga: {
    id: 'ularnaga', cls: UlarNaga, host: { episode: 'ep03', level: 'l1' },
    options: [{ id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' }],
  },
  abc: {
    id: 'abc', cls: AbcLimaDasar, host: { episode: 'ep03', level: 'l2' },
    options: [
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' },
      { id: 'rivals', values: [1, 2, 3], default: 2 },
      { id: 'categories', values: [3, 5], default: 5 },
      { id: 'time', values: [0, 45, 90], default: 90 },
      { id: 'rounds', values: [1, 3], default: 3 },
    ],
  },
  bentengan: {
    id: 'bentengan', cls: Bentengan, host: { episode: 'ep03', level: 'l3' },
    options: [
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' },
      { id: 'rivals', values: [2, 3], default: 3 },
      { id: 'time', values: [90, 150, 240], default: 150 },
    ],
  },
  // ── Episode 05 — The Neverending Festival
  ringtoss: { id: 'ringtoss', variant: 'ringtoss', cls: BoothGame, host: { episode: 'ep05', level: 'l2' }, options: [{ id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' }] },
  target: { id: 'target', variant: 'target', cls: BoothGame, host: { episode: 'ep05', level: 'l2' }, options: [{ id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' }] },
  balloon: { id: 'balloon', variant: 'balloon', cls: BoothGame, host: { episode: 'ep05', level: 'l2' }, options: [{ id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' }] },
  fishing: { id: 'fishing', cls: Fishing, host: { episode: 'ep05', level: 'l3' }, options: [{ id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' }] },
  bedug: { id: 'bedug', cls: Bedug, host: { episode: 'ep05', level: 'l4' }, options: [{ id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' }] },
});

export function defaultOptions(def) {
  const o = {};
  for (const opt of def.options) o[opt.id] = Array.isArray(opt.default) ? [...opt.default] : opt.default;
  return o;
}
