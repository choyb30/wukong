> Old notes, kept for reference. Rules and the current code map are in AGENTS.md. Line numbers and version numbers below are out of date. Files named here may have moved into docs/.

# Wukong
Serve the extracted folder with python3 -m http.server 8000 and open http://localhost:8000/#game. No framework or build dependencies. The code-only archive requires the art folder from the matching full release.
- index.html hosts the habit tracker and 2D game. style.css includes the touch layout. app.js contains all logic. Keep art paths relative.
- localStorage.wukong1 saves habits, health logs, loadout, victories and the current story checkpoint. Back up from Settings before changing origins. Settings → Unlimited arena enables practice without story rewards.
- books contains 10 arcs with 10 encounters each. This is a condensed retelling with original combat trials and regional character sheets. Epilogue trials continue after the ending.
- mapBuild draws seeded scenery and places shrines. explore handles movement and rewards. walkView draws the overworld. Shrine IDs 10–12 and peach IDs 0–9 share collected. Each shrine multiplies power by 1.1 for this arc. On the map tap a lit shrine to return. Trial locations unlock in narrative order.
- gear uses current habit checks across days. Weapons grant attack at 3/10/20/40 checks and armour grants HP at 5/12/25/50. These are stat bonuses only. Removing checks reverses eligibility. equip and equipped handle manual choices and automatic fallback.
- Test new and restored saves, forms, manual movement with a second finger on an ability, all bridges, blessing after stage five and victory at ten. Keep the 2D game and avoid third-party franchise assets.




## v224: the Spirit Road's story, chapter 1 (2026-12-31)
Hayden's own story as storybook pages: four paintings, shapes in the mist with the steps left, the Ferryman's fight at 5,000 steps, his talk word for word, his Black Vow rewritten, the bridge he leaves. A hooded pilgrim walks ahead instead of the lost half; the macaque's name is "???" until the story names him. The Ferryman is met as a friend first: a talk by the fire (1,500 steps), the girl on the bank, the oar, the knot with moss, then the fight (5,000); at the end the girl says his name, Old Shen. Chapters 2 to 4 follow. Every page and line of the talk has its own sound (story-sounds.js). Made alive before release: the paintings move, faces blink, lines come at speaking pace, he feeds the fire, takes half a rice cake and pulls the rope; one visit a day over four days.

## v223: Wukong fights in the Spirit Duels (2026-12-31)
He stands, punches, leaps, guards, flinches and falls with his own map poses, in his current form (it was one still picture of the smallest form). Greyed with mist at his feet like on the road map, enemies greyed too, and the orange flood when he is hit became a short darkening.

## v222: the second Spirit Road, through the Underworld (2026-12-31)
Hayden picked the "drowned lake" painting. Road 1 no longer ends the story: the lost half slips through the gate at the Eastern Sea. New duel grounds for both roads in the same ink (camp-battle.jpg is no longer used). Also fixed: a fight opened from the travel journal had started the macaque's duel since v219, because the click event was taken for its `mirror` argument.

## v221: the Spirit Road in cold dusk (2026-12-31)
Hayden: "make it feel alive without adding colour". New ink painting, ink dots instead of gold, Wukong slightly blended in (CSS filter, mist at his feet). Petals, green wisps and warm lights are gone. Each seal now changes the road for good, the only colour is one blossom and the last sunrise. The old pictures art/spirit-road/0 to 4.webp are no longer used by the game.

## Closer fight camera (2026-12-31)
Hayden asked for only the camera out of five combat ideas. Fights were drawn at .62 upright and .8 sideways so the whole ring fitted. `targetCam` now frames Wukong and all living enemies, up to 1.05 and 1.15 (bosses .86 and .98), and moves out when they spread. Ground and scenery used to be padded only below zoom 1, now always while the camera stands beside him. The storm picture is stretched between repaints because the zoom changes all the time.

## v201: Home sounds like the weather outside (2026-12-30)
Birds and a stream when it is clear, crickets at night, rain, rain with far thunder after a flash, wind, a muffled hush for snow. home-weather.js follows the weather the picture shows and melts from one to the next in about 5 seconds. Unknown weather or no network sounds like a clear day. Wind strength is new in the weather request: heavy from 38 km/h or gusts of 60, fresh from 22 or gusts of 42. Real recordings (CC0, public domain, CC BY 4.0), not ElevenLabs: its credits were used up, and these may be used in a paid app. Thunder has overdrive because a phone plays nothing below about 250 Hz.

## v183: fair rematches (2026-12-30)
Losing on Map 1 left Wukong at half health and Shaken for the next try, which nearly always lost too; the Jade Lion, the top pupil, the Crab General and the sea serpent gave full health for nothing. Now all defeats cost the same (Shaken, used brews gone, enemy whole again), and standing still at any shrine fills his health in seconds. New shrines beside those four bosses and at Crimson Arbor and Emerald Fang.

## v182: the end of Map 1 leads the right way (2026-12-30)
- After Havoc, "Go on to the next map" skipped quests 11 to 13 and the staff. The card now offers the wolf or the Dragon Palace; the next map button only shows once the palace is done (`palaceDone`).
- Map 2 of the story is the Underworld (`playStory`, `underStory` in app.js). A save that skipped the palace is led back to it. The old sea map and its checkpoint stay under More ways to play (`oldSea`).
- No Retry Trial in the Jade Lion's hall, on Mount Lingtai and in the Dragon Palace (`bossPlace`): it put the lion on top of Wukong and started the others in phase 2. Rest at Shrine stays. Test: tools/map1-end-test.js.

## v180: less lag, mostly for iPhone Safari (2026-12-29)
Hayden: "see if you can improve fps and overall flow of the app so there's no lag", "mostly on the website the app is fine", "like the iphone safari". Measured on a cloud computer without a graphics card, never on Hayden's iPhone.
- sw.js: each release downloaded all 57.2 MB again while playing; now 2.6 MB in the test (code only, plus changed pictures).
- Map: building it 3.1 to 2.0 s; ground sheets at the start 125 to 59 MB, because a picture that arrives late no longer throws all painted ground away and the loading screen waits for the pictures.
- Home: haze, sun glint and tilt no longer re-style the whole page; the hidden game picture isn't painted behind the Game tab.
- shrine-travel.js: a game started before all files had arrived stopped with "Game paused".
- Tried, no gain, taken out: drawing the map's mist small, clipping the map to the storm ring in fights. Frame rate while walking is the same as before.

## v164: Wanderer (2026-12-26)
- The second form is called Wanderer instead of Infant (shown name only). Round portraits show head and shoulders on all forms (tools/make-heads.py), his big pictures stand less stiffly (`stance` in tools/second-wukong/big.py), the practice list can only show one arrow.

## v163: road events and the path north (2026-12-26)
The walk from the village to the guard post had no road at all for long stretches: now a path runs to the main bridge and from there up into the snow, with stairs, and the guiding wind follows it. Beside the long roads four events, each once, about 10 to 30 seconds, free to pass (road-life.js).

## v163: travel between all shrines (2026-12-26)
Every camp shrine and fire he has walked past is a travel stop on the Map, next to the three prayer shrines: mist closes and he is there, on his cloud once he has it from quest 8. Older saves get the places they had already uncovered, none beyond a sealed river. Why: walks back took up to 73 seconds. All in shrine-travel.js.
## v162: Hayden's second Wukong (2026-12-26)
The teal robe is gone: 80 new poses in Hayden's own design (map, fights, staff), new big pictures. The story adds the details: he swears to Subhuti he won't say who taught him, then writes the name on his belt; the wolf fight leaves claw marks on his face, and a short scrap on the road (scene `scrap`) a scar on his arm. Forms 3 to 5 have no scars or name yet.

## v161: night walk and sideways view (2026-12-26)
Quest 8: caught past the first stairs, he starts again on the stairs instead of in bed, with the lantern just gone by. The lantern pupil stops and looks (`NOTICE`) before he is sure. The stick is the wide one of quest 9, because walking softly needed a push under 19 px. He walks through the back gate by himself: players stood in the doorway not knowing it went on.
Sideways: enemies, patrols, quest marks and other things were skipped at a fixed 260 steps from Wukong, though a sideways phone shows about 584. All such limits in app.js now add `gameHUD.wing`.

## v155: Hayden's crown logo
- App icon, launch screen crown and the small headband icon are Hayden's own drawing. An iPhone keeps the old icon until it is added again, and removing it wipes the save.

## v154: Hayden's own small Wukong
- The first form everywhere is now Hayden's drawing: green torn top, square headband plates, grin, wheat stalk. Walks, runs, fights, staff moves, Home poses, portrait, opening, talking faces, logbook face.
- Same poses, sizes and feet as before, so no timing or hit changed. New files: art/small-wukong.webp, -run, -staff; the old form-awakening and staff-awakening files are gone.

