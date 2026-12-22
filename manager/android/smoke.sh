#!/bin/bash
# Installs the app on an emulator, makes a business, restarts the app and checks that the data is still there.
set -x; APK=$1; export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH; mkdir -p dist; IMG="system-images;android-35;google_apis;x86_64"
(yes || true) | timeout 240 sdkmanager "$IMG" emulator platform-tools > dist/sdk.log 2>&1; tail -c 300 dist/sdk.log
echo no | timeout 60 avdmanager create avd -n t -k "$IMG" --force; export ANDROID_AVD_HOME=${ANDROID_AVD_HOME:-$(dirname "$(find $HOME -name t.ini -path '*avd*' | head -1)")}
nohup emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 > dist/emulator.log 2>&1 < /dev/null &
timeout 90 adb wait-for-device || { tail -30 dist/emulator.log; exit 1; }
timeout 240 bash -c 'until [ "$(timeout 5 adb shell getprop sys.boot_completed | tr -d "\r")" = 1 ]; do sleep 3; done' || { tail -30 dist/emulator.log; exit 1; }
sleep 8; timeout 120 adb install -r $APK || exit 1
open_app() { timeout 60 adb shell am start -W -n pk.zahi.rentcars/.MainActivity; sleep 12; PID=$(timeout 10 adb shell pidof pk.zahi.rentcars | tr -d '\r'); timeout 10 adb forward tcp:9222 localabstract:webview_devtools_remote_$PID; timeout 5 curl -s localhost:9222/json; }
shot() { timeout 20 adb exec-out screencap -p > dist/$1.png; }
timeout 10 adb logcat -c; open_app; shot 1-start; timeout 150 node android/smoke.js first; A=$?; shot 2-home
timeout 20 adb shell am force-stop pk.zahi.rentcars; sleep 2; open_app; timeout 100 node android/smoke.js again; B=$?; shot 3-reopened
timeout 20 adb logcat -d > dist/full.txt; grep -iE "chromium|AndroidRuntime|zahi" dist/full.txt | tail -60; timeout 10 adb emu kill; pkill -f qemu-system; [ $A = 0 ] && [ $B = 0 ]
