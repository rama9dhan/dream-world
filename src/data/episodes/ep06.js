// ─────────────────────────────────────────────────────────────
// THE FINAL MEMORY (Kenangan Terakhir) — the finale.
// L1 back in the Dream Department: a new archive wing and Employee 014's real file.
// L2 the Memory Board: connect memories from all five episodes.
// L3 the Original Dream: a world built out of every earlier world; bring
//    back four fragments, then put a life in order.
// L4 dawn on Mbah Sum's bale-bale: the reveal and the final choice.
// Text: gameplay.ep06.* / dialogue.ep06.*
// ─────────────────────────────────────────────────────────────
import { BOARD_LINKS } from '../memories.js';

const PI = Math.PI;
const STORY = ['m_idcard', 'm_file014', 'm_gaco', 'm_kampung_photo', 'm_attendance', 'm_notebook', 'm_heightmarks', 'm_letter', 'm_album', 'm_announcement'];

export const ARCHIVE2_LAYOUT = {
  bg: '#141c1a', shade: '#7fa7a4', roomHeight: 4.2, shadowExtent: 16,
  light: { hemi: ['#e7f0e2', '#3f4b47', 0.8], sun: ['#e8f0dc', 1.0, [6, 16, 6]], fill: ['#7dffb0', 0.15], points: [[0, 3.6, -10.6, '#7dffb0', 4, 8]] },
  rooms: [
    { pos: [0, 0], size: [16, 24], h: 4.2, wall: '#cfd3c4', floor: 'tiles', floorColor: '#b9c2b4', doors: [{ side: 'n', at: 0, w: 1.3 }], lampColor: '#f2f7e6', lampI: 6 },
    { pos: [0, -14.5], size: [6, 5], h: 3.4, wall: '#2a3a36', floor: 'wood', open: ['s'], lampColor: '#7dffb0', lampI: 3 },
  ],
  props: [
    { type: 'archiveRow', pos: [-5, 3], rot: PI / 2, opts: { length: 10 } },
    { type: 'archiveRow', pos: [-1.8, 3], rot: PI / 2, opts: { length: 10 } },
    { type: 'archiveRow', pos: [1.8, 3], rot: PI / 2, opts: { length: 10 } },
    { type: 'archiveRow', pos: [5, 3], rot: PI / 2, opts: { length: 10 } },
    { type: 'filingCabinet', pos: [-7.6, -6], rot: PI / 2, entity: 'rec_1', anchor: [-7.1, 1.2, -6], opts: { label: true, open: true } },
    { type: 'filingCabinet', pos: [7.6, -3], rot: -PI / 2, entity: 'rec_2', anchor: [7.1, 1.2, -3], opts: { label: true } },
    { type: 'filingCabinet', pos: [3.4, 10.6], rot: PI, entity: 'rec_3', anchor: [3.4, 1.2, 10.1], opts: { label: true } },
    { type: 'archiveDesk', pos: [0, -8.6], rot: 0, opts: { screen: 'screen_final' } },
    { type: 'chair', pos: [0, -7.8], rot: PI },
    { type: 'memoryBoard', pos: [-3.6, -11.9], entity: 'board', anchor: [-3.6, 1.6, -11.3], opts: { w: 3.6 } },
    { type: 'door', pos: [0, -12], entity: 'door_014', anchor: [0, 1.3, -11.5], opts: { color: '#3f6b5a' } },
    { type: 'sign', pos: [1.4, -11.95], opts: { text: 'sign_014', w: 0.8, h: 0.3, y: 2.2, post: false, bg: '#f6f3ea' } },
    { type: 'plant', pos: [7.2, -11], scale: 1.1 }, { type: 'plant', pos: [-7.2, 11], scale: 1.0 },
    { type: 'wallClock', pos: [0, 3.2, 11.92], rot: PI },
    { type: 'fragment', pos: [0, -14.6], opts: { kind: 'photo', y: 1.5, s: 1.2 } },
  ],
};

