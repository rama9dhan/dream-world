// "Interact with anything": every prop type listed here becomes
// interactable automatically wherever it is placed, in any episode.
// Text: gameplay.generic.<type>.label  and  gameplay.generic.<type>.lines[]
// (lines cycle each time you use the same object).
//
// action:
//   note   – the player thinks one of the lines
//   sit    – sit down (move to stand up again)
//   drink  – sip sound + a line
//   knock  – knock sound + a line
//   pet    – meow + a line
//   kick   – push a physics prop (ball) + a line
//   ring   – a bell + a line
//   ride   – mount the bicycle and ride it (A again to get off)

export const GENERIC = {
  // office / archive
  chair: { action: 'sit', prompt: 'sit', radius: 1.3, anchorY: 0.9 },
  plant: { action: 'note', prompt: 'look', radius: 1.3 },
  filingCabinet: { action: 'note', prompt: 'open', radius: 1.3, sfx: 'door' },
  waterCooler: { action: 'drink', prompt: 'drink', radius: 1.4 },
  trashBin: { action: 'note', prompt: 'look', radius: 1.1, anchorY: 0.6 },
  coatRack: { action: 'note', prompt: 'look', radius: 1.3, anchorY: 1.4 },
  framedPrint: { action: 'note', prompt: 'look', radius: 1.8, anchorY: 0 },
  deskPod: { action: 'note', prompt: 'look', radius: 2.0 },
  receptionCounter: { action: 'ring', prompt: 'ring', radius: 1.8, anchorY: 1.15 },
  supervisorDesk: { action: 'note', prompt: 'look', radius: 1.8 },
  wallClock: { action: 'note', prompt: 'look', radius: 4.0, anchorY: 0 },
  archiveRow: { action: 'note', prompt: 'look', radius: 1.6 },
  hiddenDoor: { action: 'knock', prompt: 'knock', radius: 1.6, anchorY: 1.2 },
  railing: { action: 'note', prompt: 'look', radius: 1.6 },
  archiveDesk: { action: 'note', prompt: 'look', radius: 1.6 },

  // kampung (Episode 02)
  bench: { action: 'sit', prompt: 'sit', radius: 1.4, anchorY: 0.8 },
  house: { action: 'knock', prompt: 'knock', radius: 2.2, anchorY: 1.3 },
  cart: { action: 'note', prompt: 'look', radius: 2.0, anchorY: 1.3 },
  lantern: { action: 'note', prompt: 'look', radius: 2.6, anchorY: 0 },
  mural: { action: 'note', prompt: 'look', radius: 3.0, anchorY: 0 },
  palm: { action: 'note', prompt: 'look', radius: 1.8 },
  potPlant: { action: 'note', prompt: 'look', radius: 1.3, anchorY: 0.7 },
  bicycle: { action: 'ride', prompt: 'ride', radius: 1.6, anchorY: 0.8 },
  sandals: { action: 'note', prompt: 'look', radius: 1.2, anchorY: 0.3 },
  cat: { action: 'pet', prompt: 'pet', radius: 1.4, anchorY: 0.6 },
  ball: { action: 'kick', prompt: 'kick', radius: 1.2, anchorY: 0.5 },
  stairs: { action: 'note', prompt: 'look', radius: 3.0, anchorY: 1.2 },
  stream: { action: 'note', prompt: 'look', radius: 1.8, anchorY: 0.3 },
  lampPost: { action: 'note', prompt: 'look', radius: 1.5, anchorY: 1.6 },
  bridge: { action: 'note', prompt: 'look', radius: 1.4, anchorY: 0.5 },
  stool: { action: 'sit', prompt: 'sit', radius: 1.1, anchorY: 0.6 },
  jerrycan: { action: 'note', prompt: 'look', radius: 1.2, anchorY: 0.5 },
  radio: { action: 'note', prompt: 'listen', radius: 1.4, anchorY: 0.9, sfx: 'radio' },
  table: { action: 'note', prompt: 'look', radius: 1.5, anchorY: 0.8 },
};
