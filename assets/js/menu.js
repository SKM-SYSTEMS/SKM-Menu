/* SKM Menu — public menu screen */
(function () {
  "use strict";

  var root = document.getElementById("root");
  var sheet = document.getElementById("sheet");
  var backdrop = document.getElementById("backdrop");
  var toastEl = document.getElementById("toast");

  var state = { biz: null, cats: [], items: [], activeCat: "all", q: "", size: 0 };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n, cur) {
    var v = Number(n || 0);
    return (v % 1 === 0 ? v : v.toFixed(2)) + " " + (cur || "ج.م");
  }
  function toast(msg, bad) {
    toastEl.textContent = msg;
    toastEl.className = "toast show" + (bad ? " bad" : "");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.className = "toast"; }, 2600);
  }
  function openNow(hours) {
    if (!hours || !hours.open || !hours.close) return null;
    var now = new Date();
    var mins = now.getHours() * 60 + now.getMinutes();
    function p(t) { var a = String(t).split(":"); return (+a[0]) * 60 + (+a[1] || 0); }
    var o = p(hours.open), c = p(hours.close);
    if (isNaN(o) || isNaN(c)) return null;
    return c > o ? (mins >= o && mins < c) : (mins >= o || mins < c);
  }


  var ICON = {
    call: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.5 2.1L8.1 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.7 2z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.9 8.9 0 0 1-4-.9L3 21l1.9-5a8.4 8.4 0 0 1-.9-3.9 8.4 8.4 0 0 1 8.4-8.4h.5A8.4 8.4 0 0 1 21 11z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>'
  };

  function blockedScreen(kind) {
    var map = {
      suspended: { ic: "⏸️", t: "المنيو متوقف مؤقتاً", d: "تواصل مع صاحب المحل لمعرفة المزيد." },
      expired: { ic: "⌛", t: "انتهى اشتراك المنيو", d: "المنيو هيرجع يشتغل بعد تجديد الاشتراك." },
      missing: { ic: "🔍", t: "المنيو غير موجود", d: "اتأكد من اللينك أو امسح كود الـQR تاني." }
    };
    var m = map[kind] || map.missing;
    document.title = m.t;
    root.innerHTML = '<div class="blocked"><span class="big">' + m.ic + "</span><h1>" + m.t + "</h1><p>" + m.d + "</p></div>";
  }

  function applyTheme(biz) {
    var c = biz.colors || {};
    var rootEl = document.documentElement.style;
    if (c.primary) { rootEl.setProperty("--brand", c.primary); rootEl.setProperty("--brand-dark", shade(c.primary, -22)); }
    if (c.accent) rootEl.setProperty("--accent", c.accent);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && c.primary) meta.setAttribute("content", c.primary);
  }
  function shade(hex, pct) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h.split("").map(function (x) { return x + x; }).join("");
    var n = parseInt(h, 16);
    var r = Math.min(255, Math.max(0, (n >> 16) + Math.round(255 * pct / 100)));
    var g = Math.min(255, Math.max(0, ((n >> 8) & 255) + Math.round(255 * pct / 100)));
    var b = Math.min(255, Math.max(0, (n & 255) + Math.round(255 * pct / 100)));
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function visibleCats() {
    return state.cats.filter(function (c) {
      return c.visible !== false && state.items.some(function (i) { return i.category_id === c.id; });
    });
  }

  function matches(item) {
    if (state.activeCat !== "all" && item.category_id !== state.activeCat) return false;
    if (!state.q) return true;
    var q = state.q.trim().toLowerCase();
    return (item.name || "").toLowerCase().indexOf(q) >= 0 ||
           (item.description || "").toLowerCase().indexOf(q) >= 0;
  }

  function itemCard(item) {
    var cur = state.biz.currency;
    var img = item.image
      ? '<img class="item-img" src="' + esc(item.image) + '" alt="' + esc(item.name) + '" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'div\'),{className:\'item-img ph\',textContent:\'🍽️\'}))">'
      : '<div class="item-img ph">🍽️</div>';
    var sizes = (item.sizes || []).length > 1
      ? '<span class="sizes-hint">' + item.sizes.length + " أحجام</span>" : "";
    return '<button class="item' + (item.available === false ? " off" : "") + '" data-item="' + esc(item.id) + '">' +
      img +
      '<div class="item-body">' +
        "<h3>" + esc(item.name) + "</h3>" +
        (item.description ? "<p>" + esc(item.description) + "</p>" : "") +
        '<div class="item-foot">' +
          '<span class="price">' + money(item.price, cur) + "</span>" + sizes +
          (item.available === false ? '<span class="badge-off">غير متاح</span>' : "") +
        "</div>" +
      "</div></button>";
  }

  function render() {
    var biz = state.biz;
    var cats = visibleCats();
    var shown = state.items.filter(matches);
    var open = openNow(biz.hours);
    var initial = (biz.name || "S").trim().charAt(0);

    var head = '<header class="m-head"><div class="wrap">' +
      '<div class="m-logo">' + (biz.logo ? '<img src="' + esc(biz.logo) + '" alt="">' : esc(initial)) + "</div>" +
      '<div class="m-id"><h1>' + esc(biz.name) + "</h1>" +
        (biz.tagline ? "<p>" + esc(biz.tagline) + "</p>" : "") +
        '<div class="m-state">' +
          (open === null ? "" : '<span class="pill' + (open ? "" : " closed") + '">' + (open ? "● مفتوح الآن" : "● مغلق الآن") + "</span>") +
          (biz.hours && biz.hours.open ? '<span class="pill" dir="ltr">' + esc(biz.hours.open) + " - " + esc(biz.hours.close) + "</span>" : "") +
        "</div>" +
      "</div></div>" +
      (biz.phone || biz.whatsapp ?
        '<div class="wrap"><div class="m-actions">' +
          (biz.phone ? '<a href="tel:' + esc(biz.phone) + '">' + ICON.call + " اتصل</a>" : "") +
          (biz.whatsapp ? '<a href="https://wa.me/' + esc(biz.whatsapp) + '" target="_blank" rel="noopener">' + ICON.wa + " واتساب</a>" : "") +
          (biz.address ? '<a href="https://maps.google.com/?q=' + encodeURIComponent(biz.address) + '" target="_blank" rel="noopener">' + ICON.pin + " المكان</a>" : "") +
        "</div></div>" : "") +
      "</header>";

    var chips = '<div class="chips">' +
      '<button class="chip' + (state.activeCat === "all" ? " active" : "") + '" data-cat="all">الكل</button>' +
      cats.map(function (c) {
        return '<button class="chip' + (state.activeCat === c.id ? " active" : "") + '" data-cat="' + esc(c.id) + '">' + esc(c.name) + "</button>";
      }).join("") + "</div>";

    var body = "";
    if (!state.items.length) {
      body = '<div class="empty"><span class="big">🍽️</span>المنيو لسه فاضي. صاحب المحل يضيف الأصناف من لوحة التحكم.</div>';
    } else if (!shown.length) {
      body = '<div class="empty"><span class="big">🔍</span>مفيش نتائج لـ«' + esc(state.q) + '»</div>';
    } else {
      cats.forEach(function (c) {
        var list = shown.filter(function (i) { return i.category_id === c.id; });
        if (!list.length) return;
        body += '<section class="sec"><h2>' + esc(c.name) + "</h2><span>" + list.length + " صنف</span></section>" +
          '<div class="items">' + list.map(itemCard).join("") + "</div>";
      });
    }

    root.innerHTML = head +
      '<div class="wrap"><div class="search-wrap"><div class="search">' +
        '<input id="q" type="search" inputmode="search" placeholder="دوّر على صنف…" value="' + esc(state.q) + '" aria-label="بحث في المنيو">' +
        '<span class="ico">' + ICON.search + '</span></div>' + chips + "</div>" + body + "</div>" +
      '<div class="m-foot">' + (biz.address ? esc(biz.address) + "<br>" : "") +
        'مدعوم بـ <a href="index.html">SKM Menu</a></div>';

    var q = document.getElementById("q");
    q.addEventListener("input", function () { state.q = this.value; render(); var n = document.getElementById("q"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-cat]"), function (b) {
      b.addEventListener("click", function () { state.activeCat = this.getAttribute("data-cat"); render(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-item]"), function (b) {
      b.addEventListener("click", function () { openItem(this.getAttribute("data-item")); });
    });
    document.title = biz.name + " — المنيو";
  }

  function openItem(id) {
    var item = state.items.filter(function (i) { return i.id === id; })[0];
    if (!item) return;
    state.size = 0;
    var cur = state.biz.currency;
    var sizes = (item.sizes && item.sizes.length) ? item.sizes : [{ label: "الحجم", price: item.price }];

    function paint() {
      var sel = sizes[state.size] || sizes[0];
      var price = sel && sel.price != null ? sel.price : item.price;
      var wa = state.biz.whatsapp;
      var msg = "طلب من منيو " + state.biz.name + ":\n" + item.name +
        (sizes.length > 1 && sel.label ? " (" + sel.label + ")" : "") + "\nالسعر: " + money(price, cur);
      sheet.innerHTML = '<div class="sheet-handle"></div>' +
        (item.image ? '<img class="hero" src="' + esc(item.image) + '" alt="' + esc(item.name) + '">' : "") +
        '<div class="body"><h2 id="sheetTitle">' + esc(item.name) + "</h2>" +
        (item.description ? '<p class="desc">' + esc(item.description) + "</p>" : "") +
        (item.available === false ? '<div class="notice bad" style="border-radius:12px;padding:10px 12px;font-size:.84rem;font-weight:700;margin-bottom:12px">الصنف غير متاح حالياً</div>' : "") +
        (sizes.length > 1 ? '<div class="size-list">' + sizes.map(function (s, i) {
          return '<button class="size' + (i === state.size ? " active" : "") + '" data-size="' + i + '"><b>' + esc(s.label || ("حجم " + (i + 1))) + '</b><span class="p">' + money(s.price != null ? s.price : item.price, cur) + "</span></button>";
        }).join("") + "</div>" : "") +
        '<div class="cta">' +
          (wa ? '<a class="btn" href="https://wa.me/' + esc(wa) + "?text=" + encodeURIComponent(msg) + '" target="_blank" rel="noopener">اطلب على واتساب</a>' : "") +
          '<button class="btn ghost" data-close="1">رجوع</button>' +
        "</div></div>";
      Array.prototype.forEach.call(sheet.querySelectorAll("[data-size]"), function (b) {
        b.addEventListener("click", function () { state.size = +this.getAttribute("data-size"); paint(); });
      });
      var close = sheet.querySelector("[data-close]");
      if (close) close.addEventListener("click", closeSheet);
    }
    paint();
    sheet.classList.add("open");
    backdrop.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeSheet() {
    sheet.classList.remove("open");
    backdrop.classList.remove("open");
    document.body.style.overflow = "";
  }
  backdrop.addEventListener("click", closeSheet);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

  function boot() {
    var slug = new URLSearchParams(location.search).get("b");
    var store = window.SKMStore;
    (slug ? store.getBusiness(slug) : store.listBusinesses().then(function (list) {
      return list.length ? store.getBusiness(list[0].slug) : null;
    })).then(function (biz) {
      if (!biz) return blockedScreen("missing");
      var sub = store.util.subscriptionState(biz);
      if (!sub.ok) return blockedScreen(sub.reason === "suspended" ? "suspended" : "expired");
      state.biz = biz;
      state.cats = (biz.categories || []).filter(function (c) { return c.visible !== false; });
      state.items = biz.items || [];
      applyTheme(biz);
      render();
    }).catch(function (e) {
      root.innerHTML = '<div class="blocked"><span class="big">⚠️</span><h1>حصل خطأ</h1><p>' + esc(e.message) + "</p></div>";
    });
  }
  boot();
})();
