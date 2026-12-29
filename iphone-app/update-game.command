#!/bin/bash
# Puts the game into the iPhone app. Double-click it, then press Play in Xcode.
# The game comes from the "wukong-game" folder next to this app folder: that is the GitHub copy where
# Antigravity and Claude work. If it isn't there yet, it is downloaded the first time.
# Only App/public is replaced. Swift files, widgets, health.js and companion.js are never touched.
#
# Is your GitHub copy somewhere else? Write its full path in a file called game-folder.txt, next to this script.
# Really want to throw away changes made inside App/public? Run: ./update-game.command --force
set -euo pipefail
cd "$(dirname "$0")"
here="$PWD"; public="$here/App/public"; list="$here/.last-game.txt"; force=""; game=""
stop() { echo; echo "STOPPED, the app was left as it was: $1"; exit 1; }
for a in ${1+"$@"}; do if [ "$a" = "--force" ]; then force=1; else game="$a"; fi; done
if [ -z "$game" ] && [ -f game-folder.txt ]; then game="$(head -1 game-folder.txt)"; fi
[ -n "$game" ] || game="$here/../wukong-game"

# 1. The GitHub copy, with the newest changes. Work that isn't pushed yet is used too, so you can try it first.
if [ ! -d "$game" ]; then
 echo "Downloading the game from GitHub into $game (only the first time)..."
 git clone --single-branch --branch main https://github.com/choyb30/wukong.git "$game" || stop "the download failed."
elif git -C "$game" rev-parse --git-dir >/dev/null 2>&1; then
 if git -C "$game" fetch -q origin main; then
  behind="$(git -C "$game" rev-list --count HEAD..FETCH_HEAD)"
  if [ "$behind" != 0 ]; then
   git -C "$game" merge -q --ff-only FETCH_HEAD ||
    stop "GitHub has $behind newer change(s) that don't fit on top of your unpushed work. Ask Antigravity to commit, pull main and sort it out, then run this again."
  fi
 else echo "No connection to GitHub: using the game folder as it is."; fi
fi
game="$(cd "$game" && pwd)"
for f in index.html dragon_palace.html app.js app-shell.js sw.js art icons fonts intro-art; do
 [ -e "$game/$f" ] || stop "$f is missing in $game."
done
grep -q "'capacitor:'\].includes(location.protocol)" "$game/app.js" || stop "in this game Focus would not work in the app (VowFocus in app.js must allow 'capacitor:')."

# 2. Was something changed inside App/public by hand? Then don't wipe it.
files() { (cd "$1" && find . -type f ! -name .DS_Store -exec shasum {} + | LC_ALL=C sort -k2); }
if [ -d "$public" ] && [ -f "$list" ] && [ -z "$force" ]; then
 changed="$(files "$public" | diff "$list" - | sed -n 's/^[<>] [0-9a-f]*  /  /p' | sort -u || true)"
 [ -z "$changed" ] || stop "these files were changed inside App/public and would be lost:
$changed
Ask Antigravity to make the same changes in $game, then run this with --force."
fi

# 3. Pack the new game beside the old one, then swap. The old one is kept in previous-game.
new="$here/App/public.new"; rm -rf "$new"; mkdir -p "$new"
cp "$game"/*.html "$game"/*.js "$game"/*.css "$game"/manifest.webmanifest "$new/"
cp -R "$game/art" "$game/icons" "$game/fonts" "$game/intro-art" "$new/"
rm -f "$new/sw.js"   # offline helper of the website; the app has everything inside already
: > "$new/cordova.js"; : > "$new/cordova_plugins.js"
rm -rf "$here/previous-game"
if [ -d "$public" ]; then mv "$public" "$here/previous-game"; fi
mv "$new" "$public"
files "$public" > "$list"

version="$(sed -n "s/^const VERSION=.*'v\([0-9]*\)'.*/\1/p" "$game/sw.js")"
if [ -n "$version" ]; then
 sed "s/MARKETING_VERSION = .*;/MARKETING_VERSION = 0.$version;/" App.xcodeproj/project.pbxproj > "$here/project.tmp"
 cat "$here/project.tmp" > App.xcodeproj/project.pbxproj; rm "$here/project.tmp"
fi
echo; echo "Done. The app now holds v$version from $game. Open App.xcodeproj and press Play."
