/* איי.איי אלקטרוניקה: אתר החנות. JavaScript פשוט, בלי ספריות ובלי build.
   - מצב רגיל: המוצרים והטופס עוברים דרך WF2 ב-n8n (כתובת ב-config.js). אין באתר סודות.
   - מצב הדגמה (?demo): מוצרים בדויים, והטופס מציג הצלחה בלי לשלוח. */
"use strict";

const CFG = window.SITE_CONFIG || {};
const DEMO = new URLSearchParams(location.search).has("demo");
const PHONE = "03-555-1234";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const money = n => Number.isFinite(n) ? new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 }).format(n) : "—";
const wait = ms => new Promise(r => setTimeout(r, ms));
const EMAIL = /^[^\s@'"\\]+@[^\s@'"\\]+\.[a-z]{2,}$/; // כמו ב-WF2
const GENERAL = "ייעוץ כללי, עוד לא החלטתי";

const webhookUrl = () => {
  const u = String(CFG.PUBLIC_WEBHOOK_URL || "");
  return u !== "PUBLIC_WEBHOOK_URL" && /^https:\/\/[^\s]+$/i.test(u) ? u : "";
};
const botUser = () => {
  const u = String(CFG.CUSTOMER_BOT_USERNAME || "");
  return u !== "CUSTOMER_BOT_USERNAME" && /^[A-Za-z0-9_]{5,32}$/.test(u) ? u : "";
};
const botLink = (text = "בוט השירות בטלגרם") => botUser()
  ? `<a href="https://t.me/${botUser()}" rel="noopener noreferrer" target="_blank">${esc(text)}<span class="sr-only"> (נפתח בחלון חדש)</span></a>`
  : `<span>${esc(text)} (הקישור יתווסף בקרוב)</span>`;

/* ---------- תמונות (איורי SVG מקוריים, ראו img/CREDITS.md) ---------- */
const BY_NAME = { "אוזניות אלחוטיות עם סינון רעשים": "headphones", "מחשב נייד 14 אינץ׳": "laptop", "מקלדת מכנית": "keyboard",
  "מסך 27 אינץ׳ 4K": "monitor", "רמקול בלוטות׳ נייד": "speaker", "מטען מהיר 65W": "charger", "שעון חכם": "watch", "נתב Wi-Fi 6": "router" };
const BY_WORD = [[/אוזני|אודיו/, "headphones"], [/רמקול/, "speaker"], [/נייד|מחשב|לפטופ/, "laptop"], [/מקלדת|עכבר|אביזר/, "keyboard"],
  [/מסך|צג|מסכים/, "monitor"], [/מטען|כבל|סוללה/, "charger"], [/שעון|לביש/, "watch"], [/נתב|ראוטר|רשת|wi-?fi/i, "router"]];
function imageFor(name, category) {
  if (BY_NAME[name]) return `img/${BY_NAME[name]}.svg`;
  for (const text of [name, category]) for (const [re, file] of BY_WORD) if (re.test(text || "")) return `img/${file}.svg`;
  return "img/product.svg";
}

/* ---------- מוצרים ---------- */
const DEMO_PRODUCTS = [
  ["אוזניות אלחוטיות עם סינון רעשים", "אודיו", 899, true, "שקט בנסיעה, במשרד הפתוח, וגם כשהשכנים משפצים."],
  ["מחשב נייד 14 אינץ׳", "מחשבים", 4290, true, "קל, מהיר ועם מקלדת בעברית. נכנס לכל תיק."],
  ["מקלדת מכנית", "אביזרים", 449, true, "קליק-קליק מספק. המשפטים נכתבים כמעט לבד."],
  ["מסך 27 אינץ׳ 4K", "מסכים", 1690, false, "חדות שתגרום לגיליון האקסל להיראות כמו יצירת אמנות."],
  ["רמקול בלוטות׳ נייד", "אודיו", 329, true, "קטן, עמיד לטיפות, וחזק יותר ממה שנראה."],
  ["מטען מהיר 65W", "אביזרים", 179, true, "מטען אחד לנייד, לטלפון ולטאבלט. פחות כבלים בתיק."],
  ["שעון חכם", "לבישים", 1190, true, "סופר צעדים, מזכיר לשתות, ולא שופט אף אחד."],
  ["נתב Wi-Fi 6", "רשת", 549, false, "אינטרנט מהיר בכל החדרים, גם בזה שבסוף המסדרון."],
].map(([Name, Category, Price, InStock, Description]) => ({ Name, Category, Price, InStock, Description }));

let products = null, productsError = "", productsPromise = null;
function clean(p) {
  return { Name: String(p.Name || "").slice(0, 100), Category: String(p.Category || "אחר").slice(0, 60),
           Price: Number(p.Price), InStock: !!p.InStock, Description: String(p.Description || "").slice(0, 300) };
}
async function fetchProducts() {
  if (DEMO) { await wait(450); return DEMO_PRODUCTS; }
  const url = webhookUrl();
  if (!url) throw new Error("החנות עוד לא מחוברת לשרת.");
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "products" }),
                                   credentials: "omit", referrerPolicy: "no-referrer", signal: ctrl.signal });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !Array.isArray(json.products)) throw new Error("השרת לא החזיר מוצרים.");
    return json.products.slice(0, 100).map(clean).filter(p => p.Name);
  } catch (e) {
    throw new Error(e.name === "AbortError" ? "השרת לא ענה בזמן." : e.message.startsWith("השרת") ? e.message : "אין חיבור לשרת.");
  } finally { clearTimeout(t); }
}
function loadProducts(force) {
  if (force) { products = null; productsError = ""; productsPromise = null; }
  if (!productsPromise) {
    productsPromise = fetchProducts().then(list => { products = list; return list; })
      .catch(e => { productsError = e.message; products = null; throw e; });
  }
  return productsPromise;
}
const categories = list => [...new Set(list.map(p => p.Category))].sort((a, b) => a.localeCompare(b, "he"));

