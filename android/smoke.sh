#!/bin/bash
# Real app on an emulator against the test server on this machine: log in, see the page, close the app, get a phone alert.
set -x; APK=$1; export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH; mkdir -p out; IMG="system-images;android-35;google_apis;x86_64"; PKG=pk.zahi.rent.test
(node src/node.js --demo > out/server.log 2>&1 &)
(yes || true) | timeout 240 sdkmanager "$IMG" emulator platform-tools > out/sdk.log 2>&1
echo no | timeout 60 avdmanager create avd -n t -k "$IMG" --force; export ANDROID_AVD_HOME=${ANDROID_AVD_HOME:-$(dirname "$(find $HOME -name t.ini -path '*avd*' | head -1)")}
nohup emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 > out/emulator.log 2>&1 < /dev/null &
timeout 90 adb wait-for-device || { tail -30 out/emulator.log; exit 1; }
timeout 240 bash -c 'until [ "$(timeout 5 adb shell getprop sys.boot_completed | tr -d "\r")" = 1 ]; do sleep 3; done' || exit 1
sleep 8; timeout 120 adb install -r $APK || exit 1; timeout 10 adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS
timeout 60 adb shell am start -W -n $PKG/pk.zahi.rent.MainActivity; sleep 12; PID=$(timeout 10 adb shell pidof $PKG | tr -d '\r'); timeout 10 adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
timeout 20 adb exec-out screencap -p > out/1-open.png; timeout 120 node android/smoke.js login; A=$?; timeout 20 adb exec-out screencap -p > out/2-owner.png
timeout 10 adb shell input keyevent HOME; sleep 3; node android/smoke.js trip; T=$?; timeout 10 adb shell cmd jobscheduler run -f $PKG 1; sleep 8; timeout 20 adb shell dumpsys notification --noredact > out/notes.txt; grep -A40 "pkg=$PKG" out/notes.txt | grep -E "android.text|android.title" | head; grep -q "pkg=$PKG" out/notes.txt; N=$?
timeout 10 adb shell cmd statusbar expand-notifications; sleep 3; timeout 20 adb exec-out screencap -p > out/3-alert.png; timeout 20 adb logcat -d | grep -E "AndroidRuntime|FATAL" | tail -20
timeout 10 adb emu kill; pkill -f qemu-system; echo "login=$A trip=$T alert=$N"; [ $A = 0 ] && [ $T = 0 ] && [ $N = 0 ]
