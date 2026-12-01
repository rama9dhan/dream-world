// ─────────────────────────────────────────────────────────────
// EPISODE 05 — THE NEVERENDING FESTIVAL (Pasar Malam Tanpa Akhir)
// A pasar malam that never closes. Visitors know you; nobody remembers when
// the festival began. L1 tokens + map + booths · L2 three booth games ·
// L3 fishing pond · L4 Midnight Show: bedug competition + clues + the last
// festival puzzle → the announcement.
// Text: gameplay.ep05.* / dialogue.ep05.*
// ─────────────────────────────────────────────────────────────
const PI = Math.PI;

const stalls = [
  [-5.2, 14, PI / 2, 'sign_sate', '#e2574c'], [-5.2, 8.5, PI / 2, 'sign_kerak', '#f2c33d'], [-5.2, 3, PI / 2, 'sign_toys', '#4a90d9'],
  [5.2, 14, -PI / 2, 'sign_arum', '#ff8fa3'], [5.2, 8.5, -PI / 2, 'sign_bakso', '#3f8f7a'], [5.2, 3, -PI / 2, 'sign_es', '#c8a8ff'],
  [-5.2, -4, PI / 2, 'sign_martabak', '#d6a94a'], [5.2, -4, -PI / 2, 'sign_jagung', '#5fb36a'],
];

