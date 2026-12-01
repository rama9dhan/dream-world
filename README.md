# DREAM WORLD — browser prototype (v0.2)

Episodic third-person dream mystery. Three.js + Vite, procedural toon/ink look,
runs on desktop, phone and tablet (keyboard/mouse, gamepad, touch DualShock).

```
npm install
npm run dev        # http://localhost:5173  (+ /preview.html = character viewer)
npm run build      # static build in dist/
```

## Content
- **Episode 01 – The First Shift** (Dream Department office): L1 Wake Up · L2 First Assignment ·
  L3 Something Is Wrong · L4 Hidden Records (archive) · L5 Observation.
- **Episode 02 – The Nostalgia** (kampung at dusk): L1 The Old Neighborhood · L2 Taplak Gunung ·
  L3 Congklak · L4 Spin-Top Arena. Ep02 unlocks after finishing Ep01 (normal progression).

## Developer Mode
`F1`, or open with `?debug=1` (tap the orange DEV badge on phones).
Deep link: `?debug=1&episode=ep02&level=l2` · straight into a mini-game: `&minigame=1` · hide panel: `&panel=0`.
Dev Mode reads/writes **only** `dreamworld.progress.dev.v2`; player progress lives in
`dreamworld.progress.player.v2` and is never touched by dev tools.

## Adding an episode / level / mini-game (no UI code changes)
1. `src/data/episodes/ep03.js` — copy ep02.js: `worlds`, `levels` (spawn, preset, start commands,
   devComplete, teleport points), npcs, interactables. Layout in its own file.
2. Register it in `src/data/registry.js`.
3. Text: add `episodes.ep03`, `gameplay.ep03`, `dialogue.ep03` to `src/locales/{id,en}/*.json`.
4. New world type? Implement the Environment interface and add it to `src/world/worlds.js`.
5. New mini-game? Subclass `src/minigames/MiniGame.js`, add an entry (options schema + host level)
   to `src/minigames/registry.js`, add `minigames.<id>` text. Setup screen, Episode Selector TEST
   button and Dev Panel pick it up automatically.

## Localisation
`src/locales/<lang>/{common,menu,episodes,gameplay,minigames,dialogue}.json` — Indonesian is the
default. Add a language: new folder + an entry in `LANGUAGES` (`src/i18n/i18n.js`).
Dev Panel shows the number of missing keys for the current language.

## Interact with anything
Prop types listed in `src/systems/GenericInteractions.js` (chairs, benches, plants, doors, cats,
balls, lanterns…) are interactable everywhere automatically; their lines live in
`gameplay.generic.*`.

## Characters
Procedural stand-ins in `src/data/characters.js` (player + NPC looks). See ASSETS.md for swapping
in your own GLB models (Maya → FBX/GLB, Y-up, metres, ~1.65 m, baked cycles).

## Tests
`tests/run.mjs <menu|kampung|taplak|congklak|gasing|ep01|iso|mobile>` (Playwright, headless Chrome).

## Deploy
Auto-deployed to Vercel on every push to `main` (framework: Vite, output: `dist`).
