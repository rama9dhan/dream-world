// Physical layouts for Episode 01 rooms. Units are metres. North = -Z.
// `entity` links a prop to an interactable id in ep01.js.
// `anchor` is where the interaction prompt sits (world space).
// Text shown on props (screens, signs) uses keys under gameplay.ep01.world.*
// Props without `entity` that have a generic interaction (chairs, plants,
// cabinets…) become interactable automatically — see GenericInteractions.js.

export const OFFICE_LAYOUT = {
  windows: { wall: 'east', z: [-5, 0, 5], width: 2.4, sill: 1.0, top: 2.9, outside: 'sky' },
  lights: { rows: [-6, -2, 2, 6], cols: [-8, -3, 2, 7] },
  floorInset: { x: -9.4, z: 5.7, w: 5.2, d: 6.6 },

  props: [
    { type: 'deskPod', pos: [-2, 2.5], rot: 0, opts: { seed: 1, playerSlot: 0, screens: ['screen_hello', null, null, 'screen_pending'], tilt: [0, 0, 0, 0.05] } },
    { type: 'deskPod', pos: [5, 1], rot: 0, opts: { seed: 4, screens: [null, null, null, 'screen_filing'] } },
    { type: 'deskPod', pos: [-6.5, -2.5], rot: 0, entity: 'cardigan', anchor: [-7.3, 1.0, -1.5], opts: { seed: 9, chairYaw: [0.9, 0, 0, 0], cardigan: true } },

    { type: 'supervisorDesk', pos: [0, -6], rot: 0 },
    { type: 'photoFrame', pos: [1.05, 0.8, -5.8], rot: -0.25, entity: 'photo', anchor: [1.05, 1.0, -5.8] },
    { type: 'chair', pos: [-0.85, -7.35], rot: 0.5 },
    { type: 'plant', pos: [2.1, -6.6], rot: 0, scale: 1.1, entity: 'plant', anchor: [2.1, 0.9, -6.6] },

    { type: 'receptionCounter', pos: [-10.2, 5.0], rot: 0 },
    { type: 'idCard', pos: [-9.95, 1.085, 4.3], rot: 0.4, entity: 'id_card', anchor: [-9.95, 1.15, 4.3] },
    { type: 'memo', pos: [-10.0, 1.085, 5.4], rot: -0.2, entity: 'memo', anchor: [-10.0, 1.15, 5.4] },
    { type: 'chair', pos: [-11.2, 4.6], rot: Math.PI / 2 },
    { type: 'elevator', pos: [-7.5, 8.9], rot: Math.PI, wallMount: true, entity: 'elevator', anchor: [-7.5, 1.4, 8.4] },
    { type: 'letterBoard', pos: [-4.4, 1.7, 8.95], rot: Math.PI, entity: 'directory', anchor: [-4.4, 1.5, 8.6] },
    { type: 'coatRack', pos: [-5.6, 8.3], rot: 0 },

    { type: 'column', pos: [3, -3], rot: 0 },
    { type: 'column', pos: [-5.5, 5.6], rot: 0 },

    { type: 'filingCabinet', pos: [-11.6, -3.2], rot: Math.PI / 2 },
    { type: 'filingCabinet', pos: [-11.6, -2.6], rot: Math.PI / 2 },
    { type: 'filingCabinet', pos: [-11.6, -2.0], rot: Math.PI / 2 },
    { type: 'filingCabinet', pos: [6.2, -8.6], rot: 0 },
    { type: 'filingCabinet', pos: [6.8, -8.6], rot: 0 },
    { type: 'filingCabinet', pos: [9.4, -8.6], rot: 0 },

    { type: 'plant', pos: [-11.2, -8.1], rot: 0, scale: 1.2 },
    { type: 'plant', pos: [11.2, -8.1], rot: 0, scale: 1.0 },
    { type: 'plant', pos: [11.2, 8.1], rot: 0, scale: 1.3 },
    { type: 'plant', pos: [-1.3, 8.2], rot: 0, scale: 0.9 },
    { type: 'waterCooler', pos: [11.5, 2.5], rot: -Math.PI / 2 },
    { type: 'trashBin', pos: [-0.2, 3.7], rot: 0 },
    { type: 'trashBin', pos: [6.9, 2.3], rot: 0 },

    { type: 'wallClock', pos: [0, 2.75, -8.92], rot: 0, entity: 'clock', anchor: [0, 2.75, -8.8] },
    { type: 'framedPrint', pos: [-11.94, 1.75, 1.5], rot: Math.PI / 2 },
    { type: 'framedPrint', pos: [-11.94, 1.75, -6.0], rot: Math.PI / 2, colors: ['#c0443f', '#7d9a86'] },
    { type: 'framedPrint', pos: [4.5, 1.75, 8.95], rot: Math.PI },

    { type: 'hiddenDoor', pos: [-9.6, -8.92], rot: 0, entity: 'hidden_door', anchor: [-9.6, 1.2, -8.5], opts: { sign: 'sign_room9' } },
  ],

  extraEntities: { window: { anchor: [11.6, 1.6, 0] } },
  playerTerminal: { anchor: [-2.8, 1.0, 3.0] },
};

