/* =====================================================================
   AKBAR – compare-store.js  (Tahap 5)
   Satu-satunya tempat yang mengelola daftar perbandingan. Dipakai oleh
   index.html (katalog + detail) dan compare.html.
   - Identitas produk = ID (dari products.js). Disimpan di LocalStorage.
   - Maksimal 3 produk, tanpa duplikat, ID yang tidak ada di products.js dibuang.
   - Tombol memakai atribut: data-compare="<id>" | data-compare-remove="<id>" | data-compare-clear
   - Elemen [data-compare-count] otomatis menampilkan jumlah pilihan.
   Urutan pemuatan: products.js -> compare-store.js -> app.js / compare.js
   ===================================================================== */
(function () {
  "use strict";

  const KEY = "akbar:compare", MAX = 3, EVT = "akbar:compare-change";
  const HAS_DATA = typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, r = document) => r.querySelector(s);

  const productOf = id => HAS_DATA ? PRODUCTS.find(p => p.id === id) || null : null;
  const nameOf = id => { const p = productOf(id); return p ? p.name : String(id); };

  /* ---------- Penyimpanan (LocalStorage; cadangan di memori bila diblokir) ---------- */
  let mem = [];
  function readRaw() {
    try {
      const raw = localStorage.getItem(KEY);
      const a = raw ? JSON.parse(raw) : [];
      return Array.isArray(a) ? a : [];
    } catch (e) { return mem.slice(); }
  }
  function writeRaw(ids) {
    mem = ids.slice();
    try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) { /* storage tidak tersedia: tetap jalan di memori */ }
  }

  /* Daftar yang sudah dibersihkan: string, unik, ada di PRODUCTS, maksimal MAX */
  function get() {
    const raw = readRaw(), seen = new Set(), ids = [];
    raw.forEach(id => {
      if (typeof id !== "string" || seen.has(id)) return;
      if (HAS_DATA && !productOf(id)) return;
      seen.add(id); ids.push(id);
    });
    const clean = ids.slice(0, MAX);
    if (JSON.stringify(clean) !== JSON.stringify(raw)) writeRaw(clean);
    return clean;
  }
  const count = () => get().length;
  const has = id => get().indexOf(id) >= 0;

  /* ---------- Notifikasi ---------- */
  let toastTimer = null;
  function toast(msg, kind) {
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

  /* ---------- Operasi ---------- */
  function emit() {
    sync();
    window.dispatchEvent(new CustomEvent(EVT, { detail: { ids: get() } }));
  }
  function add(id) {
    const ids = get();
    if (HAS_DATA && !productOf(id)) return { ok: false, reason: "unknown" };
    if (ids.indexOf(id) >= 0) return { ok: false, reason: "duplicate" };
    if (ids.length >= MAX) return { ok: false, reason: "full" };
    ids.push(id); writeRaw(ids); emit();
    return { ok: true, count: ids.length };
  }
  function remove(id) {
    const ids = get(), i = ids.indexOf(id);
    if (i < 0) return false;
    ids.splice(i, 1); writeRaw(ids); emit();
    return true;
  }
  function clear() { if (!get().length) return false; writeRaw([]); emit(); return true; }

  function toggle(id) {
    if (has(id)) { remove(id); toast(`${nameOf(id)} dihapus dari perbandingan.`); return { ok: true, removed: true }; }
    const r = add(id);
    if (r.ok) toast(`${nameOf(id)} ditambahkan ke perbandingan (${r.count}/${MAX}).`);
    else if (r.reason === "full") toast(`Maksimal ${MAX} produk. Hapus salah satu produk terlebih dahulu untuk menambah yang lain.`, "warn");
    else if (r.reason === "duplicate") toast(`${nameOf(id)} sudah ada di daftar perbandingan.`, "warn");
    return r;
  }

  /* ---------- Tombol (dipakai app.js di kartu produk & halaman detail) ---------- */
  const labelOf = on => on ? "✓ Dibandingkan" : "Bandingkan";
  function button(id, extraClass) {
    const on = has(id), name = nameOf(id);
    return `<button type="button" class="btn btn--ghost btn--sm btn-compare${on ? " is-active" : ""}${extraClass ? " " + esc(extraClass) : ""}" data-compare="${esc(id)}" aria-pressed="${on}" aria-label="${esc((on ? "Batalkan perbandingan " : "Bandingkan ") + name)}" title="${on ? "Klik untuk membatalkan" : "Tambahkan ke perbandingan"}">${labelOf(on)}</button>`;
  }

  /* ---------- Bar perbandingan di bawah layar (hanya index.html) ---------- */
  function ensureBar() {
    if (document.body.dataset.compareBar === "off" || $("#compareBar")) return;
    const bar = document.createElement("div");
    bar.id = "compareBar"; bar.className = "cbar"; bar.hidden = true;
    bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Perbandingan produk");
    bar.innerHTML = `<div class="container cbar__inner">
      <div class="cbar__info"><p class="cbar__count"><strong id="cbarCount">0/${MAX}</strong> <span class="cbar__lbl">produk </span>dipilih</p><div class="cbar__items" id="cbarItems"></div></div>
      <div class="cbar__actions"><button type="button" class="btn btn--ghost btn--sm" data-compare-clear>Hapus Semua</button><a class="btn btn--primary btn--sm" id="cbarGo" href="compare.html">Bandingkan</a></div>
    </div>`;
    document.body.appendChild(bar);
  }

  /* ---------- Sinkronisasi tampilan dengan data ---------- */
  function sync() {
    const ids = get(), n = ids.length;
    document.querySelectorAll("[data-compare]").forEach(b => {
      const id = b.getAttribute("data-compare"), on = ids.indexOf(id) >= 0;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", (on ? "Batalkan perbandingan " : "Bandingkan ") + nameOf(id));
      b.title = on ? "Klik untuk membatalkan" : "Tambahkan ke perbandingan";
      b.textContent = labelOf(on);
      const card = b.closest(".product-card"); if (card) card.classList.toggle("is-compared", on);
    });
    document.querySelectorAll("[data-compare-count]").forEach(el => { el.textContent = n; el.hidden = !n; });
    const link = $("#compareLink");
    if (link) link.setAttribute("aria-label", n ? `Bandingkan produk (${n} dipilih)` : "Bandingkan produk");

    const bar = $("#compareBar");
    if (bar) {
      bar.hidden = !n;
      document.body.classList.toggle("has-cbar", !!n);
      $("#cbarCount").textContent = `${n}/${MAX}`;
      $("#cbarGo").textContent = `Bandingkan (${n})`;
      $("#cbarItems").innerHTML = ids.map(id => `<span class="cbar__item">${esc(nameOf(id))}<button type="button" data-compare-remove="${esc(id)}" aria-label="Hapus ${esc(nameOf(id))} dari perbandingan">✕</button></span>`).join("");
    }
  }

  /* ---------- Event ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-compare],[data-compare-remove],[data-compare-clear]");
    if (!t) return;
    if (t.hasAttribute("data-compare-clear")) { if (clear()) toast("Semua produk dihapus dari perbandingan."); }
    else if (t.hasAttribute("data-compare-remove")) {
      const id = t.getAttribute("data-compare-remove");
      if (remove(id)) toast(`${nameOf(id)} dihapus dari perbandingan.`);
    } else toggle(t.getAttribute("data-compare"));
  });
  window.addEventListener("storage", e => {                  // perubahan dari tab lain
    if (e.key === KEY || e.key === null) emit();
  });

  function init() { ensureBar(); sync(); }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();

  window.AKBAR_COMPARE = { MAX, KEY, EVENT: EVT, get, has, count, add, remove, clear, toggle, button, sync, toast };
})();