export const FESTIVAL_LAYOUT = {
  sky: 'night', bg: '#1b2240', shade: '#6f7fb0', shadowExtent: 26,
  fog: ['#1b2240', 22, 60],
  light: {
    hemi: ['#b9c4ff', '#3a3046', 0.85], sun: ['#c7d2ff', 0.7, [-12, 20, 8]], fill: ['#ff9fb8', 0.35],
    points: [[0, 3.5, 12, '#ffcf86', 7, 12], [0, 3.5, 2, '#ffcf86', 7, 12], [0, 4.5, -12, '#ff8fa3', 8, 14], [-11, 3.5, 1, '#9be3ff', 6, 10], [12, 3.5, 2, '#ffd36b', 6, 10], [12, 4, -8, '#ff8fa3', 6, 12], [-12, 4, -12, '#9be3ff', 6, 12], [13, 5, 14, '#ffd36b', 6, 14]],
  },
  ground: [{ size: [60, 60], tex: 'dirt', color: '#7a6a58', y: -0.01 }, { size: [5, 40], pos: [0, 2], tex: 'paving' }],
  bounds: [-21, 21, -20, 22],
  booths: { ringtoss: { pos: [-13.4, 8], rot: PI / 2 }, target: { pos: [-13.4, 1], rot: PI / 2 }, balloon: { pos: [-13.4, -6], rot: PI / 2 } },
  pond: { pos: [12, 2], r: 2.2 },
  bedug: { pos: [0, -16.6], y: 1.0 },
  lines: [
    [-5, 3.2, 18, 5, 3.2, 18], [-5, 3.2, 11, 5, 3.2, 11], [-5, 3.2, 5, 5, 3.2, 5], [-5, 3.2, -1, 5, 3.2, -1], [-5, 3.2, -8, 5, 3.2, -8],
    [-12, 3.4, 10, -12, 3.4, -9], [12, 3.4, 6, 12, 3.4, -3], [-5, 3.2, -8, -12, 3.4, -9], [5, 3.2, -8, 12, 3.4, -3],
  ],
  props: [
    { type: 'gateArch', pos: [0, 20.2], opts: { text: 'sign_gate', w: 5.2 } },
    { type: 'ticketBooth', pos: [4.6, 18.4], rot: -PI / 2, entity: 'loket', anchor: [3.8, 1.4, 18.4], opts: { sign: 'sign_loket' } },
    { type: 'sign', pos: [-2.8, 17.6], rot: 0.15, entity: 'poster_board', anchor: [-2.8, 1.5, 17.9], opts: { text: 'sign_lost', w: 1.2, h: 1.0, y: 1.1, bg: '#fff3c4', px: 34 } },
    { type: 'sign', pos: [2.8, 16.6], rot: -0.15, entity: 'map', anchor: [2.8, 1.5, 16.9], opts: { text: 'sign_map', w: 1.4, h: 0.9, y: 1.1, px: 36 } },
    ...stalls.map(([x, z, r, sign, color], i) => ({ type: 'stall', pos: [x, z], rot: r, opts: { sign, color, seed: i + 2 } })),
    { type: 'booth', pos: [-13.4, 8], rot: PI / 2, entity: 'booth_ring', anchor: [-11.9, 1.3, 8], opts: { kind: 'ring', sign: 'sign_ring', color: '#e2574c' } },
    { type: 'booth', pos: [-13.4, 1], rot: PI / 2, entity: 'booth_target', anchor: [-11.9, 1.3, 1], opts: { kind: 'target', sign: 'sign_target', color: '#4a90d9' } },
    { type: 'booth', pos: [-13.4, -6], rot: PI / 2, entity: 'booth_balloon', anchor: [-11.9, 1.3, -6], opts: { kind: 'balloon', sign: 'sign_balloon', color: '#f2c33d' } },
    { type: 'pond', pos: [12, 2], entity: 'pond', anchor: [12, 1.0, 4.8], opts: { r: 2.2 } },
    { type: 'sign', pos: [9.2, 4.6], rot: -0.4, opts: { text: 'sign_pond', w: 1.4, h: 0.45, y: 1.4 } },
    { type: 'carousel', pos: [12.5, -9] },
    { type: 'koraKora', pos: [-12, -14.5] },
    { type: 'ferrisWheel', pos: [14.5, 15.5], rot: -PI / 4 },
    { type: 'stage', pos: [0, -15], entity: 'stage', anchor: [0, 1.4, -13.6], opts: { sign: 'sign_stage', w: 8 } },
    { type: 'loudspeaker', pos: [-4.8, -12.6] }, { type: 'loudspeaker', pos: [4.8, -12.6] },
    { type: 'balloons', pos: [6.4, 11.2], entity: 'balloon_cart', anchor: [6.4, 1.2, 11.2] },
    { type: 'bench', pos: [-2.6, -10.4], rot: 0 }, { type: 'bench', pos: [2.6, -10.4], rot: 0 },
    { type: 'bench', pos: [8.6, 7.6], rot: -PI / 2 },
    { type: 'lampPost', pos: [-2.8, 11.2] }, { type: 'lampPost', pos: [2.8, 5.8] }, { type: 'lampPost', pos: [-2.8, -1.2] },
    { type: 'tokenProp', pos: [-3.0, 15.4], entity: 'token_1', anchor: [-3.0, 1.0, 15.4] },
    { type: 'tokenProp', pos: [8.4, 9.4], entity: 'token_2', anchor: [8.4, 1.0, 9.4] },
    { type: 'tokenProp', pos: [-9.2, 12.4], entity: 'token_3', anchor: [-9.2, 1.0, 12.4] },
    { type: 'tokenProp', pos: [8.8, -3.4], entity: 'token_4', anchor: [8.8, 1.0, -3.4] },
    { type: 'tokenProp', pos: [-8.6, -10.2], entity: 'token_5', anchor: [-8.6, 1.0, -10.2] },
    { type: 'sandals', pos: [-3.4, -12.2], rot: 0.6, entity: 'clue_sandal', anchor: [-3.4, 0.4, -12.2] },
    { type: 'lantern', pos: [6.6, 2.6, -13.2], entity: 'clue_lantern', anchor: [6.6, 1.6, -13.2] },
    { type: 'smallBook', pos: [-6.4, 0.95, -4], entity: 'clue_ticket', anchor: [-6.4, 1.1, -4] },
    { type: 'bush', pos: [-19, 18], opts: { s: 1.4 } }, { type: 'bush', pos: [19, -18], opts: { s: 1.4 } },
    { type: 'palm', pos: [-18.6, 6], opts: { decor: true } }, { type: 'palm', pos: [18.6, -2], opts: { decor: true } },
  ],
};

const wander = (id, char, x, z, extra = {}) => ({ id, character: char, world: 'festival', position: [x, 0, z], facing: Math.random() * 6, pose: 'stand', behavior: 'wander', wanderRadius: 2, ...extra });

const RING_WIN = [{ flag: 'ring_won' }, { say: 'booth_win' }, { counter: 'booths' }, { save: true }];
const TARGET_WIN = [{ flag: 'target_won' }, { say: 'booth_win' }, { counter: 'booths' }, { save: true }];
const BALLOON_WIN = [{ flag: 'balloon_won' }, { say: 'booth_win' }, { counter: 'booths' }, { save: true }];
const LOSE = [{ say: 'booth_lose' }];
const FISH_WIN = [{ say: 'fish_win' }, { complete: 'fishing' }, { completeLevel: true }, { objective: 'go_stage' }, { save: true }, { nextLevel: true }];
const FISH_LOSE = [{ say: 'fish_lose' }];
const BEDUG_WIN = [{ say: 'bedug_win' }, { flag: 'bedug_won' }, { complete: 'bedug' }, { objective: 'clues' }, { save: true }];
const BEDUG_LOSE = [{ say: 'bedug_lose' }];
const TOK = ['tok1', 'tok2', 'tok3', 'tok4', 'tok5'];
const L1F = ['got_map', ...TOK, 'booths_open'];
const L2F = [...L1F, 'ring_won', 'target_won', 'balloon_won'];

