#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

export PATH="$SCRIPT_DIR/node_modules/.bin:$HOME/.bun/bin:$HOME/.cargo/bin:$PATH"

if [ ! -x "$SCRIPT_DIR/node_modules/.bin/tauri" ]; then
    echo "📦 Menginstal dependensi node_modules..."
    bun install
fi

# Fallback pkg-config & symlink untuk Debian/Ubuntu jika paket -dev (libasound2-dev / libudev-dev) belum terpasang
SYSROOT_DIR="$SCRIPT_DIR/src-tauri/.sysroot"
if [ -d "/usr/lib/x86_64-linux-gnu" ]; then
    mkdir -p "$SYSROOT_DIR/pkgconfig" "$SYSROOT_DIR/lib"
    if [ -e "/usr/lib/x86_64-linux-gnu/libasound.so.2" ] && [ ! -e "/usr/lib/x86_64-linux-gnu/pkgconfig/alsa.pc" ]; then
        ln -sf /usr/lib/x86_64-linux-gnu/libasound.so.2 "$SYSROOT_DIR/lib/libasound.so"
        printf "Name: alsa\nDescription: ALSA\nVersion: 1.2.0\nLibs: -L%s/lib -lasound\nCflags:\n" "$SYSROOT_DIR" > "$SYSROOT_DIR/pkgconfig/alsa.pc"
    fi
    if [ -e "/usr/lib/x86_64-linux-gnu/libudev.so.1" ] && [ ! -e "/usr/lib/x86_64-linux-gnu/pkgconfig/libudev.pc" ]; then
        ln -sf /usr/lib/x86_64-linux-gnu/libudev.so.1 "$SYSROOT_DIR/lib/libudev.so"
        printf "Name: libudev\nDescription: libudev\nVersion: 255\nLibs: -L%s/lib -ludev\nCflags:\n" "$SYSROOT_DIR" > "$SYSROOT_DIR/pkgconfig/libudev.pc"
    fi
    export PKG_CONFIG_PATH="$SYSROOT_DIR/pkgconfig:${PKG_CONFIG_PATH:-}"
fi

echo "Starting JWS TV Dev Mode with XWayland Compatibility..."
GDK_SCALE=2 GDK_BACKEND=x11 "$SCRIPT_DIR/node_modules/.bin/tauri" dev
