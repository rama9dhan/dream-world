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

export const MINIGAMES = {
  taplak: {
    id: 'taplak', cls: TaplakGunung, host: { episode: 'ep02', level: 'l2' },
    options: [
      { id: 'mode', values: ['solo', 'duo', 'team'], default: 'duo' },
      { id: 'difficulty', values: ['easy', 'normal', 'hard'], default: 'normal' },
      { id: 'players', values: [2, 3, 4], default: 2, showIf: { mode: ['duo'] } },
      { id: 'opponents', type: 'multi', values: ['dimas', 'putri', 'bayu', 'sari'], default: ['dimas'], showIf: { mode: ['duo', 'team'] },
        count: (o) => (o.mode === 'team' ? 3 : Math.max(1, Number(o.players) - 1)) },
      { id: 'length', values: ['short', 'full'], default: 'full' },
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

export function defaultOptions(def) {
  const o = {};
  for (const opt of def.options) o[opt.id] = Array.isArray(opt.default) ? [...opt.default] : opt.default;
  return o;
}
