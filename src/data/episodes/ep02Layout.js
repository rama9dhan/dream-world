// Layout for Episode 02's kampung (old neighbourhood). Units: metres.
// The alley runs north (-Z) toward the endless stairs. A small stream
// runs down the middle; the west side opens into a little lapangan
// (square) where the kids play. Mbah's terrace is on the east side.
//
// Houses: side 'W' faces +X (east), side 'E' faces -X (west).
// z0..z1 is the frontage along the alley. Colours are wall/trim/roof.

export const KAMPUNG_LAYOUT = {
  bounds: { x: [-14, 14], z: [-15, 17] },
  alleyHalf: 5,
  stream: { width: 1.2, z: [-14.4, 16.5], bridges: [10.5, 0.5, -9] },
  stairs: { z: -14.5, width: 3.6 },

  houses: [
    { side: 'W', z0: 11, z1: 17, wall: '#9bb5c9', trim: '#e8dcc3', roof: '#b4573a', mural: 'flowers', sign: null, depth: 6 },
    { side: 'W', z0: 4.5, z1: 11, wall: '#e9d9b8', trim: '#7a5b44', roof: '#a54e33', mural: null, sign: 'sign_kios', depth: 6 },
    { side: 'W', z0: -12, z1: -6, wall: '#c9d6b6', trim: '#6c5a49', roof: '#b4573a', mural: 'wayang', depth: 6 },
    { side: 'W', z0: -15.5, z1: -12, wall: '#e7b9a0', trim: '#f2e8d4', roof: '#9c4a31', mural: null, depth: 5 },
    { side: 'E', z0: 11.5, z1: 17, wall: '#e3c9a6', trim: '#6a4e3b', roof: '#a54e33', mural: 'birds', depth: 6 },
    { side: 'E', z0: 3, z1: 11.5, wall: '#b8cbb5', trim: '#f0e6d2', roof: '#b4573a', mural: null, sign: 'sign_mbah', terrace: true, depth: 6 },
    { side: 'E', z0: -5, z1: 3, wall: '#a9bccc', trim: '#e8dcc3', roof: '#9c4a31', mural: 'flowers', depth: 6 },
    { side: 'E', z0: -11, z1: -5, wall: '#efe0bf', trim: '#7a5b44', roof: '#b4573a', mural: null, depth: 6 },
    { side: 'E', z0: -15.5, z1: -11, wall: '#d7a58f', trim: '#efe5d0', roof: '#a54e33', mural: null, depth: 5 },
  ],

  // lapangan on the west, between the houses
  plaza: { x: [-13.5, -5], z: [-6, 4.5] },
  court: { origin: [-6.0, 1.4], yaw: -Math.PI / 2, cell: 0.62 },     // runs west from the alley
  basin: { pos: [-10.6, -3.4], radius: 1.35 },
  congklak: { pos: [3.7, 6.6], rot: -Math.PI / 2 },                  // on Mbah's bale-bale
  // Level 01 activities (all on the lapangan; only one runs at a time)
  tali: { center: [2.8, -2.4], span: 3.0, yaw: Math.PI / 2, front: -1, holders: ['putri', 'sari'] },   // east side of the alley
  kelereng: { center: [-7.4, -3.8] },                                                                 // lapangan, by the palm
  petak: {
    base: [-4.2, 3.6], // the lamp post by the lapangan
    spots: [
      { pos: [4.55, 10.5], face: -Math.PI / 2 },   // behind Mbah's snack cart
      { pos: [-4.45, -8.1], face: Math.PI / 2 },   // behind the bakso cart
      { pos: [-13.0, -5.3], face: 0.6 },           // behind the big tree
      { pos: [-4.6, -11.0], face: Math.PI / 2 },   // by the bicycle
      { pos: [4.65, 14.1], face: -Math.PI / 2 },   // behind the jerrycan
      { pos: [-13.3, -0.5], face: Math.PI / 2 },   // behind the bench
      { pos: [-13.25, 4.0], face: Math.PI / 2 },   // behind the table
      { pos: [-6.5, -6.0], face: 0.4 },            // behind the palm
      { pos: [-4.65, 12.7], face: Math.PI / 2 },   // behind a potted plant
      { pos: [4.65, -11.1], face: -Math.PI / 2 },  // behind a potted plant
      { pos: [4.65, 5.7], face: -Math.PI / 2 },    // beside the bale-bale
      { pos: [-12.3, -2.7], face: 1.2 },           // behind the gasing basin
      { pos: [4.65, -2.7], face: -Math.PI / 2 },   // behind a potted plant
    ],
  },

  props: [
    { type: 'cart', pos: [3.4, 9.6], rot: -Math.PI / 2, entity: 'mbah_cart', anchor: [3.0, 1.3, 9.6], opts: { sign: 'sign_jajan', color: '#a7643a' } },
    { type: 'cart', pos: [-3.6, -7.6], rot: Math.PI / 2, opts: { sign: 'sign_bakso', color: '#3f7f8f' } },
    { type: 'bale', pos: [3.8, 6.6], rot: -Math.PI / 2, entity: 'bale', anchor: [3.8, 0.9, 6.6] },
    { type: 'bench', pos: [3.9, 8.2], rot: -Math.PI / 2 },
    { type: 'stool', pos: [2.9, 6.2], rot: 0 },
    { type: 'radio', pos: [4.4, 0.55, 5.6], rot: -Math.PI / 2 },
    { type: 'cat', pos: [4.2, 4.6], rot: 2.4 },
    { type: 'potPlant', pos: [4.5, 11.0], rot: 0 },
    { type: 'potPlant', pos: [4.5, 3.4], rot: 0, opts: { kind: 'banana' } },
    { type: 'potPlant', pos: [-4.5, 12.0], rot: 0 },
    { type: 'potPlant', pos: [-4.5, 5.2], rot: 0, opts: { kind: 'banana' } },
    { type: 'potPlant', pos: [4.5, -2.0], rot: 0 },
    { type: 'potPlant', pos: [-4.5, -7.0], rot: 0, opts: { kind: 'banana' } },
    { type: 'potPlant', pos: [4.5, -10.4], rot: 0 },
    { type: 'sandals', pos: [-4.4, 8.0], rot: 0.3 },
    { type: 'sandals', pos: [4.4, -7.6], rot: -0.2 },
    { type: 'bicycle', pos: [-4.2, -10.4], rot: 0.15 },
    { type: 'jerrycan', pos: [4.4, 13.4], rot: 0 },
    { type: 'bench', pos: [-9, -5.4], rot: 0 },
    { type: 'bench', pos: [-12.9, 0.4], rot: Math.PI / 2 },
    { type: 'table', pos: [-12.6, 3.4], rot: 0.2 },
    { type: 'stool', pos: [-12.0, 3.9], rot: 0 },
    { type: 'ball', pos: [-12.3, -1.9], rot: 0 },
    { type: 'bigTree', pos: [-12.4, -4.6], rot: 0 },
    { type: 'palm', pos: [-6.0, -5.4], rot: 0.4 },
    { type: 'palm', pos: [6.4, -13.2], rot: 1.2, opts: { decor: true } },
    { type: 'palm', pos: [-6.6, -14.6], rot: 2.2, opts: { decor: true } },
    { type: 'lampPost', pos: [-1.6, -13.6], rot: 0 },
    { type: 'lampPost', pos: [1.6, -13.6], rot: 0 },
    { type: 'lampPost', pos: [-4.6, 4.2], rot: 0 },
    { type: 'lampPost', pos: [4.6, -4.6], rot: 0 },
    { type: 'ropeCoil', pos: [2.8, -2.4], entity: 'tali_spot', anchor: [2.8, 0.8, -2.4] },
    { type: 'marbleRing', pos: [-7.4, -3.8], entity: 'kelereng_spot', anchor: [-7.4, 0.6, -3.8] },
    { type: 'chalkSign', pos: [-4.0, 2.7], rot: 0.2, entity: 'petak_spot', anchor: [-4.2, 1.2, 3.4], opts: { text: 'sign_benteng' } },
    { type: 'wallMural', pos: [0, 17.2], rot: Math.PI, opts: { width: 10, kind: 'kampung' } },
  ],
  // string lights across the alley at these z values
  stringLights: [14, 7, 0, -6, -12],
  // lantern hooks are generated on every house balcony; pointLights caps real lights
  pointLights: { high: 7, low: 3 },
};
