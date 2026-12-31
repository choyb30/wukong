# Wukong's Vow: read this first
Habit tracker plus a 2D action RPG based on Journey to the West. Plain HTML, CSS and JavaScript on one Canvas 2D: no framework, no build step. The owner, Hayden, is not a developer, so explain things plainly and briefly.

## Keep token use low
1. This page plus the one topic file your job needs is enough. Don't read the other topic files, all of app.js (about 145,000 tokens), docs/HISTORY.md, style.css or art/.
2. `node tools/code-map.js WORD` shows where a thing is: app.js line numbers and the notes that mention it. Then read only that range: `sed -n '4545,4700p' app.js`, 50 to 150 lines at a time. Some lines are very long: add `| cut -c1-400` to greps.
3. Background of a feature: `grep -n "^## " docs/HISTORY.md`, then that one section.
4. Several changes: one build, one test, one release. Run only the test that covers your change, plus smoke-test before a release.

## Topic files, in docs/guide/
| Job | File |
|---|---|
| Fights, enemies, bosses, difficulty, dodge, camera, brews, headband effect | fights.md |
| Abilities, hair clones, staff, what gear does and how it looks worn | abilities-and-gear.md |
| Wukong's five forms, portraits, evolution, logo | wukong-looks.md |
| Map 1 ground, roads, buildings, shrines, animals, map screen, walking speed, getting stuck | map1.md |
| Story scenes, tutorial, village, quests 1 to 10, ice cave | quests.md |
| Dragon Palace, quests 11 to 13 | dragon-palace.md |
| Underworld (map 2) | underworld.md |
| Home, vows, copper, weather, gym, opening screens, tips | home.md |
| Spirit Road duels, cliff path, lock pick | spirit-road.md |
| Fight buttons, bars, menus, Satchel, Equipment sheet, Logbook | menus-and-hud.md |
| Music and sounds | sound.md |
| New or changed pictures, art style, stutter and lag | art-and-speed.md |
| Saves, save ids, tests, test links, release, iPhone app | release.md |
| Which system of app.js does what | app-map.md |

## Owner's rules
- Work from this build. Never rebuild from scratch or remove a feature without asking. The live build is the base: copy new work from other AIs into it, never replace it.
- Always 2D. iPhone Safari and desktop, touch with two fingers (move and use an ability), no page scrolling during play.
- Old saves must keep working. Any save change goes through `migrate()`. Read release.md first.
- Show a preview and wait for a yes before big art, animation or map changes. Small numbers: just pick sensible ones.
- Keep work to the first map, Flower-Fruit Mountain (region 0), unless asked.
- Original artwork only. Awakening stays unarmoured. No geometric limbs, detached arms, oversized hands or heavy black outlines. Wukong's forms, the logo, the red brush button, the stamps and the bamboo pieces are Hayden's own drawings: don't redesign them.
- Keep tuning numbers together at the top of app.js or of the feature's own file. Test before saying it works. Give Hayden the full updated game, never snippets.

## Shared work and release
- `main` is the only place where the game is edited, by Antigravity (UI: home-ui-v2, quiet-focus) and Claude (gameplay). The website and the iPhone app both take it from here.
- Pull `main` before starting. Commit only your own change, pull again, then push. Never force-push, never replace whole files with an older copy.
- Release: bump `VERSION` in sw.js, add new files to its `FILES` (not art that loads on entry), push the same files to `main` and `gh-pages`. Before it, read release.md.
- The app's code hooks onto names in the page and `VowFocus`. Before renaming anything on Home or in Focus, check the list in release.md.

## Keeping these notes short
- Details go in the topic file, never here: this page stays under 6,000 characters. A few lines per feature, no changelog (that is docs/HISTORY.md, also a few lines).
- A new .js file gets one line in its topic file: `- **name.js**: what it does, where its tuning is, its test`. A new system in app.js gets a row in app-map.md, first name = the function it starts with.
- After editing a .js file run `node tools/code-map.js`: it reports names and files in the notes that no longer exist.
