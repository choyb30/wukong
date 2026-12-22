> Old notes, kept for reference. Rules and the current code map are in AGENTS.md. Line numbers and version numbers below are out of date. Files named here may have moved into docs/.

# Wukong’s Vow · v50 East Sea depth patch

## Run
Use the directory containing index.html as the HTTP root. Run `python3 -m http.server 8000` and open `http://localhost:8000/?nosplash#dragon` for a temporary 30 Qi replay at the foot of Water Curtain Falls. The normal story is at `/#game`. Serve the game over HTTP or HTTPS. Opening the files directly bypasses the service worker and breaks the transition.

## Install over v49
Keep a backup of v49. Extract this archive into the folder containing its index.html, retaining the art/ and tools/ paths. Merge folders and overwrite the listed files. Keep all other game files. This patch requires the v49 Living East Sea update. Keep the same origin and local storage for existing saves. Reload online once so the service worker can install the v50 cache.

## Explore the palace
On the East Sea map follow D5. Use Enter Crystal Palace by the steps. The Grand Courtyard links to the Imperial Throne Hall, Royal Armory Vault, Tide-Scroll Library, Coral Banquet Hall and Abyssal Royal Ramparts. Tap a marker to approach and interact, or drag or use the arrow keys and the contextual action. Each wing has a short interaction. South steps lead to the courtyard, then back outside. Map lists the rooms and a direct exit. The entrance is repeatable. Navigation inside a room is temporary and adds no saved flags, loot, battles or story requirements.

## Structure rendering
The D1, D2, D3, D5 and D6 gates use recessed passages and separate lanterns. Look for the wreck hull, front tent, shell lip, trench ribs and the palace stair rails as you swim past. The two rings at D6 pass around the staff. The six rooms reuse existing painted backgrounds with a separate foreground layer on their landings. The game uses the existing 2D canvas. This is a visual update. No new collision, save or quest rules are introduced.

The supplied art/sea-depth.webp replaces the original structure sheet in the running East Sea map. It occupies approximately 8.55 MiB decoded, about 2.55 MiB more than the previous sheet. The original source PNGs stay on disk. The extra rectangles store foreground cutouts, small projected shadows and lantern parts. If changing the art, run node tools/bake-sea-depth.cjs with Playwright and Chromium installed. The packaged game needs no asset build.

The water reflections pass over buildings. On sustained slow frames the secondary pass and outdoor fish shadows are skipped until steady recovery. Reduced motion stops the gate sway, foreground shifts, coral sway and ring travel. Existing water and player effects continue.

## Art and memory
D1 has rippled sand, D2 weathered jade, D3 pearl sand, D4 fractured slate, D5 marble and jade, and D6 a sapphire-and-gold dragon seal. The original sea bed sits beneath a continuous reef texture and local painted floors. Each floor is authored for two screen pixels per world unit. The game requests nearby floor images as the player approaches and releases distant ones. A cached light pattern, fish shadows, drifting beams, kelp and a bounded pool of ten wake marks keep effects independent of travel distance. Footprints fade on sand and golden rings appear near the palace and treasury.

Each palace room uses a separate 887 × 1774 WebP. A room change temporarily keeps the previous background until the next image decodes, then releases the previous source. If loading fails the previous view and exit remain available. Keep the v49 files in place. The old room atlases are not required by the new renderer. The service worker caches the compressed files for offline play. CHANGES.txt lists all patch files.

## Existing v47 crossing
* Level 1 Water Curtain Falls has a new Upper pool action on the southern approach. Hold each of the three glowing markers for 680 ms or hold the contextual action to charge the next marker. Each costs 10 Habit Qi. Drag south to exit. A completed seal stays open.
* v46 had XP overflow but no spendable Habit Qi. This build grants 10 per newly paid daily habit slot and credits previously paid slots once. Existing XP, copper, banked cultivation Qi and Fighter combat are independent. Save version 2 uses wukong1.habitQi, sealNodes and dragonReturn. Existing checkpoint.world remains 4.
* Dive opens dragon_palace.html in the same tab. Each map releases image sources and canvas backing stores before navigating. The trip and a small hero frame strip use sessionStorage. D1 has the only Surface / Return action. Outside the palace, select D1 under Map to return. Today leaves the Palace and the saved bank remains the story checkpoint.
* The 2 km² side map uses the supplied concept coordinates for D1–D6. Drag, use arrows or follow a current from Map.

## Verification
With Playwright installed and the server running, run these checks separately. Set BASE_URL for a different port. Set CHROME to a local Chromium executable if needed.

```sh
node tools/sea-depth-test.js
node tools/sea-floor-test.js
node tools/dragon-palace-test.js
WEBKIT=1 node tools/dragon-palace-test.js
OFFLINE=1 node tools/dragon-palace-test.js
```

These checks cover legacy saves, seal payment, interrupted holds, insufficient Qi, D1 spawn, D5 entry, all five room doors and their interactions, return via the courtyard, landscape navigation, surface return and resource release. Mobile viewports use browser emulation. Physical iPhone performance has not been measured.
