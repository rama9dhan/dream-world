# Asset gaps: what's missing and what to use

Everything in the prototype is procedural: code-built geometry, canvas textures and synthesized audio. That keeps it light (about 170 KB gzipped JS, with no model files). The list below is ordered by how much each item would lift the game.

| # | Missing | Why it matters | Recommended solution |
|---|---------|----------------|----------------------|
| 1 | **Rigged player + 2 NPC characters** (GLB, ~5–8k tris each) | The procedural "capsule people" read fine at a distance, but faces and hands look basic up close and in dialogue. | **Build them yourself in Maya.** Export glTF/GLB with one skeleton shared by all three. Swap them in through `CharacterModel` (same feet-at-origin, +Z-forward convention). Keep hair and clothes as separate meshes so the toon outline catches them. |
| 2 | **Animation clips**: idle, walk, run, jump, sit-idle, sit-typing, talk gesture, look-around | Hand-keyed motion will beat the procedural sine cycles by a wide margin. | Key them in Maya at 30 fps, roughly 0.5 m/s walk and 4.5 m/s run, and export as GLB animation clips. The controller already supplies `speed`, `airborne` and `pose`, so it maps straight onto an `AnimationMixer` blend. |
| 3 | **Hero props as GLB**: CRT terminal, office chair, desk pod, supervisor desk | These are the most-seen objects. Bevelled edges give the ink pass much nicer silhouettes. | Model low-poly with flat colours, no PBR. A vertex-colour or 64 px palette texture matches the toon ramp. Each prop already has a footprint collider in `props.js`, so a replacement only has to match that size. |
| 4 | **Ambient audio loops**: fluorescent hum, HVAC, distant typing, elevator ding, 2–3 music cues | The synthesized ambience works but is thin. | Freesound.org (check each file's licence, prefer CC0) or record your own. Encode as OGG + M4A for iOS, 44.1 kHz, about −18 LUFS. `AudioManager.play()` is the swap point. |
| 5 | **Footsteps on carpet vs. linoleum** (4 variations each) | Small change, big gain in feel. | Record or source CC0 sets. The reception floor already has a separate surface, ready for a material check. |
| 6 | **Painted sky panorama** for the impossible windows | The current sky is canvas brush strokes. A painted one would be the "wow" view. | Paint a 2048×1024 image in the CURIOSIVERSE palette, or generate a draft and paint over it. Drop it in `skyTexture()`. |
| 7 | **UI SFX pack** (blips, stamps, paper) | Synthesized blips are fine but generic. | A CC0 UI pack, or Foley recordings of a real keyboard, rubber stamp and paper rustle. |
| 8 | **PWA icons** (192/512 PNG + maskable) | Needed for "Add to Home Screen" polish. | Export from `public/icon.svg`. |

## Technical budget per asset (mobile-safe)

- Characters: ≤ 8k triangles, 1 material, ≤ 30 bones
- Props: ≤ 1.5k triangles each, shared palette texture
- Whole room: ≤ 150k triangles and ≤ 150 draw calls (the ink pass renders the scene twice)
- Textures: ≤ 1024 px. Use KTX2/Basis if they grow
- Compress GLBs with `gltf-transform optimize --compress meshopt`

## Not needed

- PBR materials or normal maps: the toon ramp and ink pass ignore most of that detail.
- A physics engine: the 2D collision world is enough for indoor exploration.
