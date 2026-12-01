// ─────────────────────────────────────────────────────────────
// EPISODE 01 — THE FIRST SHIFT
//
// Pure data. No player-facing text lives here: every string is a key
// into /src/locales/<lang>/gameplay.json (gameplay.ep01.*) or
// dialogue.json (dialogue.ep01.*). The engine resolves them at display
// time so the language can change mid-game.
//
// Commands (run in order by EpisodeManager):
//   { say } { message } { document } { note } { narrate }
//   { flag } { unflag } { give } { objective } { complete } { stage }
//   { puzzle } { anomaly } { reveal } { sfx } { save } { wait }
//   { completeLevel: true } { goto: 'levelId' } { minigame: 'id' }
//   { endEpisode: 'endingId' }
// Conditions:  when: ['flag', '!flag', 'item:id', 'anomaly:id', 'anomalies>=3']
// ─────────────────────────────────────────────────────────────
import { OFFICE_LAYOUT, ARCHIVE_LAYOUT, OBSERVATION_LAYOUT } from './ep01Layouts.js';
import { PLAYER_LOOK } from '../characters.js';

export const EPISODE_01 = {
  id: 'ep01',
  number: 1,
  thumb: 'office',
  accent: '#7dffb0',
  requires: null,

  worlds: {
    office: {
      type: 'room', name: 'gameplay.ep01.places.office', layout: OFFICE_LAYOUT,
      room: { size: [24, 18], height: 3.8 }, floor: 'carpet', windows: true, ambience: 'office',
      menuCam: { center: [-1, 2.2, 6], radius: 6.5, look: [1, 1.0, -3] },
    },
    archive: {
      type: 'room', name: 'gameplay.ep01.places.archive', layout: ARCHIVE_LAYOUT,
      room: { size: [14, 22], height: 4.2 }, floor: 'lino', windows: false, ambience: 'archive', dim: true,
      menuCam: { center: [0, 2.4, 6], radius: 4, look: [0, 1.2, -4] },
    },
    observation: {
      type: 'room', name: 'gameplay.ep01.places.observation', layout: OBSERVATION_LAYOUT,
      room: { size: [10, 8], height: 3.4 }, floor: 'lino', windows: false, ambience: 'archive', dim: true,
      menuCam: { center: [0, 2, 2], radius: 2.5, look: [0, 1.2, -4] },
    },
  },

  levels: [
    {
      id: 'l1', world: 'office', thumb: 'office',
      spawn: { pos: [-2.8, 4.45], facing: Math.PI },
      start: [{ message: 'wake' }, { stage: 'wake' }, { objective: 'find_card' }, { save: true }],
      devComplete: [{ give: 'id_card' }, { memory: 'm_idcard' }, { flag: 'card' }, { complete: 'find_card' }, { completeLevel: true }],
      points: { desk: [-2.8, 4.45], reception: [-8.6, 4.6], supervisor: [0.2, -4.6], wren: [5.8, 1.6] },
    },
    {
      id: 'l2', world: 'office', thumb: 'office',
      spawn: { pos: [-8.4, 4.6], facing: -Math.PI / 2 },
      preset: { items: ['id_card'], flags: ['card'], done: ['find_card'], stage: 'assignment' },
      start: [{ stage: 'assignment' }, { objective: 'meet_supervisor' }, { save: true }],
      devComplete: [{ flag: 'met_sup' }, { flag: 'classified' }, { flag: 'sup_after' }, { complete: 'classify' }, { completeLevel: true }],
      points: { desk: [-2.8, 4.45], reception: [-8.6, 4.6], supervisor: [0.2, -4.6], wren: [5.8, 1.6] },
    },
    {
      id: 'l3', world: 'office', thumb: 'office',
      spawn: { pos: [0.4, -4.2], facing: Math.PI },
      preset: { items: ['id_card', 'memo'], flags: ['card', 'met_sup', 'classified', 'sup_after'], done: ['find_card', 'meet_supervisor', 'classify'], stage: 'wrong' },
      start: [{ stage: 'wrong' }, { objective: 'talk_coworker' }, { save: true }],
      devComplete: [{ flag: 'wren1' }, { anomaly: 'clock' }, { anomaly: 'photo' }, { anomaly: 'repeat' }],
      points: { desk: [-2.8, 4.45], supervisor: [0.2, -4.6], wren: [5.8, 1.6], clock: [0, -6.5], door: [-9.6, -7.6] },
    },
    {
      id: 'l4', world: 'archive', thumb: 'archive',
      spawn: { pos: [0, 9.2], facing: Math.PI },
      preset: { items: ['id_card', 'memo'], flags: ['card', 'met_sup', 'classified', 'sup_after', 'wren1', 'door_revealed'], done: ['find_card', 'meet_supervisor', 'classify', 'talk_coworker', 'anomalies', 'door'], stage: 'records' },
      start: [{ stage: 'records' }, { narrate: 'archive_in' }, { objective: 'records' }, { save: true }],
      devComplete: [{ flag: 'rec_a' }, { flag: 'rec_b' }, { flag: 'rec_c' }, { flag: 'obs_open' }, { complete: 'records' }, { completeLevel: true }, { goto: 'l5' }],
      points: { entrance: [0, 9.2], cabA: [-3.6, 6.4], aisleW: [-1.8, 0], aisleE: [1.8, 0], cabC: [3.6, -7.3], desk: [0, -7.8] },
    },
    {
      id: 'l5', world: 'observation', thumb: 'observation',
      spawn: { pos: [0, 2.6], facing: Math.PI },
      preset: { items: ['id_card', 'memo', 'record'], flags: ['card', 'met_sup', 'classified', 'sup_after', 'wren1', 'door_revealed', 'rec_a', 'rec_b', 'rec_c', 'obs_open'], stage: 'observation' },
      start: [{ stage: 'observation' }, { objective: 'observe' }, { save: true }],
      devComplete: [{ flag: 'observed' }, { memory: 'm_file014' }, { completeLevel: true }, { endEpisode: 'complete' }],
      points: { door: [0, 2.6], window: [0, -2.2] },
    },
  ],

  stages: ['wake', 'assignment', 'wrong', 'records', 'observation'],

  objectives: {
    find_card: {}, meet_supervisor: {}, classify: {}, talk_coworker: {},
    anomalies: { counter: 'anomalies', target: 3 }, door: {},
    records: { counter: 'records', target: 3 }, observe: {},
    report_back: {}, terminal: {}, talk_sup_end: {},
  },
  counters: { records: ['rec_a', 'rec_b', 'rec_c'] },

  items: {
    id_card: { icon: 'card' },
    memo: { icon: 'paper', document: 'welcome' },
    record: { icon: 'paper', document: 'rec_c' },
  },

  anomalies: ['clock', 'photo', 'repeat'],

  speakers: { supervisor: 'characters.supervisor', coworker: 'characters.coworker', system: '' },

  npcs: [
    {
      id: 'supervisor', world: 'office', position: [0.25, 0, -7.05], facing: 0, pose: 'stand', handsBehind: true,
      interact: [
        { when: ['!item:id_card'], do: [{ say: 'sup_noCard' }] },
        { when: ['!met_sup'], do: [{ say: 'sup_intro' }, { flag: 'met_sup' }, { complete: 'meet_supervisor' }, { objective: 'classify' }, { save: true }] },
        { when: ['!classified'], do: [{ say: 'sup_waiting' }] },
        { when: ['!sup_after'], do: [{ say: 'sup_after' }, { flag: 'sup_after' }, { completeLevel: true }, { stage: 'wrong' }, { objective: 'talk_coworker' }, { save: true }] },
        { when: ['door_revealed'], do: [{ say: 'sup_door' }] },
        { do: [{ say: 'sup_idle' }] },
      ],
    },
    {
      id: 'coworker', world: 'office', position: [5.8, 0, -0.32], facing: 0, pose: 'sit',
      interact: [
        { when: ['!sup_after'], do: [{ say: 'wren_early' }] },
        { when: ['!wren1'], do: [{ say: 'wren_hint' }, { flag: 'wren1' }, { complete: 'talk_coworker' }, { objective: 'anomalies' }, { save: true }] },
        { when: ['!anomaly:repeat'], do: [{ say: 'wren_repeat' }, { anomaly: 'repeat' }] },
        { when: ['door_revealed'], do: [{ say: 'wren_door' }] },
        { do: [{ say: 'wren_sorry' }] },
      ],
    },
    // seen through the observation window, far below
    { id: 'self', world: 'observation', look: PLAYER_LOOK, position: [-0.8, -2.4, -11.75], facing: Math.PI, pose: 'type', interactive: false },
    { id: 'wren_below', character: 'coworker', world: 'observation', position: [0.8, -2.4, -14.25], facing: 0, pose: 'type', interactive: false },
    {
      id: 'supervisor_obs', character: 'supervisor', world: 'observation', position: [2.6, 0, -1.4], facing: -2.4, pose: 'stand', handsBehind: true,
      interact: [
        { when: ['!observed'], do: [{ say: 'obs_sup_wait' }] },
        { do: [{ say: 'obs_sup_end' }, { memory: 'm_file014' }, { completeLevel: true }, { endEpisode: 'complete' }] },
      ],
    },
  ],

  // `label`, `inspect` and notes resolve to gameplay.ep01.interact.<id>.*
  // `prompt` is a verb key from common.verbs.*
  interactables: [
    // ── office
    { id: 'id_card', world: 'office', prompt: 'take', radius: 1.5, visibleWhen: ['!item:id_card'],
      interact: [{ do: [{ give: 'id_card' }, { memory: 'm_idcard' }, { flag: 'card' }, { sfx: 'pickup' }, { complete: 'find_card' }, { completeLevel: true }, { stage: 'assignment' }, { objective: 'meet_supervisor' }, { save: true }] }] },
    { id: 'memo', world: 'office', prompt: 'read', radius: 1.5,
      interact: [{ when: ['!item:memo'], do: [{ give: 'memo' }, { document: 'welcome' }] }, { do: [{ document: 'welcome' }] }] },
    { id: 'terminal', world: 'office', prompt: 'use', radius: 1.8,
      interact: [
        { when: ['!item:id_card'], do: [{ message: 'noCard' }] },
        { when: ['!met_sup'], do: [{ message: 'noCard' }] },
        { when: ['!classified'], do: [{ puzzle: 'dream_classification' }] },
        { when: ['door_revealed'], do: [{ message: 'doorAppeared' }] },
        { do: [{ message: 'idle' }] },
      ] },
    { id: 'clock', world: 'office', prompt: 'look', radius: 4.6,
      anomaly: { id: 'clock', activeWhen: ['wren1'] },
      interact: [{ do: [{ note: 'clock' }] }] },
    { id: 'photo', world: 'office', prompt: 'look', radius: 1.9,
      anomaly: { id: 'photo', activeWhen: ['wren1'] },
      interact: [{ when: ['!wren1'], do: [{ note: 'photo_before' }] }, { do: [{ note: 'photo_after' }, { memory: 'm_photo_chair' }] }] },
    { id: 'elevator', world: 'office', prompt: 'call', radius: 1.8, interact: [{ do: [{ sfx: 'deny' }, { note: 'elevator' }] }] },
    { id: 'directory', world: 'office', prompt: 'read', radius: 1.7, interact: [{ do: [{ document: 'directory' }] }] },
    { id: 'window', world: 'office', prompt: 'look', radius: 2.0, interact: [{ do: [{ note: 'window' }] }] },
    { id: 'cardigan', world: 'office', prompt: 'look', radius: 1.5, interact: [{ do: [{ note: 'cardigan' }] }] },
    { id: 'plant', world: 'office', prompt: 'look', radius: 1.4, interact: [{ do: [{ note: 'plant' }] }] },
    { id: 'hidden_door', world: 'office', prompt: 'open', radius: 1.8, visibleWhen: ['door_revealed'],
      interact: [{ do: [{ sfx: 'door' }, { complete: 'door' }, { completeLevel: true }, { save: true }, { goto: 'l4' }] }] },

    // ── archive
    { id: 'cab_a', world: 'archive', prompt: 'open', radius: 1.6,
      interact: [{ when: ['!rec_a'], do: [{ sfx: 'door' }, { document: 'rec_a' }, { flag: 'rec_a' }, { counter: 'records' }] }, { do: [{ document: 'rec_a' }] }] },
    { id: 'cab_b', world: 'archive', prompt: 'open', radius: 1.6,
      interact: [{ when: ['!rec_b'], do: [{ sfx: 'door' }, { document: 'rec_b' }, { flag: 'rec_b' }, { counter: 'records' }] }, { do: [{ document: 'rec_b' }] }] },
    { id: 'cab_c', world: 'archive', prompt: 'open', radius: 1.6,
      interact: [{ when: ['!rec_c'], do: [{ sfx: 'door' }, { document: 'rec_c' }, { give: 'record' }, { flag: 'rec_c' }, { counter: 'records' }] }, { do: [{ document: 'rec_c' }] }] },
    { id: 'cab_empty', world: 'archive', prompt: 'open', radius: 1.4, interact: [{ do: [{ note: 'cab_empty' }] }] },
    { id: 'archive_terminal', world: 'archive', prompt: 'use', radius: 1.8,
      interact: [
        { when: ['rec_a', 'rec_b', 'rec_c', '!obs_open'], do: [{ message: 'archive_granted' }, { flag: 'obs_open' }, { complete: 'records' }, { reveal: 'obs_door' }, { sfx: 'reveal' }, { objective: 'observe' }, { save: true }] },
        { when: ['obs_open'], do: [{ message: 'archive_granted' }] },
        { do: [{ message: 'archive_locked' }] },
      ] },
    { id: 'obs_door', world: 'archive', prompt: 'open', radius: 1.8, visibleWhen: ['obs_open'],
      interact: [{ do: [{ sfx: 'door' }, { completeLevel: true }, { save: true }, { goto: 'l5' }] }] },
    { id: 'archive_lamp', world: 'archive', prompt: 'look', radius: 1.6, interact: [{ do: [{ note: 'archive_lamp' }] }] },

    // ── observation
    { id: 'obs_window', world: 'observation', prompt: 'look', radius: 2.4,
      interact: [{ when: ['!observed'], do: [{ lookAt: [-0.8, -1.4, -11.75] }, { note: 'obs_window' }, { narrate: 'obs_reveal' }, { flag: 'observed' }, { objective: 'talk_sup_end' }, { save: true }] }, { do: [{ note: 'obs_window_again' }] }] },
    { id: 'obs_monitor', world: 'observation', prompt: 'read', radius: 1.6, interact: [{ do: [{ message: 'obs_monitor' }] }] },
  ],

  world: {
    clockFrozen: ['wren1'],
    photoVariant: [{ when: ['wren1'], variant: 'figure' }],
    npcMood: [
      { npc: 'coworker', when: ['wren1'], pose: 'sit', stare: true },
      { npc: 'coworker', when: [], pose: 'type' },
    ],
  },

  onAnomaly: [
    { when: ['anomalies>=3', '!door_revealed'], do: [{ flag: 'door_revealed' }, { complete: 'anomalies' }, { reveal: 'hidden_door' }, { sfx: 'reveal' }, { message: 'doorAppeared' }, { objective: 'door' }, { save: true }] },
  ],
  onCounter: {
    records: [{ when: ['rec_a', 'rec_b', 'rec_c'], do: [{ note: 'records_done' }, { objective: 'terminal' }, { save: true }] }],
  },

  // Focus-mode-only scribbles; text = gameplay.ep01.markings.<id>
  markings: [
    { id: 'm1', world: 'office', pos: [0, 0.012, -7.95], rot: [-Math.PI / 2, 0, 0], size: 1.8, when: ['wren1'] },
    { id: 'm2', world: 'office', pos: [-2.8, 0.012, 5.3], rot: [-Math.PI / 2, 0, 0], size: 1.4, when: [] },
    { id: 'm3', world: 'office', pos: [-9.6, 1.5, -8.93], rot: [0, 0, 0], size: 1.5, when: ['wren1'] },
    { id: 'm4', world: 'office', pos: [1.6, 0.012, -4.7], rot: [-Math.PI / 2, 0, 0.3], size: 1.2, when: ['wren1'] },
    { id: 'm5', world: 'office', pos: [5.8, 0.012, -1.4], rot: [-Math.PI / 2, 0, 0], size: 1.2, when: ['wren1'] },
    { id: 'm6', world: 'archive', pos: [0, 0.012, 6.5], rot: [-Math.PI / 2, 0, 0], size: 1.6, when: [] },
    { id: 'm7', world: 'archive', pos: [3.6, 0.012, -4.2], rot: [-Math.PI / 2, 0, 0], size: 1.3, when: [] },
    { id: 'm8', world: 'observation', pos: [0, 0.012, 0.5], rot: [-Math.PI / 2, 0, 0], size: 1.4, when: [] },
  ],

  puzzles: {
    dream_classification: {
      categories: ['shadow', 'name', 'void'],
      fragments: [
        { id: 'umbrella', art: 'umbrella', answer: 'shadow' },
        { id: 'key', art: 'key', answer: 'name' },
        { id: 'stairs', art: 'stairs', answer: 'void' },
        { id: 'balloon', art: 'balloon', answer: 'name' },
        { id: 'chair', art: 'chair', answer: 'void' },
        { id: 'boat', art: 'boat', answer: 'shadow' },
      ],
      onComplete: [{ flag: 'classified' }, { complete: 'classify' }, { sfx: 'success' }, { note: 'classified' }, { objective: 'report_back' }, { save: true }],
    },
  },

  endings: { complete: {} },
};
