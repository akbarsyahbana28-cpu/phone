# AKBAR – Toko iPhone (sampai Tahap 5)

Website statis: HTML + CSS + Vanilla JavaScript. Tanpa backend dan tanpa pembayaran online.

## Struktur
```
AKBAR/
├── index.html        kerangka halaman beranda/katalog/detail (tanpa CSS/JS di dalamnya)
├── compare.html      halaman perbandingan produk (Tahap 5)
├── css/style.css     seluruh tampilan (beranda, katalog, detail, perbandingan)
├── js/products.js    seluruh data & struktur: STORE, SERIES, PRODUCTS, SPEC_LABELS, COMPARE_GROUPS, PROMOS, SERVICES
├── js/compare-store.js  daftar perbandingan (LocalStorage), tombol, notifikasi, badge, bar bawah (dipakai index & compare)
├── js/app.js         rendering beranda, pencarian, filter, urutan, detail produk
├── js/compare.js     rendering halaman compare.html
├── js/products.demo.js  data FIKTIF opsional untuk menguji filter & perbandingan
├── assets/images/    gambar produk, seri, hero, logo
└── README.md
```
Urutan pemuatan (jangan dibalik): `css/style.css` -> `js/products.js` -> `js/compare-store.js` -> `js/app.js` (index.html) atau `js/compare.js` (compare.html).

## Menjalankan
- Cepat: klik dua kali `index.html`. Catatan: fitur perbandingan memakai LocalStorage yang dibagi antara `index.html` dan `compare.html`; di Chromium (Chrome/Edge) hal ini sudah diuji dan berjalan dari file, tetapi browser lain (mis. Firefox) bisa memperlakukan tiap file sebagai asal berbeda sehingga pilihan tidak terbawa. Untuk perbandingan, gunakan local server.
- Local server (disarankan): di dalam folder `AKBAR` jalankan
  `python3 -m http.server 8000`, lalu buka http://localhost:8000
  (atau pakai ekstensi Live Server di VS Code).

## Menambah seri iPhone baru
Di `js/products.js`, tambahkan objek di `SERIES`:
```js
{ id: "iphone-18", name: "iPhone 18 Series", tagline: "Seri terbaru", image: null }
```

## Menambah produk iPhone baru
Tambahkan objek di `PRODUCTS` (contoh):
```js
{
  id: "iphone-18-pro",              // unik, huruf kecil, tanpa spasi
  series: "iphone-18",              // harus sama dengan id di SERIES
  name: "iPhone 18 Pro",
  isNew: true,                      // true = tampil di "Produk Terbaru"
  badge: null,                      // teks tag kecil, mis. "Baru"
  image: "assets/images/iphone-18-pro.webp",   // atau null untuk placeholder
  gallery: [],
  variants: [
    { storage: "256GB", price: 20000000 },     // price: null = "Harga menyusul"
    { storage: "512GB", price: 24000000 }
  ],
  colors: [ { name: "Hitam", hex: "#1d1d1f" } ],
  description: "",                  // paragraf info produk (opsional)
  highlights: [],                   // poin keunggulan (opsional) = "Fitur unggulan" di perbandingan
  specs: { ukuran_layar: "...", chip: "...", kamera_belakang: "...", baterai: "..." },   // daftar kunci lengkap: lihat Tahap 4 & 5
  stock: true,                      // true / false / null (tidak ditampilkan)
  verified: true                    // false = tampil label "Placeholder"
}
```
Simpan, lalu refresh browser. Desain tidak perlu diubah.

## Catatan
- Gambar: taruh file di `assets/images/`. Path salah otomatis kembali ke placeholder.
- Matikan semua label placeholder: `STORE.showPlaceholderLabels = false`.
- Periksa console browser (F12) bila ada data yang salah; peringatan data akan muncul di sana.
- Belum ada: keranjang yang berfungsi, checkout WhatsApp (Tahap 6–7).

