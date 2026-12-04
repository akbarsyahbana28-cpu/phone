/* =====================================================================
   AKBAR – compare.js  (Tahap 5)
   Merender compare.html: daftar ID dari LocalStorage (lewat compare-store.js)
   + data produk dari products.js. Tidak ada data produk di file ini.
   Nilai yang kosong selalu tampil "Informasi belum tersedia" (tidak dikarang).
   ===================================================================== */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const root = $("#cmpRoot");
  const C = window.AKBAR_COMPARE;

  if (typeof STORE === "undefined" || typeof PRODUCTS === "undefined" || typeof SERIES === "undefined" || !C) {
    console.error("[AKBAR] products.js atau compare-store.js gagal dimuat.");
    if (root) root.innerHTML = '<p class="empty">Halaman perbandingan tidak dapat dimuat.</p>';
    return;
  }

  /* ---------- Helper ---------- */
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => new Intl.NumberFormat("id-ID", { style: "currency", currency: STORE.currency || "IDR", maximumFractionDigits: 0 }).format(n);
  const list = a => (Array.isArray(a) ? a : []);
  const isHex = s => /^#[0-9a-f]{3,8}$/i.test(String(s || ""));
  const validPrice = n => typeof n === "number" && isFinite(n) && n > 0;
  const norm = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const txt = v => String(v == null ? "" : v).trim();
  const hasText = v => Array.isArray(v) ? v.some(x => txt(x)) : txt(v) !== "";
  const titleCase = k => String(k).replace(/[_-]+/g, " ").replace(/^./, c => c.toUpperCase());
  const detailHref = id => "index.html#/produk/" + encodeURIComponent(id);
  const NA = '<span class="cmp__na">Informasi belum tersedia</span>';
  const na = () => ({ html: NA, key: null });

  const media = (src, alt) => src
    ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" data-ph="Gambar Produk">`
    : '<div class="placeholder"><span>Gambar Produk</span></div>';

  /* Gambar gagal dimuat -> kembali ke placeholder (sama seperti app.js) */
  document.addEventListener("error", e => {
    const img = e.target;
    if (img && img.tagName === "IMG" && img.dataset.ph) {
      const d = document.createElement("div");
      d.className = "placeholder";
      d.innerHTML = `<span>${esc(img.dataset.ph)}</span>`;
      img.replaceWith(d);
    }
  }, true);

  /* ---------- Header & footer (sama dengan index.html) ---------- */
  function renderChrome() {
    const a = STORE.announcement, top = $("#topbar");
    if (a && a.text) {
      top.innerHTML = esc(a.text) + (a.link ? ` <a href="${esc(a.link)}">${esc(a.linkLabel || "Selengkapnya")}</a>` : "");
      top.hidden = false;
    }
    document.querySelectorAll(".brand__logo").forEach(el => {
      if (STORE.logo) { el.classList.add("has-logo"); el.innerHTML = `<img src="${esc(STORE.logo)}" alt="Logo AKBAR">`; }
    });
    $("#footerAbout").textContent = STORE.about || "";
    const c = STORE.contact || {};
    $("#footerContact").innerHTML = `<p>WhatsApp: ${esc(c.whatsapp)}</p><p>Email: ${esc(c.email)}</p><p>${esc(c.hours)}</p>` +
      ((STORE.showPlaceholderLabels && c.verified === false) ? '<span class="chip">Placeholder</span>' : "");
    $("#footerServices").innerHTML = list(typeof SERVICES === "undefined" ? [] : SERVICES).map(s => `<a href="index.html#layanan">${esc(s.title)}</a>`).join("");
    $("#year").textContent = new Date().getFullYear();

    const btn = $("#navToggle"), nav = $("#nav");
    btn.addEventListener("click", () => btn.setAttribute("aria-expanded", nav.classList.toggle("open")));
    nav.addEventListener("click", e => { if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
    const header = $("#header"), onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* ---------- Sel: setiap sel = { html, key }. key null = data tidak tersedia ---------- */
  const listHtml = items => `<ul class="cmp__list">${items.join("")}</ul>`;

  const priceCell = p => {
    const ps = list(p.variants).map(v => v.price).filter(validPrice);
    return ps.length
      ? { html: `<span class="cmp__muted">Mulai dari</span><span class="cmp__price">${money(Math.min.apply(null, ps))}</span>`, key: String(Math.min.apply(null, ps)) }
      : { html: '<span class="cmp__price cmp__price--tbd">Harga menyusul</span>', key: null };
  };

  const capacityCell = p => {
    const vs = list(p.variants).filter(v => v && v.storage);
    if (!vs.length) return na();
    return {
      html: listHtml(vs.map(v => `<li><strong>${esc(v.storage)}</strong><span class="cmp__muted">${validPrice(v.price) ? money(v.price) : "Harga menyusul"}</span></li>`)),
      key: vs.map(v => norm(v.storage)).sort().join("|")
    };
  };

  const colorCell = p => {
    const cs = list(p.colors).filter(c => c && c.name);
    if (!cs.length) return na();
    return {
      html: listHtml(cs.map(c => `<li>${isHex(c.hex) ? `<i class="dot" style="background:${esc(c.hex)}"></i>` : ""}${esc(c.name)}</li>`)),
      key: cs.map(c => norm(c.name)).sort().join("|")
    };
  };

  const pill = st => st === true ? '<span class="stockpill stockpill--in">Tersedia</span>' : '<span class="stockpill stockpill--out">Stok habis</span>';
  const stockCell = p => {
    const vs = list(p.variants).filter(v => v && v.storage);
    const perVariant = vs.some(v => typeof v.stock === "boolean");
    if (perVariant) {                                   // stok per kapasitas
      const rows = vs.map(v => {
        const st = typeof v.stock === "boolean" ? v.stock : p.stock;
        return { v, st, html: `<li><strong>${esc(v.storage)}</strong>${typeof st === "boolean" ? pill(st) : '<span class="cmp__na">Informasi belum tersedia</span>'}</li>` };
      });
      return { html: listHtml(rows.map(r => r.html)), key: rows.map(r => norm(r.v.storage) + ":" + r.st).join("|") };
    }
    if (p.stock === true || p.stock === false) return { html: pill(p.stock), key: String(p.stock) };
    return na();
  };

  const specCell = (p, row) => {
    const v = row.from ? p[row.from] : (p.specs || {})[row.key];
    if (!hasText(v)) return na();
    const items = Array.isArray(v) ? v.filter(x => txt(x)) : [v];
    return {
      html: Array.isArray(v) ? listHtml(items.map(x => `<li>${esc(txt(x))}</li>`)) : esc(txt(v)),
      key: items.map(norm).filter(Boolean).sort().join("|") || null
    };
  };

  /* ---------- Susun baris ---------- */
  function buildGroups(prods) {
    const groups = [{
      title: "Informasi Utama", rows: [
        { label: "Harga", cells: prods.map(priceCell) },
        { label: "Pilihan kapasitas", cells: prods.map(capacityCell) },
        { label: "Pilihan warna", cells: prods.map(colorCell) },
        { label: "Ketersediaan stok", cells: prods.map(stockCell) }
      ]
    }];
    const known = new Set();
    list(typeof COMPARE_GROUPS === "undefined" ? [] : COMPARE_GROUPS).forEach(g => {
      const rows = [];
      list(g.rows).forEach(r => {
        if (!r.from) known.add(r.key);
        const cells = prods.map(p => specCell(p, r));
        if (r.optional && cells.every(c => c.key == null)) return;     // baris opsional tanpa data: disembunyikan
        rows.push({ label: r.label, cells });
      });
      if (rows.length) groups.push({ title: g.title, rows });
    });
    // kunci specs lain yang tidak ada di COMPARE_GROUPS dan punya isi
    const extra = [];
    prods.forEach(p => Object.keys(p.specs || {}).forEach(k => { if (!known.has(k) && hasText(p.specs[k]) && extra.indexOf(k) < 0) extra.push(k); }));
    if (extra.length) groups.push({ title: "Spesifikasi Lainnya", rows: extra.map(k => ({ label: titleCase(k), cells: prods.map(p => specCell(p, { key: k })) })) });

    // penanda perbedaan: minimal 2 nilai yang tersedia dan tidak sama
    groups.forEach(g => g.rows.forEach(r => {
      const avail = r.cells.map(c => c.key).filter(k => k != null && k !== "");
      r.diff = prods.length > 1 && avail.length >= 2 && new Set(avail).size > 1;
    }));
    return groups;
  }

  /* ---------- Render ---------- */
  let onlyDiff = false;

  function headCell(p) {
    const series = SERIES.find(s => s.id === p.series);
    const ph = STORE.showPlaceholderLabels && p.verified === false ? '<span class="chip">Placeholder</span>' : "";
    return `<th scope="col" class="cmp__prod">
      <a class="cmp__media" href="${detailHref(p.id)}" tabindex="-1" aria-hidden="true">${media(p.image || list(p.gallery)[0], p.name)}</a>
      <p class="cmp__series">${esc(series ? series.name : "iPhone")}</p>
      <h2 class="cmp__name"><a href="${detailHref(p.id)}">${esc(p.name)}</a></h2>${ph}
      <div class="cmp__btns">
        <a class="btn btn--primary btn--sm" href="${detailHref(p.id)}">Lihat Detail</a>
        <button type="button" class="btn btn--ghost btn--sm" data-compare-remove="${esc(p.id)}" aria-label="Hapus ${esc(p.name)} dari perbandingan">Hapus</button>
      </div>
    </th>`;
  }

  function tableHtml(prods) {
    const n = prods.length;
    let groups = buildGroups(prods);
    if (onlyDiff && n > 1) groups = groups.map(g => ({ title: g.title, rows: g.rows.filter(r => r.diff) })).filter(g => g.rows.length);

    const body = groups.map(g => `
      <tr class="cmp__group"><th scope="rowgroup">${esc(g.title)}</th><td colspan="${n}"></td></tr>
      ${g.rows.map(r => `<tr class="cmp__row${r.diff ? " is-diff" : ""}"><th scope="row">${esc(r.label)}${r.diff ? ' <span class="cmp__badge">Berbeda</span>' : ""}</th>${r.cells.map(c => `<td>${c.html}</td>`).join("")}</tr>`).join("")}`).join("");

    return `<div class="cmp-scroll" style="--n:${n}" tabindex="0" role="region" aria-label="Tabel perbandingan produk, dapat digulir ke samping">
      <table class="cmp">
        <caption class="sr-only">Perbandingan ${n} iPhone</caption>
        <colgroup><col class="cmp__c0">${prods.map(() => "<col>").join("")}</colgroup>
        <thead><tr><th scope="col" class="cmp__corner"><span>Produk</span></th>${prods.map(headCell).join("")}</tr></thead>
        <tbody>${body || `<tr class="cmp__row"><th scope="row">Perbedaan</th><td colspan="${n}">Tidak ada perbedaan pada data yang tersedia.</td></tr>`}</tbody>
      </table>
    </div>
    ${n > 1 ? '<p class="cmp__swipe">← Geser tabel ke samping untuk melihat semua produk →</p>' : ""}`;
  }

  function emptyHtml() {
    return `<div class="cmp-empty">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3L4 7l4 4M4 7h12M16 21l4-4-4-4M20 17H8"/></svg>
      <h1>Belum ada produk untuk dibandingkan</h1>
      <p>Pilih hingga ${C.MAX} iPhone dengan menekan tombol “Bandingkan” di katalog atau di halaman detail produk. Produk yang Anda pilih akan muncul di sini.</p>
      <a class="btn btn--primary" href="index.html#katalog">Kembali ke Katalog</a>
    </div>`;
  }

  function render() {
    const prods = C.get().map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean), n = prods.length;
    document.title = (n ? `Bandingkan ${n} iPhone` : "Bandingkan iPhone") + " – " + STORE.name;

    if (!n) { root.innerHTML = `<nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="index.html">Beranda</a></li><li aria-current="page">Bandingkan</li></ol></nav>` + emptyHtml(); return; }

    const hint = n === 1 ? `Pilih minimal 2 produk untuk melihat perbedaan. <a href="index.html#katalog">Tambah produk</a>`
      : n < C.MAX ? `Anda masih bisa menambah ${C.MAX - n} produk lagi. <a href="index.html#katalog">Tambah produk</a>` : `Batas ${C.MAX} produk tercapai. Hapus salah satu untuk menambah yang lain.`;

    root.innerHTML = `
      <nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="index.html">Beranda</a></li><li aria-current="page">Bandingkan</li></ol></nav>
      <div class="cmp-head">
        <div>
          <h1>Bandingkan iPhone</h1>
          <p class="cmp-head__count" aria-live="polite"><strong>${n}</strong> dari ${C.MAX} produk dipilih</p>
          <p class="cmp-head__hint">${hint}</p>
        </div>
        <div class="cmp-tools">
          <label class="cmp-toggle"><input type="checkbox" id="onlyDiff"${onlyDiff ? " checked" : ""}${n < 2 ? " disabled" : ""}><span>Hanya tampilkan perbedaan</span></label>
          <a class="btn btn--ghost btn--sm" href="index.html#katalog">← Kembali ke Katalog</a>
          <button type="button" class="btn btn--ghost btn--sm btn--danger" data-compare-clear>Hapus Semua</button>
        </div>
      </div>
      ${n > 1 ? '<p class="cmp__legend"><span class="cmp__badge">Berbeda</span> menandai baris yang nilainya berbeda antarproduk. Penanda ini hanya menunjukkan perbedaan, bukan penilaian mana yang lebih baik.</p>' : ""}
      <div id="cmpTable">${tableHtml(prods)}</div>`;
  }

  function renderTable() {   // dipakai saat filter "hanya perbedaan" berubah (tanpa render ulang seluruh halaman)
    const prods = C.get().map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
    $("#cmpTable").innerHTML = tableHtml(prods);
  }

  root.addEventListener("change", e => {
    if (e.target.id === "onlyDiff") { onlyDiff = e.target.checked; renderTable(); }
  });
  window.addEventListener(C.EVENT, render);     // perubahan daftar langsung memperbarui tampilan

  renderChrome();
  render();
})();
