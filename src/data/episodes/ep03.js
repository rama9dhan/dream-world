// ─────────────────────────────────────────────────────────────
// EPISODE 03 — THE LAST CLASS (Kelas Terakhir)
// An Indonesian elementary school — SD Negeri 014. An attendance list has a
// pupil whose name disappears every time someone reads it: number 14.
// Mini-games: Ular Naga (L1), ABC Lima Dasar (L2), Bentengan (L3).
// L4 is an investigation that ends with an evidence puzzle.
// Text: gameplay.ep03.* / dialogue.ep03.*
// ─────────────────────────────────────────────────────────────
import { SD_UNIFORM, SD_UNIFORM_GIRL } from '../characters.js';

const PI = Math.PI;

export const SCHOOL_LAYOUT = {
  sky: 'day', bg: '#cfe9df', shade: '#7fa7a4', shadowExtent: 24,
  light: { hemi: ['#fff6e6', '#8aa79f', 1.4], sun: ['#fff0d6', 2.5, [14, 18, 10]] },
  ground: [{ size: [70, 70], tex: 'grass', y: -0.01 }, { size: [42, 34], pos: [0, 2], tex: 'hex' }],
  bounds: [-19.5, 19.5, -12.5, 17.5],
  ularnaga: { center: [0, 11.6] },
  bentengan: { baseA: [-10.4, 6.8], baseB: [10.4, 6.8] },
  props: [
    { type: 'schoolBlock', pos: [0, -7], opts: { w: 18, d: 5.5, sign: 'sign_school', crest: true, doors: [-4.5, 4.5] }, block: true },
    { type: 'schoolBlock', pos: [-15.5, 1], rot: PI / 2, opts: { w: 10, d: 5, wall: '#d6cdb8', roof: '#9c4a31', sign: 'sign_library', doors: [0] }, block: true },
    { type: 'canteen', pos: [15, 0], rot: -PI / 2, entity: 'canteen', anchor: [14.2, 1.3, 0], opts: { sign: 'sign_canteen' } },
    { type: 'gateArch', pos: [0, 17.2], opts: { text: 'sign_gate', w: 4.6 } },
    { type: 'fence', pos: [-11.4, 17.2], opts: { len: 16.6 } },
    { type: 'fence', pos: [11.4, 17.2], opts: { len: 16.6 } },
    { type: 'fence', pos: [-19.6, 9], rot: PI / 2, opts: { len: 16 } },
    { type: 'fence', pos: [19.6, 9], rot: PI / 2, opts: { len: 16 } },
    { type: 'flagpole', pos: [0, 3], entity: 'flag', anchor: [0, 1.4, 3] },
    { type: 'bigTree', pos: [-11.6, 7.4] },
    { type: 'bigTree', pos: [11.6, 7.4] },
    { type: 'bigTree', pos: [-6, -1.2] },
    { type: 'palm', pos: [17.5, 13], opts: { decor: true } },
    { type: 'palm', pos: [-17.4, 13.6], opts: { decor: true } },
    { type: 'bush', pos: [-3.2, -3.6], opts: { flowers: '#e2574c', seed: 2 } },
    { type: 'bush', pos: [3.2, -3.6], opts: { flowers: '#f2c33d', seed: 4 } },
    { type: 'bush', pos: [-8.5, -3.8], opts: { flowers: '#ff8fa3', seed: 6 } },
    { type: 'bush', pos: [8.5, -3.8], opts: { seed: 8 } },
    { type: 'bush', pos: [-2.6, 16.2], opts: { s: 0.8, seed: 9 } },
    { type: 'bush', pos: [2.6, 16.2], opts: { s: 0.8, seed: 10 } },
    { type: 'bench', pos: [-6, 1.2], rot: PI / 2 },
    { type: 'bench', pos: [6.5, -2.6], rot: 0 },
    { type: 'bench', pos: [12.6, 3.4], rot: -PI / 2 },
    { type: 'stool', pos: [13.2, -1.2] }, { type: 'stool', pos: [13.2, 1.2] },
    { type: 'table', pos: [12.4, 0], rot: PI / 2 },
    { type: 'bicycle', pos: [-17.8, 14.4], rot: 0.2 },
    { type: 'bicycle', pos: [-16.9, 14.6], rot: 0.1 },
    { type: 'potPlant', pos: [-9.2, -4.0] }, { type: 'potPlant', pos: [9.2, -4.0] },
    { type: 'ball', pos: [4.6, 9.6] },
    { type: 'sign', pos: [-5.6, 15.2], rot: 0.2, entity: 'notice', anchor: [-5.6, 1.6, 15.2], opts: { text: 'sign_notice', w: 1.4, h: 0.9, y: 1.2, px: 34 } },
    { type: 'lampPost', pos: [-3.4, 15.4] }, { type: 'lampPost', pos: [3.4, 15.4] },
    { type: 'crate', pos: [17.4, -3.2] },
  ],
};