/* ---------- רכיבים ---------- */
function card(p) {
  const link = `#/interested?product=${encodeURIComponent(p.Name)}`;
  return `<li><article class="card">
    <div class="pic"><img src="${imageFor(p.Name, p.Category)}" alt="איור של ${esc(p.Name)}" width="400" height="300" loading="lazy">
      <span class="tag ${p.InStock ? "in" : "out"}">${p.InStock ? "✓ במלאי" : "אזל זמנית"}</span></div>
    <div class="body">
      <span class="cat">${esc(p.Category)}</span>
      <h3>${esc(p.Name)}</h3>
      ${p.Description ? `<p class="desc">${esc(p.Description)}</p>` : ""}
      <div class="row"><span class="price">${money(p.Price)}<small>כולל מע״מ</small></span>
        <a class="btn ${p.InStock ? "primary" : ""}" href="${link}">${p.InStock ? "אני מעוניין/ת" : "עדכנו אותי"}<span class="sr-only"> לגבי ${esc(p.Name)}</span></a></div>
    </div></article></li>`;
}
const skeletons = n => Array.from({ length: n }, () =>
  `<li class="card skeleton" aria-hidden="true"><div class="pic"></div><div class="body"><div class="line"></div><div class="line"></div></div></li>`).join("");
const loadError = msg => `<div class="notice error" role="alert"><h2>לא הצלחנו לטעון את המוצרים</h2>
  <p>${esc(msg)} אפשר לנסות שוב, להתקשר ל-<a href="tel:+97235551234">${PHONE}</a>, או לראות את <a href="?demo#/catalog">גרסת ההדגמה</a>.</p>
  <button class="btn primary" type="button" data-retry>נסו שוב</button></div>`;

/* ---------- עמודים ---------- */
const VIEWS = {};

