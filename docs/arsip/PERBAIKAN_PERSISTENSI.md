# Perbaikan Persistensi Settings

## Masalah
Setelah booting/restart aplikasi, file gambar yang sudah diupload (seperti slide Ramadhan, logo, dll) hilang dari daftar. Meskipun file fisik masih tersimpan di folder `jws-assets`, konfigurasi yang menyimpan referensi ke file tersebut tidak tersimpan dengan benar.

## Penyebab
Fungsi `saveSettings()` di `src/utils/storage.ts` tidak memanggil `store.save()` setelah melakukan `store.set()`. Menurut dokumentasi Tauri Store Plugin, metode `set()` hanya mengubah data di memori, sedangkan `save()` diperlukan untuk menulis perubahan ke disk secara permanen.

## Solusi
Menambahkan `await s.save()` setelah `await s.set(key, value)` di fungsi `saveSettings()`:

```typescript
export const saveSettings = async <T>(key: string, value: T): Promise<void> => {
    try {
        const s = await getStore();
        await s.set(key, value);
        await s.save(); // ✅ Persist to disk
    } catch (error) {
        logger.error(`Failed to save ${key}`, error instanceof Error ? error : new Error(String(error)), { key });
    }
};
```

## Dampak
Dengan perbaikan ini, semua pengaturan akan tersimpan secara permanen, termasuk:
- ✅ **Slide Ramadhan** (Info Gambar)
- ✅ **Logo Masjid** (Brand Settings)
- ✅ **Media Tartil/Tarhim** (Custom Images)
- ✅ **Slideshow** (Text/Image/Video Slides)
- ✅ **Semua konfigurasi lainnya** (Petugas, Keuangan, Jadwal Takjil, dll)

## Lokasi File
### File Settings
- **Path**: `~/.local/share/al-gaffar-linux/settings.json` (Linux)
- **Format**: JSON yang menyimpan semua konfigurasi aplikasi

### File Media
- **Path**: `~/.local/share/al-gaffar-linux/jws-assets/`
- **Struktur**:
  ```
  jws-assets/
  ├── audio/
  │   ├── tartil/
  │   ├── tarhim/
  │   └── adzan/
  ├── video/
  │   └── slides/
  └── images/
      ├── tartil/
      ├── tarhim/
      ├── slides/          ← Slide Ramadhan tersimpan di sini
      └── screensaver/
  ```

## Testing
Untuk memverifikasi perbaikan:
1. Upload gambar slide Ramadhan melalui menu Settings
2. Tutup aplikasi
3. Restart aplikasi
4. ✅ Gambar yang sudah diupload masih muncul di daftar

## Catatan Teknis
- Tauri Store Plugin menggunakan pola **lazy write** untuk performa
- Tanpa `save()`, data hanya ada di memori dan hilang saat aplikasi ditutup
- Dengan `save()`, data langsung ditulis ke file JSON di disk
