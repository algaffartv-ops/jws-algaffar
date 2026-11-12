#!/bin/bash
set -e

# 1. Detect Java Home
if [ -d "/usr/lib/jvm/java-17-openjdk-amd64" ]; then
    export JAVA_HOME="/usr/lib/jvm/java-17-openjdk-amd64"
elif [ -d "/usr/lib/jvm/java-21-openjdk" ]; then
    export JAVA_HOME="/usr/lib/jvm/java-21-openjdk"
elif [ -d "$HOME/.local/share/android-studio/jbr" ]; then
    export JAVA_HOME="$HOME/.local/share/android-studio/jbr"
fi

# 2. Detect Android SDK
if [ -d "$HOME/Android/Sdk" ]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
elif [ -d "/opt/android-sdk" ]; then
    export ANDROID_HOME="/opt/android-sdk"
else
    echo "❌ Error: Android SDK tidak ditemukan di $HOME/Android/Sdk maupun /opt/android-sdk"
    exit 1
fi

# 3. Detect Android NDK
if [ -z "$ANDROID_NDK_HOME" ] || [ ! -d "$ANDROID_NDK_HOME" ]; then
    if [ -d "$ANDROID_HOME/ndk" ]; then
        LATEST_NDK=$(ls -1d "$ANDROID_HOME/ndk"/* 2>/dev/null | sort -V | tail -n 1)
        if [ -n "$LATEST_NDK" ]; then
            export ANDROID_NDK_HOME="$LATEST_NDK"
            export NDK_HOME="$LATEST_NDK"
        fi
    fi
fi

if [ -z "$ANDROID_NDK_HOME" ] || [ ! -d "$ANDROID_NDK_HOME" ]; then
    echo "❌ Error: Android NDK belum terpasang."
    echo "Silakan pasang NDK melalui Android Studio:"
    echo "  1. Buka Android Studio (bisa ketik 'studio' di terminal)"
    echo "  2. Buka Settings -> Android SDK -> SDK Tools"
    echo "  3. Centang 'NDK (Side by side)' lalu klik Apply"
    exit 1
fi

echo "✅ Environment:"
echo "   JAVA_HOME:        $JAVA_HOME"
echo "   ANDROID_HOME:     $ANDROID_HOME"
echo "   ANDROID_NDK_HOME: $ANDROID_NDK_HOME"

# 4. Check & Init Android target if not present
if [ ! -d "src-tauri/gen/android" ]; then
    echo ""
    echo "⚙️ Menginisialisasi proyek Android (tauri android init)..."
    bun tauri android init --ci
fi

# Pastikan Banner Android TV & Icon alGaffar terpasang
if [ -d "src-tauri/icons/android" ]; then
    cp -r src-tauri/icons/android/mipmap-* src-tauri/gen/android/app/src/main/res/ 2>/dev/null || true
    cp src-tauri/icons/android/values/ic_launcher_background.xml src-tauri/gen/android/app/src/main/res/values/ 2>/dev/null || true
fi

export TOOLCHAIN=$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin
export PATH=$TOOLCHAIN:$PATH

# aarch64 (ARM 64-bit)
export CC_aarch64_linux_android=$TOOLCHAIN/aarch64-linux-android24-clang
export CXX_aarch64_linux_android=$TOOLCHAIN/aarch64-linux-android24-clang++
export AR_aarch64_linux_android=$TOOLCHAIN/llvm-ar
export RANLIB_aarch64_linux_android=$TOOLCHAIN/llvm-ranlib

# armv7 (ARM 32-bit - Polytron 2K, Coocaa, STB)
export CC_armv7_linux_androideabi=$TOOLCHAIN/armv7a-linux-androideabi24-clang
export CXX_armv7_linux_androideabi=$TOOLCHAIN/armv7a-linux-androideabi24-clang++
export AR_armv7_linux_androideabi=$TOOLCHAIN/llvm-ar
export RANLIB_armv7_linux_androideabi=$TOOLCHAIN/llvm-ranlib

TEMP_BIN_DIR=$(mktemp -d)
ln -sf $TOOLCHAIN/aarch64-linux-android24-clang $TEMP_BIN_DIR/aarch64-linux-android-clang
ln -sf $TOOLCHAIN/aarch64-linux-android24-clang++ $TEMP_BIN_DIR/aarch64-linux-android-clang++
ln -sf $TOOLCHAIN/armv7a-linux-androideabi24-clang $TEMP_BIN_DIR/arm-linux-androideabi-clang
ln -sf $TOOLCHAIN/armv7a-linux-androideabi24-clang++ $TEMP_BIN_DIR/arm-linux-androideabi-clang++
ln -sf $TOOLCHAIN/llvm-ar $TEMP_BIN_DIR/aarch64-linux-android-ar
ln -sf $TOOLCHAIN/llvm-ar $TEMP_BIN_DIR/arm-linux-androideabi-ar
ln -sf $TOOLCHAIN/llvm-ranlib $TEMP_BIN_DIR/aarch64-linux-android-ranlib
ln -sf $TOOLCHAIN/llvm-ranlib $TEMP_BIN_DIR/arm-linux-androideabi-ranlib
ln -sf $TOOLCHAIN/llvm-nm $TEMP_BIN_DIR/aarch64-linux-android-nm
ln -sf $TOOLCHAIN/llvm-nm $TEMP_BIN_DIR/arm-linux-androideabi-nm
export PATH=$TEMP_BIN_DIR:$PATH

echo ""
echo "🚀 Building PRODUCTION Universal APK for Android (aarch64 + armv7 Polytron 2K)..."
bun tauri android build --target aarch64 armv7 --apk

# Cleanup
rm -rf $TEMP_BIN_DIR

# Rename APK in gradle release folder and copy to root release folder
RELEASE_DIR="release"
mkdir -p "$RELEASE_DIR"

FOUND_APK=$(find src-tauri/gen/android/app/build/outputs/apk -type f -name "*release*.apk" 2>/dev/null | head -n 1)

echo ""
echo "=== OUTPUT FILES ==="
if [ -n "$FOUND_APK" ]; then
    APK_FOLDER=$(dirname "$FOUND_APK")
    TARGET_APK="$APK_FOLDER/jws-algaffar-tv.apk"
    mv -f "$FOUND_APK" "$TARGET_APK"
    
    # Sign APK with release keystore
    KEYSTORE="src-tauri/gen/android/app/release.keystore"
    if [ ! -f "$KEYSTORE" ] && [ -f "src-tauri/release.keystore" ]; then
        cp -f src-tauri/release.keystore "$KEYSTORE"
    fi
    
    APKSIGNER=$(find "$ANDROID_HOME/build-tools" -name "apksigner" 2>/dev/null | sort -V | tail -n 1)
    if [ -n "$APKSIGNER" ] && [ -f "$KEYSTORE" ]; then
        echo "🔏 Menandatangani APK (Signing V1 + V2 + V3)..."
        "$APKSIGNER" sign --ks "$KEYSTORE" --ks-key-alias algaffar --ks-pass pass:algaffar123 --key-pass pass:algaffar123 --min-sdk-version 21 --v1-signing-enabled true --v2-signing-enabled true "$TARGET_APK"
    fi

    cp -f "$TARGET_APK" "$RELEASE_DIR/jws-algaffar-tv.apk"
    
    echo "✅ Berhasil! File APK Signed telah dibuat di:"
    echo "   📍 Folder Build:   $TARGET_APK"
    echo "   📍 Folder Release: $RELEASE_DIR/jws-algaffar-tv.apk"
else
    find src-tauri/gen/android/app/build/outputs -name "*.apk" -o -name "*.aab" 2>/dev/null || true
fi

