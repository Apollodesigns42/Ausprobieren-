#!/usr/bin/env bash
# Baut Zuckerzauber.apk ohne Gradle, nur mit den Ubuntu-Paketen
#   apt-get install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange
# Signaturschlüssel: android/zuckerzauber.keystore (wird beim ersten Lauf erzeugt,
# nicht im Repository). Mit demselben Schlüssel lassen sich spätere Versionen
# über die alte installieren, ohne dass der Spielstand verloren geht.
set -euo pipefail
cd "$(dirname "$0")"
SDK=/usr/lib/android-sdk
JAR=$SDK/platforms/android-23/android.jar
BT=$SDK/build-tools/debian
OUT=build
KS=android/zuckerzauber.keystore
PASS=${ZZ_KEYSTORE_PASS:-zuckerzauber}

rm -rf "$OUT"; mkdir -p "$OUT/gen" "$OUT/obj" "$OUT/assets/fonts"
cp src/index.html src/style.css src/engine.js src/levels-data.js src/game.js "$OUT/assets/"
cp src/fonts/*.woff2 "$OUT/assets/fonts/"

aapt package -f -m -J "$OUT/gen" -M android/AndroidManifest.xml -S android/res -I "$JAR" \
  -A "$OUT/assets" -F "$OUT/unsigned.apk" --min-sdk-version 21 --target-sdk-version 34

javac -source 8 -target 8 -Xlint:-options -encoding UTF-8 -bootclasspath "$JAR" -d "$OUT/obj" \
  $(find android/java "$OUT/gen" -name '*.java')
"$BT/dx" --dex --min-sdk-version=21 --output="$OUT/classes.dex" "$OUT/obj"
(cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null)

zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -alias zz -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" -dname "CN=Zuckerzauber" >/dev/null 2>&1
fi
apksigner sign --ks "$KS" --ks-key-alias zz --ks-pass "pass:$PASS" --key-pass "pass:$PASS" \
  --out Zuckerzauber.apk "$OUT/aligned.apk"
apksigner verify Zuckerzauber.apk
ls -la Zuckerzauber.apk
