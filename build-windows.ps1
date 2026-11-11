# Build Script untuk Desktop Windows (alGaffar)
Write-Host "Memulai build Windows Desktop..." -ForegroundColor Cyan

# 1. Build dengan Tauri
npx tauri build --ignore-version-mismatches

# 2. Salin hasil build ke folder release
if (!(Test-Path "release")) {
    New-Item -ItemType Directory -Path "release" | Out-Null
}

Copy-Item "src-tauri\target\release\bundle\msi\*.msi" "release\" -Force -ErrorAction SilentlyContinue
Copy-Item "src-tauri\target\release\bundle\nsis\*.exe" "release\" -Force -ErrorAction SilentlyContinue
Copy-Item "src-tauri\target\release\jws-react-tv.exe" "release\alGaffar-portable.exe" -Force -ErrorAction SilentlyContinue

Write-Host "`n✅ Build Windows selesai! File tersedia di folder release/:" -ForegroundColor Green
Get-ChildItem -Path "release" -Include *.exe,*.msi -Recurse
