P=it.girolami.regno3comuni
adb install -r g.apk
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell wm size 480x1067; adb shell wm density 187; sleep 25
adb logcat -G 16M; adb logcat -c; adb shell am start -W -n $P/it.girolami.regno.MainActivity
sleep 5; adb shell am start -n $P/it.girolami.regno.MainActivity; sleep 75; adb exec-out screencap -p > s1.png
adb shell input tap 118 262; sleep 8; adb exec-out screencap -p > s2.png
sleep 25; adb shell input swipe 118 262 118 262 120; sleep 10; adb exec-out screencap -p > s3.png
sleep 50; adb exec-out screencap -p > s4.png
adb shell input swipe 160 400 160 330 6000; adb exec-out screencap -p > s5.png
sleep 20; adb exec-out screencap -p > s6.png
adb shell input keyevent 4; sleep 10; adb exec-out screencap -p > s7.png
adb shell input keyevent 3; sleep 8; adb shell am start -n $P/it.girolami.regno.MainActivity; sleep 15; adb exec-out screencap -p > s8.png
adb shell pidof $P
adb logcat -d | grep -v "RENDER WARNING\|Import Map" | grep -i "AndroidRuntime\|chromium\|girolami\|lowmemory" | tail -300 > log.txt
adb shell dumpsys meminfo $P | head -40 > mem.txt
