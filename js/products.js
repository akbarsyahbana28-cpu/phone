/* =====================================================================
   AKBAR – DATA TOKO  (satu-satunya file yang perlu Anda edit untuk isi)
   Semua tampilan dibuat otomatis oleh js/app.js dari data di sini.

   ATURAN UMUM
   - Data yang BELUM terverifikasi: beri  verified: false  -> tampil label
     "Placeholder". Ubah ke  verified: true  setelah datanya benar.
   - price: null  -> tampil "Harga menyusul". Isi angka rupiah, mis. 15999000.
   - image: null  -> tampil kotak placeholder. Isi path, mis.
     "assets/images/iphone-17.webp" (letakkan file di folder assets/images/).
   - stock: null (tidak ditampilkan) | true (Tersedia) | false (Stok habis).
   - Label placeholder bisa dimatikan semua: STORE.showPlaceholderLabels = false.

   CARA MENAMBAH SERI BARU  -> tambah satu objek di SERIES.
   CARA MENAMBAH PRODUK BARU -> salin template di bawah PRODUCTS.
   ===================================================================== */

const STORE = {
  name: "AKBAR",
  currency: "IDR",
  logo: null,                         // contoh: "assets/images/logo.svg"
  showPlaceholderLabels: true,

  announcement: { text: "Informasi promo dan layanan akan segera tersedia.", link: null, linkLabel: null },

  hero: {
    eyebrow: "Toko iPhone",
    titleLines: ["Pilihan iPhone", "di AKBAR."],
    lead: "Lihat seri iPhone yang tersedia dan hubungi kami untuk informasi lebih lanjut.",
    image: null
  },

  about: "AKBAR adalah toko yang berfokus pada produk iPhone.",

  checkoutWhatsapp: "628818122996",   // tujuan pesanan: format 62..., hanya angka

  contact: {                          // nilai null = baris tidak ditampilkan
    whatsapp: "+62 881-8122-996",
    instagram: "https://www.instagram.com/akbarali.syahbana",
    tiktok: "https://www.tiktok.com/@gobank28",
    email: null,
    hours: null,
    verified: true
  }
};

/* ---------------- SERI ---------------- */
const SERIES = [
  { id: "iphone-17", name: "iPhone 17 Series", tagline: "Seri terbaru", image: null },
  { id: "iphone-16", name: "iPhone 16 Series", tagline: "Seri populer", image: null },
  { id: "iphone-15", name: "iPhone 15 Series", tagline: "Pilihan hemat", image: null },
  { id: "iphone-14", name: "iPhone 14 Series", tagline: "Pilihan terjangkau", image: null }
];

/* ---------------- PRODUK ----------------
   TEMPLATE (salin, tempel di dalam array PRODUCTS, lalu ubah):
   {
     id: "iphone-xx-pro",              // unik, huruf kecil, tanpa spasi
     series: "iphone-xx",              // harus sama dengan id di SERIES
     name: "iPhone XX Pro",
     isNew: true,                      // tampil di "Produk Terbaru"
     badge: null,                      // teks tag kecil, mis. "Baru"
     image: null,                      // gambar utama
     gallery: [],                      // gambar tambahan (untuk halaman detail)
     variants: [                       // satu baris per pilihan storage
       { storage: "256GB", price: null },
       { storage: "512GB", price: null }
     ],
     colors: [ { name: "Hitam", hex: "#1d1d1f", image: null } ],   // image (opsional) = foto untuk warna ini
     specs: { ukuran_layar: "...", jenis_layar: "...", resolusi_layar: "...", chip: "...", ram: "...",
              kamera_belakang: "...", kamera_depan: "...", baterai: "...", os: "...",
              konektivitas: "...", dimensi: "...", berat: "..." },   // nilai boleh teks atau daftar ["a","b"]
                                       // (kunci lama layar & kamera masih didukung)
     description: "",                  // paragraf info produk (opsional)
     highlights: [],                   // poin keunggulan (opsional) = "Fitur unggulan" di halaman perbandingan
     stock: null,                      // juga boleh per varian: { storage:"256GB", price:..., stock:true }
     verified: false                   // true bila semua data sudah benar
   }
------------------------------------------------------------------ */
const PRODUCTS = [
  { id: "iphone-17-pro-max", series: "iphone-17", name: "iPhone 17 Pro Max", isNew: true,  badge: null, image: null, gallery: [],
    variants: [{ storage: "256GB", price: null }, { storage: "512GB", price: null }, { storage: "1TB", price: null }],
    colors: [], specs: {}, stock: null, verified: false },

  { id: "iphone-17-pro", series: "iphone-17", name: "iPhone 17 Pro", isNew: true, badge: null, image: null, gallery: [],
    variants: [{ storage: "256GB", price: null }, { storage: "512GB", price: null }, { storage: "1TB", price: null }],
    colors: [], specs: {}, stock: null, verified: false },

  { id: "iphone-17", series: "iphone-17", name: "iPhone 17", isNew: true, badge: null, image: null, gallery: [],
    variants: [{ storage: "256GB", price: null }, { storage: "512GB", price: null }],
    colors: [], specs: {}, stock: null, verified: false },

  { id: "iphone-16-pro", series: "iphone-16", name: "iPhone 16 Pro", isNew: true, badge: null, image: null, gallery: [],
    variants: [{ storage: "128GB", price: null }, { storage: "256GB", price: null }, { storage: "512GB", price: null }],
    colors: [], specs: {}, stock: null, verified: false },

  { id: "iphone-16", series: "iphone-16", name: "iPhone 16", isNew: true, badge: null, image: null, gallery: [],
    variants: [{ storage: "128GB", price: null }, { storage: "256GB", price: null }],
    colors: [], specs: {}, stock: null, verified: false },

  { id: "iphone-15", series: "iphone-15", name: "iPhone 15", isNew: true, badge: null, image: null, gallery: [],
    variants: [{ storage: "128GB", price: null }, { storage: "256GB", price: null }],
    colors: [], specs: {}, stock: null, verified: false },

  { id: "iphone-14", series: "iphone-14", name: "iPhone 14", isNew: false, badge: null, image: null, gallery: [],
    variants: [{ storage: "128GB", price: null }],
    colors: [], specs: {}, stock: null, verified: false }
];

