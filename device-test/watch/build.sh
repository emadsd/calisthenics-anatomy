#!/usr/bin/env bash
# Builds watch.apk with the plain Android tools.  watch/build.sh <output.apk>
set -euo pipefail
cd "$(dirname "$0")"
TOOLS="$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | sort -V | tail -1)"
JAR="$(ls -d "$ANDROID_HOME"/platforms/android-3[5-9]*/android.jar | sort -V | tail -1)"
rm -rf out && mkdir -p out/classes
"$TOOLS/aapt2" link -o out/base.apk --manifest AndroidManifest.xml -I "$JAR"
javac -nowarn --release 11 -classpath "$JAR" -d out/classes $(find src -name '*.java')
"$TOOLS/d8" --min-api 26 --lib "$JAR" --output out $(find out/classes -name '*.class')
(cd out && zip -q base.apk classes.dex)
"$TOOLS/zipalign" -f 4 out/base.apk out/aligned.apk
[ -f out/key.jks ] || keytool -genkeypair -keystore out/key.jks -storepass android -alias a -keyalg RSA -validity 1000 -dname CN=test 2>/dev/null
"$TOOLS/apksigner" sign --ks out/key.jks --ks-pass pass:android --out "$1" out/aligned.apk
echo "built $1"
