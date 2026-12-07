# Kita Yang Desain — Portfolio Website

https://kitayangdesain.com · Bahasa Indonesia (`/`) & English (`/en/`)

## Cara kerja

Semua halaman HTML **dibuat otomatis** oleh `tools/build.mjs` (tanpa dependensi).
Jangan edit file `*.html` di root, `en/`, atau `blog/` secara langsung — perubahan akan tertimpa.

| Ingin mengubah… | Edit file |
| --- | --- |
| Teks halaman (ID & EN), layanan, profil, venture, kontak | `src/content.mjs` |
| Karya portofolio, artikel blog, galeri, website hasil buatan | Panel admin (`/admin`) → `data/*.json` |
| Tampilan | `assets/css/site.css` |
| Interaksi (menu, filter, modal, form) | `assets/js/site.js` |

Lalu jalankan:

```bash
node tools/build.mjs
```

Netlify menjalankan perintah yang sama di setiap deploy (lihat `netlify.toml`),
jadi konten yang dipublikasikan lewat admin otomatis dirender ulang.

Preview lokal (butuh server karena memakai path absolut):

```bash
python -m http.server 8000   # lalu buka http://localhost:8000
```

## Yang dihasilkan build

- `index.html`, `portfolio.html`, … (ID) dan `en/*.html` (EN), dengan `hreflang`, canonical, Open Graph & JSON-LD
- `blog/<slug>.html` — satu halaman statis per artikel (bisa diindeks Google)
- `en/blog/<slug>.html` — hanya untuk artikel yang punya terjemahan
- `sitemap.xml`, `robots.txt`, `404.html`, `blog-post.html` (redirect link lama `?id=`)
- `assets/img/content/*` — gambar base64 dari JSON diekstrak menjadi file

## Konten Inggris untuk data admin

Field berakhiran `_en` dipakai di versi Inggris; jika kosong, teks Indonesia dipakai.

**Terjemahan otomatis.** Di admin cukup isi bahasa Indonesia. Saat **Deploy**, `functions/deploy.mjs` menerjemahkan
field yang baru atau berubah lewat DeepL (`functions/_lib/translate.mjs`) lalu menyimpannya ke field `_en`.
`_i18n` mencatat sidik teks Indonesia yang sudah diterjemahkan, jadi teks yang tidak berubah tidak diterjemahkan ulang.
Field `_en` yang ditulis manual (tanpa catatan `_i18n`) dibiarkan.

- Butuh environment variable Netlify `DEEPL_API_KEY` (DeepL API Free, kunci berakhiran `:fx`)
- Bila kunci kosong, kuota habis, atau DeepL error: deploy tetap jalan, versi EN memakai teks Indonesia dulu
- Yang diterjemahkan: karya (judul, deskripsi, hasil, tag), blog (judul, ringkasan, label kategori, isi HTML), website (deskripsi, tag)

- Blog: `title_en`, `excerpt_en`, `content_en`, `categoryLabel_en` — halaman artikel EN hanya dibuat bila `title_en` **dan** `content_en` terisi
- Portofolio: `title_en`, `description_en`, `result_en`, `categoryLabel_en`, `tags_en`
- Website: `description_en`, `tags_en`
- Blog/portofolio juga menerima `slug` untuk menentukan URL sendiri (default: dari judul)

## Website hasil buatan (`data/websites.json`)

Biasanya dikelola lewat tab **Website** di panel admin (tambah, edit, hapus, drag untuk urutkan, lalu Deploy).
Screenshot yang diupload lewat admin tersimpan sebagai base64 dan diekstrak build ke `assets/img/content/`.

Satu objek per website; urutan mengikuti `order`. Section otomatis disembunyikan bila daftarnya kosong.

```json
{
  "name": "Nama Website",
  "url": "https://contoh.com",
  "year": "2026",
  "tags": ["Company Profile", "E-commerce"],
  "description": "Deskripsi singkat (Indonesia).",
  "description_en": "Short description (English, opsional).",
  "image": "/assets/img/websites/contoh.webp",
  "order": 1
}
```

Screenshot disimpan di `assets/img/websites/`. Paling bagus berupa tangkapan **satu halaman penuh**
(lebar ±1280px, tinggi bebas): di kartu, gambar akan "scroll" pelan dari atas ke bawah saat disorot mouse.
