// ─────────────────────────────────────────────────────────────
// EPISODE 04 — THE HOUSE THAT REMEMBERS (Rumah yang Mengingat)
// Mbah Sum's old house at night. Rooms rearrange their memories when you
// come back to them. Every level is built around real puzzles:
//  L1 hidden key + door + first photo + anomalies
//  L2 furniture reconstruction (match to an old photo) → hidden compartment → radio tape
//  L3 drawers + letters + sound recognition → memory of mornings here
//  L4 collect photos → match to places → timeline → code box → family document
// Text: gameplay.ep04.* / dialogue.ep04.*
// ─────────────────────────────────────────────────────────────
const PI = Math.PI;

export const HOUSE_LAYOUT = {
  bg: '#141a2a', shade: '#8a96b0', roomHeight: 3.0, shadowExtent: 16,
  fog: ['#141a2a', 14, 34],
  light: { hemi: ['#f3e6cf', '#4a5266', 0.9], sun: ['#9fb6e0', 0.8, [-10, 14, 12]], fill: ['#ffcf86', 0.25], points: [[0, 2.6, 8.2, '#ffcf86', 3, 6]] },
  ground: [{ size: [40, 30], pos: [0, 4], tex: 'grass', color: '#7f9a86', y: -0.01 }, { size: [10, 3.6], pos: [0, 7.8], tex: 'tiles', color: '#c98f6a' }],
  bounds: [-6.5, 7.5, -12.6, 10.4],
  rooms: [
    // ruang tamu (living room) — the front door is a prop placed in the south doorway
    { pos: [0, 2], size: [8, 8], h: 3.0, wall: '#e7d9b6', floor: 'tiles', windows: [{ side: 's', at: -2.6 }, { side: 's', at: 2.6 }, { side: 'e', at: 0 }], doors: [{ side: 's', at: 0 }, { side: 'n', at: -2 }, { side: 'n', at: 2.6 }], lampColor: '#ffcf86', lampI: 5 },
    // lorong (corridor)
    { pos: [0.5, -3.5], size: [11, 2.2], h: 3.0, wall: '#ddd0b0', floor: 'wood', open: ['s'], lampColor: '#ffcf86', lampI: 3 },
    // kamar (bedroom)
    { pos: [-2.5, -8.6], size: [5, 6.8], h: 3.0, wall: '#d9c9d0', floor: 'wood', windows: [{ side: 'w', at: 0 }], doors: [{ side: 's', at: 0.5 }], lampColor: '#ffd9a0', lampI: 4 },
    // dapur (kitchen)
    { pos: [3.2, -8.6], size: [6.4, 6.8], h: 3.0, wall: '#d6e0d0', floor: 'checker', windows: [{ side: 'e', at: 0 }], doors: [{ side: 's', at: -0.6 }], lampColor: '#fff1d6', lampI: 4 },
  ],
  props: [
    // teras
    { type: 'door', pos: [0, 6], entity: 'front_door', anchor: [0, 1.3, 6.5] },
    { type: 'potPlant', pos: [-1.5, 6.7], entity: 'pot_a', anchor: [-1.5, 0.8, 6.9] },
    { type: 'potPlant', pos: [1.5, 6.7], entity: 'pot_b', anchor: [1.5, 0.8, 6.9], opts: { kind: 'banana' } },
    { type: 'potPlant', pos: [3.4, 7.2], entity: 'pot_c', anchor: [3.4, 0.8, 7.4] },
    { type: 'bench', pos: [-3.2, 7.4], rot: PI },
    { type: 'sandals', pos: [0.8, 7.0], rot: 0.3 },
    { type: 'lantern', pos: [0, 2.9, 7.2] },
    { type: 'bigTree', pos: [-5.6, 9.2] },
    { type: 'bush', pos: [5.6, 8.6], opts: { flowers: '#ff8fa3' } },
    // ruang tamu
    { type: 'rug', pos: [0, 2.6], opts: { w: 3.2, d: 2.2 } },
    { type: 'sofa', pos: [-2.6, 2.6], rot: PI / 2, opts: { color: '#6f8f7a' } },
    { type: 'sofa', pos: [0, 4.8], rot: PI, opts: { w: 1.2, color: '#6f8f7a' } },
    { type: 'coffeeTable', pos: [0, 2.6] },
    { type: 'bufet', pos: [0, -1.75], entity: 'bufet', anchor: [0, 1.2, -1.2] },
    { type: 'tv', pos: [3.3, 2.6], rot: -PI / 2 },
    { type: 'radio', pos: [-2.8, 0.85, -1.4], entity: 'radio', anchor: [-2.8, 1.1, -1.2] },
    { type: 'drawers', pos: [-2.8, -1.55], rot: 0 },
    { type: 'wallClock', pos: [2.4, 2.4, -1.94], entity: 'clock', anchor: [2.4, 1.8, -1.6] },
    { type: 'framedPhoto', pos: [-3.94, 3.6], rot: PI / 2, entity: 'first_photo', anchor: [-3.5, 1.7, 3.6], opts: { variant: 'house', blank: true } },
    { type: 'photoWall', pos: [3.94, 4.6], rot: -PI / 2, opts: { blank: [2] } },
    { type: 'plant', pos: [3.4, 5.4], scale: 1.0 },
    { type: 'photo', pos: [3.0, 0.5, -1.6], entity: 'photo_a', anchor: [3.0, 0.8, -1.4], generic: 'none' },
    // lorong
    { type: 'heightMarks', pos: [-0.2, -4.58], entity: 'height_marks', anchor: [-0.2, 1.2, -4.2] },
    { type: 'photo', pos: [5.4, 0.3, -3.5], entity: 'photo_b', anchor: [5.4, 0.7, -3.4], generic: 'none' },
    { type: 'potPlant', pos: [-4.6, -3.0] },
    // kamar
    { type: 'bed', pos: [-3.6, -10.2], rot: 0, opts: { color: '#d6a0a8' } },
    { type: 'wardrobe', pos: [-0.6, -11.6], rot: 0, entity: 'wardrobe', anchor: [-0.6, 1.4, -11.0] },
    { type: 'drawers', pos: [-4.5, -7.0], rot: PI / 2, entity: 'drawer_a', anchor: [-4.0, 1.0, -7.0] },
    { type: 'drawers', pos: [-1.0, -6.2], rot: PI, entity: 'drawer_b', anchor: [-1.0, 1.0, -6.7] },
    { type: 'smallBook', pos: [-2.0, 0.6, -10.6], entity: 'photo_c', anchor: [-2.0, 0.9, -10.4], opts: { color: '#d6a94a' } },
    { type: 'framedPhoto', pos: [-4.94, -9.0], rot: PI / 2, opts: { variant: 'kid', blank: true, y: 1.8 } },
    // dapur
    { type: 'stove', pos: [3.0, -11.6], rot: 0, entity: 'stove', anchor: [3.0, 1.2, -11.0] },
    { type: 'diningTable', pos: [3.4, -8.4] },
    { type: 'stool', pos: [2.4, -7.6] }, { type: 'stool', pos: [4.4, -7.6] }, { type: 'stool', pos: [3.4, -9.4] },
    { type: 'gallon', pos: [6.0, -11.4] },
    { type: 'cupboard', pos: [6.0, -6.4], rot: -PI / 2, entity: 'photo_d', anchor: [5.5, 1.3, -6.4], opts: { color: '#9a6a42' } },
    { type: 'kettleProp', pos: [3.6, 0.9, -11.6] },
    { type: 'codeBox', pos: [3.4, 0.79, -8.4], entity: 'code_box', anchor: [3.4, 1.1, -8.4] },
  ],
};

