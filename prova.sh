P=it.girolami.regno3comuni
adb install -r g.apk
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -G 16M; adb logcat -c; adb shell am start -W -n $P/it.girolami.regno.MainActivity
for i in 1 2 3; do sleep 30; adb exec-out screencap -p > s$i.png; done
adb shell input tap 265 590
for i in 4 5 6 7 8 9; do sleep 35; adb exec-out screencap -p > s$i.png; done
adb shell pidof $P
adb shell dumpsys package com.google.android.webview | grep -m1 versionName
adb logcat -d | grep -v "RENDER WARNING" | grep -i "AndroidRuntime\|chromium\|girolami\|lowmemory\|EGL\|GLES\|out of mem\|emugl" | tail -400 > log.txt
adb shell dumpsys meminfo $P | head -40 > mem.txt
