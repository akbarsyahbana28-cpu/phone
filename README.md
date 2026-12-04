# AKBAR – Toko iPhone (versi final, Tahap 8)

Website statis: HTML + CSS + Vanilla JavaScript. Tanpa backend dan tanpa pembayaran online. Pesanan dikirim lewat WhatsApp.

## Struktur
```
AKBAR/
├── index.html        kerangka halaman beranda/katalog/detail (tanpa CSS/JS di dalamnya)
├── compare.html      halaman perbandingan produk (Tahap 5)
├── cart.html         halaman keranjang belanja (Tahap 6)
├── checkout.html     formulir pemesanan + ringkasan, kirim ke WhatsApp (Tahap 7)
├── css/style.css     seluruh tampilan (beranda, katalog, detail, perbandingan)
├── js/products.js    seluruh data & struktur: STORE, SERIES, PRODUCTS, SPEC_LABELS, COMPARE_GROUPS, PROMOS, SERVICES
├── js/compare-store.js  daftar perbandingan (LocalStorage), tombol, notifikasi, badge, bar bawah (dipakai index & compare)
├── js/cart-store.js  keranjang (LocalStorage), aturan validasi, badge header, tombol kartu (dipakai index, compare, cart)
├── js/app.js         rendering beranda, pencarian, filter, urutan, detail produk, tombol keranjang
├── js/compare.js     rendering halaman compare.html
├── js/cart.js        rendering halaman cart.html
├── js/checkout.js    validasi data, ringkasan, pesan WhatsApp untuk checkout.html
├── js/products.demo.js  data FIKTIF opsional untuk menguji filter & perbandingan
├── assets/images/    gambar produk, seri, hero, logo
└── README.md
```
Urutan pemuatan (jangan dibalik): `css/style.css` -> `js/products.js` -> `js/compare-store.js` -> `js/cart-store.js` -> `js/app.js` (index.html), `js/compare.js` (compare.html), `js/cart.js` (cart.html), atau `js/checkout.js` (checkout.html).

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
- Keranjang (Tahap 6) dan checkout WhatsApp (Tahap 7) sudah berfungsi, tetapi butuh harga di `products.js`.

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
- Isi halaman: galeri + thumbnail (panah, tombol ←/→, geser di layar sentuh), nama & seri, harga per kapasitas, pilihan kapasitas (dari `variants`), pilihan warna (dari `colors`), status stok, tombol "Tambah ke Keranjang" (aktif sejak Tahap 6), informasi produk, spesifikasi, breadcrumb, dan tombol kembali ke katalog.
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
- Hanya perbandingan. Keranjang dikerjakan di Tahap 6; checkout WhatsApp di Tahap 7.
- Perbandingan belum bisa dibagikan lewat URL (daftar tersimpan di browser masing-masing).

## Fitur Tahap 6 – Keranjang Belanja

### PENTING: data asli belum bisa dibeli
Di `js/products.js` saat ini semua harga masih `null` (stok `null`, warna `[]`). Sesuai aturan, produk tanpa harga valid **tidak boleh** masuk keranjang, jadi dengan data asli semua tombol keranjang nonaktif ("Belum bisa dibeli" / "Harga menyusul"). Keranjang baru bisa dipakai setelah Anda mengisi `price` (angka rupiah) pada `variants`. Isi juga `colors` dan `stock` bila diketahui; jangan diisi bila belum pasti.

### Menambah ke keranjang
- **Katalog / Produk Terbaru**: produk yang HANYA punya satu kapasitas dan tanpa pilihan warna punya tombol "Tambah ke Keranjang" langsung. Produk dengan beberapa kapasitas atau warna menampilkan "Pilih Varian" (membuka halaman detail) karena varian harus dipilih dulu.
- **Halaman detail**: tombol "Tambah ke Keranjang" memakai kapasitas + warna yang sedang terpilih (kapasitas/warna pertama sudah terpilih otomatis sejak Tahap 4, dan terlihat di judul "Kapasitas · 256GB"). Catatan "Di keranjang: n untuk pilihan ini" tampil bila sudah ada.
- Ditolak (tombol nonaktif / notifikasi): harga `null`/0/bukan angka, stok `false` (produk atau varian), varian belum lengkap/tidak dikenal, jumlah bukan bilangan bulat ≥ 1.

### Aturan keranjang
- Disimpan di LocalStorage kunci `akbar:cart`: `[{ id, storage, color, qty }]`. **Harga, nama, foto, stok tidak disimpan**; selalu dibaca ulang dari `products.js`, jadi perubahan harga di `products.js` langsung berlaku dan tidak ada harga lama yang tertinggal.
- Satu baris = model + kapasitas + warna. Yang sama digabung (jumlah bertambah); varian berbeda = baris berbeda.
- Tombol `+`, `−`, `Hapus`, dan `Kosongkan Keranjang` (dengan konfirmasi di tempat). `−` nonaktif di jumlah 1: jumlah tidak pernah 0 atau negatif; untuk menghapus gunakan `Hapus`.
- **Batas stok**: stok di data hanya `true/false/null` (tanpa angka), jadi jumlah **tidak dibatasi** (tidak ada batas fiktif). Bila suatu saat Anda punya jumlah stok pasti, isi `stockQty: 5` (di varian, atau di produk) dan keranjang tidak akan melewati angka itu. `stockQty: 0` atau `stock: false` = tidak bisa dibeli. `stockQty` hanya dipakai keranjang; label stok di katalog/detail tetap dari `stock`.
- Badge ikon keranjang di header = **total jumlah unit** (mis. 2 + 1 = 3), diperbarui otomatis, juga lintas tab. Lebih dari 99 tampil "99+".
- Data LocalStorage dibersihkan saat dibaca: JSON rusak / bukan array → keranjang kosong + pemberitahuan "telah direset"; baris tidak valid (produk/kapasitas/warna tidak dikenal, jumlah ≤ 0, bukan angka) dibuang; duplikat digabung; jumlah melebihi `stockQty` dipotong. Bila LocalStorage diblokir browser, keranjang tetap jalan selama halaman tidak ditutup.
- Item yang kemudian jadi tidak valid (harga diubah ke `null`, atau stok jadi habis) tetap tampil dengan peringatan, **tidak dihitung** di total (bukan Rp0), dan tombol Checkout nonaktif sampai item itu dihapus. Bila tidak ada item valid, total tertulis "Belum dapat dihitung".

