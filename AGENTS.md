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
Line numbers as of Wukong 25 · Mount Lingtai Fangcun with habit progression, app.js 7,397 lines.

| Lines | System | Key names |
|---|---|---|
| 1–53 | Setup and saves | `$`, `SAVE_VERSION`, `freshSave`, `migrate`, `persist` |
| 54–164 | Habit tracker UI and copper | `key` (date key), `esc`, `rewards`, `score`, `popup`, `draw` (main page), `cleanCount`, `migrateSatchel`, `fullDay`, `fullStreak`, `copperRate`, `toggle`, `checkHabit`, `walletView`, `copperHelp`, `evolution`, `historyView`, `edit`, `prefs` |
| 165–191 | Settings and backups | `settings`, `backup` (export), `showNotice`, `snoozeBackup`, `restore` (import), `freeMode`, `practiceGift` |
| 192–273 | Mountain replay and story offers | `mountainReplay`, `startMountainReplay`, `exitMountainReplay`, `storySpeakers`, `storyOffers`, `pendingOffer`, `inReach`, `offerStory`, `deferStory`, `acceptStory`, `drawOffer` |
| 274–304 | Gifts and practice arena | `gift`, `setGift`, `bossGift`, `pickGift`, `arenaWins`, `setFree`, `resetPractice` |
| 305–437 | Game entry, router, fights | `adventure`, `refreshStats`, `route` (hash router incl. #falls, #quests, #trails, #stealth), `pauseFight`, `menu`, `startFight`, `stages`, `unlimited`, `makePack` |
| 438–635 | Enemy shape bodies (fallback) | `enemyRig`, `stride`, `patrol`, `beastBody` and helpers (`shape`, `joint`, `oval`, `cloth`, `metal`, `face`, `leg`, `wing`, `arm`) |
| 636–962 | Painted enemy rigs and mountain poses | `paintedRigs`, `paintedPlans`, `autoRig`, `rigPose`, `rigMeshes`, `rigClean`, `rigMesh`, `rigBend`, `mountainPose`, `mountainCue`, `paintedBody` |
| 963–1095 | Roaming and opening patrols | `roamSegments`, `roamPack`, `roamFoes`, `openingPacks`, `patrolOffsets`, `areaPatrol`, `roamTick`, `engageRoam`, `roamDone` |
| 1096–1146 | Engage, retreat, waves | `engage`, `leash`, `withdraw`, `upgrade`, `waveDone`, `blessings` |
| 1147–1234 | Story, gear, checkpoints | `books`, `volume`, `quest`, `gear`, `habitsDone`, `equipped`, `equip`, `armory`, `saveQuest`, `storyNote`, `toggleMap`, `grove` |
| 1235–1352 | Regions, atlas, art loading | `regions`, `props`, `atlas`, `tactics`, `guideLines`, `themes`, `fieldTheme`, `asset`, `places`, `castPortrait`, `guidePoint` |
| 1353–1444 | NPC talks and side quests | `people` (dialogue trees), `deeds`, `has`, `shrinesLit`, `talk`, `talkPick`, `folkView`, `talkGuide` |
| 1445–1493 | Atlas drawing | `drawAtlas` |
| 1494–1543 | Painted textures, biome art, sprites | `props2`, `envArt`, `biomeArt`, `props2Rects`, `tex`, `sprite`, `unitsPerMetre`, `terrain` |
| 1544–1564 | Map 1 layout constants | `firstMap` |
| 1565–1824 | Southern Foothills terrain (Wukong 22–23) | `foothills` (`zone`, `slope`, `coverage`, `mask`, `patches`, `meadow`, `paths`, `trails`) |
| 1825–2097 | Map 1 features (river, village, secrets, sites) | `firstMapFeatures`, `drawAnimalTracks` |
| 2098–2603 | Ground, trails and banks | `paintGround`, `trailStyle`, `strokePathStyled`, `bankWobble`, `bankPalette`, `resampleRoute`, `paintCarvedBanks`, `ellipseMask`, `paintTrail`, `propSolid`, `solidSize` |
| 2604–2996 | World build, scenery, collision | `mapBuild`, `noise`, `scatter`, `pathDist`, `nearPath`, `cellAt`, `roadside`, `woodTree`, `crownClear`, `vergeGroup`, `layoutTile`, `tall`, `solids`, `onFord`, `onBridge`, `solid`, `splatTex`, `paintMountainTerraces` |
| 2997–3304 | Tile renderer | `render` (nested, draws each terrain tile) |
| 3305–3483 | Trail life (birds, fish, peaches) | `waysideStories`, `planTrailLife`, `trailLifeTick`, `trailBird`, `trailFish`, `trailWings`, `peachLight`, `trailLifeView` |
| 3484–3700 | Optional trail stops and jade chests | `jadeIds`, `trailStops`, `thirdWatch`, `trailNight`, `trailTick`, `trailPause`, `trailCard`, `trailJournal`, `trailReward`, `trailEncounter`, `trailVisit`, `jadeChest`, `drawTrailStops`, `trailCompass` |
| 3701–3874 | Map 1 story quests 1–10 | `openLand`, `mountainStages`, `mountainRoute`, `mission`, `markStory`, `completeStory`, `buildRaftComplete`, `startCrossingAmbush` |
| 3875–4077 | Quest 4 hall and Jade Lion duel | `hallStops`, `enterHall`, `leaveHall`, `hallGoal`, `hallAction`, `wakeLion`, `settleLion`, `hallWalkable`, `hallWalk`, `confineDuel`, `drawJadeLion`, `hallView`, `gateChoice`, `knockPanel` |
| 4078–4118 | Quest 9 stealth (sentries, cover) | `sightRange`, `sentry`, `coverAt`, `inSight`, `drawBrush` |
| 4119–4496 | Mission logic, rescue, raft, objectives | `missionTick`, `rescueChild`, `missionAction`, `nearestLeg`, `trailBearing`, `routePoint`, `childrenView`, `drawRaft`, `objectiveView`, `goal` |
| 4497–4611 | Exploration and movement | `explore` (movement, Follow quest), `mapLabel` |
| 4612–4673 | Puzzles | `puzzles`, `puzzleView` |
| 4674–5028 | Water Curtain Cave, falls and summit lake | `escarpment`, `cliffSolid`, `mountainArt` (falls, `stream`, `cascade`, `splash`, `pool`, `spillBeds`, `lakeFlow`, `spill`, `accents`, `ground`, `animate`) |
| 5029–5212 | Water, weather, day and night light | `waterLife`, `weather`, `mountainTime`, `skyKeys`, `lightStamp`, `fireLight`, `mountainLight` |
| 5213–5245 | Props in front or behind, peak overview | `propsView`, `peakTerrain`, `nearPeak`, `togglePeak`, `ridgeView` |
| 5246–5465 | Overworld drawing | `walkView` |
| 5466–5722 | Battle and enemy AI | `battlefield`, `attacks`, `nextMove`, `planAttack`, `landAttack`, `monsterTick`, `enemyMagic`, `rushTrail`, `warnings`, `breakPlans`, `loreGuide` |
| 5723–5744 | Fight end | `finish`, `dist`, `moves`, `beasts` |
| 5745–5827 | 72 transformations | `forms72`, `formLock`, `formBar`, `transform`, `revert`, `animalMove`, `tickForms`, `drawAnimal` |
| 5828–5852 | Enemy portrait drawing | `foesArt`, `chapters`, `chapter`, `drawFoe` |
| 5853–5895 | Cloud somersault | `launchCloud`, `cloudPoint`, `tickCloud`, `drawCloud` |
| 5896–5943 | Abilities and stone form | `arts`, `stoneButton`, `stoneForm`, `drawStone` |
| 5944–6000 | HUD and skill bar | `requiredStage`, `lockReason`, `skillbar`, `keyButton`, `layoutHUD`, `focusHUD`, `codex`, `protection`, `magicHit`, `cast` |
| 6001–6185 | Ability effects | `tickArts`, `strokeFX`, `tiger`, `showArts`, `burst`, `deck`, `attackNow` |
| 6186–6465 | Hero drawing (forms, arms, armour, faces) | `infant`, `gallery`, `chooseForm`, `anchors`, `armPose`, `renderArm`, `paintedHand`, `suit`, `lowerBody`, `portraits`, `cleanFace`, `portrait`, `babySprite`, `pose`, `hand` |
| 6466–6584 | Weapons and hero sprite | `weaponTier`, `shadedRod`, `metalCap`, `heldWeapon`, `knuckles`, `heroSprite` |
| 6585–6693 | Game step (per-frame update) | `spareImpSeed`, `step`, `hurt` |
| 6694–6752 | Battle scene painting | `circle`, `locationName`, `scenery`, `paint` |
| 6753–6841 | Input, main loop, error recovery | `point`, touch and pointer handlers, `frame`, `gameFault` |
| 6842–7198 | Southern Foothills camp and quests (Wukong 23) | `southCamp` (`setup`, `ground`, `available`, `routeTo`, `steer`, `prompt`, `action`, `save`, `card`, `guide`, `services`, `trade`, `visit`, `afterFight`) |
| 7199–7393 | Satchel (inventory, berries, HUD pin) | `satchel` (`inventory`, `render`, `sync`, `open`, `close`, `commit`, `current`) |
| 7394–7397 | Service worker registration |  |

**Level 1 habit progression** uses `habit-progression-addon.js` before app.js. See `cultivationView` (61), `combatModifiers` through `reinforcement` (1023–1051), `gearLimit` (1182), `finish`, `magicHit`, `infant`, `step`, `southCamp.ready` and `satchel.battlePanel` (7368). Run tools/progression-test.js after balance changes.

**Mount Lingtai** uses `lingtai-interlude-spec.js` for the layout and `lingtai.js` for transitions, local navigation, collision, art, cards and the atlas. In app.js see `storySpeaker` (218), `startFight` (377), `waveDone` (1125), `saveQuest` (1199) and `travelHUD` (5435). Run tools/lingtai-test.js.

Other files: `index.html` (page layout and dialogs), `style.css` (touch layout), `sw.js` (offline cache, bump `VERSION` when art changes), `tools/*-test.js` (one test per feature, such as `camp-test.js`, `foothills-test.js`, `satchel-test.js`, `cave-test.js`), `art/` (images, never read as text), `HANDOFF.md` (owner's rules), `START-HERE.md` (what the current version adds and how to play it).

Common jobs and where to look:
- Save format change: `migrate`, `SAVE_VERSION` (1–53), then `saveQuest` (1199).
- Habit rewards or copper: `checkHabit`, `copperRate` (108–151), shop in `satchel` (7199).
- Southern Foothills quests, camp, trade: `southCamp` (6844), terrain in `foothills` (1567).
- A map 1 main quest: `mountainStages`, `mission` (3717–3874), then `missionTick`, `missionAction` (4119–4336).
- Movement or Follow quest: `explore` (4497), route help in `trailBearing`, `routePoint` (4348–4372).
- Map 1 scenery, trails or collision: `firstMapFeatures` (1825), `paintTrail` (2504), `layoutTile`, `solids` (2835–2929).
- Waterfall, cave or lake: `mountainArt` (4689).
- An enemy's look or animation: `paintedPlans`, `paintedRigs` (642–684), fallback `beastBody` (491).
- Fight balance or enemy attacks: `planAttack`, `landAttack`, `monsterTick` (5498–5575), rewards in `finish` (5723).
- Talks and side quests: `people`, `talkPick` (1353–1403), story offers (206–273).
- Hero look or weapons: `heroSprite`, `heldWeapon` (6466–6584).

## Using ChatGPT in the browser (no folder access)
- Upload this AGENTS.md, HANDOFF.md and START-HERE.md, not app.js or the whole zip.
- Ask which function and lines it needs, then paste only that part of app.js (open it in a text editor and copy those lines).
- Ask for the changed function back in full, not the whole file, and paste it over the old one.
- After a big update, ask it to refresh the line numbers in this map using the grep command above.

## Name and hosting (2026-12-18)
The app is named **Wukong's Vow** (index.html title, header, apple-mobile-web-app-title; manifest name and short_name). Save keys are unchanged (`wukong1`, `wukongUnlimited`). The game is hosted on GitHub Pages at https://choyb30.github.io/wukong/ from the gh-pages branch of choyb30/wukong; push updates to both main and gh-pages. Bump `VERSION` in sw.js on each release (now v16). app.js is unchanged, so the code map above is still current.
