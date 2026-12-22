> Old notes, kept for reference. Rules and the current code map are in AGENTS.md. Line numbers and version numbers below are out of date. Files named here may have moved into docs/.

## v50 · East Sea depth

Extract the patch over v49. Keep the folder structure and overwrite matching files. Follow [the handoff](east-sea-notes.md). From D1 walk north beneath the dragon arch. At D5 walk up the steps and choose Enter Crystal Palace.

## v49 · Living East Sea

Merge this patch over v48. See [installation and checks](east-sea-notes.md). The six East Sea sites, connecting reefs and six palace spaces have new artwork and ambient effects. The existing Map and local action controls remain in place.

## v48 · Inside the Crystal Palace

Apply the patch over v47 as described in [the handoff](east-sea-notes.md). From the East Sea choose **Map → D5 → Enter Crystal Palace**. Tap a gold marker to walk to it, or drag and use the nearby action. Take the south steps back to the courtyard and again to the sea. The room map also offers direct navigation. Follow D1 to surface.

## v47 · East Sea and the Jade Dragon Seal

[Installation, testing and handoff notes](east-sea-notes.md)

Serve this folder over HTTP. Open `/?nosplash#dragon` for a practice trip with 30 Qi. For your saved story, open `/#game`, check off three habits and approach Water Curtain Falls from the south. Choose **Upper pool**, hold the glowing lantern, rock and pearl weed, then tap **Dive**. From the East Sea you can follow a current on **Map**. Choose **D1** and tap **Surface / Return** to return to the same bank.

## Wukong 25 · Compact game HUD

Serve this folder over HTTP and open `#game`. Tap the single-line objective for details, Follow quest or Foothills. Tap the objective again or touch the terrain to close it. Turn the phone sideways to move the controls into the corners. The iPhone layouts are in [portrait](../previews/compact/Portrait.png) and [landscape](../previews/compact/Landscape.png). [Open the checklist](../previews/compact/Landscape-details.png) or [read the checks](compact-hud-results.txt).

## Wukong 25 · Mountain lighting

[Compare five scenes](../previews/lighting/compare.html) or read the [test results and file list](test-results.txt). Serve this Wukong folder over HTTP and open `#game`. The update is active in the main game. To inspect the lighting while on Flower-Fruit Mountain, run `mountainTime.pause()` and then `mountainTime.set('night')` in the browser console. Other presets include dawn, day and dusk. Run `mountainTime.resume()` to restart the clock.

## Wukong 25 · Foothills combat animation

[Watch the animation reel](../previews/animation/foothills.mp4) or open a combat screenshot from [Smoldering Foothill](../previews/animation/play-1.png), [Hollow Grove](../previews/animation/play-2.png), [Timber Quarry](../previews/animation/play-3.png), [Red Ridge](../previews/animation/play-4.png) or [Stage 10](../previews/animation/play-5.png).

For a quick preview, open the game menu and run `debugTestMobAnim('Brute')` in the browser console. Use **Esc**, **×** or `debugTestMobAnim('stop')` to close it. The viewer has its own timeline. Open it outside a fight because it leaves the live game running.

- Choose Scout, Raider, Slinger, Brute, Vanguard, Shaman, Chieftain or Havoc.
- The second argument accepts IDLE, WINDUP, STRIKE, RECOVER, HIT, BLOCKED, ENRAGE, SUMMON or CYCLE. Try `debugTestMobAnim('Vanguard','BLOCKED')` or `debugTestMobAnim('Havoc','ENRAGE')`.
- For frame inspection, run `const demo = debugTestMobAnim('Slinger','WINDUP')`, then `demo.seek(.67)`, `demo.play()` or `demo.close()`. Seek uses seconds on the preview timeline. Isolated WINDUP stretches anticipation to 0.95 s for inspection. Use CYCLE for normal timing.

## Wukong 25 · Main story camps and bird’s-eye map

The Fighter route has four distinct outposts, eight enemy designs and a unique Quest icon for each raft material. Follow the quest card southwest toward the bamboo and signal fires. At Red Ridge, watch the red sweep indicator inside the ring. Low bamboo spikes splinter when a hit lands nearby. The stone and timber walls stay in place.

