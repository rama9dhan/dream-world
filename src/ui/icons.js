// Small inline SVG icon set for the HUD (drawn to match the inked style).
const s = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;

export const ICONS = {
  menu: s('<circle cx="5" cy="7" r="1.2" fill="currentColor"/><circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="5" cy="17" r="1.2" fill="currentColor"/><path d="M9 7h11M9 12h11M9 17h11"/>'),
  sound: s('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/>'),
  mute: s('<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l4 6M21 9l-4 6"/>'),
  bag: s('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  eye: s('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>'),
  pad: s('<path d="M6 9h12a4 4 0 0 1 3.8 5.2l-1 3a2 2 0 0 1-3.5.6L15.5 16h-7l-1.8 1.8a2 2 0 0 1-3.5-.6l-1-3A4 4 0 0 1 6 9z"/><path d="M8 11.5v3M6.5 13h3"/><circle cx="16" cy="12" r=".8" fill="currentColor"/><circle cx="17.5" cy="14" r=".8" fill="currentColor"/>'),
  card: s('<rect x="3" y="6" width="18" height="12" rx="2"/><rect x="6" y="9" width="5" height="5" fill="currentColor"/><path d="M14 10h4M14 13h3"/>'),
  paper: s('<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 14h7M9 17h5"/>'),
  snack: s('<path d="M5 7l2-3h10l2 3v13H5z"/><path d="M5 7h14M9 11h6M9 14h4"/>'),
  tile: s('<path d="M4 15l6-8 9 2-3 9z" fill="currentColor" opacity=".35"/><path d="M4 15l6-8 9 2-3 9z"/>'),
  top: s('<path d="M12 21l-5-7h10z"/><rect x="5" y="11" width="14" height="3" rx="1"/><path d="M12 11V5"/>'),
  dev: s('<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>'),
  globe: s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
  lock: s('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  check: s('<path d="M5 12l4 4 10-10"/>'),
  play: s('<path d="M8 5l11 7-11 7z" fill="currentColor"/>'),
};

// Line-art drawings for dream fragments (terminal puzzle)
const art = (d) => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const FRAGMENT_ART = {
  umbrella: art('<path d="M10 30a22 22 0 0 1 44 0z"/><path d="M32 30v20a4 4 0 0 1-8 0"/><ellipse cx="32" cy="58" rx="16" ry="2.5" fill="currentColor" opacity=".35" stroke="none"/>'),
  key: art('<circle cx="20" cy="30" r="9"/><path d="M29 30h22M44 30v7M50 30v5"/><path d="M14 14l8 8" stroke-dasharray="2 3"/><rect x="6" y="6" width="14" height="9" rx="1"/>'),
  stairs: art('<path d="M10 52h12V40h12V28h12V16h8"/><path d="M54 16c6 10 2 30-10 36H10" stroke-dasharray="3 4"/>'),
  balloon: art('<ellipse cx="32" cy="24" rx="13" ry="16"/><path d="M32 40l-2 3h4z"/><path d="M32 43c-4 6 4 10 0 17"/><path d="M26 22h4M27 26h6" opacity=".7"/>'),
  chair: art('<path d="M22 20v32M42 20v32M22 36h20M22 20h20"/><path d="M14 8l8 8M10 12h6" /><circle cx="12" cy="8" r="3" fill="currentColor"/><path d="M42 52l-24 6H10" stroke-width="5" opacity=".35"/>'),
  boat: art('<path d="M8 38h48l-8 10H16z"/><path d="M32 12v26M32 12l12 22H32"/><ellipse cx="32" cy="56" rx="20" ry="2.5" fill="currentColor" opacity=".35" stroke="none"/>'),
};