export const ORIGIN_LAYOUT = {
  sky: 'dream', bg: '#d9c8e0', shade: '#8a8fc0', shadowExtent: 26,
  fog: ['#d9c8e0', 18, 60],
  light: { hemi: ['#fff4fb', '#8a8fc0', 1.4], sun: ['#ffe8f2', 2.0, [10, 18, 6]], fill: ['#9be3ff', 0.5], points: [[0, 3, -14, '#9be3ff', 5, 10]] },
  ground: [{ size: [46, 46], tex: 'grass', color: '#b8d0c8' }, { size: [3, 30], pos: [0, 0], tex: 'paving' }, { size: [26, 3], pos: [0, 0], tex: 'hex' }],
  bounds: [-20, 20, -19, 19],
  props: [
    // pieces of every world, half remembered
    { type: 'house', pos: [-14, 9], rot: PI / 2, opts: { z0: 0, z1: 6, depth: 5, wall: '#9bb5c9', trim: '#e8dcc3', roof: '#b4573a' } },
    { type: 'schoolBlock', pos: [13, 10], rot: -PI / 2, opts: { w: 8, d: 4, sign: 'sign_school' } },
    { type: 'carousel', pos: [13, -8], scale: 0.7 },
    { type: 'archiveDesk', pos: [-12, -8], rot: 0.6, opts: { screen: 'screen_final' } },
    { type: 'fragment', pos: [-7, -4], opts: { kind: 'desk', y: 2.6, s: 1.3, seed: 1 } },
    { type: 'fragment', pos: [7, 4], opts: { kind: 'chalk', y: 3.0, s: 1.2, seed: 2 } },
    { type: 'fragment', pos: [-6, 12], opts: { kind: 'lantern', y: 3.4, s: 2.0, seed: 3 } },
    { type: 'fragment', pos: [8, -12], opts: { kind: 'horse', y: 2.8, s: 1.6, seed: 4 } },
    { type: 'fragment', pos: [0, 15], opts: { kind: 'photo', y: 3.6, s: 2.4, seed: 5 } },
    // the four fragments you bring back
    { type: 'fragment', pos: [-15.5, 2], entity: 'frag_gaco', anchor: [-15.5, 1.0, 2], opts: { kind: 'gaco', y: 0.9, s: 2.2, seed: 6 } },
    { type: 'fragment', pos: [15.5, 3], entity: 'frag_chalk', anchor: [15.5, 1.2, 3], opts: { kind: 'chalk', y: 1.1, s: 0.6, seed: 7 } },
    { type: 'fragment', pos: [-10, -15], entity: 'frag_radio', anchor: [-10, 1.0, -15], opts: { kind: 'radio', y: 0.9, s: 1.2, seed: 8 } },
    { type: 'fragment', pos: [10, -15.5], entity: 'frag_horse', anchor: [10, 1.0, -15.5], opts: { kind: 'horse', y: 0.9, s: 0.9, seed: 9 } },
    { type: 'portal', pos: [0, -16], entity: 'portal', anchor: [0, 1.4, -15.4] },
    { type: 'bale', pos: [0, 3], rot: 0 },
    { type: 'bigTree', pos: [-4, 6] }, { type: 'bigTree', pos: [5, -5] },
    { type: 'bush', pos: [3, 8], opts: { flowers: '#ff8fa3' } }, { type: 'bush', pos: [-3, -8], opts: { flowers: '#9be3ff' } },
    { type: 'lampPost', pos: [-1.8, -10] }, { type: 'lampPost', pos: [1.8, -10] },
  ],
};

export const DAWN_LAYOUT = {
  sky: 'dusk', bg: '#e6c3a0', shade: '#8aa9b0', shadowExtent: 18,
  light: { hemi: ['#ffeedd', '#7a8aa0', 1.35], sun: ['#ffd2a0', 2.2, [-14, 8, -18]] },
  ground: [{ size: [40, 40], tex: 'paving' }],
  bounds: [-9, 9, -8, 9],
  props: [
    { type: 'house', pos: [-5, 0], rot: PI / 2, opts: { z0: 0, z1: 8, depth: 6, wall: '#b8cbb5', trim: '#f0e6d2', roof: '#b4573a', terrace: true } },
    { type: 'house', pos: [6, 0], rot: -PI / 2, opts: { z0: 0, z1: 8, depth: 6, wall: '#e3c9a6', trim: '#6a4e3b', roof: '#a54e33' } },
    { type: 'bale', pos: [-2.6, 1], rot: PI / 2, entity: 'bale', anchor: [-2.6, 1.0, 1] },
    { type: 'cart', pos: [-3, 4.6], rot: PI / 2, opts: { sign: 'sign_jajan', color: '#a7643a' } },
    { type: 'potPlant', pos: [-4.4, -2.6] }, { type: 'cat', pos: [-1.2, -1.6], rot: 2 },
    { type: 'lampPost', pos: [2.4, -5] },
    { type: 'radio', pos: [-3.4, 0.55, 2.0], rot: PI / 2 },
  ],
};