VIEWS[""] = main => {
  main.innerHTML = `
  <div class="wrap">
    <section class="hero" aria-labelledby="h1">
      <div>
        <h1 id="h1">אלקטרוניקה שעובדת. <span>בלי כאב ראש.</span></h1>
        <p class="lead">מחשבים, אוזניות, מסכים ואביזרים. הכול מקורי, עם אחריות יבואן ומשלוח לכל הארץ.</p>
        <div class="actions"><a class="btn primary" href="#/catalog">לכל המוצרים</a><a class="btn" href="#/interested">עזרו לי לבחור</a></div>
      </div>
      <img src="img/hero.svg" alt="שולחן עבודה בשקיעה: מחשב נייד, אוזניות, מנורה ועציץ" width="600" height="420">
    </section>
    <ul class="trust" aria-label="למה אצלנו">
      <li><span class="ic" aria-hidden="true">✓</span><div><strong>מקורי עם אחריות</strong><span class="sub">יבואן רשמי בישראל</span></div></li>
      <li><span class="ic" aria-hidden="true">🚚</span><div><strong>משלוח חינם מ-499 ₪</strong><span class="sub">1–5 ימי עסקים</span></div></li>
      <li><span class="ic" aria-hidden="true">↺</span><div><strong>14 יום להתחרט</strong><span class="sub">לפי חוק הגנת הצרכן</span></div></li>
      <li><span class="ic" aria-hidden="true">💬</span><div><strong>בוט שירות 24/7</strong><span class="sub">גם ב-2 בלילה</span></div></li>
    </ul>
    <section aria-labelledby="h-cats">
      <div class="head-row"><h2 id="h-cats">קטגוריות</h2><a href="#/catalog">לכל המוצרים ←</a></div>
      <ul class="cats" id="home-cats" aria-busy="true">${skeletons(4)}</ul>
    </section>
    <section aria-labelledby="h-feat">
      <div class="head-row"><h2 id="h-feat">הכי חמים עכשיו</h2><a href="#/catalog">לקטלוג המלא ←</a></div>
      <ul class="grid" id="home-feat" aria-busy="true">${skeletons(4)}</ul>
    </section>
    <section class="band" aria-labelledby="h-band">
      <img src="img/delivery.svg" alt="משאית משלוחים עם חבילה, בדרך ללקוח" width="600" height="420" loading="lazy">
      <div>
        <h2 id="h-band">הזמנתם עד 14:00? זה כבר בדרך.</h2>
        <p>הזמנה ששולמה עד 14:00 ביום עסקים יוצאת באותו יום. במרכז היא אצלכם תוך 1–3 ימי עסקים.
           לא בטוחים מה מתאים? השאירו פרטים, ונחזור אליכם עם המלצה. בלי לחץ ובלי ז׳רגון.</p>
        <a class="btn accent" href="#/interested">השאירו פרטים</a>
      </div>
    </section>
  </div>`;
  loadProducts().then(list => {
    if (!$("home-cats")) return; // עברו לעמוד אחר לפני שהמוצרים נטענו
    const cats = categories(list);
    $("home-cats").innerHTML = cats.map(c => `<li><a href="#/catalog?cat=${encodeURIComponent(c)}">
      <img src="${imageFor("", c)}" alt="" width="400" height="300" loading="lazy">${esc(c)}
      <span class="n">${list.filter(p => p.Category === c).length} מוצרים</span></a></li>`).join("");
    $("home-feat").innerHTML = list.filter(p => p.InStock).slice(0, 4).map(card).join("") || `<li class="empty">בקרוב יגיעו מוצרים.</li>`;
  }).catch(e => { if ($("home-cats")) { $("home-cats").innerHTML = ""; $("home-feat").outerHTML = loadError(e.message); } })
    .finally(() => { $("home-cats") && $("home-cats").removeAttribute("aria-busy"); $("home-feat") && $("home-feat").removeAttribute("aria-busy"); });
  return "הבית";
};

