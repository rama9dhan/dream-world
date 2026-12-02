// Character looks — the procedural stand-ins for future GLB models.
// Each entry can later get `model: '/models/<id>.glb'` (see ASSETS.md).
// `name` is a localisation key (common.json → characters.*).

// Default hero: slim young man, tousled black hair, red tee, black slim jeans,
// red/white high-top sneakers and a red watch. The avatar screen can change
// all of it (see data/avatar.js, which rewrites this object in place).
export const PLAYER_LOOK = {
  height: 1.04, build: 'slim', skin: '#e8b48f', hair: '#17171b', hairStyle: 'shaggy', brows: '#17171b',
  top: { type: 'tee', color: '#d23a34' },
  outer: null,
  bottom: { type: 'pants', color: '#1d1d22' },
  socks: null, shoes: '#c8302f', sole: '#f4f1e8',
  acc: { highTop: true, watch: '#d23a34', laces: '#f4f1e8' },
};

export const CHARACTERS = {
  // ── Episode 01 — Dream Department
  supervisor: {
    name: 'characters.supervisor',
    look: {
      height: 1.07, skin: '#efcfb6', hair: '#8b8a86', hairStyle: 'neat', brows: '#5c5a56',
      top: { type: 'shirt', color: '#ecebe4' },
      outer: { type: 'blazer', color: '#4c5a56' },
      bottom: { type: 'pants', color: '#39423f' }, shoes: '#2b2f2e', sole: '#1e2120',
      acc: { tie: '#7a8f86', glasses: true },
    },
  },
  coworker: {
    name: 'characters.coworker',
    look: {
      height: 0.97, skin: '#d4a07c', hair: '#3b2a24', hairStyle: 'ponytail',
      top: { type: 'shirt', color: '#efe8d6' },
      outer: { type: 'cardigan', color: '#d29a3c' },
      bottom: { type: 'skirt', color: '#4a5266' }, socks: '#3a3f4c', shoes: '#4a3328', sole: '#2a1f18',
      acc: { glasses: true, glassesColor: '#7a3b2c', tie2: '#c0443f' }, blush: true,
    },
  },
  receptionist: {
    name: 'characters.receptionist',
    look: {
      height: 1.0, skin: '#c98f6a', hair: '#1e1c1c', hairStyle: 'bun',
      top: { type: 'shirt', color: '#dfe9e2' }, outer: { type: 'vest', color: '#4e7868' },
      bottom: { type: 'pants', color: '#2f3836' }, shoes: '#222', sole: '#111',
    },
  },

  // ── Episode 02 — The Nostalgia (kampung)
  mbah: {
    name: 'characters.mbah',
    look: {
      height: 0.9, skin: '#c8926c', hair: '#d9d6cf', hairStyle: 'grandma', brows: '#b8b4ab',
      top: { type: 'blouse', color: '#e58fa6' },
      bottom: { type: 'sarong', color: '#7a5233', pattern: '#c9a25a' },
      shoes: '#6b4a32', sole: '#3e2a1c', acc: {},
    },
  },
  dimas: {
    name: 'characters.dimas',
    look: {
      height: 0.74, headScale: 1.22, skin: '#b9825e', hair: '#1f1a17', hairStyle: 'spiky',
      top: { type: 'tee', color: '#d9534a', graphic: 'number', graphicColor: '#f6f3ea' },
      bottom: { type: 'shorts', color: '#35548a' }, shoes: '#f2f2f2', sole: '#d33', acc: {},
    },
  },
  putri: {
    name: 'characters.putri',
    look: {
      height: 0.72, headScale: 1.24, skin: '#d8a27e', hair: '#2a1c18', hairStyle: 'pigtails',
      top: { type: 'tee', color: '#f2a7b8', graphic: 'heart' },
      bottom: { type: 'skirt', color: '#4b6fa8' }, socks: '#ffffff', shoes: '#e9584c', sole: '#fff',
      acc: { headband: '#f2c33d' }, blush: true,
    },
  },
  bayu: {
    name: 'characters.bayu',
    look: {
      height: 0.76, headScale: 1.2, skin: '#a8724f', hair: '#231b16', hairStyle: 'buzz',
      top: { type: 'tee', color: '#eef0f3', graphic: 'stars', graphicColor: '#2d5aa8' },
      bottom: { type: 'shorts', color: '#e87a2e' }, shoes: '#222831', sole: '#eee',
      acc: { cap: '#3a6fb5', capBrim: '#2b5490', capBackwards: true },
    },
  },
  sari: {
    name: 'characters.sari',
    look: {
      height: 0.92, skin: '#d9a684', hair: '#3a261c', hairStyle: 'long',
      top: { type: 'tee', color: '#e8962f' },
      bottom: { type: 'pants', color: '#4f6d9a' }, shoes: '#f0ece2', sole: '#ddd',
      acc: { bag: '#9b8a6a', bagStrap: '#6b5a40', phone: true },
    },
  },
  raka: {
    name: 'characters.raka',
    look: {
      height: 0.98, skin: '#c48b66', hair: '#1c1714', hairStyle: 'quiff',
      top: { type: 'shirt', color: '#8aa0c2', graphic: 'plaid', graphicColor: '#3b4f74' },
      bottom: { type: 'pants', color: '#2c3440' }, shoes: '#ddd', sole: '#999',
      acc: { phone: true },
    },
  },
  pakRT: {
    name: 'characters.pakRT',
    look: {
      height: 1.02, skin: '#b07a55', hair: '#2a2420', hairStyle: 'neat',
      top: { type: 'shirt', color: '#6b8e5a', graphic: 'plaid', graphicColor: '#4a6a3c' },
      bottom: { type: 'sarong', color: '#3b4a6b', pattern: '#22304f' }, shoes: '#3a2a1f', sole: '#222',
      acc: { cap: '#1d1d1d' },
    },
  },

  // ── Episode 03 — The Last Class (SD)
  buGuru: {
    name: 'characters.buGuru',
    look: {
      height: 1.0, skin: '#d4a07c', hair: '#2a1c18', hairStyle: 'bun',
      top: { type: 'blouse', color: '#d6a94a' }, bottom: { type: 'skirt', color: '#5a4a3c' },
      socks: '#c8926c', shoes: '#3a2a1f', sole: '#222', acc: { glasses: true, glassesColor: '#5e3a24' },
    },
  },
  ibuKantin: {
    name: 'characters.ibuKantin',
    look: {
      height: 0.95, skin: '#c48b66', hair: '#1e1c1c', hairStyle: 'bun',
      top: { type: 'blouse', color: '#7ec8a8' }, bottom: { type: 'sarong', color: '#8a4a3a', pattern: '#d6a94a' }, shoes: '#6b4a32', sole: '#3e2a1c', acc: {},
    },
  },
  tono: {
    name: 'characters.tono',
    look: { height: 0.74, headScale: 1.22, skin: '#b07a55', hair: '#1c1714', hairStyle: 'buzz', top: { type: 'shirt', color: '#f6f3ea' }, bottom: { type: 'shorts', color: '#b8322f' }, socks: '#f6f3ea', shoes: '#222', sole: '#eee', acc: {} },
  },
  wulan: {
    name: 'characters.wulan',
    look: { height: 0.72, headScale: 1.24, skin: '#d9a684', hair: '#2a1c18', hairStyle: 'long', top: { type: 'shirt', color: '#f6f3ea' }, bottom: { type: 'skirt', color: '#b8322f' }, socks: '#f6f3ea', shoes: '#222', sole: '#eee', acc: { headband: '#c0443f' }, blush: true },
  },
  yudi: {
    name: 'characters.yudi',
    look: { height: 0.75, headScale: 1.2, skin: '#c48b66', hair: '#231b16', hairStyle: 'spiky', top: { type: 'tee', color: '#5fb36a' }, bottom: { type: 'shorts', color: '#35548a' }, shoes: '#f2f2f2', sole: '#d33', acc: {} },
  },
  lina: {
    name: 'characters.lina',
    look: { height: 0.73, headScale: 1.22, skin: '#e0b08c', hair: '#3a261c', hairStyle: 'pigtails', top: { type: 'tee', color: '#c8a8ff' }, bottom: { type: 'skirt', color: '#f2c33d' }, socks: '#fff', shoes: '#4a90d9', sole: '#fff', acc: {}, blush: true },
  },

  // ── Episode 05 — The Neverending Festival
  mc: {
    name: 'characters.mc',
    look: {
      height: 1.04, skin: '#b9825e', hair: '#1c1714', hairStyle: 'quiff',
      top: { type: 'shirt', color: '#f2c33d' }, outer: { type: 'blazer', color: '#c0443f' },
      bottom: { type: 'pants', color: '#2a2440' }, shoes: '#222', sole: '#111', acc: { tie: '#2a2440' },
    },
  },
  pakSate: {
    name: 'characters.pakSate',
    look: {
      height: 1.0, skin: '#a8724f', hair: '#2a2420', hairStyle: 'buzz',
      top: { type: 'tee', color: '#f6f3ea' }, bottom: { type: 'sarong', color: '#3f6b5a', pattern: '#22304f' },
      shoes: '#3a2a1f', sole: '#222', acc: { cap: '#3a3a38' },
    },
  },
  mbakBalon: {
    name: 'characters.mbakBalon',
    look: {
      height: 0.96, skin: '#d9a684', hair: '#3a261c', hairStyle: 'ponytail',
      top: { type: 'tee', color: '#ff8fa3' }, bottom: { type: 'pants', color: '#4f6d9a' }, shoes: '#f0ece2', sole: '#ddd', acc: { headband: '#9be3ff' }, blush: true,
    },
  },
  // ── Finale — the child in the photographs
  bimaKid: {
    name: 'characters.bimaKid',
    look: {
      height: 0.72, headScale: 1.24, skin: '#e8b48f', hair: '#6a3d24', hairStyle: 'shaggy',
      top: { type: 'tee', color: '#8fd0c9', graphic: 'cassette' }, bottom: { type: 'shorts', color: '#6f7a3a' },
      socks: '#e9b9bd', shoes: '#262626', sole: '#eadfc7', acc: { bracelet: true },
    },
  },
};

// School uniform override (merged onto any child's look): putih–merah SD.
export const SD_UNIFORM = { top: { type: 'shirt', color: '#f6f3ea' }, bottom: { type: 'shorts', color: '#b8322f' }, socks: '#f6f3ea', shoes: '#222', sole: '#eee' };
export const SD_UNIFORM_GIRL = { top: { type: 'shirt', color: '#f6f3ea' }, bottom: { type: 'skirt', color: '#b8322f' }, socks: '#f6f3ea', shoes: '#222', sole: '#eee' };

// Pool used by the Developer Panel's "Spawn NPC" tool.
export const SPAWN_POOL = ['dimas', 'putri', 'bayu', 'sari', 'raka', 'pakRT', 'receptionist', 'buGuru', 'mc', 'pakSate', 'mbakBalon', 'bimaKid'];
