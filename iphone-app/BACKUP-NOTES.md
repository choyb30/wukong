# iPhone app backup, 29 December 2026
A copy of Hayden's working Xcode app, taken from the Mac. This branch is only a backup: never merge it into main or gh-pages.
The older app (v94, v95) is on branch `claude/project-thread-479jzc`. Keep that branch too.

## Left out, because this repository is public
- The Apple team id (`DEVELOPMENT_TEAM` in App.xcodeproj is empty).
- Xcode's personal window and scheme files (`xcuserdata`), `.DS_Store`.
- `build/` (285 MB, Xcode makes it again).
Everything else is byte for byte the same as on the Mac.

## To use it on a Mac
1. Download this branch and open `iphone-app/App.xcodeproj`.
2. For both targets, App and MountainExtension: Signing & Capabilities, then pick your own name under Team.
3. Plug in the iPhone and press Play. Never delete the app from the phone: that erases its save.

## Hayden's limits
- Free Apple Developer account: nothing paid, such as WeatherKit.
- Do not break the `.atDocumentEnd` start of `App/health.js` (in `App/CapacitorView.swift`).
- Do not remove HealthBridge, WeatherBridge, MotionBridge or CompanionBridge from `App/CapacitorView.swift`.
- Antigravity looks after the app's UI, Claude after gameplay.

## Do not run update-game.command as it is
It replaces all of `App/public` with the website's game. The website's `VowFocus` (top of app.js) only works
in a browser, so Focus would stop working in the app, and app-only edits in `App/public` would be lost.

## What the app's game lacks compared with main v174
- Slower evolutions (750, 1800, 3500, 6000 XP; the app has 100, 300, 700, 1500) and keeping a form already reached.
- The enemy health that goes with them (habit-progression-addon.js).
- The right picture for the Wanderer on Home (home-ui-v2.js) and the XP bar that goes with it.
- Tutorial text on the headband (onboarding.js) and intro cards that stay away during play (intro-art/intro.js).
All art, sounds and the other game files are the same. Browser-only files (quiet-focus.js, browser-activity.js, sw.js) are left out of the app.
