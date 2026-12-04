/* =====================================================================
   AKBAR – app.js
   Merender index.html dari js/products.js (beranda, katalog, pencarian,
   filter, detail produk). Tidak ada data katalog di HTML.
   Daftar perbandingan dikelola js/compare-store.js (window.AKBAR_COMPARE),
   halaman perbandingan dirender js/compare.js. Keranjang dikelola js/cart-store.js
   (window.AKBAR_CART, Tahap 6), halamannya dirender js/cart.js. Checkout WhatsApp
   (Tahap 7) ada di checkout.html + js/checkout.js.
   ===================================================================== */
(function () {
  "use strict";

  if (typeof STORE === "undefined" || typeof SERIES === "undefined" || typeof PRODUCTS === "undefined") {
    console.error("[AKBAR] js/products.js gagal dimuat atau tidak lengkap.");
    return;
  }

  /* ---------- Helper ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => new Intl.NumberFormat("id-ID", { style: "currency", currency: STORE.currency || "IDR", maximumFractionDigits: 0 }).format(n);
  const isHex = s => /^#[0-9a-f]{3,8}$/i.test(String(s || ""));
  const list = a => (Array.isArray(a) ? a : []);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const validPrice = n => typeof n === "number" && isFinite(n) && n > 0;   // null/0/teks = belum ada harga

  const ICONS = {
    shield:  '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
    truck:   '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    refresh: '<path d="M20 11a8 8 0 00-14-4M4 4v4h4M4 13a8 8 0 0014 4M20 20v-4h-4"/>',
    chat:    '<path d="M4 5h16v11H9l-5 4V5z"/>'
  };

  const detailHref = id => "#/produk/" + encodeURIComponent(id);

  /* Tombol "Bandingkan": dibuat & disinkronkan oleh js/compare-store.js */
  const CMP = window.AKBAR_COMPARE || null;
  const cmpBtn = (id, cls) => CMP ? CMP.button(id, cls) : "";

  /* Tombol keranjang & status: dibuat/diperiksa oleh js/cart-store.js (Tahap 6) */
  const CART = window.AKBAR_CART || null;
  const cartBtn = p => CART ? CART.cardButton(p, detailHref(p.id)) : "";

  const chip = item => (STORE.showPlaceholderLabels && item && item.verified === false) ? '<span class="chip">Placeholder</span>' : "";
  const empty = msg => `<p class="empty">${esc(msg)}</p>`;
  const media = (src, alt, ph, cls = "") => src
    ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" data-ph="${esc(ph)}" class="${cls}">`
    : `<div class="placeholder ${cls}"><span>${esc(ph)}</span></div>`;

  /* ---------- Validasi data (hanya peringatan di console) ---------- */
  function validate() {
    const seriesIds = new Set(SERIES.map(s => s.id));
    const seen = new Set();
    PRODUCTS.forEach(p => {
      if (!p.id || seen.has(p.id)) console.warn("[AKBAR] id produk kosong/duplikat:", p.id || p.name);
      seen.add(p.id);
      if (!seriesIds.has(p.series)) console.warn(`[AKBAR] Produk "${p.name}" memakai series "${p.series}" yang tidak ada di SERIES.`);
      if (!Array.isArray(p.variants) || !p.variants.length) console.warn(`[AKBAR] Produk "${p.name}" belum punya variants.`);
    });
  }

  /* ---------- Render ---------- */
  function renderStatic() {
    const a = STORE.announcement, top = $("#topbar");
    if (a && a.text) {
      top.innerHTML = esc(a.text) + (a.link ? ` <a href="${esc(a.link)}">${esc(a.linkLabel || "Selengkapnya")}</a>` : "");
      top.hidden = false;
    }

    const h = STORE.hero || {};
    $("#heroEyebrow").textContent = h.eyebrow || "";
    $("#heroTitle").innerHTML = list(h.titleLines).map(esc).join("<br>");
    $("#heroLead").textContent = h.lead || "";
    $("#heroVisual").innerHTML = h.image
      ? `<img src="${esc(h.image)}" alt="AKBAR" class="hero__img">`
      : '<div class="placeholder placeholder--hero" role="img" aria-label="Placeholder gambar hero"><span>Gambar Hero</span></div>';

    document.querySelectorAll(".brand__logo").forEach(el => {
      if (STORE.logo) { el.classList.add("has-logo"); el.innerHTML = `<img src="${esc(STORE.logo)}" alt="Logo AKBAR">`; }
    });

    $("#footerAbout").textContent = STORE.about || "";
    if (window.AKBAR_CART) $("#footerContact").innerHTML = window.AKBAR_CART.contactHtml();
    $("#year").textContent = new Date().getFullYear();
  }

  function renderCategories() {
    $("#categoryGrid").innerHTML = SERIES.length ? SERIES.map(s => {
      const n = PRODUCTS.filter(p => p.series === s.id).length;
      return `<a href="#katalog" class="category-card" data-series="${esc(s.id)}">
        <div class="category-card__media">${media(s.image, s.name, "Gambar", "placeholder--sm")}</div>
        <h3>${esc(s.name)}</h3>
        <span>${esc(s.tagline || "")}${n ? ` · ${n} model` : ""}</span>
      </a>`;
    }).join("") : empty("Belum ada seri.");
  }

  function priceBlock(p) {
    const prices = list(p.variants).map(v => v.price).filter(validPrice);
    return prices.length
      ? `<p class="muted">Mulai dari</p><p class="price">${money(Math.min.apply(null, prices))}</p>`
      : '<p class="price price--tbd">Harga menyusul</p>';
  }

  function productCard(p) {
    const storage = list(p.variants).map(v => v.storage).filter(Boolean).join(" · ");
    const swatches = list(p.colors).filter(c => isHex(c.hex))
      .map(c => `<span class="swatch" style="background:${esc(c.hex)}" title="${esc(c.name)}"></span>`).join("");
    const stock = p.stock === true ? '<p class="stock stock--in">Tersedia</p>' : p.stock === false ? '<p class="stock stock--out">Stok habis</p>' : "";
    return `<article class="product-card${CMP && CMP.has(p.id) ? " is-compared" : ""}" data-id="${esc(p.id)}">
      ${p.badge ? `<span class="tag">${esc(p.badge)}</span>` : ""}
      <a class="card-link" href="${detailHref(p.id)}" tabindex="-1" aria-hidden="true"><div class="product-card__media">${media(p.image, p.name, "Gambar Produk")}</div></a>
      <h3><a class="card-link" href="${detailHref(p.id)}">${esc(p.name)}</a></h3>
      ${priceBlock(p)}
      ${storage ? `<p class="muted small">${esc(storage)}</p>` : ""}
      ${swatches ? `<div class="swatches">${swatches}</div>` : ""}
      ${stock}
      ${chip(p)}
      <div class="card-actions">
        <a class="btn btn--primary btn--sm" href="${detailHref(p.id)}" data-action="detail" data-id="${esc(p.id)}">Lihat Detail</a>
        ${cartBtn(p)}
        ${cmpBtn(p.id)}
      </div>
    </article>`;
  }

  function renderProducts() {
    const items = PRODUCTS.filter(p => p.isNew);
    $("#productGrid").innerHTML = items.length ? items.map(productCard).join("") : empty("Belum ada produk.");
  }

  function renderPromos() {
    const L = list(typeof PROMOS === "undefined" ? [] : PROMOS);
    $("#promoGrid").innerHTML = L.length ? L.map(p => `
      <article class="promo-card promo-card--${p.tone === "light" ? "light" : "dark"}">
        <div><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
          <a href="${esc(p.link || "#promo")}" class="btn btn--ghost btn--sm">${esc(p.cta || "Selengkapnya")}</a>${chip(p)}</div>
        ${media(p.image, p.title, "Gambar", "placeholder--promo")}
      </article>`).join("") : empty("Belum ada promo.");
  }

  function renderServices() {
    const L = list(typeof SERVICES === "undefined" ? [] : SERVICES);
    $("#serviceGrid").innerHTML = L.length ? L.map(s => `
      <div class="service">
        <svg viewBox="0 0 24 24">${ICONS[s.icon] || ""}</svg>
        <h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>${chip(s)}
      </div>`).join("") : empty("Belum ada layanan.");
    $("#footerServices").innerHTML = L.map(s => `<a href="#layanan">${esc(s.title)}</a>`).join("");
  }

  function initNav() {
    const btn = $("#navToggle"), nav = $("#nav");
    btn.addEventListener("click", () => btn.setAttribute("aria-expanded", nav.classList.toggle("open")));
    nav.addEventListener("click", e => {
      if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
    });
    const header = $("#header");
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* Gambar gagal dimuat (path salah) -> kembali ke placeholder */
  document.addEventListener("error", e => {
    const img = e.target;
    if (img && img.tagName === "IMG" && img.dataset.ph) {
      const d = document.createElement("div");
      d.className = "placeholder " + (img.className || "");
      d.innerHTML = `<span>${esc(img.dataset.ph)}</span>`;
      img.replaceWith(d);
    }
  }, true);


  /* =====================================================================
     KATALOG: pencarian, filter, pengurutan (semua opsi dibaca dari data)
     ===================================================================== */
  const norm = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const num = v => { const n = parseFloat(v); return isFinite(n) && n >= 0 ? n : null; };
  const capVal = s => { const m = /([\d.]+)\s*(tb|gb)/i.exec(String(s)); return m ? parseFloat(m[1]) * (m[2].toLowerCase() === "tb" ? 1024 : 1) : 0; };

  const isWide = () => !window.matchMedia || window.matchMedia("(min-width:1024px)").matches;

  const state = { q: "", series: new Set(), storage: new Set(), colors: new Set(), stock: "all", min: "", max: "", sort: "newest" };
  let catalog = [], opts = {};

  function buildCatalog() {
    const sIdx = new Map(SERIES.map((s, i) => [s.id, i])), sName = new Map(SERIES.map(s => [s.id, s.name]));
    catalog = PRODUCTS.map((p, i) => {
      const hay = norm([p.name, sName.get(p.series), p.series].join(" "));
      return { p, i, s: sIdx.has(p.series) ? sIdx.get(p.series) : 999, hay, compact: hay.replace(/ /g, ""), eff: null };
    });
    const storage = new Set(), colors = new Map();
    let min = Infinity, max = 0, hasStock = false;
    PRODUCTS.forEach(p => {
      list(p.variants).forEach(v => {
        if (v.storage) storage.add(v.storage);
        if (validPrice(v.price)) { min = Math.min(min, v.price); max = Math.max(max, v.price); }
      });
      list(p.colors).forEach(c => { const k = norm(c.name); if (k && !colors.has(k)) colors.set(k, c); });
      if (p.stock === true || p.stock === false) hasStock = true;
    });
    opts = {
      series: SERIES.filter(s => PRODUCTS.some(p => p.series === s.id)),
      storage: Array.from(storage).sort((a, b) => capVal(a) - capVal(b)),
      colors: Array.from(colors).map(([k, c]) => ({ key: k, name: c.name, hex: c.hex })).sort((a, b) => a.name.localeCompare(b.name, "id")),
      hasPrice: isFinite(min), min, max, hasStock
    };
  }

  function range() {
    let lo = num(state.min), hi = num(state.max);
    if (lo != null && hi != null && lo > hi) { const t = lo; lo = hi; hi = t; }
    return { lo, hi, on: lo != null || hi != null };
  }
  const variantOk = (v, r) =>
    (!state.storage.size || state.storage.has(v.storage)) &&
    (!r.on || (validPrice(v.price) && (r.lo == null || v.price >= r.lo) && (r.hi == null || v.price <= r.hi)));

  function matches(c, r, toks) {
    const p = c.p;
    if (toks.length && !toks.every(t => c.hay.includes(t) || c.compact.includes(t))) return false;
    if (state.series.size && !state.series.has(p.series)) return false;
    if (state.colors.size && !list(p.colors).some(x => state.colors.has(norm(x.name)))) return false;
    if (state.stock === "in" && p.stock !== true) return false;
    if (state.stock === "out" && p.stock !== false) return false;
    if ((state.storage.size || r.on) && !list(p.variants).some(v => variantOk(v, r))) return false;
    return true;
  }

  function effPrice(c, r) {
    const ps = list(c.p.variants).filter(v => validPrice(v.price) && variantOk(v, r)).map(v => v.price);
    return ps.length ? Math.min.apply(null, ps) : null;
  }
  const byNewest = (a, b) => a.s - b.s || a.i - b.i;
  const byPrice = dir => (a, b) => (a.eff == null && b.eff == null) ? byNewest(a, b) : a.eff == null ? 1 : b.eff == null ? -1 : (dir * (a.eff - b.eff) || byNewest(a, b));
  const SORTERS = {
    newest: byNewest,
    "price-asc": byPrice(1),
    "price-desc": byPrice(-1),
    name: (a, b) => a.p.name.localeCompare(b.p.name, "id", { numeric: true, sensitivity: "base" }) || byNewest(a, b)
  };

  /* ---------- Panel filter (dibangun dari data) ---------- */
  const pill = (type, name, value, label, extra) =>
    `<label class="opt"><input type="${type}" name="${name}" value="${esc(value)}"><span>${extra || ""}${esc(label)}</span></label>`;
  const group = (title, body, open) =>
    `<details class="fgroup"${open ? " open" : ""}><summary>${title}</summary><div class="fgroup__body">${body}</div></details>`;
  const none = t => `<p class="filter-empty">${t}</p>`;

  function renderFilters() {
    const wide = isWide();
    const priceInput = (id, ph, al) => `<label>Rp<input type="number" id="${id}" min="0" step="100000" inputmode="numeric" placeholder="${ph}" aria-label="${al}"></label>`;
    $("#filterPanel").innerHTML = [
      group("Seri iPhone", opts.series.map(s => pill("checkbox", "series", s.id, s.name)).join("") || none("Belum ada seri."), true),
      group("Kapasitas", opts.storage.map(v => pill("checkbox", "storage", v, v)).join("") || none("Data kapasitas belum tersedia."), true),
      group("Warna", opts.colors.map(c => pill("checkbox", "color", c.key, c.name, isHex(c.hex) ? `<i class="dot" style="background:${esc(c.hex)}"></i>` : "")).join("") || none("Data warna belum tersedia."), wide),
      group("Harga", opts.hasPrice
        ? `<div class="price-row">${priceInput("priceMin", "Min", "Harga minimum")}<span>–</span>${priceInput("priceMax", "Maks", "Harga maksimum")}</div><p class="filter-hint">Rentang di katalog: ${money(opts.min)} – ${money(opts.max)}</p>`
        : none("Harga belum tersedia. Filter harga aktif setelah harga diisi."), wide),
      group("Ketersediaan", opts.hasStock
        ? [["all", "Semua"], ["in", "Tersedia"], ["out", "Stok habis"]].map(([v, l]) => pill("radio", "stock", v, l)).join("")
        : none("Data stok belum tersedia."), wide)
    ].join("");
  }

  function syncUI() {
    $$("#filterPanel input[type=checkbox]").forEach(i => {
      const set = i.name === "series" ? state.series : i.name === "storage" ? state.storage : state.colors;
      i.checked = set.has(i.value);
    });
    $$("#filterPanel input[type=radio]").forEach(i => { i.checked = i.value === state.stock; });
    const mn = $("#priceMin"), mx = $("#priceMax");
    if (mn) mn.value = state.min;
    if (mx) mx.value = state.max;
    $("#searchInput").value = state.q;
    $("#sortSelect").value = state.sort;
  }

  const activeCount = () => {
    const r = range();
    return state.series.size + state.storage.size + state.colors.size + (state.stock !== "all" ? 1 : 0) + (r.on ? 1 : 0);
  };

  function chipsFor(r) {
    const out = [];
    state.series.forEach(id => { const s = SERIES.find(x => x.id === id); out.push(["series", id, s ? s.name : id]); });
    state.storage.forEach(v => out.push(["storage", v, v]));
    state.colors.forEach(k => { const c = opts.colors.find(x => x.key === k); out.push(["color", k, c ? c.name : k]); });
    if (state.stock !== "all") out.push(["stock", "", state.stock === "in" ? "Tersedia" : "Stok habis"]);
    if (r.on) out.push(["price", "", r.lo != null && r.hi != null ? `${money(r.lo)} – ${money(r.hi)}` : r.lo != null ? `Min ${money(r.lo)}` : `Maks ${money(r.hi)}`]);
    return out;
  }

  function update() {
    const r = range(), toks = norm(state.q).split(" ").filter(Boolean), n = activeCount();
    const res = catalog.filter(c => matches(c, r, toks));
    res.forEach(c => { c.eff = effPrice(c, r); });
    res.sort(SORTERS[state.sort] || byNewest);

    if (!catalog.length) {
      $("#catalogGrid").innerHTML = empty("Belum ada produk di katalog.");
    } else if (!res.length) {
      const why = [];
      if (toks.length) why.push(`kata kunci “${esc(state.q.trim())}”`);
      if (n) why.push("filter yang dipilih");
      $("#catalogGrid").innerHTML = `<div class="catalog-empty"><h3>Tidak ada produk yang cocok</h3>
        <p>Tidak ditemukan iPhone untuk ${why.join(" dan ") || "pilihan ini"}. Coba kata kunci lain atau kurangi filter.</p>
        <button class="btn btn--ghost btn--sm" data-action="reset-all">Hapus pencarian &amp; filter</button></div>`;
    } else {
      $("#catalogGrid").innerHTML = res.map(c => productCard(c.p)).join("");
    }

    $("#resultCount").textContent = `${res.length} produk ditemukan`;
    $("#activeChips").innerHTML = chipsFor(r).map(c => `<button class="fchip" data-k="${c[0]}" data-v="${esc(c[1])}" aria-label="Hapus filter ${esc(c[2])}">${esc(c[2])} ✕</button>`).join("");

    const note = $("#resultNote");
    const noPrice = r.on ? catalog.filter(c => !list(c.p.variants).some(v => validPrice(v.price))).length : 0;
    note.hidden = !noPrice;
    note.textContent = noPrice ? `${noPrice} produk tidak ikut ditampilkan karena harganya belum tersedia.` : "";

    const cnt = $("#filterCount");
    cnt.hidden = !n; cnt.textContent = n;
    $("#resetBtn").disabled = !n;
    $("#applyBtn").textContent = `Tampilkan ${res.length} produk`;
    $("#searchClear").hidden = !state.q;
  }

  function resetFilters() {
    state.series.clear(); state.storage.clear(); state.colors.clear();
    state.stock = "all"; state.min = ""; state.max = "";
  }

  /* ---------- Panel filter di mobile (bottom sheet) ---------- */
  let lastFocus = null;
  const sheetOpen = () => $("#filters").classList.contains("open");
  function openSheet() {
    lastFocus = document.activeElement;
    $("#filters").classList.add("open"); $("#filterBackdrop").hidden = false;
    document.body.classList.add("no-scroll"); $("#filterClose").focus();
  }
  function closeSheet() {
    $("#filters").classList.remove("open"); $("#filterBackdrop").hidden = true;
    document.body.classList.remove("no-scroll");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function initCatalog() {
    if (!$("#catalogGrid")) return;
    buildCatalog(); renderFilters(); syncUI(); update();

    const search = $("#searchInput");
    search.addEventListener("input", () => { state.q = search.value; update(); });
    search.addEventListener("keydown", e => { if (e.key === "Escape" && state.q) { state.q = ""; syncUI(); update(); } });
    $("#searchClear").addEventListener("click", () => { state.q = ""; syncUI(); update(); search.focus(); });
    $("#sortSelect").addEventListener("change", e => { state.sort = e.target.value; update(); });

    const panel = $("#filterPanel");
    panel.addEventListener("change", e => {
      const t = e.target, sets = { series: state.series, storage: state.storage, color: state.colors };
      if (t.type === "number") return;       // harga sudah ditangani saat mengetik; render ulang di sini membuat klik chip hilang
      if (sets[t.name]) t.checked ? sets[t.name].add(t.value) : sets[t.name].delete(t.value);
      else if (t.name === "stock") state.stock = t.value;
      update();
    });
    panel.addEventListener("input", e => {
      if (e.target.id === "priceMin") state.min = e.target.value;
      else if (e.target.id === "priceMax") state.max = e.target.value;
      else return;
      update();
    });

    $("#resetBtn").addEventListener("click", () => { resetFilters(); syncUI(); update(); });
    $("#filterOpen").addEventListener("click", openSheet);
    $("#filterClose").addEventListener("click", closeSheet);
    $("#applyBtn").addEventListener("click", closeSheet);
    $("#filterBackdrop").addEventListener("click", closeSheet);
    document.addEventListener("keydown", e => { if (e.key === "Escape" && sheetOpen()) closeSheet(); });
    window.addEventListener("resize", () => { if (sheetOpen() && isWide()) closeSheet(); });

    $("#activeChips").addEventListener("click", e => {
      const b = e.target.closest(".fchip"); if (!b) return;
      const k = b.dataset.k, v = b.dataset.v;
      if (k === "series") state.series.delete(v);
      else if (k === "storage") state.storage.delete(v);
      else if (k === "color") state.colors.delete(v);
      else if (k === "stock") state.stock = "all";
      else if (k === "price") { state.min = ""; state.max = ""; }
      syncUI(); update();
    });

    $("#catalogGrid").addEventListener("click", e => {
      if (e.target.closest("[data-action=reset-all]")) { resetFilters(); state.q = ""; syncUI(); update(); }
    });

    /* Klik kartu seri -> katalog terfilter pada seri tersebut */
    $("#categoryGrid").addEventListener("click", e => {
      const a = e.target.closest("[data-series]"); if (!a) return;
      resetFilters(); state.q = ""; state.series.add(a.dataset.series); syncUI(); update();
    });

    /* Ikon cari di header -> menuju kolom pencarian */
    $("#searchBtn").addEventListener("click", () => {
      if (view === "detail") location.hash = "#katalog";
      else $("#katalog").scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => search.focus({ preventScroll: true }), 400);
    });
  }

  /* =====================================================================
     DETAIL PRODUK + ROUTER
     URL: #/produk/<id>?storage=256GB&color=biru  (bisa dibagikan & di-refresh)
     ===================================================================== */
  const BASE_TITLE = document.title;
  let view = "home", homeScroll = null, D = null;

  const SPECS = (typeof SPEC_LABELS !== "undefined" && Array.isArray(SPEC_LABELS)) ? SPEC_LABELS : [
    { key: "layar", label: "Layar" }, { key: "chip", label: "Chipset" }, { key: "kamera", label: "Kamera" },
    { key: "baterai", label: "Baterai" }, { key: "os", label: "Sistem Operasi" }, { key: "konektivitas", label: "Konektivitas" },
    { key: "dimensi", label: "Dimensi" }, { key: "berat", label: "Berat" }];
  const hasText = v => Array.isArray(v) ? v.some(x => String(x == null ? "" : x).trim()) : v != null && String(v).trim() !== "";
  const titleCase = k => String(k).replace(/[_-]+/g, " ").replace(/^./, c => c.toUpperCase());
  const specValue = v => Array.isArray(v)
    ? `<ul>${v.filter(x => String(x == null ? "" : x).trim()).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : esc(v);
  const jump = top => { if (window.scrollTo) window.scrollTo({ top, left: 0, behavior: "instant" }); };

  function parseRoute() {
    const m = /^#\/produk\/([^?]*)(?:\?(.*))?$/.exec(location.hash);
    if (!m) return null;
    let id = m[1]; try { id = decodeURIComponent(id); } catch (e) { /* biarkan apa adanya */ }
    return { id, params: new URLSearchParams(m[2] || "") };
  }

  function setView(name) { $("#homeView").hidden = name !== "home"; $("#detailView").hidden = name !== "detail"; view = name; }

  function route() {
    const r = parseRoute();
    if (r) {
      if (view !== "detail") homeScroll = window.scrollY;
      setView("detail"); showDetail(r); jump(0);
    } else {
      const was = view === "detail";
      setView("home"); document.title = BASE_TITLE;
      if (was) {
        const id = location.hash.slice(1), el = id && document.getElementById(id);
        if (id === "katalog" && homeScroll != null) jump(homeScroll);
        else if (el) el.scrollIntoView(); else jump(0);
      }
    }
  }

  function showDetail(r) {
    const root = $("#detailRoot"), p = PRODUCTS.find(x => x.id === r.id);
    if (!p) {
      D = null; document.title = "Produk tidak ditemukan – " + STORE.name;
      root.innerHTML = `<div class="pd-missing"><h1>Produk tidak ditemukan</h1>
        <p class="muted">Produk dengan ID “${esc(r.id)}” tidak ada di katalog.</p>
        <a class="btn btn--primary" href="#katalog">Kembali ke Katalog</a></div>`;
      return;
    }
    const variants = list(p.variants), colors = list(p.colors).filter(c => c && c.name);
    const imgs = [];
    [p.image].concat(list(p.gallery), colors.map(c => c.image)).forEach(s => { if (s && imgs.indexOf(s) < 0) imgs.push(s); });
    const slides = imgs.length ? imgs.map(src => ({ src })) : [0, 1, 2, 3].map(() => ({ src: null }));
    const vi = variants.findIndex(v => v.storage === r.params.get("storage"));
    const ci = colors.findIndex(c => norm(c.name) === norm(r.params.get("color") || ""));
    D = { p, variants, colors, slides, v: variants.length ? Math.max(0, vi) : -1, c: colors.length ? Math.max(0, ci) : -1, i: 0 };
    document.title = `${p.name} – ${STORE.name}`;
    root.innerHTML = detailHtml(D);
    colorSlide(); setSlide(D.i); refresh();
  }

  function detailHtml(d) {
    const p = d.p, series = SERIES.find(s => s.id === p.series);
    const radios = (name, items, label) => items.map((t, i) =>
      `<label class="opt"><input type="radio" name="${name}" value="${i}"><span>${label(t)}</span></label>`).join("");
    const specs = SPECS.map(s => [s.label, (p.specs || {})[s.key]])
      .concat(Object.keys(p.specs || {}).filter(k => !SPECS.some(s => s.key === k)).map(k => [titleCase(k), p.specs[k]]))
      .filter(x => hasText(x[1]));
    const info = [];
    if (series) info.push(["Seri", series.name]);
    if (d.variants.length) info.push(["Kapasitas", d.variants.map(v => v.storage).filter(Boolean).join(", ")]);
    if (d.colors.length) info.push(["Warna", d.colors.map(c => c.name).join(", ")]);
    const hl = list(p.highlights).filter(hasText);

    return `
    <nav class="breadcrumb" aria-label="Breadcrumb"><ol>
      <li><a href="#top">Beranda</a></li><li><a href="#katalog">iPhone</a></li><li aria-current="page">${esc(p.name)}</li></ol></nav>
    <div class="pd">
      <div class="pd__gallery">
        <div class="pd__stage" id="pdStage" tabindex="0" aria-label="Galeri foto ${esc(p.name)}">
          <div id="pdMain" class="pd__main"></div>
          ${d.slides.length > 1 ? `<button class="pd__nav pd__nav--prev" data-dir="-1" aria-label="Foto sebelumnya"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button class="pd__nav pd__nav--next" data-dir="1" aria-label="Foto berikutnya"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
          <span class="pd__count" id="pdCount"></span>` : ""}
        </div>
        ${d.slides.length > 1 ? `<div class="pd__thumbs" id="pdThumbs">${d.slides.map((s, i) =>
          `<button class="pd__thumb" data-i="${i}" aria-label="Foto ${i + 1}">${s.src ? `<img src="${esc(s.src)}" alt="" loading="lazy" data-ph="${i + 1}">` : `<span>${i + 1}</span>`}</button>`).join("")}</div>` : ""}
      </div>

      <div class="pd__info">
        <p class="pd__series">${esc(series ? series.name : "iPhone")}</p>
        <h1>${esc(p.name)}</h1>
        ${p.badge ? `<span class="tag tag--inline">${esc(p.badge)}</span>` : ""}${chip(p)}
        <div class="pd__price" id="pdPrice" aria-live="polite"></div>

        ${d.variants.length ? `<h2 class="pd__label">Kapasitas <span id="pdStorageVal"></span></h2>
          <div class="pd__opts" role="radiogroup" aria-label="Kapasitas">${radios("pd-storage", d.variants, v => esc(v.storage || "Standar"))}</div>` : ""}
        ${d.colors.length ? `<h2 class="pd__label">Warna <span id="pdColorVal"></span></h2>
          <div class="pd__opts" role="radiogroup" aria-label="Warna">${radios("pd-color", d.colors, c => (isHex(c.hex) ? `<i class="dot" style="background:${esc(c.hex)}"></i>` : "") + esc(c.name))}</div>` : ""}

        <h2 class="pd__label">Ketersediaan</h2>
        <div id="pdStock"></div>

        <div class="pd__actions">
          <button type="button" class="btn btn--primary" id="pdAddCart">Tambah ke Keranjang</button>
          ${cmpBtn(p.id, "btn-compare--lg")}
          <a class="btn btn--ghost" href="#katalog">← Kembali ke Katalog</a>
        </div>
        <p class="pd__cartnote" id="pdCartNote" aria-live="polite" hidden></p>
        <p class="pd__soon">Pesan lewat WhatsApp dari halaman keranjang.</p>

        <section class="pd__box" aria-labelledby="pdInfoTitle">
          <h2 id="pdInfoTitle">Informasi Produk</h2>
          ${hasText(p.description) ? `<p class="pd__desc">${esc(p.description)}</p>` : ""}
          ${hl.length ? `<ul class="pd__hl">${hl.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
          <dl class="pd__dl">${info.map(x => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join("")}</dl>
          ${p.verified === false && STORE.showPlaceholderLabels ? '<p class="pd__soon">Data produk ini masih placeholder dan belum terverifikasi.</p>' : ""}
        </section>
      </div>
    </div>

    <section class="pd__specs" aria-labelledby="pdSpecTitle">
      <h2 id="pdSpecTitle">Spesifikasi</h2>
      ${specs.length ? `<dl class="pd__dl">${specs.map(x => `<div><dt>${esc(x[0])}</dt><dd>${specValue(x[1])}</dd></div>`).join("")}</dl>`
        : '<p class="muted">Spesifikasi belum tersedia.</p>'}
    </section>`;
  }

  /* ---------- Pembaruan tampilan detail (tanpa render ulang) ---------- */
  function setSlide(i) {
    const n = D.slides.length; D.i = ((i % n) + n) % n;
    const s = D.slides[D.i];
    $("#pdMain").innerHTML = s.src
      ? `<img src="${esc(s.src)}" alt="${esc(D.p.name)} – foto ${D.i + 1}" data-ph="Gambar Produk">`
      : `<div class="placeholder"><span>${n > 1 ? `Foto ${D.i + 1} · placeholder` : "Gambar Produk"}</span></div>`;
    const cnt = $("#pdCount"); if (cnt) cnt.textContent = `${D.i + 1} / ${n}`;
    $$(".pd__thumb").forEach((b, k) => { b.classList.toggle("is-active", k === D.i); b.setAttribute("aria-current", k === D.i ? "true" : "false"); });
  }

  function colorSlide() {          // jika warna punya foto sendiri, tampilkan fotonya
    const c = D.colors[D.c];
    if (c && c.image) { const k = D.slides.findIndex(s => s.src === c.image); if (k >= 0) D.i = k; }
  }

  function refresh() {
    const v = D.variants[D.v], c = D.colors[D.c];
    $$("#detailRoot input[name=pd-storage]").forEach((el, k) => { el.checked = k === D.v; });
    $$("#detailRoot input[name=pd-color]").forEach((el, k) => { el.checked = k === D.c; });
    const sv = $("#pdStorageVal"), cv = $("#pdColorVal");
    if (sv) sv.textContent = v && v.storage ? "· " + v.storage : "";
    if (cv) cv.textContent = c ? "· " + c.name : "";

    $("#pdPrice").innerHTML = v && validPrice(v.price)
      ? `<span class="pd__price-val">${money(v.price)}</span>${v.storage ? `<span class="muted small">Harga untuk ${esc(v.storage)}</span>` : ""}`
      : '<span class="pd__price-val pd__price-val--tbd">Harga menyusul</span>';

    const st = v && typeof v.stock === "boolean" ? v.stock : D.p.stock;
    $("#pdStock").innerHTML = st === true ? '<span class="stockpill stockpill--in">Tersedia</span>'
      : st === false ? '<span class="stockpill stockpill--out">Stok habis</span>'
      : '<span class="stockpill stockpill--na">Informasi stok belum tersedia</span>';

    cartState();

    const q = new URLSearchParams();
    if (v && v.storage) q.set("storage", v.storage);
    if (c) q.set("color", norm(c.name));
    history.replaceState(null, "", detailHref(D.p.id) + (q.toString() ? "?" + q : ""));
  }

  /* ---------- Keranjang di halaman detail (Tahap 6) ---------- */
  function cartSel() {      // pilihan yang sedang tampil: kapasitas + warna
    const v = D.variants[D.v], c = D.colors[D.c];
    return { storage: v ? v.storage : "", color: c ? c.name : "" };
  }
  function cartState() {    // tombol "Tambah ke Keranjang" + catatan jumlah di keranjang
    const btn = $("#pdAddCart"), note = $("#pdCartNote");
    if (!btn || !D) return;
    if (!CART) { btn.disabled = true; btn.textContent = "Keranjang tidak tersedia"; return; }
    const sel = cartSel(), e = CART.evaluate(D.p, sel.storage, sel.color);
    const off = !e.ok && (e.reason === "price" || e.reason === "stock");
    btn.disabled = off;
    btn.setAttribute("aria-disabled", String(off));
    btn.textContent = off ? (e.reason === "price" ? "Harga menyusul" : "Stok habis") : "Tambah ke Keranjang";
    btn.title = off ? (e.reason === "price" ? "Produk tanpa harga belum bisa dimasukkan ke keranjang" : "Stok habis") : "";
    if (note) {
      const n = CART.qtyOf(D.p.id, sel.storage, sel.color);
      note.hidden = !n;
      note.innerHTML = n ? `Di keranjang: <strong>${n}</strong> untuk pilihan ini · <a href="cart.html">Lihat Keranjang</a>` : "";
    }
  }

  function initDetail() {
    const root = $("#detailRoot");
    if (CART) window.addEventListener(CART.EVENT, cartState);
    root.addEventListener("click", e => {
      if (!D || !CART || !e.target.closest("#pdAddCart")) return;
      const sel = cartSel();
      CART.addAndNotify(D.p.id, { storage: sel.storage, color: sel.color });
    });
    root.addEventListener("change", e => {
      if (!D) return;
      if (e.target.name === "pd-storage") D.v = +e.target.value;
      else if (e.target.name === "pd-color") { D.c = +e.target.value; colorSlide(); setSlide(D.i); }
      else return;
      refresh();
    });
    root.addEventListener("click", e => {
      if (!D) return;
      const t = e.target.closest(".pd__thumb"), n = e.target.closest(".pd__nav");
      if (t) setSlide(+t.dataset.i); else if (n) setSlide(D.i + +n.dataset.dir);
    });
    root.addEventListener("keydown", e => {
      if (!D || !e.target.closest("#pdStage")) return;
      if (e.key === "ArrowLeft") setSlide(D.i - 1); else if (e.key === "ArrowRight") setSlide(D.i + 1);
    });
    let x0 = null;
    root.addEventListener("touchstart", e => { x0 = e.target.closest("#pdStage") ? e.touches[0].clientX : null; }, { passive: true });
    root.addEventListener("touchend", e => {
      if (x0 == null || !D) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) setSlide(D.i + (dx < 0 ? 1 : -1));
    });
    window.addEventListener("hashchange", route);
    window.addEventListener("pageshow", e => { if (e.persisted) { cartState(); if (CMP) CMP.sync(); } });
    route();
  }

  function init() {
    validate();
    renderStatic();
    renderCategories();
    renderProducts();
    renderPromos();
    renderServices();
    initCatalog();
    initNav();
    initDetail();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
