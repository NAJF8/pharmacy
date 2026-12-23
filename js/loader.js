/* يحمّل بيانات الموقع من data/site.json (التي تنشرها لوحة الإدارة) ثم يشغّل التطبيق */
(async () => {
  let s = null;
  const preview = /[?&]preview=1/.test(location.search);
  if (preview) { try { s = JSON.parse(localStorage.getItem("asas_draft")); } catch (_) {} }
  if (!s) { try { const r = await fetch("data/site.json?t=" + Date.now(), { cache: "no-store" }); if (r.ok) s = await r.json(); } catch (_) {} }
  if (s) {
    const D = window.SITE_DEFAULT;
    window.BRAND = Object.assign({}, D.brand, s.brand);
    window.HERO = Object.assign({}, D.hero, s.hero);
    window.MARQUEE = s.marquee && s.marquee.length ? s.marquee : D.marquee;
    window.CONFIG = Object.assign({}, D.config, s.config);
    window.CATEGORIES = s.categories || D.categories;
    if (s.chat) { const dc = window.AsasAI.defaultChat(); window.CHAT = { texts: Object.assign({}, dc.texts, s.chat.texts), quick: s.chat.quick || dc.quick, redFlags: s.chat.redFlags || dc.redFlags, intents: s.chat.intents || dc.intents }; }
    window.PRODUCTS = (s.products || D.products).filter(p => !p.hidden);
  }
  window.PREVIEW = preview;
  const sc = document.createElement("script"); sc.src = "js/app.js"; document.body.append(sc);
})();