VIEWS.catalog = (main, params) => {
  const state = { q: params.get("q") || "", cat: params.get("cat") || "", max: "" };
  main.innerHTML = `
  <div class="wrap">
    <p class="crumbs"><a href="#/">הבית</a> / <span id="crumb">כל המוצרים</span></p>
    <h1 id="h1">${esc(state.cat || "כל המוצרים")}</h1>
    <div class="layout">
      <aside class="filters" aria-labelledby="h-filter">
        <h2 id="h-filter" class="sr-only">סינון</h2>
        <div class="field"><label for="f-q">חיפוש</label><input class="in" type="search" id="f-q" maxlength="60" value="${esc(state.q)}"></div>
        <fieldset><legend>קטגוריה</legend><div class="chips" id="f-cats"></div></fieldset>
        <div class="field"><label for="f-max">מחיר</label>
          <select id="f-max"><option value="">כל המחירים</option><option value="300">עד 300 ₪</option><option value="500">עד 500 ₪</option>
            <option value="1000">עד 1,000 ₪</option><option value="2000">עד 2,000 ₪</option><option value="5000">עד 5,000 ₪</option></select></div>
        <button class="btn" type="button" id="f-reset">ניקוי הסינון</button>
      </aside>
      <div>
        <div class="results-bar"><p id="count" aria-live="polite">טוענים מוצרים…</p></div>
        <ul class="grid" id="results" aria-busy="true">${skeletons(8)}</ul>
      </div>
    </div>
  </div>`;
  const draw = () => {
    if (!products) return;
    const q = state.q.trim().toLowerCase();
    const list = products.filter(p => (!state.cat || p.Category === state.cat) && (!state.max || p.Price <= Number(state.max)) &&
      (!q || (p.Name + " " + p.Category + " " + p.Description).toLowerCase().includes(q)));
    $("results").innerHTML = list.map(card).join("") ||
      `<li class="empty"><p>לא מצאנו כלום. אולי נסו מילה אחרת? 🔍</p><button class="btn" type="button" data-clear>ניקוי הסינון</button></li>`;
    $("count").textContent = list.length === 1 ? "מוצר אחד" : `${list.length} מוצרים`;
    $("h1").textContent = state.cat || "כל המוצרים"; $("crumb").textContent = state.cat || "כל המוצרים";
    $("f-cats").querySelectorAll(".chip").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cat === state.cat)));
    const qs = new URLSearchParams(); if (state.cat) qs.set("cat", state.cat); if (state.q) qs.set("q", state.q);
    history.replaceState(null, "", location.search + "#/catalog" + (qs.toString() ? "?" + qs : ""));
    document.title = (state.cat || "כל המוצרים") + " · איי.איי אלקטרוניקה";
  };
  const reset = () => { state.q = ""; state.cat = ""; state.max = ""; $("f-q").value = ""; $("f-max").value = ""; draw(); };
  $("f-q").addEventListener("input", e => { state.q = e.target.value; draw(); });
  $("f-max").addEventListener("change", e => { state.max = e.target.value; draw(); });
  $("f-reset").addEventListener("click", reset);
  $("results").addEventListener("click", e => { if (e.target.closest("[data-clear]")) { reset(); $("f-q").focus(); } });
  $("f-cats").addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    state.cat = b.dataset.cat === state.cat ? "" : b.dataset.cat; draw();
  });
  loadProducts().then(list => {
    if (!$("f-cats")) return; // עברו לעמוד אחר לפני שהמוצרים נטענו
    $("f-cats").innerHTML = ["", ...categories(list)].map(c =>
      `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="false">${esc(c || "הכול")}</button>`).join("");
    draw();
  }).catch(e => { if ($("results")) { $("count").textContent = ""; $("results").outerHTML = loadError(e.message); } })
    .finally(() => $("results") && $("results").removeAttribute("aria-busy"));
  return state.cat || "כל המוצרים";
};