See [all four camps](../previews/fighter/all-four.jpg), [the Stage 10 fight](../previews/fighter/Havoc.png) and [the four raft materials](../previews/fighter/materials.png). Use Settings to export your save before switching to a different website or device.

Serve the Wukong folder over HTTP and open `#game`. Choose **Start story** on a fresh save or **Continue story** on a saved game. All four camps are on the normal Flower-Fruit Mountain map. Turn off Unlimited practice for story progression.

Open **Map → Foothill camps** to see the four numbered camps, raid order, stages and drops. The blue dot marks your location. **Whole mountain** covers the entire level. Tap a lit shrine to travel or open the Journal for discoveries. See [the camp map](../previews/fighter/Map.png) and [the mountain](../previews/fighter/Mountain.png).

A new run starts with Smoldering Foothill. In an older quest save, walk into the next camp or select **Map → Track camps**. Choose **Track quests** between camps to return to the NPC objectives. If you have started Old Fisher’s quest, collect his reeds and timber plus the four camp drops to build the raft, then continue to The Crossing. A direct camp run without an accepted quest advances to Level 2 at launch. Quest replay remains separate and does not save progress.

Tap the quest card to follow the dirt trail, or walk into the marked clearing. Open **Map** to change the five slots before entering. Camp battles lock the loadout until the camp clears or resets. Tap a basic attack to close in and drag to dodge. Use Pause for battle healing or to abandon a camp.

| Southwest camp | Map position from top left | Stages | Drop |
|---|---|---|---|
| Smoldering Foothill | 0.295, 0.895 | 1–3 | Hemp Rope & Bindings |
| The Hollow Grove | 0.130, 0.910 | 4–5 | Waterproof Pitch & Resin |
| The Timber Quarry | 0.125, 0.820 | 6–7 | Heavy Lashed Timber Logs |
| Red Ridge Stronghold | 0.195, 0.765 | 8–10 | Chieftain's Iron Cleats |

HP carries forward across all ten stages. Two healing items are available per camp attempt, subject to owned stock and an eight-second cooldown. Death, retreat, abandoning or reloading an active battle resets the current camp at a safe landmark. Spent items stay spent. Earlier clears and materials stay in the Satchel. After defeating Havoc, follow the trail to the south bank and choose **Build raft**.

Basic attacks recover in 0.45 seconds. The Quarry absorbs 8 damage per hit and Red Ridge absorbs 12. Flank a Vanguard or use a damaging skill to open its shield. Avoid burning ash and dodge the Chieftain before its 25-second speed increase. The Demon King calls two Scouts at 80% HP, attacks in unblockable pairs below half, and hits for 2.5× after 45 seconds of battle. Completed habits and perfect-day bonuses count toward 100 Habit XP for armor piercing. Sleep and nutrition still count toward evolution.

See `test-results.txt` for the file list and checks. Screenshots in `previews/fighter/` use isolated browser fixtures. The map backgrounds use the same terrain and trail geometry as the playable world.

## Earlier releases and original story route

## Wukong the jade update
Serve Wukong over HTTP and open #game, then start or resume a story. The live HUD is in game-hud.js and style.css. app.js bridges camera size, canvas input and HUD state. Today retains the earlier jade background. Cache v19. Preload art/faces.webp and reject partial or empty cached portraits.
Tap the quest card to follow when no action prompt is shown. Use the floating prompt to interact and the Foothills link to open the camp guide. Map and Satchel retain their existing availability rules.
In battle tap a basic slot to select and close in. Tap the corner arrows or hold a slot to swap. Empty slots appear until more skills unlock. Animal forms temporarily replace the four secondary slots. The local preference wukong25_loadout_v1 is separate from wukong1 and is not part of a save export.
Run tools/hud-test.js and tools/mobile-test.js using BASE_URL for HUD changes. The four PNG previews use an isolated test save with a staged encounter.

