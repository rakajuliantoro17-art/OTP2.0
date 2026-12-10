# SMANSASOO CBT Lock 2.0 — panduan untuk agen AI dan pengembang

Sistem kunci + pemantauan ujian Moodle 4.x untuk SMAN 1 Sooko, Mojokerto. Pemilik/penyetuju: **Pak Raka** (tim IT).
Bahasa kerja: **Indonesia**. Komit dan dokumen dalam bahasa Indonesia.

## Arsitektur singkat
- `moodle/inject.html` — ditempel di Moodle (Additional HTML). Berjalan di HP/laptop siswa: kunci layar, hitung pelanggaran, OTP. Ambang: AMAN 0–10, PERINGATAN 11–25, KRITIS 26–29 (hanya Master OTP), TERKUNCI ≥30. Di bawah 26 hanya OTP biasa diterima.
- `monitor/server.js` — "jembatan" di PC `10.10.10.241:3000` (jalankan `monitor/start.bat`). Menerima `/api/report`, menyimpan `data.json`, reset otomatis ganti hari + per sesi (`SESI_RESET`, bawaan 06:30 dan 09:30), mencerminkan ke Firebase tiap ±10 dtk. Endpoint: `/api/report`, `/api/me`, `/api/status`, `/api/students`, `/api/reset` (dua terakhir hanya lokal).
- `panitia/` — dashboard panitia (HTML + JS murni), di Vercel `https://otp-2-0.vercel.app`, membaca Firebase `/students`; dari PC jembatan membaca SSE lokal (`window.CBT_LOCAL`). `js/ui.js` tampilan, `js/realtime.js` data.
- `sephia/` — pembaca notifikasi suara (tahap lanjut, cabang terpisah; jangan digabung ke `main` tanpa persetujuan).
- `api/` fungsi Vercel; `firebase/` aturan dan skema; `docs/` dokumen desain; `tests/` uji otomatis.
- Jaringan Wi-Fi ujian **tidak punya internet**: HP siswa hanya bicara ke jembatan di LAN. Dashboard Vercel hanya terbaca dari jaringan berinternet.

## Cara menjalankan uji
```
npm i --no-save playwright && npx playwright install chromium   # sekali
npm test
```
Wajib hijau sebelum commit. Detail di `tests/README.md`.

## Aturan tetap (tidak boleh dilanggar tanpa persetujuan Pak Raka)
1. **Jangan ubah kode, deploy, atau uji yang menyentuh siswa saat ujian berlangsung.** Ujian: dua sesi per hari, masuk 06:45 dan 09:45. Perubahan dikerjakan di cabang, diuji, lalu menunggu di luar jam ujian.
2. **Angka yang ditampilkan atau diucapkan SEPHIA selalu dari dashboard**, bukan hasil model bahasa.
3. **AI hanya membaca**: tidak membuat OTP, tidak membuka kunci, tidak mengubah data siswa, tidak menulis ke Firebase/Moodle.
4. **Nama siswa tidak keluar dari jaringan lokal** (model AI lokal, tanpa kirim nama ke layanan luar).
5. **Setiap perubahan `inject.html` atau `monitor/server.js` butuh pemasangan manual**: tempel ulang inject di Moodle (Additional HTML) + Purge caches; salin `server.js` ke PC jembatan + restart `start.bat`. Selalu sebutkan ini di ringkasan perubahan.
6. Jangan menyatakan "selesai" tanpa uji. Yang belum teruji di HP/Moodle sungguhan ditulis jelas sebagai **belum teruji**.
7. Jangan menyimpan rahasia di repo. (Catatan: secret TOTP `SOOKO_HEBAT_2026` sudah ada di repo publik dan terkirim ke setiap siswa — kelemahan yang diketahui, backlog #1: pindahkan pengecekan OTP ke server.)

## Alur kerja perubahan
cabang `fitur/<nama>` → ubah → `npm test` hijau → tambah uji untuk bug/fitur → pratinjau Vercel → **Pak Raka mencoba dan menyetujui** → gabung ke `main` di luar jam ujian → pasang manual bila menyentuh inject/server → catat di `docs/` bila keputusan desain.
Commit: pesan ringkas bahasa Indonesia; tambahkan baris atribusi yang diminta sesi.

## Lokasi di PC jembatan
Folder `C:\Users\Server 11CBT\Documents\OTP2.0-terbaru\OTP2.0\`: `monitor\server.js` (restart `start.bat`); `panitia\js\ui.js`, `panitia\js\realtime.js`, `panitia\components\table.html` (tanpa restart; Ctrl+F5).

## Hal yang masih belum diketahui (jangan mengarang)
- Ponsel menampilkan 11 pelanggaran sementara dashboard hanya 4 (belum dijelaskan).
- 217 dari 232 pelanggar hanya punya tepat 1 pelanggaran (penyebab belum diketahui).
- Penyebab dashboard beku sejak 26 Nov ±10:50 (dugaan: internet jembatan putus).
- Uji nyata inject 3.0 di HP dan pergantian sesi di ujian sungguhan belum dilaporkan.
Daftar lengkap dan prioritas: dokumen "Masukan untuk rapat evaluasi AI dan pengembangan SEPHIA".

## Peran agen (`.claude/agents/`)
`pengembang` (menulis perubahan di cabang), `penguji` (menulis dan menjalankan uji, mencoba merusak), `peninjau-keamanan` (menilai diff terhadap aturan di atas). Pengembang tidak boleh menyetujui kerjanya sendiri; persetujuan akhir tetap Pak Raka.
