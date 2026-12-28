P=it.girolami.regno3comuni
adb install -r g.apk
adb logcat -c; adb shell am start -W -n $P/it.girolami.regno.MainActivity
for i in 1 2 3 4 5 6 7 8; do sleep 30; adb exec-out screencap -p > s$i.png; done
adb shell wm size; adb shell pidof $P
adb shell dumpsys package com.google.android.webview | grep -m1 versionName
adb logcat -d | grep -i "AndroidRuntime\|chromium\|girolami\|lowmemory" | tail -150 > log.txt
adb shell dumpsys meminfo $P | head -40 > mem.txt
