#!/bin/sh
# needs: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
: "${KEY_PASS:?set KEY_PASS}"; set -e; cd "$(dirname "$0")"; J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build; mkdir -p build/c
javac --release 8 -encoding UTF-8 -cp $J -d build/c $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=21 --output=build/classes.dex build/c
aapt package -f -M AndroidManifest.xml -S res -A assets -I $J -0 arsc -F build/u.apk
(cd build && aapt add u.apk classes.dex >/dev/null)
zipalign -f 4 build/u.apk build/a.apk
[ -f key.jks ] || keytool -genkeypair -keystore key.jks -storepass "$KEY_PASS" -keypass "$KEY_PASS" -alias k -keyalg RSA -keysize 2048 -validity 10000 -dname CN=Nardy
apksigner sign --ks key.jks --ks-pass env:KEY_PASS --out ../dovgi-nardy.apk build/a.apk
apksigner verify -v --min-sdk-version 21 ../dovgi-nardy.apk | head -5; zipalign -c 4 ../dovgi-nardy.apk && echo aligned; aapt dump badging ../dovgi-nardy.apk | grep -E 'package|sdk|target|launch|label:'; unzip -l ../dovgi-nardy.apk
