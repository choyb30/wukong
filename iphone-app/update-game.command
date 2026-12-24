#!/bin/bash
# Puts the newest live game inside the app. Double-click it, then press Play in Xcode.
# To use a game folder you already have: ./update-game.command /path/to/game
set -e
cd "$(dirname "$0")"
here="$PWD"
game="$1"
if [ -z "$game" ]; then
 tmp="$(mktemp -d)"
 trap 'rm -rf "$tmp"' EXIT
 echo "Downloading the newest game..."
 curl -fL --progress-bar https://codeload.github.com/choyb30/wukong/zip/refs/heads/main -o "$tmp/game.zip"
 unzip -q "$tmp/game.zip" -d "$tmp"
 game="$tmp/wukong-main"
fi
for f in index.html dragon_palace.html app.js sw.js art; do
 [ -e "$game/$f" ] || { echo "Stopped: $f is missing, so the app was left as it was."; exit 1; }
done
version="$(sed -n "s/^const VERSION=.*'v\([0-9]*\)'.*/\1/p" "$game/sw.js")"

new="$here/App/public.new"
rm -rf "$new"; mkdir -p "$new"
# Only what the game needs: no notes, tools or offline helper (everything is already in the app).
cp "$game"/*.html "$game"/*.js "$game"/*.css "$game"/manifest.webmanifest "$new/"
cp -R "$game/art" "$game/icons" "$game/fonts" "$new/"
rm -f "$new/sw.js"
cp "$here/app-shell.js" "$new/"
for page in index dragon_palace; do
 awk '!done && sub(/<meta charset=[^>]*>/, "&<script src=\"app-shell.js\"></script>") {done=1} {print} END {exit !done}' \
  "$new/$page.html" > "$new/page.tmp"
 mv "$new/page.tmp" "$new/$page.html"
done
: > "$new/cordova.js"; : > "$new/cordova_plugins.js"
rm -rf "$here/App/public"; mv "$new" "$here/App/public"

if [ -n "$version" ]; then
 sed "s/MARKETING_VERSION = .*;/MARKETING_VERSION = 0.$version;/" App.xcodeproj/project.pbxproj > "$here/project.tmp"
 cat "$here/project.tmp" > App.xcodeproj/project.pbxproj; rm "$here/project.tmp"
fi
echo "Done. The app now holds v$version. Open App.xcodeproj and press Play."
