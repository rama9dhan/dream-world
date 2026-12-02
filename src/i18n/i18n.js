// Centralised localisation.
// Dictionaries live in /src/locales/<lang>/<namespace>.json and are merged
// into one flat-ish tree per language. Keys use dots: "menu.newGame".
// Adding a language = add a folder + an entry in LANGUAGES. Nothing else.

const files = import.meta.glob('../locales/*/*.json', { eager: true, import: 'default' });

export const LANGUAGES = [
  { id: 'id', label: 'Bahasa Indonesia' },
  { id: 'en', label: 'English' },
];
export const DEFAULT_LANG = 'id';
const STORAGE_KEY = 'dreamworld.lang';

// Each file's top-level keys are namespaces (e.g. menu.json holds
// { "menu": {...}, "pause": {...} }); files are deep-merged per language.
function merge(a, b) {
  for (const [k, v] of Object.entries(b)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') merge(a[k], v);
    else a[k] = v;
  }
  return a;
}
const dict = {};
for (const [path, data] of Object.entries(files)) {
  const m = path.match(/locales\/([^/]+)\/([^/]+)\.json$/);
  if (!m) continue;
  dict[m[1]] = merge(dict[m[1]] || {}, data);
}

let current = DEFAULT_LANG;
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && dict[saved]) current = saved;
} catch { /* storage blocked */ }

const listeners = new Set();
const missing = new Set();

function lookup(lang, key) {
  const parts = key.split('.');
  let node = dict[lang];
  for (const p of parts) {
    if (node == null || typeof node !== 'object') return undefined;
    node = node[p];
  }
  return node;
}

// Touch devices have A / B buttons instead of PlayStation glyphs: strings that
// mention ✕ / ○ are rewritten on the fly so every hint matches the real pad.
let glyphMap = null;
export function setGlyphMap(m) { glyphMap = m; }
export function glyphify(v) {
  if (!glyphMap) return v;
  if (typeof v === 'string') return v.replace(/[✕○△□]/g, (c) => (glyphMap[c] !== undefined ? glyphMap[c] : c));
  if (Array.isArray(v)) return v.map(glyphify);
  return v;
}

/** Raw value (string, array or object) for a key, falling back to English, then the key. */
export function tr(key) {
  if (key == null) return '';
  let v = lookup(current, key);
  if (v === undefined) v = lookup('en', key);
  if (v === undefined) {
    if (!missing.has(key)) { missing.add(key); console.warn('[i18n] missing key:', key); }
    return key;
  }
  return glyphify(v);
}

/** String lookup with {var} interpolation. */
export function t(key, vars) {
  let s = tr(key);
  if (typeof s !== 'string') return Array.isArray(s) ? s.join('\n') : String(s);
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
  return s;
}

/** Does a key exist in the current or fallback language? */
export function has(key) { return lookup(current, key) !== undefined || lookup('en', key) !== undefined; }

export function getLang() { return current; }

export function setLang(lang) {
  if (!dict[lang] || lang === current) return;
  current = lang;
  try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
  document.documentElement.lang = lang;
  listeners.forEach((fn) => fn(lang));
}

export function onLangChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** For tests / dev panel: keys missing in a language compared with English. */
export function missingKeys(lang) {
  const out = [];
  const walk = (node, prefix) => {
    for (const [k, v] of Object.entries(node)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, key);
      else if (lookup(lang, key) === undefined) out.push(key);
    }
  };
  walk(dict.en || {}, '');
  return out;
}

document.documentElement.lang = current;