export const ARCHIVE_LAYOUT = {
  lights: { rows: [-8, -3, 2, 7], cols: [-1.8, 1.8] },
  props: [
    // the door you came through, now just a wall with a door in it
    { type: 'hiddenDoor', pos: [0, 10.92], rot: Math.PI, opts: { sign: 'sign_room9' } },
    // three long rows of cabinets (one mesh each — cheap)
    { type: 'archiveRow', pos: [-3.6, -0.5], rot: Math.PI / 2, opts: { length: 11 } },
    { type: 'archiveRow', pos: [0, -0.5], rot: Math.PI / 2, opts: { length: 11 } },
    { type: 'archiveRow', pos: [3.6, -0.5], rot: Math.PI / 2, opts: { length: 11 } },
    // the three that matter
    { type: 'filingCabinet', pos: [-3.6, 5.4], rot: 0, entity: 'cab_a', anchor: [-3.6, 1.2, 5.6], opts: { label: true, open: true } },
    { type: 'filingCabinet', pos: [0, -6.4], rot: Math.PI, entity: 'cab_b', anchor: [0, 1.2, -6.7], opts: { label: true } },
    { type: 'filingCabinet', pos: [3.6, -6.4], rot: Math.PI, entity: 'cab_c', anchor: [3.6, 1.2, -6.7], opts: { label: true } },
    { type: 'filingCabinet', pos: [-6.6, 2.0], rot: Math.PI / 2, entity: 'cab_empty', anchor: [-6.2, 1.2, 2.0] },
    { type: 'filingCabinet', pos: [-6.6, 2.6], rot: Math.PI / 2 },
    { type: 'filingCabinet', pos: [6.6, 4.0], rot: -Math.PI / 2 },
    { type: 'filingCabinet', pos: [6.6, 3.4], rot: -Math.PI / 2 },
    // the archivist's desk
    { type: 'archiveDesk', pos: [0, -9.4], rot: 0, opts: { screen: 'screen_archive' } },
    { type: 'chair', pos: [0, -8.5], rot: Math.PI + 0.6 },
    { type: 'deskLamp', pos: [-0.75, 0.78, -9.35], rot: 0.4, entity: 'archive_lamp', anchor: [-0.75, 1.1, -9.2] },
    { type: 'hiddenDoor', pos: [-4.6, -10.92], rot: 0, entity: 'obs_door', anchor: [-4.6, 1.2, -10.4], opts: { sign: 'sign_observation' } },
    { type: 'plant', pos: [6.2, -10.2], rot: 0, scale: 1.1 },
    { type: 'trashBin', pos: [1.2, -10.4], rot: 0 },
    { type: 'wallClock', pos: [4.2, 2.8, -10.92], rot: 0 },
    { type: 'framedPrint', pos: [-6.94, 1.75, -6], rot: Math.PI / 2, colors: ['#7d9a86', '#3f4b59'] },
  ],
  extraEntities: {},
  terminal: { id: 'archive_terminal', anchor: [0, 1.1, -8.9] },
};

export const OBSERVATION_LAYOUT = {
  windows: { wall: 'north', x: [0], width: 7, sill: 0.25, top: 3.0, outside: 'officeBelow' },
  lights: { rows: [1.5], cols: [-2, 2] },
  props: [
    { type: 'hiddenDoor', pos: [0, 3.92], rot: Math.PI, opts: { sign: 'sign_archive' } },
    { type: 'railing', pos: [0, -3.55], rot: 0, opts: { length: 7 } },
    { type: 'archiveDesk', pos: [-2.6, -2.9], rot: 0, entity: 'obs_monitor', anchor: [-2.6, 1.1, -2.6], opts: { screen: 'screen_observe' } },
    { type: 'chair', pos: [-2.6, -2.1], rot: Math.PI },
    { type: 'plant', pos: [4.3, 3.3], rot: 0, scale: 0.9 },
    { type: 'coatRack', pos: [-4.3, 3.3], rot: 0 },
    // the office below — seen through the glass
    { type: 'deskPod', pos: [0, -2.4, -13], rot: 0, opts: { seed: 2, screens: ['screen_hello', null, null, 'screen_filing'] } },
    { type: 'deskPod', pos: [-6, -2.4, -16], rot: 0, opts: { seed: 7 } },
    { type: 'deskPod', pos: [6, -2.4, -16], rot: 0, opts: { seed: 5 } },
    { type: 'supervisorDesk', pos: [0, -2.4, -20], rot: 0 },
    { type: 'plant', pos: [-9, -2.4, -11], rot: 0, scale: 1.2 },
    { type: 'plant', pos: [9, -2.4, -11], rot: 0, scale: 1.2 },
  ],
  extraEntities: { obs_window: { anchor: [0, 1.4, -3.6] } },
};
