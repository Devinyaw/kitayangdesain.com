# Kitayangdesain

Situs [kitayangdesain.com](https://kitayangdesain.com), Bahasa Indonesia (`/`) dan Inggris (`/en/`), dengan panel admin di `/admin/`.

## Cara kerjanya

1. Karya, artikel, website, galeri, gambar, pesan formulir, dan akun admin tersimpan di database Postgres.
2. Tombol **Terbitkan** di panel admin menyimpan perubahan ke database, lalu meminta Netlify membangun ulang situs.
3. `tools/build.mjs` membaca database dan menulis halaman HTML ke `dist/`. Hanya folder itu yang tayang.

Pengunjung hanya membuka halaman statis, jadi situs tetap cepat dan tetap online walaupun database sedang bermasalah. Bila database gagal dibaca saat build, build dihentikan dan versi yang sedang tayang tidak berubah.

## Pemasangan pertama di Netlify

1. **Database.** Pilih salah satu:
   - Netlify Database (hanya untuk paket berbasis kredit): dibuat dan disambungkan otomatis saat build, karena paket `@netlify/database` ada di `package.json`. Jangan hapus paket itu walaupun tidak dipanggil di kode.
   - Postgres lain, misalnya Neon: salin alamat koneksinya ke variabel `DATABASE_URL`.
2. **Password admin.** Jalankan `npm install`, lalu `npm run password`, dan salin hasilnya ke variabel `ADMIN_PASS_HASH`.
3. **Build hook.** *Project configuration > Developer settings > Continuous deployment > Build hooks*, buat satu untuk branch `root`, lalu salin alamatnya ke `BUILD_HOOK_URL`.
4. **Deploy.** Build pertama membuat tabel dan mengisi database dari `data/*.json`. Setelah itu `data/` tidak dipakai lagi selama database terhubung.
5. Masuk ke `/admin/` dengan nama pengguna `admin`. Di HP, admin bisa dipasang sebagai aplikasi: lihat menu Akun.

Semua variabel ada di [.env.example](.env.example).

## Di komputer sendiri

```bash
npm install
npm run dev     # situs + admin di http://localhost:8888, database lokal di .dev-data/
npm run lan     # sama, dan situsnya bisa dibuka perangkat lain di jaringan yang sama (admin tidak)
npm test        # tes otomatis
npm run build   # hanya membangun dist/
```

`npm run dev` tidak pernah menyentuh database atau situs yang tayang. Password adminnya dicetak di terminal.

## Isi folder

| Folder | Isi |
| --- | --- |
| `src/content.mjs` | Teks tetap halaman (ID dan EN), menu, daftar klien, venture |
| `assets/` | CSS, JavaScript, font, dan gambar |
| `admin/` | Panel admin |
| `functions/` | API di `/api/*` (login, konten, terbitkan, pesan, akun) |
| `tools/` | Build, server lokal, header keamanan, pembuat password |
| `data/` | Isi awal database |
| `tests/` | Tes otomatis |

## Video

Karya yang kolom **Video**-nya terisi di panel admin tampil di bagian Video. Tempel tautan video dari Google Drive, YouTube, atau Vimeo.

- Di Google Drive, setel berkasnya ke **Siapa saja yang memiliki link** dan jangan dihapus atau dipindah ke sampah. Bila aksesnya ditutup, videonya tidak bisa diputar di situs.
- Sampul video diambil dari gambar karya. Bila gambarnya kosong, build memakai cuplikan dari Drive atau YouTube.
- Pemutar baru dimuat saat pengunjung menekan video, jadi halaman tetap ringan.

## Keamanan

- Password disimpan sebagai hash bcrypt. Setelah 5 kali salah, login dari jaringan itu terkunci 15 menit. Setelah 25 kali salah dari mana pun, akun itu hanya bisa dibuka dari perangkat yang pernah dipakai masuk.
- Login admin memakai captcha Cloudflare Turnstile (`TURNSTILE_SITEKEY` dan `TURNSTILE_SECRET`). Jawabannya diperiksa di server sebelum password. Alamat situs baru perlu didaftarkan juga di widget Turnstile-nya.
- Formulir kontak menerima paling banyak 5 pesan per jaringan dan 60 pesan total per jam.
- Sesi berlaku 8 jam, tersimpan di database, dan berakhir di server saat keluar atau saat password diganti.
- Isi artikel disaring di server; skrip, SVG, dan gambar dari situs lain ditolak.
- Semua versi terbitan 14 hari terakhir tersimpan, jadi isi yang dirusak bisa dipulihkan dari menu Riwayat.
- Koneksi ke database selalu terenkripsi dan sertifikatnya diperiksa. Bila penyedia memakai sertifikat sendiri (misalnya Supabase), tambahkan `?sslmode=no-verify` pada `DATABASE_URL`.
- `tests/attacks.test.mjs` memainkan serangan (SQL injection, XSS, credential stuffing, spam, dan lainnya) terhadap fungsi yang sebenarnya.
- Header keamanan (CSP dan lainnya) ada di `tools/headers.mjs`. CSP melarang skrip inline dan skrip dari situs lain, kecuali captcha Cloudflare di halaman admin.
