# Runbook hari ujian (SMANSASOO CBT Lock 2.0)

## H-1 (sore) atau sebelum 06:00
1. PC jembatan: pastikan **tidak masuk Sleep/Hibernate** dan Windows Update tidak dijadwalkan di jam ujian (Power & sleep: Sleep = Never saat dicolok).
2. Jalankan `monitor\start.bat`. Jendela harus menampilkan server aktif dan **tidak** ada baris `[PERINGATAN`. Bila ada, internet jembatan putus: dashboard Vercel akan basi.
3. Dari PC jembatan buka `http://localhost:3000/api/status` → `bridge:true`, `students` mendekati 0 (sudah direset). `firebaseDownSince` harus `null`.
4. Dari **HP siswa (Wi-Fi ujian)** buka `http://10.10.10.241:3000/api/status` → harus terbaca. Jika tidak, HP tidak sampai ke jembatan (firewall / Wi-Fi).
5. Dashboard `https://otp-2-0.vercel.app` (PC panitia, berinternet): tidak ada spanduk merah "DATA BASI"; lencana jembatan hijau.
6. Cek jam PC jembatan benar (OTP dihitung per menit; selisih jam = OTP salah).

## Reset
Otomatis: tiap ganti hari dan pada 06:30 dan 09:30 (ubah dengan variabel lingkungan `SESI_RESET="06:30,09:30"`). Arsip: `monitor\data-<tanggal>.json` dan `data-<tanggal>-<JJMM>.json`.
Manual (hanya dari PC jembatan): `Invoke-RestMethod -Method Post http://localhost:3000/api/reset`. Perintah ini bisa tidak mencetak apa pun; periksa dengan `/api/status`.
Server **tidak** mereset mundur saat dihidupkan ulang (aman me-restart di tengah sesi).

## Memasang perubahan (di luar jam ujian)
- `server.js`: salin ke `monitor\`, tutup jendela `start.bat`, jalankan lagi.
- `inject.html`: Moodle → Site administration → Appearance → Additional HTML → "Within HEAD"/sesuai pemasangan lama → tempel isi baru → simpan → **Purge all caches**.
- File `panitia\...`: salin; tidak perlu restart; Ctrl+F5.
- Setelah itu uji di satu HP: buka kuis uji, buka aplikasi lain 3 detik → harus terkunci; OTP biasa membuka; di dashboard muncul +1.

## Saat ujian berjalan — jangan
Mengubah kode, menyalin berkas, me-restart jembatan, atau mengganti inject. Kecuali darurat (jembatan mati): restart `start.bat` saja; data tersimpan di `data.json`.

## Gejala dan tindakan
| Gejala | Kemungkinan | Tindakan |
|---|---|---|
| Spanduk "DATA BASI" | Jembatan mati, atau internet jembatan putus | Lihat jendela `start.bat` (`[PERINGATAN`), cek internet PC jembatan; data lokal tetap lengkap di `http://localhost:3000/panitia/` |
| Siswa tak muncul di tabel | Tabel hanya menampilkan yang aktif (<10 menit) | Klik "Tampilkan semua" |
| HP siswa menunjukkan angka beda dari dashboard | Belum dijelaskan | Catat nama, jam, angka di HP; simpan `/api/status` dan berkas data; laporkan ke tim IT |
| Siswa terkunci di ≥30 | Kunci permanen | Keputusan panitia (aturan keluar belum ditetapkan) |

## Setelah ujian
Salin `monitor\data-*.json` hari itu untuk bahan evaluasi (jangan dibagikan di luar tim: berisi nama siswa).
