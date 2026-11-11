# Build Script untuk Android APK (alGaffar)
param (
    [switch]$Release = $false
)

Write-Host "Memulai build Android APK..." -ForegroundColor Cyan

# 1. Setup Environment Variables untuk Windows
$env:JAVA_HOME = "C:\Users\aryan\scoop\apps\openjdk17\current"
$env:ANDROID_HOME = "C:\Users\aryan\AppData\Local\Android\Sdk"
$env:NDK_HOME = "C:\Users\aryan\AppData\Local\Android\Sdk\ndk\27.1.12297006"
$env:ANDROID_NDK_HOME = "C:\Users\aryan\AppData\Local\Android\Sdk\ndk\27.1.12297006"

# 2. Build APK
if ($Release) {
    Write-Host "Mode: Release..." -ForegroundColor Yellow
    npx tauri android build --apk --target aarch64 --ignore-version-mismatches
} else {
    Write-Host "Mode: Debug..." -ForegroundColor Yellow
    npx tauri android build --debug --apk --target aarch64 --ignore-version-mismatches
}

# 3. Salin hasil build ke folder release
if (!(Test-Path "release")) {
    New-Item -ItemType Directory -Path "release" | Out-Null
}

$apk = Get-ChildItem -Path "src-tauri\gen\android\app\build\outputs\apk" -Recurse -Filter "*.apk" | Select-Object -First 1
if ($apk) {
    Copy-Item $apk.FullName "release\jws-algaffar-tv.apk" -Force
    Write-Host "`n✅ Build Android selesai! File tersedia di release\jws-algaffar-tv.apk" -ForegroundColor Green
} else {
    Write-Host "`n⚠️ Build selesai tetapi file APK tidak ditemukan di folder outputs." -ForegroundColor Yellow
}
