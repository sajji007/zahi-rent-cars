#!/bin/bash
# Installs the app on an emulator, makes a business, restarts the app and checks that the data is still there.
set -x; export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH; mkdir -p dist; IMG="system-images;android-35;google_apis;x86_64"
yes | sdkmanager "$IMG" emulator platform-tools > /dev/null; echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 --force
(emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 > dist/emulator.log 2>&1 &)
adb wait-for-device; timeout 400 bash -c 'until [ "$(adb shell getprop sys.boot_completed | tr -d "\r")" = 1 ]; do sleep 3; done' || exit 1
adb shell settings put global window_animation_scale 0; sleep 8
adb install -r android/app/build/outputs/apk/debug/app-debug.apk || exit 1
adb logcat -c; adb shell am start -W -n pk.zahi.rentcars/.MainActivity; sleep 15
PID=$(adb shell pidof pk.zahi.rentcars | tr -d '\r'); adb forward tcp:9222 localabstract:webview_devtools_remote_$PID; adb exec-out screencap -p > dist/1-start.png
node android/smoke.js first; A=$?; adb exec-out screencap -p > dist/2-home.png
adb shell am force-stop pk.zahi.rentcars; sleep 2; adb shell am start -W -n pk.zahi.rentcars/.MainActivity; sleep 12
PID=$(adb shell pidof pk.zahi.rentcars | tr -d '\r'); adb forward tcp:9222 localabstract:webview_devtools_remote_$PID; node android/smoke.js again; B=$?; adb exec-out screencap -p > dist/3-reopened.png
adb logcat -d | grep -iE "chromium|AndroidRuntime|zahi" | tail -80 > dist/log.txt; adb emu kill; [ $A = 0 ] && [ $B = 0 ]
