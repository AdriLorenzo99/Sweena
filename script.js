/* Sweena – script.js (v2): navigasi, keranjang, katalog, checkout & struk, notifikasi */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rupiah = n => "Rp " + Number(n).toLocaleString("id-ID");
const parseRupiah = s => Number(String(s).replace(/[^\d]/g, "")) || 0;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const DM_URL = "https://ig.me/m/sweena.flo";
const page = () => location.pathname.split("/").pop() || "index.html";
let receipt = null; /* struk terakhir; dihapus bila isi keranjang berubah */

/* ---------- Navigasi ---------- */
const drawer = $("#cart"), menu = $("#mmenu");
const setMenu = open => menu && (menu.hidden = !open);
const openCart = () => { if (drawer) { drawer.hidden = false; document.body.classList.add("lock"); } };
const closeCart = () => { if (drawer) { drawer.hidden = true; document.body.classList.remove("lock"); } };
const goTo = url => { try { sessionStorage.setItem("sweena-prev", page()); } catch (e) {} location.href = url; };
const goBack = () => { let p = "index.html"; try { p = sessionStorage.getItem("sweena-prev") || p; } catch (e) {} location.href = p === page() ? "index.html" : p; };

/* ---------- Keranjang (localStorage, kunci sama dengan versi lama) ---------- */
const CART_KEY = "sweena-cart-v2";
const Cart = {
  items: [],
  load() {
    let d = []; try { d = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch (e) {}
    this.items = (Array.isArray(d) ? d : []).filter(i => i && typeof i.id === "string" && typeof i.name === "string" && Number(i.qty) > 0 && Number.isFinite(Number(i.price)))
      .map(i => ({ id: i.id, name: i.name, price: +i.price, image: String(i.image || ""), color: String(i.color || ""), hex: String(i.hex || ""), qty: Math.floor(+i.qty) }));
  },
  save() { receipt = null; try { localStorage.setItem(CART_KEY, JSON.stringify(this.items)); } catch (e) {} },
  add(p) { const f = this.items.find(i => i.id === p.id); f ? f.qty++ : this.items.push({ ...p, qty: 1 }); this.save(); render(); },
  change(id, d) { const i = this.items.find(x => x.id === id); if (!i) return; i.qty += d; if (i.qty <= 0) this.items = this.items.filter(x => x !== i); this.save(); render(); },
  remove(id) { this.items = this.items.filter(i => i.id !== id); this.save(); render(); },
  count() { return this.items.reduce((a, i) => a + i.qty, 0); },
  total() { return this.items.reduce((a, i) => a + i.qty * i.price, 0); }
};
const TRASH = '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Z"/></svg>';
const CAT_NAME = { af: "Artificial Flower", pcf: "Pipe Cleaner Flower" };
const catOf = i => CAT_NAME[String(i.id).split(":")[0]] || "";
const lineHTML = i => `<div class="line"><div class="line__img" style="background-image:url(${esc(i.image)})"></div>
  <div class="line__body"><b>${esc(i.name)}</b>${catOf(i) ? `<small class="cat">${catOf(i)}</small>` : ""}${i.color ? `<small class="clr"><i style="background:${esc(i.hex || "#fff")}"></i>Warna: ${esc(i.color)}</small>` : ""}<small>${rupiah(i.price)}/Item</small>
  <div class="qty"><button data-action="dec" data-id="${esc(i.id)}" aria-label="Kurangi">−</button><span>${i.qty}</span><button data-action="inc" data-id="${esc(i.id)}" aria-label="Tambah">+</button></div></div>
  <div class="line__side"><button data-action="remove" data-id="${esc(i.id)}" aria-label="Hapus ${esc(i.name)}">${TRASH}</button><strong>${rupiah(i.price * i.qty)}</strong></div></div>`;
const EMPTY = '<p class="empty">Keranjang masih kosong. Pilih produk di katalog dulu, ya.</p>';

function render() {
  const n = Cart.count();
  $$('[data-bind="count"]').forEach(el => { el.textContent = n > 99 ? "99+" : n; el.hidden = n === 0; });
  $$('[data-bind="total"]').forEach(el => (el.textContent = rupiah(Cart.total())));
  $$("[data-list]").forEach(el => (el.innerHTML = Cart.items.length ? Cart.items.map(lineHTML).join("") : EMPTY));
  const box = $("#receipt");
  if (box) {
    box.hidden = !receipt;
    if (receipt) $("#receipt-body").innerHTML = receipt.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
  }
}

/* ---------- Toast ---------- */
let toastTimer;
function toast(kind, message) {
  const el = $("#toast"); if (!el) return;
  const defaults = { added: "Pesanan berhasil ditambahkan ke keranjang", downloaded: "Struk belanja berhasil didownload" };
  $("[data-bind=toast-text]", el).textContent = message || defaults[kind] || "";
  $("svg", el).hidden = kind === "error";
  el.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
}

/* ---------- Aksi tombol ---------- */
const ACTIONS = {
  inc: el => Cart.change(el.dataset.id, +1), dec: el => Cart.change(el.dataset.id, -1), remove: el => Cart.remove(el.dataset.id),
  "open-cart": openCart, "close-cart": closeCart, back: goBack, "toggle-menu": () => setMenu(menu.hidden),
  checkout: (el, e) => { e.preventDefault(); if (!Cart.items.length) return toast("error", "Keranjang masih kosong"); goTo("checkout.html"); },
  "add-to-cart": el => {
    const card = el.closest("[data-product]"); if (!card) return;
    const name = $('[data-field="name"]', card).textContent.trim(), price = parseRupiah($('[data-field="price"]', card).textContent);
    const bg = getComputedStyle($('[data-field="image"]', card)).backgroundImage;
    const image = bg.replace(/^url\(["']?|["']?\)$/g, "").replace(/^.*\/images\//, "images/");
    const pick = $(".swatch input:checked", card), color = pick ? pick.value : "", hex = pick ? pick.dataset.hex : "";
    Cart.add({ id: (document.body.dataset.category || "x") + ":" + name.toLowerCase() + (color ? ":" + color.toLowerCase() : ""), name, price, image, color, hex });
    if (pick) pick.checked = false; /* pilihan warna kembali kosong setelah ditambahkan */
    toast("added");
  }
};
document.addEventListener("click", e => {
  const a = e.target.closest("a[href]");
  if (a && !a.target && !a.hasAttribute("download") && /\.html$/.test(a.getAttribute("href").split("#")[0])) { try { sessionStorage.setItem("sweena-prev", page()); } catch (x) {} }
  if (a && menu) setMenu(false);
  const act = e.target.closest("[data-action]");
  if (!act) { if (menu && !e.target.closest(".mmenu")) setMenu(false); return; }
  const run = ACTIONS[act.dataset.action]; if (run) run(act, e);
});
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCart(); setMenu(false); } });

/* ---------- Checkout ---------- */
const form = {}, REQUIRED = ["nama", "kontak", "jalan", "kelurahan", "kecamatan", "kota", "provinsi", "kodepos"];
document.addEventListener("input", e => { const i = e.target.closest("[data-field-input]"); if (!i) return; form[i.name] = i.value; i.classList.remove("is-invalid"); });
function makeReceipt() {
  const id = new Date().toISOString().replace(/\D/g, "").slice(0, 14) + Math.floor(Math.random() * 90 + 10), f = k => (form[k] || "").trim();
  const rt = f("rt") ? ` RT ${f("rt")}` : "", rw = f("rw") ? `, RW ${f("rw")}` : "";
  const order = Cart.items.map(i => `${i.name}${i.color ? " – " + i.color : ""} (Qty : ${i.qty})\n${rupiah(i.price)} (x${i.qty})`).join("\n");
  return { id, rows: [["ID Pesanan", id], ["Nama Pemesan", f("nama")], ["Kontak", f("kontak")],
    ["Alamat", `${f("jalan")}${rt}${rw}.\nKelurahan ${f("kelurahan")}, Kecamatan ${f("kecamatan")},\nKota ${f("kota")}, Provinsi ${f("provinsi")}, ${f("kodepos")}`],
    ["Pesanan", order], ["Harga Total", rupiah(Cart.total())], ["Catatan", f("catatan") || "-"]] };
}
ACTIONS["generate-receipt"] = () => {
  const missing = REQUIRED.filter(k => !(form[k] || "").trim());
  $$("[data-field-input]").forEach(el => el.classList.toggle("is-invalid", missing.includes(el.name)));
  if (!Cart.items.length) return toast("error", "Keranjang masih kosong");
  if (missing.length) { toast("error", "Lengkapi data pemesan yang wajib diisi"); return $("[data-field-input].is-invalid")?.focus(); }
  receipt = makeReceipt(); render(); $("#receipt").scrollIntoView({ behavior: "smooth", block: "start" });
};
ACTIONS["send-receipt"] = async () => {
  if (!receipt) return toast("error", "Cetak struk belanja dulu");
  try { await navigator.clipboard.writeText(receipt.rows.map(([k, v]) => `${k} : ${v}`).join("\n")); toast("added", "Struk disalin, tempel di DM Instagram"); } catch (e) {}
  open(DM_URL, "_blank", "noopener");
};
ACTIONS["download-receipt"] = () => {
  if (!receipt) return toast("error", "Cetak struk belanja dulu");
  const W = 900, pad = 48, lh = 34, labelW = 235, font = "22px 'Plus Jakarta Sans', Poppins, sans-serif";
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), lines = []; ctx.font = font;
  receipt.rows.forEach(([label, value]) => {
    const wrapped = []; value.split("\n").forEach(part => { let line = ""; part.split(" ").forEach(w => { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > W - 2 * pad - labelW && line) { wrapped.push(line); line = w; } else line = t; }); wrapped.push(line); });
    wrapped.forEach((t, i) => lines.push([i === 0 ? label + " :" : "", t])); lines.push(["", ""]);
  });
  canvas.width = W; canvas.height = pad * 2 + 70 + lines.length * lh;
  ctx.fillStyle = "#f3f9ff"; ctx.fillRect(0, 0, W, canvas.height); ctx.strokeStyle = "#1b3b57"; ctx.lineWidth = 3; ctx.strokeRect(12, 12, W - 24, canvas.height - 24);
  ctx.fillStyle = "#1b3b57"; ctx.font = "40px 'DM Serif Display', Georgia, serif"; ctx.fillText("Detail Belanja Sweena", pad, pad + 36);
  ctx.font = font; lines.forEach(([l, t], i) => { const y = pad + 90 + i * lh; ctx.fillStyle = "#1b3b57"; ctx.fillText(l, pad, y); ctx.fillStyle = "#4d6d89"; ctx.fillText(t, pad + labelW, y); });
  canvas.toBlob(blob => { const url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = `struk-sweena-${receipt.id}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); toast("downloaded"); }, "image/png");
};

Cart.load(); render();

/* ---------- Highlight navbar mengikuti section---------- */
(function () {
  if (document.body.dataset.page !== "index") return;
  const links = $$(".nav a, .mmenu a");
  const spy = [["home", $(".hx")], ["catalog", $("#catalog")], ["order", $("#order")], ["about", $("#about")], [null, $("#contact")]].filter(s => s[1]);
  const keyOf = a => a.getAttribute("href").split("#")[1] || "home";
  let ticking = false;
  function update() {
    ticking = false;
    const y = window.scrollY + window.innerHeight * 0.35; /* garis acuan di 35% tinggi layar */
    let cur = spy[0][0];
    spy.forEach(([k, el]) => { if (el.getBoundingClientRect().top + window.scrollY <= y) cur = k; });
    links.forEach(a => a.classList.toggle("on", keyOf(a) === cur));
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req); addEventListener("load", update);
  update();
})();