### Halaman `cart.html`
Foto, nama + seri, kapasitas, warna (bila ada), harga satuan, jumlah, subtotal, total, tombol Lanjut Belanja, Hapus, Kosongkan Keranjang, dan Checkout. Tampilan khusus untuk keranjang kosong. Desktop: daftar + ringkasan berdampingan; iPhone: ditumpuk, tombol ±/Hapus setinggi minimal 44px.

### Perubahan struktur (Tahap 6)
- File baru: `cart.html`, `js/cart-store.js`, `js/cart.js`.
- `index.html`, `compare.html`: ikon keranjang kini tautan ke `cart.html` dengan badge, tautan footer "Keranjang", satu `<script>`.
- `app.js`: tombol keranjang di kartu & detail. `style.css`: gaya Tahap 6 di akhir (+ `.toast{width:max-content}` agar pesan panjang tidak menyempit). `products.js` dan `compare*.js`: tidak diubah.

### Cara menguji
1. Jalankan local server. Dengan data asli: semua tombol keranjang nonaktif, `cart.html` menampilkan keranjang kosong.
2. Muat `js/products.demo.js` (data FIKTIF) setelah `products.js` di `index.html`, `compare.html`, dan `cart.html`, lalu: tambah dari detail (pilih kapasitas/warna), tambah lagi (jumlah bertambah, baris tetap satu), ganti kapasitas/warna lalu tambah (baris baru), buka `cart.html`, coba `+`/`−`/Hapus/Kosongkan, refresh, tutup-buka browser, dan buka kartu iPhone 17 (stok habis) serta iPhone 14 (tanpa harga). Hapus baris demo setelah selesai.
3. Tidak boleh ada error di console (F12).

## Fitur Tahap 7 – Checkout WhatsApp
- Alur: `cart.html` -> tombol **Checkout** -> `checkout.html` -> isi data -> **Kirim Pesanan via WhatsApp**.
- Nomor tujuan: `STORE.checkoutWhatsapp` di `js/products.js` (`628818122996`).
- Validasi: nama 2–60 karakter dan mengandung huruf; nomor WhatsApp Indonesia (`08…`, `628…`, atau `+628…`; spasi dan tanda hubung boleh); alamat 10–300 karakter; catatan opsional, maks. 300 karakter.
- Checkout ditolak bila keranjang kosong atau ada item tanpa harga / stok habis. Bila isi keranjang atau harga berubah (mis. dari tab lain), ringkasan diperbarui dan pembeli diminta memeriksa ulang.
- **Keranjang tidak pernah dihapus otomatis.** Website tidak bisa tahu apakah pesan benar-benar dikirim atau sudah dikonfirmasi admin. Setelah admin konfirmasi, pembeli dapat memakai "Kosongkan Keranjang".
- Isian formulir disimpan sementara di `sessionStorage` (kunci `akbar:checkout`), hanya di tab tersebut, agar tidak hilang saat kembali dari WhatsApp. Data tidak dikirim ke server mana pun; hanya masuk ke pesan WhatsApp.
- Tidak ada pembayaran online. Total adalah jumlah harga produk saja.

### Cara menguji
1. Isi `price` di `products.js` (atau sementara muat `js/products.demo.js` di `index.html`, `cart.html`, dan `checkout.html`; hapus lagi setelahnya).
2. Tambah produk, buka keranjang, tekan Checkout, kirim formulir kosong (muncul pesan kesalahan), lalu isi dengan benar.
3. Di iPhone: WhatsApp terbuka dengan pesan siap kirim. Kembali ke Safari: keranjang dan isian masih ada.

### Publikasi di GitHub Pages
Unggah **isi** folder `AKBAR` ke root repositori (`index.html` harus di root), termasuk `checkout.html` dan `js/checkout.js`.

## Tahap 8 – Finalisasi
- Kontak footer diatur di `STORE.contact` (`js/products.js`). Nilai `null` tidak ditampilkan. Instagram dan TikTok harus diisi URL lengkap `https://...`.
- Ikon situs: `assets/images/favicon.svg` dan `apple-touch-icon.png` (sementara, huruf A).
- Setiap mengubah file di `css/` atau `js/`, naikkan `?v=9` di keempat file HTML (mis. `?v=10`) agar pengunjung tidak memakai file lama dari cache.
- Setelah alamat situs diketahui, `og:image`, `canonical`, dan `sitemap.xml` bisa ditambahkan (ketiganya memerlukan URL lengkap).
