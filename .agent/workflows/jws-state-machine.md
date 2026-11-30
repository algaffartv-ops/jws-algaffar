---
description: Workflow untuk implementasi state machine JWS (30 states)
---

# JWS State Machine Workflow

> Catatan: dokumen historis. Implementasi aktual ada di `src/contexts/appState/` (30 state, fungsi murni `processStateMachine`). Lihat skill `jws-algaffar`.

## Prerequisites
- Project sudah berjalan dengan `bun run tauri dev`
- Prayer times sudah tersedia di `PrayerTimeContext`
- Tauri Store sudah berfungsi untuk persistence

## Phase 1: Core State Machine

### 1. Create State Types
```bash
# File: src/types/appState.ts
```
Definisikan:
- `AppState` union type (30 states)
- `PrayerId` type (fajr, dhuhr, asr, maghrib, isha)
- `AppStateConfig` interface (durasi, settings)

### 2. Create State Context
```bash
# File: src/contexts/AppStateContext.tsx
```
- Gunakan `useReducer` untuk state transitions
- Integrate dengan `PrayerTimeContext` untuk waktu sholat
- Expose `currentState`, `currentPrayer`, `countdown`, `transition()`

### 3. Create State Machine Hook
```bash
# File: src/hooks/useStateMachine.ts
```
Logic untuk:
- Watch `now` vs prayer times
- Trigger transitions berdasarkan kondisi
- Handle countdown updates setiap detik

// turbo
## Phase 2: Fullscreen Components

### 4. Create Fullscreen Components
```bash
# Files:
# - src/components/Screens/FullScreenAdzan.tsx
# - src/components/Screens/FullScreenIqomah.tsx
# - src/components/Screens/FullScreenSholat.tsx
# - src/components/Screens/ScreenSaver.tsx
```

Setiap fullscreen component:
- Fixed position, z-index tinggi
- Countdown display
- Transisi fade in/out

### 5. Update App.tsx
Render component berdasarkan `currentState`:
```tsx
{currentState === 'standby' && <MainScreen />}
{currentState === 'adzan' && <FullScreenAdzan />}
// etc...
```

## Phase 3: Audio Integration

### 6. Create Audio Player
```bash
# File: src/components/Audio/AudioPlayer.tsx
```
- Pre-load audio files
- Play/pause/stop controls
- Event listener untuk audio ended (trigger state transition)

### 7. Add Audio Assets
```bash
# Directory: src/assets/audio/
# - tartil/fajr.mp3, dhuhr.mp3, etc.
# - tarhim/fajr.mp3, dhuhr.mp3, etc.
# - adzan/default.mp3 atau per-sholat
```

## Phase 4: Settings

### 8. Update Prayer Settings
Tambahkan ke `types/prayerSettings.ts`:
- `tartilDuration` (default: 20 menit)
- `iqomahDuration` per sholat
- `sholatDuration` per sholat
- `isAdzan` per sholat (boolean)
- `screensaverStart` / `screensaverEnd`

### 9. Update Settings Form
Tambahkan input di `SettingsModal` untuk settings baru

## Testing Checklist
- [ ] Standby → Tartil saat -20 menit
- [ ] Tartil → Tarhim saat audio tartil selesai
- [ ] Tarhim → Adzan saat waktu sholat tiba
- [ ] Adzan → Menunggu Iqomah (jika isAdzan=true)
- [ ] Adzan → Standby (jika isAdzan=false)
- [ ] Menunggu Iqomah → Pelaksanaan Sholat
- [ ] Pelaksanaan Sholat → Standby
- [ ] Screensaver aktif 21:30-03:00