export const CLASS_LAYOUT = {
  bg: '#1d2624', shade: '#8aa7a4', roomHeight: 3.2, shadowExtent: 14,
  light: { hemi: ['#fff4dc', '#8a8f80', 1.15], sun: ['#fff0d0', 1.4, [4, 14, 10]] },
  rooms: [
    { pos: [0, -1], size: [10, 8], h: 3.2, wall: '#e9e2c8', floor: 'tiles', windows: [{ side: 'n', at: -3.2 }, { side: 'n', at: 3.2 }, { side: 'e', at: 0 }], doors: [{ side: 's', at: 2 }] },
    { pos: [-8, -1], size: [6, 8], h: 3.2, wall: '#e3dcc6', floor: 'wood', windows: [{ side: 'w', at: 0 }], doors: [{ side: 's', at: 0 }] },
    { pos: [8, -1], size: [6, 8], h: 3.2, wall: '#dfe6d6', floor: 'tiles', windows: [{ side: 'n', at: 0 }], doors: [{ side: 's', at: 0 }] },
    { pos: [0, 4.5], size: [22, 3], h: 3.2, wall: '#e7dcc4', floor: 'checker', open: ['n'], windows: [{ side: 's', at: -6 }, { side: 's', at: 0 }, { side: 's', at: 6 }], lampI: 4 },
  ],
  abc: { center: [0, 0.8] },
  props: [
    // Kelas 6B
    { type: 'blackboard', pos: [0, -4.88], opts: { lines: 'board_6b' } },
    { type: 'garuda', pos: [0, 2.85, -4.9] },
    { type: 'teacherDesk', pos: [0, -3.5], rot: PI },
    { type: 'smallBook', pos: [-0.35, 0.8, -3.5], entity: 'attendance', anchor: [-0.35, 1.0, -3.5] },
    ...[-3, 0, 3].flatMap((x) => [-2.0, -0.6, 0.8, 2.1].map((z, r) => {
      const empty = x === 3 && r === 2;
      const mine = x === -3 && r === 3;
      return { type: 'studentDesk', pos: [x, z], entity: empty ? 'empty_desk' : mine ? 'my_desk' : undefined, anchor: empty ? [3, 1.0, 0.8] : mine ? [-3, 1.0, 2.1] : undefined, opts: { seed: Math.round(x * 7 + r), items: !empty, carving: empty ? 'B.' : null } };
    })),
    { type: 'cupboard', pos: [-4.6, -3.6], rot: PI / 2 },
    { type: 'poster', pos: [-4.9, 0.6], rot: PI / 2, opts: { text: 'poster_pancasila', w: 0.9, h: 1.2 } },
    { type: 'poster', pos: [4.9, 2.0], rot: -PI / 2, opts: { text: 'poster_abc', art: 'abc', w: 0.9, h: 1.2 } },
    { type: 'poster', pos: [-2.6, 2.94], rot: PI, opts: { text: 'poster_map', art: 'map', w: 1.6, h: 1.0 } },
    { type: 'wallClock', pos: [3.6, 2.6, -4.92] },
    { type: 'plant', pos: [4.4, -4.2], scale: 0.9 },
    // Perpustakaan
    { type: 'bookshelf', pos: [-10.75, -3], rot: PI / 2, entity: 'library_shelf', anchor: [-10.2, 1.3, -3], opts: { seed: 3 } },
    { type: 'bookshelf', pos: [-10.75, 0.5], rot: PI / 2, opts: { seed: 7 } },
    { type: 'bookshelf', pos: [-8, -4.75], opts: { seed: 11, w: 2.2 } },
    { type: 'table', pos: [-7.2, 0.6] }, { type: 'stool', pos: [-7.9, 1.2] }, { type: 'stool', pos: [-6.5, 1.2] },
    { type: 'poster', pos: [-5.1, -2.2], rot: -PI / 2, opts: { text: 'poster_read', w: 0.8, h: 1.1 } },
    // Ruang Guru
    { type: 'teacherDesk', pos: [7, -2.2], rot: 0 }, { type: 'teacherDesk', pos: [9.2, 0.8], rot: PI },
    { type: 'chair', pos: [7, -1.4], rot: PI }, { type: 'chair', pos: [9.2, 0], rot: 0 },
    { type: 'filingCabinet', pos: [10.6, -3.8], rot: -PI / 2 },
    { type: 'cupboard', pos: [10.6, 1.5], rot: -PI / 2, opts: { color: '#6a4028' } },
    { type: 'framedPhoto', pos: [6.2, -4.9], entity: 'class_photo', anchor: [6.2, 1.7, -4.6], opts: { variant: 'class', blank: true } },
    { type: 'plant', pos: [5.6, 2.4], scale: 1.0 },
    // corridor
    { type: 'bench', pos: [-5, 5.5], rot: PI }, { type: 'potPlant', pos: [10.4, 5.4] }, { type: 'potPlant', pos: [-10.4, 5.4] },
    { type: 'poster', pos: [5, 5.94], rot: PI, opts: { text: 'poster_schedule', w: 1.2, h: 0.9 } },
  ],
};