/* ---------------- LABEL SPESIFIKASI ----------------
   Urutan & nama baris di halaman detail. Hanya baris yang ada isinya yang tampil.
   Kunci lain di `specs` yang tidak tercantum di sini tetap tampil di bagian akhir. */
const SPEC_LABELS = [
  { key: "ukuran_layar",    label: "Ukuran Layar" },
  { key: "jenis_layar",     label: "Jenis Layar" },
  { key: "resolusi_layar",  label: "Resolusi Layar" },
  { key: "layar",           label: "Layar" },
  { key: "chip",            label: "Chipset" },
  { key: "ram",             label: "RAM" },
  { key: "kamera_belakang", label: "Kamera Belakang" },
  { key: "kamera_depan",    label: "Kamera Depan" },
  { key: "kamera",          label: "Kamera" },
  { key: "baterai",         label: "Baterai" },
  { key: "os",              label: "Sistem Operasi" },
  { key: "konektivitas",    label: "Konektivitas" },
  { key: "dimensi",         label: "Dimensi" },
  { key: "berat",           label: "Berat" }
];

/* ---------------- PROMO (placeholder sampai ada promo resmi) ---------------- */
const PROMOS = [
  { title: "Judul Promo", text: "Deskripsi promo akan diisi setelah informasi resmi tersedia.", cta: "Segera hadir", link: null, tone: "dark",  image: null, verified: false },
  { title: "Judul Promo", text: "Deskripsi promo akan diisi setelah informasi resmi tersedia.", cta: "Segera hadir", link: null, tone: "light", image: null, verified: false }
];

/* ---------------- LAYANAN (placeholder sampai terverifikasi) ----------------
   icon: shield | truck | refresh | chat */
const SERVICES = [
  { icon: "shield",  title: "Garansi",      text: "Detail layanan akan diisi setelah terverifikasi.", verified: false },
  { icon: "truck",   title: "Pengiriman",   text: "Detail layanan akan diisi setelah terverifikasi.", verified: false },
  { icon: "refresh", title: "Tukar Tambah", text: "Detail layanan akan diisi setelah terverifikasi.", verified: false },
  { icon: "chat",    title: "Konsultasi",   text: "Detail layanan akan diisi setelah terverifikasi.", verified: false }
];

/* ---------------- STRUKTUR HALAMAN PERBANDINGAN (compare.html) ----------------
   Hanya STRUKTUR tampilan, bukan data. Nilai selalu dibaca dari `specs` tiap produk
   (atau dari `highlights` bila from: "highlights"). Nilai kosong -> "Informasi belum tersedia".
   optional: true = baris hanya tampil bila minimal satu produk yang dibandingkan punya datanya
   (dipakai untuk kunci lama `layar` dan `kamera`). Kunci specs lain yang tidak tercantum di sini
   otomatis tampil di grup "Spesifikasi Lainnya" bila ada isinya. */
const COMPARE_GROUPS = [
  { title: "Layar", rows: [
    { key: "ukuran_layar",   label: "Ukuran layar" },
    { key: "jenis_layar",    label: "Jenis layar" },
    { key: "resolusi_layar", label: "Resolusi layar" },
    { key: "layar",          label: "Layar (keterangan umum)", optional: true }
  ] },
  { title: "Performa", rows: [
    { key: "chip", label: "Chipset" },
    { key: "ram",  label: "RAM" }
  ] },
  { title: "Kamera", rows: [
    { key: "kamera_belakang", label: "Kamera belakang" },
    { key: "kamera_depan",    label: "Kamera depan" },
    { key: "kamera",          label: "Kamera (keterangan umum)", optional: true }
  ] },
  { title: "Baterai", rows: [ { key: "baterai", label: "Kapasitas baterai" } ] },
  { title: "Konektivitas & Sistem", rows: [
    { key: "konektivitas", label: "Jenis konektivitas" },
    { key: "os",           label: "Sistem operasi" }
  ] },
  { title: "Fisik", rows: [
    { key: "dimensi", label: "Dimensi" },
    { key: "berat",   label: "Berat" }
  ] },
  { title: "Fitur Unggulan", rows: [ { key: "highlights", label: "Fitur unggulan lainnya", from: "highlights" } ] }
];
