/* =====================================================================
   AKBAR – checkout.js  (Tahap 7)
   Merender checkout.html: formulir pemesan + ringkasan, lalu membuka WhatsApp
   dengan pesan siap kirim. Data produk selalu dari products.js lewat
   js/cart-store.js. Keranjang TIDAK PERNAH dihapus oleh file ini.
   Urutan pemuatan: products.js -> compare-store.js -> cart-store.js -> checkout.js
   ===================================================================== */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const root = $("#checkoutRoot");
  const K = window.AKBAR_CART;

  if (typeof STORE === "undefined" || typeof PRODUCTS === "undefined" || typeof SERIES === "undefined" || !K) {
    console.error("[AKBAR] products.js atau cart-store.js gagal dimuat.");
    if (root) root.innerHTML = '<p class="empty">Halaman checkout tidak dapat dimuat.</p>';
    return;
  }

  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => new Intl.NumberFormat("id-ID", { style: "currency", currency: STORE.currency || "IDR", maximumFractionDigits: 0 }).format(n).replace(/ /g, " ");
  const list = a => (Array.isArray(a) ? a : []);
  const WA = String(STORE.checkoutWhatsapp || "628818122996").replace(/\D/g, "");
  const DRAFT = "akbar:checkout";

  /* ---------- Header & footer (sama dengan compare.html) ---------- */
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
    if (window.AKBAR_CART) $("#footerContact").innerHTML = window.AKBAR_CART.contactHtml();
    $("#footerServices").innerHTML = list(typeof SERVICES === "undefined" ? [] : SERVICES).map(s => `<a href="index.html#layanan">${esc(s.title)}</a>`).join("");
    $("#year").textContent = new Date().getFullYear();

    const btn = $("#navToggle"), nav = $("#nav");
    btn.addEventListener("click", () => btn.setAttribute("aria-expanded", nav.classList.toggle("open")));
    nav.addEventListener("click", e => { if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
    const header = $("#header"), onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* ---------- Data pemesan & validasi ---------- */
  const FIELDS = [
    { id: "name",    label: "Nama lengkap",   max: 60,  attr: 'type="text" autocomplete="name"' },
    { id: "phone",   label: "Nomor WhatsApp", max: 20,  attr: 'type="tel" inputmode="tel" autocomplete="tel"', hint: "Contoh: 081234567890" },
    { id: "address", label: "Alamat lengkap", max: 300, area: 3, attr: 'autocomplete="street-address"', hint: "Jalan, nomor rumah, kecamatan, kota, kode pos" },
    { id: "note",    label: "Catatan",        max: 300, area: 2, attr: "", optional: true }
  ];

  const oneLine = s => String(s || "").replace(/\s+/g, " ").trim();

  /* "0812-3456 7890" / "+62 812..." -> "62812..." ; null bila tidak valid */
  function normalizePhone(s) {
    const raw = String(s || "").trim();
    if (!/^\+?[\d\s().-]+$/.test(raw)) return null;
    let d = raw.replace(/\D/g, "");
    if (d.charAt(0) === "0") d = "62" + d.slice(1);
    return /^628\d{7,11}$/.test(d) ? d : null;
  }

  function validate(v) {
    const e = {};
    const name = oneLine(v.name), address = oneLine(v.address);
    if (!name) e.name = "Nama wajib diisi.";
    else if (name.length < 2 || !/[A-Za-zÀ-ɏ]/.test(name)) e.name = "Masukkan nama yang benar (minimal 2 huruf).";
    if (!oneLine(v.phone)) e.phone = "Nomor WhatsApp wajib diisi.";
    else if (!normalizePhone(v.phone)) e.phone = "Nomor tidak valid. Gunakan nomor Indonesia, mis. 081234567890.";
    if (!address) e.address = "Alamat wajib diisi.";
    else if (address.length < 10) e.address = "Alamat terlalu singkat. Tulis alamat lengkap.";
    FIELDS.forEach(f => { if (!e[f.id] && String(v[f.id] || "").trim().length > f.max) e[f.id] = `${f.label} maksimal ${f.max} karakter.`; });
    return e;
  }

  /* ---------- Pesan WhatsApp ---------- */
  function buildMessage(v, lines, total) {
    const items = lines.map((l, i) => [
      `${i + 1}. ${l.name}`,
      l.storage ? `   Kapasitas: ${l.storage}` : "",
      l.color ? `   Warna: ${l.color}` : "",
      `   ${l.qty} x ${money(l.unit)} = ${money(l.subtotal)}`
    ].filter(Boolean).join("\n"));
    const note = String(v.note || "").trim();
    return [
      `Halo ${STORE.name}, saya ingin memesan:`, "",
      items.join("\n"), "",
      `Total: ${money(total)}`, "",
      "Data pemesan",
      `Nama: ${oneLine(v.name)}`,
      `No. WhatsApp: +${normalizePhone(v.phone)}`,
      `Alamat: ${oneLine(v.address)}`,
      note ? `Catatan: ${note}` : "",
      "", "Mohon konfirmasi ketersediaan dan pesanan saya. Terima kasih."
    ].filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n");
  }
  const waUrl = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

  /* ---------- Isian sementara (hanya tab ini) ---------- */
  function readDraft() {
    try { const d = JSON.parse(sessionStorage.getItem(DRAFT)); return d && typeof d === "object" ? d : {}; }
    catch (e) { return {}; }
  }
  const values = () => FIELDS.reduce((o, f) => { const el = $("#co-" + f.id); o[f.id] = el ? el.value : ""; return o; }, {});
  function saveDraft() { try { sessionStorage.setItem(DRAFT, JSON.stringify(values())); } catch (e) { /* abaikan */ } }

  /* ---------- Tampilan ---------- */
  const BREAD = '<nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="index.html">Beranda</a></li><li><a href="cart.html">Keranjang</a></li><li aria-current="page">Checkout</li></ol></nav>';
  let shown = "";            // sidik ringkasan yang sedang dilihat pembeli
  let tried = false;         // sudah pernah menekan kirim -> validasi ulang saat mengetik

  const ready = L => L.length > 0 && L.every(l => l.available);
  const signature = L => JSON.stringify(L.map(l => [l.key, l.qty, l.unit, l.available]));

  function blockedHtml(L) {
    return `${BREAD}<div class="cart-empty">
      <h1>${L.length ? "Keranjang perlu diperiksa" : "Keranjang Anda masih kosong"}</h1>
      <p>${L.length ? "Ada item yang harganya belum tersedia atau stoknya habis. Hapus item tersebut di keranjang untuk melanjutkan." : "Tambahkan produk ke keranjang sebelum checkout."}</p>
      <a class="btn btn--primary" href="${L.length ? "cart.html" : "index.html#katalog"}">${L.length ? "Buka Keranjang" : "Mulai Belanja"}</a>
    </div>`;
  }

  function fieldHtml(f, val) {
    const id = "co-" + f.id;
    const common = `id="${id}" name="${f.id}" maxlength="${f.max}" ${f.attr} aria-describedby="${id}-err"${f.optional ? "" : ' aria-required="true"'}`;
    return `<div class="co-field">
      <label for="${id}">${f.label}${f.optional ? " <span>(opsional)</span>" : ""}</label>
      ${f.area ? `<textarea ${common} rows="${f.area}">${esc(val)}</textarea>` : `<input ${common} value="${esc(val)}">`}
      ${f.hint ? `<p class="co-hint">${f.hint}</p>` : ""}
      <p class="co-error" id="${id}-err" role="alert" hidden></p>
    </div>`;
  }

  function summaryHtml(L) {
    const T = K.totals(L);
    return `<h2 id="coSumTitle">Ringkasan Pesanan</h2>
      <ul class="co-lines">${L.map(l => `<li><strong>${esc(K.label(l))}</strong>
        <span class="muted">${l.qty} × ${money(l.unit)}</span><span class="co-sub">${money(l.subtotal)}</span></li>`).join("")}</ul>
      <dl class="cart-summary__rows">
        <div><dt>Jumlah produk</dt><dd>${T.items}</dd></div>
        <div class="cart-summary__total"><dt>Total</dt><dd id="coTotal">${money(T.sum)}</dd></div>
      </dl>
      <p class="cart-summary__soon">Total adalah harga produk. Ketersediaan, pengiriman, dan pembayaran dikonfirmasi admin.</p>
      <a class="btn btn--ghost cart-summary__cta" href="cart.html">← Ubah Keranjang</a>`;
  }

  function render() {
    const L = K.get();
    document.title = "Checkout – " + STORE.name;
    if (!ready(L)) { shown = ""; root.innerHTML = blockedHtml(L); return; }
    shown = signature(L);
    if ($("#coForm")) {                                   // formulir sudah ada: jangan hapus isian
      $("#coSummary").innerHTML = summaryHtml(L);
      $("#coSent").hidden = true;                         // tautan lama bisa berisi pesanan lama
      return;
    }
    const d = readDraft();
    tried = false;
    root.innerHTML = `${BREAD}
      <div class="cart-head"><h1>Checkout</h1></div>
      <div class="cart-layout">
        <form class="co-form" id="coForm" novalidate>
          ${FIELDS.map(f => fieldHtml(f, typeof d[f.id] === "string" ? d[f.id] : "")).join("")}
          <button type="submit" class="btn btn--primary cart-summary__cta">Kirim Pesanan via WhatsApp</button>
          <p class="co-hint">Pesanan baru terkirim setelah Anda menekan Kirim di WhatsApp. Keranjang tidak dihapus otomatis.</p>
          <div class="co-sent" id="coSent" role="status" hidden>
            <p><strong>Pesan sudah disiapkan.</strong> Tekan Kirim di WhatsApp, lalu tunggu konfirmasi admin. Keranjang Anda masih tersimpan.</p>
            <a class="btn btn--primary cart-summary__cta" id="coWaLink" target="_blank" rel="noopener">Buka WhatsApp lagi</a>
          </div>
        </form>
        <aside class="cart-summary" id="coSummary" aria-labelledby="coSumTitle">${summaryHtml(L)}</aside>
      </div>`;
  }

  function showErrors(errors) {
    FIELDS.forEach(f => {
      const el = $("#co-" + f.id), msg = $("#co-" + f.id + "-err");
      msg.textContent = errors[f.id] || "";
      msg.hidden = !errors[f.id];
      el.setAttribute("aria-invalid", errors[f.id] ? "true" : "false");
    });
  }

  /* ---------- Interaksi ---------- */
  root.addEventListener("input", () => {
    if (!$("#coForm")) return;
    saveDraft();
    $("#coSent").hidden = true;
    if (tried) showErrors(validate(values()));
  });

  root.addEventListener("submit", e => {
    e.preventDefault();
    tried = true;
    const v = values(), errors = validate(v);
    showErrors(errors);
    const first = FIELDS.find(f => errors[f.id]);
    if (first) { $("#co-" + first.id).focus(); return; }

    const L = K.get();                                    // baca ulang tepat sebelum mengirim
    if (!ready(L) || signature(L) !== shown) {
      render();
      K.toast("Keranjang berubah. Periksa ringkasan pesanan lalu kirim lagi.", "warn");
      return;
    }
    saveDraft();
    const url = waUrl(buildMessage(v, L, K.totals(L).sum));
    $("#coWaLink").href = url;
    $("#coSent").hidden = false;
    window.location.href = url;                           // tab yang sama: tidak diblokir pop-up Safari
  });

  window.addEventListener(K.EVENT, render);
  window.addEventListener("pageshow", e => { if (e.persisted) { render(); K.sync(); } });

  renderChrome();
  render();
  K.sync();
})();
