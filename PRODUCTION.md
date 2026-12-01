# DREAM WORLD — Master Production Checklist

Source of truth for scope: *Complete Game Development Master Blueprint* (5 episodes + finale).
A box is ticked only when the feature can be reached through normal play, works,
has success and failure states, saves progress, and has been tested.

Legend: `[x]` done & tested · `[~]` built, needs polish/verification · `[ ]` not started

---

## Phase 0 — Audit (done)

**Stack:** Vite 8 · Three.js 0.187 · vanilla ES modules · WebGL2 · localStorage.
**Rendering:** custom toon materials → colour+normal render targets → GLSL composite
(depth/normal ink lines, grain, focus mode, fades). Procedural geometry and canvas
textures, with no external art assets yet.
**Renderer decision:** stay on `WebGLRenderer` (WebGL2) for now. The post pipeline is
hand-written GLSL; moving to `WebGPURenderer` means rewriting it in TSL. That is worth doing once
the look is locked (Phase 8), not before. WebGL2 already runs on every target browser.
**Architecture:** data-driven episodes (command lists), `EPISODES` registry,
`MINIGAMES` registry with auto-generated setup UI, ProgressStore (player/dev split),
i18n (`src/locales/{id,en}`), Developer Mode (F1 / `?debug=1`), virtual pad editor.
**Known limits:** characters are procedural (GLB pipeline documented in ASSETS.md);
audio is synthesised; no Memory Archive / Memory Board / Achievements yet.

---

## Phase 1 — Foundation

- [x] Episode + level registry, unlock chain, Episode Selector (BERKAS KASUS)
- [x] Save system v2, separate dev store, legacy migration
- [x] Developer Mode: load/restart level, teleport, free cam, god mode, spawn/remove NPC,
      skip/complete objective, start/restart mini-game, simulate win/lose, reset test data
- [ ] Developer Mode: save-state inspector
- [x] Localization ID (default) + EN, instant switch
- [x] Unlock-all toggle (Settings / `?unlock=1`)
- [ ] Memory Archive (photos, documents, audio, objects, clues) — cross-episode
- [ ] Memory Board (finale) data model
- [ ] Achievement system (real gameplay triggers) + UI
- [ ] Audio: separate music / dialogue volume, subtitles toggle
- [ ] Mobile: Inventory + Inspect buttons on the virtual pad

## Phase 2 — Visual style prototype (Messenger-inspired, Indonesian)

- [x] Global style pass: 2-tone cel ramp, hand-drawn line wobble, painted gouache sky,
      wide-angle barrel lens (HUD anchors corrected), muted grade with teal darks
- [ ] Kampung re-dress (clay tiles, concrete gang, electric poles/cables, warung, pos ronda)
- [ ] Character shading consistency pass
- [ ] **Visual direction approved by Rama** ← gate before large-scale environment work

## Episode 01 — The First Shift (office)

- [x] L1 Wake Up · [x] L2 First Assignment (Dream Classification) · [x] L3 Something Is Wrong
- [x] L4 Hidden Records · [x] L5 Observation · [x] Ending "Employee 014 has already completed this shift"
- [ ] Memory Archive entries for ep01 clues

## Episode 02 — Nostalgia (kampung, menjelang magrib)

- [x] L1 Kampung Lama — exploration, Mbah Sum, kids
  - [x] Petak Umpet — seek mode (count, hiders hide, LOS spotting, "hong" sneaks, timer, rounds) + hide mode (NPC seeker patrol, spotting, race to base); tested both
  - [x] Kelereng — circle ruleset (aim, spot, power, 2D marble physics, capture, "mati" penalty, bonus shot, NPC AI, 1–2 opponents); tested full match
  - [x] Lompat Tali — 2 NPC rope holders, turning rope, frame-rate-independent jump check, speed ramp, lives, target; tested win + lose
  - [x] All three required (counter 0/3) before Level 01 completes → offers Taplak; tested
  - [ ] Touch-device playtest by Rama
- [x] L2 Taplak Gunung — throw / hop / pick-up, modes, NPCs, win/lose
  - [ ] Board matched to supplied 9-box + semicircle diagram (currently 8 + gunung)
  - [ ] Tutorial mode
- [x] L3 Congklak — 7×7 rules, capture, extra turns, NPC Mbah Sum
  - [ ] Tutorial mode
- [x] L4 Arena Gasing — aim/power/launch, battle, NPCs
  - [ ] "Prepare the string" step + spin-stability input
- [ ] Episode ending + memory clue

## Episode 03 — The Last Class (SD)

- [ ] School environment: gate, classroom 6B, corridors, playground, canteen, library, teacher's room
- [ ] L1 The School Gate — Ular Naga
- [ ] L2 Class 6B — ABC Lima Dasar (offline curated vocabulary)
- [ ] L3 The Playground — Bentengan (solo vs NPC)
- [ ] L4 Missing Student — investigation (desk, attendance, notebooks, photos, evidence linking)
- [ ] Ending + memory clue

## Episode 04 — The House That Remembers

- [ ] House environment: front door, living room, kitchen, bedroom, corridors
- [ ] L1 Front Door — keys, unlocking, first photo, anomalies
- [ ] L2 Living Room — furniture reconstruction, photo matching, hidden compartment, radio
- [ ] L3 Bedroom — drawers, letters, sound recognition, memory reconstruction
- [ ] L4 Family Album — photo→location matching, chronological timeline, final document
- [ ] Ending + memory clue

## Episode 05 — The Neverending Festival (pasar malam)

- [ ] Festival environment: stalls, booths, lights, komedi putar, kora-kora, stage
- [ ] Token economy
- [ ] L1 Festival Entrance — map, tokens, unlock booths, first clue
- [ ] L2 Game Booths — Ring Toss · Target Challenge · Balloon Pop
- [ ] L3 Fishing Pond — bait, cast, bite timing, reel, fish types
- [ ] L4 Midnight Show — final competition, festival puzzle, ending
- [ ] Ending + memory clue

## Finale — The Final Memory

- [ ] L1 Return to the Archive — new archive wing, Employee 014 records
- [ ] L2 Memory Connection — Memory Board linking clues from all five episodes
- [ ] L3 The Original Dream — morphing environment built from all five worlds
- [ ] L4 The Final Memory — reveal, final choice, ending cinematic, post-game summary
- [ ] Final completion saved; achievements recognised

## Phase 8–9 — Polish & full-game test

- [ ] Fresh-save full playthrough E01→Finale
- [ ] Desktop Chrome / Safari · Mobile Chrome / Safari
- [ ] WebGPU evaluation / migration
- [ ] Performance budget on mid-range phone

---

## Deploy rule

`main` → production (dream-world-dun.vercel.app). Work lands on branch `dev`
first (Vercel preview URL). It is merged to `main` only after testing.
