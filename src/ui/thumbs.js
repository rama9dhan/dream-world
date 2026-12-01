// Illustrated thumbnails for episodes and levels (inline SVG, no files).
// Episode/level data refers to these by id (`thumb: 'office'`). A level can
// later point at a real image instead: thumb: { src: '/thumbs/ep03-l1.jpg' }.

const ink = '#25302c';
const frame = (bg, body) => `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="${bg}"/>${body}<rect x="1.5" y="1.5" width="317" height="177" fill="none" stroke="${ink}" stroke-width="3"/></svg>`;

export const THUMBS = {
  office: frame('#7d9a86', `
    <rect x="0" y="0" width="320" height="110" fill="#e7e3d4"/>
    <rect x="200" y="18" width="96" height="62" fill="#63c7b2" stroke="${ink}" stroke-width="3"/>
    <path d="M214 40 q20 -8 40 0 M240 58 q22 -6 40 0" stroke="#8fdccb" stroke-width="8" fill="none" stroke-linecap="round"/>
    <circle cx="120" cy="40" r="16" fill="#f6f3ea" stroke="${ink}" stroke-width="3"/><path d="M120 40 v-9 M120 40 h6" stroke="${ink}" stroke-width="2.5"/>
    <rect x="30" y="92" width="150" height="16" fill="#f0eee4" stroke="${ink}" stroke-width="3"/>
    <rect x="60" y="58" width="44" height="36" rx="3" fill="#d8d0b8" stroke="${ink}" stroke-width="3"/><rect x="66" y="63" width="32" height="24" fill="#1c3a2c"/>
    <path d="M70 72 h18 M70 79 h12" stroke="#7dffb0" stroke-width="2"/>
    <rect x="40" y="108" width="8" height="40" fill="#56625e"/><rect x="160" y="108" width="8" height="40" fill="#56625e"/>
    <rect x="0" y="110" width="320" height="4" fill="#9fae9f"/>`),
  archive: frame('#3f4b47', `
    <rect x="0" y="0" width="320" height="120" fill="#b9b8a8"/>
    ${[30, 120, 210].map((x) => `<rect x="${x}" y="20" width="70" height="110" fill="#9aa79f" stroke="${ink}" stroke-width="3"/>${[0, 1, 2, 3].map((i) => `<path d="M${x} ${44 + i * 24} h70" stroke="${ink}" stroke-width="2"/><rect x="${x + 28}" y="${30 + i * 24}" width="14" height="5" fill="#f1ecd9"/>`).join('')}`).join('')}
    <rect x="236" y="26" width="18" height="6" fill="#c0443f"/>
    <circle cx="160" cy="150" r="40" fill="#ffd36b" opacity=".25"/>`),
  observation: frame('#1d2624', `
    <rect x="30" y="20" width="260" height="110" fill="#a8d8cf" opacity=".3" stroke="${ink}" stroke-width="3"/>
    <rect x="40" y="80" width="240" height="44" fill="#7d9a86"/>
    <rect x="120" y="90" width="70" height="10" fill="#f0eee4"/><circle cx="150" cy="84" r="6" fill="#e8b48f"/><rect x="144" y="90" width="12" height="16" fill="#2f4c75"/>
    <path d="M30 140 h260" stroke="#56625e" stroke-width="6"/>
    <circle cx="80" cy="160" r="9" fill="#efcfb6"/><rect x="72" y="168" width="16" height="12" fill="#4c5a56"/>`),
  kampung: frame('#e9b48c', `
    <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f6f9a"/><stop offset=".6" stop-color="#ffc98e"/></linearGradient></defs>
    <rect width="320" height="120" fill="url(#dusk)"/>
    <path d="M140 120 l12 -70 h16 l12 70 z" fill="#b5ab98" stroke="${ink}" stroke-width="2"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${146 + i * 1} ${112 - i * 11} h${28 - i * 2}" stroke="${ink}" stroke-width="1.5"/>`).join('')}
    <rect x="0" y="40" width="120" height="100" fill="#9bb5c9" stroke="${ink}" stroke-width="3"/><path d="M-6 44 l70 -22 l70 22 z" fill="#b4573a" stroke="${ink}" stroke-width="3"/>
    <rect x="200" y="36" width="130" height="104" fill="#e3c9a6" stroke="${ink}" stroke-width="3"/><path d="M194 40 l70 -22 l70 22 z" fill="#a54e33" stroke="${ink}" stroke-width="3"/>
    <rect x="20" y="70" width="26" height="30" fill="#ffcf86" stroke="${ink}" stroke-width="2.5"/><rect x="74" y="70" width="26" height="30" fill="#ffcf86" stroke="${ink}" stroke-width="2.5"/>
    <rect x="222" y="70" width="26" height="30" fill="#ffcf86" stroke="${ink}" stroke-width="2.5"/><rect x="276" y="70" width="26" height="30" fill="#ffcf86" stroke="${ink}" stroke-width="2.5"/>
    <path d="M0 26 q160 30 320 0" stroke="${ink}" stroke-width="1.5" fill="none"/>
    ${[30, 70, 110, 150, 190, 230, 270].map((x, i) => `<circle cx="${x}" cy="${33 + Math.sin(i / 2) * 6}" r="3.5" fill="#ffe1a0"/>`).join('')}
    <rect x="0" y="140" width="320" height="40" fill="#a99e8c"/><rect x="152" y="140" width="16" height="40" fill="#5f8f96"/>`),
  taplak: frame('#b59a78', `
    ${[0, 1, 2].map((i) => `<rect x="${30 + i * 36}" y="72" width="36" height="40" fill="${i % 2 ? '#7fbf86' : '#d9879a'}" stroke="#f6f1e4" stroke-width="4"/>`).join('')}
    <rect x="138" y="52" width="36" height="40" fill="#7fbf86" stroke="#f6f1e4" stroke-width="4"/><rect x="138" y="92" width="36" height="40" fill="#d9879a" stroke="#f6f1e4" stroke-width="4"/>
    <rect x="174" y="72" width="36" height="40" fill="#7fbf86" stroke="#f6f1e4" stroke-width="4"/>
    <rect x="210" y="52" width="36" height="40" fill="#d9879a" stroke="#f6f1e4" stroke-width="4"/><rect x="210" y="92" width="36" height="40" fill="#7fbf86" stroke="#f6f1e4" stroke-width="4"/>
    <path d="M246 52 a40 40 0 0 1 0 80 z" fill="#d9879a" stroke="#f6f1e4" stroke-width="4"/>
    <text x="48" y="99" font-size="20" text-anchor="middle" fill="${ink}" font-family="Patrick Hand,sans-serif">1</text><text x="272" y="99" font-size="20" text-anchor="middle" fill="${ink}" font-family="Patrick Hand,sans-serif">9</text>
    <rect x="150" y="104" width="12" height="7" fill="#b5533a" stroke="${ink}" stroke-width="1.5"/>
    <circle cx="100" cy="40" r="11" fill="#b9825e" stroke="${ink}" stroke-width="2.5"/><path d="M100 51 v26 M100 60 l-14 -8 M100 60 l14 -8 M100 77 l-8 18 M100 77 l12 6" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`),
  congklak: frame('#c98f6a', `
    <ellipse cx="160" cy="96" rx="140" ry="44" fill="#7a4a2c" stroke="${ink}" stroke-width="3"/>
    <ellipse cx="40" cy="96" rx="22" ry="18" fill="#3a2216"/><ellipse cx="280" cy="96" rx="22" ry="18" fill="#3a2216"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${82 + i * 26}" cy="80" r="10" fill="#3a2216"/><circle cx="${82 + i * 26}" cy="112" r="10" fill="#3a2216"/>`).join('')}
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${80 + i * 26}" cy="78" r="2.6" fill="#efe6d2"/><circle cx="${85 + i * 26}" cy="82" r="2.6" fill="#efe6d2"/><circle cx="${82 + i * 26}" cy="113" r="2.6" fill="#efe6d2"/>`).join('')}`),
  gasing: frame('#6f8186', `
    <ellipse cx="160" cy="112" rx="130" ry="48" fill="#8fa3a8" stroke="${ink}" stroke-width="3"/><ellipse cx="160" cy="118" rx="96" ry="30" fill="#7b8f94"/>
    <g transform="translate(118 84)"><path d="M0 34 l-16 -22 h32 z" fill="#c99a62" stroke="${ink}" stroke-width="2.5"/><rect x="-22" y="4" width="44" height="10" rx="3" fill="#e2574c" stroke="${ink}" stroke-width="2.5"/></g>
    <g transform="translate(200 90) rotate(14)"><path d="M0 34 l-16 -22 h32 z" fill="#c99a62" stroke="${ink}" stroke-width="2.5"/><rect x="-22" y="4" width="44" height="10" rx="3" fill="#4a90d9" stroke="${ink}" stroke-width="2.5"/></g>
    <path d="M150 92 l14 -6 M146 104 l18 2" stroke="#f6f1e4" stroke-width="3" stroke-linecap="round"/>`),
};


