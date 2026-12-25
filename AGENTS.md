# Wukong's Vow: rules and code map
Habit tracker plus a 2D action RPG based on Journey to the West. Plain HTML, CSS and JavaScript on one Canvas 2D: no framework, no build step. The owner, Hayden, is not a developer, so explain things plainly and briefly.

## Keep token use low
1. This file is enough to start most jobs. Don't read all of app.js (about 145,000 tokens), docs/HISTORY.md (about 35,000), style.css or art/.
2. Find the row below, then read only that range: `sed -n '4545,4700p' app.js`, 50 to 150 lines at a time. Or `grep -n "function NAME" *.js`. Some lines are very long, so add `| cut -c1-400` to greps.
3. Need the background of a feature? `grep -n "^## " docs/HISTORY.md`, then read that one section.
4. Run only the test that covers your change, plus smoke-test before a release.
5. After editing any .js file run `node tools/code-map.js`. It rewrites the line numbers below and reports names that no longer exist. For a new system, add a row (first name = the function the section starts with). Don't write a long changelog here: a few lines in docs/HISTORY.md is enough.

## Owner's rules
- Work from this build. Never rebuild from scratch or remove a feature without asking. The live build is the base: copy new work from other AIs into it, never replace it.
- Always 2D. iPhone Safari and desktop, touch with two fingers (move and use an ability), no page scrolling during play.
- Old saves must keep working. Any save change goes through `migrate()`.
- Show a preview and wait for a yes before big art, animation or map changes. Small numbers: just pick sensible ones.
- Keep work to the first map, Flower-Fruit Mountain (region 0), unless asked.
- Original artwork only. Awakening stays unarmoured. No geometric limbs, detached arms, oversized hands or heavy black outlines.
- Keep tuning numbers together at the top of app.js. Test before saying it works. Give Hayden the full updated game, never snippets.

## Code map of app.js
<!-- map:start (line numbers are written by tools/code-map.js) -->
| Lines | System | Names |
|---|---|---|
| 1–109 | Tuning numbers: vows, looks, attacks, dodge, arena, brew | `$`, `SAVE_VERSION`, `PILLAR_STEP`, `HEAVY_POWER`, `DODGE_DISTANCE`, `FOCUS_MAX`, `BREW_COOLDOWN` |
| 110–187 | Saves | `freshSave`, `migrate`, `persist` |
| 188–262 | Today page, daily streaks | `key`, `rewards`, `score`, `cultivationView`, `draw`, `migrateSatchel`, `fullStreak` |
| 263–499 | Custom vows, Grace Scrolls, pillars | `PILLARS`, `vowDue`, `vowExcused`, `activeStreak`, `earnGrace`, `graceSheet`, `pillarBonus`, `brewLimit`, `mindStrike`, `vowSheet` |
| 500–589 | Checking a habit, copper, history, settings, backup | `copperRate`, `toggle`, `checkHabit`, `walletView`, `evolution`, `historyView`, `settings`, `showNotice`, `restore` |
| 590–740 | Practice, replay, story offers, gifts | `canvas`, `freeMode`, `startMountainReplay`, `storyOffers`, `offerStory`, `acceptStory`, `gift`, `bossGift`, `setFree` |
| 741–953 | Start screen, stats, links, start a fight | `adventure`, `refreshStats`, `route`, `pauseFight`, `menu`, `startFight`, `makePack` |
| 954–1478 | Enemy drawing: shape bodies, then painted bodies | `enemyRig`, `patrol`, `beastBody`, `paintedRigs`, `paintedPlans`, `rigPose`, `mountainPose`, `paintedBody` |
| 1479–1672 | Roaming packs, enemy scaling | `roamSegments`, `roamPack`, `openingPacks`, `roamTick`, `combatModifiers`, `scaleFoe`, `engageRoam`, `roamDone` |
| 1673–1733 | Enter and leave fights, waves, blessings | `engage`, `leash`, `withdraw`, `waveDone`, `blessings` |
| 1734–1816 | Story text, gear, checkpoint | `books`, `quest`, `gear`, `equipped`, `armory`, `saveQuest`, `toggleMap` |
| 1817–1940 | Regions, image loading | `grove`, `regions`, `atlas`, `tactics`, `themes`, `asset`, `castPortrait` |
| 1941–2116 | NPC talks, side quests, atlas page | `people`, `deeds`, `talk`, `talkPick`, `folkView`, `drawAtlas` |
| 2117–2323 | Sprites and ground tiles (speed fix lives here) | `props2`, `envArt`, `tex`, `spriteCut`, `cutImage`, `sprite`, `terrain` |
| 2324–2646 | Map 1 layout and foothills ground | `firstMap`, `foothills` |
| 2647–2924 | Map 1 river, village, secrets, sites | `firstMapFeatures`, `drawAnimalTracks` |
| 2925–3544 | Ground, trails, banks | `paintGround`, `trailStyle`, `paintCarvedBanks`, `paintTrail`, `propSolid` |
| 3545–4442 | World build, scenery placing, collision, tile drawing | `mapBuild`, `scatter`, `layoutTile`, `tall`, `solids`, `solid`, `splatTex`, `render` |
| 4443–4829 | Trail wildlife, optional stops, jade chests | `waysideStories`, `trailLifeTick`, `trailStops`, `trailTick`, `trailVisit`, `trailReward`, `jadeChest`, `trailCompass` |
| 4830–5009 | Main quests 1 to 10 | `openLand`, `mountainStages`, `mountainRoute`, `mission`, `completeStory`, `startCrossingAmbush` |
| 5010–5221 | Quest 4 hall and Jade Lion | `hallStops`, `enterHall`, `hallAction`, `wakeLion`, `drawJadeLion`, `hallView` |
| 5222–5548 | Quest logic, objectives, route help | `missionTick`, `rescueChild`, `missionAction`, `trailBearing`, `routePoint`, `objectiveView`, `goal` |
| 5549–5818 | Walking, the way to the quest, puzzles | `routeAim`, `slideStep`, `explore`, `mapLabel`, `puzzles`, `puzzleView` |
| 5819–6184 | Waterfall, cave, lake | `escarpment`, `cliffSolid`, `mountainArt` |
| 6185–6620 | Water life, time of day, light, overworld drawing | `waterLife`, `mountainTime`, `mountainLight`, `propsView`, `togglePeak`, `walkView`, `travelHUD` |
| 6621–6907 | Enemy attacks and AI, fight end | `battlefield`, `planAttack`, `landAttack`, `monsterTick`, `enemyMagic`, `warnings`, `finish` |
| 6908–6995 | 72 transformations | `moves`, `forms72`, `transform`, `animalMove`, `tickForms`, `drawAnimal` |
| 6996–7076 | Enemy portraits, cloud somersault | `foesArt`, `drawFoe`, `foeInfo`, `launchCloud`, `tickCloud`, `drawCloud` |
| 7077–7399 | Abilities, stone form, skill bar, ability effects | `arts`, `stoneForm`, `skillbar`, `layoutHUD`, `resizeViewport`, `magicHit`, `cast`, `showArts`, `deck` |
| 7400–7498 | Fight buttons and gestures: attack, retreat, brew, basic, heavy | `attackNow`, `retreatFight`, `drinkBrewNow`, `triggerBasicTap`, `triggerHeavyRelease` |
| 7499–7855 | Hero drawing: forms, arms, armour, faces, weapons | `infant`, `gallery`, `renderArm`, `suit`, `portrait`, `babySprite`, `heldWeapon`, `knuckles` |
| 7856–8203 | Habit Qi attacks: Sunder Slam, Jade Pillar, Stone Decoy | `HabitQi` |
| 8204–8267 | Hero sprite (painted forms; only a shadow until the sheet has loaded) | `heroSprite` |
| 8268–8597 | Defeat card, per-frame game step, damage taken | `spareImpSeed`, `showDefeatCard`, `step`, `hurt` |
| 8598–9332 | Fight scenery, arena, mist wall, fight drawing | `circle`, `scenery`, `getCampArena`, `ArenaMist`, `releaseMountain`, `paint` |
| 9333–9593 | Touch and mouse input, dodge, rotation fix, main loop | `point`, `dodgeNow`, `rotationFix`, `frame`, `gameFault` |
| 9594–10069 | Southern Foothills camp and quests | `southCamp` |
| 10070–10313 | Satchel, then service worker start-up | `satchel` |
<!-- map:end -->

