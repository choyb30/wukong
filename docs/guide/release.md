# Saves, tests, release, website and app

- **sw.js, style.css, index.html**: Offline cache list; layout; page and script order

## One game, two places: website and iPhone app
Since 2026-12-29 this repository's `main` is the only place where the game is edited, by Antigravity (UI) and Claude (gameplay). The website and the iPhone app both take it from here.
1. Before starting: pull `main`. Commit only your own change, pull again, then push. Never force-push, never replace whole files with an older copy.
2. Pushing `main` changes the shared game; the website itself is the `gh-pages` branch (see Release). Bump `VERSION` in sw.js.
3. Never edit the app's `App/public`: it is a packed copy. On Hayden's Mac `Wukong-iPhone-App/update-game.command` fills it from the `wukong-game` folder next to it (a clone of `main`; unpushed work is included, so UI can be tried in Xcode first). It stops if `App/public` was edited by hand.
4. Only in the app, edited there: Swift files, widgets, `App/health.js`, `App/companion.js` (the app's own Focus screen, a twin of quiet-focus.js: change both). Free Apple account: nothing paid, such as WeatherKit. Never break the `.atDocumentEnd` start of health.js or remove HealthBridge, WeatherBridge, MotionBridge or CompanionBridge from CapacitorView.swift.
5. The app's own code hooks onto the page. Keep these names: `#today #habits`, `[data-record]`, `.vowName`, `.vowOff`, `#mountainFocus`, `#v2SetHomeSounds`, `#v2Settings`, `#v2RestoreFile`, `#v2Nav [data-tab]`, `#v2BandBuffs`, `#v2Stage`, `#pilgrim`, `#idleSpace`, and `VowFocus` with 'capacitor:' in app.js. `location.protocol` is 'capacitor:' in the app.
6. Backup of the app project: branch `claude/project-thread-34q5fd`, folder iphone-app/. Never merge it into main or gh-pages.

## Before a release
- Before every release run `node tools/freeze-test.js` (about a minute).
- Updates on the website: `fill` in sw.js copies every picture and sound that is still the same size from the old cache and downloads only the rest, 4 at a time (before v180 each release downloaded 57 MB while he played). So a changed picture that could keep its exact size needs a new name.

## Saves
- `loadout` = {head, shoulders, chest, gloves, pants, shoes, belt, weapon}, tiers 0 to 4 (old `[weapon, armour]` saves convert in `migrate`). `loreClues` = clue ids such as `shoulders-4`. Gear only changes at a Camp Shrine; a map adds its own with `land.campShrines=[{x,y}]`.
- `localStorage.wukong1`, version 2, written only by `persist()`. `habitQi` and `sealNodes` are the newest fields. Practice mode uses `wukongUnlimited`; vows use `wukong25_habits_first_v1`. `db.ravine` = `{step,done,lore}` for the tutorial.
- Two separate Qi values: `db.habitQi` is saved and pays for the waterfall seal; `run.qi` is for Qi attacks and refills from today's habits.
- `db.trees`, `db.keptTold`, `db.comebackAt`, and on a day `kept` and `comeback`: peach trees, days kept, comeback bonus (vow-trees.js).
- `db.mirror` = {from, here, met, ready, find}: days counted since, since when he sits in Wukong's place, first talk done, ready line said, day of the last find (mirror.js).
- `db.seen` = explored squares of the mountain map (30 rows of 30 bits), written by bird-map.js.
- `db.stops` = names of the shrines and fires he can travel to (shrine-travel.js).
- Checkpoint `collected` ids already used: 0–12, 20, 30–32, 40–46, 50–52, 60–61, 64–66, 70–72, 80–90, 99–139, 150–157, 170–178, 180–192 (190 Havoc dead and the ice cave open, 191 wolf beaten, 192 wolf home; 86–88 were the old quest 9). Never reuse one. Grep before picking a new id. Meanings: docs/old-HANDOFF.md and docs/HISTORY.md.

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
