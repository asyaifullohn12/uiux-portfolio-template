# Template Portofolio UI/UX

[Lihat demo langsung](https://asyaifullohn12.github.io/uiux-portfolio-template/)

[English](README.md) · **Bahasa Indonesia**

Template portofolio dua bahasa dengan HTML, CSS, JavaScript, dan Node.js. Tersedia galeri proyek interaktif, detail proyek layar penuh, riwayat pengalaman, serta tema terang dan gelap.

## Pratinjau

| Desktop · 1440 × 900 | Mobile · 390 × 844 |
| --- | --- |
| <img src="docs/screenshots/desktop.jpg" width="640" alt="Tampilan desktop profil contoh Alex Morgan"> | <img src="docs/screenshots/mobile.jpg" width="230" alt="Tampilan mobile profil contoh Alex Morgan"> |

### Transisi dari hero ke proyek

![Kartu SIATS membesar saat demo Alex Morgan bergulir ke Proyek Pilihan](docs/screenshots/hero-to-projects.gif)

## Jalankan secara lokal

Siapkan Git dan Node.js versi 22.12 atau lebih baru.

```sh
git clone https://github.com/asyaifullohn12/uiux-portfolio-template.git
cd uiux-portfolio-template
npm ci
npm run dev
```

Buka [localhost:4173](http://127.0.0.1:4173/). Setelah mengubah file di `src/`, tunggu build selesai lalu muat ulang halaman.

## Sesuaikan isi

- Ubah nama, email, dan tautan sosial di [profile.json](src/data/profile.json).
- Ubah narasi dan label di [en.json](src/locales/en.json) dan [id.json](src/locales/id.json). Jaga agar nama kunci di kedua file tetap sama.
- Ubah pengalaman dan pendidikan di [about.html](src/components/about.html) dan kedua file bahasa.
- Ubah proyek di [projects.json](src/data/projects.json) dan [folder aset](src/assets/projects/). Pertahankan tepat empat proyek berstatus `published` dengan `featured: true`. Isi `liveUrl` dengan HTTPS atau `null`.
- Ganti avatar dan potret di [folder profil](src/assets/profile/). Avatar minimal 859 × 668 piksel agar area potong favicon sesuai.

Ganti atau hapus tautan kontak contoh sebelum publikasi.

## Uji dan publikasikan

Jalankan `npm test`, lalu `npm run release -- --no-whatsapp` untuk membuat paket Cloudflare Pages. Periksa hasilnya dengan `npm run preview:release`. Unggah isi folder `cloudflare/` beserta `_headers` ke proyek Pages Anda. Rilis memberi instruksi `noindex` kepada mesin pencari.

## Lisensi

[Lisensi MIT](LICENSE) berlaku untuk kode sumber dan konfigurasi asli. Foto, ilustrasi, konten demo, dan merek pihak ketiga berada di luar cakupan lisensi kode. Ganti aset contoh sebelum menerbitkan situs Anda. Lisensi font tersedia di [fonts.css](src/styles/fonts.css).