## Fitur Tahap 3 – Pencarian, Filter, Urutan (section "Katalog")
- Pencarian langsung saat mengetik: mengenali nama produk dan seri ("17 pro", "iphone 16", "16pro"). Tombol ✕ atau tombol Esc menghapus kata.
- Filter: seri, kapasitas, warna, rentang harga (min/maks), ketersediaan stok. Semua opsi dibuat otomatis dari `products.js`.
- Urutan: Terbaru (urutan SERIES lalu urutan PRODUCTS), harga terendah, harga tertinggi, nama A–Z.
- Pencarian + semua filter bisa dipakai bersamaan (antar-filter = DAN, dalam satu filter = ATAU).
- Produk dengan harga `null` tidak dianggap Rp0: tidak ikut saat filter harga aktif dan selalu di urutan akhir saat urut harga.
- Filter warna/harga/stok menampilkan "Data ... belum tersedia" bila datanya masih kosong. Tidak ada data yang dikarang.
- Klik kartu seri di "Pilih Seri iPhone" langsung memfilter katalog; ikon cari di header menuju kolom pencarian.

## Cara menguji filter harga/warna/stok
Data asli masih kosong (harga `null`, warna `[]`, stok `null`), jadi ketiga filter itu tampil nonaktif.
Untuk mencobanya: isi data di `products.js`, atau sementara muat data demo fiktif dengan menambahkan
`<script src="js/products.demo.js"></script>` di `index.html` setelah `products.js` dan sebelum `app.js`. Hapus lagi setelah selesai.

## Fitur Tahap 4 – Halaman Detail Produk
- Tombol/judul/gambar produk membuka detail di URL `index.html#/produk/<id>` (mis. `#/produk/iphone-17-pro-max`). URL bisa dibagikan dan di-refresh; pilihan kapasitas dan warna ikut tersimpan di URL (`?storage=512GB&color=biru`).
- Isi halaman: galeri + thumbnail (panah, tombol ←/→, geser di layar sentuh), nama & seri, harga per kapasitas, pilihan kapasitas (dari `variants`), pilihan warna (dari `colors`), status stok, tombol "Tambah ke Keranjang" (hanya visual, nonaktif), informasi produk, spesifikasi, breadcrumb, dan tombol kembali ke katalog.
- Tombol Kembali ke Katalog (atau tombol Back browser) mengembalikan Anda ke katalog beserta pencarian/filter yang tadi dipakai.
- Tidak ada data yang dikarang: harga `null` -> "Harga menyusul"; tanpa gambar -> placeholder; spesifikasi kosong -> "Spesifikasi belum tersedia" (hanya baris yang terisi yang tampil); stok `null` -> "Informasi stok belum tersedia".

### Mengisi data detail (di `products.js`)
- Foto: `image` (utama) + `gallery: ["assets/images/a.webp", ...]`. Foto per warna (opsional): `colors: [{ name, hex, image }]` — memilih warna akan menampilkan foto itu.
- Spesifikasi: `specs: { ukuran_layar, jenis_layar, resolusi_layar, chip, ram, kamera_belakang, kamera_depan, baterai, os, konektivitas, dimensi, berat }` (teks atau daftar). Kunci lama `layar` dan `kamera` masih didukung. Nama baris diatur di `SPEC_LABELS`; kunci tambahan otomatis ikut tampil.
- Informasi: `description` (paragraf) dan `highlights` (poin). Seri, kapasitas, dan warna ditampilkan otomatis dari data.
- Stok per kapasitas (opsional): `variants: [{ storage: "256GB", price: ..., stock: true }]`; jika tidak diisi, memakai `stock` produk.

### Cara menguji
1. Jalankan local server, buka katalog, klik "Lihat Detail" (atau gambar/judul produk).
2. Dengan data asli: harga "Harga menyusul", pilihan kapasitas berpindah (URL ikut berubah), spesifikasi "belum tersedia", stok "belum tersedia", foto berupa placeholder yang bisa digeser.
3. Dengan data demo (`<script src="js/products.demo.js"></script>` sebelum `app.js`): coba iPhone 17 Pro Max (harga berubah per kapasitas, ganti warna = ganti foto, 8 baris spesifikasi), iPhone 17 Pro (spesifikasi sebagian, 1TB = stok habis), iPhone 14 (tanpa data).
4. Salin URL detail ke tab baru atau refresh: produk, kapasitas, dan warna tetap sama. ID yang salah menampilkan "Produk tidak ditemukan".

## Fitur Tahap 5 – Perbandingan Produk iPhone