function leadForm(main, params, contact) {
  const wanted = params.get("product") || "";
  main.innerHTML = `
  <div class="wrap">
    <p class="crumbs"><a href="#/">הבית</a> / ${contact ? "צור קשר" : "אני מעוניין/ת"}</p>
    <h1 id="h1">${contact ? "צור קשר" : "אני מעוניין/ת"}</h1>
    <p class="lead">${contact ? "שאלה, התלבטות או הצעה לעסק? השאירו פרטים ונחזור אליכם במייל." :
      "ספרו לנו מה מעניין אתכם. נחזור במייל עם כל הפרטים, בלי לחץ."}</p>
    <div class="form-wrap">
      <div class="panel" id="form-panel">
        <form id="lead" novalidate>
          <div class="form-error" id="form-error" role="alert"></div>
          <div class="field"><label for="name">שם מלא <span class="req" aria-hidden="true">*</span></label>
            <input type="text" id="name" name="name" autocomplete="name" maxlength="100" required aria-describedby="name-err">
            <p class="err" id="name-err" aria-live="polite"></p></div>
          <div class="field"><label for="email">אימייל <span class="req" aria-hidden="true">*</span></label>
            <input type="email" id="email" name="email" autocomplete="email" inputmode="email" dir="ltr" maxlength="120" required aria-describedby="email-err">
            <p class="err" id="email-err" aria-live="polite"></p></div>
          <div class="field"><label for="company">חברה <span class="hint">(לא חובה)</span></label>
            <input type="text" id="company" name="company" autocomplete="organization" maxlength="100" aria-describedby="company-err">
            <p class="err" id="company-err" aria-live="polite"></p></div>
          <div class="field"><label for="product">מה מעניין אתכם? <span class="req" aria-hidden="true">*</span></label>
            <select id="product" name="product" required aria-describedby="product-err"><option value="">טוענים מוצרים…</option></select>
            <p class="err" id="product-err" aria-live="polite"></p></div>
          <div class="hp" aria-hidden="true"><label for="website">אתר אינטרנט</label><input type="text" id="website" name="website" tabindex="-1" autocomplete="off"></div>
          <p class="hint">השדות המסומנים ב-<span class="req">*</span> הם חובה. נשתמש בפרטים רק כדי לחזור אליכם לגבי הפנייה. בלי ספאם, מבטיחים.</p>
          <button class="btn primary" type="submit" id="send">שליחה</button>
        </form>
      </div>
      <aside class="panel" aria-labelledby="h-next">
        <h2 id="h-next">מה קורה אחרי השליחה?</h2>
        <ol class="side-list">
          <li><span aria-hidden="true">📨</span><span>הפרטים מגיעים אלינו מיד.</span></li>
          <li><span aria-hidden="true">✍️</span><span>נשלח לכם מייל עם הצעה, בדרך כלל באותו יום עסקים.</span></li>
          <li><span aria-hidden="true">💬</span><span>בינתיים, שאלות על משלוחים, החזרות ואחריות? ${botLink("שאלו את הבוט שלנו")}.</span></li>
        </ol>
        <p>מעדיפים לדבר? <a href="tel:+97235551234">${PHONE}</a>, א׳–ה׳ 9:00–18:00.</p>
      </aside>
    </div>
  </div>`;
  const form = $("lead"), touched = new Set();
  const rules = {
    name: v => v.trim().length >= 2 ? "" : "צריך שם, לפחות 2 תווים.",
    email: v => EMAIL.test(v.trim().toLowerCase()) && v.trim().length <= 120 ? "" : "אימייל לא תקין. למשל: dana@example.com",
    company: v => v.trim().length <= 100 ? "" : "עד 100 תווים.",
    product: v => v ? "" : "בחרו מוצר, או \"ייעוץ כללי\".",
  };
  const check = (id, show) => {
    const input = $(id), msg = rules[id](input.value);
    if (show) { input.setAttribute("aria-invalid", String(!!msg)); $(id + "-err").textContent = msg; }
    return !msg;
  };
  Object.keys(rules).forEach(id => {
    $(id).addEventListener("blur", e => {
      if (e.relatedTarget === $("send")) return; // השליחה בודקת הכול; הודעה כאן הייתה מזיזה את הכפתור מתחת לאצבע
      if ($(id).value) touched.add(id); check(id, touched.has(id));
    });
    $(id).addEventListener("input", () => check(id, touched.has(id)));
    $(id).addEventListener("change", () => { touched.add(id); check(id, true); });
  });
  const fill = list => {
    const names = (list || []).map(p => p.Name);
    $("product").innerHTML = `<option value="">בחרו…</option>` + names.map(n => `<option>${esc(n)}</option>`).join("") +
      `<option>${GENERAL}</option>`;
    if (wanted && (names.includes(wanted) || wanted === GENERAL)) $("product").value = wanted;
  };
  loadProducts().then(fill).catch(() => fill([]));
  form.addEventListener("submit", async e => {
    e.preventDefault();
    Object.keys(rules).forEach(id => touched.add(id));
    const bad = Object.keys(rules).filter(id => !check(id, true));
    if (bad.length) { $("form-error").textContent = `יש ${bad.length === 1 ? "שדה אחד" : bad.length + " שדות"} לתיקון.`; $(bad[0]).focus(); return; }
    $("form-error").textContent = "";
    const payload = { name: $("name").value.trim(), email: $("email").value.trim().toLowerCase(), company: $("company").value.trim(),
                      product: $("product").value, website: $("website").value };
    const btn = $("send"); btn.disabled = true; btn.innerHTML = `<span class="spin" aria-hidden="true"></span> שולחים…`;
    $("announce").textContent = "שולחים את הטופס";
    try {
      await sendLead(payload);
      $("form-panel").innerHTML = `<div class="success"><span class="big" aria-hidden="true">🎉</span>
        <h2 id="done" tabindex="-1">תודה, ${esc(payload.name.split(" ")[0])}! קיבלנו.</h2>
        <p>נחזור אליך ל-<span dir="ltr">${esc(payload.email)}</span> עם כל הפרטים${DEMO ? " (בהדגמה: לא נשלח באמת)" : ""}.</p>
        <p>בינתיים אפשר <a href="#/catalog">להמשיך לחפור בקטלוג</a> או ${botLink("לשאול את הבוט")}.</p></div>`;
      $("done").focus();
    } catch (err) {
      $("form-error").textContent = err.message;
      btn.disabled = false; btn.textContent = "שליחה"; $("form-error").focus?.();
    }
  });
  return contact ? "צור קשר" : "אני מעוניין/ת";
}
VIEWS.interested = (main, params) => leadForm(main, params, false);
VIEWS.contact = (main, params) => leadForm(main, params, true);