// ── Episodes 03–06 ────────────────────────────────────────────
const kidT = (x, y, c = '#f6f3ea', b = '#b8322f') => `<circle cx="${x}" cy="${y - 14}" r="7" fill="#c8926c" stroke="${ink}" stroke-width="2"/><rect x="${x - 7}" y="${y - 7}" width="14" height="12" fill="${c}" stroke="${ink}" stroke-width="2"/><rect x="${x - 7}" y="${y + 5}" width="14" height="7" fill="${b}" stroke="${ink}" stroke-width="2"/>`;
const lights = (y, n = 16) => Array.from({ length: n }, (_, i) => `<circle cx="${10 + i * 20}" cy="${y + Math.sin(i) * 4}" r="3.5" fill="${['#ffd36b', '#ff8fa3', '#9be3ff'][i % 3]}"/>`).join('');
Object.assign(THUMBS, {
  school: frame('#9fd3c7', `<rect x="0" y="120" width="320" height="60" fill="#c9b49a"/><path d="M40 70 L160 30 L280 70 Z" fill="#b4573a" stroke="${ink}" stroke-width="3"/><rect x="50" y="70" width="220" height="56" fill="#d9c7a6" stroke="${ink}" stroke-width="3"/>${[70, 120, 200, 250].map((x) => `<rect x="${x - 12}" y="82" width="24" height="22" fill="#2f3e3a"/>`).join('')}<rect x="150" y="84" width="20" height="42" fill="#5a3a26"/><rect x="292" y="40" width="3" height="90" fill="#d8dcd9"/><rect x="295" y="40" width="20" height="7" fill="#d33b36"/><rect x="295" y="47" width="20" height="7" fill="#f6f3ea"/>${kidT(30, 150)}${kidT(60, 152)}`),
  classroom: frame('#e9e2c8', `<rect x="60" y="20" width="200" height="70" fill="#2f4a40" stroke="#7a4e33" stroke-width="5"/><path d="M80 45 h60 M80 62 h90" stroke="#eef0e6" stroke-width="3"/><text x="200" y="70" font-size="22" fill="#eef0e6" font-family="cursive">A B C</text>${[40, 140, 240].map((x) => `<rect x="${x}" y="120" width="60" height="10" fill="#a5784e" stroke="${ink}" stroke-width="2"/><rect x="${x + 6}" y="130" width="4" height="22" fill="#5e3a24"/><rect x="${x + 50}" y="130" width="4" height="22" fill="#5e3a24"/>`).join('')}${kidT(70, 118)}${kidT(270, 118)}`),
  playground: frame('#9fd3c7', `<rect x="0" y="100" width="320" height="80" fill="#c9b49a"/><circle cx="40" cy="70" r="30" fill="#4f8f5c" stroke="${ink}" stroke-width="3"/><rect x="36" y="90" width="8" height="30" fill="#6a4028"/><circle cx="280" cy="70" r="30" fill="#4f8f5c" stroke="${ink}" stroke-width="3"/><rect x="276" y="90" width="8" height="30" fill="#6a4028"/>${kidT(110, 150)}${kidT(150, 140)}${kidT(190, 152, '#f6f3ea', '#35548a')}${kidT(230, 145)}<path d="M120 130 q30 -20 60 0" stroke="${ink}" stroke-width="2" fill="none" stroke-dasharray="4 4"/>`),
  investigation: frame('#2e3a44', `<rect x="20" y="20" width="280" height="100" fill="#d9cdb0" opacity=".25"/><rect x="110" y="40" width="100" height="110" fill="#f6f3ea" stroke="${ink}" stroke-width="3"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M120 ${58 + i * 14} h${i === 3 ? 18 : 74}" stroke="${ink}" stroke-width="2"/>`).join('')}<text x="122" y="104" font-size="10" fill="#c0443f">14</text><rect x="142" y="94" width="56" height="12" fill="none" stroke="#c0443f" stroke-dasharray="3 3"/><circle cx="240" cy="120" r="22" fill="none" stroke="#ffd36b" stroke-width="5"/><path d="M256 136 l22 22" stroke="#ffd36b" stroke-width="6"/>`),
  house: frame('#141a2a', `<rect x="0" y="130" width="320" height="50" fill="#3a4a3a"/><path d="M60 70 L160 20 L260 70 Z" fill="#9c4a31" stroke="${ink}" stroke-width="3"/><rect x="70" y="70" width="180" height="70" fill="#e7d9b6" stroke="${ink}" stroke-width="3"/><rect x="145" y="90" width="30" height="50" fill="#7a4e33"/><rect x="90" y="86" width="34" height="26" fill="#ffcf86"/><rect x="196" y="86" width="34" height="26" fill="#ffcf86"/><circle cx="270" cy="30" r="12" fill="#f6f3ea"/>`),
  livingroom: frame('#e7d9b6', `<rect x="0" y="120" width="320" height="60" fill="#c98f6a"/><rect x="40" y="90" width="110" height="32" fill="#6f8f7a" stroke="${ink}" stroke-width="3"/><rect x="40" y="72" width="110" height="20" fill="#6f8f7a" stroke="${ink}" stroke-width="3"/><rect x="180" y="40" width="90" height="80" fill="#6a4028" stroke="${ink}" stroke-width="3"/><rect x="188" y="48" width="74" height="30" fill="#bcd6dd"/><rect x="80" y="20" width="44" height="34" fill="#d9cbb0" stroke="${ink}" stroke-width="3"/><circle cx="240" cy="25" r="12" fill="#f6f3ea" stroke="${ink}" stroke-width="2"/>`),
  bedroom: frame('#d9c9d0', `<rect x="0" y="130" width="320" height="50" fill="#b08458"/><rect x="30" y="100" width="150" height="36" fill="#f1ecdc" stroke="${ink}" stroke-width="3"/><rect x="30" y="94" width="40" height="14" fill="#f6f3ea" stroke="${ink}" stroke-width="2"/><rect x="90" y="96" width="90" height="12" fill="#d6a0a8"/><rect x="220" y="30" width="70" height="106" fill="#6a4028" stroke="${ink}" stroke-width="3"/><rect x="236" y="70" width="20" height="16" fill="#fff3c4" stroke="${ink}" stroke-width="2"/>`),
  album: frame('#5e3a24', `<rect x="40" y="30" width="240" height="120" fill="#f6f3ea" stroke="${ink}" stroke-width="3"/><path d="M160 30 v120" stroke="${ink}" stroke-width="2"/>${[[60, 45], [100, 95], [180, 45], [220, 95]].map(([x, y]) => `<rect x="${x}" y="${y}" width="44" height="34" fill="#d9cbb0" stroke="${ink}" stroke-width="2" transform="rotate(${(x % 7) - 3} ${x} ${y})"/>`).join('')}`),
  festival: frame('#1b2240', `<rect x="0" y="130" width="320" height="50" fill="#5a4a3c"/>${lights(30)}<circle cx="250" cy="70" r="46" fill="none" stroke="#d8dcd9" stroke-width="3"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M250 70 l${Math.cos(i) * 46} ${Math.sin(i) * 46}" stroke="#d8dcd9" stroke-width="2"/>`).join('')}<path d="M40 130 v-40 l40 -30 l40 30 v40" fill="#e2574c" stroke="${ink}" stroke-width="3"/><rect x="60" y="100" width="40" height="30" fill="#ffd36b"/>`),
  booths: frame('#2a2440', `<rect x="0" y="130" width="320" height="50" fill="#5a4a3c"/>${[30, 120, 210].map((x, i) => `<rect x="${x}" y="50" width="80" height="80" fill="#f6f3ea" stroke="${ink}" stroke-width="3"/><rect x="${x}" y="40" width="80" height="14" fill="${['#e2574c', '#4a90d9', '#f2c33d'][i]}"/>${i === 2 ? [0, 1, 2].map((k) => `<circle cx="${x + 20 + k * 20}" cy="80" r="8" fill="${['#e2574c', '#9be37e', '#4a90d9'][k]}"/>`).join('') : i === 1 ? `<circle cx="${x + 40}" cy="85" r="16" fill="#e2574c" stroke="#f6f3ea" stroke-width="6"/>` : [0, 1, 2].map((k) => `<rect x="${x + 16 + k * 20}" y="90" width="8" height="24" fill="#9be37e"/>`).join('')}`).join('')}${lights(25)}`),
  pond: frame('#1b2240', `<ellipse cx="160" cy="120" rx="130" ry="40" fill="#4a90d9" stroke="${ink}" stroke-width="3"/><ellipse cx="160" cy="118" rx="118" ry="32" fill="#7ec8e3"/>${[[110, 120, '#ff8f3a'], [180, 112, '#f2c33d'], [220, 126, '#f6f3ea']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="6" fill="${c}"/>`).join('')}<path d="M40 40 l100 70" stroke="#8a5a3a" stroke-width="4"/><path d="M140 110 v6" stroke="#f6f3ea" stroke-width="1.5"/><circle cx="140" cy="118" r="4" fill="#e2574c"/>${lights(18)}`),
  stage: frame('#1b2240', `<rect x="30" y="100" width="260" height="40" fill="#5e3a24" stroke="${ink}" stroke-width="3"/><rect x="40" y="30" width="240" height="70" fill="#2a2440" stroke="#c0443f" stroke-width="6"/><text x="160" y="72" font-size="20" fill="#ffd36b" text-anchor="middle" font-family="monospace">PANGGUNG</text><ellipse cx="160" cy="96" rx="26" ry="18" fill="#8a2a2a" stroke="${ink}" stroke-width="3"/>${lights(22)}`),
  archive2: frame('#141c1a', `<rect x="0" y="0" width="320" height="130" fill="#2a3a36"/>${[40, 100, 200, 260].map((x) => `<rect x="${x}" y="30" width="34" height="100" fill="#9aa79f" stroke="${ink}" stroke-width="2"/>`).join('')}<rect x="140" y="40" width="40" height="90" fill="#3f6b5a" stroke="#7dffb0" stroke-width="3"/><text x="160" y="36" font-size="12" fill="#7dffb0" text-anchor="middle" font-family="monospace">014</text>`),
  board: frame('#b98a5c', `${[[30, 30], [120, 24], [220, 34], [50, 100], [150, 104], [240, 96]].map(([x, y]) => `<rect x="${x}" y="${y}" width="56" height="44" fill="#f6f3ea" stroke="${ink}" stroke-width="2"/><circle cx="${x + 28}" cy="${y + 4}" r="4" fill="#c0443f"/>`).join('')}<path d="M58 54 L178 128 M148 48 L78 122 M248 58 L268 120" stroke="#c0443f" stroke-width="3"/>`),
  origin: frame('#d9c8e0', `<ellipse cx="160" cy="150" rx="150" ry="30" fill="#b8d0c8"/><circle cx="160" cy="80" r="40" fill="none" stroke="#9be3ff" stroke-width="8"/><rect x="40" y="40" width="40" height="30" fill="#2f4a40" transform="rotate(-12 60 55)"/><rect x="250" y="50" width="36" height="28" fill="#d9cbb0" stroke="${ink}" stroke-width="2" transform="rotate(10 268 64)"/><path d="M100 120 l10 -20 l10 20 z" fill="#ffc46b"/>${kidT(160, 150, '#8fd0c9', '#6f7a3a')}`),
  final: frame('#e6c3a0', `<rect x="0" y="0" width="320" height="110" fill="#f4cfa2"/><circle cx="160" cy="110" r="40" fill="#ffd9a8"/><rect x="0" y="110" width="320" height="70" fill="#a99e8c"/><rect x="60" y="120" width="120" height="16" fill="#9a6a42" stroke="${ink}" stroke-width="3"/><circle cx="100" cy="102" r="9" fill="#c8926c" stroke="${ink}" stroke-width="2"/><rect x="90" y="110" width="20" height="14" fill="#e58fa6" stroke="${ink}" stroke-width="2"/>${kidT(150, 128, '#8fd0c9', '#6f7a3a')}`),
});

export function thumb(id) {
  if (id && typeof id === 'object' && id.src) return `<img src="${id.src}" alt="">`;
  return THUMBS[id] || THUMBS.office;
}
