#!/bin/bash
# Run from the Mac already used to upload Tune Into Her. Uses Xcode's signed-in account.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(uname -s)" != Darwin ]]; then
  echo 'Run this command on the Mac with the signed-in Xcode account.' >&2
  exit 1
fi
if (( $# > 1 )); then
  echo 'Usage: scripts/upload-testflight-ios.sh [--archive-only|--upload]' >&2
  exit 2
fi
case "${1:---archive-only}" in
  --archive-only|--upload) ;;
  *) echo 'Usage: scripts/upload-testflight-ios.sh [--archive-only|--upload]' >&2; exit 2 ;;
esac
export NODE_ENV=production
export EXPO_PUBLIC_CONTENT_MODE=choice-v1
export EXPO_PUBLIC_DISTRIBUTION=internal
npm run content:check
npm run content:validate
# Use the same local preview settings and native dependencies as the previous archive.
export EXPO_PUBLIC_BILLING_ENVIRONMENT=sandbox
node scripts/check-ios-trial.mjs

archive_dir="$HOME/Library/Developer/Xcode/Archives/$(date '+%F')"
mkdir -p "$archive_dir"
archive="$archive_dir/TuneIntoHer Build 8 $(date '+%H-%M-%S')-$$.xcarchive"
options_dir="$(mktemp -d)"
trap 'rm -rf "$options_dir"' EXIT
xcodebuild -workspace ios/TuneIntoHer.xcworkspace -scheme TuneIntoHer \
  -configuration Release -destination 'generic/platform=iOS' \
  EXPO_PUBLIC_CONTENT_MODE="$EXPO_PUBLIC_CONTENT_MODE" EXPO_PUBLIC_DISTRIBUTION="$EXPO_PUBLIC_DISTRIBUTION" \
  EXPO_PUBLIC_BILLING_ENVIRONMENT="$EXPO_PUBLIC_BILLING_ENVIRONMENT" \
  -archivePath "$archive" -allowProvisioningUpdates archive
plist="$archive/Products/Applications/TuneIntoHer.app/Info.plist"
plist_value() { /usr/libexec/PlistBuddy -c "Print :$1" "$plist"; }
if [[ "$(plist_value CFBundleIdentifier)" != com.eliogenesis.tuneintoher ||
      "$(plist_value CFBundleShortVersionString)" != 1.0.0 ||
      "$(plist_value CFBundleVersion)" != 8 ||
      ! -s "$archive/Products/Applications/TuneIntoHer.app/main.jsbundle" ]]; then
  echo "Unexpected bundle, version, build number or missing bundled JavaScript. Archive: $archive" >&2
  exit 1
fi
if [[ "${1:---archive-only}" != --upload ]]; then
  echo "Verified Tune Into Her 1.0.0 (8) locally. Archive: $archive"
  exit 0
fi
cat > "$options_dir/ExportOptions.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>signingStyle</key><string>automatic</string>
  <key>manageAppVersionAndBuildNumber</key><false/>
  <key>testFlightInternalTestingOnly</key><true/>
</dict></plist>
PLIST
echo "Verified Tune Into Her 1.0.0 (8). Uploading $archive"
xcodebuild -exportArchive -archivePath "$archive" -allowProvisioningUpdates \
  -exportPath "$options_dir/export" -exportOptionsPlist "$options_dir/ExportOptions.plist"
echo 'Upload finished. Check Tune Into Her 1.0.0 (8) in TestFlight after Apple processes it.'
