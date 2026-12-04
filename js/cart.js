/* =====================================================================
   AKBAR – cart.js  (Tahap 6)
   Merender cart.html dari keranjang (js/cart-store.js, LocalStorage) dan
   data produk (js/products.js). Tidak ada data produk di file ini.
   Harga yang tidak valid tidak pernah dihitung sebagai Rp0.
   ===================================================================== */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const root = $("#cartRoot");
  const K = window.AKBAR_CART;

  if (typeof STORE === "undefined" || typeof PRODUCTS === "undefined" || typeof SERIES === "undefined" || !K) {
    console.error("[AKBAR] products.js atau cart-store.js gagal dimuat.");
    if (root) root.innerHTML = '<p class="empty">Halaman keranjang tidak dapat dimuat.</p>';
    return;
  }

  /* ---------- Helper ---------- */
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => new Intl.NumberFormat("id-ID", { style: "currency", currency: STORE.currency || "IDR", maximumFractionDigits: 0 }).format(n);
  const list = a => (Array.isArray(a) ? a : []);
  const isHex = s => /^#[0-9a-f]{3,8}$/i.test(String(s || ""));
  const norm = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

  const detailHref = l => {
    const q = new URLSearchParams();
    if (l.storage) q.set("storage", l.storage);
    if (l.color) q.set("color", norm(l.color));
    return "index.html#/produk/" + encodeURIComponent(l.id) + (q.toString() ? "?" + q : "");
  };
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

  /* ---------- Tampilan ---------- */
  let confirmClear = false, notice = "", focusTarget = null;

  const BREAD = '<nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="index.html">Beranda</a></li><li aria-current="page">Keranjang</li></ol></nav>';

  function emptyHtml() {
    return `${BREAD}${notice ? `<p class="cart-notice cart-notice--warn" role="alert">${esc(notice)}</p>` : ""}
    <div class="cart-empty">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8a3 3 0 016 0"/></svg>
      <h1>Keranjang Anda masih kosong</h1>
      <p>Pilih iPhone yang Anda inginkan di katalog, lalu tambahkan ke keranjang. Produk yang Anda pilih akan muncul di sini.</p>
      <a class="btn btn--primary" href="index.html#katalog">Mulai Belanja</a>
    </div>`;
  }

  function lineHtml(l) {
    const meta = [];
    if (l.storage) meta.push(`<span>Kapasitas: <strong>${esc(l.storage)}</strong></span>`);
    if (l.color) meta.push(`<span>Warna: <strong>${l.colorObj && isHex(l.colorObj.hex) ? `<i class="dot" style="background:${esc(l.colorObj.hex)}"></i>` : ""}${esc(l.color)}</strong></span>`);
    const warn = l.reason === "price" ? "Harga belum tersedia. Item ini tidak dihitung dalam total dan belum bisa dipesan."
      : l.reason === "stock" ? "Stok habis. Item ini tidak dihitung dalam total dan belum bisa dipesan." : "";
    const atMax = l.max != null && l.qty >= l.max;
    const nm = esc(l.name + (l.storage ? " " + l.storage : "") + (l.color ? " " + l.color : ""));
    return `<li class="cart-item${l.available ? "" : " is-unavailable"}" data-key="${esc(l.key)}">
      <a class="cart-item__media" href="${esc(detailHref(l))}" tabindex="-1" aria-hidden="true">${media(l.image, l.name)}</a>
      <div class="cart-item__info">
        <p class="cart-item__series">${esc(l.series)}</p>
        <h2 class="cart-item__name"><a href="${esc(detailHref(l))}">${esc(l.name)}</a></h2>
        ${meta.length ? `<p class="cart-item__meta">${meta.join("")}</p>` : ""}
        <p class="cart-item__unit">${l.unit != null ? `${money(l.unit)} <span class="muted">/ unit</span>` : '<span class="cart-item__tbd">Harga belum tersedia</span>'}</p>
        ${warn ? `<p class="cart-item__warn" role="alert">${esc(warn)}</p>` : ""}
        ${l.max != null ? `<p class="muted small">Stok tersedia: ${l.max}${atMax ? " (batas tercapai)" : ""}</p>` : ""}
      </div>
      <div class="cart-item__controls">
        <div class="qty" role="group" aria-label="Jumlah ${nm}">
          <button type="button" class="qty__btn" data-cart-dec="${esc(l.key)}" aria-label="Kurangi jumlah ${nm}"${l.qty <= 1 ? " disabled" : ""}>−</button>
          <span class="qty__val" aria-live="polite" aria-label="Jumlah">${l.qty}</span>
          <button type="button" class="qty__btn" data-cart-inc="${esc(l.key)}" aria-label="Tambah jumlah ${nm}"${atMax ? " disabled" : ""}>+</button>
        </div>
        <p class="cart-item__sub">${l.subtotal != null ? `<span class="muted small">Subtotal</span><strong>${money(l.subtotal)}</strong>` : '<span class="muted small">Subtotal</span><strong class="cart-item__tbd">Tidak dihitung</strong>'}</p>
        <button type="button" class="cart-item__remove" data-cart-remove="${esc(l.key)}" aria-label="Hapus ${nm} dari keranjang">Hapus</button>
      </div>
    </li>`;
  }

  function summaryHtml(T) {
    const canCheckout = T.counted > 0 && T.uncounted === 0;
    const totalTxt = T.counted > 0 ? money(T.sum) : "Belum dapat dihitung";
    return `<aside class="cart-summary" aria-labelledby="cartSumTitle">
      <h2 id="cartSumTitle">Ringkasan Belanja</h2>
      <dl class="cart-summary__rows">
        <div><dt>Jumlah produk</dt><dd>${T.items}</dd></div>
        <div><dt>Jenis item</dt><dd>${T.lines}</dd></div>
        <div class="cart-summary__total"><dt>Total</dt><dd id="cartTotal">${totalTxt}</dd></div>
      </dl>
      ${T.uncounted ? `<p class="cart-notice cart-notice--warn">${T.uncounted} item tidak dihitung karena harganya belum tersedia atau stoknya habis. Hapus item tersebut untuk melanjutkan ke checkout.</p>` : ""}
      <button type="button" class="btn btn--primary cart-summary__cta" id="checkoutBtn"${canCheckout ? "" : " disabled aria-disabled=\"true\""}>Checkout</button>
      <p class="cart-summary__soon">Isi data pemesan, lalu kirim pesanan lewat WhatsApp.</p>
      <a class="btn btn--ghost cart-summary__cta" href="index.html#katalog">← Lanjut Belanja</a>
      ${confirmClear
        ? `<div class="cart-confirm" role="alertdialog" aria-label="Konfirmasi mengosongkan keranjang">
             <p>Kosongkan semua produk di keranjang?</p>
             <div class="cart-confirm__btns">
               <button type="button" class="btn btn--sm btn--danger-solid" data-cart-clear-yes>Ya, Kosongkan</button>
               <button type="button" class="btn btn--sm btn--ghost" data-cart-clear-no>Batal</button>
             </div>
           </div>`
        : '<button type="button" class="cart-clear" data-cart-clear>Kosongkan Keranjang</button>'}
    </aside>`;
  }

  function render() {
    const L = K.get(), T = K.totals(L);
    if (K.wasRecovered()) notice = "Data keranjang sebelumnya tidak dapat dibaca dan telah direset.";
    document.title = (T.items ? `Keranjang (${T.items})` : "Keranjang") + " – " + STORE.name;

    if (!L.length) { confirmClear = false; root.innerHTML = emptyHtml(); notice = ""; return; }

    root.innerHTML = `${BREAD}
      ${notice ? `<p class="cart-notice cart-notice--warn" role="alert">${esc(notice)}</p>` : ""}
      <div class="cart-head">
        <h1>Keranjang Belanja</h1>
        <p class="cart-head__count" aria-live="polite"><strong>${T.items}</strong> produk · ${T.lines} jenis item</p>
      </div>
      <div class="cart-layout">
        <ul class="cart-list" aria-label="Produk di keranjang">${L.map(lineHtml).join("")}</ul>
        ${summaryHtml(T)}
      </div>`;
    notice = "";
    restoreFocus();
  }

  /* Setelah render ulang, fokus keyboard dikembalikan ke tombol yang sama */
  function restoreFocus() {
    if (!focusTarget) return;
    const t = focusTarget; focusTarget = null;
    const nodes = Array.prototype.slice.call(root.querySelectorAll("[" + t.attr + "]"));
    const el = nodes.filter(n => n.getAttribute(t.attr) === t.val)[0] || (t.attr === "data-cart-clear-yes" ? $("[data-cart-clear]", root) : null);
    if (el && !el.disabled && el.focus) el.focus({ preventScroll: true });
  }

  /* ---------- Interaksi ---------- */
  root.addEventListener("click", e => {
    const t = e.target.closest("button");
    if (!t || !root.contains(t)) return;
    const nameOf = key => { const l = K.get().find(x => x.key === key); return l ? K.label(l) : "Produk"; };

    if (t.hasAttribute("data-cart-inc")) {
      const key = t.getAttribute("data-cart-inc"); focusTarget = { attr: "data-cart-inc", val: key };
      const r = K.inc(key);
      if (!r.ok) { focusTarget = null; K.toast(K.explain(r, (K.get().find(x => x.key === key) || {}).product), "warn"); render(); }
    } else if (t.hasAttribute("data-cart-dec")) {
      const key = t.getAttribute("data-cart-dec"); focusTarget = { attr: "data-cart-dec", val: key };
      K.dec(key);
    } else if (t.hasAttribute("data-cart-remove")) {
      const key = t.getAttribute("data-cart-remove"), nm = nameOf(key);
      focusTarget = null;
      if (K.remove(key)) K.toast(`${nm} dihapus dari keranjang.`);
    } else if (t.hasAttribute("data-cart-clear")) {
      confirmClear = true; focusTarget = { attr: "data-cart-clear-yes", val: "" }; render();
    } else if (t.hasAttribute("data-cart-clear-no")) {
      confirmClear = false; focusTarget = { attr: "data-cart-clear", val: "" }; render();
    } else if (t.hasAttribute("data-cart-clear-yes")) {
      confirmClear = false; focusTarget = null;
      if (K.clear()) K.toast("Keranjang dikosongkan.");
    } else if (t.id === "checkoutBtn" && !t.disabled) {
      window.location.href = "checkout.html";                      // Tahap 7
    }
  });

  window.addEventListener(K.EVENT, render);        // keranjang berubah (juga dari tab lain) -> tampilan langsung diperbarui
  window.addEventListener("pageshow", e => { if (e.persisted) render(); });

  renderChrome();
  render();
  K.sync();
})();
