#!/usr/bin/env bash
# Baut die Android-App ohne Gradle, nur mit den Ubuntu-Paketen
#   sudo apt-get install aapt dalvik-exchange zipalign apksigner android-sdk-platform-23 openjdk-17-jdk
# Ergebnis: dist/Prospekte.apk
set -euo pipefail
cd "$(dirname "$0")"
SDK_JAR=${SDK_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
KEYSTORE=${KEYSTORE:-$HOME/.android/prospekte.keystore}

rm -rf build && mkdir -p build/classes build/assets dist
cp ../prospekte/index.html ../prospekte/icon.svg build/assets/

javac --release 8 -nowarn -cp "$SDK_JAR" -d build/classes $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=21 --output=build/classes.dex build/classes

aapt package -f -M AndroidManifest.xml -S res -A build/assets -I "$SDK_JAR" -F build/unsigned.apk
(cd build && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 build/unsigned.apk build/aligned.apk

if [ ! -f "$KEYSTORE" ]; then
  mkdir -p "$(dirname "$KEYSTORE")"
  keytool -genkeypair -keystore "$KEYSTORE" -storepass prospekte -keypass prospekte \
    -alias prospekte -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Prospekte" >/dev/null
fi
apksigner sign --ks "$KEYSTORE" --ks-pass pass:prospekte --ks-key-alias prospekte \
  --out dist/Prospekte.apk build/aligned.apk
apksigner verify --print-certs dist/Prospekte.apk | head -1
ls -la dist/Prospekte.apk