async function sendLead(payload) {
  if (DEMO) { await wait(900); return; }
  const url = webhookUrl();
  if (!url) throw new Error(`הטופס עוד לא מחובר. אפשר להתקשר: ${PHONE}.`);
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
  let res;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "lead", payload }),
                             credentials: "omit", referrerPolicy: "no-referrer", signal: ctrl.signal });
  } catch (e) {
    throw new Error(e.name === "AbortError" ? "השרת לא ענה. נסו שוב בעוד רגע." : "אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.");
  } finally { clearTimeout(t); }
  if (res.status === 400) { const j = await res.json().catch(() => ({})); throw new Error(typeof j.error === "string" ? j.error : "יש שדה לא תקין."); }
  if (!res.ok) throw new Error(`משהו השתבש אצלנו. נסו שוב בעוד דקה, או התקשרו: ${PHONE}.`);
}

VIEWS.policy = main => {
  main.innerHTML = `
  <div class="wrap prose">
    <p class="crumbs"><a href="#/">הבית</a> / משלוחים והחזרות</p>
    <h1 id="h1">משלוחים, החזרות ואחריות</h1>
    <p class="lead">הגרסה הקצרה, בלי אותיות קטנות. שאלות נוספות? ${botLink("הבוט שלנו")} יודע את כל הפרטים.</p>
    <section aria-labelledby="p1"><h2 id="p1">🚚 משלוחים</h2><ul>
      <li>שליח עד הבית: 39 ₪. <strong>חינם בהזמנה מעל 499 ₪.</strong></li>
      <li>נקודת איסוף או לוקר: 25 ₪. איסוף עצמי מהחנות (הברזל 30, תל אביב): חינם.</li>
      <li>אקספרס במרכז: 69 ₪, עד יום העסקים הבא בהזמנה עד 14:00.</li>
      <li>זמני אספקה: מרכז 1–3 ימי עסקים, ערים גדולות 2–4, פריפריה 3–5, אילת 4–6.</li></ul></section>
    <section aria-labelledby="p2"><h2 id="p2">↺ החזרות</h2><ul>
      <li>בקנייה מרחוק אפשר לבטל תוך <strong>14 יום</strong> מקבלת המוצר.</li>
      <li>התחרטתם? דמי ביטול 5% או 100 ₪, הנמוך מביניהם. המוצר שלם ובאריזה המקורית.</li>
      <li>מוצר פגום: החזר מלא, החלפה או תיקון, בלי דמי ביטול. תקלה ב-48 השעות הראשונות: החלפה מיידית.</li>
      <li>ההחזר הכספי: עד 14 ימי עסקים, לאמצעי התשלום המקורי.</li>
      <li>אזרחים ותיקים, אנשים עם מוגבלות ועולים חדשים: עד 4 חודשים, אם העסקה כללה שיחה.</li>
      <li>לא מחזירים בחרטה: תוכנה שנפתחה, אוזניות In-Ear שנפתחו, כרטיסי מתנה ומוצרים בהתאמה אישית.</li></ul></section>
    <section aria-labelledby="p3"><h2 id="p3">🛡 אחריות</h2><ul>
      <li>כל המוצרים מקוריים, עם אחריות יבואן רשמי בישראל, מיום הרכישה.</li>
      <li>מחשבים ניידים, מסכים וציוד רשת: 24 חודשים. אוזניות ושעונים חכמים: 12 חודשים ומעלה.</li>
      <li>האחריות מכסה פגמי ייצור, לא נפילות, מים או גניבה.</li></ul></section>
    <p><a class="btn primary" href="#/contact">יש לי שאלה</a></p>
  </div>`;
  return "משלוחים, החזרות ואחריות";
};

