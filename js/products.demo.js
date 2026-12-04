/* =====================================================================
   DEMO – HANYA UNTUK MENGUJI FILTER. Harga, warna, dan stok di bawah ini FIKTIF.
   Cara pakai: di index.html, tambahkan SETELAH products.js dan SEBELUM app.js:
     <script src="js/products.demo.js"></script>
   Hapus baris itu lagi sebelum website dipakai sungguhan.
   (iPhone 14 sengaja dibiarkan tanpa harga/warna/stok untuk menguji data kosong.)
   ===================================================================== */
(function () {
  const C = { hitam: { name: "Hitam", hex: "#1d1d1f" }, putih: { name: "Putih", hex: "#f5f5f7" }, biru: { name: "Biru", hex: "#3b6ea5" }, emas: { name: "Emas", hex: "#d9c3a0" } };
  const demo = {
    "iphone-17-pro-max": { prices: [25e6, 28e6, 34e6], colors: ["biru", "hitam"], stock: true },
    "iphone-17-pro":     { prices: [22e6, 25e6, 31e6], colors: ["biru", "emas"],  stock: true },
    "iphone-17":         { prices: [16e6, 19e6],       colors: ["hitam", "putih"], stock: false },
    "iphone-16-pro":     { prices: [18e6, 21e6, 26e6], colors: ["hitam", "putih"], stock: true },
    "iphone-16":         { prices: [13e6, 15e6],       colors: ["biru", "putih"],  stock: null },   // stok belum diketahui
    "iphone-15":         { prices: [11e6, 12e6],       colors: [],                 stock: true }    // warna belum ada
  };
  /* Foto demo (SVG tertanam, tanpa file) + spesifikasi/info CONTOH untuk menguji halaman detail */
  const svg = (t, c) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="${c}"/><text x="200" y="210" font-size="30" text-anchor="middle" fill="#fff" font-family="sans-serif">${t}</text></svg>`);
  const G = [svg("Demo 1", "#3b6ea5"), svg("Demo 2", "#555a63"), svg("Demo 3", "#9a8f7a")];
  const extra = {
    "iphone-17-pro-max": {
      image: G[0], gallery: [G[1], G[2]],
      colorImages: { biru: G[0], hitam: G[1] },
      specs: { layar: "[DEMO] teks contoh layar", chip: "[DEMO] teks contoh chipset", kamera: ["[DEMO] kamera 1", "[DEMO] kamera 2"],
               baterai: "[DEMO] teks contoh baterai", os: "[DEMO] teks contoh OS", konektivitas: "[DEMO] teks contoh konektivitas",
               dimensi: "[DEMO] teks contoh dimensi", berat: "[DEMO] teks contoh berat" },
      description: "[DEMO] Paragraf informasi produk contoh.", highlights: ["[DEMO] Poin 1", "[DEMO] Poin 2"]
    },
    "iphone-17-pro": { specs: { layar: "[DEMO] hanya layar", chip: "[DEMO] hanya chipset" }, variantStock: { "1TB": false } }
  };
  PRODUCTS.forEach(p => {
    const x = extra[p.id];
    if (x) {
      if (x.image) { p.image = x.image; p.gallery = x.gallery; }
      p.specs = x.specs; if (x.description) { p.description = x.description; p.highlights = x.highlights; }
      if (x.variantStock) p.variants.forEach(v => { if (v.storage in x.variantStock) v.stock = x.variantStock[v.storage]; });
    }
    const d = demo[p.id]; if (!d) return;
    p.variants.forEach((v, i) => { v.price = d.prices[i]; });
    p.colors = d.colors.map(k => Object.assign({}, C[k], x && x.colorImages && x.colorImages[k] ? { image: x.colorImages[k] } : {}));
    p.stock = d.stock;
  });
})();
