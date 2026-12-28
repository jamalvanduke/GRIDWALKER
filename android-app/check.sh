#!/bin/sh
# Installs the built app on the running emulator, starts it and checks it.
set -e
adb install -r "$1"
adb shell am start -W -n io.github.jamalvanduke.gridwalkers/.MainActivity
sleep 20
pid=$(adb shell pidof io.github.jamalvanduke.gridwalkers | tr -d '\r')
[ -n "$pid" ] || { echo "::error::the app stopped after starting"; adb logcat -d | tail -80; exit 1; }
adb forward tcp:9222 localabstract:webview_devtools_remote_"$pid"
node android-app/check-on-device.mjs || {
  # say why on the run page, where it can be read without signing in
  timeout 30 adb logcat -d | grep -E "FATAL|Fatal signal|Abort message|Renderer process|renderer.*(crash|gone|kill)|lowmemorykiller|GPU process|ANR in|Process .*gridwalkers.* died" | tail -8 | sed "s/^/::error::LOG /"
  exit 1
}