const kid = (id, char, uni, x, z, facing, extra = {}) => ({ id, character: char, look: uni, position: [x, 0, z], facing, pose: 'stand', ...extra });

const UN_WIN = [{ say: 'ular_win' }, { complete: 'play_ularnaga' }, { completeLevel: true }, { objective: 'go_class' }, { save: true }, { nextLevel: true }];
const UN_LOSE = [{ say: 'ular_lose' }, { save: true }];
const ABC_WIN = [{ say: 'abc_win' }, { complete: 'play_abc' }, { completeLevel: true }, { objective: 'recess' }, { save: true }, { nextLevel: true }];
const ABC_LOSE = [{ say: 'abc_lose' }, { save: true }];
const BT_WIN = [{ say: 'bt_win' }, { complete: 'play_bentengan' }, { completeLevel: true }, { save: true }, { nextLevel: true }];
const BT_LOSE = [{ say: 'bt_lose' }, { save: true }];
const PRE_ALL = ['met_guru', 'ular_done', 'absen_done', 'saw_book', 'abc_done', 'bt_done'];

export const EPISODE_03 = {
  id: 'ep03',
  number: 3,
  thumb: 'school',
  accent: '#c0443f',
  requires: { episode: 'ep02', level: 'l4' },

  worlds: {
    school: { type: 'scene', name: 'gameplay.ep03.places.school', layout: SCHOOL_LAYOUT, ambience: 'school', menuCam: { center: [4, 3.4, 15], radius: 3, look: [0, 2.2, -4] } },
    classroom: { type: 'scene', name: 'gameplay.ep03.places.classroom', layout: CLASS_LAYOUT, ambience: 'house', menuCam: { center: [1, 2.2, 2.6], radius: 1.2, look: [0, 1.4, -4] } },
  },

  levels: [
    {
      id: 'l1', world: 'school', thumb: 'school', activities: ['ularnaga'],
      spawn: { pos: [0, 15.6], facing: PI },
      start: [{ message: 'intro' }, { stage: 'gate' }, { objective: 'meet_guru' }, { save: true }],
      devComplete: [{ flag: 'met_guru' }, { complete: 'meet_guru' }, { complete: 'play_ularnaga' }, { completeLevel: true }],
      points: { gate: [0, 15.6], yard: [0, 6], flag: [0, 4.5], canteen: [13.4, 0], block: [0, -3.6] },
    },
    {
      id: 'l2', world: 'classroom', thumb: 'classroom', minigame: 'abc',
      spawn: { pos: [2, 4.4], facing: PI },
      preset: { flags: ['met_guru', 'ular_done'], done: ['meet_guru', 'play_ularnaga'], stage: 'class' },
      start: [{ stage: 'class' }, { narrate: 'class_in' }, { objective: 'take_seat' }, { save: true }],
      devComplete: [{ flag: 'absen_done' }, { flag: 'saw_book' }, { memory: 'm_attendance' }, { complete: 'play_abc' }, { completeLevel: true }],
      points: { corridor: [2, 4.4], desk: [-3, 3.0], board: [0, -2.6], library: [-8, 1.6], teachers: [8, 1.6] },
    },
    {
      id: 'l3', world: 'school', thumb: 'playground', minigame: 'bentengan',
      spawn: { pos: [0, -2.4], facing: 0 },
      preset: { flags: ['met_guru', 'ular_done', 'absen_done', 'saw_book', 'abc_done'], done: ['meet_guru', 'play_ularnaga', 'take_seat', 'check_book', 'play_abc'], stage: 'recess', memories: ['m_attendance'] },
      start: [{ stage: 'recess' }, { sfx: 'bell' }, { objective: 'play_bentengan' }, { save: true }],
      devComplete: [{ complete: 'play_bentengan' }, { completeLevel: true }],
      points: { yard: [0, 6], baseA: [-10.4, 6.8], baseB: [10.4, 6.8], canteen: [13.4, 0] },
    },
    {
      id: 'l4', world: 'classroom', thumb: 'investigation',
      spawn: { pos: [2, 4.4], facing: PI },
      preset: { flags: PRE_ALL, done: ['meet_guru', 'play_ularnaga', 'take_seat', 'check_book', 'play_abc', 'play_bentengan'], stage: 'missing', memories: ['m_attendance'] },
      start: [{ stage: 'missing' }, { narrate: 'empty_school' }, { objective: 'investigate' }, { save: true }],
      devComplete: [{ flag: 'clue_desk' }, { flag: 'clue_notebook' }, { flag: 'clue_photo' }, { flag: 'clue_teacher' }, { memory: 'm_notebook' }, { memory: 'm_classphoto' }, { complete: 'investigate' }, { complete: 'connect' }, { completeLevel: true }, { endEpisode: 'complete' }],
      points: { corridor: [2, 4.4], desk: [3, 1.8], library: [-8, 1.6], teachers: [8, 1.6], book: [0, -2.6] },
    },
  ],

  stages: ['gate', 'class', 'recess', 'missing'],

  objectives: {
    meet_guru: {}, play_ularnaga: {}, go_class: {}, take_seat: {}, check_book: {}, play_abc: {}, recess: {}, play_bentengan: {},
    investigate: { counter: 'clues', target: 4 }, connect: {},
  },
  counters: { clues: ['clue_desk', 'clue_notebook', 'clue_photo', 'clue_teacher'] },
  onCounter: {
    clues: [{ when: ['clue_desk', 'clue_notebook', 'clue_photo', 'clue_teacher'], do: [{ complete: 'investigate' }, { narrate: 'connect_hint' }, { objective: 'connect' }, { save: true }] }],
  },

  items: { es_teh: { icon: 'snack' }, chalk: { icon: 'tile' } },
  anomalies: [],

  speakers: {
    guru: 'characters.buGuru', kantin: 'characters.ibuKantin', dimas: 'characters.dimas', putri: 'characters.putri', bayu: 'characters.bayu',
    sari: 'characters.sari', raka: 'characters.raka', tono: 'characters.tono', wulan: 'characters.wulan', player: 'characters.player', system: '',
  },

  npcs: [
    // ── L1 / L3: the school yard
    { id: 'guru_gate', character: 'buGuru', world: 'school', levels: ['l1'], position: [2.2, 0, 13.6], facing: PI * 0.85, pose: 'stand', handsBehind: true,
      interact: [
        { when: ['!met_guru'], do: [{ say: 'guru_gate' }, { flag: 'met_guru' }, { complete: 'meet_guru' }, { objective: 'play_ularnaga' }, { save: true }] },
        { do: [{ say: 'guru_gate_idle' }] },
      ] },
    kid('putri_y', 'putri', SD_UNIFORM_GIRL, -1.6, 9.8, 0.4, { levels: ['l1', 'l3'],
      interact: [
        { when: ['!met_guru'], do: [{ say: 'putri_early' }] },
        { when: ['!ular_done'], do: [{ say: 'putri_ular' }, { minigame: 'ularnaga', win: UN_WIN, lose: UN_LOSE }] },
        { do: [{ say: 'putri_idle' }] },
      ] }),
    kid('dimas_y', 'dimas', SD_UNIFORM, 1.8, 10.2, -0.5, { levels: ['l1', 'l3'],
      interact: [
        { when: ['!ular_done'], do: [{ say: 'dimas_ular' }] },
        { when: ['!bt_done'], do: [{ say: 'dimas_bt' }, { minigame: 'bentengan', win: BT_WIN, lose: BT_LOSE }] },
        { do: [{ say: 'dimas_idle' }] },
      ] }),
    kid('bayu_y', 'bayu', SD_UNIFORM, -8.6, 2.2, 0.6, { levels: ['l1', 'l3'], interact: [{ do: [{ say: 'bayu_idle' }] }] }),
    kid('sari_y', 'sari', SD_UNIFORM_GIRL, 7.8, 2.4, -0.4, { levels: ['l1', 'l3'], behavior: 'wander', wanderRadius: 1.4, interact: [{ do: [{ say: 'sari_idle' }] }] }),
    kid('raka_y', 'raka', SD_UNIFORM, -4.4, 12.6, 2.4, { levels: ['l1', 'l3'], interact: [{ do: [{ say: 'raka_idle' }] }] }),
    kid('tono_y', 'tono', {}, 9.6, 11.6, -2.2, { levels: ['l1', 'l3'], behavior: 'wander', wanderRadius: 1.6, interact: [{ do: [{ say: 'tono_idle' }] }] }),
    kid('wulan_y', 'wulan', {}, -9.8, 11.2, 1.8, { levels: ['l1', 'l3'], interact: [{ do: [{ say: 'wulan_idle' }] }] }),
    { id: 'kantin', character: 'ibuKantin', world: 'school', position: [16.2, 0, 0], facing: -PI / 2, pose: 'stand',
      interact: [
        { when: ['!bt_done', '!abc_done'], do: [{ say: 'kantin_closed' }] },
        { when: ['!item:es_teh'], do: [{ say: 'kantin_buy' }, { give: 'es_teh' }, { sfx: 'pickup' }] },
        { do: [{ say: 'kantin_idle' }] },
      ] },
    { id: 'guru_yard', character: 'buGuru', world: 'school', levels: ['l3'], position: [-2.6, 0, -2.6], facing: 0.4, pose: 'stand', handsBehind: true,
      interact: [{ do: [{ say: 'guru_recess' }] }] },

    // ── L2: the class, full
    { id: 'guru_class', character: 'buGuru', world: 'classroom', levels: ['l2'], position: [0.9, 0, -4.1], facing: 0, pose: 'stand',
      interact: [
        { when: ['!absen_done'], do: [{ say: 'guru_sit' }] },
        { when: ['!saw_book'], do: [{ say: 'guru_book_hint' }] },
        { when: ['!abc_done'], do: [{ say: 'guru_abc' }, { minigame: 'abc', win: ABC_WIN, lose: ABC_LOSE }] },
        { do: [{ say: 'guru_class_idle' }] },
      ] },
    kid('dimas_c', 'dimas', SD_UNIFORM, 0, 0.0 + 0.6, PI, { levels: ['l2'], pose: 'sit', interact: [{ do: [{ say: 'dimas_class' }] }] }),
    kid('putri_c', 'putri', SD_UNIFORM_GIRL, -3, -1.4, PI, { levels: ['l2'], pose: 'sit', interact: [{ do: [{ say: 'putri_class' }] }] }),
    kid('bayu_c', 'bayu', SD_UNIFORM, 3, -1.4, PI, { levels: ['l2'], pose: 'sit', interact: [{ do: [{ say: 'bayu_class' }] }] }),
    kid('wulan_c', 'wulan', {}, 0, 2.7, PI, { levels: ['l2'], pose: 'sit', interact: [{ do: [{ say: 'wulan_class' }] }] }),
    kid('tono_c', 'tono', {}, -3, 0.0, PI, { levels: ['l2'], pose: 'sit', interact: [{ do: [{ say: 'tono_class' }] }] }),
    kid('raka_c', 'raka', SD_UNIFORM, 3, 2.7, PI, { levels: ['l2'], pose: 'sit', interact: [{ do: [{ say: 'raka_class' }] }] }),

    // ── L4: dusk, only Bu Guru remains in the teachers' room
    { id: 'guru_late', character: 'buGuru', world: 'classroom', levels: ['l4'], position: [7.2, 0, -1.2], facing: PI, pose: 'sit',
      interact: [
        { when: ['!clue_teacher'], do: [{ say: 'guru_forget' }, { flag: 'clue_teacher' }, { counter: 'clues' }, { save: true }] },
        { do: [{ say: 'guru_late_idle' }] },
      ] },
  ],

  interactables: [
    { id: 'notice', world: 'school', prompt: 'read', radius: 1.8, interact: [{ do: [{ document: 'notice' }] }] },
    { id: 'flag', world: 'school', prompt: 'look', radius: 1.8, interact: [{ do: [{ note: 'flag' }] }] },
    { id: 'canteen', world: 'school', prompt: 'look', radius: 2.0, interact: [{ do: [{ note: 'canteen' }] }] },
    { id: 'my_desk', world: 'classroom', prompt: 'sit', radius: 1.4,
      interact: [
        { when: ['!absen_done'], do: [{ say: 'absen' }, { flag: 'absen_done' }, { complete: 'take_seat' }, { objective: 'check_book' }, { save: true }] },
        { do: [{ note: 'my_desk' }] },
      ] },
    { id: 'attendance', world: 'classroom', prompt: 'read', radius: 1.5,
      interact: [
        { when: ['!absen_done'], do: [{ note: 'book_wait' }] },
        { when: ['!saw_book'], do: [{ document: 'attendance' }, { memory: 'm_attendance' }, { flag: 'saw_book' }, { complete: 'check_book' }, { say: 'guru_book' }, { objective: 'play_abc' }, { save: true }] },
        { when: ['clue_desk', 'clue_notebook', 'clue_photo', 'clue_teacher', '!evidence_done'], do: [{ puzzle: 'evidence' }] },
        { when: ['bt_done'], do: [{ document: 'attendance2' }] },
        { do: [{ document: 'attendance' }] },
      ] },
    { id: 'empty_desk', world: 'classroom', prompt: 'look', radius: 1.4,
      interact: [
        { when: ['bt_done', '!clue_desk'], do: [{ document: 'desk' }, { flag: 'clue_desk' }, { counter: 'clues' }, { save: true }] },
        { do: [{ note: 'empty_desk' }] },
      ] },
    { id: 'library_shelf', world: 'classroom', prompt: 'look', radius: 1.6,
      interact: [
        { when: ['bt_done', '!clue_notebook'], do: [{ document: 'notebook' }, { memory: 'm_notebook' }, { flag: 'clue_notebook' }, { counter: 'clues' }, { save: true }] },
        { do: [{ note: 'shelf' }] },
      ] },
    { id: 'class_photo', world: 'classroom', prompt: 'look', radius: 1.8,
      interact: [
        { when: ['bt_done', '!clue_photo'], do: [{ document: 'class_photo' }, { memory: 'm_classphoto' }, { flag: 'clue_photo' }, { counter: 'clues' }, { save: true }] },
        { do: [{ note: 'class_photo' }] },
      ] },
  ],

  puzzles: {
    evidence: {
      kind: 'quiz',
      art: { attendance: 'attendance', notebook: 'notebook', photo: 'photo_class', desk: 'marks', teacher: 'eye', n14: 'attendance', n7: 'file', b: 'notebook', d: 'notebook', window: 'marks', door: 'marks' },
      questions: [
        { id: 'q1', options: ['attendance', 'photo', 'teacher'], answer: 'attendance' },
        { id: 'q2', options: ['n7', 'n14'], answer: 'n14' },
        { id: 'q3', options: ['b', 'd'], answer: 'b' },
        { id: 'q4', options: ['window', 'desk', 'door'], answer: 'desk' },
        { id: 'q5', options: ['teacher', 'photo', 'notebook'], answer: 'photo' },
      ],
      onComplete: [{ flag: 'evidence_done' }, { narrate: 'reveal' }, { complete: 'connect' }, { completeLevel: true }, { save: true }, { endEpisode: 'complete' }],
    },
  },
  world: {},
  markings: [],
  endings: { complete: {} },
  levelFlags: { l1: 'ular_done', l2: 'abc_done', l3: 'bt_done' },
};