export const EPISODE_05 = {
  id: 'ep05',
  number: 5,
  thumb: 'festival',
  accent: '#ff8fa3',
  requires: { episode: 'ep04', level: 'l4' },

  worlds: {
    festival: { type: 'scene', name: 'gameplay.ep05.places.festival', layout: FESTIVAL_LAYOUT, ambience: 'festival', menuCam: { center: [3, 4, 19], radius: 3, look: [0, 3, 0] } },
  },

  levels: [
    {
      id: 'l1', world: 'festival', thumb: 'festival',
      spawn: { pos: [0, 21.2], facing: PI },
      start: [{ message: 'intro' }, { stage: 'gate' }, { objective: 'get_map' }, { save: true }],
      devComplete: L1F.map((f) => ({ flag: f })).concat([{ memory: 'm_token' }, { complete: 'get_map' }, { complete: 'tokens' }, { complete: 'open_booths' }, { completeLevel: true }]),
      points: { gate: [0, 19], map: [2.8, 15.6], booths: [-11, 1], pond: [12, 6], stage: [0, -12] },
    },
    {
      id: 'l2', world: 'festival', thumb: 'booths', activities: ['ringtoss', 'target', 'balloon'],
      spawn: { pos: [-9.6, 1], facing: -PI / 2 },
      preset: { flags: L1F, done: ['get_map', 'tokens', 'open_booths'], stage: 'booths', memories: ['m_token'] },
      start: [{ stage: 'booths' }, { objective: 'booths' }, { save: true }],
      devComplete: [{ flag: 'ring_won' }, { flag: 'target_won' }, { flag: 'balloon_won' }, { complete: 'booths' }, { completeLevel: true }],
      points: { ring: [-11, 8], target: [-11, 1], balloon: [-11, -6] },
    },
    {
      id: 'l3', world: 'festival', thumb: 'pond', minigame: 'fishing',
      spawn: { pos: [9, 6], facing: PI * 0.75 },
      preset: { flags: L2F, done: ['get_map', 'tokens', 'open_booths', 'booths'], stage: 'pond', memories: ['m_token'] },
      start: [{ stage: 'pond' }, { objective: 'fishing' }, { save: true }],
      devComplete: [{ complete: 'fishing' }, { completeLevel: true }],
      points: { pond: [12, 5.2] },
    },
    {
      id: 'l4', world: 'festival', thumb: 'stage', minigame: 'bedug',
      spawn: { pos: [0, -8], facing: PI },
      preset: { flags: [...L2F, 'fish_done'], done: ['get_map', 'tokens', 'open_booths', 'booths', 'fishing'], stage: 'midnight', memories: ['m_token'] },
      start: [{ stage: 'midnight' }, { narrate: 'midnight' }, { objective: 'go_stage' }, { save: true }],
      devComplete: [{ flag: 'bedug_won' }, { flag: 'clue_sandal' }, { flag: 'clue_lantern' }, { flag: 'clue_ticket' }, { flag: 'night_done' }, { memory: 'm_announcement' }, { completeLevel: true }, { endEpisode: 'complete' }],
      points: { stage: [0, -12.4], sandal: [-3.4, -11.4], lantern: [6.6, -12.4], stall: [-4.4, -4] },
    },
  ],

  stages: ['gate', 'booths', 'pond', 'midnight'],

  objectives: {
    get_map: {}, tokens: { counter: 'tokens', target: 5 }, open_booths: {},
    booths: { counter: 'booths', target: 3 }, fishing: {}, go_stage: {}, bedug: {}, clues: { counter: 'clues', target: 3 }, night: {},
  },
  counters: { tokens: TOK, booths: ['ring_won', 'target_won', 'balloon_won'], clues: ['clue_sandal', 'clue_lantern', 'clue_ticket'] },
  onCounter: {
    tokens: [{ when: TOK, do: [{ complete: 'tokens' }, { memory: 'm_token' }, { objective: 'open_booths' }, { save: true }] }],
    booths: [{ when: ['ring_won', 'target_won', 'balloon_won'], do: [{ complete: 'booths' }, { say: 'booths_done' }, { completeLevel: true }, { objective: 'fishing' }, { save: true }, { nextLevel: true }] }],
    clues: [{ when: ['clue_sandal', 'clue_lantern', 'clue_ticket'], do: [{ complete: 'clues' }, { objective: 'night' }, { puzzle: 'night' }] }],
  },

  items: { map: { icon: 'note' }, tokens: { icon: 'tile' }, trophy: { icon: 'star' } },
  anomalies: [],
  speakers: {
    mc: 'characters.mc', sate: 'characters.pakSate', balon: 'characters.mbakBalon', mbah: 'characters.mbah', jaga: 'characters.pakRT',
    dimas: 'characters.dimas', putri: 'characters.putri', bayu: 'characters.bayu', sari: 'characters.sari', raka: 'characters.raka', player: 'characters.player', system: '',
  },

  npcs: [
    { id: 'sate', character: 'pakSate', world: 'festival', position: [-6.3, 0, 14], facing: PI / 2, pose: 'stand', interact: [{ when: ['!sate1'], do: [{ say: 'sate_hi' }, { flag: 'sate1' }] }, { do: [{ say: 'sate_idle' }] }] },
    { id: 'balon', character: 'mbakBalon', world: 'festival', position: [7.2, 0, 11.6], facing: -PI / 2, pose: 'stand', interact: [{ do: [{ say: 'balon_hi' }] }] },
    { id: 'jaga', character: 'pakRT', world: 'festival', position: [-10.6, 0, 4.6], facing: -PI / 2, pose: 'stand',
      interact: [
        { when: ['!got_map'], do: [{ say: 'jaga_map' }] },
        { when: ['!tok1'], do: [{ say: 'jaga_tokens' }] },
        { when: ['tok1', 'tok2', 'tok3', 'tok4', 'tok5', '!booths_open'], do: [{ say: 'jaga_open' }, { flag: 'booths_open' }, { complete: 'open_booths' }, { completeLevel: true }, { objective: 'booths' }, { save: true }, { nextLevel: true }] },
        { when: ['!booths_open'], do: [{ say: 'jaga_tokens' }] },
        { do: [{ say: 'jaga_idle' }] },
      ] },
    { id: 'pancing', character: 'raka', world: 'festival', position: [9.6, 0, 0.4], facing: PI / 2, pose: 'stand',
      interact: [{ when: ['ring_won', 'target_won', 'balloon_won', '!fish_done'], do: [{ say: 'pancing_hi' }, { minigame: 'fishing', win: FISH_WIN, lose: FISH_LOSE }] }, { when: ['!booths_open'], do: [{ say: 'pancing_closed' }] }, { do: [{ say: 'pancing_idle' }] }] },
    { id: 'mc', character: 'mc', world: 'festival', position: [1.6, 1.0, -14.4], facing: 0, pose: 'stand',
      interact: [
        { when: ['!fish_done'], do: [{ say: 'mc_wait' }] },
        { when: ['!bedug_won'], do: [{ say: 'mc_bedug' }, { minigame: 'bedug', win: BEDUG_WIN, lose: BEDUG_LOSE }] },
        { when: ['!night_done'], do: [{ say: 'mc_clues' }] },
        { do: [{ say: 'mc_idle' }] },
      ] },
    { id: 'mbah_f', character: 'mbah', world: 'festival', levels: ['l4'], position: [-5.6, 0, -11.6], facing: 0.6, pose: 'stand', handsBehind: true,
      interact: [{ when: ['!night_done'], do: [{ say: 'mbah_search' }] }, { do: [{ say: 'mbah_found' }] }] },
    wander('dimas_f', 'dimas', -2, 9.6), wander('putri_f', 'putri', 2.2, 6.4), wander('bayu_f', 'bayu', -1.6, 0.4),
    wander('sari_f', 'sari', 2.0, -2.6, { behavior: 'phone' }), wander('tono_f', 'tono', 9, -6), wander('wulan_f', 'wulan', -8, 6),
    wander('yudi_f', 'yudi', 1.6, 12.8), wander('lina_f', 'lina', -9.2, -2.4),
  ].map((n) => ({ interact: [{ do: [{ say: `${n.id}_idle` }] }], ...n })),

  interactables: [
    { id: 'map', world: 'festival', prompt: 'read', radius: 1.8,
      interact: [{ when: ['!got_map'], do: [{ document: 'map' }, { give: 'map' }, { flag: 'got_map' }, { complete: 'get_map' }, { objective: 'tokens' }, { save: true }] }, { do: [{ document: 'map' }] }] },
    { id: 'poster_board', world: 'festival', prompt: 'read', radius: 1.8,
      interact: [{ when: ['!poster'], do: [{ document: 'poster' }, { memory: 'm_fest_photo' }, { flag: 'poster' }] }, { do: [{ document: 'poster' }] }] },
    { id: 'loket', world: 'festival', prompt: 'look', radius: 1.8, interact: [{ do: [{ note: 'loket' }] }] },
    ...[1, 2, 3, 4, 5].map((i) => ({ id: `token_${i}`, world: 'festival', prompt: 'take', radius: 1.3, visibleWhen: [`!tok${i}`], interact: [{ do: [{ flag: `tok${i}` }, { sfx: 'pickup' }, { counter: 'tokens' }, { save: true }] }] })),
    { id: 'booth_ring', world: 'festival', prompt: 'play', radius: 2.0, interact: [{ when: ['!booths_open'], do: [{ note: 'booth_closed' }] }, { do: [{ minigame: 'ringtoss', win: RING_WIN, lose: LOSE }] }] },
    { id: 'booth_target', world: 'festival', prompt: 'play', radius: 2.0, interact: [{ when: ['!booths_open'], do: [{ note: 'booth_closed' }] }, { do: [{ minigame: 'target', win: TARGET_WIN, lose: LOSE }] }] },
    { id: 'booth_balloon', world: 'festival', prompt: 'play', radius: 2.0, interact: [{ when: ['!booths_open'], do: [{ note: 'booth_closed' }] }, { do: [{ minigame: 'balloon', win: BALLOON_WIN, lose: LOSE }] }] },
    { id: 'pond', world: 'festival', prompt: 'play', radius: 2.0, interact: [{ when: ['ring_won', 'target_won', 'balloon_won', '!fish_done'], do: [{ minigame: 'fishing', win: FISH_WIN, lose: FISH_LOSE }] }, { do: [{ note: 'pond' }] }] },
    { id: 'stage', world: 'festival', prompt: 'look', radius: 2.4, interact: [{ when: ['fish_done', '!bedug_won'], do: [{ say: 'mc_bedug' }, { minigame: 'bedug', win: BEDUG_WIN, lose: BEDUG_LOSE }] }, { do: [{ note: 'stage' }] }] },
    { id: 'balloon_cart', world: 'festival', prompt: 'look', radius: 1.6, interact: [{ do: [{ note: 'balloon_cart' }] }] },
    { id: 'clue_sandal', world: 'festival', prompt: 'look', radius: 1.3, interact: [{ when: ['bedug_won', '!clue_sandal'], do: [{ document: 'clue_sandal' }, { flag: 'clue_sandal' }, { counter: 'clues' }, { save: true }] }, { do: [{ note: 'sandal' }] }] },
    { id: 'clue_lantern', world: 'festival', prompt: 'look', radius: 2.2, interact: [{ when: ['bedug_won', '!clue_lantern'], do: [{ document: 'clue_lantern' }, { flag: 'clue_lantern' }, { counter: 'clues' }, { save: true }] }, { do: [{ note: 'lantern' }] }] },
    { id: 'clue_ticket', world: 'festival', prompt: 'look', radius: 1.4, interact: [{ when: ['bedug_won', '!clue_ticket'], do: [{ document: 'clue_ticket' }, { flag: 'clue_ticket' }, { counter: 'clues' }, { save: true }] }, { do: [{ note: 'ticket' }] }] },
  ],

  puzzles: {
    night: {
      kind: 'order', seed: 17,
      items: [{ id: 'n1', art: 'photo_mbah' }, { id: 'n2', art: 'token' }, { id: 'n3', art: 'photo_fest' }, { id: 'n4', art: 'eye' }, { id: 'n5', art: 'mic' }],
      order: ['n1', 'n2', 'n3', 'n4', 'n5'],
      onComplete: [{ flag: 'night_done' }, { complete: 'night' }, { say: 'announcement' }, { memory: 'm_announcement' }, { say: 'mbah_found' }, { completeLevel: true }, { save: true }, { endEpisode: 'complete' }],
    },
  },
  world: {},
  markings: [],
  endings: { complete: {} },
  levelFlags: { l3: 'fish_done' },
};
