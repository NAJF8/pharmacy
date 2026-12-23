/* محرّك فهم المساعد الذكي (محلي، بدون إنترنت).
   - تطبيع للهجة العراقية، وتجذيع الكلمات، ومطابقة تقريبية تتحمّل الأخطاء الإملائية
   - يبحث بكتالوج المنتجات الحالي (يشمل اللي تضيفه من لوحة الإدارة)
   - يفهم: الأعراض، الأسعار، الطلب بالكمية، السلة، المتابعة بالسياق (ضيفه / بدائل / الأرخص)، وأسئلة الجرعات والحمل (يحوّلها للصيدلاني) */
(() => {
  const norm = s => String(s || "").toLowerCase()
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/چ/g, "ج").replace(/گ/g, "ك").replace(/پ/g, "ب").replace(/ڤ/g, "ف")
    .replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const stem = w => {
    if (/^[a-z0-9]+$/.test(w)) return w;
    if (w === "سي") return "c";
    let x = w.replace(/^(وال|بال|كال|فال|لل|ال)/, ""); if (x.length < 3) x = w;
    if (x.length >= 5) x = x.replace(/^[وبلكف]/, "");
    const y = x.replace(/(ات|ان|ين|ون|ها|هم|هن|نا|كم|ني|ه|ي|ك)$/, ""); return y.length >= 2 ? y : x;
  };
  const toks = s => norm(s).split(" ").filter(Boolean).map(stem);
  const lev = (a, b) => {
    if (a === b) return 0; if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const match = (t, k) => {
    if (t === k) return 1;
    const m = Math.min(t.length, k.length); if (m < 3) return 0;
    if (m >= 4 && (t.startsWith(k) || k.startsWith(t)) && Math.abs(t.length - k.length) <= 2) return .85;
    const l = lev(t, k); if (l <= 1 && m >= 4) return .7; if (l <= 2 && m >= 7) return .6; return 0;
  };
  const best = (t, list) => list.reduce((a, k) => Math.max(a, match(t, k)), 0);

  const STOP = new Set("انا اني عندي عندك عندكم شنو شو ايش هل لو اذا من في علي عن الي اللي هذا هذي هاي هذه ذاك مال مالي ماله وي مع او ام يا ممكن اريد ابي اكو كو شي شيء بس هم كل كلش جدا واجد شوي لو سمحت تكدر تقدر لي لك له لنا".split(" ").map(w => stem(norm(w))));

  /* ---------- قاعدة المعرفة ---------- */
  const EXTRA = [
    { id: "sleep", kw: ["ارق", "اطير نوم", "ما انام", "انام", "نعسان", "نوم", "سهر", "اتقلب"], find: ["نوم", "ميلاتونين"], reply: "لتحسين النوم: ثبّت وقت النوم، قلّل الكافيين بعد العصر، وابعد الشاشات قبل ساعة من النوم. إذا الأرق مستمر أكثر من أسبوعين راجع الطبيب.", tips: ["غرفة مظلمة وهادئة تساعد", "لا تعتمد على مهدئات بدون استشارة"] },
    { id: "constip", kw: ["امساك", "ممسك", "ما اتبرز", "صعوبه التبرز"], find: ["امساك", "ألياف"], reply: "للإمساك: زيد الماء والألياف (خضار، فواكه، شوفان) وحرّك جسمك. إذا استمر أكثر من أسبوع أو معه ألم شديد راجع الطبيب.", tips: ["اشرب 6-8 أكواب ماء يومياً"] },
    { id: "nausea", kw: ["غثيان", "اتقيا", "نفسي تغث", "دوخه", "دوار", "دوخة سفر"], find: ["غثيان"], reply: "للغثيان والدوخة: جلسة هادئة، رشفات ماء صغيرة، وتجنّب الأكل الدسم. إذا مستمرة أو معها صداع شديد أو إغماء راجع الطبيب.", tips: ["الزنجبيل والنعناع يهدّئون المعدة غالباً"] },
    { id: "back", kw: ["ظهر", "ظهري", "عضل", "مفاصل", "ركبه", "ركبتي", "رقبه", "شد عضلي", "كتف", "التواء"], find: ["عضل", "مفاصل", "مسكن"], reply: "لآلام الظهر والعضلات: راحة نسبية بدون خمول كامل، كمادات دافئة بعد أول يومين، وتمدد خفيف. إذا الألم شديد أو معه تنميل أو بعد حادث راجع الطبيب.", tips: ["انتبه لوضعية الجلوس"] },
    { id: "tooth", kw: ["سن", "اسناني", "ضرس", "لثه", "وجع سن", "فم", "قرحه"], find: ["اسنان", "فم"], reply: "لألم الأسنان: مسكّن بسيط يخفف مؤقتاً، وغرغرة ماء دافئ مع ملح. لكن لازم طبيب أسنان لأن السبب يحتاج علاج.", tips: ["تجنّب الأكل البارد/الساخن جداً"] },
    { id: "period", kw: ["دوره", "دورتي", "طمث", "الم الدوره", "مغص الدوره"], find: ["مسكن"], reply: "لألم الدورة الشهرية: كمادات دافئة وراحة وشرب الدافئ يساعدون، وممكن مسكّن مناسب حسب إرشاد الصيدلانية. إذا الألم شديد جداً أو غير معتاد راجعي الطبيبة.", tips: [], wa: true },
    { id: "hair", kw: ["شعر", "تساقط", "قشره", "صلع"], find: ["شعر"], reply: "لتساقط الشعر والقشرة: نظافة فروة الرأس وتغذية متوازنة، وفحص الحديد وفيتامين D وB12 إذا التساقط ملحوظ. الصيدلاني يرشّحلك الأنسب.", tips: [], wa: true },
    { id: "eye", kw: ["عين", "عيوني", "احمرار العين", "دموع", "جفاف العين"], find: ["عين"], reply: "للعين: لا تحك عينك، واغسل يدك قبل ما تلمسها، وقطرات مرطّبة تخفف الجفاف. احمرار مع ألم أو ضعف رؤية يحتاج طبيب عيون بسرعة.", tips: [], wa: true },
    { id: "burn", kw: ["حرق", "احترق", "حرقني", "ماء حار", "لسعه"], find: ["حروق", "جروح"], reply: "للحرق البسيط: ماء جاري بارد 10-15 دقيقة، لا تستعمل معجون أسنان أو زبدة، وغطّه بشاش نظيف. الحروق الكبيرة أو بالوجه أو عند الأطفال تحتاج طوارئ.", tips: ["لا تفقع الفقاعات"] },
    { id: "chronic", kw: ["كولسترول", "دهون", "ضغط عالي", "سكري", "سكر", "غده", "درقيه"], find: ["ضغط", "سكر"], reply: "الأمراض المزمنة لازم تُتابع مع طبيبك، وما أكدر أنصح بتغيير أو إيقاف أي دواء. عندنا أجهزة منزلية للمتابعة، وللأدوية تحچي مع الصيدلاني.", tips: ["سجّل قراءاتك بدفتر وخذه للطبيب"], wa: true }
  ];
  const PATCH = {
    headache: { find: ["صداع", "مسكن"] }, fever: { find: ["حراره", "ميزان"], wa: true }, cold: { find: ["زكام", "برد"] }, cough: { find: ["كحه", "حلق"] },
    allergy: { find: ["حساسيه"] }, stomach: { find: ["حموضه", "معده"] }, diarrhea: { find: ["اسهال", "املاح"], wa: true }, immunity: { find: ["مناعه", "فيتامين"] },
    baby: { find: ["اطفال", "رضيع"], wa: true }, skin: { find: ["بشره", "شمس"] }, wound: { find: ["جروح", "تعقيم"] }, pressure: { find: ["ضغط", "سكر", "جهاز"] }
  };
  const SKIP = new Set(["delivery", "hours", "hello"]);
  /* ---------- الردود الثابتة (قابلة للتعديل من لوحة الإدارة) ---------- */
  const DEFAULT_TEXTS = {
  "welcome": "هلا وغلا بيك بـ{name} 💚\nأنا المساعد الذكي. احچيلي شنو تحس أو شنو تدور عليه، وأرشّحلك المنتج المناسب. (للإرشاد العام فقط، وما أغني عن الطبيب)",
  "hello": "هلا وغلا! 💚 احچيلي شنو تحس أو شنو تدور عليه وأرشّحلك المنتج المناسب.",
  "thanks": "الله يعافيك! بخدمتك دائماً 💚 إذا تحتاج أي شي ثاني احچيلي.",
  "bye": "الله وياك، تشرفنا 🌿 صحة وعافية.",
  "who": "أنا مساعد {name} الذكي 🤖 أرشّحلك المنتجات، أجاوب عن الأسعار والتوصيل، وأضيف طلبك للسلة. وللحالات الطبية الدقيقة الصيدلاني البشري يتكفّل بيها.",
  "human": "أكيد، تواصل وي الصيدلاني مباشرة على واتساب وراح يجاوبك بأسرع وقت 💬",
  "delivery": "الطلب سهل: ضيف المنتجات للسلة، اكتب اسمك وعنوانك، وينرسل طلبك جاهز على واتساب الصيدلية. نأكد وياك السعر وأجور ووقت التوصيل. الدفع عند الاستلام 🛵",
  "hours": "🕘 الدوام: {hours}\n📞 {phone}",
  "where": "📍 العنوان: {address}\n🕘 {hours}",
  "pay": "الدفع عند الاستلام كاش. وإذا تريد طريقة ثانية اتفق وي الصيدلاني على واتساب.",
  "rx": "للأدوية اللي تحتاج وصفة: صوّر الوصفة وارسلها على واتساب والصيدلاني يجهّز طلبك ويأكد التوفر 📄",
  "genuine": "نوفّر أدوية ومستلزمات أصلية، وللتأكد من أي منتج بعينه الصيدلاني يجاوبك مباشرة على واتساب.",
  "dose": "الجرعة وسلامة الدواء تختلف حسب العمر والوزن والحمل والأدوية الثانية اللي تاخذها، فما أكدر أعطي جرعة من هنا. اقرأ النشرة المرفقة أو كلّم الصيدلاني مباشرة على واتساب وهو يوصفلك بدقة 💚",
  "doseNote": "أما الجرعة بالتحديد فالصيدلاني يحددها لك حسب حالتك.",
  "emergency": "⚠️ الأعراض اللي ذكرتها ممكن تكون طارئة. لا تنتظر: توجّه لأقرب طوارئ أو اتصل بالإسعاف فوراً.",
  "askSymptom": "سلامتك 🙏 وين الوجع أو شنو الأعراض بالضبط؟ اختار أو اكتب بالتفصيل:",
  "unknown": "ما فهمت عليك تماماً 🙏 جرّب توضّح أكثر، مثلاً: «عندي صداع» أو «بكم الباراسيتامول» أو «أريد فيتامين سي». وإذا حالتك تحتاج صيدلاني، راسله على واتساب.",
  "choose": "عندنا أكثر من خيار، أي واحد تقصد؟ اضغط + على اللي تريده 👇",
  "alts": "هذي بدائل من نفس القسم:",
  "cats": "هذي أقسامنا — اختار اللي يهمك:",
  "cartEmpty": "سلتك فارغة حالياً. احچيلي شنو تحتاج وأرشّحلك 💚",
  "cartClear": "تمام، فرّغت السلة 🧹",
  "checkout": "ممتاز! افتح السلة، اكتب اسمك وعنوانك، وانرسل طلبك على واتساب الصيدلية 🛵",
  "checkoutEmpty": "سلتك فارغة، اختار منتجاتك أول وبعدها نكمّل الطلب 🙂",
  "empty": "اكتب سؤالك أو شنو تحس به 🙏"
};
  const INTENT_NAMES = { headache: "صداع", fever: "حرارة", cold: "زكام", cough: "كحة وحلق", allergy: "حساسية", stomach: "معدة وحموضة", diarrhea: "إسهال وجفاف", immunity: "مناعة وفيتامينات", baby: "أطفال", skin: "بشرة", wound: "جروح وإسعاف", pressure: "ضغط وسكر", sleep: "نوم", constip: "إمساك", nausea: "غثيان ودوخة", back: "ظهر ومفاصل", tooth: "أسنان", period: "دورة شهرية", hair: "شعر", eye: "عين", burn: "حروق", chronic: "أمراض مزمنة" };
  const DEFAULT_QUICK = ["عندي صداع", "زكام وكحة", "حموضة ومعدة", "فيتامينات للمناعة", "كيف أطلب؟", "دوام الصيدلية"];
  function defaultChat() {
    const base = [...(window.AI_KB || []).filter(k => !SKIP.has(k.id)).map(k => Object.assign({}, k, PATCH[k.id] || {})), ...EXTRA];
    return JSON.parse(JSON.stringify({
      texts: DEFAULT_TEXTS, quick: DEFAULT_QUICK, redFlags: RED_RAW,
      intents: base.map(k => ({ id: k.id, name: INTENT_NAMES[k.id] || k.id, enabled: true, kw: k.kw, reply: k.reply, tips: k.tips || [], products: k.products || [], find: k.find || [], wa: !!k.wa }))
    }));
  }
  const fill = (s, C) => String(s || "").replace(/\{(name|hours|address|phone)\}/g, (_, k) => ({ name: C.name || "الصيدلية", hours: C.hours, address: C.address, phone: C.phoneDisplay })[k] || "");

  const compile = intents => intents.filter(k => k.enabled !== false && (k.reply || "").trim() && (k.kw || []).length)
    .map(k => ({ ...k, _kw: k.kw.map(w => ({ raw: norm(w), t: toks(w) })).filter(w => w.raw) }));
  const RED_RAW = ["الم صدر", "الم بالصدر", "الم في الصدر", "ضيق نفس", "ضيق تنفس", "صعوبه تنفس", "ما اقدر اتنفس", "ما اكدر اتنفس", "اختناق", "يختنق", "اغماء", "اغمي", "فقدان وعي", "تشنج", "نزيف شديد", "دم بالبراز", "دم بالقيء", "تقيا دم", "سم", "تسمم", "جرعه زايده", "ابتلع دواء", "ابتلعت", "انتحار", "جلطه", "شلل", "تورم الوجه", "تورم الحلق", "تورم اللسان", "لسان منتفخ", "الم شديد جدا", "حساسيه شديده"];

  const W = {
    price: ["بكم", "سعر", "اسعار", "كلفه", "شكد", "بيش", "يسوه", "تكلف"], add: ["ضيف", "اضف", "اضيف", "حط", "خذ", "اريد", "ابي", "ابغي", "اطلب", "جيب", "زيد", "بدي"],
    cart: ["سله", "سلتي", "طلبي", "مجموع", "الحساب", "فاتوره"], checkout: ["اكمل", "ارسل", "اتمام", "تاكيد", "خلص", "انهي", "دز"], remove: ["شيل", "احذف", "الغي", "امسح", "فرغ", "افرغ", "ازل"],
    cheap: ["ارخص", "رخيص", "اوفر", "اقل سعر", "اقتصادي"], pricey: ["اغلي", "اعلي", "افضل", "احسن", "اجود"], alt: ["غيره", "بديل", "بدائل", "ثاني", "غير هذا", "غير هذي", "شي ثاني", "اخر"],
    list: ["اقسام", "منتجات", "قائمه", "منيو", "كتالوج", "عندكم شنو", "شنو عندكم", "شو عندكم", "ماذا لديكم", "شنو متوفر"],
    all: ["كلهم", "الكل", "كلها", "جميعهم", "كلهن"],
    dose: ["جرعه", "كم حبه", "كم قرص", "كم مره", "مرتين", "ثلاث مرات", "كل كم ساعه", "كل ساعات", "مقدار", "تداخل", "مع دواء", "مع حبوب", "يتعارض", "اذا اخذ"],
    safe: ["حامل", "حمل", "رضاعه", "ارضع", "مرضعه", "كبار السن", "ادويه مزمنه", "حساسيه من"],
    thanks: ["شكرا", "مشكور", "يعطيك", "تسلم", "ممنون", "اشكرك", "عافيه", "ماقصرت"], bye: ["مع السلامه", "باي", "تصبح", "الله وياك", "اشوفك"],
    who: ["منو انت", "من انت", "شنو انت", "شنو اسمك", "انت بوت", "انت انسان", "روبوت", "ذكاء"], human: ["صيدلاني", "صيدليه", "دكتور", "طبيب", "موظف", "احجي وي", "اكلم", "كلمني", "رقمكم", "اتصل"],
    hello: ["هلا", "مرحبا", "سلام", "اهلا", "هاي", "صباح الخير", "مساء الخير", "هلو", "السلام عليكم"],
    delivery: ["توصيل", "يوصل", "توصلون", "كيف اطلب", "شلون اطلب", "طريقه الطلب", "اجور", "اجره التوصيل", "وقت التوصيل", "يوصلني"],
    hours: ["دوام", "مفتوح", "فاتحين", "ساعات", "تفتحون", "تسكرون", "الدوام", "مناوب", "الليل"], where: ["وين", "موقع", "عنوان", "لوكيشن", "مكانكم", "فرعكم", "خريطه"],
    pay: ["دفع", "ادفع", "كاش", "بطاقه", "فيزا", "ماستر", "زين كاش", "الدفع"], rx: ["وصفه", "روشته", "وصفه طبيه", "تذكره"], genuine: ["اصلي", "اصليه", "تقليد", "مغشوش", "مضمون"],
    more: ["كمل", "كمان", "اكثر", "زياده", "تفاصيل", "اكثر"]
  };
  const NUMW = { واحد: 1, وحده: 1, اثنين: 2, ثنين: 2, اثنان: 2, ثنتين: 2, ثلاث: 3, ثلاثه: 3, تلاث: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5, ست: 6, سته: 6, عشر: 10, عشره: 10 };
  const ORD = [["اول", 0], ["اولي", 0], ["الاول", 0], ["ثاني", 1], ["الثاني", 1], ["ثالث", 2], ["الثالث", 2], ["رابع", 3], ["اخير", -1]];

  /* ---------- أدوات ---------- */
  function Ctx(c) {
    const P = c.PRODUCTS || [], CATS = c.CATS || [], N = Math.max(P.length, 1);
    const ptoks = P.map(p => ({ p, t: [...new Set(toks([p.name, p.desc, p.tag].join(" ")).filter(w => w.length >= 2 || /^[a-z0-9]$/.test(w)))] }));
    const df = {}; ptoks.forEach(x => x.t.forEach(w => df[w] = (df[w] || 0) + 1));
    const idf = w => { const d = df[w] || (Object.keys(df).some(k => match(w, k) >= .85) ? 2 : 0); return d ? Math.log(1 + N / d) : 0; };
    const cat = id => (CATS.find(x => x.id === id) || {}).name || "";
    const money = n => Number(n).toLocaleString("en-US") + " " + c.C.currency;
    return { P, CATS, N, ptoks, idf, cat, money, C: c.C, cart: c.cart || {}, mem: c.mem || (c.mem = {}) };
  }
  function findProducts(X, q, terms) {
    const qt = (terms ? terms.flatMap(toks) : q.filter(w => !STOP.has(w) && !(/^\d+$/.test(w) && +w <= 50) && (w.length >= 2 || /^[a-z0-9]$/.test(w))));
    const out = [];
    for (const { p, t } of X.ptoks) {
      let s = 0; const hit = new Set();
      for (const w of qt) { const m = best(w, t); if (m >= .6) { s += m * (X.idf(w) || .5); hit.add(w); } }
      // الفئة
      const ct = toks(X.cat(p.cat)); for (const w of qt) if (best(w, ct) >= .85) s += .4;
      if (s > 0) out.push({ p, s, hit: hit.size });
    }
    return out.sort((a, b) => b.s - a.s || a.p.price - b.p.price);
  }
  function findCats(X, q) {
    const qt = q.filter(w => !STOP.has(w) && w.length >= 3);
    return X.CATS.map(c => { const t = toks(c.name + " " + (c.hint || "")); let s = 0; qt.forEach(w => { const m = best(w, t); if (m >= .85) s += m; }); return { c, s }; }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  }
  const hasAny = (q, list) => list.some(w => { const k = toks(w); return k.length > 1 ? q.join(" ").includes(k.join(" ")) : q.some(t => match(t, k[0]) >= .85); });
  const hasPhrase = (text, list) => list.some(w => text.includes(norm(w)));

  /* ---------- الرد الرئيسي ---------- */
  function answer(text, c) {
    const X = Ctx(c), mem = X.mem, n = norm(text), q = toks(text);
    const CH = c.CHAT || (c.CHAT = defaultChat()), TX = Object.assign({}, DEFAULT_TEXTS, CH.texts);
    const T = k => fill(TX[k], X.C);
    const RED = (CH.redFlags || RED_RAW).map(norm).filter(Boolean);
    const R = (reply, o = {}) => Object.assign({ reply, tips: [], products: [], chips: [] }, o);
    const recs = (ids, o) => { mem.lastIds = ids; return o; };
    if (!n) return R(T("empty"));

    // 1) طوارئ
    if (RED.some(r => n.includes(r) && (r !== "سم" || q.includes("سم")))) return R(T("emergency"), { warn: true });

    const qtyOf = () => { for (const t of n.split(" ")) { if (/^\d+$/.test(t) && +t > 0 && +t <= 50) return +t; if (NUMW[t]) return NUMW[t]; } return 1; };
    const addVerb = hasAny(q, W.add), asksPrice = hasAny(q, W.price);
    const addStrong = hasAny(q, ["ضيف", "اضف", "اضيف", "حط", "زيد", "خذ", "جيب", "اطلب"]) && !hasPhrase(n, W.delivery);
    const qtyExplicit = n.split(" ").some(t => (/^\d+$/.test(t) && +t > 0 && +t <= 50) || NUMW[t]);
    const autoAdd = addVerb && (addStrong || qtyExplicit);

    // 2) السلة
    if (hasAny(q, W.remove) && (hasAny(q, W.cart) || hasAny(q, W.all) || /كل/.test(n))) return R(T("cartClear"), { clear: true });
    const cartIds = Object.keys(X.cart);
    if (!addStrong && (hasAny(q, W.cart) && !hasAny(q, W.checkout) || (hasAny(q, W.cart) && /شنو|شو|وين|شوف|عرض/.test(n)))) {
      if (!cartIds.length) return R(T("cartEmpty"), { chips: ["عندي صداع", "فيتامينات للمناعة", "اعرض الأقسام"] });
      let tot = 0; const lines = cartIds.map(id => { const p = X.P.find(x => x.id == id); if (!p) return ""; tot += p.price * X.cart[id]; return `• ${p.name} × ${X.cart[id]} — ${X.money(p.price * X.cart[id])}`; }).filter(Boolean);
      return R(`سلتك:\n${lines.join("\n")}\n\nالمجموع: ${X.money(tot)} (بدون التوصيل)`, { action: "cart", chips: ["أكمل الطلب", "فرّغ السلة"] });
    }
    if (hasAny(q, W.checkout) && (hasAny(q, W.cart) || /طلب|واتساب/.test(n) || (hasAny(q, ["كمل", "اكمل"]) && cartIds.length))) {
      return cartIds.length ? R(T("checkout"), { action: "cart" }) : R(T("checkoutEmpty"));
    }

    // 3) سياق: ضيفه / الأول / كلهم
    const ctxIds = (mem.lastIds || []).filter(id => X.P.some(p => p.id == id));
    const prodHits = findProducts(X, q), strong = prodHits.filter(h => h.s >= 1.1);
    if (addStrong && !strong.length && ctxIds.length && !hasAny(q, W.safe) && !/(صداع|حراره|كحه|زكام)/.test(n) && (q.length <= 5)) {
      let ids = ctxIds.slice(0, 1);
      if (hasAny(q, W.all)) ids = ctxIds;
      else for (const [w, i] of ORD) if (n.split(" ").includes(w)) ids = [i < 0 ? ctxIds[ctxIds.length - 1] : ctxIds[i]].filter(Boolean);
      if (ids.length) { const qty = qtyOf(); return R(`تمام ✅ ضفت ${ids.length > 1 ? "المنتجات" : "المنتج"} للسلة.`, { add: ids.map(id => ({ id, qty })), chips: ["افتح السلة", "أكمل الطلب"] }); }
    }

    if (asksPrice && !strong.length && ctxIds.length) { const ps = ctxIds.map(id => X.P.find(p => p.id == id)).filter(Boolean).slice(0, 4); return R(ps.map(p => `• ${p.name}: ${X.money(p.price)}`).join("\n"), { products: ps.map(p => p.id), chips: ["ضيف الأول للسلة"] }); }
    // 4) أسئلة الجرعات والحمل
    const doseQ = hasPhrase(n, W.dose) || hasAny(q, W.safe);
    // 5) الأعراض
    const sc = compile(CH.intents || defaultChat().intents).map(k => {
      let s = 0;
      for (const w of k._kw) {
        if (w.t.length > 1) { if (n.includes(w.raw)) s += 2; } else if (w.t[0]) { const m = Math.max(0, ...q.map(t => match(t, w.t[0]))); if (m >= .6) s += 1.5 * m; }
      } return { k, s };
    }).filter(x => x.s >= 1).sort((a, b) => b.s - a.s);
    const top = sc.slice(0, 2).filter((x, i) => i === 0 || x.s >= sc[0].s * .6);

    if (doseQ && (!top.length || hasPhrase(n, W.dose))) {
      const ids = top.length ? top[0].k.products?.filter(id => X.P.some(p => p.id == id)) || [] : [];
      return R(T("dose"), { wa: true, products: ids.slice(0, 2), tips: ["لا تجمع بين أكثر من دواء بنفس المادة الفعالة"] });
    }

    const specific = strong.length && strong[0].hit >= 2 && (!top.length || top[0].s < 3);
    if (top.length && !specific && !(autoAdd && strong.length && strong[0].s > 2.2 && !asksPrice)) {
      const reply = top.map(x => x.k.reply).join("\n\n");
      const tips = [...new Set(top.flatMap(x => x.k.tips || []))].slice(0, 3);
      let ids = [...new Set(top.flatMap(x => [...(x.k.products || []), ...findProducts(X, [], x.k.find || []).slice(0, 3).filter(h => h.s >= .8).map(h => h.p.id)]))]
        .filter(id => X.P.some(p => p.id == id)).slice(0, 4);
      if (ids.length > 1 && (hasAny(q, W.cheap) || hasAny(q, W.pricey))) { const cheap = hasAny(q, W.cheap); ids.sort((a, b) => { const pa = X.P.find(p => p.id == a).price, pb = X.P.find(p => p.id == b).price; return cheap ? pa - pb : pb - pa; }); ids = [ids[0]]; }
      mem.lastIds = ids; mem.lastCat = ids[0] ? X.P.find(p => p.id == ids[0]).cat : mem.lastCat;
      const wa = top.some(x => x.k.wa) || !ids.length;
      return R(reply + (doseQ ? "\n\n" + T("doseNote") : ""), { tips, products: ids, wa, chips: ids.length ? ["ضيف الأول للسلة", "بدائل", "بكم؟"] : [] });
    }

    // 6) منتجات: طلب بكمية / سعر / عرض
    if (strong.length) {
      const topS = strong[0].s, close = strong.filter(h => h.s >= topS * .62).slice(0, 4);
      if (asksPrice) { const ids = close.map(h => h.p.id); mem.lastIds = ids; return R(close.map(h => `• ${h.p.name}: ${X.money(h.p.price)}`).join("\n"), { products: ids, chips: ["ضيف الأول للسلة"] }); }
      if (autoAdd) {
        if (close.length === 1 || topS >= close[1].s * 1.6) { const p = close[0].p, qty = qtyOf(); mem.lastIds = [p.id]; return R(`تمام ✅ ضفت ${qty > 1 ? qty + " × " : ""}«${p.name}» للسلة.`, { add: [{ id: p.id, qty }], chips: ["افتح السلة", "أكمل الطلب", "بدائل"] }); }
        mem.lastIds = close.map(h => h.p.id); return R(T("choose"), { products: mem.lastIds });
      }
      if (hasAny(q, W.cheap) || hasAny(q, W.pricey)) { const arr = [...strong.map(h => h.p)].sort((a, b) => hasAny(q, W.cheap) ? a.price - b.price : b.price - a.price); mem.lastIds = [arr[0].id]; return R(`${hasAny(q, W.cheap) ? "الأرخص" : "الأعلى سعراً"} حسب طلبك:`, { products: [arr[0].id], chips: ["ضيف الأول للسلة", "بدائل"] }); }
      const ids = close.map(h => h.p.id); mem.lastIds = ids; mem.lastCat = close[0].p.cat;
      return R(ids.length > 1 ? "هذي المنتجات المتوفرة حسب كلامك:" : `متوفر عندنا: ${close[0].p.name}\n${close[0].p.desc}`, { products: ids, chips: ["ضيف الأول للسلة", "بكم؟", "بدائل"] });
    }

    // 7) أقسام / بدائل / ترتيب بالسعر
    const cats = findCats(X, q);
    if (hasAny(q, W.alt) && (mem.lastCat || ctxIds.length)) {
      const cat = mem.lastCat || X.P.find(p => p.id == ctxIds[0])?.cat;
      const ids = X.P.filter(p => p.cat === cat && !ctxIds.includes(p.id)).slice(0, 3).map(p => p.id);
      if (ids.length) { mem.lastIds = ids; return R(T("alts"), { products: ids, chips: ["ضيف الأول للسلة"] }); }
    }
    if (cats.length && (cats[0].s >= .85)) {
      const c0 = cats[0].c; let arr = X.P.filter(p => p.cat === c0.id);
      if (hasAny(q, W.cheap)) arr = arr.sort((a, b) => a.price - b.price); else if (hasAny(q, W.pricey)) arr = arr.sort((a, b) => b.price - a.price);
      const ids = arr.slice(0, 4).map(p => p.id); mem.lastIds = ids; mem.lastCat = c0.id;
      return R(`قسم «${c0.name}» — ${arr.length} منتج:`, { products: ids, chips: ["ضيف الأول للسلة", "بدائل"] });
    }
    if (hasPhrase(n, W.list) || hasAny(q, ["اقسام", "منتجات", "منيو"])) return R(T("cats"), { chips: X.CATS.map(x => x.name).slice(0, 8) });

    // 8) معلومات الصيدلية
    if (hasPhrase(n, W.delivery)) return R(T("delivery"), { action: "cart" });
    if (hasPhrase(n, W.hours)) return R(T("hours"), { wa: true });
    if (hasPhrase(n, W.where)) return R(T("where"), { wa: true });
    if (hasPhrase(n, W.pay)) return R(T("pay"), { wa: true });
    if (hasPhrase(n, W.rx)) return R(T("rx"), { wa: true });
    if (hasPhrase(n, W.genuine)) return R(T("genuine"), { wa: true });

    // 9) محادثة عامة
    if (hasPhrase(n, W.thanks)) return R(T("thanks"));
    if (hasPhrase(n, W.bye)) return R(T("bye"));
    if (hasPhrase(n, W.who)) return R(T("who"), { chips: ["عندي صداع", "اعرض الأقسام", "كيف أطلب؟"] });
    if (hasPhrase(n, W.human)) return R(T("human"), { wa: true });
    if (hasAny(q, W.hello) || hasPhrase(n, W.hello)) return R(T("hello"), { chips: ["عندي صداع", "زكام وكحة", "فيتامينات", "اعرض الأقسام"] });

    // 10) غامض → اسأل بدل ما تتخبط
    if (/الم|وجع|يوجع|تعبان|مريض|مو زين|احس/.test(n)) return R(T("askSymptom"), { chips: ["صداع", "معدة وحموضة", "كحة وحلق", "حرارة", "ظهر ومفاصل", "أسنان"] });
    return R(T("unknown"), { wa: true, chips: ["اعرض الأقسام", "عندي صداع", "كيف أطلب؟"] });
  }

  window.AsasAI = { answer, norm, stem, toks, defaultChat, fill, DEFAULT_TEXTS };
})();