## v153 · The rest of the fourth playtest (2026-12-26)
- Camps: leaving between two waves was measured with a fixed 268 steps, less than the ring, so a wave won near the edge threw him out and restarted the camp. Now `Fighter.walkedOut` measures from the ring.
- Mountain map: skill slots in quest mode too (`editor` in game-hud.js), full names, the same bamboo Close.
- Quest 8: the mark stands behind the back gate (`THROUGH`), the fourth sleeper sits in front of the wall. The teaching hall's foot is deeper.
- loading-screen.js drops a screen when he was already taken to another map. Films show their first picture while loading (art/film/*-first.webp).
- Small: no tip over the skill list, Qi cost on every Qi skill, red ! in the text, Shaken banner gone after a habit, slots hidden behind the defeat card, quest box hidden behind scrolls, "Waterproof" breaks properly.
- Test for the two blockers: tools/arrival-test.js.

## v152 · The arrival scene no longer sticks in the cloud (2026-12-26)
After Misty Ravine the loading screen fills the ground memory, and the second flight of the `seal` scene then waited forever for ground that had no room: every new player was stuck. `forget` in story-scenes.js lets go of old ground, `CLOUD_MAX` ends the wait in any case, Skip stands above the cloud.

## v151 · Hair Clones that fight (2026-12-26)
The copies used to stand on fixed spots beside Wukong and only hit what came within 70 units, see-through and with one shared number. Now (hair-clones.js) each runs at an enemy, hits, takes blows meant for Wukong and turns back into a hair. Damage follows his plain hit (blessings count), lower per blow than before; measured with a simulated player: about a quarter of a patrol's health per cast, about half a small camp wave if he only stands there. No stun lock any more, as copies count as plain hits.

## v177 · No lost taps, Heavy on the move (2026-12-29)
Hayden: basic hits sometimes don't register, and Heavy can't be done while moving. Measured with simulated thumbs (steering and tapping): a third to a half of the taps gave a swing. Causes: a Heavy locked basic hits for about 2 s; taps during a roll or slam were refused; taps just out of reach while steering ran out; a tap of over .2 s became a weak Heavy; a slipped tap (14 to 24 px) did nothing; a resting thumb began to charge and blocked the second finger; swings of the grown forms missed when he and the enemy drifted apart. Now every tap swings, at the air when nobody is near.
Heavy: he walks at .3 while he charges, the slam glides instead of jumping, the landing stands still. To keep fights hard: 65% damage when let go while steering, and 2 s between Heavies (before they could be chained without a pause).
Circling and tapping without dodging costs more health a minute than before in camps 1 to 4; with Heavies he deals about 1.5 times as much for the same losses, because his taps count now.

## v150 · Hitting on the move (2026-12-26)
Hayden: "i would like to be able to move while attacking". Cause: while a thumb steered, the game ignored every other finger in a fight, so he had to stop to hit. Now a second finger taps (Basic), holds (Heavy) or flicks (Dodge): `strikeDown`, `strikeMove`, `strikeUp`, kept in `combatTouch.second`. On a keyboard he could already hit at full speed; now everywhere basic hits slow him to `ATTACK_MOVE` (.5) and a Heavy holds him on the spot (`HEAVY_MOVE`). Simulated players who circle and never dodge: above about .6 they hardly get hit in camp 3, at .5 they still do. He keeps facing his enemy, and the attack pictures get walking legs (`onTheMove` in wukong-forms.js). Test: tools/move-attack-test.js.

## v149 · Used brews stay used after a defeat (2026-12-26)
Hayden: dying gave every brew back, so they never ran out. A defeat, a retreat and closing the game now all keep used brews used, in the foothills (`fighter.drinks`) and in every later fight (`db.brewsUsed`, new). All come back when a camp is cleared, a quest fight is won or a new habit is kept; a beaten patrol gives one (`PATROL_BREWS`). The defeat card says so. Helpers: `brewsLeft`, `setBrewsUsed`, `refillBrews`, `fightWon` in app.js. Test: tools/brews-test.js.

## v146 · The staff no longer follows him out of the Underworld (2026-12-26)
Hayden had the staff in his foothills save after a visit in Unlimited mode. `StaffMoves.test` (Underworld, #staff, #carry) switched it on until the app was closed; now it is tied to that one `mountainReplay` and ends with it. The save was never changed. Checked by tools/staff-test.js (`lent`).

## v145 · Bamboo sounds on the Home Screen (2026-12-26)
- Hayden: "Can we add some sound effects on Home Screen like Bamboo sounds". home-sounds.js makes them in code: a knock on bamboo buttons and slats only (Hayden: "Only for actual bamboo not other buttons"), two rising knocks under the vow bell, a clack per slat while scrolling, a short rattle when More ways to play opens. Levels: a tap is just under the vow bell. The scroll that unrolls as the app opens stays silent on a phone, sound needs a tap first.

## v144 · The X of the menus is Hayden's red square (2026-12-26)
art/menu-close.webp from tools/cut-red-square.py, same size as before. The bamboo buttons got a darker lower edge and a clearer joint (`DEEPER`, `STRIP` in tools/cut-bamboo-buttons.py).

## v143 · The small bamboo buttons are Hayden's own painting (2026-12-26)
Two painted buttons (art/btn-bamboo0.webp, btn-bamboo1.webp, tools/cut-bamboo-buttons.py) replace btn-tag.webp on every small bamboo button: Today's scroll, menus, Rucksack, cards, Talk in the game. `--bamboo` in home-screen.css picks the painting, every second button takes the other one.

## v142 · The red stamps are Hayden's own painting (2026-12-26)
The stamps under the vows (art/stamp-chars.webp, a little wider than high) and the four in the game (art/btn-stamps.webp) are cut from one red square painted by Hayden, turned four ways so neighbours differ. Characters and pictures are the old ones, kept in tools/art-src/stamp-marks.png. Tool: tools/cut-red-square.py.

## v141 · Hayden's painted bamboo and rope on the vows (2026-12-26)
Four slats and the rope of one drawing (tools/cut-slats.py, art/slat*.webp) replaced home-mat, home-cord and home-roll4 on Today, More ways to play and the opening. The words are plain ink, no carved effect. The in-game habits list still uses the old three pictures.

## v141 · The red button is Hayden's own brush stroke (2026-12-26)
art/red-brush.webp, cut from the drawing by tools/cut-red-brush.py, took the place of loadout-ui/attune.webp on every main button.

## v140 · New foothills painting on the Home Screen (2026-12-26)
The first painting matches the other six now: lighter, thin outlines, open sky (art/home-scene-foothills.webp, tools/make-home-areas.py). `--hs-x` = which part of its width the Game tab shows. The old art/home-scene.webp is only the source for the hanging scroll (tools/make-home-hang.py).

## v138 · The painting fills the Home Screen (2026-12-26)
Behind the iPhone's clock was one flat colour: the page starts below it there, and only scrolled content shows through. Today and Game now rest scrolled down by the height of that strip (`strip`, `rest` in home-screen.js), with a light shade so the white clock stays readable. Behind the vows the area's painting goes on faintly instead of a flat colour.

## v137 · Home Screen follows the story (2026-12-26)
Six new paintings (Peach Valley, Bamboo Gorge, snow, Mount Lingtai, Dragon Palace, Underworld), Flow; the old one stays for the foothills. Each has its own page colour. Wukong stands in the middle on Today and Game. The Game tab says Mount Lingtai, Dragon Palace or The Underworld there. Satchel is called Rucksack; rucksack and equipment pictures repainted in Wukong's style.

## v136: the bell shrine near camp 3 (2026-12-26)
The shrine of Three echoes was the old corner-on picture with a code-drawn bell rack in front of it. It is now one painted shrine with the three bells hanging inside, a yard and a path to the road. Ribbons, candles and incense appear once the bells are rung in the right order. The riddle and its reward are unchanged.

## v135: prayer shrines and the hawk's dive (2026-12-26)
Hayden sent a picture of the Flower-Fruit Hill shrine: "Fix this shrine". The old picture was drawn corner-on in the middle of the road, with loose steps and a light beam over it; the other two used a small waterfall island. All three are now one front-facing stone shrine beside the road with a yard and two lanterns, dark until he prays, then lit with candles (prayer-shrines.js). The beam only stands over a shrine he has not lit.
The hawk rears up with his head high before a dive (Hayden's idea) and dives head-first up the screen too. The hit lands when it did.

## v134: painted hawk and ability effects (2026-12-26)
Hayden asked for art for the hawk and specific abilities. Painted in Flow in small Wukong's style: the hawk (12 poses, he changes in a puff of cloud, dives in from where he stood, gale with strokes of wind), the cloud for Cloud Strike, the Jade Pillar (rises, stands, breaks) and the cracked ground of Sunder Slam, which now lies under the fighters. No numbers changed. Code: ability-art.js.
The hawk has poses for all eight directions (art/hawk-ways2.webp, left is mirrored). He turns the way he flies and looks at the foe in reach, in a dive and in a gale. 

## The ball on the first road
The red and white ball was the fishing float of the village games, reused as the little monkeys' toy. It is now a ball woven from bamboo (tools/make-bamboo-ball.js, art/trail-signs2.webp). Same story, same places.

## Menus, Remove button, no Atlas (v124, 2026-12-25)
- Every menu from the Home Screen, the Map screen and the Logbook share the Home Screen's look (menus.css, tools/make-menu-scroll.py).
- Edit now shows Edit and Remove on every vow, with an are-you-sure step. XP and history stay, also for a vow kept today. The last vow can't be removed. A new vow with a removed vow's name brings the old one back.
- The Journey atlas is removed. Replaying quests is under More ways to play. Get it back from commit 8369e07 if needed.
- The title on Today was 18 px too wide, which made the whole page slightly wider than the phone and pushed the bottom of sheets off the screen.
## Dragon Palace rooms repainted (v123)
The six rooms are now flat, front-on and made of the palace's own matched pieces plus walls, furniture and floors painted in Google Flow (room-walls, room-furniture and room-floors.jpg in the project files, tools/palace-rooms/). Pictures are art/palace-room-0 to 5; the old art/inside-* stay for the old East Sea page. In the courtyard every door is a small house (`HOUSES` in dragon-sea.js), so the door spots moved a little.


Courtyard reworked after Hayden's "why did it do this" (v125): the four houses are bigger and stand against the side walls, a stone path leads to every door, the Ramparts gate is a real gate in a wall. Coral and kelp instead of the purple plants, food on the banquet tables (room-extras.jpg in the project files). The pictures are now art/palace-room-0 to 5. If a house moves in build.js, move `DOORS` and `HOUSES` in dragon-sea.js too.

Outside (Hayden: "The palace art befor you enter courtyard has to change then no?"): the palace and three houses stood there twice, outside and in the courtyard. Outside is now a wall with a gate and the roofs behind it (art/palace-front.webp, tools/palace-rooms/front.py, `front` in dragon-sea.js). The turtle and the queen stand by pearl clams, the guards by a tent; the library is entered from the courtyard only.

## All the other art matched, new camp shrine (for v121)
Hayden's ask (2026-12-25): all the art follows Wukong's style and the palette. `tools/ink-match.py` now also does enemies (fire and sword trails keep their paint), cliffs, banks, bridges, the snow camp, ice cave and tutorial; Lingtai and the Underworld already had the line, so colours only. The Dragon Palace exists two ways (`palace-colours`, `palace-full`). The camp shrine was grey, soft and corner-on with painted mist: it is now a small front-on stone shrine with a red-brown roof and a flame (tools/make-camp-shrine.py).

## The bamboo unrolls (for v119)
Hayden's idea (2026-12-25): the rolled-up end of the vow scroll stays at the bottom of the screen and turns while you scroll, and the scroll unrolls once when the app opens and each time More ways to play opens. `HomeScreen.turn` and `unroll` in home-screen.js, `.vowMat::after` in home-screen.css. v120: the four-picture roll got its own file name, because in v119 phones showed the old single picture four times too tall. Also v120: words look cut into the bamboo (`.cut`), vows without a pillar line up with the others, the painting runs up behind the phone's clock.

## v122: stamps and carved bamboo in the game, the hanging scroll on Today (2026-12-25)
Hayden picked look C: icons are red stamps, words are carved bamboo, all smaller than the old pills. Atlas, Logbook, Satchel and Habits fold into one menu stamp, folded by default. "Pin to HUD" is gone (Hayden did not want the pinned item on the screen). Heals and raft count moved from the quest button into the card it opens. New: game-buttons.css, tools/make-game-buttons.py. The bottom of the Today tab is a hanging scroll (tools/make-home-hang.py) with far fewer words; Nutrition is gone from the screen, so its up to 20 XP a day can no longer be earned (fights never used it). New vow, Edit and Pillars are centred red stamps with a Chinese character and a small word (tools/make-char-stamps.py).

## Home Screen look A (for v118)
Hayden asked how to make the Home Screen "less AI" and picked look A (2026-12-25). Today and Game are now one painted foothills scene with Wukong standing in it: no cards, no gold pills. Vows are written on one bamboo scroll tied with a cord and a kept vow gets a red seal. The Adventure button on Today went (the Game tab does the same), and one Edit link replaces an Edit on every vow. Looks only: habits, rewards and saves work as before. Files: home-screen.css, home-screen.js, tools/make-home-screen.py. Still in the old look: Settings, History and the menus inside the game.

## Map 1 art in Wukong's style (2026-12-25, not live yet)
Hayden found the game looked a bit AI-made and chose one style for Map 1: small Wukong's thin brown outline and flat shading. 31 sheets (animals, villagers, trees, rocks, buildings, camps) redrawn by tools/ink-match.py at the same size, so no code positions changed. Grass clutter only in clumps (`CLUMPS`). The white paper between the rails of the rope fence is gone, and the haze round the gorge bamboo. Wukong, enemies, cliffs, river banks and menus untouched. Colours pulled towards Hayden's palette per place: strong only in Bamboo Gorge, whose bamboo was a sharp yellow green.

## Level 2 in Unlimited mode is the Underworld (for v116)
`underLevel` in app.js: level 2 there, and chapter 2 of the atlas scroll, open the new map 2 (free walk and its fights, nothing saved). The story after Map 1 still opens the old map 2 until the Underworld has quests.

## Yellow Springs fights (Underworld, for v113)
Two ghost patrols (2 and 3 soldiers), the White and Black Summoner as a pair with one shared bar, and Ox-Head in three phases (calls ghosts and the hands of the dead at 68%, triple charge at 35%). Health is counted in his plain hits and blows in shares of his health, so they follow his strength. A stand-in player that only mashes loses to Ox-Head; one that dodges six in ten wins most times. Beaten patrols come back after 150 s, bosses only after leaving. In a fight the dark and the fog cover the wider view (`frame` in underworld.js); the upper fog is off.

## The Underworld made scarier (2026-12-25)
Hayden picked four of six ideas: sound, less light, low fog, grim details (not lost souls, not lanterns that react). No blood, no jump scares. Night is much darker, lanterns make small pools and flicker a little, two fog layers drift and part round Wukong (`fog` in underworld.js), hands, bones and chains lie by the roads of Yellow Springs, hands lean to him within `GRIM.reach`. Charms, chained stakes and grave tablets are placed by hand. Sound: underworld-sound.js. The whispers are an ElevenLabs free-plan clip, not for commercial use; everything else in that file is made in code. Footsteps down there are now dirt on ash and roads, stone only in paved courts.

## Map zoom follows Wukong (v110, 2026-12-25)
Hayden asked if Zoom in only worked on the foothills. It did. `closeView` in bird-map.js now centres it on Wukong anywhere on Map 1 and moves it to show the goal when that is near (`CLOSE`, `MARGIN` at the top). While he and the goal are among the four camps it stays the old foothills box with the camp list. Goal too far: the map opens on the whole mountain.

## The Logbook (v109, 2026-12-25)
- The Map screen lost its "Foothill camps" and "Journey atlas" buttons (Hayden: they appear twice). One button now switches between the close view and the whole mountain; the Atlas has its own pill at the top right.
Hayden: "we need a quest logbook ... if players forgets a detail that brings them to the next area instead of just spamming the wind". logbook.js: Now, So far, Finds. It swallowed the Trail journal, so there is one book. Directions were checked against the real roads; three old hints of the finds were wrong or used camp numbers. The yellow road line on the Foothill camps map is gone (Hayden: "i wanna remove this yellow line").

## Start camp repainted (on v106)
Hayden: the herbalist and the cart need new art, then "fix all" for the seven other things found in a scan. New painted Lin (now an old lady, as her text says) and Mei, who breathe, blink and talk when he is near; a real two-wheeled cart; plain iron pot on a tripod with a live fire; notice board; two seats round the fire; a herb garden with a bamboo edge and a drying rack instead of the loose fence; lanterns mirrored; names only show close by; the floating yellow dots are gone. The yard is a little wider. Props can carry their own `feet` for collision. Then grounded, Hayden: "how can we make these look like they are on the ground?": soft shadows to the lower right, worn earth, darker feet, grass over the garden edge (`CAST`, `STANDS`, `WORN`, `stamp`).

## Yellow Springs, first area of the Underworld (v104, 2026-12-24)
Its own art sheet (art/underworld-springs.webp): lookout terrace, stone-ringed springs, the mirror that shows home, inn yard things, the broken rope. Hard road outlines replaced by brushed edges on the whole map. Steam, incense and drifting spirit money are drawn in code. No quests yet.
Props now stand square to their path: lanterns and shrines beside a slanting road use a turned drawing (`TURNED`, underworld.js); table, well, wood and cart redrawn straight-on (Hayden's comments on the first picture).

## The Underworld laid out (map 2, v103, 2026-12-24)
Hayden: "build layout of the map first then we focus on one area". 1750 x 1750 m, 44 places, all roads, river, seven bridges and three walls, walkable, with no quests, enemies or saves.
underworld-map.js holds the places, underworld.js draws and walks it. The picture is painted by day, then a small dark layer with holes for the lamps goes over it.
Only #underworld opens it. The link builds Map 1 first; when the game gets a real way in, skip that. Rough on purpose until each area gets its turn: one gate, one hall and one hut picture stand everywhere (the ox-head gate belongs only at the Ghost Gate).

## New ground on Map 1 (v100, 2026-12-24)
Hayden: "I think we need a graphics rework". The ground was painted at one pixel per map unit while everything on it is
twice as sharp, under a yellow haze. painted-ground.js paints the south of Map 1 from the Lingtai paintings, with an inked
edge, at 1.5 pixels per unit (TILE_SHARP). A tile takes about half the time to paint; ground memory goes from about 29 to 66 MB.
Start camp: one road through a real yard, shrine and pot on its east side, Lin's fenced herb patch, two lanterns at the
way out; loose walls, slanted fence, petal piles and stepping stones removed.
- Then the rest of the map (same release): Bamboo Gorge, Pine Terrace (frost and paved roads), snow (trodden earth-grey roads with footprints), and the floors of all camps, the village and the birth stone circle. Loose bits of wall and fence are gone, and no bamboo stands in a road. Fixed on the way: Bamboo Gorge drew its sites at the wrong size on the sharper tiles.
- v101: the snow camp's art now loads whenever he comes near (before, only in quests 9 and 10, so its walls were invisible but solid). Its cages stand open and empty until the village is raided. Moss no longer lies across roads.

## Softer, darker shadow under Wukong (2026-12-24)
The hard flat oval became one soft dark pad (`SHADOW` and `shade` in wukong-forms.js), painted once and sized to his form. Hayden picked it over a stronger one; no glow, ring or outline.
## The ice cave (v96, 2026-12-24)
Hayden's idea: one last bonus quest after Havoc, for a demon king. He also follows to the next map (Hayden: "He can be a companion for next map"), the story map and the East Sea floor. Havoc had chained the Frost Wolf King; free, he bows to no one and attacks. Beaten and spared, he follows Wukong on the first map and slowly stops resenting him (days with every vow kept, never lost again). In the novel the 72 kings submit without a fight and have no names, so the wolf and his fight are invented. Havoc's death now sets id 190 and offers the quest before `finish` closes the map; saves already past it get "Return to the mountain". No XP, Qi or copper. Art from Google Flow, cut by tools/cut-wolf-cave.py. The snow camp's cages stand empty once Havoc is dead.

## Monkey village and five games (v92, 2026-12-24)
Hayden's idea: a big village as training camp and temporary home while the Jade Lion holds the cave. monkey-village.js draws it in three looks that follow the story. village-games.js holds Painted Tiles (his idea), peach dodge, camp race, sparring and fishing. Only for fun: trophies, best scores and tales, never XP, Qi, copper or power. In quest 9 Elder Gibbon and the tea vendor are gone, and the orchard, race and sparring games are closed until the troop is back. After the story the village can be visited in practice mode, in its full look. Old village scenery is removed in `clear`, not in the lists that made it.

## Monkey village cutscenes (2026-12-24, on v91)
Hayden's story: the Jade Lion drove the troop out of the cave, so they live in a village; after the lion some stay there; Havoc then takes most of them, not all. New scenes `village`, `stay`, `ruins`. `king`, `empty`, `camp` and the raid film have new lines. The boss is called Jade Lion everywhere. The pale Young Monkey's three faces are repainted from the Little Monkey's (tools/cut-pale-faces.py).

## v91: Infant gets the full set of moves (2026-12-24)
- The teal robe form now walks and runs in eight directions, breathes when idle, and has punches, a heavy slam, a hit and a painted defeat, like the three older forms. Damage and speed are unchanged.
- Painted in Google Flow (Nano Banana 2.1): the Infant walk sheet plus the finished Disciple sheet as references, asking for the same poses with the other character. Five sheets, cut by tools/cut-moves.py. `packed[1]` is 253, `RUN_SPEED[1]` is .9.

## v90: quest 9 rebuilt as The road north (2026-12-23)
- The old quest (two guards you could walk round in 7 seconds) is gone. Drag marks now lead to Havoc's fenced guard post on the north road: five patrols, hiding bushes, pebble piles, two locked cages. The east gate opens when both are free.
- From behind the button knocks a guard out. Seen, he rings his bell: he, the nearest guard and an imp fight. Lose and you are outside the west gate or at the North Road Shrine; freed cages and fallen guards stay.
- Saved in `collected`: guards 183-186 and 189, cages 187 and 188. Old saves part way through quest 9 start at the drag marks.
- New scene `camp`: a look along the snow camp before quest 10. New art from Hayden's Gemini (tools/cut-north-road.py).
- Balance check: running blindly along the wind rang the bell in 22 of 25 tries; a simple careful player got through unseen in 14 of 25.
- After Hayden's marked screenshot: a straight gate in line with the wall (also in the snow camp), and an eight-step walk for the guards, front and back, instead of two pictures.
- Hayden's idea: guards hear running. Inside the post a small push (or holding C) walks silently, a big push runs; within `HEAR` a guard spins round and cannot be knocked out while he listens.
- Running is 300 instead of 210 on the open map, a small push walks at 125, C walks everywhere on a keyboard (`mapSpeed`). Footsteps (footsteps.js) on grass, snow, dirt, wood and stone, made in Hayden's ElevenLabs.
- Fight sounds (fight-sounds.js): swing, hit, heavy slam, dodge, monkey yelp when hurt (his idea), kept low. Punch, slam and yelps are ElevenLabs; swings and dodge are made from noise in tools/make-fight-sounds.py. Not on the East Sea page. Then his pick of four more: enemy blade scrape .42 s before a blow (never during a feint's hold), perfect-dodge ring, a short breath when an enemy is hurt and a body drop (growls and groans were tried first and sounded silly), softer vow bell in place of the old beep. The mist sound at the start and end of a fight went from .75 to .12.
- Footsteps were "loud af", so they were rebuilt from research as subtle background sounds: measured walking levels (Kang, urban parks: grass 28.5, stone 40, wood 48.6 dB(A)), tone and level people pick as natural (Turchet, UCL), short single hits on hard ground and many small grains on soft (Visell), heel then toe when walking. Every step sits below the music; every second one is softer.
- Music (Google Flow Music, made on Hayden's account): walk-1 to walk-4 while walking (two songs cut in halves: Peach Mountain Run, warm flute tune over a walking drum, and Mountain Orchard, light bells and guzheng; Hayden's picks, he found the first slow, sad takes didn't match the game), fight.m4a in fights (tanggu drums, 134 bpm, 40 bars). From research: an endless loop tires people, so a piece is followed by 20 to 40 s of only wind and the two songs take turns; the drums start within half a second at one of ten phrases and leave over 3 s; the walking piece goes on where it stopped. Bass a phone can't play is trimmed. It replaces the bamboo forest loop (mountain.m4a, kept in the project files). Only one walking piece is in memory at a time.
- Stutter check against v89 (every frame flushed, software drawing): walking, snow road and fights match live, running costs about a fifth more because it needs more ground per second. Painting ground further ahead and in smaller steps gave nothing and was taken out. Bushes in the guard post were drawn twice, now once. tools/freeze-test.js walks at the new running speed (STEP).

## v89: map fixes and new buildings (2026-12-23)
- Hayden's Gemini buildings replace most of the copied red halls on Map 1, with snowy versions in the snow (`homeRects`, `SITES`).
- Subhuti's back gate is now a square walled yard with a lodge (`COURT`, `courtFloor`). The pagoda road goes round it.
- 16 misaligned places fixed: bridge on the main road over the falls stream, Red Ridge road through its gate, Peach Fortress walls, lake and stream seams, road joins, stairs on flat ground, name labels.
- Every yard but East Clearing Camp has a path to a road (`yardRoads`), and an uneven edge (`yardShape`). One joined fence round the village front.
- Same failures as v88: fort-art, foothills, fighter tests.

## v88: snow camp final boss (2026-12-23)

- Quest 10 is now a snow camp: three square yards in a row, one bodyguard each (Iron Yak, Snow Leopard, Cage Keeper), then Havoc's circle. His own fight and scenes are unchanged and start only after the guards.
- snow-guards.js holds the three fights. GUARD TUNING is at the top. Each move is a generator script; `windup` is a first half with no blow behind it, `warn` is the half that ends in a blow (only `warn` counts for a perfect dodge). `plainHits` on the foe is the floor used by `adaptedHealth`.
- snow-camp.js holds the camp: yards, walls, doors, cages, floor, throne. CAMP TUNING is at the top (RING is the wall, ARENA the circle Havoc's fight is kept inside).
- Beaten guards stay beaten after death or reload. A save already standing in Havoc's circle still has to beat the guards.
- Art is cut by tools/cut-snow-guards.py, cut-snow-floor.py and cut-snow-gate.py. Test: tools/snow-camp-test.js.

## v88: new patrol mobs (2026-12-23)
- Patrols on the first map gain one new kind at a time (`PATROL_ROSTER` in app.js, by camps cleared): rusher (Scout), faker (Raider that holds his blow, `FEINT_HOLD`), shield (Vanguard), thrower (Slinger). They use the painted camp mobs; `enlist` turns ordinary patrol mobs into them.
- From two camps on, a captain (Chieftain with a red pennant) leads the named patrols: cleave, feint, lunge. He pays `CAPTAIN_COPPER` once a day per patrol (`db.captains`).
- A short tip shows the first time each kind is met (first-tips.js). A hit on a shield shows "Blocked".

## v88: Disciple, Warrior and Monkey King without the staff (2026-12-23)
- Hayden asked for walks and runs in eight directions, idle, basic and heavy attacks and deaths for the evolutions without the staff, and no cloud under the Monkey King. Awakening already had all this; he said to leave Infant as he is.
- New Flow sheets (five per form, 4x3 on green), cut by tools/cut-moves.py, which also writes the table, portrait and face pictures. Left-hand directions are mirrored. `walkupright1/3` of Warrior and Disciple borrow their legs from the running frames (`LEGS`), because the painted legs did not move.
- wukong-forms.js: `stepFrame` picks walk or run by real speed; a basic attack is now left and right punches (`PUNCH_AT`, `LUNGE`, `r.hand`), the heavy is the leaping slam; `steps` skips one Monkey King picture whose cape jumps.
- Damage, reach and timing are unchanged.

## v87: first map difficulty (2026-12-23)
- Hayden finished the map with 9 habits and one-hit every mob. Causes: the third habit doubled his damage at once, patrols had a flat 24 health, blessings multiply damage by up to 3.3, and nothing looked at his habits.
- DIFFICULTY TUNING in habit-progression-addon.js: the map is built for 45 habit checks. `CAMP_SCALING` (four camps) and `STAGE_SCALING` (quests) hold habits expected, enemy health and enemy damage. Set backwards from Wukong with everything the map gives. Strike power and toughness from habits grow evenly up to 45 (`strikePower`, `damageKept`); later maps keep the old steps.
- Patrols are measured in hits (`PATROL_HITS`), enemies follow half of his blessings (`powerShare`), and past a head start they follow extra habits too (`overLevel`), so grinding never flattens a stage.
- Second phases: camp chiefs and the gorge warlord now have one, the Peach Valley commander chains three blows (BOSS PHASE TUNING in fighter.js), Red Ridge Havoc is faster and chains (RIDGE_* in havoc-boss.js). The northern fight's moves are unchanged.
- Defeat on the first map: he wakes at the nearest shrine (`riseAtShrine`, `nearestShrine` in app.js; places from `LoadoutSheet.shrines`). No instant retry there. A lost quest battle keeps quest progress and refills that camp's enemies.
- Test: tools/difficulty-test.js.
- After Hayden's first try: patrols on the first map strike within half a second, rest less and run faster (`PATROL_*` in app.js, `PATROL_HITS` [8,8]); the four camps have more health and damage; a mob that was just staggered can't be staggered again for `STAGGER_REST` seconds, so mashing can't lock it down.
- Death penalty (first map): `riseAtShrine` wakes Wukong at half health and Shaken (`db.shaken`, seconds of play left): 15% less damage, health returns over two minutes on the trail, a newly ticked habit ends it at once. DEFEAT TUNING in app.js.
- Combat skill (first map, COMBAT SKILL in app.js): perfect dodge only within `PERFECT_WINDOW` (.2 s) of a blow, and it leaves that enemy open for `PERFECT_OPEN` (1.5x damage). Rolling again within `DODGE_REST` is a tired roll: shorter, protects .16 s. Mobs take turns (`mayStrike`, `TURNS_*`), circle while waiting, and are stuck for `MISS_STUCK` after a swing that misses (`foeTick`). A tap no longer stops a swing that has begun; a Heavy does. Bosses skip turns and stuck.
- Adapting mobs (first map, ADAPTING MOBS in app.js): `adaptedHealth` and `combatModifiers` set mob health and blows from Wukong's real strength (`plainHit`: gear, habits, blessings; not today's headband or Shaken). Mobs follow about three quarters of the way with no ceiling, so more habits always leave him better off (checked in difficulty-test). Low habits never soften a boss; bosses take at least `ADAPT_BOSS` hits. The tables in habit-progression-addon.js still set what each place expects.

## v86: painted troop (2026-12-23)
- The small monkeys on the map (lost children, escort, scouts, orchard keeper) were the old drawn baby in Wukong's own clothes. They now use art/troop.webp through `Troop.draw` in troop.js, cut by tools/cut-troop.py from a Flow sheet.
- Quest givers look like who they are: `OFFER_BODY` in app.js gives Elder Gibbon and Old Fisher their village paintings. Only the Senior Disciple (quest 8) still uses the old drawing.

## v85, part 2: pillar icons, still faces, our Wukong on the Loadout sheet (2026-12-23)
- Body, Mind, Spirit and Grace Scroll emojis became painted icons: art/vow-*.webp, cut by tools/cut-vow-icons.py from a Flow sheet, printed by `vowIcon(name)` in app.js, sized by `.vowIcon` in style.css. Pop-up notes are plain text, so they carry no icon.
- The portraits (art/portrait-*.webp) are moving pictures. The small round frames (profile button, profile page, fight HUD) use still ones, art/face-*.webp, `WukongForms.face`, made by tools/still-portraits.py.
- The Loadout sheet shows the painting of his present form instead of the old body built from armour pieces. Gear shows in the slots only. The old body's pieces are still in art/loadout.webp because the slot icons share that file.
- `heroSprite` draws only a shadow until the painted sheet has loaded (it used to flash the old drawn body).
- Mouse clicks did nothing on some buttons in the Grace Scroll and New Vow sheets: `attachSwipeDown` held the pointer from the press. It now holds it only once the drag moves. Touch was fine.
- Test: tools/icons-test.js.
- The yellow arrow to the quest is gone (Hayden, 2026-12-23): the Guiding wind shows the way instead, also to a side job picked in the Foothills guide (`localGoal`). The Misty Ravine tutorial and Peach Valley's own picked places keep their arrows.

## v84: painted cave imps and running frames (2026-12-23)
- The small imps (region 0, slot 1) use `Imp` in mob-anim.js: art/mob-imp.webp, rows standing, running, claw, second claw, hurt (hit, stagger, dazed, down; "down" is not used yet), and the bell sentry running.
- Running frames for the four foothills raiders (art/mob-foothill-run.webp), the bell sentry and the three Peach Valley raiders (art/mob-peach-run.webp): `run:[file,row,body]` on their line in `MOB_SHEETS`. Without the picture they bob as before.
- `biome:'every'` in `FILES` keeps a sheet loaded in all areas. The imps and the bell sentry use it, so their old art no longer flashes up at the start of a fight.
- Little Wukong (Awakening) runs in all directions: art/form-awakening-run.webp, `RUN_FROM`, `RUN_SIZE`, `running()` in wukong-forms.js. A gentle push of the stick still walks; in fights he always runs. His speed did not change. The other four forms keep their own running row.
- Everything is cut by tools/cut-mobs.py from Flow sheets.

## v79: smoother walking on iPhone (2026-12-23)
- `terrain` snaps the ground to the screen's own pixels, not whole map units (2 or 3 pixels), so it no longer jerks along under the trees.
- Foothills ground: `glow` uses one saved soft spot per colour instead of a new gradient each time; `meadow`, `trails` and `slope` paint in steps. `TILE_STEPS` caps the steps in one frame, doubled when the tile is nearly in view.
- Settings > Show frame rate (`speedMeter`, saved as `localStorage.wukongFps`): real numbers from the player's device.

## v80: no more freeze when pictures arrive late (2026-12-23)
- Hayden's iPhone showed one 132 ms frame in the snow. Each Bamboo Gorge picture that finished loading wiped all painted ground, anywhere on the map. Now `repaintGround` marks only the gorge's ground and paints it again in steps while the old stays up.
- `terrain` paints at most one missing piece a frame while the rest are still off screen, picks the piece needed soonest, and speeds up (`TILE_RUSH`) on quick turns and diagonals.
- The frame rate readout also says how much of the slowest frame was ground painting.

## v81: Pine Terrace, clean plants, cloud over the map (2026-12-23)
- New ground `art/tex-terrace.webp` (frosted grass, made from the meadow and snow paintings by tools/cut-terrace.py). Courts on the terrace are paved, not white. `art/tex-pine.webp` is now only its road and paving.
- `stairLandings`: every road widens to the full width of its cliff stairs (`LANDING`).
- Dark outline on the top of `art/ledge-snow.webp` removed. `art/biome-flora.webp` cleaned of labels and scraps (tools/clean-flora.py).
- Mountain map: cloud over unexplored parts (bird-map.js, `GRID`, `SEE`, `CLOUD`), saved in `db.seen` (30 rows of 30 bits). Older saves start with the places their progress shows. Off in practice and replay.
- tools/freeze-test.js: fails if ground is ever wiped or painted several pieces at a time while walking.

## v75: Map 1 mistakes 8 to 15 (2026-12-23)
From the scan of v73. The meadow now changes to the river basin along the first stream (`SEAM`, `weight`) instead of a straight cut. Two southern roads run off the map, the east glade road ends at its pavilion (`VISIT`), and the main road fades into trodden snow. Streams rise between rocks (`SPRING`) or run into the lake or off the map. Where water meets water the corners are rounded (`MOUTH`, `mouths` in sunken-water.js) and the tint is painted once. The village road goes round the hall beside camp 4 (`DETOUR`). Bare earth of the yards is painted over the round road ends (`earth` in `render`). Halls 7 and 8 have snow yards. Chests 124, 129 and 130 stood at the wrong halls since the painted sites were added in front of them in `w.courts`; they are back where their hints say. Stairs on flat ground (16) belong to the ledge work.

New ground: the Jade River Basin and the snowfield use painted tiles (art/tex-meadow.webp, art/tex-drift.webp, made by tools/build-ground.py from Google Flow paintings; drawing size is `GROUND` in app.js). With them loaded, the old code-drawn pebbles, ovals and ice pools are switched off (`paintedGround`). `groundEdges` lets the ground creep over road edges, tuning in `EDGE`; the bamboo gorge is unchanged.

## Continuous field combat
Each area now uses a 5 km² square world at 12 coordinate units per metre, with 512-unit tiles and a 12-tile cache. Only the current quest pack is active. makePack creates enemies when the area loads. patrol moves them, engage switches controls within 106 units of a mob, and withdraw restores exploration beyond 268 units. World positions use px/py while exploring and x/y in battle. Keep Follow quest optional. Story checkpoints store surviving enemy HP at retreat. Pre-expansion saves resume near the current quest.

## Illustrated regions
The atlas constant contains map titles, lore notes, role names and route coordinates as percentages. The 10 routes drive both the overview and the streamed terrain. east and west are the overview plates. landmarks supplies environmental scenery. cast1 and cast2 hold guides, enemies and featured rivals. Serve via HTTP so the canvas can read the sprite data. The downloadable single-file build embeds all art directly.
Each guide can be tapped at the current camp or reached with T nearby. Reward flag 20 grants 5 percent power and heals up to 20 HP once per area. Version 4 checkpoints restore positions and survivors. Older checkpoints resume at the current story camp with their stats, progress and collected items. Terrain and dialogue compress scenes from the novel. Designs and encounter moves are game adaptations.

## Enemy animation
enemyRig and beastBody define the 30 enemy designs. They combine painted faces and costume textures with separately posed feet, legs, torso, arms and creature-specific movement. stride integrates distance travelled. monsterTick handles anticipation, release and recovery. enemyMagic and rushTrail draw attack cues and impacts using the simulation's timing and positions.
withdraw clears active attacks and preserves each survivor's coordinates and HP. patrol sends them back to their own home points and resumes wandering after a short rest. Return movement is transient. Saving and reloading restores survivors in camp.

## Saves and safety (phase 1, December 2026)
- Saves carry `version` (now 2). `migrate()` upgrades any older save in place: it fills missing fields and never drops habits, days, wins, loadout, gift or checkpoint. Bump `SAVE_VERSION` and extend `migrate()` for every future save change. The original save is kept once under `localStorage.wukong1_before_v2`.
- An unreadable save is never overwritten. It is copied to `localStorage.wukong1_unreadable` and the app starts fresh.
- All writes go through `persist()`. A failed write sets `storageProblem` and shows the warning banner instead of throwing.
- `showNotice()` drives the banner above the hero. It reminds players to export when they have 3 or more active days and no backup in 7 days. `db.lastBackup` is set by Export, and `db.backupSnooze` by Later (one day).
- Import accepts older backups, upgrades them through `migrate()`, and refuses backups from a newer version.
- `frame()` wraps each game step. An error calls `gameFault()`, which pauses with Resume and Restart from checkpoint, and the loop keeps running.

## Home Screen and offline
- `manifest.webmanifest`, `icons/` (made from the Monkey King face in `faces.webp`) and the iOS meta tags in `index.html` allow Add to Home Screen.
- `sw.js` precaches everything. Code files load network-first, and art loads cache-first. Bump `VERSION` in `sw.js` whenever art files change, and add new art files to `FILES`.
- On iPhone, a Home Screen app has separate storage from Safari. Players moving to the Home Screen app should export in Safari and import in the app.
- The app also requests persistent storage where the browser supports it.

## Testing
- Run `node tools/smoke-test.js` from this folder. It needs Node 18+ and Playwright. It checks save migration, unreadable saves, backup import, the reminder, a full story fight, error recovery, full storage and offline loading at iPhone 13 size.
- `tools/` is for developers only. The game never loads it.

## Painted enemy bodies (phase 3, December 2026)
- Enemies are now drawn from their full-body paintings on `cast1`/`cast2` by `paintedBody()`. `drawFoe` falls back to the original shape-built `beastBody()` only when a portrait isn't ready.
- `rigClean()` prepares each portrait once. It removes pale paper and the painted ground shadow, drops fragments of neighbouring portraits, and applies an optional left trim. `rigMesh()` caches an 11×11 grid of non-empty cells plus a white silhouette for hit flashes.
- `paintedPlans` (indexed region*3+slot-1) sets each enemy's facing and body plan: biped, hover, winged or crawler. `autoRig()` places soft bones from the figure's outline. Hand-tuned rigs in `paintedRigs` override this for the Demon King (2), Bear spirit (9) and Skull moth (15).
- `rigPose()` turns the existing animation state (`moving`, `gait`, `plan`, `release`, `flash`, `dash`, `trap`) into bone movement, and `rigBend()` bends each grid point. Each cell is drawn as one affine patch with a small overlap, with no clipping, which keeps it fast.
- `openLand()` prepares the region's three enemy rigs so the first fight doesn't stutter.
- To adjust an enemy, change its entry in `paintedPlans` or add a hand-made rig to `paintedRigs` (bone centres and radii are fractions of the 268-pixel tile).

## Conversations and side quests (phase 4, 2026-12-16)
Flower-Fruit Mountain only (region 0, level 0), following Hayden's rule to keep new work on the first map.
- `people` holds each speaker's dialogue tree: `start()` picks the opening line from quest state, and each line has options `[label, next, deed]`. `talk(who,key,note)` renders it into `#panel`; `talkPick(i)` runs the deed, saves, then moves on or resumes the game.
- Speakers: Subhuti (the existing guide; his blessing is unchanged and now opens a branching conversation), Elder Gibbon (monkey village) and Old Fisher (south end of the bridge). Villagers are drawn as "!" / "…" markers with a name tag by `folkView()` until they get approved artwork.
- Walking within 75 units of a villager turns the Follow quest button (and Enter) into "Talk".
- Side quests store progress in `run.collected`, so checkpoints need no format change: 60 elder quest taken, 61 done (visit shrines 10-12, +5% power); 64 fisher quest taken, 65 net found (drawn on the river's south bank once taken), 66 done (+3% power, full heal).
- Positions come from `firstMapFeatures` (`m.folk` = `wild.npcs` and `wild.net`); other regions have no `folk` and keep the old guide panel.

## Environments, collision and puzzles (phase 8, 2026-12-16)
Flower-Fruit Mountain only. `mapBuild` calls `firstMapFeatures()` for region 0 at level 0 and stores the result as `m.wild`; every other map gets `wild:null` and behaves as before.
- `firstMap` holds layout in percent of the map: river points, village, falls, birthplace stone and the three secret titles.
- The prop scatter now lives in `scatter(X,Y)` (shared by tile drawing and collision). `clear()` keeps trees off the river, village, trail, features and puzzle spots (`wild.keep`).
- Collision: `m.solid(x,y)` is true in the river (except on the bridge) and inside trees, rocks, huts and landmarks (`solidSize`, cached per tile in `solids()`). `explore` tries the straight step, then turns up to ±1.5 rad to slide around things. Shrines are never solid. Auto-follow routes over the bridge (`wild.bridge`) when the river is between Wukong and the camp.
- Drawn in tiles: river, wooden bridge, village clearing and trail, falls pool, glow on the birthplace stone. Drawn per frame: `waterLife` (river ripples, falls mist), `puzzleView`, `weather` (25 s shower every 95 s).
- Secrets (+3% power, full heal) need their puzzle first (`secret.need`): Water Curtain Cave needs id 45 (lanterns lit sun, moon, star; hint on the tablet); Monkey storehouse needs ids 40-44 (five golden peaches around the village); Birthplace stone needs id 46 (step on the four marks in the order they flash, `wild.order`). Secret ids 30-32. Attempts in progress live in `run.puzzle` and are not saved.
- The atlas shows the river, the village and found secrets as stars.

## Roaming monster packs (2026-12-16)
Flower-Fruit Mountain only (runs when `m.wild` exists).
- `roamSegments` [0,3,6]: one pack of two region-0 enemies wanders back and forth along the trail segment after camps 1, 4 and 7 (`roamPack`, `roamTick`). Their HP is 60% of a normal enemy at the current stage.
- Walking within 96 units starts a fight via `engageRoam`, which sets `r.roam` and raises `r.wave` by one so the fight code reads the right stage. `roamDone` always lowers it again, and `saveQuest` saves `wave` minus one during a roaming fight, so checkpoints stay correct.
- No XP is given. A win gives +35 HP and a 40% chance of a monkey charm (+2% power, collected ids 50-52, so at most 3 per level). The pack returns after 150 s.
- Losing or running away is soft: Wukong lands back on the trail (30% HP if beaten), the pack heals and returns after 8 s, and the quest is never reset.

## Visible weapons (2026-12-16)
Drawn in code in `heroSprite`; no artwork files changed.
- `weaponTier()` is the index of `equipped(0)` in `gear[0]`: 0 bare fists, 1 stone knuckles, 2 willow staff, 3 iron staff, 4 Ruyi Jingu Bang.
- `heldWeapon(tier,t,plain)` draws the staff along the local x axis at the grip, with rounded shading (`shadedRod`), metal caps (`metalCap`), a grip shadow and a slight lean. Tiers 0-1 keep the original red-and-gold staff colours. Tier 4 is longer and shimmers.
- Stone knuckles add a stone band over the gripping hand (`knuckles`).
- Awakening (form 2, barehanded and unarmoured) holds a staff in its free hand like a walking stick: plain wood for tiers 0-1, otherwise the equipped staff. It still punches with the other hand.

## Hero head outline removed (2026-12-16)
Hayden asked to remove the bold outline around Wukong's head. `cleanFace(i)` peels the dark outline baked into each `faces.webp` portrait at load time (flood from the transparent edge through dark pixels, max 10 source pixels deep, then a 1px feather) and caches the result; `portrait()` draws the cleaned canvas and falls back to the original image if pixels can't be read. The art file itself is unchanged.

## Painted terrain for Flower-Fruit Mountain (2026-12-16)
First map only (region 0, level 0). Hayden painted the textures and props in Gemini; they were cut from magenta sheets into `art/props2.webp` (named rects in `props2Rects`) plus tiling patterns `art/tex-grass.webp`, `tex-sand.webp`, `tex-water.webp` (`texArt`, drawn via `tex(g,key,scale)`). Service worker cache is now `wukong-v3`.
- Ground: `paintGround` lays soft grass patches on a world grid (no tile seams); `paintTrail` draws the sand trail with rim and painted stepping stones. The stream is narrower (`riverWidth` 100) with textured water, stone banks and a bridge with railings (still drawn in code; a painted bridge needs a top-to-bottom image).
- Placement follows a layout grid (`cellAt`, 64-unit cells): path corridor (96 units each side of the trail and spur centre lines, plus the bridge), water, set (village, training yard, walled yard: only their own props), clear (camps, shrines, NPCs, gate front, village entrance, bridge ends, puzzle areas), verge (96-210 units out), open meadow (to 620) and woods beyond. Distances use `pathDist` (line segments, fast) rather than canvas stroke tests. `layoutTile(i,j)` places props by role and caches them per 512 tile.
- Woods (`woodTree`): one candidate per 84-unit cell, anywhere in the cell, kept where smooth forest density (`smooth`) is high, with 10% random gaps; the woods' edge wanders 0-420 units past the meadow line and a few lone trees stand in the meadow. Sizes 0.9-1.15x, half flipped (`flip`, drawn mirrored by `sprite`). Tree types blend along warped borders (`zoneOf`) with about 13% mixed in. A candidate yields to a higher-priority neighbour if their crowns would clip, measured on an ellipse 0.42x(sum of sizes) wide and 0.24x deep, because 3/4 crowns are wide but shallow.
- `crownClear`: every generated tree's whole crown (not just its foot) must stay off path, clear and set cells. Verges are light: one beat every 192 units, alternating sides, trees 190 out, every third beat flowers and a rock. Each bend gets trees and a rock on its outside.
- Roadside set pieces (lanterns, signposts, village fences) carry `allow` classes and optional `alts`; after the grid is built, each takes its first allowed spot or is left out, so none stands in a path, clear space or another set piece. Checked: zero solid overlaps and no prop feet on path or clear cells across the whole route.
- Spurs (`wild.spurs`): narrow sand paths from the trail to the village (enters from the east), each shrine, the falls, the birthplace stone, the gate and the fisher's net. The net spur crosses the stream on stepping stones (`wild.fords`, walkable in `solid()`). A signpost stands where each spur leaves the trail.
- Standing props are not baked into tiles: `isTall` props are drawn every frame by `propsView`, split at Wukong's foot line (before him if their foot is above his, after him otherwise), so he walks behind canopies, roofs and walls and in front of their bases. Flat props (flowers, rocks, stepping stones) and all shadows stay in the tiles.
- Walls chain base to base out from the gate posts; collision follows each wall's sloped base. The props atlas names `well` and `fence` were swapped and are now correct.
- Set pieces: village well corner (west side) and fences along the rim beside the entrance, lanterns flanking the entrance; training ground above the trail at camp 6 (four dummies in a row facing the path, rack and table behind); wall with the gate in its middle above camp 7, reached by a spur; lantern pairs at both bridge ends and on each camp's approach; roadside shrine above camp 3. Solid props use `propSolid` in `solids()`.
- Fix (also affected the earlier build): Follow quest auto-walk could get stuck in trees. It now steers along the trail segment toward the next camp (lookahead 140, 40 when far off), skips bridge routing while on the trail, and slides around obstacles on a remembered side (`r.slideSide`).

## Flower-Fruit Mountain release • landscape, watches and Water Curtain Cave
This section supersedes the earlier placement and falls notes. Changes use the existing region 0, level 0 wild map. No artwork, service worker, save format, quest IDs or combat balance changes.

### Scene layout
- firstMapFeatures keeps one village hall and moves the remaining four to individual courts along the trail. Each court has a short spur, open entrance, paired lanterns, stepping stones and planting. The west yard at camp 6 has a sand floor and its own spur. Gate and yard spurs end before the obstacles.
- mapBuild places fixed scenery before sampling variable distances along the main route and spurs. vergeGroup accepts roadside vegetation and rocks only on verge cells. It checks the real distance to paths, interaction areas and adjacent groups across tile boundaries. Woods stay beyond the meadow. The village and birthplace secret centers are accessible.
- layoutTile and solids use the same deterministic positions even while props2 is loading. The existing 512-unit tiles and bounded caches remain in use. Wall collision follows the slope with inset circles. The player radius bridges the small gaps between them.
- folkView measures the full NPC name and hides the marker at the viewport boundaries. This fixes the clipped end of Elder Gibbon. NPC dialogue and interaction distances are unchanged.

### Lighting and falls
- The clock starts at noon. One full cycle takes 480 seconds of active play on this map. The clock is session-only and independent of habit dates. In the browser console use mountainTime.pause(), mountainTime.set('third watch'), mountainTime.set('dawn'), mountainTime.set('day'), mountainTime.set('dusk'), mountainTime.set(19.5) or mountainTime.resume(). Inspect mountainTime.hour or mountainTime.paused. A jump preserves the pause state.
- skyKeys interpolates the tint and light strength. mountainLight uses three cached glow textures and runs before the HUD. Combat and exploration share the first-map environment.
- fallsGround draws the existing landmark painting, rocks, bamboo, water texture and shoreline into nearby terrain tiles. fallsFlow animates both drops, spray, mist, ripples and outflow only when visible. mountainLight adds reflections. The original cave and lantern coordinates are preserved. Puzzle 45 opens secret 30.
- Tested with Chromium and Playwright. The smoke suite passed. Additional checks covered 38,235 route samples, interaction centers, 1,935 nearby collision circles, time jumps and pause, cave lock and saved completion, and rendered starting views of the other nine maps against the original. Physical iPhone performance remains unverified.

## Approved release
The owner approved the first-level landscape, lighting, pavilion and waterfall update. This build is the new baseline. The runtime and artwork match the tested preview. Save version 2 and all checkpoint IDs remain unchanged.

## Flower-Fruit Mountain travel release
- planTrailLife runs once in mapBuild when wild exists. It uses the existing verge cells, prop groups, interaction buffers and patrol segments. Trail sites are at least 740 units apart. It adds no blockers or tiles.
- The nine legs feature pairs of birds and occasional butterflies. Courtyard and village flowers attract butterflies by day and fireflies at night. Fish swim beside the bridge and ford. trailLifeTick runs after existing fight checks. Wildlife resets after the player leaves the vicinity. Animation state stays in memory.
- trailLifeView draws visible sites in walkView. mountainLight adds the guide spark after the colour wash. The atlas and active battles skip the new effects.
- waysideStories defines three optional fruit stops on legs 3–4, 5–6 and 8–9. Walk within 32 units manually to see a story and recover up to 12 HP. At full HP the story plays and the peach remains. Follow quest never consumes it. No XP, power or required objectives were added.
- Existing saveQuest stores IDs 70–72 in checkpoint.collected after healing. The save stays at version 2 and checkpoint world 4. Unlimited practice retains its existing save isolation.
- Run node tools/smoke-test.js and, with the project served on localhost port 8000, node tools/trail-test.js. Both passed in Chromium. Route sampling found no blocked points in 38,235 checks. Physical iPhone testing is still outstanding.

## Flower-Fruit Mountain release · mixed story and combat animation
Built on the approved travel release. The story route is assigned only for the first wild map outside Unlimited practice. Other regions and practice retain their camp sequence. Original art, combat stats, save version 2, checkpoint world 4 and the terrain caches are unchanged.

- mountainStages and mountainRoute define the stage order and world positions. mission supplies the quest note, compass, distance, HUD and atlas marker. routePoint follows spurs and backtracks from completed landmarks. missionTick checks proximity, puzzle flags and real-time activities. missionAction uses the existing Follow button and Enter for contextual actions. completeStory hands off to waveDone so stages 5 and 10 keep the blessing and victory flows.
- 1 defend the troop, 2 gather reeds, 3 escort a young monkey across the bridge, 4 solve the existing cave lanterns and enter the cave, 5 fight the ambush, 6 speak to Subhuti then visit the yard, 7 repeat three knocks, 8 visit the third shrine and dodge three pulses with one optional training Stone block, 9 carry the warning past two sentries, 10 defeat Havoc and his guard. A missed pulse can be retried. Detection returns the player to the last safe seal without damage. Follow stops for manual puzzles and stealth.
- checkpoint.collected holds IDs 80–82 for reeds, 83–84 for escort, 85 for the guide conversation, 86 for the warning, 87–88 for safe seals, and 89–90 for partial story lantern progress. Lantern completion still uses 45 and cave completion uses 30. The gate sequence and short shrine drill restart after reloading. A partially defeated legacy pack keeps the outstanding fight for its current stage. Migration and save shape are unchanged.
- mountainPose adjusts the painted rig on region 0 attacks. mountainCue uses existing attack plans, sectors, lane widths and recovery bursts. Timing, power and hit checks remain in the original simulation. Six attack traces matched the travel release.
- Run node tools/smoke-test.js. With an HTTP server in the project root on port 8000, run node tools/quest-test.js, node tools/trail-test.js and node tools/mobile-test.js. BASE_URL and CHROME can override defaults. The mobile test requires Playwright Chromium and WebKit. The quest test simulates combat victories to test progression. The smoke test plays the first fight.
- Tested five portrait sizes in Chromium and Linux WebKit. Simultaneous movement and Stone were tested with Chromium touch input. Checkpoint reload and offline reload passed with the HTTP server disconnected in both engines. WebKit reported an internal error with Playwright's separate offline switch. The owner confirmed iPhone touch registration. Page scrolling, storage after reload and Home Screen behavior still need on-device confirmation.
- On an iPhone, open tools/iphone.html in Safari and run the two-touch and storage checks. Add that page to the Home Screen and repeat. For the actual game, export progress before changing browser contexts. Install the game from its own page, confirm standalone launch and restore the backup if needed. Test movement plus Stone, background and resume, and reopening after loading the art and switching to airplane mode. The diagnostic page stores only its own local marker and sends no results.

## Approved live release
The approved travel, ten-stage story, stealth and monster animation updates are now the first-map baseline. The deployed app.js matches the tested quest preview. The game continues to use the same browser origin, save version and artwork.

## NPC quest pickup and Flower-Fruit replay
- Story on map 0 now requires an offer before each stage. storySpeakers and storyOffers pair names and locations with mountainStages. Follow the gold !, tap Talk, then accept or defer. The small monkey and Subhuti use existing art as placeholders. Optional villagers keep their separate quests.
- Follow stops at each bundle for Gather reeds. Guided noncombat travel bypasses roaming fights. Manual exploration and combat routes still encounter packs. Stage 4 requires walking to the three lights and cave. Stage 9 requires steering past both sentries.
- Save v2 and checkpoint world 4 keep their existing fields. collected ID 99 marks the new flow and 100–109 mark accepted stages. migrate keeps older in-progress stages active. Partial camp retreats still restore survivors. New quests unlock after the preceding objective, with no extra return trip.
- Unlimited practice still runs camp fights. Open #quests for a temporary unlimited replay on map 0. It starts at Elder Gibbon and returns to the previous mode through Pause and Leave quest replay. Use #game for normal Story saves.
- In addition to the mobile, smoke, trail and quest tests, run node tools/npc-test.js for mobile interaction and later-save isolation and node tools/replay-test.js for all ten stages using fixed simulation steps and regular combat. Serve on port 8000 or set BASE_URL. Set CHROME for a system browser.

## Quest 9 patrols and hiding
Flower-Fruit Mountain only. Both sentries walk and scan until the second seal is reached. sentry supplies the position and direction for rendering and detection. Four nonblocking brush patches reuse the bamboo canopy and draw only during the active crossing. coverAt checks the hero's feet. The tile and blocker caches are unchanged.

Detection by either patrol returns Wukong to Monkey Scout, stops movement, removes seal IDs 87 and 88 and immediately saves in Story. IDs 86 and 108, earlier stages, loot and side quests remain. The existing #quests replay still starts at quest one. #stealth starts a temporary replay at the scout's offer and continues into quest ten without writing a story checkpoint.

Run node tools/stealth-test.js for both patrols, concealment, detection and restart after reload. tools/quest-test.js and tools/replay-test.js now time the crossing through the brush.

## Priority 1 · Stone Birth
First map Story and the #quests replay only. After the original camp fight, Quest 1 stays active until Wukong reassures the young monkey and lifts the branch from his sister. The first child runs to her. Follow quest stops before each interaction. The troop gives a peach that restores up to 25 HP and Find Old Fisher guides the player to the Quest 2 offer.

Checkpoint world 4 and save version 2 remain unchanged. Collected ID 110 marks the cleared camp with wave 0, and 111 marks the first child. Restore clears the defeated pack even with zero survivors. Completion advances to wave 1 and saves the heal before the dialogue, so it cannot be claimed twice. The child's run is cosmetic and resumes at its destination. Existing later quests, Unlimited fights and Challenge retain their previous progress rules.

Run tools/rescue-test.js against the served game to check both reload points and the one-time reward. The quest, replay, NPC touch and smoke tests include the new flow. Next in Priority 1 is Raft supplies. Priority 5 follows the quest refinements.

## Exploration pass · Stone Birth and Old Fisher
Quest 1 now visits Flower-Fruit Hill shrine and the peach courtyard before meeting Old Fisher on the northeast trail. The first child accompanies Wukong after Reassure. The arrival dialogue offers guided travel or manual exploration. The original Elder Gibbon introduction, first camp and later quests remain in place.

mountainRoute.openingPaths reuses the shrine and courtyard trails. The atlas outlines the current leg and the compass looks ahead along its bends. Follow quest stops at the search perimeter (235 world units). Players can follow the flower or peach-tree clue on foot or choose Guide closer. Reassure and Lift branch still require a deliberate tap within 68 units. Search stops and the child's walking position are transient. Existing IDs 110 and 111 restore the correct objective even when a prior save is still at the first camp. Old Fisher's new location applies to the main quest only. No change to tile caching, saves, optional net quest or camp practice.

Use the served project with tools/rescue-test.js for the search stops and reloads, tools/npc-test.js for the touch flow and tools/replay-test.js for the ten-stage route.

## Opening patrols · Flower-Fruit Mountain
Story and quest replay add one optional group of four at Flower-Fruit Hill, one outside the peach courtyard and one across the road from Old Fisher. openingPacks uses the existing landmark coordinates. Each patrol mixes two of each existing imp type with 24 HP per foe. The three original trail pairs still roam independently.

The new groups use a 74-unit approach radius. Guided noncombat movement keeps its existing bypass. Ordinary pack combat, retreat, peach healing, charm limits and respawn times still apply. Pack positions and cooldowns are session-only. No extra quest gates, save fields, tile edits or art files. Run tools/area-test.js against a served build for patrol spacing, collision, four-enemy combat, retreat, respawn and quest continuity.

## Priority 2 · Optional trail discoveries and Gemini transfer

The route in Story and the first-map #quests, #trails and #stealth replays has 12 optional stops. trailStops anchors them to courts, bridge banks, a small altar, the birthplace stone, a sign near the ford, the training yard and the village orchard. They draw on the existing canvas without changing solid geometry or the 512-unit tile cache. Guided walking passes by. The player can stop and interact within 78 units. The map header opens trailJournal. Its temporary pin adds a second mint bearing. The main quest stays gold.

Collected IDs 120, 124, 129 and 130 are the four jade fragments. The last fragment gives 5% power once. ID 129 requires winning the Pine Warden fight. The two river mint patches are 121 and 122. Both unlock the bandage action at 123 for 3% power and up to 25 HP. The shrine riddle is 125, night spirit 126, ford pack 127, walking keeper 128 and orchard peach 131. The ford pack rolls a 55% chance of two thieves only on Search pack. Their fight and the warden reuse engageRoam and roamDone. Defeat or retreat permits a retry. The existing pack heal applies on victory. Discovery rewards use their own flags instead of rerolling the normal charm. They last for the current level. Site positions, journal pin, chime input and clock are transient. No save format change.

Test with tools/discovery-test.js for direct replay, mobile map and journal taps, the encounter branches, combat, rewards and reload. The test places the player at each stop, and the standard replay suite checks the main route independently. GEMINI.md describes the source package and launch URLs.


## Priority 1 · Flower-Fruit Mountain quests 2–10 overhaul
First-map Story and the #quests, #trails and #stealth replays only. Unlimited practice, other regions, save version 2, checkpoint world 4, artwork and the 512-unit terrain tile cache are unchanged.

- Quest 2 (`Build the raft`, ID `112`): moves materials off the road to logical spots—two river reed bundles (`80`, `81`) on the south riverbank west and east of the bridge, and one fallen timber log (`82`) at the woods edge south of the river (`raftKeep` buffers in `firstMapFeatures`). Gathering all three in any order unlocks `Build raft` at `raftLanding`, mooring the lashed wooden raft (`drawRaft`) on the water's edge permanently, healing up to 15 HP and handing off to Quest 3.
- Quest 3 (`The crossing`, ID `113`): crossing the bridge with Young Monkey triggers a 2-imp north-bank bridgehead ambush (`bridgeAmbush`) handled through `engageRoam` / `roamDone`, followed by leading the companion into camp 3 for a 15 HP heal.
- Quest 4 (`Water Curtain Cave`, ID `114`): after lighting the lanterns (`45`) and parting the falls (`30`), `Enter stone hall` opens `caveChamberPanel` to inspect the stone bridge, dry hearth and stone throne before claiming the Monkey King title and healing up to 20 HP.
- Quest 5 (`Forest ambush`, ID `115`): two-stage camp ambush—when the initial pack drops to one or fewer foes, treeline reinforcements (2 imps) join the fight before unlocking the Stage 5 blessing.
- Quest 6 (`A new name`, ID `116`): after speaking with Subhuti (`85`), Wukong strikes three wooden dummies in the training yard (`Strike dummy`) for +2% power and Subhuti's third-watch invitation.
- Quest 7 (`Three knocks`): if it is daytime at the back gate, `Wait until third watch` advances `mountainTime` to `'third watch'` before the three-seal knock pattern, rewarding +2% power on completion.
- Quest 8 (`The shrine trial`): completing the three-pulse dodge/Stone drill at Crescent Moon shrine awards a completion dialogue, +2% power and up to 15 HP heal.
- Quest 9 (`The warning`): adds a fifth brush cover pocket and a wayside pebble spot (`pebbleSpot`) near Sentry 1 where `Toss pebble` diverts Sentry 1's vision cone for 4.5 seconds (`sentryDistract`).
- Quest 10 (`Rescue the troop`): Demon King of Havoc enters Phase 2 at ≤50% HP (`phase2`), releasing a radial shockwave burst, summoning a royal guard imp if under 5 foes, and displaying a Phase 2 banner.
- Updated `tools/quest-test.js`, `tools/replay-test.js`, `tools/npc-test.js` and added `tools/quest-snaps.js` for automated iPhone-sized quest screenshots.


## Level 1 map design overhaul · 6-zone mountain ascent & stone stairs
Flower-Fruit Mountain (region 0, level 0) only. Preserves save version 2, checkpoint world 4, all collected IDs (`0–131`), existing artwork (`props2.webp`, `tex-*.webp`), Unlimited practice, and all other regions.

- **6-Zone South-to-North Ascent (`atlas[0][5]`, `firstMap.biomes`):** Reorganizes Flower-Fruit Mountain into six visually distinct elevation biomes—Southern Foothills, Peach Blossom Valley, Jade River Basin, Bamboo Gorge, Subhuti Pine Terrace, and Northern Ravine—with subtle per-zone ground tint washes in `render()` and biome-matched tree distribution in `zoneOf()`.
- **Carved Mountain Staircases (`wild.stairs`):** Five walkable stone staircases with flank cheeks and shaded treads are baked into the 512-unit terrain tiles along the ascent segments (`0->1`, `2->3`, `5->6`, `6->7`, `7->8`) with zero collision blockers or per-frame overhead.
- **Anchored Landmarks & Eastern Ford Shortcut:** Places Monkey Village (`74,68`), Water Curtain Falls (`74,34`), Birthplace Stone (`21,89`), and all three shrines (`Flower-Fruit Hill`, `Water Curtain`, `Crescent Moon`) in clear pockets, and adds an eastern ford shortcut (`spurs` `'shortcut'`) linking Monkey Village north across the river directly to the waterfall.

## Flower-Fruit Mountain · route and checkpoint fixes after the six-zone update

Reconstructed the three-part WUKONG-DELTA-1 transfer against the earlier complete Wukong package. All 11 transmitted target hashes matched before edits. The separate app.js and project notes matched byte for byte. Artwork and icons came from the base package. The current quests include the stone hall inspection panel, the third-watch gate and the five-patch stealth crossing. These notes supersede the older quest summary in GEMINI.md.

- Repositioned the village entrance, well corner and north trail so the west approach clears the furniture and the Eastern Ford opens beside the hall. Quest 4 Follow uses the eastern path from the village and keeps the camp-four approach elsewhere. River crossing locations are sampled once when building the map and reused for fish placement. The bridge and both fords each get a pair. The 512-unit terrain and blocker caches are unchanged.
- The third watch runs from 23:00 until 01:00 on the in-game clock. The waiting action sets midnight. Other nighttime activities keep the wider dusk-to-dawn window. The pebble lands beyond the first guard, away from its pickup. Detection and the painted sight cone share the same target for 4.5 seconds. Being seen clears any pending throw and restarts the crossing.
- The Quest 5 reinforcement trigger now saves the actual camp and live foes after spawning. Each summoned imp uses a free survivor slot, including when a bell summon is still alive. A retreat and reload below half boss health restores Phase 2 without repeating its burst or adding a second guard. No new checkpoint fields or collected IDs. Existing localStorage.wukong1 version 2, world 4, backups and wukongUnlimited remain in place.
- From Wukong/ serve with python3 -m http.server 8000 --bind 127.0.0.1. With Playwright installed run node tools/mountain-test.js for collision sampling, automatic ford travel, gate timing and combat reloads. The NPC suite now dismisses the raft completion dialog before pausing. The stealth suite checks all five patches, throw direction, expiry and restart. The trail suite verifies one fish pair at each of the three crossings.
- tools/quest-snaps.js captures 12 staged views in tools/snaps/ using Chromium with an iPhone 13 viewport. The raft screenshot runs the completion action, and the Phase 2 scene triggers the health threshold. These are controlled scene setups. tools/replay-test.js separately plays all ten stages with the combat engine and simulated input. The mobile suite uses Chromium and WebKit emulation. A physical iPhone and Home Screen install still need device verification.

## Gemini transfer
Updated the handoff and included the test report and screenshot overview. Game code, assets and save format are unchanged.


## Northern China mountain elevation biomes (Level 1)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all features, artwork, `localStorage.wukong1` version 2, checkpoint world 4, `wukongUnlimited`, and the 512-unit terrain tile cache.

- **Vertical Zonation (`firstMap.biomes`, `render()`):** Models the 6 biomes after Northern China mountain elevation belts (Mount Tai / Taihang / Mount Yan)—climbing from warm cinnamon-soil foothills (`220 m`) and Peach Blossom Valley (`450 m`, fallen petals) through Jade River Basin (`680 m`, river pebbles) and Bamboo Gorge (`950 m`, mossy stones) up to Subhuti Pine Terrace (`1,200 m`, Chinese red-pine needles) and the exposed granite Northern Ravine (`1,480 m`, granite scree). Stronger radial washes and zone-specific ground scatter are baked into the 512-unit tiles.
- **Granite Terrace Cliff Shoulders (`wild.stairs`):** Each of the 5 carved mountain staircases is now flanked by 2D layered granite cliff ledges and drop shadows so every stairway visibly marks a plateau climb.
- **High-Altitude Sea of Clouds & Elevation Banner (`walkView()`):** Soft drifting mist ribbons appear in the upper elevation zones (`b.mist > 0`), and crossing into a new biome displays a brief non-blocking elevation banner (`Name · XXX m`) when no quest notice is active.


## Biome flora & fauna sprite atlas (`art/biome-flora.webp`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **New Asset (`art/biome-flora.webp`):** 27 lore-accurate Northern China / *Journey to the West* flora and fauna sprites cut cleanly with transparent backgrounds and packed into a single WebP atlas (`biomeArt` / `biomeRects`). Service worker cache bumped to `wukong-v4` with `./art/biome-flora.webp` precached.
- **Biome-Matched Roadside Flora (`vergeGroup()`):** Each of the 6 elevation biomes now populates its roadside verges with zone-specific flora—jujube, silvergrass & persimmon in Southern Foothills; peony & wisteria in Peach Blossom Valley; river reeds, water ferns & mossy stones in Jade River Basin; bamboo shoots, fungus & mountain ginseng in Bamboo Gorge; lingzhi, rhododendron & cypress in Subhuti Pine Terrace; and dwarf pine, juniper & granite lichen in Northern Ravine.
- **Ambient Biome Fauna (`planTrailLife()` / `trailLifeView()`):** Adds zone-matched wildlife (golden pheasant, hare, heron, mandarin duck, kingfisher, river crab, bamboo civet, sika deer, and eagle-owl) that idle along the verge and scamper or take flight when Wukong approaches, with zero extra collision blockers.

- **Reference-Driven Biome Rehaul (`firstMapFeatures`, `render()`, `walkView()`):** Strengthened the 6 Northern China mountain zone palettes (`ground` + `tint` washes), added elevation-matched terrace/gorge/ridge scenery clusters (`terraceProps`: stone terrace walls & peach/cherry/persimmon/jujube in the lower valleys, weeping willows & mossy river stones by the basin, moso bamboo & shoots in Bamboo Gorge, red pines & cypresses on Subhuti Terrace, and dwarf pines & granite scree on the Northern Ravine), and added drifting blossom petals in lower valleys alongside thicker high-altitude cloud bands in upper zones.


## Modular biome floor textures & environment artifacts (`Wukong-8`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **5 Seamless Hand-Painted Biome Floor Textures (`texArt`):** Extracted and seamlessly tiled `art/tex-foothills.webp` (Warm Cinnamon Dirt Floor), `art/tex-river.webp` (Riparian Moss & Pebble Floor), `art/tex-bamboo.webp` (Bamboo Forest Humus Floor), `art/tex-pine.webp` (Pine Needle & Stone Terrace Floor), and `art/tex-ravine.webp` (Fractured Granite Scree Floor). `render()` composites each biome's floor texture smoothly across elevation boundaries using a single reusable 512×512 scratch canvas (`blendTile`), baked into the existing 12-tile LRU cache with zero per-frame overhead.
- **Modular Environment Artifact Atlas (`art/biome-env.webp`, `envArt` / `envRects`):** 30 lore-accurate Northern China mountain props (flowering peach/cherry trees, terraced stone retaining walls, wisteria boulders, fallen petal patches, weeping river willows, moss-covered boulders, river reeds, water ferns, moso bamboo groves, gorge rock cliff edges, bamboo fences, Chinese red pines, mountain cypresses, wild lingzhi, alpine rhododendron, votive stone lanterns, wind-gnarled dwarf pines, creeping juniper, granite outcrops, weathered stone steles, and summit timber barricades) integrated into `zoneOf()`, `vergeGroup()`, `layoutTile()`, and `terraceProps` with full collision (`propSolid`) and depth sorting (`propsView`).
- **Offline Cache:** Bumped `sw.js` to `wukong-v5` with `art/biome-env.webp` and all five `art/tex-*.webp` biome floor files precached.


## Elevation-matched paths & alpine snow weather (`Wukong-9`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **Biome-Matched Trail & Spurs (`trailStyle()`, `paintTrail()`, `render()`):** Main road and side spurs now visually transition with each elevation zone—warm cinnamon dirt in Southern Foothills, blossom-petal trails in Peach Blossom Valley, river-pebble banks in Jade River Basin, mossy humus & flagstones in Bamboo Gorge, dressed stone flagstones on Subhuti Pine Terrace, and frost-dusted granite paths in Northern Ravine (baked into the 512×512 tiles).
- **Alpine Elevation Weather (`weather()`):** Weather now shifts with altitude (`biome.snow`): passing rain showers in the lower valleys, cool misty drizzle/sleet in Bamboo Gorge, steady light snow flurries on Subhuti Pine Terrace (`1,200 m`), and continuous wind-drifted alpine snowfall with frosty ground patches in Northern Ravine (`1,480 m`).


## Seamless path blending & snowy alpine summit (`Wukong-10`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **Seamless Biome Path Blending (`paintTrail()`, `strokePathStyled()`):** Both the main road and all side spurs now blend smoothly across elevation boundaries using `blendTile` radial masks (matching the ground texture masks) with zero 512-tile edge seams, and per-point surface accents (blossom petals, river pebbles, flagstones, snowdrifts).
- **Snowy Alpine Terrain & Snow-Capped Flora (`art/tex-snow.webp`, `art/biome-env.webp`):** Added a seamless snow-covered granite floor (`tex-snow.webp`) for Northern Ravine and 8 painted snow-capped upper-mountain sprites (`snow_redpine`, `snow_cypress`, `snow_dwarfpine`, `snow_juniper`, `snow_graniterock`, `snow_stele`, `snow_stonelantern`, `snow_barricade`). Updated `zoneOf()` so lower-valley peach/cherry trees no longer bleed into the snowy upper zones, and snow-dusted high-elevation stone staircases.
- **3-Layer Alpine Snowfall & Footprints (`weather()`, `walkView()`):** Upgraded upper-mountain snowfall to 3 depth layers with wind drift, added snowy-zone sika deer and owl fauna, and added subtle fading footprints behind Wukong when walking in snow (`snow >= 0.45`). Service worker cache bumped to `wukong-v6` with `./art/tex-snow.webp` precached.


## Terrain texture, topographic relief & directional shadows (`Wukong-11`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **Tactile Micro-Relief (`paintGround()`):** Removed the flat early return when ground textures load; now layers seamless world-grid sunlit hilltops/shaded hollows and biome-specific micro-texture details (grass blade tufts & embossed pebbles in lower valleys, rock cracks & moss in the gorge/terrace, and wind-sculpted snowdrift ripples in the snowy summit) directly into the 512×512 terrain tiles.
- **Topographic Hillside Contour Ledges (`render()`):** Added ink-wash stepped contour ridges (cool lower shadow lip + warm/snowy sunlit upper crest) on non-path terrain cells so the mountainside reads as layered 2.5D relief rather than a flat sheet.
- **Embossed Paths, Recessed Riverbanks & Directional Shadows (`strokePathStyled()`, `render()`):** Paths now cast a soft embankment shadow with a subtle sunlit center wear groove; riverbanks have a recessed drop shadow so water sits below the banks; and trees/props cast directional southeast sun shadows paired with tight contact ambient-occlusion shadows (tinted cool slate-blue in snow, forest-olive in valleys).
- **Drifting Mountain Cloud Shadows (`walkView()`):** Added 3 slow-moving translucent daytime cloud shadows gliding across the terrain to heighten aerial depth with negligible performance cost.


## Visual bug fixes: elliptical biome masks, organic trails & richer roadside density (`Wukong-12`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **Fixed Biome Mask Overflow (`ellipseMask()`, `render()`, `paintTrail()`):** Replaced circular `Math.max(b.rx, b.ry)` masks (which caused Jade River Basin's `rx: 42` to swallow the foothills and valley) with true elliptical `(rx, ry)` radial masks so every elevation belt stays cleanly in its zone.
- **Natural Organic Trails & Crisp Ground (`trailStyle()`, `strokePathStyled()`, `paintTrail()`):** Removed `tex-river.webp` from the road/ground (eliminating the mini-creek-in-road and ghosted-oval artifacts), reverted lush lower/mid valleys to crisp `tex-grass.webp` with biome tint washes, removed the rigid canal-like road border shadow, and added organic overlapping grass/stone/snow tufts along the trail rim.
- **Lush Screen Framing (`cellAt()`, `woodTree()`, `vergeGroup()`):** Pulled the outer woods border from 620 to 340 units and tightened `vergeGroup` spacing (`115–225` units) while keeping all `path` (96), `verge` (210), `roadside`, and `crownClear` rules intact so the mobile viewport is framed with biome trees and flora instead of empty grass.


## Procedural elevation sub-zones & 6-biome reactive footsteps (`Wukong-13`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **Dynamic Elevation Sub-Zones (`paintGround()`, `drawAnimalTracks()`):** Procedurally paints biome- and altitude-matched terrain variations directly into the 512×512 tiles (using zero copied/pasted reference images) so every part of the mountain has organic relief: cinnamon loam & dry-clay cracks with deer tracks in Southern Foothills; rose petal mulch beds, mossy fieldstones & fallen twigs in Peach Blossom Valley; damp riparian silt, wet sheen pebbles & crab/bird tracks in Jade River Basin; bamboo leaf humus, mossy shale & sprouting roots in Bamboo Gorge; pine-needle carpets, weathered granite pavers & high-altitude frost glaze on Subhuti Pine Terrace; and thawing slush (lower snowline), fractured scree, wind-scoured snowdrifts, frozen glaze-ice puddles, fresh alpine powder, and sika deer snow tracks in Northern Ravine.
- **6-Biome Reactive Footstep & Particle System (`walkView()`):** Replaces snow-only prints with a unified biome-reactive system (`r.stepPrints`, `r.stepSparks`) that orients alternating prints along Wukong's stride and reacts to each biome's surface—earth paw-prints & ochre dust in Foothills, petal-bed prints & swirling pink blossoms in Peach Valley, wet mud prints & expanding water ripples in Jade River Basin, dark loam imprints & kicking bamboo leaves in Bamboo Gorge, pine-needle/frost scuffs on Pine Terrace, and deep sunlit-rimmed powder footprints (with subtle refreeze glisten, powder spray, and sharp-turn skid streaks) in Northern Ravine.


## Procedural carved embankments, gutters & dappled light (`Wukong-14`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **Repeatable Sunken Trail Embankments & Gutters (`paintCarvedBanks()`, `bankWobble()`, `bankPalette()`):** Replaces straight flat road edges along the main trail and all spurs (`wild.bankRoutes`) with deterministic world-space wavy bank silhouettes, recessed drainage gutters with cast shadows, 3/4-perspective vertical cut-earth / mossy-humus / stone / snowdrift bank faces, exposed draping roots, tucked-in gutter stones, overhanging grass/snow lips with tiny wildflowers, and dappled sunlit flecks & canopy shadows—all 100% procedural, biome-adaptive, seamless across 512×512 tiles, and baked into the tile cache at zero per-frame cost.
- **Crisper Ground Texture Scale (`render()`):** Scaled biome ground textures (`tex-bamboo`, `tex-pine`, `tex-snow`) from `.82` to `.48` so floor foliage and surface grain stay crisp and proportional to Wukong.


## Junction-clean watercolor embankments & fresh alpine powder snow (`Wukong-15`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **Zero Cross-Road Overlaps & Smooth Continuous Banks (`paintCarvedBanks()`, `resampleRoute()`):** Resamples each trail and spur polyline continuously with corner smoothing (eliminating segment miter gaps and sharp zigzags), renders soft painterly watercolor embankments and gutters onto `blendTile`, and punches out the union of all main roads and spurs via `destination-out` so Y-junctions and forks merge cleanly with zero bank overlap.
- **Fresh Alpine Powder Snow (`art/tex-snow.webp`, `paintGround()`, `trailStyle()`):** Replaced the dark-cracked rock snow texture with a pure, luminous, seamless 512×512 Fresh Alpine Powder texture (sunlit snow-white crests, cool glacier-blue wind-sculpted swells, and fine crystalline grain), updated Northern Ravine ground sub-zones and snowdrift banks to match, and bumped `sw.js` to `wukong-v7`.


## Organic texture splatting, 2.5D mountain terraces & scalloped banks (`Wukong-17`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, and other regions.

- **Organic Texture Splatting (`splatTex()`, `render()`):** Eliminated the visible square wallpaper grid in Bamboo Gorge and Subhuti Pine Terrace by replacing direct tiled `createPattern` foliage textures with a smooth watercolor biome base topped by feathered, world-seeded, randomly rotated and flipped texture splats (`splatTile`, 160×160 reusable canvas).
- **Connected 2.5D Mountain Terraces (`paintMountainTerraces()`):** Removed the isolated floating horizontal contour bars and replaced them with continuous winding 2.5D hillside ledges (ground cast shadow + vertical shaded earth/rock/snow cliff face + scalloped overhanging turf/snow lip) that automatically break around roads, spurs, clearings, and water.
- **Eroded Scalloped Gutters (`paintCarvedBanks()`):** Replaced the uniform pipe-like green rim stroke with irregular scalloped overhanging turf/moss/snow clumps, occasional natural erosion washout gaps, feathered meadow halos, and clustered gutter stones—while keeping the `destination-out` road/spur union punch-out for clean intersections.
- **Rooted Prop Grounding (`render()`):** Replaced harsh double-oval prop shadows with a single soft radial-gradient dappled canopy shadow and clustered biome-matched micro-details (moss, pebbles, petals, pine needles, or snow pillows) tightly around tree trunks and boulder bases.


## Map-matched central Water Curtain Falls, bridges, towns & temples (`Wukong-18`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, quests 1–10, and other regions.

- **Massive Central Water Curtain Falls (`firstMap.falls = [50, 34]`, `fallsGround()`, `fallsFlow()`, `wild.outlet`):** Moved Water Curtain Falls to the exact center of the island between Camps 4, 5, 8, and 9, scaled up to a grand twin-cascade waterfall (`1.42×`) with a central outlet stream flowing south into the Jade River, and connected from both Camp 4 (`falls`) and Camp 5 (`fallsWest`) plus the eastern village shortcut.
- **Grand Stone Arch Bridge & Western Bamboo Footbridge (`bridge`, `westBridge`, `onBridge()`):** Upgraded the central river bridge between Camps 2 and 3 to carved granite masonry with stone balustrades, and added the western Bamboo-Grove wooden footbridge at `[18, 62.8]` with full walkability.
- **All Map Towns, Pavilions & Temples (`mapSites`, expanded Monkey Village):** Expanded Monkey Village (`[74, 68]`) with flanking cottages, and added 6 explorable, spur-connected landmarks matching the island map: Southern Coast Blossom Pavilion (`[73, 79]`), Riverside Stone-Step Hamlet (`[35, 61]`), Eastern Cliffside Temple (`[81, 40]`), Subhuti's Pine Hermitage (`[25, 36]`), Western Ridge Pagoda (`[14, 26]`), and Northern Snow-Capped Summit Temple (`[36, 17]`), with snow-adapted courtyards and lanterns in upper elevation zones.
- **1:1 Biome Alignment (`firstMap.biomes`, `drawAtlas()`):** Aligned Bamboo Gorge to the west (`u: 22, v: 50`), Subhuti Pine Terrace to the northwest (`u: 24, v: 30`), and Northern Ravine across the full snowy northern peaks (`u: 56, v: 17`), with live landmark markers in `drawAtlas()`.


## Massive multi-screen Water Curtain Falls, snowy overview map & snowline fix (`Wukong-19`)
Flower-Fruit Mountain (region 0, level 0) only. Preserves all existing artwork, saves (`localStorage.wukong1` v2, checkpoint world 4), `wukongUnlimited`, quests 1–10, and other regions.

- **Monumental Central Water Curtain Falls (`fallsGround()`, `fallsFlow()`, `waterLife()`):** Expanded the central waterfall at `[50, 34]` into a true multi-screen landmark (~1,200 px jade plunge pool, 1,240×640 px sculpted granite cliff escarpment, twin 190 px roaring cascades + central cave curtain, snow-capped rim pines, expanding splash rings, and billowing mist plumes) while keeping the lantern puzzle, tablet, and Water Curtain Cave mouth intact.
- **Snowy Overview Map (`art/east.webp`, `sw.js` `wukong-v8`):** Painted the snow-blanketed northern alpine summit directly onto Flower-Fruit Mountain's `512×512` panel in `art/east.webp` (clean, zero baked-in UI dots) so `drawAtlas()` matches the actual snowy Northern Ravine & Pine Terrace.
- **Snowline Transition Fix (`paintCarvedBanks()`, `paintGround()`):** Gated white snow bank pillows and snowdrift ripples strictly inside the deep snow ellipse (`snowD < 0.82`) so white ovals never appear on green/tan grass along the snowline.

## Wukong 20 · Snowy summit, Water Curtain Cave and Jade Gatekeeper

Continue from this folder. Read the Owner’s rules in HANDOFF.md. This release changes Flower-Fruit Mountain only. Other regions, the habit tracker, Unlimited camp practice, the Demon King finale and the ten NPC offers remain in place.

### Play and inspect

Serve this directory over HTTP. Open /#game for story or /#falls in a fresh tab for a no-save Quest 4 replay with unlimited HP. Tap Return to trail, then walk to Sun, Moon and Star in order. Follow quest stops at the pool for manual movement. Walk through the centre of the parted curtain. Choose Enter stone hall. Inside, use Follow quest or drag to the bridge and then the hearth. Inspect each. Fight the guardian using the normal controls. Tap Attack to close distance again after a charge. Dodge the marked attacks or use Stone. After the guardian bows, claim the throne to finish the quest. Leave cave returns to the pool without completing the quest. The Wounded Monkey gives Quest 5.

### Code and saves

- In app.js, layoutTile removes scenery on the ridge before the blocker cache is built. cliffSolid is the same contour for travel, overworld battles and recovery of old saves above the falls. Secret 45 opens only the mouth. Tiles stay 512 × 512. The narrow path clearance applies after the cliff and water checks. Eastern Ford keeps the active route across the river. The fisher patrol was shifted 20 units east to avoid a solid prop.
- mountainArt.ground draws art/ridge.webp into seeded tiles. mountainArt.animate uses water.webp and shore.webp for the cascades, pool, foam, spray, lanterns and opening. View peak uses peak.webp, a reduced rendering of map tiles around the falls, plus live water and the hero. If changing the terrain, regenerate that overview from mapBuild(0).render over 3360 × 3150 units starting at rounded falls coordinates minus (1680, 2180), scaled by 0.4. The overview is never used for the normal walking surface.
- enterHall switches to a separate 768 × 512 room. hallWalkable, hallWalk and hallView handle the interior. stone-hall.webp provides the room and jade-lion.webp the guardian sprite. wakeLion uses the existing combat loop. Bell charge, Stone slam and Claw sweep have individual warnings. settleLion returns a defeated hero to the entry with at least 65% HP. Only a win unlocks the throne. The gatekeeper is an original guardian for this game.
- localStorage.wukong1 stays v2, checkpoint world 4. Use collected 117 for bridge, 118 for hearth, 119 for guardian victory, and existing 114 for completion. An interrupted duel restarts from the cave mouth with the inspection flags intact and the guardian at full health. The saved coordinates are always outdoors. A completed victory persists before claiming the throne. Existing Quest 4 completions do not need replaying. The wukongUnlimited setting is unchanged. Cache revision v10 is scoped to the service worker path.
- See previews/ for screenshots, test-results.txt for checks, tools/cave-test.js for recovery, and tools/replay-test.js for the full journey. Browser tests use isolated storage. Physical iPhone performance and Home Screen behavior need device verification. Story balance with advanced equipment still needs playtesting.

### Final lake revision

The far bank tapers towards the snowmelt inlet. The nearest waterline, plunge pool, lanterns and cliff collision are unchanged. lakeFlow blends three currents over the ledge with cached feathered spillBeds and fine moving streaks. The water atlas must finish loading before the sprite strips are cached. The reduced overview and terrain ridge were refreshed together. See previews/ridge.jpg and previews/lake.jpg.

## Wukong 21 · Satchel and habit rewards

This is the first step of the Southern Foothills and Peach Blossom Valley plan. The terrain, ten quests, cave, guardian, other regions and Unlimited arena are unchanged. Preview biome artwork with Hayden before integrating a landscape redesign. Include screenshots with progress updates.

### Playing

Start at /#today. Tap the balance to see the rules. Tap Satchel to buy herbs, inspect quest items, pin one item to the travel controls or equip unlocked gear. The Equipment screen still offers auto-equip. In /#game, use Start story or Continue story. The Satchel pauses Flower-Fruit Mountain exploration. Use the close button or Escape to resume. Combat, the full map, peak overview and unsaved replays hide the inventory shortcut. Pins are separate from the trail compass. Only story exploration can consume a herb. At full health use is disabled.

### Balance and storage

- Each habit retains its existing 10 XP. The first five daily checks pay 5 copper each, then 2 per additional check. Completing the list pays an extra 25 XP and 20 copper. Perfect-day runs add matching XP and copper bonuses of 30, 75, 150 and 300 on days 3, 7, 14 and 30. The original streak still counts health logs.
- localStorage.wukong1 remains version 2. migrateSatchel normalizes the optional satchel fields copper, berries, lingzhi, ginseng and pin. Day records add paid (highest number checked), copper (earned today), full (first completed list size) and bonus (perfect-day XP). Removing checks recalculates XP. Already banked copper stays earned. Rechecks and replacements cannot pay the same slot again. Old checkmarks retain their XP with no back pay or retroactive perfect days. Export and import include these fields.
- Jujube Berries, Mountain Lingzhi and Ginseng Root cost 5, 10 and 15 copper and heal up to 10, 25 and 40 HP. Purchases happen inside the Satchel for this first release. The rustling pack (127) gives one ginseng and the orchard keeper (128) gives two berries once per story checkpoint chain. Unsaved runs do not grant supplies. No quest requires copper.
- World 4 checkpoints retain the same keys and IDs. inventory() reads existing collected flags for golden peaches, raft materials, tablet, river mint, jade, net and keepsakes. Turned-in items leave the grid and the travel pin clears. Item hints never write quest flags. Gear uses the existing gear table, habitsDone and db.loadout. A few equipment pieces share placeholder illustrations.
- The dialog lives in index.html under satchelTemplate and uses art/satchel.png. The satchel closure in app.js controls it. The item grid only renders on interaction. The gameplay loop checks whether collection size changed when a pin is present. sw.js caches the sheet in revision v11.

### Verification

See test-results.txt and previews/. The inventory captures use isolated test saves with staged quest flags. tools/satchel-test.js checks reward corrections, milestones, gear, inventory, quest turn-in, checkpoint recovery, replay isolation, backup imports and mobile taps in Chromium and WebKit. tools/mobile-test.js also decodes the artwork offline. Landscape has a side-by-side layout for the item grid and details. Use tools/quest-snaps.js to recreate the 12 story captures under tools/snaps/. Check on physical iPhones before making performance claims. The balance values need player feedback.

## Wukong 22 · Southern Foothills and Monkey Village candidate

Open /#quests in a fresh tab for the unsaved opening. Use /#game for the saved story. The replay bypasses the Satchel. /#falls opens the summit view. The six comparison frames in previews/south/ use staged story saves at matched camera positions. The wide route shows terrain and tall props with player overlays omitted.

- Flower-Fruit Mountain only. foothills.setup attaches five small scenes and three reactive hares to the current map. The camp near Elder Gibbon, shrine spur, first shrine, Birthplace Stone and village use the existing painted atlas. Stone steps replace the miniature falls at the first shrine. The actual Water Curtain artwork and cave encounters are unchanged.
- Ground detail uses four reused grass patches, seeded world-space trail edges and a soft transition to the original terrain. The existing 512-unit layouts, tile cache and blocker cache still own rendering and movement. New props share the feature list, lamp list and hit testing. The front and back of each cliff shelf are blocked. The first shrine has a 42-unit clear centre so the flanking lanterns have collision.
- The stone puzzle uses its existing order and IDs. Gold identifies the current light and blue identifies idle marks at night. The storehouse still requires peaches 40–44. No additional stages, economy changes or new quest restrictions.
- No save fields added. A world-4 checkpoint inside solid ground in the redesigned areas searches for nearby clear ground on load. A valid saved foot stays put. The old summit fallback remains separate. Version 2, wukongUnlimited, checkpoint rewards and replay isolation remain in place. The service worker cache is v12.
- Run node tools/foothills-test.js with BASE_URL set to the served game directory. It checks scene footprints and path margins, manual walking on the stone sequence, the five-peach gate, repeat rewards and two reloads. See test-results.txt for the browser runs. Physical iPhone testing remains outstanding.

### Satchel touch correction
In the 320 × 568 WebKit emulation, a tap on the pinned shard selected the Fishing Net during grid repositioning. The modal now centers the selected tile immediately and disables proximity snapping on grids up to 365 CSS pixels wide. This changes only the Level 1 Satchel view. The same unmodified tap test covers five portrait and landscape sizes.

## Wukong 23 · Southern Foothills camp

Follow START-HERE.md for the playable route and planned work. This is a reconstruction on version 22 using the shared thread’s original 540 × 540 transparent sprite sheet and design references. No second codebase was available to merge. Keep the complete guide in future packages.

- southCamp.setup locates the four solid stations, trail clues, gathering nodes and chest relative to the opening camp. The terrain and blocker caches remain 512 units. The camp uses the existing sprite and depth passes with a local ground wash. The new sheet is in the v13 service worker cache.
- The guide is available within 2,200 units of the opening camp in story or quest replay. It is hidden in combat, map view, hall, summit view, trials and ordinary Unlimited practice. The guide searches a bounded 22-unit grid at selection time, checking collisions at steps and midpoints. Stations have side approaches to keep Wukong visible. Manual steering stops automatic travel. Travel goals are temporary and local progress is independent of story wave.
- Save version stays 2. Checkpoint world stays 4. The collected array has 140 for Lin’s recipe, 141 for first brew, 142 for the bounty, 143 and 144 for the two clues, 145 for the recovered pack, 146 for returning it, 147 for Mei’s clue and 148 for the charm. Existing item and quest IDs are unchanged. The pack is shown only between 145 and 146. Fights use engageRoam and roamDone. Losing retains the two clues and allows retry.
- migrateSatchel preserves the old balance, supplies and pin, adding grass, tonic and picked. The latter stores one local YYYY-MM-DD date per patch. Replay uses run.campBag. Keep the quest completion flags and inventory changes in the same saveQuest call to avoid paying twice. Only the first brew pays copper. The chest accepts Sun, Cicada, Moon between 17:00 and 20:00 in game time, with a rest option. The Golden Cicada adds a berry per harvest. Existing habit payouts, XP and gear thresholds are unchanged.
- Run node tools/camp-test.js against BASE_URL in a separate browser profile. Set WEBKIT=1 for WebKit or SHOTS to an existing folder for captures. It uses touch controls and accelerated simulation steps, forces one defeat, stages an injured character and backdates patch stamps for the next-day check. tools/mobile-test.js also decodes the camp sheet offline. See test-results.txt for results and limits. Use the gallery in previews/foothills23/ to compare future changes.


## Wukong 24 · Level 1 habit progression on Wukong 23

- The original habit-progression-addon.js loads before app.js and is precached with it in the scoped v14 worker. Its constants and thresholds are unchanged. The game still uses one 2D Canvas, wukong1 v2, world 4 and wukongUnlimited. No new save fields, quest IDs, art or map changes.
- Story combat reads the zero-based stage after engage or engageRoam increments wave. Skill and adult attacks use magicHit. The young forms have a separate damage path in infant. Enemy damage and aura damage taken combine in hurt before rounding. Stone recovery uses cooldownMult. Switching back from Today refreshes the aura without refilling the kit. Replay routing replaces the hash, so freeMode and mountainReplay remain guards after launch. All four replay hashes, Unlimited and later regions keep original combat.
- baseMax exists only on live foes. baseHP saves a survivor's remaining fraction in the original units so old damage, boss phases and repeated retreats remain compatible. Helpers handle summons, forest reinforcements, boss reinforcements and roaming encounters including the cave.
- Today displays cultivation titles at the add-on XP and story gates, with up to 150 banked Qi. This is derived from existing XP and the saved story wave. It does not replace the five XP-based sprite forms or issue new copper. The add-on assigns Rusty when neither today nor yesterday has a check, even on an empty profile.
- Level 1 Story and the Satchel cap equipment at slot index 2, including automatic selection. Saved higher gear is retained for later regions. First harvest is free. Regrowth needs a later local day and a check that day. Practice uses temporary supplies. Lin's pot still uses the existing recipe.
- The pause panel offers owned healing items with a shared 2–5 use budget per battle. Only consumed items are persisted. Travel and in-combat healing remain separate. Retreat starts a new encounter on return. A normal Story loss shows getDefeatAdvice. The existing roaming knockbacks and cave retries stay local.
- The five requested suites are unmodified. The camp suite now verifies zero fresh spots on a later day without a habit and six after a check. The new progression suite tests isolated saves, scaling, healing, gear, replay links and offline reload. See test-results.txt and previews/progression. Screenshots use staged data. Physical phones and long-term balance still need playtesting.

## Wukong 25 · Mount Lingtai Fangcun with habit progression

This optional edition includes Wukong 24’s habit progression.

- The uploaded gemini-code-1797565231647.js is included verbatim as lingtai-interlude-spec.js. Load it before lingtai.js and app.js. The spec defines coordinates, dialogue and transition metadata. The two proposed storyboard WebPs were absent, so the cards render from the character, raft and scenery in Canvas. Existing art is preserved. New art/lingtai.png is a separate four-piece sheet created from Hayden’s concept reference. The service worker caches all three additions in scoped v15.
- waveDone handles the zero-based transitions 4 → 5 and 7 → 8. Preserve the blessing before the outbound card and the shrine reward on the farewell card. Map data and route references are restored in place, including the original scout, patrols, Foothills and optional stops. The compact 1400 × 960 view has its own collision edges, bridge, Follow routes and tile cache. It uses the same day/night clock, objective renderer, story accept IDs, shrine ID 12 and trial controls.
- The only new checkpoint value is subzone, either lingtai for flagged Level 1 lessons or null for the main map. No change to wukong1 v2, checkpoint world 4, wukongUnlimited or stage ordering. Missing flags stay on the old Map 0 route. Invalid positions fall back to the stairs. Mid-drill hit counts and trial pulses remain temporary as in the base game.
- All mountain replays bypass the cards and cannot write a story checkpoint. Launch #lingtai, #quests or #stealth in a new tab. The lesson shortcut starts at Stage 6, while the first five stages are still available via #quests.
- Run tools/lingtai-test.js with BASE_URL pointing at the served folder and an optional SHOTS directory. It stages a forest victory and exercises live quest actions, both cards, reload at each stage, legacy saves, full return, replay isolation, bridge collision and offline art. No physical-device testing. See test-results.txt for the suite results for this edition.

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


## Wukong 25 · Habits First and Today
The standalone adapter mounts on #habits. Keep the daily paid guard and checkHabit as the payout path. Export and import include the adapter records. Test migration, timers, counters and backups with tools/habits-first-test.js.
The separate Today styling pass changes only style.css, viewport metadata, art/today-bg.png and the service worker cache. The wallpaper is a recreation of the supplied inline reference. Mobile checks use browser emulation. See test-results.txt.

## Wukong the jade update
Serve Wukong over HTTP and open #game, then start or resume a story. The live HUD is in game-hud.js and style.css. app.js bridges camera size, canvas input and HUD state. Today retains the earlier jade background. Cache v19. Preload art/faces.webp and reject partial or empty cached portraits.
Tap the quest card to follow when no action prompt is shown. Use the floating prompt to interact and the Foothills link to open the camp guide. Map and Satchel retain their existing availability rules.
In battle tap a basic slot to select and close in. Tap the corner arrows or hold a slot to swap. Empty slots appear until more skills unlock. Animal forms temporarily replace the four secondary slots. The local preference wukong25_loadout_v1 is separate from wukong1 and is not part of a save export.
Run tools/hud-test.js and tools/mobile-test.js using BASE_URL for HUD changes. The four PNG previews use an isolated test save with a staged encounter.

## Wukong 25 · The Fighter Update

Serve the Wukong folder over HTTP and open `#game`. Start story enters the gauntlet on a new Level 1 save. For an existing Level 1 quest checkpoint, choose **Start Fighter Update** from the idle Game menu. Continue story still follows that checkpoint. Reload outside combat to select **Resume original quests** or **Resume Fighter Update** while still on Level 1. Both routes share the Satchel. Finishing a route advances the story to Level 2. Unlimited practice and the original quest replay are independent.

Tap the quest card to follow the dirt trail, or walk into the marked clearing. Open **Map** to change the five slots before entering. Camp battles lock the loadout until the camp clears or resets. Tap a basic attack to close in and drag to dodge. Use Pause for battle healing or to abandon a camp.

| Southwest camp | Map position from top left | Stages | Drop |
|---|---|---|---|
| Smoldering Foothill | 0.295, 0.895 | 1–3 | Hemp Rope & Bindings |
| The Hollow Grove | 0.130, 0.910 | 4–5 | Waterproof Pitch & Resin |
| The Timber Quarry | 0.125, 0.820 | 6–7 | Heavy Lashed Timber Logs |
| Red Ridge Stronghold | 0.195, 0.765 | 8–10 | Chieftain's Iron Cleats |

HP carries forward across all ten stages. Two healing items are available per camp attempt, subject to owned stock and an eight-second cooldown. Death, retreat, abandoning or reloading an active battle resets the current camp at a safe landmark. Spent items stay spent. Earlier clears and materials stay in the Satchel. After defeating Havoc, follow the trail to the south bank and choose **Build raft**.

Basic attacks recover in 0.45 seconds. The Quarry absorbs 8 damage per hit and Red Ridge absorbs 12. Flank a Vanguard or use a damaging skill to open its shield. Avoid burning ash and dodge the Chieftain before its 25-second speed increase. The Demon King calls two Scouts at 80% HP, attacks in unblockable pairs below half, and hits for 2.5× after 45 seconds of battle. Completed habits and perfect-day bonuses count toward 100 Habit XP for armor piercing. Sleep and nutrition still count toward evolution.

See `test-results.txt` for the file list and checks. Screenshots in `previews/fighter/` use isolated browser fixtures. The atlas uses the existing illustrated island, so the decorative shoreline differs from the playable terrain on the survey map. The coordinates above use the playable world.

Implementation notes

- Load fighter.js before app.js. Cache v20 includes the module. Its definitions defer access to app globals until runtime.
- The optional `db.fighter` record lives in the v2 save with four clear flags, four earned material names, drink count, cooldown, locked slots, battle marker and raft flag. `db.checkpoint.fighter` opts a world-4 Level 1 checkpoint into this route. `db.alternateStory` stores a swapped-out checkpoint. Unflagged checkpoints continue the historical ten-quest route. Keep replay and practice writes isolated.
- Trail wave indices are zero-based, fights one-based. Between camp waves a short regroup preserves the loadout. Only the south-bank action can grant the level win. The progression module still supplies enemy scaling. The Fighter rank applies player attack, damage taken and stagger. Existing art and the original quest table are unchanged.
- Run `BASE_URL=http://127.0.0.1:8040 node tools/fighter-test.js` with a local server on port 8040 and Playwright installed. The first pass isolates transitions. The last playthrough uses actual attacks with six completed five-habit days.

## Wukong 25 · The Fighter Update · Four illustrated camps

- Load fort-art.js before fighter.js. Cache v21 adds the module, forts.png, fort-details.png and foes-foothills.png. The original art files remain intact. FortArt places individual transparent pieces at the four existing Fighter sites. New art uses the same 512-unit ground cache, exploration blockers and depth sorting. Doors follow the actual trail directions. Keep all nine approaches clear.
- Each enemy uses a distinct cutout and head pivot on the existing animation rig. The camera pulls back during Fighter camp combat. Signals, resin, forge and braziers have ambient effects. Damage still comes from combat attacks and ember zones. Low bamboo stakes splinter on nearby hits for this visit. Structural walls stay in place.
- Save version 2, world 4 and the four existing Fighter material IDs stay in use. No migration is needed. The Quest tab displays an individual icon for each drop. No changes to the legacy quest sequence, habit rewards or Unlimited practice.
- Run tools/fort-art-test.js with Playwright and BASE_URL pointing at the game root. Set WEBKIT=1 for WebKit. It checks the nine approaches, distinct landmarks and enemy meshes, spike impact and four restored inventory icons. See test-results.txt for the exact suites run and previews/fighter/ for screenshots. Image numbers 1–4 identify the four sites, while 5 shows the Demon King in the fourth camp.

## Wukong 25 · Main story camps and bird’s-eye map

All non-practice Flower-Fruit Mountain saves load the four forts in openLand. On a new save the game tracks camps first. An existing quest save stays on its current quest. Enter the next uncleared fort on foot or use Map → Track camps. Between camp attempts, Track quests resumes the NPC chain. The map and movement share the same world coordinates. No change to other regions, practice or quest replay.

Fighter.track snapshots the other objective list in the existing alternateStory slot, keeping separate waves and survivor records. It shares position, HP, power, inventory and collected IDs when switching objectives on the mountain. The map cannot switch objectives during a camp lock, an escort, a trial or an off-map lesson. Save format stays at version 2 and checkpoint world 4. The Old Fisher story now requires the four drops in addition to the reeds and log. The gauntlet can still finish Level 1 directly if no mountain quest has been accepted. Existing crossed-river saves retain their progress.

BirdMap uses the main 2D canvas and HTML controls. Render only on open, image load, view change and resize. Use the original game’s terrain projection for any rebake. The southwest image covers x 1536–13312 and y 19456–26112. The full survey covers 0 to edge on both axes. Use the same projection for drawing and shrine hits. The service worker precaches both JPEGs and bird-map.js under v22. Original illustration assets still support replay and other map views.

Run tools/story-map-test.js for integration and tools/fighter-test.js for the player-driven combat run. Also check tools/quest-test.js, tools/discovery-test.js and tools/mobile-test.js when changing the landing or map. See test-results.txt for this build.

### Foothills combat animation and VFX · Wukong 25

The four Fighter camps and Stage 10 share a transient 2D animator. Fighter.begin starts a scene, clock signals summons, tick signals release and confirmed damage, and hit distinguishes a blocked or poised hit from recoil. Fighter.cleared releases the pool. The visual hit-stop holds the foe pose and Wukong’s sampled attack animation for 45, 75, 85 or 90 ms. Input, invulnerability, collision and AI clocks continue. Camera shake lasts 120 ms and excludes HUD elements. No animation data is added to saves or backups.

MobAnimator uses bottom-centred cutouts from FortArt, separate floor shadows, cached white masks, one reusable effects canvas and a 40-entry ring buffer shared by particles and scorch marks. Empty passes skip compositing. Attack footprints and projectile arrivals use live plans. The Chieftain shows rage after 25 seconds or below half HP. Its existing speed buff still starts at 25 seconds. Havoc keeps the original summon, phase and hard-enrage thresholds. The smoke, scorch and stone trails have no additional hitboxes.

To supply a future strip, set `f.spriteStrip = { frames: 4, src: 'art/your-sheet.png' }` or pass an image or canvas as `image`. Use four equal horizontal cells with the feet at bottom center in idle, anticipation, strike and hurt order. Missing or unloaded strips use the existing single cutout. The console preview accepts this config as its third argument. See START-HERE for controls.

Cache v23 includes mob-animator.js. Run `node tools/mob-animation-test.js` and repeat with WEBKIT=1 on a fresh HTTP origin. The report in test-results.txt records regression coverage and the limits of desktop mobile emulation.

For the headless Stage 10 frame check, set BASE_URL to the game origin and run `node tools/mob-frame-check.js`. Repeat with WEBKIT=1. This creates a separate high-HP fixture in a temporary browser profile, measures both update and render across 60 animation callbacks and counts active pooled effects. Do not treat the headless rate as a physical iPhone measurement. The VFX layer composites only the bounds occupied by active cues and particles.

### Mountain lighting and prop grounding · Wukong 25

Load mountain-render.js before fort-art.js. Offline cache v24 includes it. The CSS rule for the active canvas already sets both dimensions to 100%. The observer uses gameHUD.measure() for a geometry-only update on field size and DPR changes. The canvas uses the measured field box in backing pixels, and gameHUD.wing accounts for fractional side margins. Keep touch coordinates in world units.

For Level 1, walkView draws the scenery. Exploration lights the completed scene immediately before travelHUD. In combat, paint first draws the arena, foes and hero, then applies mountainLight before the foreground hit effects, health bars, signs and damage indicators. MountainRender.sky resets the transform and covers the backing store, including under shake. Use a cached gradient at display resolution up to 2.1 megapixels. A one-texel gutter protects the outer pixels when the gradient scales up on larger screens. Rain, snow, drifting particles, mist and cloud shadows wrap using the current screen dimensions. The decorative particle phases use their own seed, independent of combat. The shrine has cached, feathered beam and halo stamps.

Static cutouts are cleaned on first use and cached per image and cell. Branches and fence gaps need a warmer threshold than plain white. Preserve the actor exclusions, especially Lin and the painted merchant in the caravan. The original sprite sheets remain untouched. Footprints use a radial contact stamp. Fort shadows are baked into the terrain, except destructible stakes. Sloping stockades retain their separate posts through a reusable panel. Tile seams overlap by one physical pixel. The retained tile count covers at least the current viewport, with the same 512-unit cells and separate blockers.

Use tools/mountain-render-test.js with BASE_URL set to the HTTP origin. Repeat with WEBKIT=1. The test samples all edges before and after container-only resizing, checks alpha under camera shake, and probes the actual fence and shrine. Compare the screenshots in previews/lighting/compare.html. The unmodified tools/mob-frame-check.js is a desktop diagnostic. Check test-results.txt for its measurements. Saves, Fighter rules, movement, art sources and collision geometry are unchanged.

### Compact game HUD · Wukong 25

Only the live game uses the compact tabs and staff. The status row shows the current location, level and distance. At landscape heights up to 500 CSS pixels the location and pause controls flank the tabs. The quest toggle and travel controls dock to opposite lower corners. The active combat row also moves to the lower right.

The 30 px objective toggle starts closed. Tap it for the full objective, camp enemies, material checklist, loadout hint, Follow quest and the existing Foothills guide when available. The material checkmarks read the live Fighter inventory. The toggle moves the existing #attack button inside #taskActions while open. Follow quest no longer floats invisibly over the task. Nearby interactions and Stop walking still appear when closed. Canvas pointerdown collapses the card without consuming movement. The app.js change puts the guide button in #taskActions. Save data, movement, lighting and Fighter rules remain unchanged.

Use BASE_URL with tools/compact-hud-test.js and repeat with WEBKIT=1. It stages Hollow Grove in a disposable browser context. It checks real controls, computed sizes and a clear central band after rotation. The offline worker uses v25. See compact-hud-results.txt for measured results.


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

## Awakening painted frames and dodge (2026-12-19)
Hayden's request: revamp Wukong's look form by form, starting with Awakening (0 XP), from his Gemini animation sheet.
- `art/awakening.webp` holds 17 frames cut from the sheet (idle 3, run 4, attack 4, dodge 3, stone 3). `awakeFrames` stores `[x, y, w, h, anchor x]` per frame. `awakeningSprite()` picks the frame (dodge > breaking out of Stone > attack by `punch.t` > run by `walk` > idle by time) and is used only through `heroSprite`, so NPC children keep the drawn baby. Stone form itself still uses the drawn carved baby. Tuning: LOOK TUNING block at the top of app.js.
- Dodge: double-tap the field in a fight (or Space). `dodgeNow()` rolls `DODGE_DISTANCE` over `DODGE_TIME` toward `r.lastDir` (last stick direction, not auto-chase) or facing, sets `r.inv` so no damage, cooldown `DODGE_COOLDOWN` (`r.dodgeWait`). Fights only, not travel, Stone, cloud or animal forms. Forms without painted rolls spin their sprite (`r.rolling`, shadow drawn once on the ground). Tuning: DODGE TUNING block.
- Up/down running: a second sheet adds `up0-3` (back view) and `down0-3` (front view), used when `r.heading` (set in `explore`, `hallWalk` and combat `step`) points more than `AWAKENING_VERTICAL` up or down. Those frames are not mirrored.
- To re-cut a new sheet (both sheets) use /mnt/project-files/wukong/awakening-preview/cut-frames.py (`main.jpg out.webp updown.jpg`; keeps warm pixels, drops the teal background, grey dust and shadows) and paste its JSON into `awakeFrames`.

## Basic and Heavy attacks (2026-12-19)
Hayden's request: young forms (Awakening, Infant) have just two attacks, from his Gemini combo sheet. Tuning in the ATTACK TUNING block at the top of app.js.
- Slot 0 is **Basic**: each tap continues a 4-hit combo (`r.combo`, `r.comboAt`, resets after `COMBO_RESET` s): claw swipe, cross slash, tail whip, leaping pounce (hit 4 knocks back). Power per hit `BASIC_COMBO_POWER`, recovery `BASIC_COMBO_DELAY` (Fighter camps keep 0.45 s).
- Slot 1 is **Heavy**: charged slam hitting every foe within `HEAVY_RADIUS` at `HEAVY_HIT_AT` s, power `HEAVY_POWER`, cooldown `HEAVY_COOLDOWN`; selection returns to Basic afterwards.
- Hook, Uppercut and Flurry (indexes 2-4) are retired (`retiredMove`), hidden but kept in the `moves` array so old loadouts and indexes stay valid. Awakening frames `m0-m3` and `heavy0-2` are in art/awakening.webp (cut with /tmp-style cut4.py from the sheet). tools/hud-test.js now taps Heavy instead of Cross.

## Gesture Combat Overhaul, 4-Diamond HUD, Auto-Trigger & Awakening Hit/Death Frames (2026-12-20)
Hayden's request: full gesture-driven combat controls, 4-diamond bottom-center HUD with top Focus diamonds, camp auto-trigger + soft arena lock + intentional Retreat, and painted Awakening (0 XP) Hit Reaction & Death/Defeat animations (built directly on `v38`, bumped to `sw.js` `v39`).
- **Gesture Combat (`app.js`, tuning in `DODGE & GESTURE COMBAT TUNING`)**:
  - **1-Tap anywhere in combat** -> **Basic Combo** (`triggerBasicTap`, cycles 4-hit combo `m0–m3`, auto-closes toward nearest enemy if out of reach, builds Focus diamonds `0–3` on hit, golden slash VFX).
  - **Press & Hold (`>= 0.20s`)** -> **Charge Heavy** (`r.charging` `0..1`, golden swirling foot aura rings + `"CHARGING HEAVY..."` / `"HEAVY READY!"` callout -> release calls `triggerHeavyRelease` for Heavy Slam with Focus diamond multiplier up to +66% and shield break).
  - **Tap & Drag (`>= 24` world units in any direction)** -> **Directional Dodge Roll** (`dodgeNow(dx, dy)`, cancels heavy charge immediately, full i-frames, golden directional swoosh trail + dust puff, `"DODGE!"` / `"PERFECT DODGE!"` + instant Focus diamond). Desktop keys: `Space`/`J` = Basic, `K` = Heavy, `Shift` = Dodge.
  - **Outside Combat (Exploration)**: All three moves (1-Tap Basic Combo, Hold-in-place Heavy Charge/Slam, and Quick-Flick or `Shift` Directional Dodge, plus sustained drag to walk) also work freely while exploring Flower-Fruit Mountain, while the 4-Diamond Combat HUD & Focus bar stay hidden until combat begins.
- **4-Diamond Combat HUD & Top Focus Bar (`game-hud.js`, `style.css`)**:
  - Top `#crown`: `#staffRow` (Staff HP Bar + Pause `❚❚`), `#focusPips` (3 golden diamonds `◆ ◆ ◆` in combat), centered `#location` pill, `#damage` pill, and non-blocking `#campBanner` (slides in on camp entry, auto-fades and hides immediately on exit).
  - Bottom-center `#diamondHud` (replaces 5-slot `#jadeRow` during active combat): **Top** = `Stone` (gold stone SVG + active/cooldown timer), **Left & Right** = `+ Equip` active skill slots (tap to cast/equip, long-press to swap when unlocked; save-compatible with `wukong25_loadout_v1` & `Fighter.locked`), **Bottom** = `Brew 2/2` (gold gourd SVG, live `brewLimit()` count & 8s cooldown via `drinkBrewNow()`).
- **Camp Auto-Trigger, Swirling Mountain Mist Barrier & Spacious Combat Camera (`app.js`, `peach-valley-addon.js`, `fighter.js`, `game-hud.js`, `style.css`)**:
  - Walking into a Peach Blossom Valley camp clearing (`PeachValley.checkEntry`) automatically wakes enemies, slides in the 4-Diamond HUD, and flashes `#campBanner` cleanly below `#damage` (no manual `"Raid"` button).
  - **Logical Dirt-Clearing Alignment (`getCampArena`)**: Every camp arena `(arenaX, arenaY, arenaR)` anchors directly to its camp's dirt clearing (`C1`: `(C1.x, C1.y, 278)`, `C2`: `(C2.x, C2.y, 298)`, `C3`: `(C3.x+12, C3.y+20, 268)`, `C4` boss: `(C4.x, C4.y+6, 356)`; Foothills Camps 1–3: `(o.x, o.y-4, 316)`, Camp 4 Red Ridge boss: `(o.x, o.y-4, 356)`; minimum radius `ARENA_MIN_R = 265`).
  - **Swirling Mountain Mist Barrier (`ArenaMist`)**: Replaces the old red ring with 2 pre-rendered painterly billowing slate-jade mountain cloud ring layers (60 FPS on iPhone) + 100% opaque outer mist wall (`>98%` of `arenaR`) + 100% transparent inner clearing (`0%–90%`) + warm amber-gold spirit-barrier rim (`90%–100%`) that pulses brighter where Wukong nears the boundary. Smoothly fades in over `0.35s` on combat start and expands/fades out over `0.55s` on camp victory or **Pause → Retreat** (`retreatFight()`).
  - **Spacious Combat Camera & Strict 92% Clamping**: Smoothly lerps camera to `(arenaX, arenaY)` and auto-zooms so the full arena fits comfortably between the top HUD and bottom 4-diamond buttons with mist visible on all four sides (with soft-follow panning on wide boss clearings). Clamps Wukong (walking, dodge, knockback) and all active camp enemies strictly inside `92%` (`ARENA_CLAMP_RATIO = 0.92`) of `arenaR`.
- **Awakening (0 XP) Hit Reaction & Death/Defeat Animations**:
  - `art/wukong-awake-hit.png` (`1024×256`, 4 keyframes: Hit Impact, Recoil Flinch, Knockback Skid, Combat Recovery) plays on `r.hitAnim` when taking non-lethal damage.
  - `art/wukong-awake-death.png` (`1024×256`, 4 keyframes: Hit Stagger, Falling Back, Ground Collapse, luminous golden Defeated / Retreat) plays on `r.dying` (`1.35s`) before transitioning to `Fighter.reset` / `roamDone` / `finish`.
- **Native In-Game Peach Blossom Valley & Southern Foothills Structures (`peach-valley-addon.js`, `fort-art.js`, `mountain-render.js`, `app.js`, `art/peach-valley-stronghold.png`, `art/biome-env-clean.png`)**:
  - Repainted all Peach Blossom Valley camp & landmark structures (`peach-valley-camps.png`, `peach-valley-landmarks.png`, `peach-valley-cast.png`, `peach-valley-stronghold.png`) halo-free with crisp dark-brown ink outlines, solid lush blossom canopies, dead-straight front-facing Stockade Gate & Wisteria Moon-Gate, octagonal Carved Stone Command Dais, and warm in-terrain earth contact washes across C1–C4.
  - Repainted Southern Foothills' 6 pasted-looking flora/structure tiles (`env_cherry`, `env_peach`, `env_terracewall`, `env_bamboofence`, `env_wisteriarock`, `env_jujube`) into `art/biome-env-clean.png` (removing Swiss-cheese cherry cutouts, floating dirt/lawn patches on stone stairs, and white fence/root skirts) and protected pink blossoms in `MountainRender.cutout`.
  - Attached Foothills Camp 3 (Timber Quarry) and Camp 4 (Red Ridge Stronghold) gates flush to their palisade walls.
- **Merged Bamboo Gorge Overhaul (`bamboo-gorge-addon.js`, `index.html`, `app.js`, `sw.js` `v44`)**:
  - Integrated ChatGPT's standalone `bamboo-gorge-addon.js` + all 11 Bamboo Gorge & Emerald Fang Cavern art assets (`art/bamboo-gorge-*.png/webp`, `art/cave_back.png`, `art/cave_fangs_overlay.png`) cleanly into `v43` (disjoint northwest map zone `x: 0..0.48, y: 0.39..0.66`, disjoint save flags `170–178`, zero overwrites to `v43` combat/HUD/Foothills/Peach Valley).
  - Wired all 4 Bamboo Gorge camps (`BC1–BC4`) directly into `v43`'s camp auto-trigger on entry, `ArenaMist` swirling storm shroud & spacious auto-zoom camera, strict 92% clamping, 4-Diamond Gesture Combat HUD, `brewLimit()`, and non-blocking camp entry banner.
- **Qi Veil Ignition / Dissolve Shockwave VFX & Video Mist Audio SFX (`app.js`, `bamboo-gorge-addon.js`, `fighter.js`, `art/sfx/veil-enter.m4a`, `art/sfx/veil-exit.m4a`, `sw.js` `v45`)**:
  - Added `spawnVeilIgniteRing` (golden-amber spirit-flame bloom ignition ring + rising sparks around the arena perimeter on combat entry), subtle rising golden Qi motes along the storm rim during active combat, and `spawnVeilDissolveRing` / `updateAndDrawVeilRings` (also exposed as `window.spawnVeilDissolveRing`: cubic ease-out expanding golden Qi shockwave ring `0.25 -> 1.15 × maxRadius` over `0.65s` with outer amber halo + crisp ivory-gold Qi rim pushing the storm shroud away on victory or Pause → Retreat).
  - Extracted peak-synced AAC audio clips from both reference videos into `art/sfx/veil-enter.m4a` (`2.40s`, mist roll-in + Qi flame ignition) and `art/sfx/veil-exit.m4a` (`3.25s`, Qi shockwave dissolve + mist clearing), played via a low-latency WebAudio engine inside `ArenaMist` with automatic iOS Safari gesture unlock, smooth fade-in/out gain envelopes, `<audio>` fallback, and offline precaching in `sw.js` (`v45`).
- **8-Frame Awakening Death & Soul Ascension + Ornate `DEFEATED` Screen Card & HUD QoL Pack (`app.js`, `style.css`, `index.html`, `profile-button-addon.js`, `today-feedback.js`, `art/wukong-awake-death.png`, `sw.js` `v46`)**:
  - Upgraded `art/wukong-awake-death.png` (`2048×256`, 8×1 RGBA strip) to Hayden's 8-frame *Awakening Death & Soul Ascension* sequence (F01 Hit Stagger → F08 Ascend & Dissolve, `2.15s` playback with rising golden spirit motes), transitioning cleanly into the full-screen ornate **`DEFEATED`** card (`Your spirit returns to the mountain shrine`, **`Rest at Shrine`** + **`Retry Camp`** wired across Peach Blossom Valley, Foothills, Bamboo Gorge, Story, and Roaming encounters; preview `#combat-death` & `#combat-defeated`).
  - Added smooth touch/pointer swipe-down-to-dismiss (`window.attachSwipeDown`) on **New Vow**, **Grace Scroll**, and **30-Day Calendar** sheets; removed stray browser focus blue bars on Satchel & dialogs; unified the deep jade-emerald & brushed-gold Home Screen theme across `#game` and all `<dialog>` modals; updated **Evolution** with live animated 5-stage models; moved **Habit Power** and **Ability Guide** into **Settings** and removed the `Forms`, `Equipment`, and `Ability guide` buttons from the `#game` tab; refined **Road to the Boss / Codex** UI; removed `Equipment` & `Settings` from **Profile** while keeping `Journey History` and adding a collapsible **Mountain Lore & Codex** archive; styled top-right `History` & `Settings` as jade-gold pill buttons; and ensured **Morning Vow** auto-refreshes reliably on every new day / iOS PWA resume.
- **Preview routes & offline cache**: `#combat-tap/charge/dodge/hit/death/defeated`, `#combat-ignite`, `#combat-dissolve`, `#valley-fight-C1..C4`, `#foothills-fight-1..4`, `#gorge`, `#gorge?view=BC1..BC4&fight=1`; `sw.js` bumped to `v46` caching all new Awakening, Peach Valley, Foothills, Bamboo Gorge, and Veil SFX assets.



## v47 · East Sea and the upper pool

Keep the v2 save, world-4 checkpoint and separate practice mode. Use the Whole mountain map to find Falls · Jade Seal. The pool and the separate Dragon Palace document share only the return trip and hero frames. See [Antigravity handoff](east-sea-notes.md) for implementation details, test commands and limitations.


## v48 · Crystal Palace interiors
The Dragon Palace side map uses painted stone on the north–south causeway and a carved landing at D1. Gates sit over straight sections. The D5 prompt opens the Grand Courtyard. Five reachable destinations have individual interactions and south exits. The room menu uses the existing Map button. Interior movement uses local coordinates while the East Sea player stays at D5. The two three-room atlases load on first entry and share the East Sea image lifecycle. No save schema change. See ANTIGRAVITY.md.


## v49 · Living East Sea
Apply over v48. SeaFloor in sea-floor.js streams high-detail floor art at each East Sea location. The reef and refraction layer cover the routes between sites. Room art uses one full-size WebP per room. The older v48 atlas files may stay on disk. They are no longer requested by the renderer or offline cache. Map movement, entrances, camera bounds, save data and story state are unchanged. The resource tracker releases textures and scratch canvases when the player surfaces. See ANTIGRAVITY.md for testing.

## v50 · East Sea depth
Apply over v49. The new sea-depth.webp is built from the existing sea artwork. Its original atlas regions retain their coordinates. The gate has separate front and rear plates plus independently pivoted pearl lanterns. Near-edge overlays restore foreground details while the player crosses a prop. Palace room fittings sort by the player's feet. Floor and room backgrounds, input, travel, interaction bounds, and persistent state remain unchanged. Two existing refraction passes are split across the world layers. On slow frames the renderer drops the lower pass and the fish shadows, retaining highlights across structures. See ANTIGRAVITY.md.

## Painted mob sheets and the Havoc boss (2026-12-22)
- 12 of Hayden's Gemini sheets were cut into even cells with one shared foot line (art/mob-*.webp), plus art/mob-props.webp (dart, peach pit, thorn net, poison pool, fire ring) and art/havoc-gale-slash.webp.
- mob-anim.js draws them; combat timing stays in fighter.js and app.js. Gorge scouts, trapper, brute, warden and shield guard keep their earlier attack sheet.
- Looks only (same health and attacks as before): DemonBrute at foothill stage 7, Warlord at stage 8, CrabGeneral in the bridge ambush, BriarStalker in quest 5, FrostSpirit and RavineGatekeeper in quest 10.
- havoc-boss.js replaces the King's single attack at foothill stage 10 and in quest 10. Fury starts at 60 s (was 45). Phase 2 hits can now be dodged; only Fury hits cannot.
- Melee danger zones are off at Hayden's request (DANGER_ZONES in app.js). Thrown and floor attacks keep their marker. For slingers and the shaman that marker is a flat ground shadow that darkens as the shot lands (shadow() in mob-animator.js), and the hit and burn areas are flattened to match (GROUND_FLAT).
- The base Havoc sheet (IDLE, CLEAVE, SLAM, HIT) was never supplied: Cleave uses the Backhand or Gale Slash row, Slam uses the Guillotine row, hits use the Stagger row.

## Journey atlas, new Map 1 painting, painted HUD (v56, 2026-12-22)
- atlas-map.js, hud-bars.js and art/hud are new. bird-map.js uses one 2048 px painting (art/foothills-map.jpg) for both tabs; mountain-map.jpg is gone.
- The painting is not the walking ground: 2048 px over a 26,833-unit world is about 13 units per pixel, so it would be a blur up close.
- hud-bars.js wraps gameHUD.frame. The numbers still come from game-hud.js, and the old CSS bars remain if the art fails to load.
- Merged with the mob sheets and Havoc boss build. tools/atlas-hud-test.js covers six phone sizes.

## Qi skills in the diamond slots (v57, 2026-12-22)
- Hayden asked to remove the three Qi buttons at the bottom left. Qi skills now equip into the left and right diamonds with arts and forms, and are saved in wukong25_loadout_v1. Both slots start empty.
- The fight waits while the picker is open (`gameHUD.picking`, checked in `frame`). In a camp fight an empty slot can be filled, but a filled one is locked until the fight ends.
- Keys Q, E and R still cast, but only equipped skills. The Qi bar glows only for equipped skills.

## Misty Ravine tutorial (v59, 2026-12-22)
Six beats on a separate map: walk out of the cave, scout and barricade, stone tablet (first Codex entry) and brute, bridge ambush with a spell to break, shrine vow that fills Qi, gatekeeper and exit to the Foothills. New saves only; anyone can replay it from the game menu. Fights reuse the camp combat through wrapped `Fighter` functions, so `fights` entries need a `spikes` list. The wolf has a real 4-frame strip; the bell-bearer, brute and gatekeeper use one pose tilted into four frames.

## Character Loadout sheet (2026-12-22, on v57)
- Portrait opens a rice-paper sheet with 8 slots and 5 tiers. Built from Hayden's painted sheets in tools/art-src/loadout-*.webp; the mockup is not in the game.
- Gear no longer equips itself. New tiers are attuned at a Camp Shrine. Old saves keep the strongest weapon and armour they had.
- Still recoloured game art: all pants, T1 shoulders, and Wukong's head, arms and tail. The armour shows on the sheet only, not on the walking hero.

## Map 1 matched to the painting (v60, 2026-12-22)
- Overlaying the painting showed the river, main road, falls and four foothill camps already matched. map-match.js adds what only the painting had: 5 streams, the south lake, 6 paths, 7 bridges, 11 hills and 34 numbered placeholder buildings.
- Streams are shallow and can be waded, so no route is cut. The lake is solid. `wild.inRiver` is the main river alone; `wild.inWater` includes streams and the lake.
- The first stream bends round camp 2, where the painting runs it through the camp. Some game paths (Bamboo Gorge and Peach Valley quest trails) are not in the painting and were kept.

## Loadout sheet restyle (2026-12-22, on v62)
- Matches Hayden's second mockup: his willow and mountain painting as the paper (tools/build-loadout-paper.py fits it), a handle, brush title, ink tiles, square tiers, red Attune / Equip button. Frames and buttons are drawn by tools/build-loadout-ui.js, not cut from the mockup. The dragon frame and painted round seals are out of the game; their sources stay in tools/art-src.
- Swipe down closes it by touch, mouse drag or trackpad. Fonts are in fonts/ (Open Font License).
- Unlocked tiers show their habit count, as in the mockup. Locked tiers keep the story clue with no numbers.

## Joined HUD and painted fight rings (v63, 2026-12-22)
- Health and Qi bars slide under the portrait ring and are shorter; the pause button lines up with them.
- Every fight with a mist arena uses Hayden's mist ring and Qi ring. Indoor duels (`run.hall`) never had an arena and still don't.

## Five painted forms (v65, 2026-12-22, on v64)
- Hayden's five 4x4 sheets (idle, run, attack, hit) replace every older Wukong look. tools/cut-forms.py cuts them, lines up the feet and writes art/form-*.webp and art/portrait-*.webp; paste its table into wukong-forms.js. His source sheets are not in the zip (29 MB); they are in the project files under wukong/forms/art-src.
- Made in code because no art exists: dodge dash, defeat with the rising spirit, stone statue and decoy (grey copy of the standing pose), Qi casts (attack frames). There are no up or down running frames, so he runs side-on in every direction.
- Left out on purpose: Monkey King idle0 and run2 (no cape) and run3 (no staff).
- Clothes and staffs are part of the paintings, so equipped weapons no longer show on the walking hero. Their stats still count.
- Fixed: a Heavy attack by Disciple, Warrior or Monkey King never landed and blocked Basic until a dodge. `landPunch` now runs for every form. Basic also ignored taps when the enemy was just out of reach.
- No longer used: wukong-sprites.js, art/0.gif to 4.gif, awakening.webp, wukong-awake-*.png, wukong_master/emotes/vow.png. Deleted in v66.

## Awakening's full animations and Subhuti's move (v66, 2026-12-22, on v65)
- Awakening uses Hayden's three new sheets: standing, walking in eight directions, a fighting crouch, punches, heavy, dodge run, hit and a painted defeat that turns to ash. `LAYOUT` in tools/cut-forms.py names the frames; run it with `awakening=walk.png+fight.png+diagonal.png`.
- Two climbing frames (`climb0`, `climb1`) are cut and in the art file, but nothing in the game is climbed yet.
- wukong-forms.js: a form gets front and back walking (`up0`, `down0`), diagonals (`upleft0` and the rest), the crouch (`ready0`), punches (`jab1`) or a painted defeat (`fall3`) as soon as its table has those frames. The other four forms keep their v65 paintings (Hayden's choice).
- Subhuti is on Mount Lingtai only. He used to stand by every goal on the first map. Elder Gibbon in the monkey village now gives the one-time blessing (`talkElder`, `bless`) and the "how do I grow stronger" talk. Old saves that sit at quest 6 on the mountain still find him there, or they would be stuck.
- The zone "Subhuti Pine Terrace" is now "Pine Terrace".
- Speed, measured on a computer without a graphics card: a fight frame went from about 43 to 26 ms, painting a piece of new ground from about 68 to 50 ms.
  - `storm()` in ArenaMist paints the soft clouds and mist ring small, every 3rd frame. They were three quarters of a fight frame.
  - Streams are found by plain distance (`onStream` in map-match.js) and trees near new ground are laid out ahead of time (`warm`).
  - `SHARPNESS` at the top of app.js: the canvas is drawn at 2 pixels per point at most (it was 3 on newer iPhones) and drops to 1.6, then 1.25, if the game can't keep up (`autoSharp`). Off in automated tests unless the address has `?autosharp`.
- Removed: every old Wukong picture and wukong-sprites.js. They are still in the v65 zip.

## Headband on the Today card (v67, 2026-12-22)
- Replaces the Cultivated / Steady / Rusty aura. The ids `cultivated`, `neutral`, `rusty` stay; `band` is loose, rest, snug, easing or tight. No save changes: missed days are counted from `db.days`.
- A vow today = loose (+25% attack, 15% less damage). 1 missed day = snug, no penalty. 2, 3-4, 5+ missed = +30, +40, +50% damage taken. After a tight band the first vow ends the penalty (easing) and finishing the day brings the bonus back. Grace and rest days are skipped. New players start at rest.
- Before v67 `Fighter.rank` replaced the daily aura in camp fights, so missed days did nothing there. It now uses the headband; 100 Habit XP still pierces armour and staggers. `headband()` covers level 2 onwards.
- Only Awakening has home poses. Vows moved right under Wukong and the Morning Vow banner was removed (Hayden approved both).

## Calendar records, map names, cleaner ravine (v68, 2026-12-23)
- The start and pause card fills the screen down to the bottom (`CARD_GAP`, `CARD_MAX` in game-hud.js) and the controls text under it is hidden (Hayden).
- The path in Misty Ravine fades into the rock (`EDGE`), no outline. Place names on the whole mountain are small (`NAME_SIZE` in bird-map.js).
- 30-day scroll: today and past days are buttons that open that day's record (vows kept, XP, copper, sleep, food). View only. After day 30 the older scrolls can be browsed. Missed vows are not listed, because the save only keeps what was done.
- Mountain map: names replace the numbers 1 to 4 and the codes B1-5, BC1-4, C1-4. Under 320 px wide the map shows only the main names. Red dots are enemy camps.
- Ability slots on the map screen sit in one row with Close.
- Misty Ravine: the pale blue lip along the walls is gone. The root wall piece (two cut-off trunks) is no longer placed. `seatRock` only puts a wall piece where its foot meets the floor and rock rises behind it.
- The jade mist ring at shrines is drawn at Wukong's feet (`FEET` in loadout-sheet.js).
- Start screen: the card names only the next goal, and its text starts below Wukong. Its drawing has its own clock (`frame.idle`); before, phones running at full speed often did not draw him at all.

## Lit cliffs in Misty Ravine (v69, 2026-12-23)
- The dark rock fill is gone. Painted cliffs stand along both sides of the path, with moss, trees and bushes on top (Google Flow art, cut by tools/cut-ravine-cliffs.py). `seatRock` and the jutting wall pieces are gone.
- `findRim` traces the floor's edge once; `cliffs` lays the rock along it in thin slices. On the near side only the mossy lip shows. Walls drop away beside the river. The walkable area did not change.

## Sunken water, straight bridges, village folk (v70, 2026-12-23)
- River, falls stream, 5 streams and the lake lie below the ground (sunken-water.js): `lay` samples every bank once, `paint` puts art/river-bank.webp down the far side in thin slices and hangs grass over the near side. Numbers are at the top of the file. The river's edge now blocks Wukong at `SunkWater.block`; streams can still be waded. The wall sinks away at stepping stones and near the falls.
- Every bridge is set square across its water (`square`) and side paths bend to meet it (`join`, `link`, `northBank`). Art: bamboo for the west bridge, timber for the rest, stone steps in place of the grey ramps (art/river-bridges.webp). The code-drawn bridges remain only until the picture loads.
- Raft landing, dock and reeds are measured from the river's middle, so they stay on the bank.
- Elder Gibbon and Old Fisher have bodies (`folkBody` in app.js, art/village-folk.webp: still, blink, talk, pleased).
- Google Flow art cut by tools/cut-river-art.py. New test: tools/bridge-test.js. Failing before and after this change alike: area, foothills, npc, camp, discovery, fighter, fort-art, mobile, mountain-render, replay and rescue tests.

## Straight dock at the River Hamlet (v71, 2026-12-23)
- Hayden: the old dock was slanted and cut off. A straight one now runs on from the yard over the water (the stone steps are gone, Hayden), with a moored boat (`SunkWater.dock`, `DOCK` in bamboo-gorge-addon.js, art/river-dock.webp). Wukong can walk out on it (`wild.dock`).
- The Courtyard patrol stood in the river; it now walks the grass west of the hamlet.
- Hayden: no floating place names or "Cleared" tags on the walking map (`PLACE_NAMES` at the top of app.js, `placeLabel`). People's names, action hints and the big map keep theirs.
- The two dock lamps are a mirrored pair, level with each other, lanterns facing in over the planks.
- The river path ran along the yard's edge and its round mossy end lay over the earth. It now comes in from the side and opens into the yard (`YARD`, `yardPatch` in bamboo-gorge-addon.js; `northBank`).
- The jade chest (id 120) stands clear of the market stall, and no bamboo grows on the river rocks by the hamlet.
- Yard earth no longer spills over the river rocks: `SunkWater.ashore` clips it at the edge of the bank.

## Joined-up roads and dry rocks (v72, 2026-12-23)
- Hayden picked seven clear mistakes from the open-world review; five more (stairs on flat ground, snow and basin road edges, oval yards, tree rows, empty stretches) are not done.
- Roads (map-match.js): `crossings` puts a bridge wherever a road meets a stream, so `BRIDGES` only lists the first stream bridge and the river ones. The three bridges with no road are gone. `southBank` joins the west bridge, net bridge and hamlet bridge to the main road. `merge` turns two roads running side by side into one (`MERGE`); roads in `KEEP` are never moved.
- One small stream now stays south of the Blossom Pavilion road, and the south road loops back to the main road instead of ending in a spring.
- Boulders lost the painted water ring (art/biome-env-clean.png). Hills take turns between three rock groups (`ROCKS`).
- Labels wider than the screen break on to a second line (`labelLines` in app.js). Peach Valley fight titles no longer show C1 to C4.
- New test: tools/road-test.js. Failing before and after alike: area, foothills, npc, camp, discovery, fighter, fort-art, mountain, mountain-render and rescue tests.

## Hayden's notes on the v72 picture (v73, 2026-12-23)
- Trees keep `BANK_ROOM` (app.js) clear of any stone bank; `SunkWater.bankGap` gives the distance to the nearest one.
- `align` (map-match.js) runs each road straight over the middle of its bridge and rounds the corners after it. `seat` turns the two main-road bridges a touch to match the road.
- New painted rocks: art/rocks.webp, cut by tools/cut-river-art.py rocks. `rockLooks` (app.js) swaps the old boulder, granite and cliff pictures for them everywhere; snow rocks are unchanged. `ROCKS` lists the hill groups.
- Trees and rocks fade to `PROP_FADE` (top of app.js) while Wukong is behind them. Camp, Peach Valley and gorge pieces already had their own fade.
- mountain-render and camp tests fail the same way as in v72.

## Natural woods and open ground (v74, 2026-12-23)
- Hayden asked for the tree rows and empty stretches (9 and 10 of the open-world review) and new art for the hill pines.
- art/woods.webp: pines, snowy pines, willows, undergrowth, cut by tools/cut-river-art.py woods. `rockLooks` swaps old tree names for them; `WOOD_MIX` (app.js) mixes shapes and sizes in the woods. Snowy trees only grow on snowy ground.
- `woodTree` gathers trees into clumps (`WOODS`, `CLUMP_SIZE` at the top of app.js): big in the middle, young at the edge.
- `scene` puts small groups (bush, log, stump, rocks, a lone tree) on open ground (`SCENE_CELL`, `SCENE_CHANCE`). Near roads they never block the way. Areas of 400 x 600 with nothing standing in them went from 14.5% of the map to 1.5%, mostly the lake and falls.
- `paintMountainTerraces` draws soft, broken folds instead of beaded green and white strings.
- `linesNear` looks up roads by map square: laying out new ground takes about half the time it did in v73.

## Mountain ledge and lookout, one preview spot (2026-12-23)
- Hayden asked how else to show that the road climbs a mountain, and said yes to one ledge plus one lookout as a preview, between the river footbridge and Bamboo Gorge (x 6560 to 9170, y about 15600).
- mountain-ledges.js: cliff face from art/ledge.webp (tools/cut-river-art.py ledge), stairs where the road crosses it, a side path to a stone lookout, and a valley whose floor moves slower than the ground (`PARALLAX`). Hooks in app.js: after `MapMatch.setup`, in `solid`, `layoutTile`, `render` and `walkView`.
- Lookout and valley floor are painted: art/lookout.webp and art/valley.webp (Flow at 1K; 2K was capped).
- `paintMountainTerraces`: folds now thin out at every end instead of stopping square at roads, the snow line or a tile edge.

## Music and breeze (2026-12-23)
- Two recordings from Hayden (originals in the project files, wukong/music/), raised about 20 dB because they were very quiet, and cut into gapless loops of 23.5 and 20.5 seconds with tools/cut-music.py.
- music.js plays them on the first map only: quieter in fights, off when paused or in the background, breeze stronger near the lookout. Starts after the first tap (phone rule). `localStorage.wukongMusic`, not in the save.

## Ledges at every climb (2026-12-23)
- Hayden: "Good, build the other ledges". mountain-ledges.js now holds a list (`LEDGES`): gorge (unchanged), foothills, basin (two stairs), pine, ravine (snow) and summit (snow, second lookout). Cliffs bend to face the main road (`TURN`); four of the five old flat stairs (`w.stairs`) make way.
- Snow art: ledge-snow, lookout-snow (made from the lookout in tools/cut-river-art.py) and valley-snow.
- The upper cliff now melts into the lower one under a lookout (there was a hard line), and cliff feet thin out into the ground.
- Hayden drew on the snow stairs: every staircase now sits square to its cliff and the drawn road curves into it (`bend`, `wild.mainLine`). Quests still use the straight main road.
- Follow quest walks in straight lines, so `MountainLedge.around` sends it to the best stairs or round an end. The river check in `explore` looks every 40 units; it used 24 points however long the walk was and could miss the river.

## One mountain in rings, and speed (2026-12-23)
- Hayden drew rings round the waterfall, each one higher, with the snow as the summit. The cliffs in `LEDGES` now curve (`way`), and extra passes (`PASSES`) keep side roads joined.
- mountain-borders.js: snow, pine and gorge floors end at those cliffs, or wander softly where there is none, in place of ovals.
- Lake pattern broken up (`calm` in sunken-water.js). Rocks in the snow wear snow (art/rocks-snow.webp, `rockLook`), roadside ones too.
- Speed: the lookouts froze the game for about 3 seconds on arrival (a canvas filter on every cliff slice). The lookout is now one picture, built a strip per frame from far away (`build`).
- Speed: ground tiles only draw roads near them (`roadsHere`), and the next tile is painted in steps over several frames (`paintTile`, `tileStep`, TILE_MS, TILE_AHEAD). A tile needed sooner is finished on the spot. Bamboo Gorge uses the same terrain function now; it used to paint whole rows at once.
- Same 2,300-frame walk, on a computer without a graphics chip: frames over 33 ms went from 75 to 17. Not measured on an iPhone.

## Smoother gorge and snow, v78 (2026-12-23)
- Hayden, on v77: "some stuttering as i walk through gorge and snowo".
- Flakes and petals are small pictures (`dot`), not shapes. On big screens clouds, mist and sky tint go on together from a sheet 4 times smaller (`VEIL`, mountain-render.js).
- `paintTrail` is painted in steps too, and each step is really drawn (`touch`). The lookout build does the same.
- Pictures unpack in the background (`unpack`), and new trees and props are cut out one a frame before they are needed (`cutAhead`). More tiles are kept on wide screens.
- Computer without a graphics chip, Mac size: snow frame 66 to 51 ms, worst 121 to 69; gorge worst 102 to 68. Phone size: gorge hitches 11 to 3, snow about the same.

## v82: smaller game, erase button (2026-12-23)
- All PNG and JPG art is now WebP at the same pixel size (tools/shrink-art.py): 44 MB to 11.5 MB. Icons stay PNG.
- Removed: previews/, tools/snaps/, overview.jpg and pictures no code loads (legacy-gorge, east-sea, palace-court, palace-wings, biome-env, ravine-walls, shrine-burner). They are still in the GitHub history. The offline list went from 71 MB to 42 MB.
- Profile > Erase all progress (`askErase`, `confirmErase`, `eraseAll` in profile-button-addon.js): backup offer, second confirm, then a fresh start. Music and frame rate settings stay.
- The gold camp road is no longer drawn on the whole mountain map, only on Foothill camps, where the arrows show the way.

## v83: Havoc's spell on the bridges (2026-12-23)
- Hayden's idea: the Demon King of Havoc seals the river, so everything north of it (Bamboo Gorge included) opens with the story. bridge-seal.js closes the five river bridges on a new save. All four foothill camps crack the seal (`Fighter.ready`), launching the raft breaks it (`db.fighter.built` or id 112). `db.bridges` is then saved as true.
- Saves already past the raft, on the north bank, or with a lit northern shrine open at once. Practice, replay and test links are never sealed.
- Art: art/bridge-seal.webp, made from the arena rings and the dragon seal by tools/cut-bridge-seal.py. Test: tools/seal-test.js.

## v83: the story of Map 1 (2026-12-23)
- Hayden asked for mini cutscenes in the style of a Game Boy Advance game. story-scenes.js plays nine talks on the real map with a pop-up portrait and a text box, and his four scroll films (birth, first visits to Peach Blossom Valley and Bamboo Gorge, and the raid when Wukong leaves Subhuti). Each plays once and is kept in `db.scenes`.
- Three scenes play in the middle of a Havoc fight (`here:true` in `SCENES`): `ridgerage` and `rage` before his phase 2, `fall` when he is on both knees in the north. The fight freezes, nobody leaves the ring, and `backToFight` carries on from the same moment. havoc-boss.js calls `StoryScenes.fight(id,r,f)`; each plays once. See them alone with `#scene-rage` and `#scene-fall`.
- Scenes that hold up a quest use `must`: the quest still goes on if the player leaves halfway.
- Launching the raft no longer ends chapter 1 (Hayden: "Carry on to quest 3"). `Fighter.launch` gives a camps-only save a mountain save at quest 2 with the materials, then `buildRaftComplete` moves it to quest 3. Saves that already finished chapter 1 stay finished.
- He is "Stone Monkey" in the text box until Subhuti names him in quest 6.
## v83: the two Havoc fights play differently (2026-12-23)
- Red Ridge is unchanged. Quest 10 has its own attacks in havoc-boss.js: black wind (vanishes, the smoke follows you, swings from behind), blade throw (out and back, +50% damage while his hands are empty), three gales, and chained attacks below half health with a longer rest after.
- Hair Clones or a new Stone Decoy catch the thrown blade and send it back: 5% of his health and a stagger.
- `HavocBoss.seen` hides him, his bar and his label while he is wind. New file art/havoc-blade.webp (fallback drawing if missing).
- New art from Hayden's Google Flow (approved 2026-12-23), art/mob-havoc-fall.webp: throw, bare hands and catch, hurt, dying. The green smoke in the last painted frame is not used.
- He now has a defeat: about 1.6 s at Red Ridge (ends on one knee, because he returns) and 3.2 s in the north (falls flat, sword beside him). Nobody can hit or be hit by him then, and `waveDone` waits for it. The `freed` and `troop` scenes start from those same poses.
- New painted faces from Hayden's Google Flow (2026-12-23): Little Monkey (`kid_happy`, `kid_scared`, `kid`), Monkey Scout (`scout`, `scout_sad`, `scout_urgent`) and Subhuti (`subhuti`, `subhuti_stern`, `subhuti_bye`) in art/story-faces.webp; boxes are in `FACES`. Name tags over village folk are hidden during a scene.
## Guiding wind in place of Follow quest (2026-12-23, test copy, not live)
- Hayden: Follow quest holds the player's hand too much. The button is now Guiding wind, beside Map: petals (flakes in the snow) blow along the way to the quest for 5 seconds. It never walks Wukong. The cave hall has it too, and Guide closer in the search for the children is gone.
- `routeAim` and `slideStep` were moved out of `explore`, unchanged. An unseen scout uses them once per tap, so the wind takes stairs and bridges. A dead end that also trapped Follow quest beside the waterfall gets a search round it (`detour`).
- `travel.auto` still exists for the Foothills guide, Peach Valley guide and the tests. The Misty Ravine still has Follow path.
- Follow quest walked at 600, Wukong walks at 210, so quests now take about three times as long to reach.

## New player opening, first-time tips and the Wukong Wei font (2026-12-23, on v84, goes with the Guiding wind)
- onboarding.js rewritten: the five-page manual became three screens (the hook, pick 3 of 6 habits, tick one and see +25% attack), then straight into the game. The picks become the player's real habits, each with a pillar. Only a save with the untouched starter habits and no progress is written to; everyone else sees a demo.
- first-tips.js: one tip each for the Guiding wind, Brew, Satchel, Loadout and Grace Scrolls, shown once and kept in the optional save field `db.tips`. Older saves only get the Guiding wind tip.
- Hayden: "make it minimalist and clean", then "custom make the font like some northern chinese type shit" and "nah i want a jade theme" (after a rice paper version). Look: polished jade stone, ivory letters, pale jade buttons. Font: tools/build-wei-font.py, after Northern Wei stone carving. Background: a jade carving of northern peaks and the Great Wall from his Google Flow, picked by him, cut by tools/cut-opening-jade.py.
- New players start with 3 habits instead of 5, so they earn XP more slowly until they add more.

## Mini game links and faster tests (v93, 2026-12-24)
#minigames opens a list of the five village games in a quest replay; #minigames-fish and so on open one. Tests for story, wind, loadout and quest draw fewer frames (tools/fast.js).

## Four village games harder (v94, 2026-12-24)
Tiles, peach dodge, camp race and sparring made harder on request; fishing untouched. All numbers in GAME TUNING (village-games.js). Tricksters swap twice, some bad fruit is thrown where he is running, scouts creep in and shrug off a light punch late in their warning.

## A clear start on Map 1 (v95, 2026-12-24)
Hayden: "after the cut scene you kinda just get placed randomly at the start. we get told to go red ridge but we dont know what direction that is". The opening scene (`seal`) now happens at the starting spot; the view flies to the sealed bridge and to the first camp and back (`fly` steps). The elder names Smoldering Foothill, west. Havoc walks off down the west road. opening-trail.js: footprints, toys, a burnt cart, a cold campfire, smoke over the camp, the first gust for free, the map cleared along the road. All gone after camp 1. No guide, arrow or marker, on purpose. #start plays it unsaved: replays can now hold the four camps, and `Fighter.checkpoint` does nothing in a replay.

## Combat fixes: retreat, combo, dodge flash, free Sunder (2026-12-24, on v95)
- The dodge flash went from 70% cover to 11% with a faint edge: Hayden found it too obvious and asked for a subtle tell.
- Retreat from a foothill camp or patrol showed DEFEAT and gave full health at a shrine. Now he stands on the road outside with the health he had; the camp starts over and used brews stay used. Closing the game mid-fight does the same.
- Disciple, Warrior and Monkey King have the four-hit combo (hit 3 reaches everyone close, hit 4 is the big one and knocks back). Damage per second measured within 2% of v95.
- An enemy lights up jade for exactly the moment a roll counts as perfect. Gold was tried first and got lost on the sand. Havoc's gales and thrown blade now count only when they are about to hit, not for their whole flight.
- One free Sunder Slam in the first camp, put into an empty slot.

## Mount Lingtai redesigned (v98, 2026-12-24)
Hayden: "can you do a complete redesign of lingtai mountain", areas 1 and 3 bigger. New painted map (Gemini art through Flow): forest path, stone bridge, Moon Gate, training yard with a ring, teaching hall, back gate, moon shrine on the summit, cloud ledge.
- Quest 6 is the name, then a bare-handed fight with the top pupil. Quest 7 is the riddle: three taps = third watch (water clock), hands behind the back = back gate, then the word for heart from a curved stone and three round ones. A wrong answer means sweeping the yard; the cook hints after three. Quest 8 is the walk at night past sleepers and a lantern, then the lesson and the pine tree.
- From the novel: the woodcutter, the hidden school, three taps, the back door at the third watch, the pine tree. Invented: the fight, the moon shrine, the pond, the ledge.
- Lingtai saves made before this start at the quest's own place on the new map. The first map's ground is freed while he is on Lingtai.

## The way home from Lingtai (v99, 2026-12-24)
Hayden played the #lingtai link: the scenes after it never came and he stood on the northern ridge. Quest replays kept all self-starting scenes silent; story replays now play them with their own list. On every save he now lands in the burnt village beside the scout, not up the north road.

## v102 (2026-12-24): the Dragon Palace on the first map
- Quests 11 to 13 after Havoc and the wolf: dive under the falls, beat the Crab General, try three weapons, shrink the iron pillar, beat the sea serpent, armour from four dragon kings, home on the current. Map, rooms and wolf companion: dragon-sea.js; quests and scenes: palace-quests.js; fights: sea-fights.js. From the novel, chapter 3; the two fights, the serpent, the wolf and the layout are invented.
- The old East Sea page (dragon_palace.html) is no longer linked. Its six painted rooms are used again. `db.palace` is new; saves without it work.
- Agreed order of the later maps: 2 the Underworld, 3 Heaven. Not built. Map 2 in the game is still the old one, which tells the palace story a second time.
- Fixed on the way: with the wolf beaten, the Guiding wind went round in circles east of the snow camp.

## v105 (2026-12-24): the staff out of his ear
Hayden: "animate all wukongs now withe staff coming out of his ear and gettig big". All five forms draw the iron staff at the start of a fight (1.1 s, a tap skips it) and fight with it: four different basic hits (thrust, sweep, whirl, smash), heavy, hurt, Qi casts, tired, beaten. It is the palace pillar (black iron, gold ends), so he owns it from quest 13 on (`db.palace.step` 5) and punches before that and in replays. On the map he walks bare-handed ("Staff in fights only"). While he runs in a fight it hangs across his back, drawn over the older running pictures. Damage, reach and timing are unchanged.
The growing staff is a loose picture stretched in code; every other pose is painted whole (Flow, two sheets of twelve per form). tools/cut-staff.py sizes each form to its older frames and matches light and colour; the Warrior's second tail is cut away there.
Hayden on the first version: "smooter". The hits now have twelve in-between pictures per form, painted with EMPTY fists (`sw1` to `sw4`, `sm1` to `sm4`; `coil` and `half` hold the staff level). The game draws the staff itself, so it turns in one unbroken arc and the picture follows the angle (`SLASH`, `SMASH`, `WHIRL`, `THRUST` in staff-moves.js). The two youngest forms play the end of a hit after the punch itself is over (`YOUNG`); a new hit, a step or a dodge cuts it short.

## v106 (2026-12-24): carrying the staff on the map
Hayden asked whether the player could run around with the staff outside fights. Settings has a "Carry the staff" switch, off by default and only there once he owns the staff (quest 13). Walking and standing he holds it in his right hand; running, his hand is low at his hip and the staff slants across his back from his left shoulder to his right knee, as in Hayden's own drawing on a screenshot. (A first version with his fist up at the shoulder was dropped.) A fight then starts with the staff already in his hand. No new art: where the running hand swings up in front of him, the low arm of a neighbouring picture is laid over it while drawing. The first form has its own slant from the side, over his front leg, also from Hayden's drawing.
After Hayden's marks on the smallest form: running away on the slant the staff goes past his elbow, through his fist and across his hip (`RUN_SLANT`), and `grasp` lays his hand from the painted fighting pictures over the staff for every form seen from the front or behind, because the running fists are painted empty. (Fingers drawn in code looked wrong to Hayden.)
- Which side of the hand shows while he runs: palm side toward the viewer, the back of his hand from behind. The ten hands were painted in Google Flow (tools/art-src/staff-hands.webp) and are cut and colour matched by tools/cut-staff-hands.py (`GUARD`, `SKIN`). All five forms. From behind, the row of knuckles follows the staff on all five (`GRASP.behind`, `slide`), and his wrist is drawn over the hand's top edge (`WRIST`, `lean`). Hayden approved the front view as it is. The gap between thumb and finger is painted over in the cutter (`GAP`), so the staff sits in the middle of the closed hand.

## Wild animals on Map 1 (v107, 2026-12-25, with the new start camp)
Hayden: "what if we add small life in the empty forest areas?", then the bamboo area too. Six painted animals (Google Flow, one sheet of twelve poses each) that react to Wukong, in wildlife.js. They look up when he comes near, let him walk close and bolt when he runs; deer jump streams, the panda rolls away, some monkeys drop a peach (+10 HP). They replace the old code-drawn birds and the single-picture animals that slid off beside the roads (`trailBird`, the `fauna` sites); butterflies, fish and the three story peaches stayed.
- Fixed on the way (older bug): bamboo first drawn before the gorge paintings had loaded kept the old pale look (`o.look`) for good. `bambooVariant` now drops it.

## Playtest fixes (v108, 2026-12-25)
Hayden had Antigravity playtest v106 (25 points) and chose "Fix all the real ones". Early fights were left as hard as they are.
- Quest 1 directions now say west, then north. Old Fisher has no patrol within reach (`GIVER_ROOM`) and stays after the quest is taken (`STAYS`, `drawGiver` in app.js).
- Bosses have a long health bar at the top (`bossBar` in game-hud.js). Sunder Slam cracks have no dark outline. The skill picker says what each skill does.
- The Crab General is solid. Dragon Palace pause and map show the right quest and home label. The palace path runs out under sand and the snow loading picture lost its patch (tools/soften-edges.py, run once on the v107 files, not again).
- Smaller: plurals (`many`), one name for the next form, the headband ribbon fits, the top pupil no longer stands in the tree, no codes on the old replay map, no Pause button while paused, bare fists left out of the satchel, bell fight guards start clear of racks and tents.

## Second playtest report (v111, 2026-12-25)
Antigravity tested v108; seven of its eight bugs were real and Hayden chose "Fix all the real ones".
- The Crab General is now solid as wide as his claws (`crab` in dragon-sea.js) and stops Wukong in front of him; the v108 shape was too small. The Coral Gate wall starts behind the pillars and its outer ends fade into the water (`wallEnd`).
- Quest 2: the log and the first reeds moved onto the grass south-east of the side stream. Old Fisher stays after a reload (`checkpoint.giver`, optional; old saves work).
- Misty Ravine footbridge: the painting sits 26 lower so he walks on the deck, and the near railing is drawn over him (`RAIL`).
- Long pinned names fit. Loading pictures continue mirrored above and below on tall phones. While he can walk, `explore` keeps the Guiding wind button switched on (the report saw it off; never reproduced).

## Yellow Springs enemies move
Four enemies with 12 main and 12 in-between painted poses each (Flow), walks made in code from one painted leg, rope and chain drawn in code. New underworld-mobs.js, link #underworld-mobs. Movement only: no damage, no quest.

## Underworld floor repainted
The old floor was Map 1's lawn turned grey, with blurred road edges. Now: cracked ash, trodden dust, a carved stone court at the Ghost Gate, and litter (dry mud, stones, dead grass, roots, petals). Roads and yards share one crisp edge through `PaintedGround.shape`, which now keeps its own numbers while a tile is painted in steps. The ash and roads are on the whole Underworld map, only the court is Yellow Springs' own.

## Satchel that guides (2026-12-25)
Hayden: "right now its kinda random, it doesnt really give you guidance with what you can pick up", and items at 0 should lose their icon. The satchel now has Needed now (what the quest or an accepted job wants and where), In your bag, and text lists for Still to find, Get more (buying) and Next gear. Quest things can be pinned before they are found. Raft parts leave the bag once the raft is built. Inspect is gone, its words show straight away.
- On the map: a twinkle on pickups close by, a "+1" card, and two one-time tips (`pickup`, `shop` in first-tips.js). The golden peach hidden behind a village house moved in front of it.
- Reeds and timber are only for saves from before the camps; new players get the raft parts from the four camps.

## Fight buttons, place name and tips match (v127, 2026-12-25)
Feedback from Antigravity, passed on by Hayden. The last dark green pieces of the HUD now match the bamboo and stamps, places and sizes as before: the four fight buttons are bamboo slabs (red while the skill is on, grey while it can't be used), the place name, damage chip, tips, quest card, skill picker and camp banner are paper with ink, the ! over people is a red seal and map labels are paper slips. Rules at the end of game-buttons.css, picture from `slab` in tools/make-game-buttons.py. The talk and battle cards are not changed.
Ability symbols: Hayden asked for calligraphy style drawings, so all 14 (and the plus) are brush drawings from Google Flow, also in the skill picker and the Road to the Boss page. While an ability rests its picture stays and the word shows the seconds. In animal form the two buttons show that animal (they used to show the move's name twice).

## Third playtest report (v128, 2026-12-25)
- Hayden kept camp 4 hard but wants the player told: under `HAVOC_HABITS` (12) habits a card stops him at Red Ridge (`Fighter.warn`, once a day after "Fight anyway", `db.havocTold`); the defeat card and the Logbook say it too. 12 comes from a simulated player: at 3 habits he never won, at 9 only with near-perfect dodging, at 12 mostly.
- Subhuti stood at the Timber Quarry gate because `guidePoint` read the camp stage as the quest number.
- The Crab General was only solid in a flat strip and `slideStep` steered round him: `DragonSea.guarded` now stops Wukong dead from every side. Test him from all four sides.
- `dropTouches` lets go of held fingers on pause (Resume ignored the first tap). Retrying a fight resets brews and Qi in the test links too. Logbook: quest 1 in So far, distance to the camps. Map: names for the three shrines he can travel to.
- Every dark box with gold lines over the game (warning, defeat, talks, quest offers, rewards, pause, village games) is now the paper sheet of menus.css with bamboo buttons and one red plaque (Hayden: "the box design we dont want").


## Horse-Face (v130)
Ox-Head's partner, drawn by Hayden (head) and finished in Flow. One sheet of 12 poses (art-src/mob-horse.jpg), cut by tools/cut-underworld-mobs.py; `trot` makes his eight walking steps with bending knees. Moves in underworld-mobs.js: notice, stab, slam (a low sweep), charge (a leap), hit, fall.
His fight: on the road at 1262, 1489, between the gate patrol (moved east to 1338) and Ox-Head. Spear, low sweep, leap; from half health faster, three jabs, three leaps. A missed leap leaves his spear stuck (OPEN damage). Link #underworld-horse.

## Tutorial in the Home Screen look (v129, 2026-12-25)
- Hayden: "Tutorial screen needs changing too". The three opening screens leave the jade: the Home Screen painting, ink titles, habits on the bamboo scroll with a red seal, the red plaque button. Words and steps are the same. Misty Ravine's lesson card is paper with the game's own text font. art/opening-jade.webp is no longer used or cached.
- ravine-test part 3 opens "More ways to play" first; the replay button moved there in v118.
- Hayden: "Previously the tutorial pictures was blurry". Wukong's drawings there were 420 and 360 px stretched to about 1000 on a phone; tools/sharp-wukong.py makes bigger copies with tight lines. The four grown forms use the paintings they were drawn after (tools/art-src/form-*.webp), because the 420 px portraits are soft even at their own size.
- A picked habit gets a brush tick (Hayden: "Like a calligraphy tick Chinese writing art"); the red seal is only for a habit that is done.

## Body, Mind and Spirit in brush ink (v131, 2026-12-26)
- Hayden: "The mind body spirit logos need to be redesigned". The armour, staff and gourd pictures are now the characters 身, 心 and 神 in brush ink, on the vows, in Stat Pillars and in New vow: art/pillar-*.webp from tools/make-pillar-ink.py. The old art/vow-body, -mind and -spirit are no longer used.

## The Warrant and The Ghost Gate (2026-12-26)
Quests 1 and 2 of the Underworld, in underworld-quests.js. The two Summoners drag Wukong along on a rope, Pull! tears it, both fight him, he finds the warrant. Then the road past the patrol and Horse-Face to Ox-Head, and the gate with its new doors opens. Horse-Face got a talk face (art/horse-face.webp, cut from Hayden's design). Springs heal, the mirror and the inn's door can be used. Progress is in `db.under`. Opened from Unlimited level 2 and "Walk the Underworld"; story mode still has the old map 2. In the novel (chapter 3) the rope, the warrant and the runaway horse-faces are real; the fight with the guards and the shut gate are ours.

## Abilities come from the story (2026-12-26)
Before, form and habit count unlocked abilities, so Cloud Strike could come before Subhuti taught it. Now: Sunder Slam from the start, Jade Pillar after camp 2, Stone Decoy with the raft, Stone form after the Jade Lion, Hawk, Cloud Strike and Hair Clones with quests 6, 7 and 8, the staff's own skill after the sea serpent. Carp, Immobilization, Fiery Eyes, Tiger and Serpent wait for later maps. Habits raise every ability to rank 2 (20) and 3 (45). Ruyi Jingu Bang shows his real staff (`StaffMoves.giant`).

## The Registrar (after v135, not live)
Painted from Hayden's drawing (number 1, the cold stare), 20 poses, walk and run in art/mob-registrar.webp. He stands nowhere yet: he belongs to a later quest of the Underworld.

## The old monkey (2026-12-26)
Quest 3 of the Underworld, in old-monkey.js. Hayden: "go", then "jus draw the monkey wihtou tme", so he was painted without a sketch. In the town the noodle seller and the girl with the lantern know "another one with a tail"; peach stones lead up Grave hill to an old monkey of the troop who died in the winter. The Registrar takes him away; at the bone carters' camp the kings' seal holds and he sends Wukong after the book. Invented, except that all monkeys' names stand in the book (chapter 3). He is not Elder Gibbon.
Ghosts can now be led in a scene too (their step was NaN without a stride).

## v148 · Unlimited has its own two skill slots (2026-12-26)
A skill picked in Unlimited or a replay used to overwrite the story's slot, which was then empty if the story hadn't taught it. `pair` in game-hud.js now keeps two sets; the second is saved in `wukong25_loadout_practice_v1` and starts as a copy of the story's. Checked by tools/abilities-test.js.

## v147: staff button on the map
A red stamp above the wind takes the staff out of his ear or puts it away, also with a second finger while he runs (or key R). Only there once the staff is his (quest 13). Standing still he does the whole draw; on the run the needle flies to his hand and grows. Same setting as Settings > Carry the staff.

## v156: real stamps on the loading screens, two painted journey cards (2026-12-26)
The red seals in the six loading paintings were made-up strokes. They are now real names on Hayden's own red square: 南麓 (southern foot of the mountain), 竹峽 (bamboo gorge), 霜嶺 (frost ridge), 靈臺 (Lingtai), 桃谷 (peach valley), 霧澗 (misty ravine). Tool: tools/make-loading-stamps.py; the old paintings are in commit 02e9273.
"Subhuti's Farewell" and "Across the Eastern Sea" pointed at pictures that were never in the game, so code drew a plain sky instead. Both have a painting now, with the player's own Wukong form on the cloud or the raft. art/lingtai.webp (only used there) is gone.
Two flags on the frost painting had made-up writing too; they are plain torn cloth now.

## v157: Antigravity's fifth report (2026-12-26)
- More ways to play: the rolled-up bamboo end fades out once the menu is open (`rollGone` in home-screen.css); it looked like an empty plank and pushed Close off a phone on its side. Today keeps its roll.
- Unlimited practice: form and level sit on Hayden's bamboo buttons, same height, the phone's own boxes switched off.
- Map: marks near the edge move in a little (`pin` in bird-map.js), so the frame no longer cuts them in half.
- Not bugs: #lingtai, #underworld-story and #palace start their place and then show #game in the address on purpose. The loading stamps were already fixed in v156.

## v159: the current map everywhere on Map 1 (2026-12-26)
- Replay the quests and Unlimited practice show the painted map (bird-map.js) too, without camps to track. The old numbered `drawAtlas` is only left for the other old maps. Unlimited's form and level also wear bamboo on the pause screen.

## v165: Hayden's third Wukong, the Disciple (2026-12-26)
- All 83 pictures of the third form repainted from Hayden's drawing: walk, run, hits, dodge, falling, staff. Big pictures with arms crossed, in the same four story looks as the second form. Old bronze-armour art is gone.
- Fixed: the Today page always showed the second form with his master's name on the belt, whatever the story said (`[0,1,2,3,4].map(WukongForms.portrait)` passed the list number as the look).

## v166: Hayden's fourth Wukong, the Warrior (2026-12-27)
- All pictures of the fourth form repainted from Hayden's drawing (pose sheets by ChatGPT, evened out and cut by tools/fourth-wukong). Four story looks like forms 2 and 3. He holds the staff in every big picture; in fights he still gets it in quest 13. Old steel-armour art is gone.

## v172: slower evolutions (2026-12-29)
- Hayden: the second evolution should come close to the end of map 1. Forms now need 0, 750, 1800, 3500, 6000 XP (were 0, 100, 300, 700, 1500). Measured with the game's own `score` on 12 kinds of player: 750 XP is about 45 habits for a typical one.
- Older saves keep their form (`db.form`, worked out once with `OLD_LEVELS`); their bar then starts at 0.
- He stays small for longer and so has 2 to 4 attack less on map 1: `typicalHit` follows the new pace and enemy health in CAMP_SCALING and STAGE_SCALING is about 5 to 9% lower. Hits needed per quest are the same as in v171.
- The profile's bar shows the next evolution instead of the next title.

## v173: the real Wanderer on the Home screen (2026-12-29)
- The new Home (home-ui-v2.js, `CLIPS`) showed the armoured Warrior film for the second form. The Wanderer now shows his own painting; the film plays for the Warrior.

## v174: the missing half of the new Home (2026-12-29)
- From Hayden's Wukong-QuietFocus-Browser-Update.zip, merged file by file onto v173: app-shell.js, browser-activity.js, intro-art/, art/spirit-road/1 to 4, and the code behind Focus, Spirit Road XP and the workout and sleep bonus (`VowFocus`, `WVHealthPower`, `wvRoadReward` at the top of app.js).
- The headband follows the zip, which the new Home's words already described: one missed day = 20% more damage taken until half of today's vows are kept (was two days, 30 to 50%, until one vow).
- app-shell.js now stops at once on the website: it told the game it was always online, which breaks playing offline.
- The new intro cards no longer open over a running game or for people who already play.
- UI files (home-ui-v2, home-screen, quiet-focus) belong to Antigravity now; Claude does gameplay.

## v175: one game for the website and the iPhone app (2026-12-29)
- Hayden's app had its own older copy of the game. Both now use `main`: `VowFocus` also runs under 'capacitor:', and quiet-focus.js leaves Focus to the app's companion.js there. Rules in AGENTS.md, "One game, two places".

## v178 · Mist no longer hides fighters (2026-12-29)
The painted mist wall used to be drawn over everybody, so Wukong and enemies vanished at the edge of the ring (he may walk to .92 of it, the mist is solid from about .9). `paint` in app.js now draws `ArenaMist` right after the ground, before warnings and fighters. The walking limit and the fights are unchanged.

## v185: gear from 18 to 42 habits, and the dragon kings' gifts (2026-12-30)
- Map 1 gear used to stop at 15 habits. T4 is now open there (no iron staff), each piece changes one thing in a fight (gear.js). Quest 13 gives the staff, boots, mail and crown for real; he puts them on at once.
- Measured with a simulated player against v182: patrols of quests 7 and 9 take about 15% less out of him with the full T4 set, Havoc (quest 10) is as hard as before. The numbers were weakened once after the first measurement.
- Fixed: Home showed the wrong gear, it read the skill slots instead of `db.loadout`.
- loadout-test and satchel-test stop at the same line in v182 too.

Gear pictures: all 40 painted again (Flow), tier T1 to T5 = the clothes and armour of Wukong's five forms, names and clue lines changed to match. art/gear-icons.webp replaces art/loadout.webp.

## v186: gear shows on small Wukong, no early jade, the kings' gifts repainted (2026-12-30)
- Hayden: small Wukong should not get jade armour that early. T4 keeps its strength and its habits (18 to 42) but looks like, and is called, hardened bronze until he is a Warrior, then turns into jade. Gold shows only on the Monkey King; what the dragon kings give works at once and is worn underneath.
- The Equipment screen shows every worn piece on small Wukong (worn-gear.js), also a tier he only tries on.
- In the palace scene the kings hold the golden dragon mail, the phoenix helmet and the boots: art/palace-people2.webp, tools/cut-king-gifts.py.

## v188: gear shows on all five Wukongs (2026-12-30)
- Wanderer, Disciple, Warrior and Monkey King wear each piece on the Equipment screen like small Wukong does since v186, in any mix. Painted in Flow (each form bare and in every set, one pose), cut by tools/build-worn-forms.py.
- His master's name on the sash, the wolf's claw marks on face and arm come from the save as before. The Disciple stands with his arms down here, so every piece can be seen.
- The Monkey King on this screen is the new jade and gold one; his fights and portrait still show the old gold one.

## v189: the Game tab shows Wukong in the gear he has on (2026-12-30)
- He stands on the stone in his exact mix of pieces, breathing, tail and wheat swaying (`WornGear.stand`). Drawn once each time the screen opens (about 12 ms here), then only moved by the browser.
- The films on the Home tab stay: a film can't show a chosen mix.

## v191: stuck after a defeat, and the lock screen player (2026-12-30)
- Leaving the game while the Defeated card was up put the pause menu over it; Resume then cleared the panel and nothing led on. `pauseFight` now leaves a beaten Wukong alone, and `step` brings the card back if anything clears it.
- The iPhone showed the game as a media player on the lock screen: the sound type is 'playback' (heard with the silent switch on) and the veil channel, sometimes the Home one too, was never suspended. sound-rest.js suspends all of them and switches to 'ambient' while hidden.

## v192: Spirit Duels are a real fight (2026-12-30)
- Hayden: "significantly harder, it's too damn easy". Measured: a careless simulated player won 95 to 100% of all old duels.
- Foes answer with combos (1 to 5 blows), feints, changes of speed and sliding zones, get angry below half health, hit back after a missed strike and gain part of Wukong's damage bonus as health. No more five-round limit: a duel ends when one of them is down. A Qi Burst only works on his own turn.
- Simulated wins, average player without and with nearly all bonuses: Chieftain 81/93%, Guardian 39/66%, Thunder General 20/44%, Marshal 16/32%; an expert wins nearly always.
- A tap counts when the finger lands, not when it lifts. What happened is shown in the line above the bar (the old message was hidden on phones), and the used-up buttons no longer stay on the result screen.

## v196: cliff path and lock properly hard (2026-12-30)
- Hayden on an iPhone: "both mounta and lock is still too easy". Until now a good simulated player (reacts in .25 s) never lost; now they win the path about 6 times in 10 and the lock 7 in 10, an average one rarely.
- Path: shorter warnings, gusts that swing round, harder the closer to the gate. Lock: smaller gold that drifts to random spots instead of swinging to and fro. A lost try restarts with one tap, also on the test links.

## v194: faster cliff path and lock, with sounds (2026-12-30)
- Hayden, after playing on the Mac with keys: both too easy, "make the speed little bit faster", lock picking sounds and mountain sounds. A simulation agreed: with keys every kind of player won the path every time, tilting did not.
- So the general numbers went up a little and the hand controls more: a push builds up instead of working at once, and the wind is 20% stronger by hand. Extra wind on later parts of the road is smaller (`HARDER`), because the start is harder.
- trial-sounds.js is new. Loudness was measured (about -29 LUFS for the path, -33 for the lock).

## v193: cliff path and lock pick on the Spirit Road (2026-12-30)
- Hayden: "a path on a high mountain that you have to balance your phone, the lock pick one can be for chests you encounter".
- Cliff path = new encounter kind 5, 15% of finds, taken from the trials; the next find of every save is one. Pays like a trial (+10 XP, +10 Qi). Chests: three locks held open in the gold instead of tap timing, still +15 Fortune. Losing keeps the encounter.
- The app's tilt fades back to centre while the phone is held tilted. The game adds it back, so no Swift change was needed.
- Balance numbers were picked with simulated players that react .25 to .4 s late: too much steering made a heavy hand overshoot and fall. Never felt on a real phone by Claude.
- The path is Hayden's own drawing, cropped to the upright strip a phone shows and otherwise untouched; it replaced an AI painting before release. The walk follows the bend of the path at an even pace, so most of it is over the drop.

## v195: sound from the moment the app opens (2026-12-30)
- Hayden: "when I open the app there won't be any noise until I tick off a vow". Not from v191 (same without sound-rest.js). The wind on Home always waited for a touch, also in the app, and at about -51 dB was too faint to hear, so the vow bell was the first thing heard.
- The app starts the wind as it opens; Safari only allows it from the first touch. Wind 2.6 times louder (`WIND`), about -44 dB. A touch also restarts a channel that says it runs but stands still. Never heard on a real iPhone by Claude.

## v198: random spirits and sound in the Spirit Duels (2026-12-30)
- Hayden: "are we able to randomise the mob that is used and are we able to add some sound effects ... hits and getting hit, also background atmosphere and music. we are in the spirit realm and its slightly eerie demonic feeling".
- Ten painted map enemies, each with his own way of fighting; the road alone decides how hard a duel is (checked with TABLE=1). Before, every foe was the Chieftain's picture under another name.
- They wind up, strike and flinch; angry ones glow red. The spirit is kept with the encounter, so opening it again changes nothing.
- Two loops from Flow Music, wind, whispers, chains and bells of the Underworld, the approved fight sounds, four new ones made in code.
- The words over the bar are light now (they were dark on dark), and the empty bar no longer lies over "Victory".

## v199: Home screens upright, only the game sideways (2026-12-30)
- Hayden: "the game should not be able to enter horiztonal mode while on the home screens, only the actual game".
- App: a real lock, in CapacitorView.swift, told by upright.js. Website: iPhone browsers only allow a lock in full screen, which they don't offer to pages, so Home shows a "Turn your phone upright" cover instead.
- A paused game counts as the game, or every pause would turn the screen.

## v200: the Home wind looks after itself (2026-12-31)
- Hayden: "Sound glitch has not completely fixed" (v195 worked at first). Causes possible in the code, none seen on the phone: a refused start or a cut-off was only retried at a touch, one error muted the wind until the next start, a rebuilt channel stayed silent.
- Hayden, later the same day: after a full close it plays, but coming back from the background it is sometimes silent. Fits this: the page is shown again a moment before iOS lets the app make sound, so the one try to restart is refused without a word. Rehearsed in a browser (v199 stays silent, v200 not); the phone itself was not watched.
- `back` in sound-rest.js now asks every channel that was awake until it really runs (`INSIST`), and gives Home, its bells and Focus a new channel after `AWAY` seconds away or `PATIENCE` seconds of silence (app only), which is what a full close did.
- The wind now checks itself every second (`WATCH_MS`), and leaves another app's sound alone 12 seconds after opening (`INSIST_MS`).

## v202: heatwave and freezing cold on Home (2026-12-31)
- Hayden: a heatwave with Wukong sweating a lot, then "one for winter when its too cold", for the first and second Wukong only.
- From 35 degrees (28 after dark) it is a heatwave, from 8 down or in snow it is freezing. The temperature comes with the weather that is asked anyway.
- First try, a drawn sun and sweat drawn over the films in code, was turned down: the sun had to match the painted moon and Wukong had to come from Google Flow. So: eight new films from Flow. A painted sun from Flow was too much like space for Hayden, so the heatwave uses the sun of sunrise and sunset, bigger and hotter.
- Cicadas are made in code (tools/make-home-weather.py). A sweating Warrior film exists in the Flow project but is not used.

## v203: no zoom by double tap (2026-12-31)
- Hayden: "found a bug where i can double tap zoom on the game home screen". Only buttons refused it; the picture, words and scrolling boxes did not. The app's own rule in companion.js leaves out everything in `#game`, and Capacitor only switches off pinching.
- One rule at the top of style.css for every element, `gesturestart` in upright.js, and the page setting, which also stops the jump when a field with small text is tapped.

## v211: companions must be earned (2026-12-31)
Hayden: "i shouldnt be able to preview the companions cause i havent unlocked them". The preview is gone, the button says Locked and the looks are hidden until then. Perfect days and workout days were read from `db.habits`, which does not exist, so the Jade Dragon could never be earned; they now use `fullDay` and the titles in `done`. Text under Focus says 10 sessions (it said one) and is dark by day.

## v210: bamboo Focus button (2026-12-31)
Hayden: "can you use this bamboo on the focus button to". `#mountainFocus` in home-ui-v2.css wears the small bamboo button; its size stays in browser-activity.js (website) and health.js (app).

## v209: My gym (test, 2026-12-31)
Hayden: "yeah do it" to a My gym box in Settings, then "yeah osunds good" to a Start training button under Wukong. my-gym.js saves the place on the device, looks every 2 minutes while Home is open and switches to the training grounds within 150 m, back beyond 250 m. The button times a session; both taps are checked at the gym, 30 minutes tick the exercise vow. training-grounds.js can now switch on and off while running. Small Wukong only. Places checked with made-up positions, not at a real gym.

## v208: a painted thunderstorm on the normal Home Screen (2026-12-31)
On the first mountain (area foothills) a thunderstorm shows the same Flow storm sky behind the peaks, hills and trees: `mountain-storm.webp`, `storm-bolts.webp`, made by tools/make-home-storm.py, shown by home-storm.js. The sky is mirrored so the big bolt strikes behind the pine and not on the peak. The grey wash and the drawn bolt stay for the other story areas, which have no storm painting yet.

## v207: training grounds, a painted thunderstorm (2026-12-31)
In thunderstorm weather the far layer is a storm sky painted in Google Flow (0 credits). tools/training-grounds/storm.py takes the lightning out of it: `posts-far-storm.webp` is the sky, `posts-bolts.webp` both bolts, which strike every 11 s together with the thunder of home-weather.js (`STRIKE`); with animations off they stay. The grey wash and the drawn bolt of home-ui-v2.js are off there. Loaded only in that weather.

## v206: training grounds test, no edge when tilted (2026-12-31)
Tilting far showed the old mountain beside the scene. The scene is now 6% bigger than the page and the old mountain is off there. The painting is now four layers (tools/training-grounds/layers.py): far mountains, pavilion, posts with Wukong, front rocks, each with its own movement. The rabbit sits on a post, the dragon flies a round behind Wukong, both are the ones of the normal Home, moved into the scene. Weather colours half as strong, Wukong hardly coloured.

## v205: training grounds test, no white flash (2026-12-31)
Hayden saw a white box flash over the whole scene on a Mac, and tapping Wukong did nothing. The light over the scene was a white layer with `mix-blend-mode:multiply` above a playing film; the browser dropped the blending for moments. Day light and weather are now multiplied into the painting (`background-blend-mode`) and into the film (`tint`). The profile button sits in `#v2Stage`, so only the rest of that stage is hidden.

## v204: training grounds, hidden test (2026-12-31)
Home with small Wukong balancing on posts above the clouds, only with ?training in the address. Code: training-grounds.js, art/training, one line in `resolveClip` (home-ui-v2.js). Hayden approved the picture and the loop, then a hidden test version; real places (gym) are not decided.

## v213: My gym takes an address
Hayden typed an address while home was still saved as the gym: the box refused it and the training grounds stayed. The box now looks an address up, and every refusal says that the old gym is still saved.

## v214: a new cave and a new Jade Lion (2026-12-31)
- Hayden: the Jade Lion's room "is still old and is using a very old build". The old 768 x 512 picture, its own small bars, its red box and the box he fought in are gone, with art/stone-hall.webp and art/jade-lion.webp. The room is now lion-hall.js: a painted cave with stove, stream, bridge, throne and daylight behind the falls, the normal walking, camera, HUD, boss bar, dodge flash and quest card.
- The lion sits as a statue until the hearth is inspected. New painted sheet with a walk, one row for each attack, hurt, stunned and bow.
- The fight area is an oval (`HALL_ARENA`, `flat` in `leash`) instead of a box of 334 x 166, so he has more room to dodge. Attack numbers were not touched here.

## Harder fights after Red Ridge (2026-12-31)
Hayden: "in between the fights have been way tooo easy" (12 to 17 habits, T3 armour, at Lingtai). Measured with tools/fight-bots.js: a player who only mashes beat every fight there in 2 to 8 seconds, because one Heavy plus one Qi attack hits the whole group for a mob's full health before its first swing.
Now (THE ROUGH ROAD at the top of app.js, `rough(r)` = where it counts): mobs hit back after three blows in a row (`pressed`), strike sooner, rest less, take about twice the blows; a mob that has just missed takes 1.6x. Jade Lion 42 hits and a chained second half; the top pupil sweeps when mashed (PARRY). Unchanged: the four foothill camps with Red Ridge, the last peach camp, the Pine Warden, quest 10.

## v216: a gentle start for new players (2026-12-31)
Hayden: "how can we ease new players in", then asked whether somebody who opens the Rucksack before keeping a vow would be locked out. easy-start.js takes what a new player can't use yet off the screen and brings it back one thing at a time, with one line under the headband. The Rucksack is always open. Nothing that was already used is ever hidden. Only new saves (`db.eased`).
Before it went live Hayden made it one big update ("send that shit"): the first camp is lost on purpose, the band clamps on his temper and half his soul walks off to the Spirit Road, which now opens there (or on a tight band, or after 3 kept days). One message a visit, real life, evolution and widget lines, Focus after hours away in the daytime, a Grace Scroll that opens by itself after 2 or 3 missed days, 200+ exercise words for My gym, Havoc's first talk cut from 13 lines to 9.

## v217: peach trees, days kept, comeback bonus (2026-12-31)
Research on what keeps players showed that every reward runs out after about four months. Each vow now grows a peach tree (1, 7, 21, 66, 150 days kept, then a peach every 100 that gives a ginseng root), Home shows days kept for life, and the first vow after a missed day pays +10 XP, at most once a week. Renamed vows keep their days (tree, pillar and weekly count). Streaks count past 400 days. `day.kept` for days before v217 is worked out once from the vows of that moment.

## v220: gym scene that stuck, media player again (2026-12-31)
A location check that never answered blocked all later ones, so Home stayed on the training grounds until the app was closed. A touch ending just after leaving set the sound type back to 'playback', and the iPhone could show a media player. Both rehearsed in a browser, not on an iPhone.

## v225: smaller road bar, one book, tilt (2026-12-31)
Hayden: "put the quests and lore into the book and make the bamboo bar smaller", then "i want 3d tilt in this aswell". The two buttons under the bar are gone, the book has the tabs Journey, Quests and Lore, the painting leans with the phone and its near cliffs move a little more. The list of seals was in the journal too and is now only in Lore.

## v227: no media player for good (2027-01-01)
The iPhone lists Web Audio as a media player only while the page's sound type is 'playback', so the game no longer uses it. Price Hayden agreed to: the silent switch mutes the game.
