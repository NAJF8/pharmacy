/* لوحة إدارة صيدلية الأساس — فرونت إند فقط.
   التعديلات تنحفظ مسودة بالمتصفح، وزر «نشر» يكتب data/site.json بالمستودع عبر GitHub API فيتحدّث الموقع. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = window.SITE_DEFAULT;
  const DRAFT = "asas_draft", DIRTY = "asas_dirty", GH = "asas_gh";
  const ICONS = { pill: "💊 حبة", wind: "🌬️ تنفس", leaf: "🍃 ورقة", spark: "✨ لمعة", baby: "👶 طفل", drop: "💧 قطرة", cross: "➕ صليب", heart: "❤️ قلب" };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));
  const fmt = n => Number(n || 0).toLocaleString("en-US");
  const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const lsDel = k => { try { localStorage.removeItem(k); } catch {} };

  let S = null, tab = "products", filter = { q: "", cat: "all" }, editing = null, pImg = "";

  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("is-on"), 2400); }

  /* ---------- حفظ المسودة ---------- */
  function touch(silent) { lsSet(DRAFT, JSON.stringify(S)); lsSet(DIRTY, "1"); markDirty(); if (!silent) { /* لا شي */ } }
  function markDirty() { $("#dirty").hidden = lsGet(DIRTY) !== "1"; syncSide(); }
  function syncSide() {
    $("#sideName").textContent = S.brand.name || "لوحة الإدارة";
    $("#sideLogo").innerHTML = S.brand.logo ? `<img src="${S.brand.logo}" alt="">` : "✚";
  }

  /* ---------- تحميل البيانات ---------- */
  async function load() {
    let pub = null;
    try { const r = await fetch("data/site.json?t=" + Date.now(), { cache: "no-store" }); if (r.ok) pub = await r.json(); } catch {}
    let draft = null; try { draft = JSON.parse(lsGet(DRAFT)); } catch {}
    S = norm(draft || pub || clone(D));
    if (!draft) lsSet(DRAFT, JSON.stringify(S));
    markDirty(); render();
  }
  function norm(s) {
    return { brand: Object.assign({}, D.brand, s.brand), hero: Object.assign({}, D.hero, s.hero), marquee: s.marquee || D.marquee,
      config: Object.assign({}, D.config, s.config), categories: s.categories || clone(D.categories), products: s.products || clone(D.products) };
  }

  /* ---------- أدوات الصور ---------- */
  function resize(file, max, type, q) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => { const im = new Image(); im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        let out = c.toDataURL(type, q); if (type === "image/webp" && !out.startsWith("data:image/webp")) out = c.toDataURL("image/jpeg", q);
        res(out); }; im.onerror = rej; im.src = fr.result; };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }

  /* ---------- التنقل ---------- */
  const TITLES = { products: "المنتجات", cats: "الأقسام", brand: "الهوية والشعار", text: "نصوص الواجهة", contact: "التواصل", publish: "النشر والنسخ الاحتياطي" };
  $("#tabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) go(b.dataset.tab); });
  $("#goPublish").onclick = () => go("publish");
  function go(t) { tab = t; $$("#tabs button").forEach(b => b.classList.toggle("is-on", b.dataset.tab === t)); render(); scrollTo({ top: 0 }); }
  function render() { $("#title").textContent = TITLES[tab]; $("#topAct").innerHTML = ""; ({ products: vProducts, cats: vCats, brand: vBrand, text: vText, contact: vContact, publish: vPublish })[tab](); }
  const catName = id => (S.categories.find(c => c.id === id) || {}).name || "—";

  /* ================= المنتجات ================= */
  function vProducts() {
    $("#topAct").innerHTML = `<button class="btn btn--primary" id="addP">＋ منتج جديد</button>`;
    $("#addP").onclick = () => openP(null);
    const v = $("#view");
    v.innerHTML = `<div class="tools">
        <input type="search" id="fq" placeholder="ابحث باسم المنتج..." value="${esc(filter.q)}">
        <select id="fc"><option value="all">كل الأقسام</option>${S.categories.map(c => `<option value="${c.id}" ${filter.cat === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
        <span style="flex:1"></span>
        <input type="number" id="pct" style="width:90px" placeholder="%" title="نسبة التغيير">
        <button class="btn btn--ghost btn--sm" id="pctUp">رفع الأسعار</button><button class="btn btn--ghost btn--sm" id="pctDn">خفض الأسعار</button>
      </div><div class="tbl" id="tbl"></div><p class="hint" style="margin-top:.6rem">النسبة تنطبق على المنتجات الظاهرة حسب الفلتر الحالي. غيّر السعر مباشرة من الخانة، وينحفظ فوراً كمسودة.</p>`;
    $("#fq").oninput = e => { filter.q = e.target.value; rows(); };
    $("#fc").onchange = e => { filter.cat = e.target.value; rows(); };
    $("#pctUp").onclick = () => bulk(1); $("#pctDn").onclick = () => bulk(-1);
    rows();
  }
  const list = () => S.products.filter(p => (filter.cat === "all" || p.cat === filter.cat) && (!filter.q || (p.name + p.desc).toLowerCase().includes(filter.q.toLowerCase())));
  function bulk(dir) {
    const n = parseFloat($("#pct").value); if (!n || n <= 0) return toast("اكتب نسبة صحيحة");
    const ids = new Set(list().map(p => p.id)); if (!ids.size) return;
    if (!confirm(`${dir > 0 ? "رفع" : "خفض"} أسعار ${ids.size} منتج بنسبة ${n}%؟`)) return;
    S.products.forEach(p => { if (ids.has(p.id)) p.price = Math.max(0, Math.round(p.price * (1 + dir * n / 100) / 250) * 250); });
    touch(); rows(); toast("تم تعديل الأسعار (مقرّبة لأقرب 250)");
  }
  function rows() {
    const l = list(), t = $("#tbl");
    t.innerHTML = `<div class="tr th"><span></span><span>المنتج</span><span>القسم</span><span>السعر (د.ع)</span><span>ظاهر</span><span></span></div>` +
      (l.length ? l.map(p => `<div class="tr ${p.hidden ? "is-hidden" : ""}" data-id="${p.id}">
        <div class="thumb" style="background:color-mix(in srgb,${esc(p.color || "#2ed3a0")} 25%,#fff)">${p.img ? `<img src="${p.img}" alt="">` : "💊"}</div>
        <div class="pname"><b>${esc(p.name)}</b><small>${esc(p.desc)}${p.tag ? " · " + esc(p.tag) : ""}</small></div>
        <span>${esc(catName(p.cat))}</span>
        <div class="price-in"><input type="number" min="0" step="250" value="${p.price}" data-price></div>
        <button class="switch ${p.hidden ? "" : "is-on"}" data-vis title="إظهار/إخفاء"></button>
        <div class="acts"><button class="btn btn--ghost btn--sm" data-edit>تعديل</button><button class="btn btn--danger btn--sm" data-del>حذف</button></div></div>`).join("") : `<div class="empty">ما كو منتجات مطابقة.</div>`);
  }
  $("#view").addEventListener("input", e => {
    if (e.target.matches("[data-price]")) { const p = S.products.find(x => x.id == e.target.closest(".tr").dataset.id); p.price = Math.max(0, +e.target.value || 0); touch(); }
  });
  $("#view").addEventListener("click", e => {
    const row = e.target.closest(".tr[data-id]"); if (!row) return;
    const p = S.products.find(x => x.id == row.dataset.id);
    if (e.target.closest("[data-edit]")) openP(p);
    if (e.target.closest("[data-vis]")) { p.hidden = !p.hidden; touch(); rows(); }
    if (e.target.closest("[data-del]")) { if (confirm(`حذف «${p.name}» نهائياً؟`)) { S.products = S.products.filter(x => x !== p); touch(); rows(); toast("انحذف المنتج"); } }
  });

  /* نافذة المنتج */
  const dlg = $("#pdlg"), pf = $("#pform");
  function openP(p) {
    editing = p; pImg = p?.img || "";
    $("#pdlgTitle").textContent = p ? "تعديل منتج" : "منتج جديد";
    $("#pcat").innerHTML = S.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    const d = p || { name: "", desc: "", cat: S.categories[0]?.id, price: 0, tag: "", type: "box", color: "#2ed3a0", hidden: false };
    for (const k of ["name", "desc", "cat", "price", "tag", "type", "color"]) pf.elements[k].value = d[k] ?? "";
    pf.elements.hidden.checked = !!d.hidden; prevImg(); dlg.showModal();
  }
  const prevImg = () => { $("#pimgPrev").innerHTML = pImg ? `<img src="${pImg}" alt="">` : "بدون صورة"; };
  $("#pimg").onchange = async e => { const f = e.target.files[0]; if (!f) return; try { pImg = await resize(f, 420, "image/webp", .82); prevImg(); } catch { toast("تعذّر قراءة الصورة"); } e.target.value = ""; };
  $("#pimgDel").onclick = () => { pImg = ""; prevImg(); };
  $$("[data-close]", dlg).forEach(b => b.onclick = () => dlg.close());
  pf.addEventListener("submit", e => {
    e.preventDefault();
    const f = pf.elements, o = { name: f.name.value.trim(), desc: f.desc.value.trim(), cat: f.cat.value, price: Math.max(0, +f.price.value || 0), tag: f.tag.value.trim(), type: f.type.value, color: f.color.value, hidden: f.hidden.checked };
    if (pImg) o.img = pImg;
    if (!o.name) return;
    if (editing) { Object.assign(editing, o); if (!pImg) delete editing.img; }
    else S.products.unshift(Object.assign({ id: Math.max(0, ...S.products.map(p => +p.id || 0)) + 1 }, o));
    touch(); dlg.close(); rows(); toast("انحفظ المنتج ✓");
  });

  /* ================= الأقسام ================= */
  function vCats() {
    $("#topAct").innerHTML = `<button class="btn btn--primary" id="addC">＋ قسم جديد</button>`;
    $("#addC").onclick = () => { S.categories.push({ id: "c" + Date.now().toString(36), name: "قسم جديد", icon: "cross", hint: "" }); touch(); vCats(); };
    $("#view").innerHTML = `<div class="tbl">${S.categories.map((c, i) => `<div class="catrow" data-i="${i}">
      <div class="acts"><button class="btn btn--ghost btn--sm" data-up ${i ? "" : "disabled"}>▲</button><button class="btn btn--ghost btn--sm" data-dn ${i < S.categories.length - 1 ? "" : "disabled"}>▼</button></div>
      <input value="${esc(c.name)}" data-f="name" placeholder="اسم القسم">
      <input value="${esc(c.hint || "")}" data-f="hint" placeholder="وصف قصير (مثلاً: زكام، سعال)">
      <select data-f="icon">${Object.entries(ICONS).map(([k, v]) => `<option value="${k}" ${c.icon === k ? "selected" : ""}>${v}</option>`).join("")}</select>
      <span class="n">${S.products.filter(p => p.cat === c.id).length} منتج <button class="btn btn--danger btn--sm" data-del>حذف</button></span></div>`).join("")}</div>
      <p class="hint" style="margin-top:.6rem">أول قسم يطلع بالبطاقة الكبيرة بالصفحة الرئيسية. ما تكدر تحذف قسم فيه منتجات — انقلهم أو احذفهم أول.</p>`;
  }
  $("#view").addEventListener("input", e => { const r = e.target.closest(".catrow"); if (!r || !e.target.dataset.f) return; S.categories[+r.dataset.i][e.target.dataset.f] = e.target.value; touch(); });
  $("#view").addEventListener("change", e => { const r = e.target.closest(".catrow"); if (r && e.target.dataset.f === "icon") { S.categories[+r.dataset.i].icon = e.target.value; touch(); } });
  $("#view").addEventListener("click", e => {
    const r = e.target.closest(".catrow"); if (!r) return; const i = +r.dataset.i, a = S.categories;
    if (e.target.closest("[data-up]") && i) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; touch(); vCats(); }
    if (e.target.closest("[data-dn]") && i < a.length - 1) { [a[i + 1], a[i]] = [a[i], a[i + 1]]; touch(); vCats(); }
    if (e.target.closest("[data-del]")) {
      if (S.products.some(p => p.cat === a[i].id)) return toast("القسم فيه منتجات، انقلها أو احذفها أول");
      if (confirm(`حذف قسم «${a[i].name}»؟`)) { a.splice(i, 1); touch(); vCats(); }
    }
  });

  /* ================= الهوية ================= */
  function vBrand() {
    const b = S.brand;
    $("#view").innerHTML = `
    <div class="card"><h3>الاسم</h3><div class="grid3">
      <label>الاسم الكامل<input data-b="name" value="${esc(b.name)}"></label>
      <label>الاسم المختصر (بالشعار)<input data-b="short" value="${esc(b.short)}"></label>
      <label>الكلمة الصغيرة<input data-b="type" value="${esc(b.type)}"></label></div>
      <label style="margin-top:.9rem">الشعار اللفظي (Slogan)<input data-b="tagline" value="${esc(b.tagline)}"></label></div>
    <div class="card"><h3>الشعار (اللوكو)</h3><div class="logo-box">
      <div class="logo-prev" id="lprev" style="background:${esc(b.ink)}">${b.logo ? `<img src="${b.logo}" alt="">` : "✚"}</div>
      <div class="stack"><label class="btn btn--ghost">📷 رفع شعار جديد<input type="file" accept="image/*" id="logoIn" hidden></label>
      <button class="btn btn--ghost btn--sm" id="logoDel">رجوع للشعار الافتراضي</button>
      <small class="hint">يفضّل PNG شفاف ومربّع. يصغَّر تلقائياً إلى 256px.</small></div></div></div>
    <div class="card"><h3>الألوان</h3><div class="grid2">
      <label>اللون الداكن (الخلفيات والأزرار)<div class="swatch-row"><input type="color" data-b="ink" value="${esc(b.ink)}"><input data-b="ink" value="${esc(b.ink)}" dir="ltr"></div></label>
      <label>اللون الفاتح (التمييز)<div class="swatch-row"><input type="color" data-b="mint" value="${esc(b.mint)}"><input data-b="mint" value="${esc(b.mint)}" dir="ltr"></div></label></div>
      <div class="pv" id="bpv" style="margin-top:1rem;background:${esc(b.ink)}"><span class="logo" style="background:${esc(b.mint)};color:${esc(b.ink)}">✚</span><b style="font-size:1.2rem">${esc(b.name)}</b><span style="color:${esc(b.mint)}">${esc(b.tagline)}</span></div>
      <button class="btn btn--ghost btn--sm" id="colDef" style="margin-top:.8rem">رجوع للألوان الافتراضية</button></div>`;
  }
  $("#view").addEventListener("input", e => {
    const k = e.target.dataset.b; if (!k || tab !== "brand") return;
    S.brand[k] = e.target.value;
    if (k === "ink" || k === "mint") { $$(`[data-b="${k}"]`).forEach(x => { if (x !== e.target) x.value = e.target.value; }); }
    const b = S.brand; const pv = $("#bpv"); if (pv) { pv.style.background = b.ink; pv.innerHTML = `<span class="logo" style="background:${esc(b.mint)};color:${esc(b.ink)}">✚</span><b style="font-size:1.2rem">${esc(b.name)}</b><span style="color:${esc(b.mint)}">${esc(b.tagline)}</span>`; $("#lprev").style.background = b.ink; }
    touch(); syncSide();
  });
  $("#view").addEventListener("change", async e => {
    if (e.target.id === "logoIn") { const f = e.target.files[0]; if (!f) return; try { S.brand.logo = await resize(f, 256, "image/png", 1); touch(); vBrand(); syncSide(); toast("انحفظ الشعار ✓"); } catch { toast("تعذّر قراءة الصورة"); } }
  });
  $("#view").addEventListener("click", e => {
    if (e.target.id === "logoDel") { S.brand.logo = ""; touch(); vBrand(); }
    if (e.target.id === "colDef") { S.brand.ink = D.brand.ink; S.brand.mint = D.brand.mint; touch(); vBrand(); }
  });

  /* ================= النصوص ================= */
  function vText() {
    const h = S.hero;
    $("#view").innerHTML = `<div class="card"><h3>عنوان الصفحة الرئيسية (3 أسطر)</h3><div class="grid3">
      <label>السطر 1<input data-h="l1" value="${esc(h.l1)}"></label><label>السطر 2 (ملوّن)<input data-h="l2" value="${esc(h.l2)}"></label><label>السطر 3 (صغير)<input data-h="l3" value="${esc(h.l3)}"></label></div>
      <label style="margin-top:.9rem">الفقرة التعريفية<textarea data-h="lead">${esc(h.lead)}</textarea></label></div>
      <div class="card"><h3>الشريط المتحرك</h3><label>كل سطر = عبارة وحدة<textarea id="marq" style="min-height:140px">${esc(S.marquee.join("\n"))}</textarea></label></div>`;
  }
  $("#view").addEventListener("input", e => {
    if (e.target.dataset.h) { S.hero[e.target.dataset.h] = e.target.value; touch(); }
    if (e.target.id === "marq") { S.marquee = e.target.value.split("\n").map(x => x.trim()).filter(Boolean); touch(); }
  });

  /* ================= التواصل ================= */
  function vContact() {
    const c = S.config;
    $("#view").innerHTML = `<div class="card"><h3>واتساب والتواصل</h3><div class="stack">
      <div class="grid2"><label>رقم واتساب (استقبال الطلبات)<input data-c="whatsapp" dir="ltr" value="${esc(c.whatsapp)}" inputmode="tel"><small class="hint">اكتب الرقم مثل 07827337942 ويتحوّل تلقائياً للصيغة الدولية.</small></label>
      <label>الرقم المعروض بالموقع<input data-c="phoneDisplay" dir="ltr" value="${esc(c.phoneDisplay)}"></label></div>
      <label>عنوان الصيدلية<input data-c="address" value="${esc(c.address)}"></label>
      <div class="grid2"><label>ساعات الدوام<input data-c="hours" value="${esc(c.hours)}"></label><label>العملة<input data-c="currency" value="${esc(c.currency)}"></label></div></div></div>`;
  }
  $("#view").addEventListener("input", e => {
    const k = e.target.dataset.c; if (!k) return; let v = e.target.value;
    if (k === "whatsapp") v = v.replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "964");
    S.config[k] = v; touch();
  });
  $("#view").addEventListener("change", e => { if (e.target.dataset.c === "whatsapp") e.target.value = S.config.whatsapp; });

  /* ================= النشر ================= */
  function guessRepo() { const m = location.hostname.match(/^(.+)\.github\.io$/), p = location.pathname.split("/")[1]; return m && p ? `${m[1]}/${p}` : "NAJF8/pharmacy"; }
  function vPublish() {
    let g = {}; try { g = JSON.parse(lsGet(GH)) || {}; } catch {}
    $("#view").innerHTML = `
    <div class="card"><h3>نشر التعديلات على الموقع</h3>
      <div class="stack"><div class="grid3">
        <label>المستودع<input id="ghRepo" dir="ltr" value="${esc(g.repo || guessRepo())}"></label>
        <label>الفرع<input id="ghBranch" dir="ltr" value="${esc(g.branch || "main")}"></label>
        <label>GitHub Token<input id="ghToken" type="password" dir="ltr" value="${esc(g.token || "")}" placeholder="github_pat_..." autocomplete="off"></label></div>
        <label class="chk"><input type="checkbox" id="ghSave" ${g.save !== false ? "checked" : ""}> تذكّر الإعدادات والـ token بهذا المتصفح فقط</label>
        <div><button class="btn btn--primary" id="pubBtn">🚀 نشر التعديلات الآن</button></div>
        <div class="status" id="status">جاهز. بعد النشر ينتظر الموقع دقيقة أو دقيقتين حتى GitHub Pages يحدّث نفسه.</div></div></div>
    <div class="card"><h3>كيف أسوي Token (مرة وحدة)</h3><ol class="steps">
      <li>افتح <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">صفحة إنشاء Fine-grained token</a>.</li>
      <li><b>Repository access</b> ← Only select repositories ← اختر <code>pharmacy</code> فقط.</li>
      <li><b>Permissions</b> ← Repository permissions ← <b>Contents: Read and write</b>.</li>
      <li>انسخ الـ token والصقه فوق. ينحفظ بمتصفحك فقط، ولا ينكتب بالمستودع.</li></ol>
      <p class="hint">مهم: لا تشارك الـ token مع أحد. أي شخص يفتح هذي الصفحة ما يكدر ينشر بدونه.</p></div>
    <div class="card"><h3>نسخة احتياطية</h3><div class="tools" style="margin:0">
      <button class="btn btn--ghost" id="exp">⬇️ تصدير JSON</button>
      <label class="btn btn--ghost">⬆️ استيراد JSON<input type="file" accept="application/json,.json" id="imp" hidden></label>
      <button class="btn btn--ghost" id="discard">↩️ تجاهل المسودة والرجوع للمنشور</button>
      <button class="btn btn--danger" id="resetAll">إعادة كل شي للافتراضي</button></div></div>`;
  }
  const b64 = str => { const u = new TextEncoder().encode(str); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  async function publish() {
    const repo = $("#ghRepo").value.trim(), branch = $("#ghBranch").value.trim() || "main", token = $("#ghToken").value.trim(), st = $("#status");
    const log = m => { st.textContent += "\n" + m; };
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) return toast("اكتب المستودع والـ token");
    lsSet(GH, $("#ghSave").checked ? JSON.stringify({ repo, branch, token, save: true }) : JSON.stringify({ repo, branch, save: false }));
    const btn = $("#pubBtn"); btn.disabled = true; st.textContent = "جاري النشر...";
    const api = `https://api.github.com/repos/${repo}/contents/data/site.json`;
    const H = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
    try {
      const g = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers: H });
      let sha; if (g.status === 200) sha = (await g.json()).sha; else if (g.status !== 404) throw new Error(`قراءة الملف فشلت (${g.status}) — تأكد من الـ token وصلاحية Contents`);
      log("✓ تم الاتصال بالمستودع");
      const p = await fetch(api, { method: "PUT", headers: H, body: JSON.stringify({ message: "تحديث محتوى الموقع من لوحة الإدارة", content: b64(JSON.stringify(S, null, 1)), branch, sha }) });
      if (!p.ok) { const j = await p.json().catch(() => ({})); throw new Error(`الكتابة فشلت (${p.status}) ${j.message || ""}`); }
      lsDel(DIRTY); markDirty(); log("✓ انرفعت التعديلات.\nالموقع يتحدّث خلال 1–2 دقيقة."); toast("تم النشر ✓");
    } catch (err) { log("✗ " + err.message); toast("فشل النشر"); }
    btn.disabled = false;
  }
  $("#view").addEventListener("click", e => {
    if (e.target.id === "pubBtn") publish();
    if (e.target.id === "exp") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" })); a.download = "site.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
    if (e.target.id === "discard") { if (confirm("تجاهل كل التعديلات غير المنشورة؟")) { lsDel(DRAFT); lsDel(DIRTY); load(); toast("رجعنا للنسخة المنشورة"); } }
    if (e.target.id === "resetAll") { if (confirm("إعادة كل المحتوى للقيم الافتراضية؟ (ما يُنشر إلا إذا ضغطت نشر)")) { S = norm(clone(D)); touch(); render(); toast("تمت الإعادة للافتراضي"); } }
  });
  $("#view").addEventListener("change", e => {
    if (e.target.id !== "imp") return; const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { S = norm(JSON.parse(t)); touch(); render(); toast("تم الاستيراد ✓"); }).catch(() => toast("ملف غير صالح"));
  });

  load();
})();
