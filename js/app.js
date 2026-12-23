/* صيدلية الأساس — منطق الواجهة (فرونت إند فقط) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const C = window.CONFIG, PRODUCTS = window.PRODUCTS, CATS = window.CATEGORIES, B = window.BRAND, HERO = window.HERO;

  /* ---------- تطبيق الهوية والنصوص (من لوحة الإدارة) ---------- */
  (function applyBrand() {
    const hex2rgb = h => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h || ""); return m ? [1, 2, 3].map(i => parseInt(m[i], 16)).join(",") : null; };
    const root = document.documentElement.style;
    if (B.ink && hex2rgb(B.ink)) { root.setProperty("--ink", B.ink); root.setProperty("--ink-rgb", hex2rgb(B.ink)); }
    if (B.mint && hex2rgb(B.mint)) { root.setProperty("--mint", B.mint); root.setProperty("--mint-rgb", hex2rgb(B.mint)); }
    const t = {
      name: B.name, short: B.short, type: B.type, tagline: B.tagline, eyebrow: B.name + " · استشارة وتوصيل",
      assistant: "مساعد " + B.short, assistantSmart: "مساعد " + B.short + " الذكي", ask: "اسأل " + B.short,
      lead: HERO.lead, l1: HERO.l1, l2: HERO.l2, l3: HERO.l3
    };
    document.querySelectorAll("[data-bind]").forEach(el => { const v = t[el.dataset.bind]; if (v != null) el.textContent = v; });
    document.title = B.name + (B.tagline ? " — " + B.tagline : "");
    if (B.logo) document.querySelectorAll(".brand__mark,.intro__logo").forEach(el => { el.innerHTML = `<img src="${B.logo}" alt="${B.name}">`; el.classList.add("has-logo"); });
    const items = (window.MARQUEE || []).filter(Boolean);
    const tr = document.getElementById("marqTrack");
    if (tr && items.length) { const one = items.map(x => `<span>${x.replace(/[<>&]/g, "")}</span><i>✚</i>`).join(""); tr.innerHTML = one + one + one + one; }
    if (window.PREVIEW) { const b = document.createElement("div"); b.className = "preview-bar"; b.textContent = "وضع المعاينة — هذي تعديلات غير منشورة بعد"; document.body.prepend(b); }
  })();
  const money = n => n.toLocaleString("en-US") + " " + C.currency;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer:fine)").matches;

  /* ---------- الكبسولة ---------- */
  const capsuleHTML = `<div class="capsule"><div class="cap-core"></div><div class="cap-dots"><i></i><i></i><i></i><i></i><i></i></div><div class="cap cap--bot"></div><div class="cap cap--top"></div></div>`;
  ["introCapsule", "heroCapsule", "footCapsule"].forEach(id => { const el = $("#" + id); if (el) el.innerHTML = capsuleHTML; });

  /* ---------- رسومات المنتجات (SVG) ---------- */
  const ART = {
    box:    c => `<svg class="art" viewBox="0 0 100 100"><rect x="14" y="26" width="72" height="52" rx="8" fill="#fff"/><rect x="14" y="26" width="72" height="18" rx="8" fill="${c}"/><rect x="14" y="36" width="72" height="8" fill="${c}"/><path d="M26 58h30M26 66h18" stroke="${c}" stroke-width="4" stroke-linecap="round"/><circle cx="72" cy="62" r="8" fill="${c}" opacity=".25"/><path d="M72 57v10M67 62h10" stroke="${c}" stroke-width="3" stroke-linecap="round"/></svg>`,
    bottle: c => `<svg class="art" viewBox="0 0 100 100"><rect x="36" y="8" width="28" height="14" rx="4" fill="#1b3a31"/><rect x="26" y="22" width="48" height="70" rx="14" fill="${c}"/><rect x="32" y="44" width="36" height="30" rx="6" fill="#fff"/><path d="M38 54h24M38 62h14" stroke="${c}" stroke-width="3.500" stroke-linecap="round"/><rect x="32" y="26" width="6" height="56" rx="3" fill="#fff" opacity=".3"/></svg>`,
    syrup:  c => `<svg class="art" viewBox="0 0 100 100"><rect x="38" y="6" width="24" height="16" rx="4" fill="#1b3a31"/><path d="M34 22h32v10l8 8v44a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8V40l8-8z" fill="${c}"/><rect x="31" y="50" width="38" height="28" rx="5" fill="#fff"/><path d="M38 60h24M38 68h13" stroke="${c}" stroke-width="3.500" stroke-linecap="round"/></svg>`,
    tube:   c => `<svg class="art" viewBox="0 0 100 100"><path d="M30 14h40l-4 12H34z" fill="#1b3a31"/><path d="M33 26h34l4 64a4 4 0 0 1-4 4H33a4 4 0 0 1-4-4z" fill="${c}"/><rect x="38" y="46" width="24" height="26" rx="5" fill="#fff" opacity=".9"/><path d="M43 55h14M43 63h8" stroke="${c}" stroke-width="3" stroke-linecap="round"/></svg>`,
    spray:  c => `<svg class="art" viewBox="0 0 100 100"><rect x="40" y="4" width="20" height="10" rx="3" fill="#1b3a31"/><path d="M44 14h12v10H44z" fill="#1b3a31"/><rect x="30" y="24" width="40" height="68" rx="12" fill="${c}"/><rect x="36" y="46" width="28" height="28" rx="5" fill="#fff"/><path d="M41 56h18M41 64h10" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M64 8l8-2M64 12l9 1" stroke="#1b3a31" stroke-width="2.500" stroke-linecap="round"/></svg>`,
    strip:  c => `<svg class="art" viewBox="0 0 100 100"><rect x="12" y="24" width="76" height="52" rx="10" fill="#e9eef0"/><g fill="${c}"><circle cx="30" cy="42" r="8"/><circle cx="50" cy="42" r="8"/><circle cx="70" cy="42" r="8"/><circle cx="30" cy="62" r="8"/><circle cx="50" cy="62" r="8"/><circle cx="70" cy="62" r="8"/></g><g fill="#fff" opacity=".5"><circle cx="27" cy="39" r="2.500"/><circle cx="47" cy="39" r="2.500"/><circle cx="67" cy="39" r="2.500"/></g></svg>`,
    kit:    c => `<svg class="art" viewBox="0 0 100 100"><path d="M38 28v-8a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v8" fill="none" stroke="#1b3a31" stroke-width="5"/><rect x="12" y="28" width="76" height="54" rx="12" fill="${c}"/><rect x="40" y="40" width="20" height="30" rx="4" fill="#fff"/><rect x="35" y="45" width="30" height="20" rx="4" fill="#fff"/></svg>`,
    device: c => `<svg class="art" viewBox="0 0 100 100"><rect x="18" y="14" width="64" height="72" rx="16" fill="#1b3a31"/><rect x="26" y="22" width="48" height="30" rx="8" fill="${c}"/><path d="M32 40h8l4-8 6 14 4-6h8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="38" cy="68" r="6" fill="#fff"/><circle cx="62" cy="68" r="6" fill="${c}"/></svg>`
  };
  const art = p => p.img ? `<img class="photo" src="${p.img}" alt="" loading="lazy">` : (ART[p.type] || ART.box)(p.color);
  const catName = id => (CATS.find(c => c.id === id) || {}).name || "";

  /* ---------- السلة ---------- */
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem("asas_cart") || "{}"); } catch { cart = {}; }
  Object.keys(cart).forEach(id => { if (!PRODUCTS.some(p => p.id == id)) delete cart[id]; });
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  const save = () => { try { localStorage.setItem("asas_cart", JSON.stringify(cart)); } catch {} };
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const total = () => Object.entries(cart).reduce((s, [id, q]) => s + (PRODUCTS.find(p => p.id == id)?.price || 0) * q, 0);

  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("is-on"), 2200); }

  function setQty(id, q, from) {
    if (q <= 0) delete cart[id]; else cart[id] = q;
    save(); renderCart(); syncCards();
    const b = $("#cartCount"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
  }
  const add = (id, from) => { setQty(id, (cart[id] || 0) + 1); if (from) fly(from); };

  function fly(el) {
    if (reduce) return;
    const a = el.getBoundingClientRect(), b = $("#cartBtn").getBoundingClientRect();
    const d = document.createElement("div");
    d.style.cssText = `position:fixed;z-index:120;width:18px;height:18px;border-radius:50%;background:var(--mint);left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px;pointer-events:none;box-shadow:0 0 16px var(--mint)`;
    document.body.append(d);
    d.animate([{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(.3)`, opacity: .4 }], { duration: 750, easing: "cubic-bezier(.5,-.3,.7,.6)" }).onfinish = () => d.remove();
  }

  function renderCart() {
    $("#cartCount").textContent = count();
    $("#cartTotal").textContent = money(total());
    const body = $("#cartBody");
    const ids = Object.keys(cart);
    $("#orderForm").style.display = ids.length ? "" : "none";
    if (!ids.length) {
      body.innerHTML = `<div class="cart-empty"><svg><use href="#i-cart"/></svg><b>السلة فارغة</b><span>ضيف منتجات أو اسأل المساعد الذكي يرشّحلك.</span></div>`;
      return;
    }
    body.innerHTML = ids.map(id => {
      const p = PRODUCTS.find(x => x.id == id);
      if (!p) { delete cart[id]; return ""; }
      return `<div class="line" style="--c:${p.color}"><div class="line__art">${art(p)}</div>
        <div class="line__info"><b>${p.name}</b><small>${money(p.price * cart[id])}</small></div>
        <div class="stepper"><button data-dec="${id}" aria-label="نقص"><svg><use href="#i-minus"/></svg></button><b>${cart[id]}</b><button data-inc="${id}" aria-label="زيادة"><svg><use href="#i-plus"/></svg></button></div></div>`;
    }).join("");
  }
  $("#cartBody").addEventListener("click", e => {
    const i = e.target.closest("[data-inc]"), d = e.target.closest("[data-dec]");
    if (i) setQty(+i.dataset.inc, cart[i.dataset.inc] + 1);
    if (d) setQty(+d.dataset.dec, cart[d.dataset.dec] - 1);
  });

  const drawer = $("#drawer"), overlay = $("#overlay");
  function openCart() { drawer.classList.add("is-on"); overlay.classList.add("is-on"); }
  function closeCart() { drawer.classList.remove("is-on"); overlay.classList.remove("is-on"); }
  $("#cartBtn").onclick = openCart;
  $("[data-close]", drawer).onclick = closeCart;
  overlay.onclick = () => { closeCart(); closeChatMobile(); };

  /* ---------- إرسال واتساب ---------- */
  const waLink = text => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(text)}`;
  $("#orderForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const pickup = mode === "pickup";
    const lines = Object.entries(cart).map(([id, q], i) => { const p = PRODUCTS.find(x => x.id == id); return `${i + 1}. ${p.name} × ${q} — ${money(p.price * q)}`; });
    const msg = `السلام عليكم، أريد طلب من ${C.name} 🌿\n\n${lines.join("\n")}\n\nالمجموع: ${money(total())}\n${pickup ? "🏪 الاستلام: من الصيدلية" : "🛵 الاستلام: توصيل (بدون أجور التوصيل)"}\n\n👤 الاسم: ${f.get("name")}\n📞 الهاتف: ${f.get("phone")}\n${pickup ? "" : "📍 العنوان: " + f.get("addr")}${f.get("note") ? "\n📝 ملاحظات: " + f.get("note") : ""}\n\nالدفع عند الاستلام.`;
    const url = waLink(msg);
    const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.append(a); a.click(); a.remove();
    toast("تم تجهيز طلبك — كمّله من واتساب ✅");
  });
  let mode = "delivery";
  const seg = $("#mode");
  seg.addEventListener("click", e => {
    const b = e.target.closest("[data-mode]"); if (!b) return;
    mode = b.dataset.mode;
    $$("[data-mode]", seg).forEach(x => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-checked", x === b); });
    seg.classList.toggle("is-pickup", mode === "pickup");
    const a = $("#addrLabel"); a.style.display = mode === "pickup" ? "none" : ""; $("input", a).required = mode !== "pickup";
  });
  const generic = "السلام عليكم، عندي استفسار للصيدلية 🌿";
  $("#waFab").href = waLink(generic); $("#contactWa").href = waLink(generic);
  $("#rxBtn").href = waLink("السلام عليكم، أريد إرسال وصفة طبية 📄 (سأرفق صورتها هنا)");
  $("#cAddr").textContent = C.address; $("#cHours").textContent = C.hours; $("#cPhone").textContent = C.phoneDisplay;
  $("#yr").textContent = new Date().getFullYear();

  /* ---------- الأقسام + المنتجات ---------- */
  let activeCat = "all", q = "";
  const bento = $("#bento");
  bento.innerHTML = CATS.map(c => `<button class="tile reveal" data-cat="${c.id}"><span class="tile__go"><svg><use href="#i-arrow"/></svg></span>
    <span class="tile__ico"><svg><use href="#i-${c.icon}"/></svg></span><span><h3>${c.name}</h3><small>${c.hint} · ${PRODUCTS.filter(p => p.cat === c.id).length} منتج</small></span></button>`).join("");
  bento.addEventListener("click", e => { const t = e.target.closest("[data-cat]"); if (!t) return; setCat(t.dataset.cat); $("#products").scrollIntoView({ behavior: "smooth" }); });

  const chips = $("#chips");
  chips.innerHTML = [{ id: "all", name: "الكل" }, ...CATS].map(c => `<button class="chip" data-cat="${c.id}">${c.name}</button>`).join("");
  chips.addEventListener("click", e => { const t = e.target.closest("[data-cat]"); if (t) setCat(t.dataset.cat); });
  $("#search").addEventListener("input", e => { q = norm(e.target.value); renderProducts(); });
  function setCat(id) { activeCat = id; $$(".chip", chips).forEach(c => c.classList.toggle("is-on", c.dataset.cat === id)); renderProducts(); }

  function renderProducts() {
    const list = PRODUCTS.filter(p => (activeCat === "all" || p.cat === activeCat) && (!q || norm(p.name + " " + p.desc + " " + catName(p.cat)).includes(q)));
    $("#empty").hidden = list.length > 0;
    $("#grid").innerHTML = list.map((p, i) => `<article class="card tilt" style="--c:${p.color};--i:${i}" data-id="${p.id}">
      <div class="card__art">${p.tag ? `<span class="tag">${p.tag}</span>` : ""}${art(p)}</div>
      <div class="card__body"><span class="card__cat">${catName(p.cat)}</span><h3>${p.name}</h3><p>${p.desc}</p>
      <div class="card__foot"><span class="price">${p.price.toLocaleString("en-US")} <small>${C.currency}</small></span><span class="slot"></span></div></div></article>`).join("");
    syncCards();
  }
  function syncCards() {
    $$("#grid .card").forEach(card => {
      const id = card.dataset.id, qn = cart[id] || 0, slot = $(".slot", card);
      slot.innerHTML = qn ? `<span class="stepper"><button data-dec="${id}" aria-label="نقص"><svg><use href="#i-minus"/></svg></button><b>${qn}</b><button data-inc="${id}" aria-label="زيادة"><svg><use href="#i-plus"/></svg></button></span>`
        : `<button class="add" data-add="${id}"><svg><use href="#i-plus"/></svg><span>أضف</span></button>`;
    });
  }
  $("#grid").addEventListener("click", e => {
    const a = e.target.closest("[data-add]"), i = e.target.closest("[data-inc]"), d = e.target.closest("[data-dec]");
    if (a) { add(+a.dataset.add, a); toast("انضاف للسلة 🛒"); }
    if (i) setQty(+i.dataset.inc, cart[i.dataset.inc] + 1);
    if (d) setQty(+d.dataset.dec, cart[d.dataset.dec] - 1);
  });

  /* ---------- المساعد الذكي ---------- */
  const chat = $("#chat"), body = $("#chatBody");
  const norm = s => (s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  const QUICK = ["عندي صداع", "زكام وكحة", "حموضة ومعدة", "فيتامينات للمناعة", "كيف أطلب؟", "دوام الصيدلية"];
  let history = [], greeted = false;

  function openChat() {
    chat.classList.add("is-on"); chat.setAttribute("aria-hidden", "false");
    if (innerWidth <= 560) document.body.style.overflow = "hidden";
    if (!greeted) { greeted = true; botSay("هلا وغلا بيك بـ" + B.name + " 💚\nأنا المساعد الذكي. احچيلي شنو تحس أو شنو تدور عليه، وأرشّحلك المنتج المناسب. (للإرشاد العام فقط، وما أغني عن الطبيب)"); }
    setTimeout(() => $("#chatInput").focus({ preventScroll: true }), 500);
  }
  function closeChat() { chat.classList.remove("is-on"); chat.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }
  function closeChatMobile() { if (innerWidth <= 560) closeChat(); }
  $$("[data-open-ai]").forEach(b => b.addEventListener("click", openChat));
  $("[data-close-chat]").onclick = closeChat;
  $("#chatChips").innerHTML = QUICK.map(t => `<button type="button">${t}</button>`).join("");
  $("#chatChips").addEventListener("click", e => { if (e.target.tagName === "BUTTON") userSay(e.target.textContent); });
  $("#chatForm").addEventListener("submit", e => { e.preventDefault(); const v = $("#chatInput").value.trim(); if (!v) return; $("#chatInput").value = ""; userSay(v); });

  const scrollChat = () => { body.scrollTop = body.scrollHeight; };
  function push(cls, html) { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; body.append(d); scrollChat(); return d; }
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function userSay(text) {
    push("msg--user", esc(text)); history.push({ role: "user", content: text });
    const t = push("msg--bot", `<span class="typing"><i></i><i></i><i></i></span>`);
    answer(text).then(res => setTimeout(() => { t.remove(); renderAnswer(res); }, reduce ? 0 : 650 + Math.random() * 450));
  }
  function botSay(text) { const el = push("msg--bot", ""); typeInto(el, text); }
  function typeInto(el, text, cb) {
    if (reduce) { el.textContent = text; cb && cb(); return; }
    let i = 0; const step = () => { i += 2; el.textContent = text.slice(0, i); scrollChat(); i < text.length ? setTimeout(step, 14) : cb && cb(); }; step();
  }

  async function answer(text) {
    // لو حطيت رابط API حقيقي في CONFIG.aiEndpoint يُستخدم، وإلا تشتغل القاعدة المحلية
    if (C.aiEndpoint) {
      try {
        const r = await fetch(C.aiEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text, history }) });
        const j = await r.json(); if (j.reply) return { reply: j.reply, tips: j.tips || [], products: j.products || [] };
      } catch (_) { /* نرجع للمحلي */ }
    }
    return localAI(text);
  }

  function localAI(text) {
    const n = norm(text);
    if (window.AI_RED_FLAGS.some(f => n.includes(norm(f)))) {
      return { warn: true, reply: "⚠️ الأعراض اللي ذكرتها ممكن تكون طارئة. لا تنتظر: توجّه لأقرب طوارئ أو اتصل بالإسعاف فوراً.", tips: [], products: [] };
    }
    let best = null, score = 0;
    for (const k of window.AI_KB) {
      const s = k.kw.reduce((a, w) => a + (n.includes(norm(w)) ? 1 : 0), 0);
      if (s > score) { score = s; best = k; }
    }
    // بحث مباشر عن اسم منتج
    const direct = PRODUCTS.filter(p => n.length > 2 && norm(p.name).split(" ").some(w => w.length > 3 && n.includes(w)));
    if (!best && direct.length) return { reply: "هذي المنتجات اللي لكيتها حسب كلامك:", tips: [], products: direct.slice(0, 3).map(p => p.id) };
    if (!best) return { reply: "ما فهمت عليك تماماً 🙏 ممكن توضحلي أكثر؟ مثلاً: «عندي صداع» أو «أريد فيتامين للمناعة». وإذا حالتك تحتاج صيدلاني، راسلنا على واتساب.", tips: [], products: [], wa: true };
    if (best.dynamic === "hours") return { reply: `🕘 الدوام: ${C.hours}\n📍 العنوان: ${C.address}\n📞 ${C.phoneDisplay}`, tips: [], products: [] };
    return { reply: best.reply, tips: best.tips, products: best.products, action: best.action, wa: ["fever", "baby", "diarrhea"].includes(best.id) };
  }

  function renderAnswer(r) {
    const el = push("msg--bot" + (r.warn ? " msg--warn" : ""), "");
    typeInto(el, r.reply, () => {
      if (r.tips && r.tips.length) { const u = document.createElement("div"); u.className = "tips"; u.innerHTML = "<b>نصائح:</b><ul>" + r.tips.map(t => `<li>${t}</li>`).join("") + "</ul>"; el.append(u); }
      if (r.products && r.products.length) {
        const w = document.createElement("div"); w.className = "recs";
        w.innerHTML = r.products.map((id, i) => { const p = PRODUCTS.find(x => x.id === id); return p ? `<div class="rec" style="--c:${p.color};animation-delay:${i * 90}ms"><div class="line__art">${art(p)}</div><div><b>${p.name}</b><small>${money(p.price)}</small></div><button data-rec="${id}" aria-label="أضف للسلة"><svg><use href="#i-plus"/></svg></button></div>` : ""; }).join("");
        body.append(w);
      }
      if (r.action === "cart" || r.wa) {
        const a = document.createElement("div"); a.className = "recs";
        a.innerHTML = r.action === "cart" ? `<button class="chat-link btn btn--primary" type="button" data-cart>افتح السلة</button>` : `<a class="chat-link btn btn--light" style="background:#25d366;color:#052e16" target="_blank" rel="noopener" href="${waLink("السلام عليكم، أريد استشارة صيدلاني 🌿")}"><svg><use href="#i-wa"/></svg>تحدث مع الصيدلاني</a>`;
        body.append(a);
      }
      scrollChat(); history.push({ role: "assistant", content: r.reply });
    });
  }
  body.addEventListener("click", e => {
    const b = e.target.closest("[data-rec]"); if (b) { add(+b.dataset.rec, b); toast("انضاف للسلة 🛒"); }
    if (e.target.closest("[data-cart]")) { closeChatMobile(); openCart(); }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCart(); closeChat(); } });

  /* ---------- الهيدر والتنقل ---------- */
  const header = $("#header"), prog = $("#progress"), nav = $("#nav"), burger = $("#burger");
  burger.onclick = () => { nav.classList.toggle("is-on"); burger.classList.toggle("is-on"); };
  nav.addEventListener("click", e => { if (e.target.tagName === "A") { nav.classList.remove("is-on"); burger.classList.remove("is-on"); } });
  const hero = $("#home");
  function onScroll() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle("is-stuck", y > 30);
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    // الكبسولة تنفتح مع النزول
    const p = Math.min(1, Math.max(0, y / (hero.offsetHeight * .8)));
    $("#heroCapsule").style.setProperty("--p", p.toFixed(3));
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const secs = $$("main section[id]");
  const spy = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) $$(".nav a,.dock a").forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id)); }), { rootMargin: "-45% 0px -50% 0px" });
  secs.forEach(s => spy.observe(s));

  /* ---------- حركات: ظهور، تقسيم عنوان، ماغنت، ميلان ---------- */
  $$(".split").forEach(el => { el.innerHTML = `<span style="transition-delay:${[...el.parentNode.children].indexOf(el) * .14}s">${el.innerHTML}</span>`; });
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { threshold: .12 });
  const observeReveal = () => $$(".reveal:not(.is-in)").forEach(el => { if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", [...el.parentNode.children].filter(c => c.classList.contains("reveal")).indexOf(el) % 6); io.observe(el); });

  if (fine && !reduce) {
    document.addEventListener("pointermove", e => {
      const m = e.target.closest?.(".magnetic");
      $$(".magnetic").forEach(el => { if (el !== m) el.style.transform = ""; });
      if (m) { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .3}px)`; }
      const t = e.target.closest?.(".tilt,.tile");
      if (t) { const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; t.style.transform = `perspective(700px) rotateY(${x * -8}deg) rotateX(${y * 8}deg) translateY(-6px)`; }
      $$(".tilt,.tile").forEach(el => { if (el !== t) el.style.transform = ""; });
      const hv = $("#heroVisual");
      if (hv && e.target.closest?.(".hero")) { const hc = $("#heroCapsule"); hc.style.setProperty("--mx", (e.clientX / innerWidth - .5) * -40 + "px"); hc.style.setProperty("--my", (e.clientY / innerHeight - .5) * -30 + "px"); }
    });
    document.addEventListener("pointerleave", () => $$(".magnetic,.tilt,.tile").forEach(el => el.style.transform = ""));
  }

  /* ---------- التشغيل + الافتتاح ---------- */
  renderProducts(); setCat("all"); renderCart();
  const intro = $("#intro");
  function start() { document.body.classList.remove("is-loading"); document.body.classList.add("is-ready"); observeReveal(); setTimeout(() => intro.remove(), 1400); }
  function endIntro() { if (intro.classList.contains("is-out")) return; intro.classList.add("is-out"); ss.set("asas_intro", "1"); setTimeout(start, 650); }
  if (ss.get("asas_intro") || reduce) { intro.remove(); start(); }
  else {
    setTimeout(() => intro.classList.add("is-open"), 1300);
    setTimeout(endIntro, 3300);
    $("#introSkip").onclick = endIntro;
  }
})();
