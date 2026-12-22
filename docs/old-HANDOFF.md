> Old notes, kept for reference. Rules and the current code map are in AGENTS.md. Line numbers and version numbers below are out of date. Files named here may have moved into docs/.

# Wukong — handoff note for another AI assistant

Read this first, then `CLAUDE.md` (detailed technical notes per feature). For the latest trail update and transfer instructions see GEMINI.md and the final sections of CLAUDE.md.

## Current build · Wukong 25 · Mount Lingtai Fangcun with habit progression

This optional edition includes Wukong 24’s habit progression. Read the Owner’s rules, START-HERE.md, AGENTS.md and the last Wukong 25 entry of CLAUDE.md. Open #lingtai for an unsaved lesson replay. Keep art/lingtai.png and both Lingtai scripts alongside the game.

## Previous build · Wukong 24

Read the Owner’s rules, START-HERE.md, the habit progression notes in CLAUDE.md and the AGENTS.md map. The Wukong 23 game now integrates habit-progression-addon.js for Level 1 Story. Keep both scripts together and load the add-on first. See previews/progression for mobile examples.

## Previous build · Wukong 23

Read the Owner’s rules below, then START-HERE.md and the final CLAUDE.md section. The Southern Foothills now have three playable local quests. Start Level 1 story and tap Foothills near Elder Gibbon. Use a fresh /#quests tab for an unsaved replay. Keep START-HERE.md current in every source archive. The village and terrain work from version 22 remain. Historical release notes below reflect those earlier builds.

## Previous build · Wukong 22

The redesigned Southern Foothills and the Monkey Village courtyard are playable in this separate build. See the last section of CLAUDE.md and previews/south/. Start at /#quests for a replay, /#game for story, or /#falls for the summit. The other biomes, main quest progression and save format remain unchanged. Additional side quest lines are still proposals.

## Previous build · Wukong 21

Start at /#today and open Satchel beside the copper balance. Check habits to earn XP and copper. Story travel on Flower-Fruit Mountain also has a Satchel button. Use Start story or Continue story for saved progress. Replays and Unlimited fights have no inventory control. The final CLAUDE.md section documents the new optional save fields and tests. Next up for design review are the Southern Foothills and Peach Blossom Valley. Show Hayden screenshots with each update.

## Previous release · Wukong 20

The summit and playable Water Curtain Cave are integrated. See the last section of CLAUDE.md and previews/. Open /#falls in a fresh tab to replay Quest 4 without saving. The full game starts at /#game. Preserve the Owner’s rules below. The Wukong 19 notes describe the previous release.

## What it is
A habit tracker combined with a 2D action RPG based on *Journey to the West*. Plain HTML/CSS/JavaScript on a single Canvas 2D: no framework, no build step, no dependencies. Works on iPhone Safari (including Add to Home Screen) and desktop.