VIEWS.about = main => {
  main.innerHTML = `
  <div class="wrap">
    <p class="crumbs"><a href="#/">הבית</a> / אודות</p>
    <section class="hero" aria-labelledby="h1">
      <div>
        <h1 id="h1">אנחנו איי.איי אלקטרוניקה</h1>
        <p class="lead">חנות ישראלית קטנה עם אהבה גדולה לגאדג׳טים. מוכרים ללקוחות פרטיים ולעסקים, מהחנות בתל אביב ומהאתר.</p>
        <p>אנחנו מאמינים בשלושה דברים: מוצר מקורי, מחיר הוגן, ותשובה ברורה. בגלל זה יש לנו גם בוט שעונה 24/7,
           וגם אנשים אמיתיים שעונים בטלפון. (הבוט לא נעלב כשמעדיפים את האנשים.)</p>
      </div>
      <img src="img/store.svg" alt="חזית החנות: חלון ראווה עם מחשבים, ושלט AI Electronics" width="600" height="420">
    </section>
    <section class="cards3" aria-label="מה חשוב לנו">
      <div><h2>מקורי בלבד</h2><p>רק מוצרים חדשים, מיבואנים רשמיים, עם אחריות בישראל.</p></div>
      <div><h2>בלי ז׳רגון</h2><p>"כמה ג׳יגה צריך?" היא שאלה מצוינת. נענה עליה בעברית פשוטה.</p></div>
      <div><h2>גם לעסקים</h2><p>הצעות מחיר, חשבוניות מסודרות והזמנות גדולות. <a href="#/contact">דברו איתנו</a>.</p></div>
    </section>
    <section aria-labelledby="h-visit"><h2 id="h-visit">בואו לבקר</h2>
      <p>רחוב הברזל 30, תל אביב. א׳–ה׳ 9:00–18:00, ו׳ וערבי חג 9:00–13:00. בשבת אנחנו נחים, והבוט ממשיך לעבוד.</p></section>
  </div>`;
  return "אודות";
};

VIEWS.accessibility = main => {
  main.innerHTML = `
  <div class="wrap prose">
    <p class="crumbs"><a href="#/">הבית</a> / הצהרת נגישות</p>
    <h1 id="h1">הצהרת נגישות</h1>
    <p>איי.איי אלקטרוניקה רואה חשיבות בהנגשת האתר לכל המשתמשים, כולל אנשים עם מוגבלות.
       האתר הותאם לתקן הישראלי <strong>ת״י 5568</strong> ולהנחיות <strong>WCAG 2.1 ברמה AA</strong>.</p>
    <h2>מה הונגש</h2>
    <ul>
      <li>ניווט מלא במקלדת, קישור "דילוג לתוכן" ומיקוד גלוי.</li>
      <li>מבנה כותרות ואזורים (landmarks) תקין, וטקסט חלופי לכל תמונה.</li>
      <li>ניגודיות צבעים ברמת AA לכל הטקסט, ומצב ניגודיות גבוהה.</li>
      <li>תוויות לכל שדה, הודעות שגיאה בזמן ההקלדה, והכרזה על שינויים לקוראי מסך.</li>
      <li>הגדלת טקסט עד 140%, גופן קריא, הדגשת קישורים ועצירת אנימציות. כיבוד הגדרת "הפחתת תנועה" של המכשיר.</li>
      <li>תצוגה מותאמת לטלפון, לטאבלט ולמחשב, בלי גלילה לרוחב, ואזורי לחיצה של 44 פיקסלים לפחות.</li>
    </ul>
    <h2>סרגל נגישות</h2>
    <p>סרגל הנגישות קבוע בפינה הימנית התחתונה. במצב ההדגמה מוצג סרגל Userway. באתר עצמו מוצג סרגל מובנה,
       כדי לא לטעון קוד חיצוני.</p>
    <h2>מגבלות ידועות</h2>
    <p>האיורים באתר הם המחשה ולא צילום של המוצר. אם נתקלתם ברכיב לא נגיש, נשמח לשמוע.</p>
    <h2>רכז/ת הנגישות</h2>
    <ul>
      <li>שם: [שם רכז/ת הנגישות]</li>
      <li>טלפון: [טלפון]</li>
      <li>דוא״ל: [כתובת דוא״ל]</li>
    </ul>
    <p>ההצהרה עודכנה: [תאריך עדכון]</p>
  </div>`;
  return "הצהרת נגישות";
};

