> Old notes, kept for reference. Rules and the current code map are in AGENTS.md. Line numbers and version numbers below are out of date. Files named here may have moved into docs/.

# Wukong’s Vow · Awakening sprite add-on · v51

This is a visual extension for wukong-25, tested against the v50 East Sea build. Keep the main game as the source of truth. The three transparent PNGs are adaptations of the supplied references, packed as four columns of 160 px cells with a shared foot anchor at (80, 144). The exported WUKONG_SPRITE_MAP holds the supplied 14 clip definitions. Keep all previous sprite files.

## Claude handoff

Merge the young Wukong visual extension only. Preserve existing combat and movement code, saves, service worker scope, player forms, hotkeys, controls, encounters and other updates. The add-on contains no replacement app.js or pages. The v50-hooks.patch file is a text diff of the rendering and cache hooks. Review it against your current branch. Copy the new module and three art files beside the corresponding paths, along with the optional tests. Apply only the relevant hooks below when integrating with a different build. Never downgrade its cache version.

### Exact v50

From a clean working copy, place the add-on contents at the folder containing index.html. Run `git apply --check v50-hooks.patch` then `git apply v50-hooks.patch` only if the check succeeded. The diff also advances the expected offline cache suffix in two tests. The separate v51 patch ZIP already contains the integrated files and is only for unchanged v50. Use one package.

### Other builds

1. Load `<script type="module" src="wukong-sprites.js"></script>` on the game page and, if present, dragon_palace.html. In v50 the tag follows sea-memory.js. The old renderer stays available during loading.
2. Insert `if(formStage===0&&!r.carved&&window.WukongSprites?.draw(c,r,stats.hp))return` at the beginning of heroSprite(r). Preserve the original body. The hook needs a live 2D context and the existing max HP.
3. If Jade Seal is present, pass heading and the elapsed hold time to the bank drawing call as shown in the diff. Mark the temporary travel strip's draw argument with legacyStrip:true so it always captures the old fallback. Leave the input and Qi logic untouched.
4. If Dragon Palace is present, begin drawPlayer(t,actor=player) with `if(window.WukongSprites?.drawSea(ctx,actor,t,trip))return`. Pass time in seconds. The realm already draws the shadow. The same helper serves the rooms.
5. Add the module and three new PNGs to the offline list, use the next unique cache suffix for that build and update its cache tests. Serve all files together over HTTP or HTTPS, then reload online. Keep the same origin for saved progress.

## Behavior and rollback

The hero falls back to the original renderer during loading, after a failed decode or grid check, for later forms, stone, charge, heavy attacks and soul ascension. The attack clip uses the original 0.21 s action window. Hit detection, input dispatch and action durations remain in the host. Fidget starts after eight seconds standing still during travel. Dormant is a visual rest pose after 30 seconds with no gameplay penalties. Movement immediately takes priority over these idle poses. Low HP uses 25 percent. Material recovery celebrates and shrine rest plays recovery. Seal channeling follows the existing marker hold.

For a session toggle use `window.WukongSprites.enabled=false` after the module loads. To remove permanently, reverse the hooks or revert the integration commit, remove the new module and PNGs, and refresh the offline cache with a fresh suffix. No save conversion is required.

## Verification

Set BASE_URL to the served game folder and run `node tools/wukong-sprites-test.js` and `node tools/wukong-parity-test.js` with Playwright installed. WEBKIT=1 selects WebKit in the sprite test. OLD_URL can point the parity test at the earlier build. Otherwise it compares two clean sessions with the extension disabled and enabled. The sea flow can be checked using `OFFLINE=1 node tools/dragon-palace-test.js`.

The historical fighter-test.js assumes immediate defeat and an old card. Both v50 and v51 stop at its line 52. A separate test run followed the current Rest at Shrine flow through the stage and raft checks. In a deterministic replay the automated fighter lost at Stage 6 on both versions, with 105 matching state samples. Full automated victory remains unverified.