## Wukong 25 · Habits First and Today
The standalone adapter mounts on #habits. Keep the daily paid guard and checkHabit as the payout path. Export and import include the adapter records. Test migration, timers, counters and backups with tools/habits-first-test.js.
The separate Today styling pass changes only style.css, viewport metadata, art/today-bg.png and the service worker cache. The wallpaper is a recreation of the supplied inline reference. Mobile checks use browser emulation. See test-results.txt.

# Wukong 25 · Mount Lingtai Fangcun with habit progression

This optional edition includes Wukong 24’s habit progression.

## How to visit Lingtai

- Use **Game → Start story** or **Continue story**. Finish the forest ambush and choose your Stage 5 blessing. The raft card introduces Mount Lingtai Fangcun. Use **Follow quest** or drag to cross the rope bridge and speak to Subhuti at the cavern.
- Complete the three-dummy drill, then speak to Subhuti again. Reach his back gate, wait for third watch and knock in the order taught at the falls. Talk to the Senior Disciple. Dodge three pulses at Crescent Moon Shrine or block one with Stone.
- The farewell card takes you home to Monkey Scout for the original stealth quest. Your Foothills supplies, quest flags and the trail journal remain available on return.
- For an unsaved visit, open **#lingtai** in a fresh tab on the game URL. This is the Quest 6 replay. **#quests** replays all ten stages and **#stealth** starts at the scout. Storyboard cards only appear in Story. Screenshots are in previews/lingtai.
- Old saves already in Quests 6–8 without a subzone stay on the original Pine Terrace. Keep your original save backup. Export before changing versions or sites. Never resume a Lingtai checkpoint in an older version that cannot recognise it.
- This release covers the outside mountain, arch, training terrace, gate and shrine. The interior Spirit Terrace in the concept sheet is a future possibility.

## Existing systems

This update builds on Wukong 23. Open **Today** to see your aura, cultivation title, next breakthrough and banked Qi. Choose **Game → Start story** or **Continue story** to play with scaling on Flower-Fruit Mountain. If Unlimited is enabled, choose **Story · Save progress**.

- **Daily aura** applies to Story fights only. Checking a habit today gives +25% attack, −15% damage taken and faster Stone recovery. A check yesterday alone gives standard stats. Neither day checked gives −10% attack, +30% damage taken and slower Stone recovery, including on a new save.
- **Cultivation** needs 100 XP and Quest 4 for Handsome Monkey King, then 250 XP and Quest 8 for Taoist Novice. Great Sage requires 500 XP and Level 2. Up to 150 surplus XP appears as banked Qi at a gate. XP, copper and the five existing visual forms keep their old rules.
- **Equipment** reaches Willow staff and Bronze armour on this mountain. Stronger saved choices remain available after Level 1 under the original rules.
- **Healing** uses your Satchel stock. Pause a Story battle to use berries, lingzhi, ginseng or Lin’s tonic. They share two uses per encounter, rising to three, four and five at 5, 10 and 15 completed habits. Supplies are spent immediately. Travel use is still available. The defeat screen suggests how to prepare for a retry.
- **Practice** and the four replay links keep their original balance. Use a Story save to test the new rules. Mobile screenshots are in previews/progression. Test results and verification limits are in test-results.txt.


**What we’re developing**  
Hayden’s mobile habit tracker and 2D Canvas action RPG retells Journey to the West. The current project is to give each biome of Flower-Fruit Mountain its own reasons to explore. Real habits still drive XP, copper and equipment progression. The new optional quests spend and reward supplies without replacing the ten main quests.

This is the complete source built on Wukong 22’s redesigned foothills and Monkey Village. The Southern Foothills quests were recreated using the other conversation’s descriptions, screenshots and original nine-sprite camp sheet. No source archive from that branch was available.

## Play locally

