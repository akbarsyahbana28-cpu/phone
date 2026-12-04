/* =====================================================================
   AKBAR – cart-store.js  (Tahap 6)
   Satu-satunya tempat yang mengelola keranjang. Dipakai oleh index.html
   (katalog + detail), compare.html, dan cart.html.

   - Disimpan di LocalStorage, kunci "akbar:cart":
       [{ id, storage, color, qty }]
     HANYA identitas varian + jumlah. Harga, nama, foto, dan stok SELALU dibaca
     ulang dari products.js, jadi tidak ada harga lama/fiktif yang tersimpan.
   - Satu baris = model + kapasitas + warna yang sama (digabung). Varian
     berbeda = baris berbeda.
   - Produk tanpa harga valid atau yang stoknya diketahui habis tidak bisa
     ditambahkan. Stok yang tidak diketahui (null/true) TIDAK diberi batas.
   - Batas jumlah hanya dari data nyata: `stockQty` (angka bulat, opsional) di
     varian atau produk. Tanpa `stockQty`, jumlah tidak dibatasi.
   - Data rusak di LocalStorage dibersihkan/diabaikan dengan aman.
   Urutan pemuatan: products.js -> compare-store.js -> cart-store.js -> app.js / cart.js
   ===================================================================== */
(function () {
  "use strict";

  const KEY = "akbar:cart", EVT = "akbar:cart-change";
  const HAS_DATA = typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const list = a => (Array.isArray(a) ? a : []);
  const norm = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const validPrice = n => typeof n === "number" && isFinite(n) && n > 0;     // null / 0 / teks = belum ada harga
  const $ = (s, r = document) => r.querySelector(s);

  const productOf = id => HAS_DATA ? PRODUCTS.find(p => p.id === id) || null : null;
  const seriesName = p => { const s = (typeof SERIES !== "undefined" ? SERIES : []).find(x => x.id === p.series); return s ? s.name : "iPhone"; };

  /* ---------- Notifikasi (memakai toast Tahap 5 bila ada) ---------- */
  let toastTimer = null;
  function toast(msg, kind) {
    if (window.AKBAR_COMPARE && typeof window.AKBAR_COMPARE.toast === "function") return window.AKBAR_COMPARE.toast(msg, kind);
    let el = $("#akbarToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "akbarToast"; el.className = "toast"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.toggle("toast--warn", kind === "warn");
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3400);
  }

  /* ---------- Penyimpanan (LocalStorage; cadangan di memori bila diblokir) ---------- */
  let mem = [], recovered = false;

  function load() {
    let raw;
    try { raw = localStorage.getItem(KEY); }
    catch (e) { return mem.slice(); }                       // storage diblokir: pakai memori
    if (raw == null) return [];
    try {
      const a = JSON.parse(raw);
      if (Array.isArray(a)) return a;
    } catch (e) { /* jatuh ke penanganan data rusak */ }
    recovered = true;                                       // JSON rusak / bukan array
    try { localStorage.removeItem(KEY); } catch (e) { /* abaikan */ }
    return [];
  }
  function save(items) {
    mem = items.map(i => ({ id: i.id, storage: i.storage, color: i.color, qty: i.qty }));
    try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* tetap jalan di memori */ }
  }

  /* ---------- Aturan produk ---------- */
  const variantsOf = p => list(p.variants).filter(v => v && typeof v === "object");
  const colorsOf = p => list(p.colors).filter(c => c && c.name);

  /* Stok varian: { avail: true | false | null(tidak diketahui), max: angka | null } */
  function stockInfo(p, v) {
    const bool = (v && typeof v.stock === "boolean") ? v.stock : (typeof p.stock === "boolean" ? p.stock : null);
    let qty = null;
    const q = (v && v.stockQty != null) ? v.stockQty : p.stockQty;
    if (typeof q === "number" && isFinite(q) && q >= 0) qty = Math.floor(q);
    if (bool === false || qty === 0) return { avail: false, max: null };
    return { avail: bool === true || qty != null ? true : null, max: qty };
  }

  /* Memeriksa satu pilihan (produk + kapasitas + warna). */
  function evaluate(p, storage, color) {
    if (!p) return { ok: false, reason: "unknown" };
    const vs = variantsOf(p), cs = colorsOf(p);
    if (!vs.length) return { ok: false, reason: "price" };
    let v = null;
    if (storage != null && storage !== "") v = vs.find(x => String(x.storage || "") === String(storage)) || null;
    else if (vs.length === 1) v = vs[0];
    if (!v) return { ok: false, reason: "variant" };
    let c = null;
    if (cs.length) {
      c = color ? cs.find(x => norm(x.name) === norm(color)) || null : (cs.length === 1 ? cs[0] : null);
      if (!c) return { ok: false, reason: "variant" };
    }
    if (!validPrice(v.price)) return { ok: false, reason: "price", variant: v, color: c };
    const st = stockInfo(p, v);
    if (st.avail === false) return { ok: false, reason: "stock", variant: v, color: c, stock: st };
    return { ok: true, variant: v, color: c, stock: st };
  }

  const lineKey = (id, storage, color) => [id, storage || "", norm(color)].join("|");

  /* ---------- Membersihkan data dari LocalStorage ---------- */
  function clean(raw) {
    const map = new Map(), out = [];
    list(raw).forEach(it => {
      if (!it || typeof it !== "object") return;
      const p = typeof it.id === "string" ? productOf(it.id) : null;
      if (!p) return;                                                   // produk sudah tidak ada
      const vs = variantsOf(p), cs = colorsOf(p);
      let storage = "", color = "";
      if (vs.length) {
        const v = vs.find(x => String(x.storage || "") === String(it.storage == null ? "" : it.storage));
        if (!v) return;                                                 // kapasitas tidak dikenal
        storage = String(v.storage || "");
      } else if (it.storage) return;
      if (cs.length) {
        const c = cs.find(x => norm(x.name) === norm(it.color));
        if (!c) return;                                                 // warna tidak dikenal
        color = String(c.name);
      } else if (it.color) return;
      let q = typeof it.qty === "string" && it.qty.trim() !== "" ? Number(it.qty) : it.qty;
      if (typeof q !== "number" || !isFinite(q)) return;
      q = Math.floor(q);
      if (q < 1 || !Number.isSafeInteger(q)) return;                    // nol, negatif, atau tidak masuk akal
      const k = lineKey(p.id, storage, color);
      if (map.has(k)) { map.get(k).qty += q; return; }                  // gabungkan duplikat
      const row = { id: p.id, storage, color, qty: q };
      map.set(k, row); out.push(row);
    });
    out.forEach(r => {                                                  // batas stok hanya bila datanya ada
      const e = evaluate(productOf(r.id), r.storage, r.color);
      if (e.stock && e.stock.max != null && r.qty > e.stock.max) r.qty = Math.max(1, e.stock.max);
      if (!Number.isSafeInteger(r.qty)) r.qty = 1;
    });
    return out;
  }

  const sameRows = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* Baris bersih (disimpan ulang bila ada yang dibuang/diperbaiki) */
  function rows() {
    const raw = load(), cleaned = clean(raw);
    const rawNorm = list(raw).map(i => (i && typeof i === "object") ? { id: i.id, storage: i.storage, color: i.color, qty: i.qty } : i);
    if (!sameRows(cleaned, rawNorm)) save(cleaned); else mem = cleaned.slice();
    return cleaned;
  }

  /* ---------- Baris lengkap untuk tampilan ---------- */
  function decorate(r) {
    const p = productOf(r.id), vs = variantsOf(p), cs = colorsOf(p);
    const v = vs.find(x => String(x.storage || "") === r.storage) || null;
    const c = cs.find(x => norm(x.name) === norm(r.color)) || null;
    const st = stockInfo(p, v);
    const price = v && validPrice(v.price) ? v.price : null;
    const reason = price == null ? "price" : st.avail === false ? "stock" : null;
    const gallery = list(p.gallery);
    return {
      key: lineKey(r.id, r.storage, r.color), id: r.id, storage: r.storage, color: r.color, qty: r.qty,
      product: p, name: p.name, series: seriesName(p), colorObj: c,
      image: (c && c.image) || p.image || gallery[0] || null,
      unit: price,                                         // null = harga tidak valid (BUKAN 0)
      subtotal: reason ? null : price * r.qty,
      stock: st, max: st.max, available: !reason, reason
    };
  }

  const get = () => rows().map(decorate);
  const count = () => rows().reduce((n, r) => n + r.qty, 0);
  const qtyOf = (id, storage, color) => { const k = lineKey(id, storage, color), l = rows().find(r => lineKey(r.id, r.storage, r.color) === k); return l ? l.qty : 0; };

  function totals(lines) {
    const L = lines || get();
    const ok = L.filter(l => l.available);
    return {
      sum: ok.reduce((s, l) => s + l.subtotal, 0),
      counted: ok.length,                                   // baris yang ikut dihitung
      uncounted: L.length - ok.length,                      // baris tanpa harga valid / stok habis
      items: L.reduce((n, l) => n + l.qty, 0),
      lines: L.length
    };
  }

  /* ---------- Operasi ---------- */
  function emit() {
    sync();
    window.dispatchEvent(new CustomEvent(EVT, { detail: { count: count() } }));
  }

  /* add(id, { storage, color, qty }) -> { ok, reason?, qty?, line? }
     reason: unknown | variant | price | stock | qty | limit */
  function add(id, opt) {
    opt = opt || {};
    const p = productOf(id);
    if (!p) return { ok: false, reason: "unknown" };
    const n = opt.qty == null ? 1 : opt.qty;
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 1) return { ok: false, reason: "qty" };
    const e = evaluate(p, opt.storage, opt.color);
    if (!e.ok) return { ok: false, reason: e.reason };
    const storage = String(e.variant.storage || ""), color = e.color ? String(e.color.name) : "";
    const items = rows(), k = lineKey(p.id, storage, color);
    const row = items.find(r => lineKey(r.id, r.storage, r.color) === k);
    const next = (row ? row.qty : 0) + n;
    if (e.stock.max != null && next > e.stock.max) return { ok: false, reason: "limit", max: e.stock.max };
    if (row) row.qty = next; else items.push({ id: p.id, storage, color, qty: next });
    save(items); emit();
    return { ok: true, qty: next, line: decorate({ id: p.id, storage, color, qty: next }) };
  }

  function setQty(key, n) {
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 1) return { ok: false, reason: "qty" };
    const items = rows(), row = items.find(r => lineKey(r.id, r.storage, r.color) === key);
    if (!row) return { ok: false, reason: "missing" };
    const e = evaluate(productOf(row.id), row.storage, row.color);
    if (e.stock && e.stock.max != null && n > e.stock.max) return { ok: false, reason: "limit", max: e.stock.max };
    if (row.qty === n) return { ok: true, qty: n };
    row.qty = n; save(items); emit();
    return { ok: true, qty: n };
  }
  function inc(key) { const l = get().find(x => x.key === key); return l ? setQty(key, l.qty + 1) : { ok: false, reason: "missing" }; }
  function dec(key) {                                       // tidak pernah menjadi 0: gunakan remove() untuk menghapus
    const l = get().find(x => x.key === key);
    if (!l) return { ok: false, reason: "missing" };
    return l.qty <= 1 ? { ok: false, reason: "min" } : setQty(key, l.qty - 1);
  }
  function remove(key) {
    const items = rows(), i = items.findIndex(r => lineKey(r.id, r.storage, r.color) === key);
    if (i < 0) return false;
    items.splice(i, 1); save(items); emit();
    return true;
  }
  function clear() { if (!rows().length) return false; save([]); emit(); return true; }

  /* Untuk Tahap 7 (checkout WhatsApp): hanya baris valid, dengan data terbaru dari products.js */
  const checkoutLines = () => get().filter(l => l.available);

  /* ---------- Teks ---------- */
  const label = l => [l.name, l.storage, l.color].filter(Boolean).join(" · ");
  function explain(res, p) {
    const nm = p ? p.name : "Produk";
    switch (res && res.reason) {
      case "variant": return `Pilih kapasitas dan warna ${nm} terlebih dahulu.`;
      case "price":   return `${nm} belum memiliki harga, sehingga belum bisa dimasukkan ke keranjang.`;
      case "stock":   return `${nm} sedang tidak tersedia (stok habis).`;
      case "limit":   return `Jumlah ${nm} di keranjang sudah mencapai stok yang tersedia (${res.max}).`;
      case "qty":     return "Jumlah harus berupa bilangan bulat minimal 1.";
      default:        return "Produk tidak dapat ditambahkan ke keranjang.";
    }
  }
  function addAndNotify(id, opt) {
    const p = productOf(id), res = add(id, opt);
    if (res.ok) toast(`${label(res.line)} ditambahkan ke keranjang.`);
    else toast(explain(res, p), "warn");
    return res;
  }

  /* ---------- Tombol di kartu produk (dipakai app.js) ---------- */
  /* Status tombol kartu: price | stock | choose | add */
  function cardState(p) {
    const vs = variantsOf(p), cs = colorsOf(p);
    const priced = vs.filter(v => validPrice(v.price));
    if (!priced.length) return "price";
    if (priced.every(v => stockInfo(p, v).avail === false)) return "stock";
    if (vs.length > 1 || cs.length > 0) return "choose";
    return evaluate(p).ok ? "add" : (evaluate(p).reason === "stock" ? "stock" : "price");
  }
  function cardButton(p, detailHref) {
    const s = cardState(p), nm = esc(p.name);
    if (s === "choose") return `<a class="btn btn--sm btn-cart" href="${esc(detailHref)}" aria-label="Pilih varian ${nm}">Pilih Varian</a>`;
    if (s === "add") return `<button type="button" class="btn btn--sm btn-cart" data-cart-quick="${esc(p.id)}" aria-label="Tambah ${nm} ke keranjang">Tambah ke Keranjang</button>`;
    return `<button type="button" class="btn btn--sm btn-cart" disabled aria-disabled="true" title="${s === "stock" ? "Stok habis" : "Harga belum tersedia"}">${s === "stock" ? "Stok habis" : "Belum bisa dibeli"}</button>`;
  }

  /* ---------- Sinkronisasi tampilan (badge di header) ---------- */
  function sync() {
    const n = count();
    document.querySelectorAll("[data-cart-count]").forEach(el => { el.textContent = n > 99 ? "99+" : String(n); el.hidden = !n; });
    document.querySelectorAll("[data-cart-link]").forEach(a => a.setAttribute("aria-label", n ? `Keranjang (${n} produk)` : "Keranjang"));
  }

  /* ---------- Kontak di footer (dipakai semua halaman) ---------- */
  function contactHtml() {
    if (typeof STORE === "undefined") return "";
    const c = STORE.contact || {}, out = [];
    const ext = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
    const wa = String(STORE.checkoutWhatsapp || "").replace(/\D/g, "");
    if (wa) out.push(ext("https://wa.me/" + wa, "WhatsApp: " + (c.whatsapp || "+" + wa)));
    [["instagram", "Instagram"], ["tiktok", "TikTok"]].forEach(([k, name]) => {
      if (/^https:\/\//i.test(c[k] || "")) out.push(ext(c[k], name));
    });
    if (c.email) out.push(`<a href="mailto:${esc(c.email)}">Email: ${esc(c.email)}</a>`);
    if (c.hours) out.push(`<p>${esc(c.hours)}</p>`);
    if (STORE.showPlaceholderLabels && c.verified === false) out.push('<span class="chip">Placeholder</span>');
    return out.join("");
  }

  /* ---------- Event ---------- */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cart-quick]");
    if (b) addAndNotify(b.getAttribute("data-cart-quick"));
  });
  window.addEventListener("storage", e => { if (e.key === KEY || e.key === null) emit(); });   // tab lain
  window.addEventListener("pageshow", e => { if (e.persisted) sync(); });                    // Safari: kembali dari bfcache

  function init() { sync(); }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();

  window.AKBAR_CART = {
    KEY, EVENT: EVT,
    get, count, totals, qtyOf, add, setQty, inc, dec, remove, clear, checkoutLines,
    contactHtml, evaluate, stockInfo, cardState, cardButton, addAndNotify, explain, label, lineKey, sync, toast,
    wasRecovered() { const r = recovered; recovered = false; return r; }
  };
})();
