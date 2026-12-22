> Old notes, kept for reference. Rules and the current code map are in AGENTS.md. Line numbers and version numbers below are out of date. Files named here may have moved into docs/.

# Wukong | Gemini transfer

This folder contains the full game, habit tracker, original asset files, development notes and tests. Begin with HANDOFF.md, especially the Owner’s rules. Then read the newest sections of CLAUDE.md and inspect app.js and art/. Read START-HERE.md for the Wukong 25 development roadmap and instructions for continuing. Historical development notes may describe earlier behavior.

## Launch and play
From inside the extracted Wukong folder, run `python3 -m http.server 8000 --bind 127.0.0.1`. On Windows with the Python launcher use `py -m http.server 8000 --bind 127.0.0.1`. Keep filenames and relative paths intact. Canvas reads image pixels, so use HTTP.

| URL | Purpose |
|---|---|
| http://127.0.0.1:8000/#today | Habit tracker, settings and backups |
| http://127.0.0.1:8000/#game | Story, Unlimited camp practice and Challenge |
| http://127.0.0.1:8000/#falls | Unsaved Quest 4 replay at the mountain and Water Curtain Cave |
| http://127.0.0.1:8000/#quests | Unsaved Flower-Fruit Mountain replay starting at Elder Gibbon |
| http://127.0.0.1:8000/#trails | Unsaved preview beside the first jade chest after Quest 1 |
| http://127.0.0.1:8000/#stealth | Unsaved replay starting at the Quest 9 scout |

Open a replay URL in a fresh tab. Drag to move, or use arrow keys. Follow quest provides guidance. Talk and accept at the gold exclamation mark. For optional stops, walk toward a mint diamond. Tap its action button. Open Map and choose Open trail journal to browse clues and pin a stop. The mint compass dot points to the pin while the gold pointer keeps tracking the main quest.

## Current build · Flower-Fruit Mountain

This optional edition includes Wukong 24’s habit progression. See the Wukong 25 notes in CLAUDE.md and the map in AGENTS.md. Keep the Stage 6–8 subzone and test the return to Scout with tools/lingtai-test.js.

Wukong 24 adds Level 1 Story habit progression to Wukong 23. Keep habit-progression-addon.js before app.js. Use the code map in AGENTS.md, the Wukong 24 notes in CLAUDE.md and tools/progression-test.js.

Read HANDOFF.md first, then the final three development sections in CLAUDE.md and inspect app.js and art/. Continue from this build. Preserve all features, original 2D art, localStorage.wukong1 version 2, checkpoint world 4, collected IDs, backup and restore, Unlimited practice and the other regions. Keep edits on Level 1. Show previews and wait for approval before major visual changes. Test and document significant changes and return complete updated files.

The six-zone mountain includes five stairways, two fords, the bridge and twelve optional discoveries. The ten NPC quests cover the opening battle and two rescues, building the raft, escort and bridgehead ambush, waterfall lanterns and the Jade Gatekeeper duel, two-wave forest fight, dummy training, third-watch knocks, shrine trial, five-patch stealth crossing with a pebble distraction, and the two-phase Demon King. Wukong 21 retains a separate walkable stone hall. Inspect the bridge and hearth, fight the guardian, then claim the throne. The current flags and save behavior are documented at the end of CLAUDE.md. Dedicated cinematics are still pending.

Wukong 21 adds the Satchel and copper rewards. Start at /#today, check a habit, tap Satchel and buy berries. Use the story mode to heal while travelling. Run node tools/satchel-test.js for migration, payouts, shopping, healing, item pins and touch checks. Wukong 22 integrates the Southern Foothills and the Monkey Village courtyard in a separate candidate. See previews/south/ and the latest CLAUDE.md notes. Wukong 23 adds A Cure for the Climb, The Red Sash Bandits and The Cicada’s Secret. Choose Foothills near Elder Gibbon. New gameplay lives in southCamp inside app.js and reuses the sprite sheet art/foothill-camp.png. Run node tools/camp-test.js and see previews/foothills23/. Keep the camp art in the service worker manifest. Additional biomes are future proposals.

See test-results.txt and previews/ for current checks and captures. Run node tools/cave-test.js to exercise the new cave and recovery logic. The old overview.jpg is historical. Regenerate individual screenshots with node tools/quest-snaps.js. Browser tests do not replace testing on a physical iPhone. No personal save is included.

## Development checks
Run in an isolated copy with Node and Playwright installed. `npm install --no-save playwright` and `npx playwright install chromium webkit` install the developer dependencies. Start the HTTP server as above, then run `node tools/discovery-test.js` and `node tools/replay-test.js`. The first uses isolated scene setups plus mobile taps. The second uses fixed simulation steps and the normal combat engine through all ten stages. Other suites cover area patrols, optional trail life, stealth, NPC taps, rescues, save migration and touch layouts. Run `node tools/smoke-test.js` for the self-hosting smoke suite. BASE_URL and CHROME can override the served origin and Chromium binary. Browser emulation alone does not certify a physical iPhone.

## Suggested first message for Gemini

> This is my existing 2D Wukong habit tracker and RPG. Read Wukong/HANDOFF.md first, especially the Owner’s rules, then CLAUDE.md and GEMINI.md. Inspect app.js and the available artwork. Summarize what you can actually inspect and wait for my next change. Continue from these files, preserve existing features, saves and original artwork, keep map edits on Flower-Fruit Mountain, and show a preview before major visual changes. Test changes, update CLAUDE.md and return complete changed files. If only the text bundle is available, tell me which binary assets you still need for a running preview.
