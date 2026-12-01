// ─────────────────────────────────────────────────────────────
// EPISODE 02 — THE NOSTALGIA
// A filed fragment turns out to be your own childhood street at dusk.
// Same command language as Episode 01 (see ep01.js). Text lives in
// gameplay.ep02.* / dialogue.ep02.*.
// Mini-game commands:  { minigame: 'taplak', win: [...], lose: [...] }
// ─────────────────────────────────────────────────────────────
import { KAMPUNG_LAYOUT } from './ep02Layout.js';

const PETAK_WIN = [{ say: 'dimas_petak_win' }, { flag: 'pu_won' }, { counter: 'games' }, { save: true }];
const PETAK_LOSE = [{ say: 'dimas_petak_lose' }, { save: true }];
const KEL_WIN = [{ say: 'bayu_kel_win' }, { flag: 'kel_won' }, { counter: 'games' }, { save: true }];
const KEL_LOSE = [{ say: 'bayu_kel_lose' }, { save: true }];
const TALI_WIN = [{ say: 'putri_tali_win' }, { flag: 'tali_won' }, { counter: 'games' }, { save: true }];
const TALI_LOSE = [{ say: 'putri_tali_lose' }, { save: true }];
const TAPLAK_WIN = [{ say: 'dimas_win' }, { complete: 'taplak_win' }, { completeLevel: true }, { objective: 'congklak' }, { save: true }, { nextLevel: true }];
const TAPLAK_LOSE = [{ say: 'dimas_lose' }, { objective: 'taplak_retry' }, { save: true }];
const CONGKLAK_WIN = [{ say: 'mbah_win' }, { memory: 'm_congklak_seed' }, { complete: 'congklak_win' }, { completeLevel: true }, { objective: 'gasing' }, { save: true }, { nextLevel: true }];
const CONGKLAK_LOSE = [{ say: 'mbah_lose' }, { objective: 'congklak_retry' }, { save: true }];
const GASING_WIN = [{ say: 'bayu_win' }, { complete: 'gasing_win' }, { completeLevel: true }, { save: true }, { endEpisode: 'complete' }];
const GASING_LOSE = [{ say: 'bayu_lose' }, { objective: 'gasing_retry' }, { save: true }];

