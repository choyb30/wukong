# What is where in app.js

`node tools/code-map.js WORD` prints the matching rows with their present line numbers.

| System | Names |
|---|---|
| Rewards from outside the game: Spirit Road XP and Qi, workout and sleep bonus, Focus sessions (+15% after 25 minutes, -20% when broken; saved in `vow.focus.v1`) | `wvRoadReward`, `WVHealthPower`, `VowFocus` |
| Tuning numbers: vows, looks, attacks, dodge, arena, brew | `$`, `SAVE_VERSION`, `PILLAR_STEP`, `HEAVY_POWER`, `DODGE_DISTANCE`, `FOCUS_MAX`, `BREW_COOLDOWN` |
| Saves | `freshSave`, `migrate`, `persist` |
| Today page, daily streaks | `key`, `rewards`, `score`, `cultivationView`, `draw`, `migrateSatchel`, `fullStreak` |
| Custom vows, Grace Scrolls, pillars | `PILLARS`, `vowDue`, `vowExcused`, `activeStreak`, `earnGrace`, `graceSheet`, `pillarBonus`, `brewLimit`, `mindStrike`, `vowSheet` |
| Checking a habit, copper, history, settings, backup | `copperRate`, `toggle`, `checkHabit`, `walletView`, `evolution`, `historyView`, `settings`, `showNotice`, `restore` |
| Practice, replay, story offers, gifts | `canvas`, `freeMode`, `startMountainReplay`, `storyOffers`, `offerStory`, `acceptStory`, `gift`, `bossGift`, `setFree` |
| Start screen, stats, links, start a fight | `adventure`, `refreshStats`, `route`, `pauseFight`, `menu`, `startFight`, `makePack` |
| Enemy drawing: shape bodies, then painted bodies | `enemyRig`, `patrol`, `beastBody`, `paintedRigs`, `paintedPlans`, `rigPose`, `mountainPose`, `paintedBody` |
| Roaming packs, enemy scaling | `roamSegments`, `roamPack`, `openingPacks`, `roamTick`, `combatModifiers`, `scaleFoe`, `engageRoam`, `roamDone` |
| Enter and leave fights, waves, blessings | `engage`, `leash`, `withdraw`, `waveDone`, `blessings` |
| Story text, gear, checkpoint | `books`, `quest`, `gear`, `equipped`, `armory`, `saveQuest`, `toggleMap` |
| Regions, image loading | `grove`, `regions`, `atlas`, `tactics`, `themes`, `asset`, `castPortrait` |
| NPC talks, side quests, atlas page | `people`, `deeds`, `talk`, `talkPick`, `folkView`, `drawAtlas` |
| Sprites and ground tiles (speed fix lives here) | `props2`, `envArt`, `tex`, `spriteCut`, `cutImage`, `sprite`, `terrain` |
| Map 1 layout and foothills ground | `firstMap`, `foothills` |
| Map 1 river, village, secrets, sites | `firstMapFeatures`, `drawAnimalTracks` |
| Ground, trails, banks | `paintGround`, `trailStyle`, `paintCarvedBanks`, `paintTrail`, `propSolid` |
| World build, scenery placing, collision, tile drawing | `mapBuild`, `scatter`, `layoutTile`, `tall`, `solids`, `solid`, `splatTex`, `render` |
| Trail wildlife, optional stops, jade chests | `waysideStories`, `trailLifeTick`, `trailStops`, `trailTick`, `trailVisit`, `trailReward`, `jadeChest`, `trailCompass` |
| Main quests 1 to 10 | `openLand`, `mountainStages`, `mountainRoute`, `mission`, `completeStory`, `startCrossingAmbush` |
| Quest logic, objectives, route help | `missionTick`, `rescueChild`, `missionAction`, `routePoint`, `objectiveView`, `goal` |
| Walking, the way to the quest, puzzles | `routeAim`, `slideStep`, `explore`, `mapLabel`, `puzzles`, `puzzleView` |
| Waterfall, cave, lake | `escarpment`, `cliffSolid`, `mountainArt` |
| Water life, time of day, light, overworld drawing | `waterLife`, `mountainTime`, `mountainLight`, `propsView`, `togglePeak`, `walkView`, `travelHUD` |
| Enemy attacks and AI, fight end | `battlefield`, `planAttack`, `landAttack`, `monsterTick`, `enemyMagic`, `warnings`, `finish` |
| 72 transformations | `moves`, `forms72`, `transform`, `animalMove`, `tickForms`, `drawAnimal` |
| Enemy portraits, cloud somersault | `foesArt`, `drawFoe`, `foeInfo`, `launchCloud`, `tickCloud`, `drawCloud` |
| Abilities, stone form, skill bar, ability effects | `arts`, `stoneForm`, `skillbar`, `layoutHUD`, `resizeViewport`, `magicHit`, `cast`, `showArts`, `deck` |
| Fight buttons and gestures: attack, retreat, brew, basic, heavy | `attackNow`, `retreatFight`, `drinkBrewNow`, `triggerBasicTap`, `triggerHeavyRelease` |
| Hero drawing: forms, arms, armour, faces, weapons | `infant`, `gallery`, `renderArm`, `suit`, `portrait`, `babySprite`, `heldWeapon`, `knuckles` |
| Habit Qi attacks: Sunder Slam, Jade Pillar, Stone Decoy | `HabitQi` |
| Hero sprite (painted forms; only a shadow until the sheet has loaded) | `heroSprite` |
| Defeat card, per-frame game step, damage taken | `spareImpSeed`, `showDefeatCard`, `step`, `hurt` |
| Fight scenery, arena, mist wall, fight drawing | `circle`, `scenery`, `getCampArena`, `ArenaMist`, `releaseMountain`, `paint` |
| Touch and mouse input, dodge, rotation fix, main loop | `point`, `dodgeNow`, `rotationFix`, `frame`, `gameFault` |
| Southern Foothills camp and quests | `southCamp` |
| Satchel, then service worker start-up | `satchel` |