### Memilih produk
- Tombol **Bandingkan** ada di setiap kartu produk (Produk Terbaru dan Katalog) dan di halaman detail. Memakai ID produk sebagai identitas.
- Maksimal **3** produk. Produk terpilih diberi indikator: bingkai biru + centang di kartu, dan tombol berubah menjadi "✓ Dibandingkan". Klik lagi untuk membatalkan.
- Produk yang sama tidak bisa dipilih dua kali (kartu yang sama di "Produk Terbaru" dan "Katalog" selalu sinkron). Memilih produk ke-4 ditolak dan muncul notifikasi.
- Jumlah pilihan tampil di badge ikon perbandingan (header) dan di bar di bagian bawah layar (`n/3`, nama produk dengan ✕ untuk menghapus, tombol "Hapus Semua" dan "Bandingkan (n)").
- Daftar disimpan di LocalStorage (kunci `akbar:compare`, berisi array ID) sehingga bertahan setelah refresh dan ikut diperbarui di tab lain. ID yang tidak ada di `products.js`, duplikat, atau melebihi 3 dibuang otomatis; data rusak tidak menyebabkan error.

### Halaman `compare.html`
- Bisa dibuka langsung; membaca daftar dari LocalStorage dan data dari `products.js`.
- **Informasi utama**: foto, nama, seri, harga ("Mulai dari", atau "Harga menyusul"), pilihan kapasitas beserta harga per kapasitas, pilihan warna, stok (per kapasitas bila datanya ada).
- **Spesifikasi** (struktur di `COMPARE_GROUPS`, `products.js`): ukuran/jenis/resolusi layar, chipset, RAM, kamera belakang, kamera depan, kapasitas baterai, konektivitas, sistem operasi, dimensi, berat, dan fitur unggulan (dari `highlights`). Kunci `specs` lain yang tidak terdaftar otomatis tampil di grup "Spesifikasi Lainnya" bila ada isinya.
- Data yang kosong selalu tampil **"Informasi belum tersedia"**; tidak ada yang dikarang. Baris opsional (kunci lama `layar`/`kamera`) hanya tampil bila ada produk yang punya datanya.
- **Penanda "Berbeda"**: baris diberi penanda bila minimal dua produk punya nilai tersedia dan nilainya berbeda (urutan daftar tidak diperhitungkan; data kosong tidak dianggap beda). Ini hanya penanda perbedaan, tidak ada label "lebih baik". Kotak "Hanya tampilkan perbedaan" menyaring baris.
- Interaksi: Hapus per produk, Hapus Semua, Lihat Detail (membuka `index.html#/produk/<id>`), Kembali ke Katalog. Perubahan langsung terlihat tanpa reload. Tanpa produk: empty state dengan tombol kembali ke katalog.
- Desktop: hingga 3 kolom berdampingan. Mobile/tablet: tabel dapat digulir ke samping, kolom label tetap terlihat (sticky), tombol disusun vertikal dan tidak saling menimpa.

### Perubahan struktur (Tahap 5)
- File baru: `compare.html`, `js/compare-store.js`, `js/compare.js`.
- `products.js`: hanya struktur — `SPEC_LABELS` diperluas (kunci baru) dan `COMPARE_GROUPS` ditambahkan. Tidak ada data produk yang diisi atau diubah.
- `app.js`: tombol Bandingkan di kartu & detail. `index.html`: ikon perbandingan di header, tautan footer, dan satu `<script>`. `style.css`: gaya Tahap 5 ditambahkan di akhir.

### Cara menguji
1. Jalankan local server, buka katalog. Klik "Bandingkan" pada 1, 2, lalu 3 produk: badge, bar bawah, dan tanda di kartu ikut berubah. Coba produk ke-4: muncul notifikasi dan daftar tetap 3.
2. Batalkan lewat tombol, lewat ✕ di bar, dan lewat "Hapus Semua". Refresh: pilihan tetap ada.
3. Buka detail produk: tombol Bandingkan ada dan sinkron. Klik ikon perbandingan di header (atau buka `compare.html` langsung).
4. Dengan data asli hampir semua sel bertuliskan "Informasi belum tersedia". Untuk melihat tampilan terisi, muat `js/products.demo.js` (data FIKTIF) sebelum `compare-store.js` di `index.html` **dan** `compare.html`, lalu hapus lagi setelah selesai.
5. Uji mobile (lebar 375px): tabel bisa digeser, kolom label tetap terlihat, tombol tidak bertumpuk.
6. Tidak boleh ada error di console browser (F12).

### Batasan
- Hanya perbandingan. Keranjang, checkout, dan WhatsApp dikerjakan di Tahap 6–7.
- Perbandingan belum bisa dibagikan lewat URL (daftar tersimpan di browser masing-masing).