export const EPISODE_02 = {
  id: 'ep02',
  number: 2,
  thumb: 'kampung',
  accent: '#ffb35c',
  requires: { episode: 'ep01', level: 'l5' },

  worlds: {
    kampung: {
      type: 'kampung', name: 'gameplay.ep02.places.kampung', layout: KAMPUNG_LAYOUT, ambience: 'kampung',
      menuCam: { center: [2, 3.2, 12], radius: 2.5, look: [0, 2.2, -6] },
    },
  },

  levels: [
    {
      id: 'l1', world: 'kampung', thumb: 'kampung', activities: ['petak', 'kelereng', 'tali'],
      spawn: { pos: [2.2, 15.2], facing: Math.PI },
      start: [{ message: 'intro' }, { stage: 'arrive' }, { objective: 'explore' }, { save: true }],
      devComplete: [{ flag: 'met_mbah' }, { flag: 'snack' }, { give: 'kerupuk' }, { flag: 'met_kids' }, { complete: 'find_kids' }, { flag: 'pu_won' }, { flag: 'kel_won' }, { flag: 'tali_won' }, { flag: 'three_done' }, { complete: 'play_three' }, { completeLevel: true }],
      points: { gang: [2.2, 15.2], mbah: [2.6, 8.4], plaza: [-7.2, -1.0], court: [-5.4, 1.4], basin: [-8.6, -3.4], stairs: [1.6, -12.6] },
    },
    {
      id: 'l2', world: 'kampung', thumb: 'taplak', minigame: 'taplak',
      spawn: { pos: [-5.3, 1.4], facing: -Math.PI / 2 },
      preset: { items: ['kerupuk'], flags: ['met_mbah', 'snack', 'met_kids', 'pu_won', 'kel_won', 'tali_won', 'three_done'], done: ['explore', 'buy_snack', 'find_kids', 'play_three'], stage: 'taplak' },
      start: [{ stage: 'taplak' }, { objective: 'taplak_win' }, { give: 'gaco' }, { memory: 'm_gaco' }, { say: 'dimas_rules' }, { minigame: 'taplak', win: TAPLAK_WIN, lose: TAPLAK_LOSE }],
      devComplete: [{ complete: 'taplak_win' }, { completeLevel: true }],
      points: { court: [-5.3, 1.4], plaza: [-7.2, -1.0], mbah: [2.6, 8.4] },
    },
    {
      id: 'l3', world: 'kampung', thumb: 'congklak', minigame: 'congklak',
      spawn: { pos: [2.5, 6.6], facing: Math.PI / 2 },
      preset: { items: ['kerupuk', 'gaco'], flags: ['met_mbah', 'snack', 'met_kids', 'pu_won', 'kel_won', 'tali_won', 'three_done', 'taplak_done'], done: ['explore', 'buy_snack', 'find_kids', 'play_three', 'taplak_win'], stage: 'congklak' },
      start: [{ stage: 'congklak' }, { objective: 'congklak_win' }, { say: 'mbah_congklak' }, { minigame: 'congklak', win: CONGKLAK_WIN, lose: CONGKLAK_LOSE }],
      devComplete: [{ complete: 'congklak_win' }, { completeLevel: true }],
      points: { bale: [2.5, 6.6], gang: [2.2, 15.2] },
    },
    {
      id: 'l4', world: 'kampung', thumb: 'gasing', minigame: 'gasing',
      spawn: { pos: [-8.4, -3.4], facing: -Math.PI / 2 },
      preset: { items: ['kerupuk', 'gaco'], flags: ['met_mbah', 'snack', 'met_kids', 'pu_won', 'kel_won', 'tali_won', 'three_done', 'taplak_done', 'congklak_done'], done: ['explore', 'buy_snack', 'find_kids', 'play_three', 'taplak_win', 'congklak_win'], stage: 'gasing' },
      start: [{ stage: 'gasing' }, { objective: 'gasing_win' }, { give: 'gasing' }, { say: 'bayu_gasing' }, { minigame: 'gasing', win: GASING_WIN, lose: GASING_LOSE }],
      devComplete: [{ complete: 'gasing_win' }, { completeLevel: true }, { endEpisode: 'complete' }],
      points: { basin: [-8.4, -3.4], plaza: [-7.2, -1.0] },
    },
  ],

  stages: ['arrive', 'taplak', 'congklak', 'gasing'],

  objectives: {
    explore: {}, buy_snack: {}, find_kids: {}, play_three: { counter: 'games', target: 3 }, play_taplak: {},
    taplak_win: {}, taplak_retry: {}, congklak: {}, congklak_win: {}, congklak_retry: {},
    gasing: {}, gasing_win: {}, gasing_retry: {},
  },

  items: {
    kerupuk: { icon: 'snack' },
    gaco: { icon: 'tile' },
    gasing: { icon: 'top' },
  },
  anomalies: [],

  speakers: {
    mbah: 'characters.mbah', dimas: 'characters.dimas', putri: 'characters.putri', bayu: 'characters.bayu',
    sari: 'characters.sari', raka: 'characters.raka', tono: 'characters.tono', wulan: 'characters.wulan', yudi: 'characters.yudi', lina: 'characters.lina', player: 'characters.player', system: '',
  },

  npcs: [
    {
      id: 'mbah', world: 'kampung', position: [3.9, 0, 8.2], facing: -Math.PI / 2, pose: 'sit',
      interact: [
        { when: ['!met_mbah'], do: [{ say: 'mbah_intro' }, { memory: 'm_kampung_photo' }, { flag: 'met_mbah' }, { complete: 'explore' }, { objective: 'buy_snack' }, { save: true }] },
        { when: ['!snack'], do: [{ say: 'mbah_buy_hint' }] },
        { when: ['!taplak_done', '!met_kids'], do: [{ say: 'mbah_kids' }] },
        { when: ['taplak_done', '!congklak_done'], do: [{ say: 'mbah_congklak_invite' }, { minigame: 'congklak', win: CONGKLAK_WIN, lose: CONGKLAK_LOSE }] },
        { do: [{ say: 'mbah_idle' }] },
      ],
    },
    {
      id: 'dimas', world: 'kampung', position: [-6.4, 0, 2.9], facing: -2.2, pose: 'stand',
      interact: [
        { when: ['!snack'], do: [{ say: 'dimas_hungry' }] },
        { when: ['!met_kids'], do: [{ say: 'kids_invite' }, { flag: 'met_kids' }, { complete: 'find_kids' }, { objective: 'play_three' }, { save: true }] },
        { when: ['!pu_won'], do: [{ say: 'dimas_petak' }, { minigame: 'petak', win: PETAK_WIN, lose: PETAK_LOSE }] },
        { when: ['!three_done'], do: [{ say: 'dimas_wait' }] },
        { when: ['!taplak_done'], do: [{ say: 'dimas_ready' }, { minigame: 'taplak', win: TAPLAK_WIN, lose: TAPLAK_LOSE }] },
        { do: [{ say: 'dimas_idle' }] },
      ],
    },
    {
      id: 'putri', world: 'kampung', position: [1.9, 0, -0.8], facing: 2.4, pose: 'stand', behavior: 'wander', wanderRadius: 0.8,
      interact: [
        { when: ['!met_kids'], do: [{ say: 'putri_early' }] },
        { when: ['!tali_won'], do: [{ say: 'putri_tali' }, { minigame: 'tali', win: TALI_WIN, lose: TALI_LOSE }] },
        { do: [{ say: 'putri_idle' }] },
      ],
    },
    {
      id: 'bayu', world: 'kampung', position: [-9.0, 0, -4.9], facing: 0.6, pose: 'stand',
      interact: [
        { when: ['met_kids', '!kel_won'], do: [{ say: 'bayu_kelereng' }, { minigame: 'kelereng', win: KEL_WIN, lose: KEL_LOSE }] },
        { when: ['!congklak_done'], do: [{ say: 'bayu_early' }] },
        { when: ['!gasing_done'], do: [{ say: 'bayu_gasing' }, { minigame: 'gasing', win: GASING_WIN, lose: GASING_LOSE }] },
        { do: [{ say: 'bayu_idle' }] },
      ],
    },
    {
      id: 'sari', world: 'kampung', position: [3.9, 0, -4.4], facing: -2.4, pose: 'stand', behavior: 'phone',
      interact: [{ when: ['met_kids', '!tali_won'], do: [{ say: 'putri_tali' }, { minigame: 'tali', win: TALI_WIN, lose: TALI_LOSE }] }, { do: [{ say: 'sari_idle' }] }],
    },
    {
      id: 'raka', world: 'kampung', position: [1.9, 0, -12.4], facing: Math.PI, pose: 'stand', behavior: 'phone',
      interact: [{ when: ['!raka1'], do: [{ say: 'raka_stairs' }, { flag: 'raka1' }] }, { do: [{ say: 'raka_idle' }] }],
    },
    { id: 'tono', world: 'kampung', position: [-11.6, 0, 1.6], facing: 1.2, pose: 'stand', behavior: 'wander', wanderRadius: 1.5, interact: [{ do: [{ say: 'tono_idle' }] }] },
    { id: 'wulan', world: 'kampung', position: [-2.4, 0, 9.4], facing: -1.0, pose: 'stand', interact: [{ do: [{ say: 'wulan_idle' }] }] },
    { id: 'yudi', world: 'kampung', position: [-6.4, 0, -2.4], facing: -2.4, pose: 'stand', interact: [{ do: [{ say: 'yudi_idle' }] }] },
    { id: 'lina', world: 'kampung', position: [1.8, 0, -4.8], facing: 1.0, pose: 'stand', behavior: 'wander', wanderRadius: 0.8, interact: [{ do: [{ say: 'lina_idle' }] }] },
  ],

  interactables: [
    { id: 'tali_spot', world: 'kampung', prompt: 'play', radius: 1.6,
      interact: [{ when: ['!met_kids'], do: [{ note: 'tali_before' }] }, { when: ['!tali_won'], do: [{ say: 'putri_tali' }, { minigame: 'tali', win: TALI_WIN, lose: TALI_LOSE }] }, { do: [{ minigame: 'tali' }] }] },
    { id: 'kelereng_spot', world: 'kampung', prompt: 'play', radius: 1.6,
      interact: [{ when: ['!met_kids'], do: [{ note: 'kelereng_before' }] }, { when: ['!kel_won'], do: [{ say: 'bayu_kelereng' }, { minigame: 'kelereng', win: KEL_WIN, lose: KEL_LOSE }] }, { do: [{ minigame: 'kelereng' }] }] },
    { id: 'petak_spot', world: 'kampung', prompt: 'play', radius: 1.6,
      interact: [{ when: ['!met_kids'], do: [{ note: 'petak_before' }] }, { when: ['!pu_won'], do: [{ say: 'dimas_petak' }, { minigame: 'petak', win: PETAK_WIN, lose: PETAK_LOSE }] }, { do: [{ minigame: 'petak' }] }] },
    { id: 'mbah_cart', world: 'kampung', prompt: 'buy', radius: 1.9,
      interact: [
        { when: ['!met_mbah'], do: [{ note: 'cart_before' }] },
        { when: ['!snack'], do: [{ say: 'mbah_buy' }, { give: 'kerupuk' }, { flag: 'snack' }, { sfx: 'pickup' }, { complete: 'buy_snack' }, { objective: 'find_kids' }, { save: true }] },
        { do: [{ note: 'cart_after' }] },
      ] },
    { id: 'court', world: 'kampung', prompt: 'play', radius: 1.6,
      interact: [
        { when: ['!met_kids'], do: [{ note: 'court_before' }] },
        { when: ['!three_done'], do: [{ note: 'court_wait' }] },
        { do: [{ minigame: 'taplak', win: TAPLAK_WIN, lose: TAPLAK_LOSE }] },
      ] },
    { id: 'bale', world: 'kampung', prompt: 'play', radius: 1.7,
      interact: [
        { when: ['!taplak_done'], do: [{ note: 'bale_before' }] },
        { do: [{ minigame: 'congklak', win: CONGKLAK_WIN, lose: CONGKLAK_LOSE }] },
      ] },
    { id: 'basin', world: 'kampung', prompt: 'play', radius: 2.0,
      interact: [
        { when: ['!congklak_done'], do: [{ note: 'basin_before' }] },
        { do: [{ minigame: 'gasing', win: GASING_WIN, lose: GASING_LOSE }] },
      ] },
  ],

  counters: { games: ['pu_won', 'kel_won', 'tali_won'] },
  onCounter: {
    games: [{ when: ['pu_won', 'kel_won', 'tali_won'], do: [{ flag: 'three_done' }, { say: 'kids_all_done' }, { memory: 'm_gaco' }, { complete: 'play_three' }, { completeLevel: true }, { objective: 'play_taplak' }, { save: true }, { nextLevel: true }] }],
  },
  world: {},
  markings: [],
  puzzles: {},
  endings: { complete: {} },
  // flags set automatically when a level completes (keeps conditions simple)
  levelFlags: { l2: 'taplak_done', l3: 'congklak_done', l4: 'gasing_done' },
};
