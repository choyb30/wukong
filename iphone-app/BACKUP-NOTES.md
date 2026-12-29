# iPhone app backup, 29 December 2026
A copy of Hayden's working Xcode app, taken from the Mac. This branch is only a backup: never merge it into main or gh-pages.
The older app (v94, v95) is on branch `claude/project-thread-479jzc`. Keep that branch too.

## Left out, because this repository is public
- The Apple team id (`DEVELOPMENT_TEAM` in App.xcodeproj is empty).
- Xcode's personal window and scheme files (`xcuserdata`), `.DS_Store`.
- `build/` (285 MB, Xcode makes it again).
Everything else was byte for byte the same as on the Mac.

## To use it on a Mac
1. Download this branch and open `iphone-app/App.xcodeproj`.
2. For both targets, App and MountainExtension: Signing & Capabilities, then pick your own name under Team.
3. Plug in the iPhone and press Play. Never delete the app from the phone: that erases its save.

## Hayden's limits
- Free Apple Developer account: nothing paid, such as WeatherKit.
- Do not break the `.atDocumentEnd` start of `App/health.js` (in `App/CapacitorView.swift`).
- Do not remove HealthBridge, WeatherBridge, MotionBridge or CompanionBridge from `App/CapacitorView.swift`.
- Antigravity looks after the app's UI, Claude after gameplay.

## Where the game comes from
`update-game.command` packs the game from the `wukong-game` folder next to the app folder (a clone of main) into
`App/public`, keeps the old one in `previous-game`, and stops if App/public was edited by hand. The rules for Antigravity
and Claude are in AGENTS.md on main, "One game, two places". `App/public` here holds v175.
The exact copy from the Mac before that is commit ab98588.
