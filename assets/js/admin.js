/* SKM Menu — per-business admin panel */
(function () {
  "use strict";

  var store = window.SKMStore;
  var U = store.util;
  var $ = function (id) { return document.getElementById(id); };
  var loginEl = $("login"), appEl = $("app"), viewEl = $("view"), sheet = $("sheet"), backdrop = $("backdrop"), toastEl = $("toast");

  var slug = new URLSearchParams(location.search).get("b");
  var biz = null, cats = [], items = [], tab = "items", user = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { var v = Number(n || 0); return (v % 1 === 0 ? v : v.toFixed(2)) + " " + (biz.currency || "ج.م"); }
  function toast(msg, bad) {
    toastEl.textContent = msg;
    toastEl.className = "toast show" + (bad ? " bad" : "");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.className = "toast"; }, 2800);
  }
  function closeSheet() { sheet.classList.remove("open"); backdrop.classList.remove("open"); document.body.style.overflow = ""; setTimeout(function () { if (!sheet.classList.contains("open")) sheet.innerHTML = ""; }, 300); }
  function openSheet(html) {
    sheet.innerHTML = '<div class="sheet-handle"></div>' + html;
    sheet.classList.add("open"); backdrop.classList.add("open"); document.body.style.overflow = "hidden";
    Array.prototype.forEach.call(sheet.querySelectorAll("[data-close]"), function (b) { b.addEventListener("click", closeSheet); });
  }
  backdrop.addEventListener("click", closeSheet);

  function applyTheme() {
    var c = (biz && biz.colors) || {};
    if (c.primary) document.documentElement.style.setProperty("--brand", c.primary);
  }

  /* ---------------- login ---------------- */
  function showLogin() {
    loginEl.hidden = false; appEl.hidden = true;
    if (biz) $("loginBiz").textContent = biz.name + " — ادخل بيانات حسابك";
    $("loginForm").onsubmit = function (e) {
      e.preventDefault();
      var fd = new FormData(this);
      store.login(biz.id, fd.get("username").trim(), fd.get("password")).then(function (u) {
        if (!u) return toast("اسم المستخدم أو كلمة السر غلط", true);
        user = u; loginEl.hidden = true; appEl.hidden = false; boot();
      }).catch(function (err) { toast(err.message, true); });
    };
  }

  /* ---------------- shell ---------------- */
  function paintTop() {
    $("topName").textContent = biz.name;
    var sub = store.util.subscriptionState(biz);
    var txt = "skm menu / " + biz.slug;
    if (sub.daysLeft != null) txt += " · باقي " + sub.daysLeft + " يوم";
    $("topSub").textContent = txt;
    var logo = $("topLogo");
    logo.innerHTML = biz.logo ? '<img src="' + esc(biz.logo) + '" alt="">' : esc((biz.name || "S").charAt(0));
  }

  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-tab]");
    if (!b) return;
    tab = b.getAttribute("data-tab");
    Array.prototype.forEach.call($("tabs").children, function (x) { x.classList.toggle("active", x === b); });
    render();
  });
  $("logout").addEventListener("click", function () {
    store.logout(biz.id).then(function () { location.reload(); });
  });

  /* ---------------- views ---------------- */
  function render() {
    paintTop();
    var sub = U.subscriptionState(biz);
    var notice = "";
    if (sub.reason === "expired") notice = '<div class="notice bad">انتهى اشتراك المحل (' + sub.expiresAt + '). المنيو متوقف للعملاء لحد التجديد.</div>';
    else if (sub.reason === "suspended") notice = '<div class="notice bad">المحل موقوف من مدير البرنامج.</div>';
    else if (sub.daysLeft != null && sub.daysLeft <= 5) notice = '<div class="notice warn">باقي ' + sub.daysLeft + ' يوم في الاشتراك. جدّد عشان المنيو يفضل شغال.</div>';

    if (tab === "items") renderItems(notice);
    if (tab === "categories") renderCategories(notice);
    if (tab === "settings") renderSettings(notice);
    if (tab === "subscription") renderSubscription(notice);
  }

  function renderItems(notice) {
    var q = (renderItems._q || "").trim().toLowerCase();
    var list = items.filter(function (i) {
      if (!q) return true;
      return (i.name || "").toLowerCase().indexOf(q) >= 0 || (i.description || "").toLowerCase().indexOf(q) >= 0;
    });
    var byCat = {};
    cats.forEach(function (c) { byCat[c.id] = c.name; });

    viewEl.innerHTML = notice +
      '<div class="page"><h1>الأصناف</h1><p class="sub">' + items.length + ' صنف في ' + cats.length + ' أقسام</p>' +
      '<div class="search" style="margin-bottom:12px"><input id="itemQ" type="search" placeholder="دوّر على صنف…" value="' + esc(renderItems._q || "") + '"><span class="ico">🔍</span></div>' +
      '<button class="btn block" id="addItem" style="margin-bottom:14px">+ إضافة صنف</button>' +
      (list.length ? '<div class="list">' + list.map(function (i) {
        return '<div class="rowitem">' +
          (i.image ? '<img src="' + esc(i.image) + '" alt="">' : '<div class="ph">🍽️</div>') +
          '<div class="m"><b>' + esc(i.name) + '</b><span>' + esc(byCat[i.category_id] || "بدون قسم") + " · " + money(i.price) + "</span></div>" +
          '<div class="acts">' +
            '<label class="switch" title="متاح/غير متاح"><input type="checkbox" data-toggle="' + esc(i.id) + '"' + (i.available !== false ? " checked" : "") + '><span class="track"></span></label>' +
            '<button class="iconbtn" data-edit="' + esc(i.id) + '" title="تعديل">✏️</button>' +
          "</div></div>";
      }).join("") + "</div>" : '<div class="empty"><span class="big">🍽️</span>مفيش أصناف' + (q ? " بالبحث ده" : " لسه. ابدأ بإضافة صنف.") + "</div>") +
      "</div>";

    var qi = $("itemQ");
    qi.addEventListener("input", function () { renderItems._q = this.value; renderItems(notice); var n = $("itemQ"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
    $("addItem").addEventListener("click", function () { itemForm(null); });
    Array.prototype.forEach.call(viewEl.querySelectorAll("[data-edit]"), function (b) {
      b.addEventListener("click", function () {
        var id = this.getAttribute("data-edit");
        itemForm(items.filter(function (i) { return i.id === id; })[0]);
      });
    });
    Array.prototype.forEach.call(viewEl.querySelectorAll("[data-toggle]"), function (c) {
      c.addEventListener("change", function () {
        var id = this.getAttribute("data-toggle");
        store.toggleItem(biz.id, id).then(function (avail) {
          var it = items.filter(function (i) { return i.id === id; })[0];
          if (it) it.available = avail;
          toast(avail ? "الصنف ظاهر في المنيو" : "الصنف اتخفي من المنيو");
        }).catch(function (e) { toast(e.message, true); });
      });
    });
  }

  function itemForm(item) {
    var editing = !!item;
    var data = item ? JSON.parse(JSON.stringify(item)) : {
      id: "", category_id: cats.length ? cats[0].id : "", name: "", description: "",
      price: 0, sizes: [], image: "", available: true
    };
    if (!data.sizes) data.sizes = [];
    var catOpts = cats.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === data.category_id ? " selected" : "") + ">" + esc(c.name) + "</option>";
    }).join("");

    openSheet(
      '<div style="padding:16px 18px 0"><h2 style="font-size:1.1rem;margin-bottom:14px">' + (editing ? "تعديل صنف" : "صنف جديد") + "</h2>" +
      '<div class="imgpick"><div class="prev" id="imgPrev">' + (data.image ? '<img src="' + esc(data.image) + '">' : "🍽️") + "</div>" +
        '<div class="side"><button class="btn ghost sm" type="button" id="pickImg">اختار صورة</button>' +
        (data.image ? '<button class="btn danger sm" type="button" id="rmImg">شيل الصورة</button>' : "") +
        '<small>بتتحوّل تلقائي لعرض 900px وJPEG، فمش هتقل المنيو.</small></div>' +
        '<input type="file" accept="image/*" id="imgFile" hidden></div>' +
      '<label class="field"><span>اسم الصنف</span><input id="fName" value="' + esc(data.name) + '" placeholder="مثال: كشري وسط"></label>' +
      '<label class="field"><span>القسم</span><select id="fCat">' + catOpts + "</select></label>" +
      '<label class="field"><span>السعر (' + esc(biz.currency) + ')</span><input id="fPrice" type="number" inputmode="decimal" min="0" step="0.5" value="' + esc(data.price) + '"></label>' +
      '<label class="field"><span>الوصف</span><textarea id="fDesc" placeholder="مكونات الصنف أو أي تفاصيل مهمة">' + esc(data.description || "") + "</textarea></label>" +
      '<div class="field"><span>الأحجام (اختياري)</span><div class="sizes" id="sizes"></div>' +
        '<button class="btn subtle sm" type="button" id="addSize">+ حجم</button>' +
        '<small>لو الصنف ليه أكتر من حجم، ضيف كل حجم وسعره. الحجم الأول هو الافتراضي.</small></div>' +
      '<label class="rowitem" style="margin:6px 0 16px"><div class="m"><b>متاح في المنيو</b><span>اقفله لو خلص مؤقتاً</span></div>' +
        '<label class="switch"><input type="checkbox" id="fAvail"' + (data.available !== false ? " checked" : "") + '><span class="track"></span></label></label>' +
      '<div class="cta" style="display:flex;gap:10px;margin-bottom:18px">' +
        '<button class="btn" type="button" id="saveItem" style="flex:1">حفظ</button>' +
        '<button class="btn ghost" type="button" data-close="1" style="flex:1">إلغاء</button></div>' +
      (editing ? '<button class="btn danger block" type="button" id="delItem" style="margin-bottom:18px">حذف الصنف</button>' : "") +
      "</div>"
    );

    function paintSizes() {
      var box = $("sizes");
      box.innerHTML = data.sizes.map(function (s, i) {
        return '<div class="size-row"><input data-sz-label="' + i + '" placeholder="الحجم" value="' + esc(s.label || "") + '">' +
          '<input data-sz-price="' + i + '" type="number" inputmode="decimal" min="0" step="0.5" placeholder="السعر" value="' + esc(s.price != null ? s.price : "") + '">' +
          '<button class="iconbtn del" data-sz-del="' + i + '" type="button">✕</button></div>';
      }).join("");
      Array.prototype.forEach.call(box.querySelectorAll("[data-sz-label]"), function (inp) {
        inp.addEventListener("input", function () { data.sizes[+this.getAttribute("data-sz-label")].label = this.value; });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-sz-price]"), function (inp) {
        inp.addEventListener("input", function () { data.sizes[+this.getAttribute("data-sz-price")].price = this.value === "" ? null : +this.value; });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-sz-del]"), function (b) {
        b.addEventListener("click", function () { data.sizes.splice(+this.getAttribute("data-sz-del"), 1); paintSizes(); });
      });
    }
    paintSizes();
    $("addSize").addEventListener("click", function () { data.sizes.push({ label: "", price: "" }); paintSizes(); });

    $("pickImg").addEventListener("click", function () { $("imgFile").click(); });
    $("imgFile").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      store.uploadImage(f, biz.id).then(function (url) {
        data.image = url;
        $("imgPrev").innerHTML = '<img src="' + esc(url) + '">';
        toast("الصورة اتظبطت");
      }).catch(function (e) { toast(e.message, true); });
    });
    var rm = $("rmImg");
    if (rm) rm.addEventListener("click", function () {
      data.image = ""; $("imgPrev").innerHTML = "🍽️"; rm.remove();
    });

    $("saveItem").addEventListener("click", function () {
      var payload = {
        id: data.id, category_id: $("fCat").value, name: $("fName").value.trim(),
        description: $("fDesc").value.trim(), price: +$("fPrice").value || 0,
        sizes: data.sizes.filter(function (s) { return s.label || s.price; }).map(function (s) {
          return { label: s.label || "", price: s.price === "" || s.price == null ? null : +s.price };
        }),
        image: data.image, available: $("fAvail").checked
      };
      if (!payload.name) return toast("اكتب اسم الصنف", true);
      if (!payload.category_id) return toast("اختار قسم", true);
      store.saveItem(biz.id, payload).then(function () {
        closeSheet(); toast("تم الحفظ"); reload();
      }).catch(function (e) { toast(e.message, true); });
    });

    var del = $("delItem");
    if (del) del.addEventListener("click", function () {
      if (!confirm("حذف الصنف «" + data.name + "» نهائي؟")) return;
      store.deleteItem(biz.id, data.id).then(function () { closeSheet(); toast("اتحذف"); reload(); });
    });
  }

  function renderCategories(notice) {
    viewEl.innerHTML = notice +
      '<div class="page"><h1>الأقسام</h1><p class="sub">ترتيب الأقسام هو ترتيب ظهورها في المنيو</p>' +
      '<button class="btn block" id="addCat" style="margin-bottom:14px">+ إضافة قسم</button>' +
      (cats.length ? '<div class="list">' + cats.map(function (c, idx) {
        var n = items.filter(function (i) { return i.category_id === c.id; }).length;
        return '<div class="rowitem"><div class="ph">🗂️</div>' +
          '<div class="m"><b>' + esc(c.name) + '</b><span>' + n + " صنف" + (c.visible === false ? " · مخفي" : "") + "</span></div>" +
          '<div class="acts">' +
            '<button class="iconbtn" data-up="' + esc(c.id) + '"' + (idx === 0 ? " disabled" : "") + ">▲</button>" +
            '<button class="iconbtn" data-down="' + esc(c.id) + '"' + (idx === cats.length - 1 ? " disabled" : "") + ">▼</button>" +
            '<button class="iconbtn" data-cat-edit="' + esc(c.id) + '">✏️</button>' +
          "</div></div>";
      }).join("") + "</div>" : '<div class="empty"><span class="big">🗂️</span>مفيش أقسام لسه</div>') +
      "</div>";

    $("addCat").addEventListener("click", function () { catForm(null); });
    Array.prototype.forEach.call(viewEl.querySelectorAll("[data-cat-edit]"), function (b) {
      b.addEventListener("click", function () {
        var id = this.getAttribute("data-cat-edit");
        catForm(cats.filter(function (c) { return c.id === id; })[0]);
      });
    });
    Array.prototype.forEach.call(viewEl.querySelectorAll("[data-up]"), function (b) {
      b.addEventListener("click", function () { store.moveCategory(biz.id, this.getAttribute("data-up"), -1).then(reload); });
    });
    Array.prototype.forEach.call(viewEl.querySelectorAll("[data-down]"), function (b) {
      b.addEventListener("click", function () { store.moveCategory(biz.id, this.getAttribute("data-down"), 1).then(reload); });
    });
  }

  function catForm(cat) {
    var editing = !!cat;
    var name = editing ? cat.name : "";
    var visible = editing ? cat.visible !== false : true;
    openSheet('<div style="padding:16px 18px 0"><h2 style="font-size:1.1rem;margin-bottom:14px">' + (editing ? "تعديل قسم" : "قسم جديد") + "</h2>" +
      '<label class="field"><span>اسم القسم</span><input id="cName" value="' + esc(name) + '" placeholder="مثال: مشروبات ساخنة"></label>' +
      '<label class="rowitem" style="margin:6px 0 16px"><div class="m"><b>ظاهر في المنيو</b><span>اقفله تخفيه من غير ما تحذف</span></div>' +
        '<label class="switch"><input type="checkbox" id="cVis"' + (visible ? " checked" : "") + '><span class="track"></span></label></label>' +
      '<div style="display:flex;gap:10px;margin-bottom:18px">' +
        '<button class="btn" id="cSave" style="flex:1">حفظ</button><button class="btn ghost" data-close="1" style="flex:1">إلغاء</button></div>' +
      (editing ? '<button class="btn danger block" id="cDel" style="margin-bottom:18px">حذف القسم وكل أصنافه</button>' : "") + "</div>");

    $("cSave").addEventListener("click", function () {
      var v = $("cName").value.trim();
      if (!v) return toast("اكتب اسم القسم", true);
      store.saveCategory(biz.id, { id: editing ? cat.id : "", name: v, visible: $("cVis").checked })
        .then(function () { closeSheet(); toast("تم الحفظ"); reload(); })
        .catch(function (e) { toast(e.message, true); });
    });
    var d = $("cDel");
    if (d) d.addEventListener("click", function () {
      if (!confirm("حذف «" + cat.name + "» وكل الأصناف اللي جواه؟")) return;
      store.deleteCategory(biz.id, cat.id).then(function () { closeSheet(); toast("اتحذف"); reload(); });
    });
  }

  function renderSettings(notice) {
    var c = biz.colors || {};
    var presets = ["#0f766e", "#b45309", "#7c3aed", "#be123c", "#0369a1", "#166534", "#111827", "#c2410c"];
    viewEl.innerHTML = notice +
      '<div class="page"><h1>الإعدادات</h1><p class="sub">هوية المحل وشكل المنيو</p>' +
      '<div class="formcard"><h2>بيانات المحل</h2>' +
        '<div class="imgpick"><div class="prev" id="logoPrev">' + (biz.logo ? '<img src="' + esc(biz.logo) + '">' : "S") + "</div>" +
          '<div class="side"><button class="btn ghost sm" id="pickLogo" type="button">لوجو المحل</button>' +
          '<small>مربع أو دائري، هيتقص تلقائي</small></div><input type="file" accept="image/*" id="logoFile" hidden></div>' +
        '<label class="field"><span>اسم المحل</span><input id="sName" value="' + esc(biz.name) + '"></label>' +
        '<label class="field"><span>وصف قصير</span><input id="sTag" value="' + esc(biz.tagline || "") + '" placeholder="قهوة مختصة وحلويات بيتي"></label>' +
        '<div class="row"><label class="field"><span>تليفون</span><input id="sPhone" value="' + esc(biz.phone || "") + '" inputmode="tel"></label>' +
          '<label class="field"><span>واتساب</span><input id="sWa" value="' + esc(biz.whatsapp || "") + '" inputmode="tel" placeholder="2010…"></label></div>' +
        '<label class="field"><span>العنوان</span><input id="sAddr" value="' + esc(biz.address || "") + '"></label>' +
        '<div class="row"><label class="field"><span>يفتح</span><input id="sOpen" type="time" value="' + esc((biz.hours || {}).open || "09:00") + '"></label>' +
          '<label class="field"><span>يقفل</span><input id="sClose" type="time" value="' + esc((biz.hours || {}).close || "23:00") + '"></label></div>' +
        '<label class="field"><span>العملة</span><input id="sCur" value="' + esc(biz.currency || "ج.م") + '"></label>' +
      "</div>" +
      '<div class="formcard"><h2>الألوان</h2>' +
        '<div class="colors"><label class="field" style="margin:0"><span>اللون الأساسي</span><input type="color" id="sPrimary" value="' + esc(c.primary || "#0f766e") + '"></label>' +
        '<label class="field" style="margin:0"><span>لون التمييز</span><input type="color" id="sAccent" value="' + esc(c.accent || "#f59e0b") + '"></label></div>' +
        '<div class="presets" style="margin-top:12px">' + presets.map(function (p) {
          return '<button type="button" data-preset="' + p + '" style="background:' + p + '"></button>';
        }).join("") + "</div></div>" +
      '<button class="btn block" id="saveSettings">حفظ الإعدادات</button>' +
      '<p class="sub" style="text-align:center;margin-top:14px">لينك المنيو: <b dir="ltr">menu.html?b=' + esc(biz.slug) + "</b></p>" +
      "</div>";

    Array.prototype.forEach.call(viewEl.querySelectorAll("[data-preset]"), function (b) {
      b.addEventListener("click", function () {
        $("sPrimary").value = this.getAttribute("data-preset");
        document.documentElement.style.setProperty("--brand", this.getAttribute("data-preset"));
      });
    });
    $("pickLogo").addEventListener("click", function () { $("logoFile").click(); });
    $("logoFile").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      store.uploadImage(f, biz.id).then(function (url) {
        biz.logo = url; $("logoPrev").innerHTML = '<img src="' + esc(url) + '">';
      }).catch(function (e) { toast(e.message, true); });
    });
    $("saveSettings").addEventListener("click", function () {
      var patch = {
        name: $("sName").value.trim() || biz.name,
        tagline: $("sTag").value.trim(),
        phone: $("sPhone").value.trim(),
        whatsapp: $("sWa").value.replace(/[^0-9]/g, ""),
        address: $("sAddr").value.trim(),
        currency: $("sCur").value.trim() || "ج.م",
        hours: { open: $("sOpen").value, close: $("sClose").value },
        colors: { primary: $("sPrimary").value, accent: $("sAccent").value },
        logo: biz.logo || ""
      };
      store.updateBusiness(biz.id, patch).then(function () {
        toast("الإعدادات اتحفظت");
        reload();
      }).catch(function (e) { toast(e.message, true); });
    });
  }

  function renderSubscription(notice) {
    var s = U.subscriptionState(biz);
    var sub = biz.subscription || {};
    var days = s.daysLeft;
    viewEl.innerHTML = notice +
      '<div class="page"><h1>الاشتراك</h1><p class="sub">حالة اشتراك المحل في SKM Menu</p>' +
      '<div class="stat-grid">' +
        '<div class="stat"><b>' + (days == null ? "—" : days) + "</b><span>يوم باقي</span></div>" +
        '<div class="stat"><b>' + esc(sub.plan === "trial" ? "تجريبي" : (sub.plan || "—")) + "</b><span>نوع الاشتراك</span></div>" +
      "</div>" +
      '<div class="formcard"><h2>التفاصيل</h2>' +
        '<p class="sub" style="margin:0 0 8px">تاريخ البداية: <b>' + esc(sub.starts_at || "—") + "</b></p>" +
        '<p class="sub" style="margin:0 0 8px">تاريخ الانتهاء: <b>' + esc(sub.expires_at || "—") + "</b></p>" +
        '<p class="sub" style="margin:0">حالة المنيو للعملاء: <b>' + (s.ok ? "شغال" : "متوقف") + "</b></p>" +
      "</div>" +
      '<div class="notice warn">التجديد بيتعمل من مدير البرنامج (SKM SYSTEMS). في نسخة السيرفر هيتفتح من هنا بالدفع أو بكود تجديد.</div>' +
      '<a class="btn ghost block" href="menu.html?b=' + esc(biz.slug) + '" target="_blank">افتح المنيو زي ما العميل بيشوفه</a>' +
      "</div>";
  }

  /* ---------------- boot ---------------- */
  function reload() {
    return Promise.all([store.getBusinessById(biz.id), store.listCategories(biz.id), store.listItems(biz.id)])
      .then(function (r) {
        biz = r[0] || biz; cats = r[1]; items = r[2];
        applyTheme(); render();
      });
  }

  function boot() {
    applyTheme(); reload();
  }

  function start() {
    var p = slug ? store.getBusiness(slug) : store.listBusinesses().then(function (l) {
      return l.length ? store.getBusiness(l[0].slug) : null;
    });
    p.then(function (b) {
      if (!b) { loginEl.hidden = true; viewEl.innerHTML = ""; appEl.hidden = true; document.body.innerHTML = '<div class="blocked"><span class="big">🔍</span><h1>المحل غير موجود</h1><p>اتأكد من لينك لوحة التحكم.</p></div>'; return; }
      biz = b;
      return store.currentUser(b.id).then(function (u) {
        if (u) { user = u; loginEl.hidden = true; appEl.hidden = false; boot(); }
        else showLogin();
      });
    }).catch(function (e) {
      loginEl.hidden = true;
      document.body.innerHTML = '<div style="padding:40px;text-align:center">' + esc(e.message) + "</div>";
    });
  }
  start();
})();