const PRE1 = ['key_found', 'door_open', 'saw_photo', 'clock_seen', 'radio_seen'];
const PRE2 = [...PRE1, 'furniture_done', 'tape_found', 'tape_played'];
const PRE3 = [...PRE2, 'letter_found', 'sounds_done', 'marks_seen'];

export const EPISODE_04 = {
  id: 'ep04',
  number: 4,
  thumb: 'house',
  accent: '#d6a94a',
  requires: { episode: 'ep03', level: 'l4' },

  worlds: {
    house: { type: 'scene', name: 'gameplay.ep04.places.house', layout: HOUSE_LAYOUT, ambience: 'house', menuCam: { center: [3.2, 2.0, 9.5], radius: 1.5, look: [0, 1.4, 4] } },
  },

  levels: [
    {
      id: 'l1', world: 'house', thumb: 'house',
      spawn: { pos: [0, 9.2], facing: PI },
      start: [{ message: 'intro' }, { stage: 'door' }, { objective: 'find_key' }, { save: true }],
      devComplete: PRE1.map((f) => ({ flag: f })).concat([{ complete: 'find_key' }, { complete: 'open_door' }, { complete: 'explore_house' }, { completeLevel: true }]),
      points: { porch: [0, 8.6], living: [0, 3], clock: [2.4, 0], radio: [-2.4, 0], corridor: [0, -3.5] },
    },
    {
      id: 'l2', world: 'house', thumb: 'livingroom',
      spawn: { pos: [0, 4.4], facing: PI },
      preset: { flags: PRE1, done: ['find_key', 'open_door', 'explore_house'], stage: 'living' },
      start: [{ stage: 'living' }, { narrate: 'living_changed' }, { objective: 'rearrange' }, { save: true }],
      devComplete: [{ flag: 'furniture_done' }, { flag: 'tape_found' }, { flag: 'tape_played' }, { memory: 'm_tape' }, { complete: 'rearrange' }, { complete: 'compartment' }, { complete: 'play_tape' }, { completeLevel: true }],
      points: { living: [0, 3], bufet: [0, -0.8], radio: [-2.4, -0.4] },
    },
    {
      id: 'l3', world: 'house', thumb: 'bedroom',
      spawn: { pos: [-1.8, -5.4], facing: PI },
      preset: { flags: PRE2, done: ['find_key', 'open_door', 'explore_house', 'rearrange', 'compartment', 'play_tape'], stage: 'bedroom', memories: ['m_tape'] },
      start: [{ stage: 'bedroom' }, { narrate: 'bedroom_in' }, { objective: 'search_drawers' }, { save: true }],
      devComplete: [{ flag: 'letter_found' }, { memory: 'm_letter' }, { flag: 'sounds_done' }, { flag: 'marks_seen' }, { memory: 'm_heightmarks' }, { complete: 'search_drawers' }, { complete: 'sounds' }, { complete: 'marks' }, { completeLevel: true }],
      points: { bedroom: [-2.4, -8], wardrobe: [-0.6, -10.4], corridor: [0, -3.5], marks: [-0.2, -4] },
    },
    {
      id: 'l4', world: 'house', thumb: 'album',
      spawn: { pos: [0, -3.4], facing: 0 },
      preset: { flags: PRE3, done: ['find_key', 'open_door', 'explore_house', 'rearrange', 'compartment', 'play_tape', 'search_drawers', 'sounds', 'marks'], stage: 'album', memories: ['m_tape', 'm_letter', 'm_heightmarks'] },
      start: [{ stage: 'album' }, { narrate: 'album_in' }, { objective: 'collect_photos' }, { save: true }],
      devComplete: [{ flag: 'ph_a' }, { flag: 'ph_b' }, { flag: 'ph_c' }, { flag: 'ph_d' }, { flag: 'places_done' }, { flag: 'timeline_done' }, { flag: 'box_open' }, { memory: 'm_album' }, { completeLevel: true }, { endEpisode: 'complete' }],
      points: { living: [0, 3], corridor: [4, -3.5], bedroom: [-2.4, -9], kitchen: [3.4, -7] },
    },
  ],

  stages: ['door', 'living', 'bedroom', 'album'],

  objectives: {
    find_key: {}, open_door: {}, explore_house: { counter: 'explore', target: 3 },
    rearrange: {}, compartment: {}, play_tape: {},
    search_drawers: {}, sounds: {}, marks: {},
    collect_photos: { counter: 'photos', target: 4 }, match_places: {}, timeline: {}, open_box: {},
  },
  counters: { explore: ['saw_photo', 'clock_seen', 'radio_seen'], photos: ['ph_a', 'ph_b', 'ph_c', 'ph_d'] },
  onCounter: {
    explore: [{ when: ['saw_photo', 'clock_seen', 'radio_seen'], do: [{ complete: 'explore_house' }, { narrate: 'l1_end' }, { completeLevel: true }, { save: true }, { nextLevel: true }] }],
    photos: [{ when: ['ph_a', 'ph_b', 'ph_c', 'ph_d'], do: [{ complete: 'collect_photos' }, { objective: 'match_places' }, { puzzle: 'places' }] }],
  },

  items: { house_key: { icon: 'key' }, tape: { icon: 'tape' }, letter: { icon: 'note' }, photos: { icon: 'photo' } },
  anomalies: [],
  speakers: { mbah: 'characters.mbah', player: 'characters.player', radio: 'characters.radio', system: '' },

  npcs: [
    // a faint memory of Mbah, sitting on the porch bench in the last level
    { id: 'mbah_echo', character: 'mbah', world: 'house', levels: ['l4'], position: [-3.2, 0, 7.6], facing: PI, pose: 'sit',
      interact: [{ when: ['!box_open'], do: [{ say: 'mbah_echo' }] }, { do: [{ say: 'mbah_echo_end' }] }] },
  ],

  interactables: [
    // L1
    { id: 'pot_a', world: 'house', prompt: 'look', radius: 1.2, interact: [{ when: ['!key_found'], do: [{ note: 'pot_empty' }] }, { do: [{ note: 'pot_after' }] }] },
    { id: 'pot_b', world: 'house', prompt: 'look', radius: 1.2, interact: [{ when: ['!key_found'], do: [{ note: 'pot_empty2' }] }, { do: [{ note: 'pot_after' }] }] },
    { id: 'pot_c', world: 'house', prompt: 'look', radius: 1.2,
      interact: [{ when: ['!key_found'], do: [{ give: 'house_key' }, { flag: 'key_found' }, { sfx: 'pickup' }, { complete: 'find_key' }, { objective: 'open_door' }, { save: true }] }, { do: [{ note: 'pot_after' }] }] },
    { id: 'front_door', world: 'house', prompt: 'open', radius: 1.6, openWhen: ['door_open'],
      interact: [
        { when: ['!key_found'], do: [{ sfx: 'deny' }, { note: 'door_locked' }] },
        { when: ['!door_open'], do: [{ sfx: 'door' }, { flag: 'door_open' }, { complete: 'open_door' }, { objective: 'explore_house' }, { save: true }] },
        { do: [{ note: 'door_open' }] },
      ] },
    { id: 'first_photo', world: 'house', prompt: 'look', radius: 1.8,
      interact: [{ when: ['!saw_photo'], do: [{ document: 'first_photo' }, { flag: 'saw_photo' }, { counter: 'explore' }] }, { do: [{ document: 'first_photo' }] }] },
    { id: 'clock', world: 'house', prompt: 'look', radius: 2.2,
      interact: [{ when: ['!clock_seen'], do: [{ note: 'clock_back' }, { flag: 'clock_seen' }, { counter: 'explore' }] }, { do: [{ note: 'clock_stopped' }] }] },
    { id: 'radio', world: 'house', prompt: 'listen', radius: 1.6,
      interact: [
        { when: ['!radio_seen'], do: [{ sfx: 'radio' }, { say: 'radio_self' }, { flag: 'radio_seen' }, { counter: 'explore' }] },
        { when: ['tape_found', '!tape_played'], do: [{ sfx: 'radio' }, { say: 'tape' }, { memory: 'm_tape' }, { flag: 'tape_played' }, { complete: 'play_tape' }, { completeLevel: true }, { save: true }, { nextLevel: true }] },
        { do: [{ sfx: 'radio' }, { note: 'radio_idle' }] },
      ] },
    // L2
    { id: 'bufet', world: 'house', prompt: 'open', radius: 1.6,
      interact: [
        { when: ['door_open', '!furniture_done', 'radio_seen'], do: [{ puzzle: 'furniture' }] },
        { when: ['furniture_done', '!tape_found'], do: [{ sfx: 'door' }, { note: 'compartment' }, { give: 'tape' }, { flag: 'tape_found' }, { complete: 'compartment' }, { objective: 'play_tape' }, { save: true }] },
        { do: [{ note: 'bufet' }] },
      ] },
    // L3
    { id: 'drawer_a', world: 'house', prompt: 'open', radius: 1.3,
      interact: [{ when: ['tape_played', '!drawer_a'], do: [{ sfx: 'door' }, { note: 'drawer_a' }, { flag: 'drawer_a' }] }, { do: [{ note: 'drawer_a_after' }] }] },
    { id: 'drawer_b', world: 'house', prompt: 'open', radius: 1.3,
      interact: [{ when: ['tape_played', '!letter_found'], do: [{ sfx: 'door' }, { give: 'letter' }, { document: 'letter' }, { memory: 'm_letter' }, { flag: 'letter_found' }, { complete: 'search_drawers' }, { objective: 'sounds' }, { save: true }] }, { do: [{ note: 'drawer_b_after' }] }] },
    { id: 'wardrobe', world: 'house', prompt: 'open', radius: 1.5,
      interact: [
        { when: ['letter_found', '!sounds_done'], do: [{ puzzle: 'sounds' }] },
        { when: ['sounds_done', '!marks_seen'], do: [{ note: 'wardrobe_after' }] },
        { do: [{ note: 'wardrobe' }] },
      ] },
    { id: 'height_marks', world: 'house', prompt: 'look', radius: 1.5,
      interact: [
        { when: ['sounds_done', '!marks_seen'], do: [{ document: 'height_marks' }, { memory: 'm_heightmarks' }, { flag: 'marks_seen' }, { complete: 'marks' }, { narrate: 'l3_end' }, { completeLevel: true }, { save: true }, { nextLevel: true }] },
        { do: [{ document: 'height_marks' }] },
      ] },
    { id: 'stove', world: 'house', prompt: 'look', radius: 1.6, interact: [{ do: [{ note: 'stove' }] }] },
    // L4 — photographs scattered through the house
    { id: 'photo_a', world: 'house', prompt: 'take', radius: 1.4, visibleWhen: ['marks_seen', '!ph_a'], interact: [{ do: [{ flag: 'ph_a' }, { sfx: 'pickup' }, { note: 'photo_a' }, { counter: 'photos' }, { save: true }] }] },
    { id: 'photo_b', world: 'house', prompt: 'take', radius: 1.4, visibleWhen: ['marks_seen', '!ph_b'], interact: [{ do: [{ flag: 'ph_b' }, { sfx: 'pickup' }, { note: 'photo_b' }, { counter: 'photos' }, { save: true }] }] },
    { id: 'photo_c', world: 'house', prompt: 'take', radius: 1.4, interact: [{ when: ['marks_seen', '!ph_c'], do: [{ flag: 'ph_c' }, { sfx: 'pickup' }, { note: 'photo_c' }, { counter: 'photos' }, { save: true }] }, { do: [{ note: 'bed_book' }] }] },
    { id: 'photo_d', world: 'house', prompt: 'open', radius: 1.5, interact: [{ when: ['marks_seen', '!ph_d'], do: [{ flag: 'ph_d' }, { sfx: 'pickup' }, { note: 'photo_d' }, { counter: 'photos' }, { save: true }] }, { do: [{ note: 'cupboard' }] }] },
    { id: 'code_box', world: 'house', prompt: 'open', radius: 1.5,
      interact: [
        { when: ['!timeline_done'], do: [{ note: 'box_locked' }] },
        { when: ['!box_open'], do: [{ puzzle: 'box' }] },
        { do: [{ document: 'family_doc' }] },
      ] },
  ],

  puzzles: {
    furniture: {
      kind: 'match', ref: 'photo_house',
      items: [{ id: 'sofa', art: 'sofa', answer: 'window' }, { id: 'radio', art: 'radio', answer: 'cabinet' }, { id: 'table', art: 'table', answer: 'middle' }, { id: 'plant', art: 'plant', answer: 'door' }, { id: 'clock', art: 'clock', answer: 'wall' }],
      slots: [{ id: 'window', art: 'rug' }, { id: 'cabinet', art: 'cabinet' }, { id: 'middle', art: 'rug' }, { id: 'door', art: 'rug' }, { id: 'wall', art: 'clock' }],
      onComplete: [{ flag: 'furniture_done' }, { complete: 'rearrange' }, { narrate: 'furniture_done' }, { objective: 'compartment' }, { save: true }],
    },
    sounds: {
      kind: 'sound',
      rounds: [
        { id: 'r1', sound: 'rooster', options: ['rooster', 'bell', 'kettle'], answer: 'rooster' },
        { id: 'r2', sound: 'kettle', options: ['radio', 'kettle', 'sewing'], answer: 'kettle' },
        { id: 'r3', sound: 'sewing', options: ['clock', 'rain', 'sewing'], answer: 'sewing' },
        { id: 'r4', sound: 'radio', options: ['radio', 'bell', 'rooster'], answer: 'radio' },
        { id: 'r5', sound: 'rain', options: ['rain', 'kettle', 'clock'], answer: 'rain' },
      ],
      onComplete: [{ flag: 'sounds_done' }, { complete: 'sounds' }, { narrate: 'morning_memory' }, { objective: 'marks' }, { save: true }],
    },
    places: {
      kind: 'match',
      items: [{ id: 'p_kampung', art: 'photo_mbah', answer: 'kampung' }, { id: 'p_school', art: 'photo_class', answer: 'school' }, { id: 'p_house', art: 'photo_house', answer: 'house' }, { id: 'p_fest', art: 'photo_fest', answer: 'fest' }],
      slots: [{ id: 'school', art: 'attendance' }, { id: 'fest', art: 'token' }, { id: 'kampung', art: 'gaco' }, { id: 'house', art: 'letter' }],
      onComplete: [{ flag: 'places_done' }, { complete: 'match_places' }, { objective: 'timeline' }, { puzzle: 'timeline' }],
    },
    timeline: {
      kind: 'order', seed: 23,
      items: [{ id: 't1', art: 'photo_house' }, { id: 't2', art: 'photo_mbah' }, { id: 't3', art: 'photo_fest' }, { id: 't4', art: 'photo_class' }, { id: 't5', art: 'letter' }],
      order: ['t1', 't2', 't3', 't4', 't5'],
      onComplete: [{ flag: 'timeline_done' }, { complete: 'timeline' }, { narrate: 'timeline_done' }, { objective: 'open_box' }, { save: true }],
    },
    box: {
      kind: 'code', answer: '1404',
      onComplete: [{ flag: 'box_open' }, { complete: 'open_box' }, { sfx: 'door' }, { document: 'family_doc' }, { memory: 'm_album' }, { narrate: 'house_end' }, { completeLevel: true }, { save: true }, { endEpisode: 'complete' }],
    },
  },
  world: {},
  markings: [],
  endings: { complete: {} },
  levelFlags: {},
};