const notFound = main => {
  main.innerHTML = `<div class="wrap"><div class="notice"><h1 id="h1">אופס, העמוד הזה לא קיים</h1>
    <p>אולי הוא יצא להפסקת קפה. ☕</p><a class="btn primary" href="#/">לדף הבית</a></div></div>`;
  return "העמוד לא נמצא";
};

/* ---------- ניתוב ---------- */
let first = true;
function route() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [path, qs] = hash.split("?");
  const main = $("main");
  const title = (VIEWS[path] || notFound)(main, new URLSearchParams(qs || ""));
  document.title = title + " · איי.איי אלקטרוניקה";
  $("nav").querySelectorAll("a").forEach(a => {
    const target = a.getAttribute("href").replace(/^#\/?/, "");
    if (target === path) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  if (!first) { window.scrollTo(0, 0); const h = main.querySelector("h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  first = false;
}
window.addEventListener("hashchange", route);
document.addEventListener("click", e => {
  if (e.target.closest("[data-retry]")) { loadProducts(true); route(); }
});
$("search").addEventListener("submit", e => {
  e.preventDefault();
  const q = $("q").value.trim();
  location.hash = "#/catalog" + (q ? "?q=" + encodeURIComponent(q) : "");
  $("q").value = "";
});
document.querySelector(".skip").addEventListener("click", e => { e.preventDefault(); $("main").focus(); });

/* ---------- סרגל נגישות ---------- */
function a11yState() { try { return JSON.parse(localStorage.getItem("aierp.site.a11y") || "{}"); } catch { return {}; } }
function applyA11y(s) {
  const root = document.documentElement;
  root.style.fontSize = s.scale ? s.scale + "%" : "";
  ["contrast", "links", "still", "readable"].forEach(k => {
    root.classList.toggle("a11y-" + k, !!s[k]);
    $("a11y-panel").querySelector(`[data-a11y="${k}"]`).setAttribute("aria-pressed", String(!!s[k]));
  });
  try { localStorage.setItem("aierp.site.a11y", JSON.stringify(s)); } catch { /* דפדפן בלי אחסון: ההגדרה לא נשמרת */ }
}
function toggleA11y(open) {
  $("a11y-panel").hidden = !open; $("a11y-btn").setAttribute("aria-expanded", String(open));
  if (open) $("a11y-panel").querySelector("button").focus();
}
$("a11y-btn").addEventListener("click", () => toggleA11y($("a11y-panel").hidden));
$("a11y-panel").addEventListener("click", e => {
  const action = e.target.closest("[data-a11y]")?.dataset.a11y; if (!action) return;
  const s = a11yState();
  if (action === "bigger") s.scale = Math.min(140, (s.scale || 100) + 10);
  else if (action === "smaller") s.scale = Math.max(90, (s.scale || 100) - 10);
  else if (action === "reset") return applyA11y({});
  else if (action === "statement") return toggleA11y(false);
  else s[action] = !s[action];
  applyA11y(s);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !$("a11y-panel").hidden) { toggleA11y(false); $("a11y-btn").focus(); }
});

const UW = String(CFG.USERWAY_ACCOUNT || "");
if (DEMO && /^[A-Za-z0-9]{6,}$/.test(UW) && UW !== "USERWAY_ACCOUNT_ID") {
  // רק בהדגמה. המיקום (ימין למטה) נקבע בהגדרות החשבון ב-Userway.
  const s = document.createElement("script");
  s.src = "https://cdn.userway.org/widget.js"; s.async = true; s.dataset.account = UW; s.dataset.position = "5";
  s.onerror = () => { $("a11y-btn").hidden = false; };
  document.body.append(s);
} else {
  $("a11y-btn").hidden = false;
  applyA11y(a11yState());
}

/* ---------- התחלה ---------- */
if (DEMO) $("demo-note").hidden = false;
$("bot-foot").innerHTML = botLink();
route();
requestAnimationFrame(() => setTimeout(() => {
  const pl = $("preloader"); pl.classList.add("done"); setTimeout(() => pl.remove(), 350);
}, 250));
