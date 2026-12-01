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

export function thumb(id) {
  if (id && typeof id === 'object' && id.src) return `<img src="${id.src}" alt="">`;
  return THUMBS[id] || THUMBS.office;
}
