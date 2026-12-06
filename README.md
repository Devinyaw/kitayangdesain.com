# Kita Yang Desain — Portfolio Website

https://kitayangdesain.com · Bahasa Indonesia (`/`) & English (`/en/`)

## Cara kerja

Semua halaman HTML **dibuat otomatis** oleh `tools/build.mjs` (tanpa dependensi).
Jangan edit file `*.html` di root, `en/`, atau `blog/` secara langsung — perubahan akan tertimpa.

| Ingin mengubah… | Edit file |
| --- | --- |
| Teks halaman (ID & EN), layanan, profil, venture, kontak | `src/content.mjs` |
| Karya portofolio, artikel blog, galeri | Panel admin (`/admin`) → `data/*.json` |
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

Field opsional berakhiran `_en` dipakai di versi Inggris; jika kosong, teks Indonesia dipakai.

- Blog: `title_en`, `excerpt_en`, `content_en`, `categoryLabel_en` — halaman artikel EN hanya dibuat bila `title_en` **dan** `content_en` terisi
- Portofolio: `title_en`, `description_en`, `result_en`, `categoryLabel_en`
- Blog/portofolio juga menerima `slug` untuk menentukan URL sendiri (default: dari judul)