## How to run
Serve the folder over HTTP (the canvas reads pixel data from the art, so opening the file directly won't work):

```
python3 -m http.server 8000
```

Then open http://localhost:8000/#game

Tests: `node tools/smoke-test.js` needs Node 18+ and Playwright. It covers saves, migration, backups, a full fight, error recovery and offline mode.

## Files
- `index.html`, `style.css`: page and touch layout.
- `app.js` contains all game and habit logic.
- `art/`: painted artwork (webp/gif). `props2.webp` plus `tex-*.webp` are the newest first-map terrain art.
- `sw.js`: offline cache. Bump `VERSION` whenever art changes; the current revision is v15, scoped by registration path.
- `manifest.webmanifest`, `icons/`: Home Screen app.
- `CLAUDE.md`: the developer notes. Keep adding a section for each major change.

## Owner's rules (Hayden) — follow these
- Continue from the existing build. Never rebuild from scratch, and never remove or silently drop features without approval.
- Read and understand the code before changing it. Test before claiming something works. Say clearly which features are implemented and which are only proposed.
- Preserve existing artwork, animations, saves and the backup/export feature. Saves must stay compatible: `localStorage.wukong1`, save version 2. Extend `migrate()` for any save change.
- Keep it 2D (never 3D), lightweight and transferable. Support iPhone Safari and desktop. Prevent page scrolling during gameplay. Support moving and using abilities at the same time (multi-touch).
- Keep the separate unlimited practice mode (`wukongUnlimited`). Keep normal progression balanced.
- Show visual previews before major artwork or environment changes, and wait for approval on major redesigns.
- Use only original, commercially usable designs. Don't copy assets, characters, music, maps or designs from other games.
- Awakening (hero form 2) stays unarmoured. Avoid geometric limbs, disconnected arms, oversized hands, heavy black outlines and mismatched colours.
- Keep updates limited to the first map, Flower-Fruit Mountain (region 0), to keep usage low, unless Hayden asks otherwise.
- Provide complete downloadable source after significant updates, and document them in `CLAUDE.md`.
- Hayden makes new art in Gemini. Ask for props on a flat magenta background, plus seamless textures; then cut them out and integrate them.

## Shipped so far (all in this package)
1. Safety net: save versioning plus `migrate()`, protected writes, error recovery, backup reminder, PWA/offline, smoke test.
2. Painted enemy bodies: all 30 enemies are drawn from their paintings with a soft-bone rig.
3. First map, Flower-Fruit Mountain:
   - river and bridge, collision, monkey village, Water Curtain falls, birthplace stone, rain;
   - puzzles: lantern order, 5 golden peaches, stone pattern, each unlocking a secret.
4. NPC conversations and 2 side quests: Elder Gibbon (visit 3 shrines) and Old Fisher (find his net).
5. Roaming monster packs on the trail. They give small rewards and use a soft loss.
6. Visible weapons per gear tier. Awakening carries a wooden staff.
7. Bold outline removed from the hero's head (done at runtime; the art file is unchanged).
8. Painted terrain for the first map:
   - textured grass, sand trail and stream;
   - planned tree groves and trail edging;
   - set pieces: well, training ground, walled gate, lanterns.
   - Also fixed: the Follow quest auto-walk no longer gets stuck in trees.
9. Rule-based layout for the first map:
   - a 64-unit layout grid (`cellAt`) with path corridors, water, clear interaction space, verges, meadow and woods;
   - props placed by role in `layoutTile`, and side paths (spurs) to the village, shrines, falls, stone, gate and net, with a stepping-stone ford;
   - standing props drawn every frame, sorted by foot line, so Wukong walks behind trees and roofs (`propsView`);
   - natural woods (density glades, size variety, flipping, blended tree types, crown-aware spacing) and crown clearance from paths (`woodTree`, `crownClear`).

10. Approved first-level release with separate pavilion courtyards, a training yard, grouped verges, dynamic lighting, animated Water Curtain Cave and corrected NPC label clipping. See the release section in CLAUDE.md.

Approved changes for the first map include mixed objectives, stealth and four animated attack types. Read the latest CLAUDE.md section for testing details. The owner confirmed touch registration on iPhone. Check scrolling, storage and Home Screen behavior next.

## Save data ids (`collected` in the checkpoint)
| Ids | Meaning |
|---|---|
| 0–9 | Peaches |
| 10–12 | Shrines |
| 20 | Guide blessing |
| 30–32 | Secrets |
| 40–44 | Golden peaches |
| 45 | Lantern puzzle |
| 46 | Stone puzzle |
| 50–52 | Roaming charms |
| 60/61 | Elder quest |
| 64–66 | Fisher quest |
| 70–72 | Optional trail peaches between camps 3–4, 5–6 and 8–9 |
| 80–82 | Reed bundles |
| 83–84 | Young monkey and bridge |
| 85 | Spoke to Subhuti in stage six |
| 86–88 | Warning and safe seals |
| 89–90 | Story lantern sequence in progress |
| 99 | NPC offer migration marker |
| 100–109 | Accepted quests 1–10 |
| 110–111 | First camp cleared, first child reassured |
| 112 | Raft constructed on the south riverbank in Quest 2 |
| 113 | North-bank bridgehead ambush cleared in Quest 3 |
| 114 | Water Curtain Cave completed in Quest 4 |
| 115 | Forest ambush treeline reinforcements triggered in Quest 5 |
| 116 | Training yard dummy drill completed in Quest 6 |
| 117–119 | Stone bridge, hearth and Jade Gatekeeper victory in Quest 4 |
| 120–131 | Optional trail discoveries. See CLAUDE.md for individual IDs. |

Don't reuse these ids.

## Earlier backlog (see GEMINI.md for current focus)
1. Test on a real iPhone (touch, Home Screen, storage).
2. Balance: progression breaks by about day 14, because rewards use lifetime habit totals with low thresholds. Not started; propose before changing.
3. Monster ability animations shipped for the first map. Other regions remain deferred.
4. Commercial preparation: licensing review of all art, store packaging.
5. Painted armour art for the hero.
6. Small gaps:
   - The bridge on the first map is still drawn in code, because a painted bridge needs a top-to-bottom image.
   - The village halls still use older art.
   - NPCs are shown as "!" markers with no portraits.
   - `demons.webp` is loaded but unused.

## NPC quest update
On Flower-Fruit Mountain, follow the gold ! and accept each main quest from its giver. NPC artwork is temporary. Use #game for Story and #quests for the separate unsaved ten-stage replay. Unlimited practice retains the original camp fights. See the NPC quest section of CLAUDE.md for IDs and tests.


## Previous Flower-Fruit Mountain Overhaul (`Wukong-19`)
All changes below are scoped strictly to **Level 1 (Flower-Fruit Mountain, region 0, level 0)**; saves (`localStorage.wukong1` v2), checkpoint world 4, `wukongUnlimited`, quests 1–10, and regions 1–9 are untouched.
- **6-Tier Northern China Elevation Biomes (`firstMap.biomes`):** Southern Foothills (`220 m`), Peach Blossom Valley (`450 m`), Jade River Basin (`680 m`), Bamboo Gorge (`950 m`), Subhuti Pine Terrace (`1,200 m`), and Northern Ravine (`1,480 m`) with elliptical masks (`ellipseMask()`), elevation banners, and Sea of Clouds mist.
- **New Modular Art Assets (`art/`):**
  - `art/biome-flora.webp` (27 lore-accurate flora & ambient fauna sprites)
  - `art/biome-env.webp` (38 modular environment props, including 8 watercolor snow-capped upper-mountain variants)
  - `art/tex-snow.webp` (512×512 seamless Fresh Alpine Powder texture) plus `tex-foothills.webp`, `tex-river.webp`, `tex-bamboo.webp`, `tex-pine.webp`, `tex-ravine.webp` (all precached in `sw.js` `wukong-v7`).
- **Procedural 2.5D Floor, Terraces & Gutters (`app.js`):**
  - Organic rotated/flipped texture splatting (`splatTex()`) eliminating repeating wallpaper grids.
  - Connected winding 2.5D hillside terrace ledges (`paintMountainTerraces()`).
  - Junction-clean eroded scalloped trail banks & gutters (`paintCarvedBanks()`, `resampleRoute()`, `destination-out` road/spur punch-out).
  - Soft feathered dappled canopy shadows + clustered base micro-details around trees and rocks.
- **Elevation Weather & 6-Biome Reactive Footsteps (`weather()`, `walkView()`):** Warm valley rain transitions into 3-layer alpine snowfall in upper zones, and Wukong's stride leaves biome-reactive footprints & particles across all 6 surfaces (dirt, petals, wet river ripples, bamboo loam, pine needles/frost, and deep powder snow).
- **Map-Matched World Landmarks (`Wukong-18`):** Central massive twin-cascade Water Curtain Falls at `[50, 34]` with outlet stream to Jade River, carved Stone Arch Bridge + Western Bamboo Footbridge, expanded Monkey Village town, and 6 spur-connected temples/pavilions/hamlets matching the overview map.
- **Massive Central Falls, Snowy Map & Snowline Fix (`Wukong-19`):** Multi-screen 1,240 px twin-cascade cliff & jade plunge pool at `[50, 34]`, snowy northern summit painted on `art/east.webp` (`wukong-v8`), and snowline-safe bank/ground transitions.
