# Wukong (AGENTS.md, for ChatGPT and Codex)
A habit tracker plus a 2D action RPG based on Journey to the West. Plain HTML, CSS and JavaScript on one Canvas 2D, no build step. Serve the folder with `python3 -m http.server 8000` and open http://localhost:8000/#game. Read HANDOFF.md for the owner's rules before changing anything.

## How to work cheaply (read this first)
app.js is about 7,400 dense lines (around 105,000 tokens), and CLAUDE.md is about 17,000 tokens. Reading either whole uses a big share of a session's budget, so:
1. Read this file first, then HANDOFF.md (the owner's rules) and START-HERE.md (the current version). CLAUDE.md is a long history log of past updates: find the part you need by searching its heading or a function name, and read just that section.
2. Jump to code with `grep -n "function name(" app.js`, then read only that range (for example `sed -n '4418,4525p' app.js`). Read 50 to 150 lines at a time.
3. Never read the whole of app.js, the art files, `previews/` or `test-results.txt` unless asked. Run only the test in `tools/` that covers what you changed.
4. Line numbers drift after edits, so trust function names over numbers. After a change that adds, removes or moves functions, refresh the line numbers in the map. This command lists every top-level function and constant with its line:
   `grep -nE '^ ?(async )?function [A-Za-z0-9_$]+|^(const|let) [A-Za-z0-9_$]+ ?=' app.js`
5. When a feature is added, add one line for it to the map, and add its notes at the end of CLAUDE.md.
6. CLAUDE.md holds the same rules and map for Claude. GEMINI.md points here. When you update the map here, copy it to CLAUDE.md.

## Code map of app.js
Line numbers as of Wukong 25 · Mountain lighting, app.js 7,383 lines.

| Lines | System | Key names |
|---|---|---|
| game-hud.js / style.css | Compact live HUD | `expand`, `refreshDetails`, `frame`, `note`. The original action moves into the open card. Test with tools/compact-hud-test.js. |
| mountain-render.js | Level 1 lighting and grounded props | `sky`, `weather`, `prop`, `cutout`, `shadow`, `shrine`. See game-hud.js, fort-art.js and app.js `terrain`, `walkView`, `mountainLight`, `paint`. |
| mob-animator.js | Foothills combat poses and effects | `MobAnimator.begin`, `hit`, `strike`, `contact`, `summon`, `tick`, `body`, `hero`, `camera`, `effects`, `debugTestMobAnim`. See fighter.js, fort-art.js and app.js 5788–5808, 6122, 6562, 6694–6712. |
| bird-map.js | Story map and objectives | `BirdMap.frame`, `shrine`, `Fighter.track`, `enterNearby`, `launch`. See app.js 3720, 3829, 3875–3878, 4516, 6687 and 6768–6773. |
| fort-art.js | Fighter camp art | `place`, `blocks`, `ground`, `draw`, `body`, `impact`. See app.js 921, 2903, 3268, 5200, 5788, fighter.js and game-hud.js. |
| fighter.js | Level 1 gauntlet | `install`, `objective`, `begin`, `hit`, `tick`, `rank`, `reset`, `cleared`, `launch`. See app.js 383–425, 1034–1040, 4513–4616, 6561–6666 and game-hud.js. |
| 1–53 | Setup and saves | `$`, `SAVE_VERSION`, `freshSave`, `migrate`, `persist` |
| 54–170 | Habit tracker UI and copper | habitAdapter, `key` (date key), `esc`, `rewards`, `score`, `popup`, `draw` (main page), `cleanCount`, `migrateSatchel`, `fullDay`, `fullStreak`, `copperRate`, `toggle`, `checkHabit`, `walletView`, `copperHelp`, `evolution`, `historyView`, `edit`, `prefs` |
| 171–197 | Settings and backups | `settings`, `backup` (export), `showNotice`, `snoozeBackup`, `restore` (import), `freeMode`, `practiceGift` |
| 198–279 | Mountain replay and story offers | `mountainReplay`, `startMountainReplay`, `exitMountainReplay`, `storySpeakers`, `storyOffers`, `pendingOffer`, `inReach`, `offerStory`, `deferStory`, `acceptStory`, `drawOffer` |
| 280–310 | Gifts and practice arena | `gift`, `setGift`, `bossGift`, `pickGift`, `arenaWins`, `setFree`, `resetPractice` |
| 311–443 | Game entry, router, fights | `adventure`, `refreshStats`, `route` (hash router incl. #falls, #quests, #trails, #stealth), `pauseFight`, `menu`, `startFight`, `stages`, `unlimited`, `makePack` |
| 444–641 | Enemy shape bodies (fallback) | `enemyRig`, `stride`, `patrol`, `beastBody` and helpers (`shape`, `joint`, `oval`, `cloth`, `metal`, `face`, `leg`, `wing`, `arm`) |
| 642–968 | Painted enemy rigs and mountain poses | `paintedRigs`, `paintedPlans`, `autoRig`, `rigPose`, `rigMeshes`, `rigClean`, `rigMesh`, `rigBend`, `mountainPose`, `mountainCue`, `paintedBody` |
| 969–1101 | Roaming and opening patrols | `roamSegments`, `roamPack`, `roamFoes`, `openingPacks`, `patrolOffsets`, `areaPatrol`, `roamTick`, `engageRoam`, `roamDone` |
| 1102–1152 | Engage, retreat, waves | `engage`, `leash`, `withdraw`, `upgrade`, `waveDone`, `blessings` |
| 1153–1240 | Story, gear, checkpoints | `books`, `volume`, `quest`, `gear`, `habitsDone`, `equipped`, `equip`, `armory`, `saveQuest`, `storyNote`, `toggleMap`, `grove` |
| 1241–1358 | Regions, atlas, art loading | `regions`, `props`, `atlas`, `tactics`, `guideLines`, `themes`, `fieldTheme`, `asset`, `places`, `castPortrait`, `guidePoint` |
| 1359–1450 | NPC talks and side quests | `people` (dialogue trees), `deeds`, `has`, `shrinesLit`, `talk`, `talkPick`, `folkView`, `talkGuide` |
| 1451–1499 | Atlas drawing | `drawAtlas` |
| 1500–1561 | Painted textures, biome art, sprites | `props2`, `envArt`, `biomeArt`, `props2Rects`, `tex`, `sprite`, `unitsPerMetre`, `terrain` |
| 1562–1582 | Map 1 layout constants | `firstMap` |
| 1583–1842 | Southern Foothills terrain (Wukong 22–23) | `foothills` (`zone`, `slope`, `coverage`, `mask`, `patches`, `meadow`, `paths`, `trails`) |
| 1843–2115 | Map 1 features (river, village, secrets, sites) | `firstMapFeatures`, `drawAnimalTracks` |
| 2116–2621 | Ground, trails and banks | `paintGround`, `trailStyle`, `strokePathStyled`, `bankWobble`, `bankPalette`, `resampleRoute`, `paintCarvedBanks`, `ellipseMask`, `paintTrail`, `propSolid`, `solidSize` |
| 2622–3014 | World build, scenery, collision | `mapBuild`, `noise`, `scatter`, `pathDist`, `nearPath`, `cellAt`, `roadside`, `woodTree`, `crownClear`, `vergeGroup`, `layoutTile`, `tall`, `solids`, `onFord`, `onBridge`, `solid`, `splatTex`, `paintMountainTerraces` |
| 3015–3322 | Tile renderer | `render` (nested, draws each terrain tile) |
| 3323–3501 | Trail life (birds, fish, peaches) | `waysideStories`, `planTrailLife`, `trailLifeTick`, `trailBird`, `trailFish`, `trailWings`, `peachLight`, `trailLifeView` |
| 3502–3718 | Optional trail stops and jade chests | `jadeIds`, `trailStops`, `thirdWatch`, `trailNight`, `trailTick`, `trailPause`, `trailCard`, `trailJournal`, `trailReward`, `trailEncounter`, `trailVisit`, `jadeChest`, `drawTrailStops`, `trailCompass` |
| 3719–3892 | Map 1 story quests 1–10 | `openLand`, `mountainStages`, `mountainRoute`, `mission`, `markStory`, `completeStory`, `buildRaftComplete`, `startCrossingAmbush` |
| 3893–4095 | Quest 4 hall and Jade Lion duel | `hallStops`, `enterHall`, `leaveHall`, `hallGoal`, `hallAction`, `wakeLion`, `settleLion`, `hallWalkable`, `hallWalk`, `confineDuel`, `drawJadeLion`, `hallView`, `gateChoice`, `knockPanel` |
| 4096–4136 | Quest 9 stealth (sentries, cover) | `sightRange`, `sentry`, `coverAt`, `inSight`, `drawBrush` |
| 4137–4514 | Mission logic, rescue, raft, objectives | `missionTick`, `rescueChild`, `missionAction`, `nearestLeg`, `trailBearing`, `routePoint`, `childrenView`, `drawRaft`, `objectiveView`, `goal` |
| 4515–4637 | Exploration and movement | `explore` (movement, Follow quest), `mapLabel` |
| 4638–4699 | Puzzles | `puzzles`, `puzzleView` |
| 4700–5054 | Water Curtain Cave, falls and summit lake | `escarpment`, `cliffSolid`, `mountainArt` (falls, `stream`, `cascade`, `splash`, `pool`, `spillBeds`, `lakeFlow`, `spill`, `accents`, `ground`, `animate`) |
| 5055–5194 | Water, weather, day and night light | `waterLife`, `mountainTime`, `skyKeys`, `lightStamp`, `fireLight`, `mountainLight` |
| 5195–5229 | Props in front or behind, peak overview | `propsView`, `peakTerrain`, `nearPeak`, `togglePeak`, `ridgeView` |
| 5230–5417 | Overworld drawing | `walkView` |
| 5418–5674 | Battle and enemy AI | `battlefield`, `attacks`, `nextMove`, `planAttack`, `landAttack`, `monsterTick`, `enemyMagic`, `rushTrail`, `warnings`, `breakPlans`, `loreGuide` |
| 5675–5696 | Fight end | `finish`, `dist`, `moves`, `beasts` |
| 5697–5779 | 72 transformations | `forms72`, `formLock`, `formBar`, `transform`, `revert`, `animalMove`, `tickForms`, `drawAnimal` |
| 5780–5808 | Enemy portrait drawing | `foesArt`, `chapters`, `chapter`, `drawFoe`, `foeInfo` |
| 5809–5851 | Cloud somersault | `launchCloud`, `cloudPoint`, `tickCloud`, `drawCloud` |
| 5852–5899 | Abilities and stone form | `arts`, `stoneButton`, `stoneForm`, `drawStone` |
| 5900–5972 | HUD and skill bar | `requiredStage`, `lockReason`, `skillbar`, `keyButton`, `layoutHUD`, `syncViewport`, `resizeViewport`, `watchResolution`, `focusHUD`, `codex`, `protection`, `magicHit`, `cast` |
| 5973–6157 | Ability effects | `tickArts`, `strokeFX`, `tiger`, `showArts`, `burst`, `deck`, `attackNow` |
| 6158–6438 | Hero drawing (forms, arms, armour, faces) | `infant`, `gallery`, `chooseForm`, `anchors`, `armPose`, `renderArm`, `paintedHand`, `suit`, `lowerBody`, `portraits`, `cleanFace`, `portrait`, `babySprite`, `pose`, `hand` |
| 6439–6557 | Weapons and hero sprite | `weaponTier`, `shadedRod`, `metalCap`, `heldWeapon`, `knuckles`, `heroSprite` |
| 6558–6666 | Game step (per-frame update) | `spareImpSeed`, `step`, `hurt` |
| 6667–6736 | Battle scene painting | `circle`, `locationName`, `scenery`, `paint` |
| 6737–6825 | Input, main loop, error recovery | `point`, touch and pointer handlers, `frame`, `gameFault` |
| 6826–7184 | Southern Foothills camp and quests (Wukong 23) | `southCamp` (`setup`, `ground`, `available`, `routeTo`, `steer`, `prompt`, `action`, `save`, `card`, `guide`, `services`, `trade`, `visit`, `afterFight`) |
| 7185–7379 | Satchel (inventory, berries, HUD pin) | `satchel` (`inventory`, `render`, `sync`, `open`, `close`, `commit`, `current`) |
| 7380–7383 | Service worker registration |  |

**Level 1 habit progression** uses `habit-progression-addon.js` before app.js. See `cultivationView` (61), `combatModifiers` through `reinforcement` (1029–1057), `gearLimit` (1188), `finish`, `magicHit`, `infant`, `step`, `southCamp.ready` and `satchel.battlePanel` (7354). Run tools/progression-test.js after balance changes.

**Mount Lingtai** uses `lingtai-interlude-spec.js` for the layout and `lingtai.js` for transitions, local navigation, collision, art, cards and the atlas. In app.js see `storySpeaker` (224), `startFight` (383), `waveDone` (1131), `saveQuest` (1205) and `travelHUD` (5387). Run tools/lingtai-test.js.

Other files: `index.html` (page layout and dialogs), `style.css` (touch layout), `sw.js` (offline cache, bump `VERSION` when art changes), `tools/*-test.js` (one test per feature, such as `camp-test.js`, `foothills-test.js`, `satchel-test.js`, `cave-test.js`), `art/` (images, never read as text), `HANDOFF.md` (owner's rules), `START-HERE.md` (what the current version adds and how to play it).

Common jobs and where to look:
- Save format change: `migrate`, `SAVE_VERSION` (1–53), then `saveQuest` (1205).
- Habit rewards or copper: `checkHabit`, `copperRate` (114–157), shop in `satchel` (7206).
- Southern Foothills quests, camp, trade: `southCamp` (6851), terrain in `foothills` (1573).
- A map 1 main quest: `mountainStages`, `mission` (3723–3880), then `missionTick`, `missionAction` (4125–4342).
- Movement or Follow quest: `explore` (4503), route help in `trailBearing`, `routePoint` (4354–4378).
- Map 1 scenery, trails or collision: `firstMapFeatures` (1831), `paintTrail` (2510), `layoutTile`, `solids` (2841–2935).
- Waterfall, cave or lake: `mountainArt` (4695).
- An enemy's look or animation: `paintedPlans`, `paintedRigs` (648–690), fallback `beastBody` (497).
- Fight balance or enemy attacks: `planAttack`, `landAttack`, `monsterTick` (5504–5581), rewards in `finish` (5729).
- Talks and side quests: `people`, `talkPick` (1359–1409), story offers (212–279).
- Hero look or weapons: `heroSprite`, `heldWeapon` (6473–6591).

## Using ChatGPT in the browser (no folder access)
- Upload this AGENTS.md, HANDOFF.md and START-HERE.md, not app.js or the whole zip.
- Ask which function and lines it needs, then paste only that part of app.js (open it in a text editor and copy those lines).
- Ask for the changed function back in full, not the whole file, and paste it over the old one.
- After a big update, ask it to refresh the line numbers in this map using the grep command above.


## Name and hosting (2026-12-18)
The app is named **Wukong's Vow** (index.html title, header, apple-mobile-web-app-title; manifest name and short_name). Save keys are unchanged (`wukong1`, `wukongUnlimited`). The game is hosted on GitHub Pages at https://choyb30.github.io/wukong/ from the gh-pages branch of choyb30/wukong; push updates to both main and gh-pages. Bump `VERSION` in sw.js on each release (now v26). Each ChatGPT build so far shipped with the frame rate pass re-applied; `terrain()` and its prefetch also cover the HUD side wings (`gameHUD.wing`). From Wukong 28 the first map draws props through `MountainRender.prop` (its own cut-out cache); `spriteCut`/`cutImage` cover the rest. New builds from ChatGPT must keep `spriteCut`/`cutImage`, the `tall()` memo and `tileCacheSize`.

## Frame rate pass (2026-12-18)
Hayden reported low FPS on iPhone. Drawing was about 97% of each frame; game logic about 3%. Visuals, animation, gameplay and saves are unchanged.
- `sprite()` now draws through `cutImage()`/`spriteCut()`: each sprite rect is copied once from its large sheet (props2, biome-env, biome-flora, grove, places) into its own small canvas, and drawn from there. Same source pixels, so output matches (tiny resampling differences on a few small, heavily shrunk sprites). In Chromium at iPhone 13 size with 2x CPU slowdown, script time per frame fell from about 16 ms to about 3 ms.
- `tall()` returns the same list for both `propsView` calls in a frame (keyed on `last` and the query window) instead of rebuilding and sorting it twice.
- `terrain()` keeps up to `tileCacheSize` (20) tiles. On frames that paint no new tile it paints one tile just outside the view, ahead of the direction of travel (`m.tileLook`), so crossing a tile corner no longer paints two or three tiles in one frame. Worst stutter roughly halved in tests. Skipped inside Lingtai.
- `render()` skips texture splats that fall wholly outside the tile.
- Tried and dropped: caching the `mountainLight` colour wash at quarter size (slower). Not changed: `renderArm` (16 clipped strips per arm); after the sprite change it costs under 0.5 ms a frame in Chromium. Revisit only if a real iPhone still lags in fights.
- Measured in headless Chromium, which draws canvases in software; a real iPhone draws on the GPU, so its numbers will differ. Profiling scripts are not in the repo.
- sw.js loads code with cache:'no-cache' and installs with cache:'reload', so phones see updates straight away. Keep this.
