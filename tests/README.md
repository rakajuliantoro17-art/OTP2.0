# Uji otomatis

Satu perintah dari akar repo:

```
npm i --no-save playwright && npx playwright install chromium   # sekali saja
npm test                                                        # ±20 detik
npm run test:sesi                                               # + uji pergantian sesi nyata (±3 menit)
```

Playwright sengaja **tidak** dimasukkan ke `package.json` agar deploy Vercel tidak ikut mengunduhnya.

| Berkas | Yang dijaga |
|---|---|
| `inject.test.cjs` | Master OTP < 26 ditolak; keluar aplikasi (kasus TikTok, timer dibekukan) tetap terkunci; kilasan 0,3 dtk diabaikan; tidak dobel hitung |
| `dashboard.test.cjs` | Hanya siswa aktif; statistik; semua kolom bisa diurutkan; riwayat kejadian; spanduk DATA BASI |
| `server.test.cjs` | Hitungan hanya naik; kunci permanen di 30; `/api/me`; reset ganti hari; reset sesi (lambat) |
| `helpers.cjs` | Pembantu: server palsu, tab siswa, dashboard rakitan, server jembatan sementara |

Aturan menambah uji: setiap bug yang ditemukan saat ujian sungguhan mendapat **satu uji yang gagal dulu** sebelum diperbaiki.
Uji tidak pernah menyentuh jaringan sekolah, Firebase, atau `monitor/data.json` asli (server dijalankan di salinan sementara).
Yang **belum** bisa diuji di sini: HP sungguhan (iOS/Android), Moodle sungguhan, internet jembatan putus. Itu tetap uji manual (lihat `docs/RUNBOOK-UJIAN.md`).
