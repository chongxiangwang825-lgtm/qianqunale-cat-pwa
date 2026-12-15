#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="$ANDROID_HOME/build-tools/35.0.0"
PLATFORM_JAR="$ANDROID_HOME/platforms/android-35/android.jar"

VERSION_NAME="${1:-1.0.0}"
OUT_DIR="$SCRIPT_DIR/build"
WWW_DIR="$SCRIPT_DIR/app/src/main/assets/www"
RES_DIR="$SCRIPT_DIR/app/src/main/res"
MANIFEST="$SCRIPT_DIR/app/src/main/AndroidManifest.xml"
JAVA_SRC="$SCRIPT_DIR/app/src/main/java"
KEYSTORE="${KEYSTORE_PATH:-$HOME/.android/qianqunale-release.jks}"
KEY_ALIAS="qianqunale"
KEY_PASS="${KEYSTORE_PASS:-qianqunale2026}"

rm -rf "$OUT_DIR" "$WWW_DIR"
mkdir -p "$OUT_DIR/res-compiled" "$OUT_DIR/gen" "$OUT_DIR/classes" "$OUT_DIR/dex" "$WWW_DIR/assets"

# 1. Sync latest web PWA assets into Android offline assets/www/
cp "$REPO_DIR/index.html" "$REPO_DIR/styles.css" "$REPO_DIR/app.js" "$WWW_DIR/"
cp "$REPO_DIR/assets/kitty-avatar.webp" "$REPO_DIR/assets/kitty-cover.webp" "$WWW_DIR/assets/"

# 2. Ensure signing keystore exists
if [ ! -f "$KEYSTORE" ]; then
  mkdir -p "$(dirname "$KEYSTORE")"
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storetype PKCS12 \
    -storepass "$KEY_PASS" \
    -keypass "$KEY_PASS" \
    -alias "$KEY_ALIAS" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=QianQuNaLe Cat, OU=Mobile, O=QianQuNaLe, L=Shanghai, S=Shanghai, C=CN"
fi

# 3. Compile Android resources with aapt2
"$BUILD_TOOLS/aapt2" compile --dir "$RES_DIR" -o "$OUT_DIR/resources.zip"

# 4. Link resources, manifest, and offline assets into unsigned base APK + generate R.java
"$BUILD_TOOLS/aapt2" link \
  -o "$OUT_DIR/app-unaligned.apk" \
  -I "$PLATFORM_JAR" \
  --manifest "$MANIFEST" \
  --java "$OUT_DIR/gen" \
  -A "$SCRIPT_DIR/app/src/main/assets" \
  --min-sdk-version 24 \
  --target-sdk-version 35 \
  "$OUT_DIR/resources.zip"

# 5. Compile Java sources (targeting Java 11 bytecode for d8)
find "$JAVA_SRC" "$OUT_DIR/gen" -name "*.java" > "$OUT_DIR/sources.list"
javac --release 11 \
  -encoding UTF-8 \
  -classpath "$PLATFORM_JAR" \
  -d "$OUT_DIR/classes" \
  @"$OUT_DIR/sources.list"

# 6. Convert bytecode to Dalvik DEX with d8
find "$OUT_DIR/classes" -name "*.class" > "$OUT_DIR/classes.list"
"$BUILD_TOOLS/d8" \
  --release \
  --min-api 24 \
  --lib "$PLATFORM_JAR" \
  --output "$OUT_DIR/dex" \
  $(cat "$OUT_DIR/classes.list")

# 7. Pack classes.dex uncompressed into APK for optimal ART mmap on Android 9-16
(cd "$OUT_DIR/dex" && zip -q -0 -u "$OUT_DIR/app-unaligned.apk" classes.dex)

# 8. Zipalign APK on 4-byte boundary
"$BUILD_TOOLS/zipalign" -f -p 4 "$OUT_DIR/app-unaligned.apk" "$OUT_DIR/app-aligned.apk"

# 9. Sign APK with v1 + v2 + v3 schemes for Android 7–16 compatibility
FINAL_APK="$OUT_DIR/qianqunale-cat-v${VERSION_NAME}.apk"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KEY_PASS" \
  --key-pass "pass:$KEY_PASS" \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "$FINAL_APK" \
  "$OUT_DIR/app-aligned.apk"

# 10. Verify APK alignment and signature
"$BUILD_TOOLS/zipalign" -c 4 "$FINAL_APK"
"$BUILD_TOOLS/apksigner" verify --verbose "$FINAL_APK"
ls -lh "$FINAL_APK"
echo "SUCCESS: $FINAL_APK"
