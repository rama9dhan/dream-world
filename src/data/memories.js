// Memory Archive — clues and keepsakes collected across every episode.
// Stored in the progress store (not per-run), so the Finale can use them.
// Text: common.json → memories.<id>.title / .desc
// kind: photo | document | object | audio      art: key in ui/memoryArt.js
// Every memory marked `story: true` is given during the mandatory flow of
// its episode, so the Finale never depends on optional exploration.

export const MEMORIES = [
  { id: 'm_idcard', episode: 'ep01', kind: 'object', art: 'card', story: true },
  { id: 'm_photo_chair', episode: 'ep01', kind: 'photo', art: 'chair', story: false },
  { id: 'm_file014', episode: 'ep01', kind: 'document', art: 'file', story: true },

  { id: 'm_gaco', episode: 'ep02', kind: 'object', art: 'gaco', story: true },
  { id: 'm_kampung_photo', episode: 'ep02', kind: 'photo', art: 'photo_mbah', story: true },
  { id: 'm_congklak_seed', episode: 'ep02', kind: 'object', art: 'seed', story: false },

  { id: 'm_attendance', episode: 'ep03', kind: 'document', art: 'attendance', story: true },
  { id: 'm_notebook', episode: 'ep03', kind: 'document', art: 'notebook', story: true },
  { id: 'm_classphoto', episode: 'ep03', kind: 'photo', art: 'photo_class', story: false },

  { id: 'm_heightmarks', episode: 'ep04', kind: 'object', art: 'marks', story: true },
  { id: 'm_letter', episode: 'ep04', kind: 'document', art: 'letter', story: true },
  { id: 'm_tape', episode: 'ep04', kind: 'audio', art: 'tape', story: false },
  { id: 'm_album', episode: 'ep04', kind: 'photo', art: 'photo_house', story: true },

  { id: 'm_announcement', episode: 'ep05', kind: 'audio', art: 'mic', story: true },
  { id: 'm_fest_photo', episode: 'ep05', kind: 'photo', art: 'photo_fest', story: false },
  { id: 'm_token', episode: 'ep05', kind: 'object', art: 'token', story: false },

  { id: 'm_name', episode: 'ep06', kind: 'document', art: 'name', story: true },
];

export const getMemory = (id) => MEMORIES.find((m) => m.id === id) || null;

// Memory Board (Finale, Level 2): five threads, each joining two story
// memories from different episodes. All ten are story memories.
export const BOARD_LINKS = [
  { a: 'm_file014', b: 'm_attendance', rel: 'number' },
  { a: 'm_kampung_photo', b: 'm_album', rel: 'child' },
  { a: 'm_notebook', b: 'm_heightmarks', rel: 'initial' },
  { a: 'm_letter', b: 'm_announcement', rel: 'waiting' },
  { a: 'm_idcard', b: 'm_gaco', rel: 'kept' },
];

export const ACHIEVEMENTS = [
  { id: 'a_ep01', icon: 'card' }, { id: 'a_ep02', icon: 'gaco' }, { id: 'a_ep03', icon: 'attendance' },
  { id: 'a_ep04', icon: 'photo_house' }, { id: 'a_ep05', icon: 'token' }, { id: 'a_ep06', icon: 'name' },
  { id: 'a_home', icon: 'letter' },
  { id: 'a_petak', icon: 'eye', minigame: 'petak' }, { id: 'a_kelereng', icon: 'seed', minigame: 'kelereng' },
  { id: 'a_tali', icon: 'rope', minigame: 'tali' }, { id: 'a_taplak', icon: 'gaco', minigame: 'taplak' },
  { id: 'a_congklak', icon: 'seed', minigame: 'congklak' }, { id: 'a_gasing', icon: 'top', minigame: 'gasing' },
  { id: 'a_ularnaga', icon: 'rope', minigame: 'ularnaga' }, { id: 'a_abc', icon: 'notebook', minigame: 'abc' },
  { id: 'a_bentengan', icon: 'flag', minigame: 'bentengan' },
  { id: 'a_ringtoss', icon: 'token', minigame: 'ringtoss' }, { id: 'a_target', icon: 'token', minigame: 'target' },
  { id: 'a_balloon', icon: 'token', minigame: 'balloon' }, { id: 'a_fishing', icon: 'fish', minigame: 'fishing' },
  { id: 'a_bedug', icon: 'mic', minigame: 'bedug' },
  { id: 'a_board', icon: 'file' },
  { id: 'a_collector', icon: 'photo_mbah' },
];
