> Old notes, kept for reference. Rules and the current code map are in AGENTS.md. Line numbers and version numbers below are out of date. Files named here may have moved into docs/.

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
The East Sea row references v47. Older ranges below refer to the Mountain lighting build. Search for the listed function names.

| Lines | System | Key names |
|---|---|---|
| sea-depth.js · dragon_palace.js · palace-rooms.js | v50 East Sea depth | SeaDepth, gateBack, gateFront, nearEdge, roomEdge. See tools/bake-sea-depth.cjs and tools/sea-depth-test.js. |
| sea-floor.js · palace-rooms.js · dragon_palace.js | v49 East Sea artwork | SeaFloor, patch, fetchBed, move, trail, interior, PalaceRooms.go. See ANTIGRAVITY.md, tools/dragon-palace-test.js and tools/sea-floor-test.js. |
| palace-rooms.js · dragon_palace.js | v48 Crystal Palace | PalaceRooms, go, step, menu, paint, entrance, pave, causeway. Test with tools/dragon-palace-test.js. |
| jade-seal.js · sea-memory.js · dragon_palace.html/js | v47 East Sea side map | app.js 46–84 freshSave/migrate, 359 checkHabit, 1542 saveQuest, 4913 explore, 5137 cliffSolid, 5674 walkView, 6661 attackNow, 8092 releaseMountain. See ANTIGRAVITY.md and tools/dragon-palace-test.js. |
| game-hud.js / style.css | Compact live HUD | `expand`, `refreshDetails`, `frame`, `note`. The original action moves into the open card. Test with tools/compact-hud-test.js. |
| mountain-render.js | Level 1 lighting and grounded props | `sky`, `weather`, `prop`, `cutout`, `shadow`, `shrine`. See game-hud.js, fort-art.js and app.js `terrain`, `walkView`, `mountainLight`, `paint`. |
| mob-animator.js | Foothills combat poses and effects | `MobAnimator.begin`, `hit`, `strike`, `contact`, `summon`, `tick`, `body`, `hero`, `camera`, `effects`, `debugTestMobAnim`. See fighter.js, fort-art.js and app.js 5788–5808, 6122, 6562, 6694–6712. |
| bird-map.js | Story map and objectives | `BirdMap.frame`, `shrine`, `Fighter.track`, `enterNearby`, `launch`. See app.js 3720, 3829, 3875–3878, 4516, 6687 and 6768–6773. |
| fort-art.js | Fighter camp art | `place`, `blocks`, `ground`, `draw`, `body`, `impact`. See app.js 921, 2903, 3268, 5200, 5788, fighter.js and game-hud.js. |
| fighter.js | Level 1 gauntlet | `install`, `objective`, `begin`, `hit`, `tick`, `rank`, `reset`, `cleared`, `launch`. See app.js 383–425, 1034–1040, 4513–4616, 6561–6666 and game-hud.js. |
| 1–71 | Setup, VOW TUNING numbers, saves | `$`, `SAVE_VERSION`, vow/pillar/Grace tuning constants, `freshSave`, `migrate`, `persist` |
| 72–320 | Habit tracker UI and copper | habitAdapter, `key` (date key), `esc`, `rewards`, `score`, `popup`, `draw` (main page), `cleanCount`, `migrateSatchel`, `fullDay`, `fullStreak`, `copperRate`, `toggle`, `checkHabit`, `walletView`, `copperHelp`, `evolution`, `historyView`, `edit`, `prefs`, custom vows: `liveVows`, `vowDue`, `weekLeft`, `dueVows`, `vowExcused`, `activeStreak`, `earnGrace`, `graceSheet`, `pillarLevels`, `pillarBonus`, `brewLimit`, `mindStrike`, `pillarHelp`, `vowSheet` |
| 321–347 | Settings and backups | `settings`, `backup` (export), `showNotice`, `snoozeBackup`, `restore` (import), `freeMode`, `practiceGift` |
| 348–429 | Mountain replay and story offers | `mountainReplay`, `startMountainReplay`, `exitMountainReplay`, `storySpeakers`, `storyOffers`, `pendingOffer`, `inReach`, `offerStory`, `deferStory`, `acceptStory`, `drawOffer` |
| 430–460 | Gifts and practice arena | `gift`, `setGift`, `bossGift`, `pickGift`, `arenaWins`, `setFree`, `resetPractice` |
| 461–593 | Game entry, router, fights | `adventure`, `refreshStats`, `route` (hash router incl. #falls, #quests, #trails, #stealth), `pauseFight`, `menu`, `startFight`, `stages`, `unlimited`, `makePack` |
| 594–791 | Enemy shape bodies (fallback) | `enemyRig`, `stride`, `patrol`, `beastBody` and helpers (`shape`, `joint`, `oval`, `cloth`, `metal`, `face`, `leg`, `wing`, `arm`) |
| 792–1118 | Painted enemy rigs and mountain poses | `paintedRigs`, `paintedPlans`, `autoRig`, `rigPose`, `rigMeshes`, `rigClean`, `rigMesh`, `rigBend`, `mountainPose`, `mountainCue`, `paintedBody` |
| 1119–1251 | Roaming and opening patrols | `roamSegments`, `roamPack`, `roamFoes`, `openingPacks`, `patrolOffsets`, `areaPatrol`, `roamTick`, `engageRoam`, `roamDone` |
| 1252–1302 | Engage, retreat, waves | `engage`, `leash`, `withdraw`, `upgrade`, `waveDone`, `blessings` |
| 1303–1390 | Story, gear, checkpoints | `books`, `volume`, `quest`, `gear`, `habitsDone`, `equipped`, `equip`, `armory`, `saveQuest`, `storyNote`, `toggleMap`, `grove` |
| 1391–1508 | Regions, atlas, art loading | `regions`, `props`, `atlas`, `tactics`, `guideLines`, `themes`, `fieldTheme`, `asset`, `places`, `castPortrait`, `guidePoint` |
| 1509–1600 | NPC talks and side quests | `people` (dialogue trees), `deeds`, `has`, `shrinesLit`, `talk`, `talkPick`, `folkView`, `talkGuide` |
| 1601–1649 | Atlas drawing | `drawAtlas` |
| 1650–1711 | Painted textures, biome art, sprites | `props2`, `envArt`, `biomeArt`, `props2Rects`, `tex`, `sprite`, `unitsPerMetre`, `terrain` |
| 1712–1732 | Map 1 layout constants | `firstMap` |
| 1733–1992 | Southern Foothills terrain (Wukong 22–23) | `foothills` (`zone`, `slope`, `coverage`, `mask`, `patches`, `meadow`, `paths`, `trails`) |
| 1993–2265 | Map 1 features (river, village, secrets, sites) | `firstMapFeatures`, `drawAnimalTracks` |
| 2266–2771 | Ground, trails and banks | `paintGround`, `trailStyle`, `strokePathStyled`, `bankWobble`, `bankPalette`, `resampleRoute`, `paintCarvedBanks`, `ellipseMask`, `paintTrail`, `propSolid`, `solidSize` |
| 2772–3164 | World build, scenery, collision | `mapBuild`, `noise`, `scatter`, `pathDist`, `nearPath`, `cellAt`, `roadside`, `woodTree`, `crownClear`, `vergeGroup`, `layoutTile`, `tall`, `solids`, `onFord`, `onBridge`, `solid`, `splatTex`, `paintMountainTerraces` |
| 3165–3472 | Tile renderer | `render` (nested, draws each terrain tile) |
| 3473–3651 | Trail life (birds, fish, peaches) | `waysideStories`, `planTrailLife`, `trailLifeTick`, `trailBird`, `trailFish`, `trailWings`, `peachLight`, `trailLifeView` |
| 3652–3868 | Optional trail stops and jade chests | `jadeIds`, `trailStops`, `thirdWatch`, `trailNight`, `trailTick`, `trailPause`, `trailCard`, `trailJournal`, `trailReward`, `trailEncounter`, `trailVisit`, `jadeChest`, `drawTrailStops`, `trailCompass` |
| 3869–4042 | Map 1 story quests 1–10 | `openLand`, `mountainStages`, `mountainRoute`, `mission`, `markStory`, `completeStory`, `buildRaftComplete`, `startCrossingAmbush` |
| 4043–4245 | Quest 4 hall and Jade Lion duel | `hallStops`, `enterHall`, `leaveHall`, `hallGoal`, `hallAction`, `wakeLion`, `settleLion`, `hallWalkable`, `hallWalk`, `confineDuel`, `drawJadeLion`, `hallView`, `gateChoice`, `knockPanel` |
| 4246–4286 | Quest 9 stealth (sentries, cover) | `sightRange`, `sentry`, `coverAt`, `inSight`, `drawBrush` |
| 4287–4664 | Mission logic, rescue, raft, objectives | `missionTick`, `rescueChild`, `missionAction`, `nearestLeg`, `trailBearing`, `routePoint`, `childrenView`, `drawRaft`, `objectiveView`, `goal` |
| 4665–4787 | Exploration and movement | `explore` (movement, Follow quest), `mapLabel` |
| 4788–4849 | Puzzles | `puzzles`, `puzzleView` |
| 4850–5204 | Water Curtain Cave, falls and summit lake | `escarpment`, `cliffSolid`, `mountainArt` (falls, `stream`, `cascade`, `splash`, `pool`, `spillBeds`, `lakeFlow`, `spill`, `accents`, `ground`, `animate`) |
| 5205–5344 | Water, weather, day and night light | `waterLife`, `mountainTime`, `skyKeys`, `lightStamp`, `fireLight`, `mountainLight` |
| 5345–5379 | Props in front or behind, peak overview | `propsView`, `peakTerrain`, `nearPeak`, `togglePeak`, `ridgeView` |
| 5380–5567 | Overworld drawing | `walkView` |
| 5568–5824 | Battle and enemy AI | `battlefield`, `attacks`, `nextMove`, `planAttack`, `landAttack`, `monsterTick`, `enemyMagic`, `rushTrail`, `warnings`, `breakPlans`, `loreGuide` |
| 5825–5846 | Fight end | `finish`, `dist`, `moves`, `beasts` |
| 5847–5929 | 72 transformations | `forms72`, `formLock`, `formBar`, `transform`, `revert`, `animalMove`, `tickForms`, `drawAnimal` |
| 5930–5958 | Enemy portrait drawing | `foesArt`, `chapters`, `chapter`, `drawFoe`, `foeInfo` |
| 5959–6001 | Cloud somersault | `launchCloud`, `cloudPoint`, `tickCloud`, `drawCloud` |
| 6002–6049 | Abilities and stone form | `arts`, `stoneButton`, `stoneForm`, `drawStone` |
| 6050–6122 | HUD and skill bar | `requiredStage`, `lockReason`, `skillbar`, `keyButton`, `layoutHUD`, `syncViewport`, `resizeViewport`, `watchResolution`, `focusHUD`, `codex`, `protection`, `magicHit`, `cast` |
| 6123–6307 | Ability effects | `tickArts`, `strokeFX`, `tiger`, `showArts`, `burst`, `deck`, `attackNow` |
| 6308–6588 | Hero drawing (forms, arms, armour, faces) | `infant`, `gallery`, `chooseForm`, `anchors`, `armPose`, `renderArm`, `paintedHand`, `suit`, `lowerBody`, `portraits`, `cleanFace`, `portrait`, `babySprite`, `pose`, `hand` |
| 6589–6707 | Weapons and hero sprite | `weaponTier`, `shadedRod`, `metalCap`, `heldWeapon`, `knuckles`, `heroSprite` |
| 6708–6816 | Game step (per-frame update) | `spareImpSeed`, `step`, `hurt` |
| 6817–6886 | Battle scene painting | `circle`, `locationName`, `scenery`, `paint` |
| 6887–6975 | Input, main loop, error recovery | `point`, touch and pointer handlers, `frame`, `gameFault` |
| 6976–7334 | Southern Foothills camp and quests (Wukong 23) | `southCamp` (`setup`, `ground`, `available`, `routeTo`, `steer`, `prompt`, `action`, `save`, `card`, `guide`, `services`, `trade`, `visit`, `afterFight`) |
| 7335–7529 | Satchel (inventory, berries, HUD pin) | `satchel` (`inventory`, `render`, `sync`, `open`, `close`, `commit`, `current`) |
| 7530–7533 | Service worker registration |  |
| loading-screen.js | Area loading screens, ground pre-paint | `LoadingScreen.show`, `area`, `wanted`, `check`; wraps `walkView`, `step`, `paint`. See app.js `terrain` (`m.tileBonus`, `m.cacheLimit`). |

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


## Custom vows, stat pillars and Grace Scrolls (2026-12-19)
Hayden's request: a + New Vow slide-up sheet, pillar-tagged vows, flexible schedules and Grace Scrolls. Tuning numbers are in the VOW TUNING block at the top of app.js.
- Vow records (habits-first-w25-addon.js, `wukong25_habits_first_v1`) may carry `pillar` ('body'|'mind'|'spirit') and `sched` ({type:'daily'}, {type:'days',days:[0-6, Sun=0]} or {type:'week',times:n}). Missing fields mean a plain daily habit with no pillar, so old saves need no change. `editor()` in the add-on is now the sheet (still supports check, counter and timer under "Tracking"; Archive kept). The old Settings → Edit habits textarea still works.
- Schedules: `vowDue` decides if a vow must be done on a date. Weekly vows are due only once the remaining checks equal the days left in the week (Mon–Sun). A perfect day (`checkHabit`) needs every due vow done instead of every task. A past day where nothing was due is "excused" and bridges streaks (`vowExcused`).
- Grace Scrolls: `db.grace={scrolls,earned:[dates]}` (filled by `migrate`, also in `freshSave`; save stays version 2, additive). One scroll per `GRACE_EVERY_DAYS` streak days (`earnGrace`, once per date, max `GRACE_MAX`). Using one sets `day.grace=true` on today or a missed yesterday; `activeStreak`, `fullStreak`, the 30-day scroll (休 stamp) and `getDailyAura` (no Rusty) treat it as excused. Undo today's rest refunds the scroll if nothing is checked.
- Pillars: lifetime checks of tagged vows, level every `PILLAR_STEP`. Body adds max HP in `refreshStats` and cuts damage in `hurt`. Mind adds damage and crits via `mindStrike` in `magicHit` and the basic strike (crit hits show "!"). Spirit raises camp heals through `brewLimit()`, read by fighter.js, game-hud.js and the Satchel. `pillarBonus` is cached and reset in `refreshStats`.
- Tests: tools/habits-first-test.js updated for the sheet (taps `.vowSeal`). Passing in Chromium: smoke, habits-first, satchel, fighter. progression-test fails at the same step before and after this change (pre-existing). WebKit isn't installed in the cloud box. sw cache v32.


## Area loading screens (2026-12-19)
Hayden's request: use his 5 painted loading screens (Gemini) and pre-paint the ground behind them, so walking stutters less. Code in `loading-screen.js` (loaded right after app.js); tuning numbers at its top.
- Art: `art/loading/<area>.webp` (painting with an empty bar) and `<area>-bar.webp` (bar fill strip on top, ornament cut-out below). Areas: foothills, peach, bamboo (also Jade River Basin), frost (Subhuti Pine Terrace and Northern Ravine), lingtai. Made from Hayden's 1512×2688 paintings; bar positions are in `BAR`. A new painting needs its bar measured and the same two files.
- When it shows: game opens (new tile cache), first visit to each area, entering or leaving Lingtai, or a jump over 1500 units, and only if at least 3 tiles near Wukong are missing. While it shows, `step` and `paint` are skipped (game paused) and touches are blocked.
- What it paints: the tiles around the view plus a 512 ring, and tiles along the main trail and spurs within `AHEAD` units, nearest first, at most `MAX_TILES`. `terrain()` keeps `m.tileBonus` extra tiles (and stores its limit in `m.cacheLimit`) so they aren't thrown away.
- Measured in headless Chromium at iPhone size, 2× CPU slowdown, walking the trail for 12 s: frames over 50 ms fell from about 28 to about 14; 95th percentile frame from about 94 ms to about 45 ms. Average fps about the same. Load time about 1.5 s on a desktop, about 8 s at 4× slowdown.
- Tried and dropped: painting a tile in 4 or 16 pieces. Each piece still costs most of a whole tile (splats, trail and layout work don't shrink with the clip), so the worst frame barely drops. In a tile, `splatTex` is about 31% of the time, `paintTrail` 21%, `layoutTile` via `scatter` 20%.
- Turn off with `?noloading`. It is also off in automated tests (`navigator.webdriver`) unless the address has `?loading`, because those tests drive `step` directly. Preview with `LoadingScreen.show('peach')` in the console. Test: tools/loading-screen-test.js.

## Peach Blossom Valley Overhaul (2026-12-19)
Hayden's request: full environment, landmark, camp, NPC, and escalating enemy overhaul for **Peach Blossom Valley** (southeast Flower-Fruit Mountain, Level 1) built from the 4 newly attached concept/roster sheets, keeping the iPhone FPS speed fix (`MountainRender.prop`, `spriteCut`/`cutImage`, `tall()` memo, `tileCacheSize`), the app name (`Wukong's Vow`), the gold-crown icon, and save compatibility (`localStorage.wukong1` v2, additive `collected` IDs `150–157`).
- **New module & dedicated transparent Valley sprite sheets** (100% Peach Blossom Valley artwork — zero Foothills fort assets reused):
  - `peach-valley-addon.js` (loaded in `index.html` after `game-hud.js`, before `app.js`).
  - `art/peach-valley-landmarks.png` (3×3: Hexagonal Pavilion, Wisteria Moon-Gate, Fruit & Tea Stall, Golden Peach Tree, Stone Tea Brazier, Arched Footbridge, Whispering Spring Shrine, Lotus & Mandarin Ducks, Peach Baskets & Ladder).
  - `art/peach-valley-camps.png` (3×3 cut from the attached enemy camp props sheet: Spilled Peach Cart, Bamboo Spike Barricade, Tattered Crimson Banner, Axed/Charred Stump + Sacks, Campfire Tripod, Open Bamboo Lean-To + Weapon Rack, River Jetty + Moored Skiff, Watch-Lantern Post, Stockade Palisade Gate + Brazier).
  - `art/peach-valley-cast.png` (4×1: Blossom Tea Vendor `0.9x`, Orchard Keeper Bao `1.0x`, Peach Blossom Spirit `1.1x`, Colossal Crimson-Sash Tree).
  - `art/peach-valley-foes.png` (5×1 cut from the attached Cast & Camp Roster sheet: `PV_Raider` `0.95x`, `PV_Slinger` `0.85x`, `PV_Smuggler` `1.05x`, `PV_Brute` `1.30x`, `PV_Commander` `1.45x`).
- **Landmarks (`L1–L5`) & Escalating Camps (`C1–C4`)**:
  - `L1 Monkey Village Hub (0.74, 0.68)`, `L2 Wisteria Moon-Gate (0.61, 0.69)`, `L3 Golden Peach Orchard (0.86, 0.71)`, `L4 Blossom Pavilion & Pond (0.73, 0.80)` (replaced generic `southPavilion` placeholder), `L5 Whispering Spring Shrine (0.71, 0.93)`.
  - `C1 Petal-Gate Roadblock (0.58, 0.81, flag 151)`, `C2 The Withered Grove (0.89, 0.62, flag 152)`, `C3 Jade-Bank Smuggler's Landing (0.80, 0.58, flag 153)`, `C4 Crimson Arbor Stronghold (0.91, 0.88, flag 154)` with connected Valley-native palisade walls sliced from `peach-valley-camps.png`, segmented circular stone boss arena, and weathered stone command dais beneath the Colossal Crimson-Sash Tree.
- **Visual & trail consistency**: Extended `foothills` feathered dirt-road & meadow mask across Peach Blossom Valley (`app.js`) with pink roadside blossoms, replacing the old scalloped road banks so dirt trails and painterly ground match Southern Foothills seamlessly.
- **Combat, animation & navigation**: Wired all 5 unique Valley enemies into `fort-art.js` (exact relative scales `56–96`), `mob-animator.js` (windups, ink sweeps, hit-stop, sparks, embers, shake), `fighter.js` (flat armor on C3/C4, habit scaling, 2-phase Blossom-Bane Commander), `bird-map.js` (`Whole mountain` Valley pins), `#valleyGuide` modal, and unsaved preview routes `#valley`, `#valley-L1`..`#valley-C4`, `#valley-fight-C4`.
- **Service worker**: `sw.js` (merged into the live build as `v34`), caching `peach-valley-addon.js` and all 4 new art sheets while preserving `cache:'no-cache'` for code and `cache:'reload'` on install.
- Merged into the live build 2026-12-19 by Claude (Antigravity build was older than the loading screens). Kept from live: loading screens (`m.tileBonus`), custom vows, splash, onboarding, profile button, today feedback. Foothill unit tuning in `fighter.js` kept as before; the new Peach numbers apply only to `PV_` units (`pv` flag in `tick`). `mob-animator.js` uses `noFX(r)` so the `debugTestMobAnim` preview still animates. The L1 watch-lantern moved 44 units west so it doesn't sit on the Village orchard discovery (id 131). Peach debug links: `#valley-L1`..`#valley-C4`, `#valley-fight-C1`..`C4`.


## v47 · East Sea and the upper pool

Keep the v2 save, world-4 checkpoint and separate practice mode. Use the Whole mountain map to find Falls · Jade Seal. The pool and the separate Dragon Palace document share only the return trip and hero frames. See [Antigravity handoff](east-sea-notes.md) for implementation details, test commands and limitations.