1. Extract the whole ZIP. Keep the art and icons folders beside index.html.
2. Open a terminal inside Wukong and run `python3 -m http.server 8000 --bind 127.0.0.1`. On Windows you can use `py -m http.server 8000 --bind 127.0.0.1`.
3. Open http://127.0.0.1:8000/#game and choose **Start story** or **Continue story**. The artwork requires HTTP. Opening the HTML directly can prevent Canvas from reading the sprites.
4. Near Elder Gibbon, tap **Foothills ›** in the upper left. Choose a task and Wukong walks to its next stop. Tap the action at the bottom right when he arrives. Drag to steer. You can always walk directly to a person or gathering spot. The camp lies south of the opening, where the dirt trail bends left.
5. If your save is farther up the mountain, open http://127.0.0.1:8000/#quests in a fresh tab to try the opening without overwriting it. Replay uses temporary supplies and no Satchel button. Unlimited practice is still a separate combat mode.

**Keep your save.** Progress lives in the browser, separate from this ZIP. Use the original browser’s Settings to export a backup before switching versions or addresses. Import that backup on the new address if needed. Addresses with different hosts or ports have separate saves. Opening an older version on the same origin can remove new fields on its next save. Keep the backup.

## Three optional quests

| Quest | What to do | First completion |
|---|---|---|
| A Cure for the Climb | Learn Lin’s recipe. Gather one jujube berry and one silvergrass, or use ingredients you already own. Brew at the pot across the trail. | 8 copper and a tonic that heals up to 35 HP. You can brew again. |
| The Red Sash Bandits | Read the board. Follow a torn sash and muddy prints. Challenge the two thieves and return Mei’s pack. | 15 copper and one ginseng root. If defeated, choose the bounty again to retry. |
| The Cicada’s Secret | Ask Mei about the chest. Visit the cherry tree at dusk, or rest at the chest. Use her riddle to open the seals. | Golden Cicada. Each future jujube patch gives two berries. |

**Camp & gathering** leads to Mei, the cooking pot and the nearest fresh plant of either kind. The first harvest is free at each of three berry bushes and three grass patches. Once picked, a spot needs a later local date and at least one habit checked on that date to renew in Story. Advancing the in-game clock does not regrow them. Mei sells a berry for 4 copper and grass for 3. She pays 2 for either. In story mode, pin or inspect items in the Satchel. Use tonics while travelling and below full health.

Quest steps and supplies survive a story reload. Choose the quest again to resume guidance. The current walking route and an unfinished seal sequence are temporary. Select **Track main story** from the guide while tracking a local task or near a station to switch back. The original Trail Journal still holds the twelve optional discoveries.

## Where to continue

**This build includes** the 22 terrain pass, three new local quests, gathering, trading, cooking, the new Satchel items, creature encounters, the waterfall and playable cave, and the original ten story stages. See previews/foothills23/index.html for the illustrated walkthrough. Test records are in test-results.txt.

**Next for review** is how the opening plays on a real iPhone, including route clarity, inventory controls and reward balance. A proposed next area is Peach Blossom Valley, with orchard defence, village errands and a blossom spirit. These activities and the longer-term plans below need Hayden’s go-ahead.

| Later biome | Ideas only |
|---|---|
| Jade River Basin | Fishing, raft exploration and submerged treasure |
| Bamboo Gorge | Gathering, crafting, bandit camps and hidden caves |
| Subhuti Pine Terrace | Meditation, master challenges and rare herbs |
| Northern Ravine | Ancient ruins, survival challenges and elite encounters |

## Resume in another chat

Attach the full archive. The following message can restart work with Claude, Gemini or ChatGPT.

> Continue my Wukong 25 game. Read HANDOFF.md first, especially Hayden’s Owner’s rules, then START-HERE.md, the latest CLAUDE.md entries and GEMINI.md. Use the AGENTS.md map to find relevant functions and keep habit-progression-addon.js loaded before app.js. Keep the existing 2D Canvas game and habit tracker, save v2 in localStorage.wukong1, checkpoint world 4, wukongUnlimited, the Lingtai round trip, the ten story stages, three local quests, original artwork and other regions. Limit changes to Flower-Fruit Mountain unless I ask otherwise. Summarize what is playable and what is proposed, then wait for my next task. Show screenshots before major changes and as you go. Test changes, update the notes and include an updated START-HERE.md with every full source package.
