---
description: Aturan baku diagnosa - jalankan perintah satu per satu dan tunggu hasil
---

# Aturan Baku: Diagnosa Satu Per Satu

## Aturan WAJIB

Saat melakukan diagnosa masalah (audio, jaringan, sistem, aplikasi, dsb):

1. **Berikan SATU perintah saja** per giliran.
2. **TUNGGU** hasil dari pengguna sebelum memberikan perintah berikutnya.
3. **ANALISIS** hasil tersebut, baru tentukan perintah berikutnya berdasarkan data nyata.
4. **JANGAN** memberikan daftar panjang perintah sekaligus.
5. **JANGAN** melompat ke kesimpulan sebelum data dari perintah sebelumnya diterima.

## Contoh SALAH (DILARANG):

```
Jalankan ini:
1. pactl list sinks
2. amixer scontents
3. pactl get-default-sink
4. amixer set Master 100%
```

## Contoh BENAR:

```
Jalankan dulu satu ini, beri saya hasilnya:

    pactl list sinks | grep -E 'Name:|Volume:|Mute:'

(Tunggu hasil, lalu tentukan langkah berikutnya berdasarkan output)
```

## Alasan

- Pengguna menjalankan perintah secara manual di terminal SSH.
- Setiap hasil perintah menentukan apakah perlu lanjut atau tidak.
- Memberikan banyak perintah sekaligus menyebabkan kebingungan dan pemborosan waktu.
- Diagnosa yang baik adalah berurutan dan berdasarkan data nyata, bukan asumsi.
