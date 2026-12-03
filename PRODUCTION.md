# DREAM WORLD — Master Production Checklist

Scope source: *Complete Game Development Master Blueprint* (5 episodes + finale).

Legend: `[x]` built, reachable in normal play, smoke-tested in headless Chrome ·
`[~]` built and playable, needs human playtest / tuning · `[ ]` not done

Testing note: automated checks run in headless Chrome on SwiftShader (software GPU).
Every world loads, every mini-game completes on autoplay with no runtime errors, and
the finale choice records an ending. Nothing has been playtested on a real phone yet.

---

## Rendering

- [x] `WebGPURenderer` (three/webgpu) with a TSL composite pass. It falls back to WebGL2 by
      itself when the browser has no WebGPU (`?webgl` forces WebGL2).
- [x] Ink lines from view normals + linear depth, hand-drawn wobble, breathing line width
- [x] Shadow hatching, illustrated grade, paper grain and blotches, barrel lens, Focus Mode, fades
- [x] Auto-fallback: a WebGPU device error or device loss switches to WebGL2 once, and the
      choice is remembered (localStorage `dw-gpu-fallback`)
- [~] The WebGPU backend was verified with render-target readback only. The headless capture can't
      show a WebGPU canvas, so it still needs a look on a real Chrome/Edge/Android device.

## Systems

- [x] Episode + level registry, unlock chain, Episode Selector with direct-play buttons per activity
- [x] Save v3 (memories, achievements, mini-game records, endings) with v2 migration
- [x] Memory Archive (memories + achievements tabs), memory/achievement toasts
- [x] Memory Board (finale connect puzzle), 23 achievements tied to gameplay
- [x] Free Play menu (any unlocked mini-game, no story save)
- [x] Localization ID + EN, with key parity checked across all six locale files
- [x] Developer Mode, unlock-all (`?unlock`)
- [ ] Dev save-state inspector
- [ ] Separate music / dialogue volume, subtitles toggle

## Ep01 — The First Shift
- [x] Complete (memory hooks added)

## Ep02 — Nostalgia
- [x] L1 kampung: three separate stations (Lompat Tali, Kelereng, Petak Umpet), extra kids
- [x] Taplak Gunung (+ Tutorial mode, no lives) · Congklak · Arena Gasing

## Ep03 — The Last Class
- [x] School + classroom worlds, 4 levels
- [x] Ular Naga (rhythm tail + gate round) · ABC Lima Dasar (offline word list) · Bentengan
- [x] Missing Student investigation (evidence quiz)

## Ep04 — The House That Remembers
- [x] House world, 4 levels; puzzles: furniture match, sounds, places, timeline order, box code

## Ep05 — The Neverending Festival
- [x] Festival world, 4 levels, tokens
- [x] Ring Toss / Target / Balloon booths · Fishing pond · Bedug drum competition (Midnight Show)
- [~] Difficulty tuning for Fishing and Bedug (autoplay passes; human timing untested)

## Finale — The Final Memory
- [x] Archive, Memory Board, Original Dream, Dawn worlds; life-order puzzle
- [x] Final choice (Archive / Bring Home) → ending text → summary → menu; ending recorded

## Known issues / next
- Character art is still procedural blocky (GLB pipeline in ASSETS.md)
- Audio is synthesised; no voice-over
- Archive screen scrolls on small landscape phones

## Revision batch 2 (Dec 2026)
- Touch pad: only stick + **A** (interact) / **B** (jump) + SELECT/START. L1, right stick, △□ removed; hint strings auto-switch ✕/○ → B/A on touch.
- Camera: one-finger/mouse drag orbits, pinch/wheel zooms, 🎥 button in every mini-game HUD (works over aim layers); `Game._applyMgOrbit` layers user orbit/zoom on top of every mini-game camera.
- Gestures: Taplak = swipe up to throw (sideways = aim, length+speed = power); Kelereng = pull down + release slingshot. `input.gesture` / `gestureOwner` expose swipe data.
- Ular Naga: gate kids stand either side of the path, hands clasped overhead (`arch` pose); snake walks under.
- Ball: `world/BallPhysics.js` (gravity, bounce, friction, wall reflection, sub-steps, blob shadow).
- Bicycle: interact → ride (A to dismount), wheels spin, pedal pose.
- Fishing pond: lip, lily pads, bucket with fish, stool, net.
- New hero (slim, black tousled hair, red tee, black jeans, red/white high-tops, red watch) + Avatar screen (main/pause menu): gender, skin, hair, top, outer, bottom, shoes, accessories; saved in localStorage.
- Audio: generative per-episode BGM (`AudioManager.setMusic`) + Music slider.
- Fixes: ground z-fighting (layered offsets), soles 7 cm under ground (all characters), veranda/bridge heights, robust resize (visualViewport/orientation/dvh).

## Hero GLB (rigged character from Rama's reference)
- `public/models/hero.glb` (2.9 MB, WebP textures): Rama's uploaded `boy.glb` (116 MB, unrigged) cleaned, rigged (Hips/Spine/Chest/Neck/Head, arms, legs, feet) and exported with Idle/Walk/Run clips.
- `src/player/HeroModel.js` loads it, swaps in toon materials, and retargets CharacterModel's procedural pose pivots onto the skeleton, so every pose (sit, ride, throw, arch, flick, …) works unchanged.
- Avatar screen: "Model" chips — Rama (3D, default) / Buat sendiri (the old procedural custom avatar).
- Fix: `CharacterModel.update` used `L.height` (undefined) in the sit pose, producing NaN body height.
