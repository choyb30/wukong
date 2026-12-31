#!/bin/bash
# Run on a Mac from iphone-app/. Builds app and widgets unsigned into /tmp, then draws the widgets to /tmp/widget-check/shots. No simulator.
set -u; T=/tmp/widget-check; mkdir -p $T/shots $T/W.app/Contents/{MacOS,Resources}
xcodebuild -project App.xcodeproj -scheme App -configuration Debug -destination 'generic/platform=iOS' -derivedDataPath $T/dd CODE_SIGNING_ALLOWED=NO build > $T/build.log 2>&1; echo "xcodebuild exit $?"
grep -E "error:|BUILD (SUCC|FAIL)" $T/build.log | sort -u | head -40
awk '/^struct MountainFocus/{exit} !/ActivityKit/' App/Shared.swift > $T/Shared.swift
R=$T/W.app/Contents/Resources; cp Mountain/*.ttf $R/
xcrun actool Mountain/Assets.xcassets --compile $R --platform macosx --minimum-deployment-target 15.0 --output-partial-info-plist $T/p.plist >/dev/null
cat > $T/W.app/Contents/Info.plist <<P
<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>test.widgets</string><key>CFBundleExecutable</key><string>W</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>
P
xcrun -sdk macosx swiftc -target $(uname -m)-apple-macos15.0 -parse-as-library -swift-version 5 -o $T/W.app/Contents/MacOS/W $T/Shared.swift Mountain/VowViews.swift ci/widgets/*.swift 2>&1 | grep -E "error" | head -30
$T/W.app/Contents/MacOS/W $T/shots; ls -la $T/shots