export const EPISODE_06 = {
  id: 'ep06',
  number: 6,
  finale: true,
  thumb: 'origin',
  accent: '#9be3ff',
  requires: { episode: 'ep05', level: 'l4' },

  worlds: {
    archive2: { type: 'scene', name: 'gameplay.ep06.places.archive2', layout: ARCHIVE2_LAYOUT, ambience: 'archive', menuCam: { center: [0, 2.6, 9], radius: 2, look: [0, 1.6, -8] } },
    origin: { type: 'scene', name: 'gameplay.ep06.places.origin', layout: ORIGIN_LAYOUT, ambience: 'dream', menuCam: { center: [0, 4, 16], radius: 5, look: [0, 2, 0] } },
    dawn: { type: 'scene', name: 'gameplay.ep06.places.dawn', layout: DAWN_LAYOUT, ambience: 'kampung', menuCam: { center: [3, 2.2, 7], radius: 1.5, look: [-2, 1.2, 0] } },
  },

  levels: [
    {
      id: 'l1', world: 'archive2', thumb: 'archive2',
      spawn: { pos: [0, 10.4], facing: PI },
      preset: { memories: STORY.slice(0, 9) },
      start: [{ message: 'intro' }, { stage: 'archive' }, { objective: 'records' }, { save: true }],
      devComplete: [{ flag: 'r1' }, { flag: 'r2' }, { flag: 'r3' }, { flag: 'door_open' }, { complete: 'records' }, { complete: 'door' }, { completeLevel: true }],
      points: { entrance: [0, 10.4], rec1: [-6.6, -6], rec2: [6.6, -3], rec3: [3.4, 9.4], door: [0, -10.6] },
    },
    {
      id: 'l2', world: 'archive2', thumb: 'board',
      spawn: { pos: [-2, -9.6], facing: PI },
      preset: { flags: ['r1', 'r2', 'r3', 'door_open'], done: ['records', 'door'], stage: 'board', memories: STORY },
      start: [{ stage: 'board' }, { narrate: 'board_in' }, { objective: 'board' }, { save: true }],
      devComplete: [{ flag: 'board_done' }, { complete: 'board' }, { completeLevel: true }],
      points: { board: [-3.6, -10.6], door: [0, -10.6] },
    },
    {
      id: 'l3', world: 'origin', thumb: 'origin',
      spawn: { pos: [0, 15.4], facing: PI },
      preset: { flags: ['r1', 'r2', 'r3', 'door_open', 'board_done'], done: ['records', 'door', 'board'], stage: 'origin', memories: STORY },
      start: [{ message: 'dream_in' }, { stage: 'origin' }, { objective: 'fragments' }, { save: true }],
      devComplete: [{ flag: 'f_gaco' }, { flag: 'f_chalk' }, { flag: 'f_radio' }, { flag: 'f_horse' }, { flag: 'life_done' }, { complete: 'fragments' }, { complete: 'life' }, { completeLevel: true }],
      points: { center: [0, 5], gaco: [-14.4, 2], chalk: [14.4, 3], radio: [-10, -13.8], horse: [10, -14.4], portal: [0, -14.4] },
    },
    {
      id: 'l4', world: 'dawn', thumb: 'final',
      spawn: { pos: [2, 6.4], facing: PI },
      preset: { flags: ['r1', 'r2', 'r3', 'door_open', 'board_done', 'life_done'], done: ['records', 'door', 'board', 'fragments', 'life'], stage: 'dawn', memories: STORY },
      start: [{ stage: 'dawn' }, { narrate: 'dawn' }, { objective: 'talk_mbah' }, { save: true }],
      devComplete: [{ memory: 'm_name' }, { endGame: 'home' }],
      points: { bale: [-1.6, 1], street: [2, 6.4] },
    },
  ],

  stages: ['archive', 'board', 'origin', 'dawn'],

  objectives: {
    records: { counter: 'records', target: 3 }, door: {}, board: {}, fragments: { counter: 'frags', target: 4 }, life: {}, portal: {}, talk_mbah: {}, choose: {},
  },
  counters: { records: ['r1', 'r2', 'r3'], frags: ['f_gaco', 'f_chalk', 'f_radio', 'f_horse'] },
  onCounter: {
    records: [{ when: ['r1', 'r2', 'r3'], do: [{ complete: 'records' }, { say: 'sup_warn' }, { objective: 'door' }, { save: true }] }],
    frags: [{ when: ['f_gaco', 'f_chalk', 'f_radio', 'f_horse'], do: [{ complete: 'fragments' }, { narrate: 'frags_done' }, { objective: 'life' }, { save: true }] }],
  },

  items: { file014: { icon: 'note' } },
  anomalies: [],
  speakers: {
    supervisor: 'characters.supervisor', wren: 'characters.coworker', receptionist: 'characters.receptionist', mbah: 'characters.mbah', kid: 'characters.bimaKid',
    dimas: 'characters.dimas', guru: 'characters.buGuru', mc: 'characters.mc', player: 'characters.player', bima: 'characters.bima', system: '',
  },

  npcs: [
    { id: 'sup', character: 'supervisor', world: 'archive2', position: [1.6, 0, -9.4], facing: PI, pose: 'stand', handsBehind: true,
      interact: [{ when: ['!r1'], do: [{ say: 'sup_hello' }] }, { when: ['!board_done'], do: [{ say: 'sup_board' }] }, { do: [{ say: 'sup_idle' }] }] },
    { id: 'wren', character: 'coworker', world: 'archive2', levels: ['l1'], position: [-3.4, 0, 8.4], facing: PI * 0.8, pose: 'stand',
      interact: [{ do: [{ say: 'wren_final' }] }] },
    { id: 'kid', character: 'bimaKid', world: 'origin', position: [0.6, 0, 3.8], facing: PI, pose: 'sitFloor',
      interact: [
        { when: ['!f_gaco', '!f_chalk', '!f_radio', '!f_horse'], do: [{ say: 'kid_hello' }] },
        { when: ['f_gaco', 'f_chalk', 'f_radio', 'f_horse', '!life_done'], do: [{ say: 'kid_order' }, { puzzle: 'life' }] },
        { when: ['life_done'], do: [{ say: 'kid_go' }] },
        { do: [{ say: 'kid_more' }] },
      ] },
    { id: 'echo_dimas', character: 'dimas', world: 'origin', position: [-9, 0, 4], facing: 1.2, pose: 'wave', interact: [{ do: [{ say: 'echo_dimas' }] }] },
    { id: 'echo_guru', character: 'buGuru', world: 'origin', position: [10.4, 0, 6.2], facing: -1.4, pose: 'stand', interact: [{ do: [{ say: 'echo_guru' }] }] },
    { id: 'echo_mc', character: 'mc', world: 'origin', position: [9.6, 0, -5.4], facing: -2, pose: 'stand', interact: [{ do: [{ say: 'echo_mc' }] }] },
    { id: 'echo_wren', character: 'coworker', world: 'origin', position: [-9.4, 0, -6], facing: 2, pose: 'stand', interact: [{ do: [{ say: 'echo_wren' }] }] },
    { id: 'mbah_dawn', character: 'mbah', world: 'dawn', position: [-2.4, 0, 1.6], facing: PI / 2, pose: 'sit',
      interact: [{ when: ['!final_talk'], do: [{ say: 'mbah_final' }, { memory: 'm_name' }, { flag: 'final_talk' }, { complete: 'talk_mbah' }, { say: 'sup_final' }, { objective: 'choose' }, { choice: 'final' }] }, { do: [{ choice: 'final' }] }] },
    { id: 'sup_dawn', character: 'supervisor', world: 'dawn', position: [2.6, 0, -3.6], facing: -0.6, pose: 'stand', handsBehind: true,
      interact: [{ when: ['final_talk'], do: [{ choice: 'final' }] }, { do: [{ say: 'sup_dawn' }] }] },
  ],

  interactables: [
    ...[1, 2, 3].map((i) => ({ id: `rec_${i}`, world: 'archive2', prompt: 'open', radius: 1.5,
      interact: [{ when: [`!r${i}`], do: [{ sfx: 'door' }, { document: `record_${i}` }, { flag: `r${i}` }, { counter: 'records' }, { save: true }] }, { do: [{ document: `record_${i}` }] }] })),
    { id: 'door_014', world: 'archive2', prompt: 'open', radius: 1.6, openWhen: ['door_open'],
      interact: [
        { when: ['!r1'], do: [{ note: 'door_locked' }] }, { when: ['!r2'], do: [{ note: 'door_locked' }] }, { when: ['!r3'], do: [{ note: 'door_locked' }] },
        { when: ['!door_open'], do: [{ sfx: 'door' }, { flag: 'door_open' }, { complete: 'door' }, { narrate: 'door_014' }, { completeLevel: true }, { save: true }, { nextLevel: true }] },
        { do: [{ note: 'door_open' }] },
      ] },
    { id: 'board', world: 'archive2', prompt: 'use', radius: 1.8,
      interact: [{ when: ['door_open', '!board_done'], do: [{ puzzle: 'board' }] }, { when: ['board_done'], do: [{ note: 'board_after' }] }, { do: [{ note: 'board_before' }] }] },
    { id: 'frag_gaco', world: 'origin', prompt: 'take', radius: 1.6, visibleWhen: ['!f_gaco'], interact: [{ do: [{ flag: 'f_gaco' }, { sfx: 'pickup' }, { narrate: 'f_gaco' }, { counter: 'frags' }, { save: true }] }] },
    { id: 'frag_chalk', world: 'origin', prompt: 'take', radius: 1.6, visibleWhen: ['!f_chalk'], interact: [{ do: [{ flag: 'f_chalk' }, { sfx: 'pickup' }, { narrate: 'f_chalk' }, { counter: 'frags' }, { save: true }] }] },
    { id: 'frag_radio', world: 'origin', prompt: 'take', radius: 1.6, visibleWhen: ['!f_radio'], interact: [{ do: [{ flag: 'f_radio' }, { sfx: 'radio' }, { narrate: 'f_radio' }, { counter: 'frags' }, { save: true }] }] },
    { id: 'frag_horse', world: 'origin', prompt: 'take', radius: 1.6, visibleWhen: ['!f_horse'], interact: [{ do: [{ flag: 'f_horse' }, { sfx: 'pickup' }, { narrate: 'f_horse' }, { counter: 'frags' }, { save: true }] }] },
    { id: 'portal', world: 'origin', prompt: 'use', radius: 2.0, visibleWhen: ['life_done'],
      interact: [{ do: [{ narrate: 'portal' }, { completeLevel: true }, { save: true }, { nextLevel: true }] }] },
    { id: 'bale', world: 'dawn', prompt: 'sit', radius: 1.6, interact: [{ when: ['!final_talk'], do: [{ note: 'bale' }] }, { do: [{ choice: 'final' }] }] },
  ],

  puzzles: {
    board: {
      kind: 'connect', links: BOARD_LINKS, perfect: 'a_board',
      onComplete: [{ flag: 'board_done' }, { complete: 'board' }, { narrate: 'board_done' }, { completeLevel: true }, { save: true }, { nextLevel: true }],
    },
    life: {
      kind: 'order', seed: 31,
      items: [{ id: 'k1', art: 'photo_mbah' }, { id: 'k2', art: 'photo_class' }, { id: 'k3', art: 'photo_fest' }, { id: 'k4', art: 'letter' }, { id: 'k5', art: 'card' }],
      order: ['k1', 'k2', 'k3', 'k4', 'k5'],
      onComplete: [{ flag: 'life_done' }, { complete: 'life' }, { say: 'kid_go' }, { objective: 'portal' }, { save: true }],
    },
  },
  choices: {
    final: {
      options: [
        { id: 'archive', do: [{ say: 'end_archive_line' }, { endGame: 'archive' }] },
        { id: 'home', do: [{ say: 'end_home_line' }, { achieve: 'a_home' }, { endGame: 'home' }] },
      ],
    },
  },
  world: {},
  markings: [],
  endings: { archive: {}, home: {} },
  levelFlags: {},
};