## Other files
<!-- files:start (line counts are written by tools/code-map.js) -->
| File | Lines | What it does |
|---|---|---|
| fighter.js | 379 | Foothills camps: camp list, enemy numbers, hits, ranks |
| fort-art.js, mob-animator.js | 353, 585 | Camp buildings; enemy fight poses and effects |
| mob-anim.js | 247 | Painted enemy sheets: `FILES`, `MOB_SHEETS` (size, rows), loading per area, thrown weapons |
| havoc-boss.js | 515 | Demon King of Havoc: moves, timings, phases, danger zones, Gale Slash (tuning at the top) |
| snow-guards.js | 444 | Snow camp: the three bodyguards' fights, two phases each (tuning at the top) |
| snow-camp.js | 339 | Snow camp: yards, walls, doors, cages, floor, throne, order of the fights (tuning at the top) |
| north-road.js | 488 | Quest 9, The road north: guard post, patrols, takedowns, bell fight, two cages, hiding bushes (NORTH ROAD TUNING at the top: `SIGHT`, `NOTICE`, `HEAR`, `GUARDS`, `HIDES`; inside the post `speed` and `stick` split walking, silent, from running, loud). Test: tools/north-road-test.js |
| game-hud.js | 404 | Fight and travel HUD, Qi bar and Qi buttons (display only) |
| loadout-sheet.js | 293 | Character Loadout sheet, Wukong's painting for his form (`drawBody`; gear does not show on it), Camp Shrines (`SHRINE_REACH`, `SHRINE_BY_FIRE`, `drawWorld`); tiers and unlocks are `LOADOUT` in habit-progression-addon.js; styles at the end of style.css; armour art from tools/build-loadout-art.py, paper from tools/build-loadout-paper.py, frames and buttons from tools/build-loadout-ui.js, staff pose and head size are `STAFF` and `HEAD`, swipe distances `SWIPE_CLOSE`, `WHEEL_CLOSE` |
| hud-bars.js | 66 | Painted HP/Qi bars, portrait button, top-right pills (`LOW_HP`, `GHOST_DELAY`); layout at the end of style.css |
| logbook.js | 211 | The Logbook: Now (goal, who said what, the way there), So far (only what is done), Finds (the 12 discoveries, was the Trail journal). All words at the top: `CAMPS`, `QUESTS` (by quest, before and after it is accepted), `PAST`; hints of the finds are in `trailStops` (app.js). Display only, saves nothing. If a road, camp or quest place moves, or a quest changes, check its words here. Opened by the pill at the top right, the quest card and the Map; styles at the end of style.css. Faces: tools/pack-log-faces.py. The Map has no line along the way (Hayden's rule). Test: tools/logbook-test.js |
| atlas-map.js | 153 | Journey scroll with 10 chapters: `PINS` (positions), entry card, swipe to close |
| sunken-water.js | 304 | Map 1 water below ground level, rock banks, bridge angles, painted bridges and steps; tuning at the top |
| mountain-ledges.js | 318 | Cliff ledges across Map 1, stairs at every road, two lookouts with valley views: `LEDGES` list and LEDGE TUNING at the top. `setup`, `solid`, `clear`, `paint` (tiles), `valley` (every frame), `around` (auto-walk uses the stairs) |
| wolf-cave.js | 461 | The ice cave, the bonus quest after Havoc: CAVE TUNING at the top, `roads` (track and mouth), the inside (`r.den`, `walkDen`, `view`, `denSolid`), the offer after Havoc (`finish`), `goBack` = "Return to the mountain" once the map is finished (`mountainReplay.home`), the wolf who follows (`TRUST`, `FOLLOW`, `HELP`, `follow`, `help`), pups and rematch in the village, scenes `wolf` and `bow`. Save: `db.wolf` {won, from, trust, step}. Links: #den, #den-cave, #den-fight (also -2, -3 for the phases), #den-friend. Test: tools/wolf-cave-test.js (PART=1, 2, 3). Art: tools/cut-wolf-cave.py |
| wolf-fight.js | 359 | The Frost Wolf King's fight, three phases: WOLF TUNING at the top, `moves` (bite, tail, leap, breath, quake, howl, hunt), `PLANS` per phase, ice pillars, the pack, the dark |
| sea-wolf.js | 47 | The wolf following Wukong on the East Sea page, in an air bubble. On the Dragon Palace story map he uses wolf-cave.js (`ALONG` lists the later maps he follows to) |
| bridge-seal.js | 110 | Havoc's spell on the five river bridges: tuning at the top, `closed`, `crossed`, `scene` for story scenes. `db.bridges` = open. Test: tools/seal-test.js |
| monkey-village.js | 295 | The monkey village on Map 1: VILLAGE TUNING, lanes, floors, buildings, villagers. `stage(r)` = 1 before the lion, 2 after it, 3 after the raid; `furnish` lists everything that stands there, from the middle of the square. Its props carry `o.mv`. `clear` removes old scenery. Art: tools/pack-village.py. Test: tools/village-test.js |
| village-games.js | 426 | Five games just for fun (no XP, Qi or copper): Painted Tiles, peach dodge, camp race, sparring, fishing; notice board, tales, trophies. GAME TUNING at the top. `r.mini` is the running game: `explore` then skips quests and fights, body class `mini` hides the HUD. Saved in `db.village` {best, won, tales, fish}. Styles at the end of style.css. Art: tools/pack-village-games.py |
| opening-trail.js | 109 | Finding the first camp: Havoc's footprints, dropped toys, burnt cart, smoke over the camp, the free first gust, clearing the map along the road. OPENING TRAIL TUNING at the top, `SIGNS` places things by distance along the road, `begin` runs when the `seal` scene ends. Gone after camp 1. Art: tools/pack-trail-signs.py. Preview (unsaved): #start. Test: `SCENE=seal node tools/story-test.js` |
| wildlife.js | 245 | The wild animals of Map 1: deer, birds, tree monkeys (forest), hares (snow), pandas and pheasants (gorge). WILDLIFE TUNING at the top: `CHANCE` = how many, `KIND` = how near before they look up (`look`) or bolt (`walk`, `run`), size, speed; `PANDAS` = their two spots. `settle` places one group per 700-unit square, `tick` (from `explore`) moves them, `row` and `draw` are called by `propsView` so they stand between the trees, `scare` (from `beginCombat`) clears them for a fight. Never fought, never saved, no collision. Preview (unsaved): #wild, #wild-snow, #wild-gorge, #wild-panda, #wild-monkey, #wild-deer, #wild-bird. Art: tools/cut-animals.py, art/animal-*.webp, loaded when one is near, so keep it out of sw.js. Test: tools/wildlife-test.js |
| troop.js | 24 | The small monkeys of the troop (children, scouts, orchard keeper): TROOP TUNING, `Troop.draw`. Art cut by tools/cut-troop.py |
| guiding-wind.js | 161 | The Guiding wind button (it took Follow quest's place): WIND TUNING at the top, `blow` (one tap), `scout` (finds the way), `draw`. The way itself comes from `routeAim` and `slideStep` in app.js. Test: tools/wind-test.js |
| mountain-borders.js | 64 | Where bamboo, pine and snow ground end on Map 1, along the cliffs: BORDER TUNING at the top, `region`, `mask`, `touches`. Loaded after mountain-ledges.js |
| story-scenes.js | 870 | Story talks on the real map with pop-up portraits, and scroll films: `SCENES` (steps are `say` or `act`), `FILMS`, STORY TUNING at the top. A scene starts by its own `due`, or from the hooks near the end (`waveDone`, `completeStory`, `buildRaftComplete`, `Fighter.launch`). Seen ones are in `db.scenes`. A scene's `next` runs straight on to another (empty, then ruins). Village scenes: `village`, `stay`, `ruins`, placed from the middle of the square. A `fly` step sends the view through cloud to another place and back. Preview: #scene-seal, #scene-king and so on. A replay that tells the story (`startMountainReplay(false,true)`: #lingtai, #quests, the replay button, the atlas) keeps its own list in `mountainReplay.scenes`; other test links stay silent. |
| music.js | 78 | Music on the first map: two walking songs in two halves each, taking turns, with rests of only wind between them, a drum loop in fights, the breeze. MUSIC TUNING at the top (`WALK`, `FIGHT`, `BREEZE`). Files made by tools/cut-flow-music.py (Flow Music takes, all at -22.8 LUFS) and tools/cut-music.py (breeze). Switch in Settings. Test: tools/music-test.js |
| footsteps.js | 87 | Footstep sounds by ground (grass, snow, dirt, wood, stone) and pace: FOOTSTEP TUNING at the top, `ground` decides what is under him, called from `frame`. One file art/sfx/steps.m4a, cut from ElevenLabs clips by tools/cut-footsteps.py (slot layout must match). Switch in Settings, kept in `wukongSteps`. Test: tools/footsteps-test.js |
| fight-sounds.js | 111 | Fight sounds: swing, hit, heavy, slam, dodge, a monkey yelp when hurt, perfect-dodge ring; an enemy's blade scrapes `WARN` seconds before a blow (`blow`), a breath when hurt, a body drop when beaten (`enemies`). FIGHT SOUND TUNING at the top (`LOUD`, `VOICE` = pitch per form). `tick` (from `frame`) spots swings, slams and dodges; `hit` and `yelp` are called from `landPunch`, `step` and `hurt`. File art/sfx/fight.m4a, made by tools/make-fight-sounds.py (order must match). Mist sound of a fight: `VEIL_LOUD` in app.js. Vow bell: `playChime` in today-feedback.js. All sound must stay low (Hayden's rule). Switch in Settings, kept in `wukongFightSounds`. Test: tools/fight-sounds-test.js |
| painted-ground.js | 270 | All the ground of Map 1 in the Lingtai style: grass, dark gorge grass, frost, snow, roads and yards. GROUND TUNING at the top, `LOOKS` = the four grounds and their roads, `yards` = every yard, camp and floor with its size and tint (Peach camps come from `YARDS` in peach-valley-addon.js, gorge ones from bamboo-gorge-addon.js, the village from `FLOORS`). `shape` works out the edge of all roads and yards of a tile together, so corners are round. While it is ready every older ground layer is skipped (`painted` in app.js, fort-art, peach, gorge, village); those are only the fallback until its six pictures load. Ground sharpness is `TILE_SHARP` in app.js: anything drawing on a finished tile must scale by it. The start camp's yard and its one road are `southCamp.roads`. Art: tools/build-painted-ground.py |
| map-match.js | 448 | Map 1 details read off the painting: `SITES` (numbered placeholder buildings), `STREAMS`, `LAKE`, `PATHS`, `BRIDGES`, `HILLS`, `ROCKS`, in percent of the painting. `southBank`, `merge` and `crossings` keep roads joined up, `align` centres them on bridges |
| mountain-render.js, bird-map.js | 219, 312 | Map 1 prop drawing and light; story map |
| peach-valley-addon.js | 1088 | Peach Blossom Valley: landmarks, camps, NPCs |
| bamboo-gorge-addon.js | 1642 | Bamboo Gorge: camps, cavern, ground |
| lingtai.js, lingtai-interlude-spec.js | 366, 123 | Mount Lingtai, the painted map of quests 6 to 8: LINGTAI PLACES at the top (`THINGS` = props, `CLOUDS`), `solid`, `render` (18 painted pieces, loaded on entry), `view`. Old saves (no `checkpoint.ground` 2) go through `restart`. `home` lands him in the village square, where the scout waits (`meetScout` in app.js). Words and lore are in the spec file. Art: tools/cut-lingtai.py |
| lingtai-quests.js | 301 | Quests 6 to 8: the riddle (`CLOCK`, `GATES`, sand table `heart`, sweeping), the night walk (`LAMP`, `SLEEPERS`, `ROUND`), tuning at the top. Ids 116, 132 to 135. Pictures of the scenes: #scene-name, -duel, -beaten, -taps, -lesson, -farewell. Test: tools/lingtai-test.js |
| pupil-fight.js | 137 | The fight with the top pupil, two phases: TOP PUPIL TUNING at the top, `moves`, `PLANS` |
| jade-seal.js | 224 | Waterfall seal: spend 30 Habit Qi, then dive to the Dragon Palace |
| dragon-sea.js | 367 | The Dragon Palace, end of Map 1 (quests 11 to 13), a painted map of its own like Lingtai (`r.subzone` is 'palace', `zoneMap(r)` in app.js picks the map): PALACE PLACES at the top (`THINGS`, `STANDS`, stairs, trench), `solid`, `follow`, `view`, `atlasView`, and the six rooms (`ROOMS`, `r.room`, art/inside-0 to 5). Art: tools/cut-palace.py (sources in the project files), loaded on entry and freed on exit, so keep it out of sw.js |
| underworld-map.js | 116 | The Underworld (map 2), where things are, in metres: `PLACES` (yards and buildings), `ROADS`, `RIVER`, `POOLS`, `BRIDGES`, `WALLS`, `DRESS` (single things, exactly where you put them), `TERRACES` (raised floors with steps he can climb), `COUNTRY` (ground colours, what grows), `FIELDS`, `PEAKS`. Move a place here; roads, bridges, wall openings, lanterns and buildings follow |
| underworld.js | 642 | Its drawing and walking: UNDERWORLD TUNING at the top (`NIGHT` = how dark, lamps, road widths), `plan` works it all out once, `cell` grows trees and rocks, `solid`, `paintTile` (in steps), `night` (the dark with holes for lamps), `route` and `follow`, map screen (`tap` picks a place). No quests or saves, reached only by #underworld or #underworld-NAME (ids in `PLACES`). Props stand square to their path (Hayden's rule, the camera can't turn): `TURNED` swaps a lantern or shrine for its turned drawing beside a slanting road, so a new roadside prop needs a front and a turned drawing. Floor: painted ash, road dust, the round court of the Ghost Gate and small litter (`FLOOR_SIZE`, `LITTER`, `strew`), from tools/build-underworld-ground.py; the edge of all roads and yards is one shape from `PaintedGround.shape`. Mood: `FOG` (`fog`, two drifting layers with a hole round Wukong, before and after `night`), `LAMP_SIZE`, `FLICKER`, `GRIM` (hands, bones and chains; `grim` in a country of underworld-map.js turns them on; `reach` makes hands sway and lean to him; charms, posts, stakes and tablets face front, so place them by hand in `DRESS`). Art: tools/cut-underworld.py, loaded on entry, so keep it out of sw.js. Test: tools/underworld-test.js |
| underworld-mobs.js | 131 | The four Yellow Springs enemies (ghost soldier, White and Black Summoner, Ox-Head): pictures, how they flow and their walk on the map. TUNING at the top: `KINDS` (size, speed), `CLIPS` (picture, seconds, step forward), `SHIFT` keeps the back foot in place. `m.list` replaces a clip with other timings. The rope is drawn in code. Art and the eight-step walks: tools/cut-underworld-mobs.py |
| underworld-fights.js | 356 | Their fights: YELLOW SPRINGS FIGHT TUNING at the top (`WHO` = hits to beat, speed; `BLOW` = share of his health a blow costs; warnings, reach, `PHASE`), `POSTS` = where each group stands and walks. A move is a script (`blow` = warning, strike, rest), brains are `ghost`, `summoner`, `ox`; fighters carry `f.uw`, their mind is `f.gv`. Answers the game's boss questions through `HavocBoss`, draws in `paint` (called by `Underworld.view`, over the dark). Test links there are real fights (`unlimited`), he has the staff. Nothing is saved, no quests yet. Links, unsaved: level 2 of Unlimited mode (`underLevel` in app.js; also chapter 2 of the atlas scroll there; the story still opens the old map 2) and the button "Walk the Underworld" on its other levels, #underworld (they stand on the road), #underworld-ghosts, -guard, -summoners, -ox. Test: tools/underworld-fights-test.js |
| underworld-sound.js | 50 | Background sound of the Underworld: wind loop and now and then a far-off bell, whispers or chains. UNDERWORLD SOUND TUNING at the top (`WIND`, `FAR` = loudness, gaps, where each take lies). Uses the Music and wind switch of music.js, runs only while walking there. File art/sfx/underworld.m4a from tools/make-underworld-sounds.py (order must match). `Underworld.underfoot` picks the footstep sound |
| palace-quests.js | 330 | Quests 11 to 13: PALACE QUEST TUNING, `STEP`, `objective`, `tick`, `act`, scenes, who stands where, `arrive`, `surface`. Starts once the wolf is home (id 192) or from the pause menu. Save: `db.palace` {step, tried, in, at}; the story checkpoint stays at the waterfall. Links, unsaved: #palace, #palace-crab, -king, -yard, -pillar, -serpent, -armour, -home, -visit. Test: tools/palace-test.js (PART=1, 2) |
| sea-fights.js | 199 | The Crab General and the sea serpent, two phases each: tuning at the top, `moves`, `PLANS`, the pillar that ends the serpent fight (`FINISH`) |
| dragon_palace.js, dragon_palace.html | 388, 49 | The old East Sea page, D1 to D6. Nothing leads there since the Dragon Palace moved into the game; kept for anybody still on it |
| sea-floor.js, sea-depth.js, palace-rooms.js | 303, 97, 176 | East Sea floors, gates, six palace rooms |
| sea-memory.js | 25 | Makes images and canvases so they can be freed when changing map |
| wukong-forms.js | 274 | All five painted Wukong forms: size, speed and shadow (`SHADOW`) tuning at the top, frame choice, dash, defeat, stone statue, Dragon Palace drawing |
| staff-moves.js | 300 | The iron staff in fights: STAFF TUNING at the top, `owns` (from `db.palace.step` 5, quest 13; never in replays; on the map only with "Carry the staff" on in Settings, kept in `wukongCarry`), `tick` (the draw out of his ear; the fight waits, a tap skips it), `pose` and `frame` (all staff moves of the five forms; swings are `SLASH`, `SMASH`, `WHIRL`, `THRUST`: the staff's angle over time, the body picture follows it), `slung` (across his back while he runs), `paint` (the draw alone, for a scene). wukong-forms.js asks it first. Carrying it on the map: `CARRY` = walking, `RUN` = running (across his back, from Hayden's drawing), `OVER_LEG` = forms that run with it slanting over the front leg seen from the side (the first, with its own `RUN_SMALL`, and `RUN_SLANT` away on the slant), `GRASP` = his painted hand around the staff, laid over the empty running fist: palm side seen from the front, back of the hand seen from behind (`grasp`, art/staff-hands.webp from tools/cut-staff-hands.py), `hands` = where his right hand is in every map picture, `arms` = running pictures that borrow the low arm of another picture, `body` and `held` draw him (called from wukong-forms.js). Preview (unsaved): #carry, #carry-1 to #carry-5 per form. Loads before app.js. Art: art/staff*.webp from tools/cut-staff.py, which prints the table; keep it out of sw.js. Preview (unsaved): #staff, #staff-1 to #staff-5 per form. Test: tools/staff-test.js |
| headband-home.js | 102 | Animated headband on the Today card: poses, glow, relief when a vow is kept (display only) |
| habit-progression-addon.js | 417 | Habit-based difficulty and cultivation |
| habits-first-w25-addon.js | 320 | Vow list and New Vow sheet |
| today-feedback.js, profile-button-addon.js | 871, 252 | Check-off effects, 30-day scroll; profile button |
| ravine-tutorial.js | 760 | Misty Ravine tutorial: map, steps, fights, art loading |
| splash-screen.js, loading-screen.js | 220, 193 | Launch crown; area loading screens |
| onboarding.js | 264 | The three opening screens for new players (OPENING TUNING at the top); replay from Settings is a demo that changes nothing. `mayWrite` guards existing habits. Test: tools/opening-test.js |
| first-tips.js | 67 | One short tip the first time each thing comes up (TIPS list at the top); `db.tips` = seen. Test: tools/opening-test.js |
| fonts/wukong-wei.woff2 | 28 | The game's own headline font 'Wukong Wei', drawn by tools/build-wei-font.py. Headings only; lower case shows as small capitals. |
| sw.js, style.css, index.html | 23, 1129, 194 | Offline cache list; layout; page and script order |
<!-- files:end -->

Map tidy-ups (made on v88): `MapMatch.tidy` runs last, once every road is in place (drops old flat stairs, joins roads, sends the pagoda road round Subhuti's yard, `yardRoads` gives each yard a path, village fence). `REACH` and `TRIM` in map-match.js run roads into yards or trim their ends. `strokeRoads` paints all road rims before all surfaces.
Buildings: `homeRects` in app.js (art/homes.webp, art/homes-snow.webp; tools/cut-homes.py makes both). Pick them per place in `SITES` (map-match.js) by name without home_ or snow_. Art names starting with `snow_` or `home_` keep their white; others lose it in `cutout`.
Subhuti's walled yard: `COURT` and `LODGE` in app.js, floor in `courtFloor`, straight wall, gate and fence pieces from tools/cut-courtyard.py. `villagerail_0.35` is a fence piece tilted by that slope. `yardShape` makes each yard's edge uneven.

## Common jobs
- Start camp (herbalist Lin, Mei, cart, pot, board, seats, garden): START CAMP TUNING at the top of `southCamp` in app.js (`THINGS`, `FEET` = where he cannot walk). People and things are art/start-camp.webp, cut by tools/cut-start-camp.py, which also makes four of the menu icons in art/foothill-camp.webp.
- One art style (Hayden's choice, 2026-12-25): all Map 1 art follows small Wukong: thin dark brown outline, flat shading in few tones, never a heavy black line; Wukong's own five forms stay as they are. `tools/ink-match.py NAME` redraws a sheet that way at the same size (list and numbers in `JOB`; sources are read from commit 9ab9c20, so add newer art with its own commit; a tool that cuts one of these sheets again gives the old look, so run it through ink-match after). Each place keeps to two main colours and an accent, the palette Hayden picked (`PALETTE`; outlines #2b1d14, gold only for the headband and rewards). Grass clutter stands in clumps: `CLUMPS` in painted-ground.js.
- New art: save it as WebP. Run `python3 -I tools/shrink-art.py` if a PNG or JPG lands in art/ (it converts and fixes the names in the code). Screenshots and test captures never go in the game folder.
- Erase all progress (profile): `askErase`, `eraseAll` in profile-button-addon.js. A new storage key must be added to its `SAVE_KEYS`. Test: `node tools/erase-test.js`.
- Satchel: `inventory` in `satchel` (app.js) lists everything with what it is for and where it is (SATCHEL WORDS; check them if a camp, road or plant moves). `now` = Needed now, `find` = Still to find. A thing he has 0 of never shows its picture (Hayden's rule). `satchel.got(key)` shows the "+1" card, `glint` the twinkle on pickups (`GLINT_NEAR`, `GOT_SHOWS` at the top of app.js). Test: tools/satchel-test.js.
- Habit rewards or copper: `checkHabit`, `copperRate`; shop in `satchel`.
- First map difficulty: DIFFICULTY TUNING in habit-progression-addon.js, BOSS PHASE TUNING in fighter.js, test tools/difficulty-test.js. Defeat and shrines: `riseAtShrine` in app.js.
- Headband (missed days): rules and numbers in `HEADBAND` and `getDailyAura` (habit-progression-addon.js); `Fighter.rank` and `headband()` feed fights. Art: tools/cut-home-awakening.py.
- Camp or enemy strength: fighter.js, `scaleFoe`, `combatModifiers`; Peach and Bamboo camps in their own files.
- Enemy art: add the sheet to `FILES` and a line to `MOB_SHEETS` in mob-anim.js. `MobAnim.key` picks the sheet; `f.skin` overrides it. Missing art falls back to the old drawing. Don't add mob sheets to sw.js.
- Diamond slots: arts and forms are ids 5 to 13, Qi skills 15 to 17 (`QI` in game-hud.js). `Fighter.normalize` must accept every id. New slot art or skills go in `pickSkill` and `combat`.
- Fight rings: painted mist and Qi ring in `ArenaMist` (app.js), tuning `QI_RING_*` at the top; art cut by tools/cut-arena-rings.py. The drawn rings are the backup if a file is missing. Bar sizes: HUD TUNING in style.css.
- HUD art: replace tools/art-src/wukong-hud-bars.webp and run tools/cut-hud.py (writes art/hud/). A character sheet only needs `window.LoadoutSheet={toggle(){}}`.
- Misty Ravine tutorial (plays before the Foothills, own map): ravine-tutorial.js, tuning at the top, steps in `LESSONS`. `run.ravine` marks it and it never writes `db.checkpoint`. Its art loads on entry and is freed on exit, so keep it out of sw.js. Re-cut art with tools/cut-ravine.py. River: tools/cut-ravine-walls.py (its wall pieces are no longer used). Cliffs, mossy tops and plants: tools/cut-ravine-cliffs.py; `findRim` finds the floor's edge, `cliffs` lays the rock along it, sizes are `WALL`, `CLIFF_LEAN`, `LIP`, `PLANT_GAP`. Hayden wants lit walls, never dark fill. Enemy rows are in art/ravine-mobs.webp: idle, wind-up, strike, hit.
- Refine a Map 1 placeholder: change its row in `SITES` or its look in `LOOKS` (map-match.js). `settle` moves a building off roads and quest places.
- Map paintings: art/atlas-scroll.webp and art/foothills-map.webp are for the map screens only and must stay out of sw.js FILES. The walking ground is drawn by `paintGround`.
- Quest 9 art: guards are art/mob-watchman.webp, the rest art/north-*.webp, all cut by tools/cut-north-road.py. The guards' eight-step walk is made by tools/walk-cycle.py (WALK TUNING); leg speed is `STRIDE` in north-road.js. The straight gate here and in the snow camp is `door` and `GATE` in snow-camp.js, art from tools/cut-straight-gate.py (run after cut-snow-gate.py, which only the throne still needs). The look at the snow camp after it is the `camp` scene in story-scenes.js.
- Snow camp (quest 10): fights in snow-guards.js (GUARD TUNING), the camp in snow-camp.js (CAMP TUNING), test tools/snow-camp-test.js.
- Havoc boss: HAVOC TUNING and `MOVES` in havoc-boss.js. Two different fights: Red Ridge (`f.unit` is 'Havoc') uses `PLANS`; quest 10 (no `f.unit`) uses `NORTH_PLANS`, `CHAINS` and the NORTHERN FIGHT ONLY numbers (black wind, thrown blade, three gales). Blade art: tools/cut-havoc-blade.py. Throw, bare-handed, catch and defeat poses: `havoc3` (tools/cut-havoc-fall.py). When he dies `HavocBoss.fall` moves him to `r.fallen` and the battle ends only when `HavocBoss.falling` returns false; timings are `FALL` and `FALL_NORTH`. Test: `node tools/havoc-test.js`. His old attack in fighter.js is only used by the debug preview.
- Walking and running speed on the map: MAP_WALK, MAP_RUN, STICK_WALK, STICK_RUN at the top of app.js, used by `mapSpeed`. Small push walks, big push runs, C walks on a keyboard. The guard post of quest 9 has its own slower numbers in north-road.js.
- Attack feel: ATTACK and DODGE TUNING at the top of app.js, then `triggerBasicTap`, `triggerHeavyRelease`, `dodgeNow`. Disciple and up use GROWN_COMBO_POWER and GROWN_COMBO_PACE (keep their sums equal, or he gets stronger), poses in wukong-forms.js.
- Dodge flash: `dodgeOpens` in app.js is the only rule for a perfect dodge; `MobAnim.lit` gives the enemy a faint jade tint while it is true (`GLOW_FILL`; Hayden found a strong flash too obvious, keep it subtle). A boss answers through `HavocBoss.imminent`. No shapes on the ground.
- Leaving a camp alive (Retreat, walking out, closing the game): `Fighter.leave`, tuning `LEAVE_AT`. A defeat is `Fighter.reset` or `riseAtShrine`. Free Sunder Slam: `HabitQi.free`, saved as `db.fighter.taste`. Test for all four: `node tools/combat-test.js`.
- Boss health bar: `bossBar` in game-hud.js, look in `#bossBar` at the end of style.css. Counted words: `many(n,'habit','habits')` in app.js.
- Qi attacks: costs and cooldowns in `HabitQi` SKILLS, buttons in game-hud.js.
- Stuck while walking, or the wind points wrong: `routeAim`, `explore`, `trailBearing`, `solids`.
- A main quest: `mountainStages`, `mission`, `missionTick`, `missionAction`.
- No floating place names or "Cleared" tags while walking (Hayden's rule): use `placeLabel`, off by `PLACE_NAMES` in app.js.
- Mountain map names: other areas push a function into `BirdMap.places` (short names, `camp`, `done`); `SITE_NAMES` and `drawNames` in bird-map.js place them without overlaps. No numbers or codes on the map (Hayden's rule).
- 30-day scroll: `openScroll`, `dayRecord` (view only) in today-feedback.js. Test for both: `node tools/calendar-map-test.js`.
- Before every release run `node tools/freeze-test.js` (about a minute).
- Stutter on a device: never call `tiles.clear()` when a picture loads, use `repaintGround`. Settings > Show frame rate (`speedMeter`). Lag: `sprite`/`cutImage`, `terrain`, `tall`, `MountainRender.prop`. The next ground tile is painted in steps: `paintTile` (yields), `tileStep`; never yield while blendTile or underTile is half used. No canvas `filter` in loops. Never draw many small sprites straight from a big sheet each frame. Keep these when merging another AI's build.
- Images and offscreen canvases on the main page: use `SeaMemory.image()` and `SeaMemory.canvas()`.

## Saves
- `loadout` = {head, shoulders, chest, gloves, pants, shoes, belt, weapon}, tiers 0 to 4 (old `[weapon, armour]` saves convert in `migrate`). `loreClues` = clue ids such as `shoulders-4`. Gear only changes at a Camp Shrine; a map adds its own with `land.campShrines=[{x,y}]`.
- `localStorage.wukong1`, version 2, written only by `persist()`. `habitQi` and `sealNodes` are the newest fields. Practice mode uses `wukongUnlimited`; vows use `wukong25_habits_first_v1`. `db.ravine` = `{step,done,lore}` for the tutorial.
- Two separate Qi values: `db.habitQi` is saved and pays for the waterfall seal; `run.qi` is for Qi attacks and refills from today's habits.
- `db.seen` = explored squares of the mountain map (30 rows of 30 bits), written by bird-map.js.
- Checkpoint `collected` ids already used: 0–12, 20, 30–32, 40–46, 50–52, 60–61, 64–66, 70–72, 80–90, 99–135, 150–157, 170–178, 180–192 (190 Havoc dead and the ice cave open, 191 wolf beaten, 192 wolf home; 86–88 were the old quest 9). Never reuse one. Grep before picking a new id. Meanings: docs/old-HANDOFF.md and docs/HISTORY.md.

## Run and test
- Play: `python3 -m http.server 8000`, then http://localhost:8000/#game. Add `?nosplash` to skip the launch screen.
- Unsaved test links: #start (the opening scene and the road to camp 1), #minigames (also -tiles, -peach, -race, -spar, -fish; trophies do count), #quests, #falls, #trails, #stealth, #lingtai, #valley-C1 to C4, #valley-fight-C1 to C4, #foothills-fight-1 to 4, #combat-tap (also charge, dodge, hit, death, defeated, sunder, pillar, decoy), #dragon, #ravine, #ravine-1 to #ravine-10.
- Tests need Playwright and `CHROME=/path/to/chrome`. `node tools/smoke-test.js` runs by itself. The others need the server on port 8000.
- Small edit: run only the test for that part. Full set once, right before a release. `tools/fast.js` makes rule tests draw one frame in 12 (story, wind, loadout and quest use it); not for picture, speed or freeze tests. Build the map once per page: each `startFight()` on a new run costs about 2.5 s here.
- Mob sheets and the Havoc fight: `node tools/mob-sheets-test.js`, `node tools/mob-animation-test.js`.
- A fresh save starts in Misty Ravine, except in automated tests, which start in the Foothills unless the address has `?ravine`. Tutorial test: `node tools/ravine-test.js` (PART=1, 2 or 3 for one part).
- Out of date, failing before V55 too: fighter, progression, mountain-render, quest, foothills. A failure there is not proof of a new bug.

## Release
Live site: https://choyb30.github.io/wukong/ (repo choyb30/wukong). Bump `VERSION` in sw.js every time and add new files to its `FILES` list. Push the same files to main and gh-pages.
