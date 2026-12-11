/* SKM Menu — super admin (platform owner) */
(function () {
  "use strict";
  var store = window.SKMStore, U = store.util;
  var $ = function (id) { return document.getElementById(id); };
  var loginEl = $("login"), appEl = $("app"), viewEl = $("view"), sheet = $("sheet"), backdrop = $("backdrop"), toastEl = $("toast");
  var list = [];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg, bad) {
    toastEl.textContent = msg; toastEl.className = "toast show" + (bad ? " bad" : "");
    clearTimeout(toast._t); toast._t = setTimeout(function () { toastEl.className = "toast"; }, 2800);
  }
  function closeSheet() { sheet.classList.remove("open"); backdrop.classList.remove("open"); document.body.style.overflow = ""; setTimeout(function () { if (!sheet.classList.contains("open")) sheet.innerHTML = ""; }, 300); }
  function openSheet(html) {
    sheet.innerHTML = '<div class="sheet-handle"></div>' + html;
    sheet.classList.add("open"); backdrop.classList.add("open"); document.body.style.overflow = "hidden";
    Array.prototype.forEach.call(sheet.querySelectorAll("[data-close]"), function (b) { b.addEventListener("click", closeSheet); });
  }
  backdrop.addEventListener("click", closeSheet);

  function render() {
    var active = list.filter(function (b) { return store.util.subscriptionState(b).ok; }).length;
    viewEl.innerHTML =
      '<div class="stat-grid"><div class="stat"><b>' + list.length + "</b><span>محل</span></div>" +
      '<div class="stat"><b>' + active + "</b><span>اشتراك شغال</span></div></div>" +
      '<button class="btn block" id="newBiz" style="margin-bottom:16px">+ محل جديد</button>' +
      (list.length ? list.map(function (b) {
        var s = U.subscriptionState(b);
        var pill = b.status === "suspended" ? '<span class="pill bad">موقوف</span>'
          : s.ok ? '<span class="pill ok">شغال</span>' : '<span class="pill bad">منتهي</span>';
        var days = s.daysLeft;
        return '<div class="biz-card">' +
          '<div class="hd"><div class="nm"><b>' + esc(b.name) + "</b><span>/m/" + esc(b.slug) + "</span></div>" + pill + "</div>" +
          '<div class="meta"><span class="pill muted">' + (b.itemCount || 0) + " صنف</span>" +
            (days == null ? "" : '<span class="pill ' + (days > 5 ? "ok" : "warn") + '">باقي ' + days + " يوم</span>") +
            '<span class="pill muted">ينتهي ' + esc((b.subscription || {}).expires_at || "—") + "</span></div>" +
          '<div class="links">' +
            '<a class="btn ghost sm" href="menu.html?b=' + esc(b.slug) + '" target="_blank">المنيو</a>' +
            '<a class="btn ghost sm" href="admin.html?b=' + esc(b.slug) + '" target="_blank">لوحة المحل</a>' +
            '<button class="btn subtle sm" data-edit="' + esc(b.id) + '">الاشتراك</button>' +
            '<button class="btn ' + (b.status === "suspended" ? "subtle" : "danger") + ' sm" data-toggle="' + esc(b.id) + '">' +
              (b.status === "suspended" ? "تشغيل" : "إيقاف") + "</button>" +
          "</div></div>";
      }).join("") : '<div class="empty"><span class="big">🏪</span>مفيش محلات لسه</div>');

    $("newBiz").addEventListener("click", newBizForm);
    Array.prototype.forEach.call(viewEl.querySelectorAll("[data-edit]"), function (b) {
      b.addEventListener("click", function () {
        var id = this.getAttribute("data-edit");
        subForm(list.filter(function (x) { return x.id === id; })[0]);
      });
    });
    Array.prototype.forEach.call(viewEl.querySelectorAll("[data-toggle]"), function (b) {
      b.addEventListener("click", function () {
        var id = this.getAttribute("data-toggle");
        var biz = list.filter(function (x) { return x.id === id; })[0];
        var next = biz.status === "suspended" ? "active" : "suspended";
        store.setStatus(id, next).then(function () { toast(next === "suspended" ? "المحل اتوقف" : "المحل اتشغل"); reload(); });
      });
    });
  }

  function newBizForm() {
    openSheet('<div style="padding:16px 18px 0"><h2 style="font-size:1.1rem;margin-bottom:14px">محل جديد</h2>' +
      '<label class="field"><span>اسم المحل</span><input id="nName" placeholder="مثال: كافيه النور"></label>' +
      '<label class="field"><span>لينك المنيو</span><input id="nSlug" dir="ltr" placeholder="cafe-alnour"><small>حروف إنجليزي وأرقام وشرطات. لو سيبتها فاضية هتتولد من الاسم.</small></label>' +
      '<div class="row"><label class="field"><span>يوزر صاحب المحل</span><input id="nUser" value="owner"></label>' +
        '<label class="field"><span>كلمة السر</span><input id="nPass" value="1234"></label></div>' +
      '<label class="field"><span>مدة التجربة (أيام)</span><input id="nDays" type="number" min="1" max="365" value="14"></label>' +
      '<div style="display:flex;gap:10px;margin:4px 0 18px"><button class="btn" id="nSave" style="flex:1">إنشاء</button>' +
        '<button class="btn ghost" data-close="1" style="flex:1">إلغاء</button></div></div>');

    $("nName").addEventListener("input", function () {
      if (!$("nSlug").dataset.touched) $("nSlug").value = U.slugify(this.value);
    });
    $("nSlug").addEventListener("input", function () { this.dataset.touched = "1"; });
    $("nSave").addEventListener("click", function () {
      var name = $("nName").value.trim();
      if (!name) return toast("اكتب اسم المحل", true);
      store.createBusiness({
        name: name, slug: $("nSlug").value.trim() || U.slugify(name),
        username: $("nUser").value.trim() || "owner",
        password: $("nPass").value || "1234",
        trialDays: +$("nDays").value || 14
      }).then(function (b) {
        closeSheet(); toast("المحل اتضاف"); reload();
        setTimeout(function () { location.href = "admin.html?b=" + b.slug; }, 700);
      }).catch(function (e) { toast(e.message, true); });
    });
  }

  function subForm(biz) {
    var exp = (biz.subscription || {}).expires_at || U.addDays(14);
    openSheet('<div style="padding:16px 18px 0"><h2 style="font-size:1.1rem;margin-bottom:6px">اشتراك ' + esc(biz.name) + "</h2>" +
      '<p class="sub" style="color:var(--muted);font-size:.85rem;margin-bottom:14px">تاريخ الانتهاء هو اللي بيحدد المنيو شغال ولا متوقف</p>' +
      '<label class="field"><span>ينتهي في</span><input id="xDate" type="date" value="' + esc(exp) + '"></label>' +
      '<div class="row" style="margin-bottom:10px">' +
        '<button class="btn ghost sm" data-quick="7">+ أسبوع</button>' +
        '<button class="btn ghost sm" data-quick="30">+ شهر</button>' +
        '<button class="btn ghost sm" data-quick="365">+ سنة</button></div>' +
      '<label class="field"><span>نوع الاشتراك</span><select id="xPlan"><option value="trial">تجريبي</option><option value="monthly">شهري</option><option value="yearly">سنوي</option></select></label>' +
      '<div style="display:flex;gap:10px;margin:4px 0 18px"><button class="btn" id="xSave" style="flex:1">حفظ</button>' +
        '<button class="btn ghost" data-close="1" style="flex:1">إلغاء</button></div></div>');
    $("xPlan").value = (biz.subscription || {}).plan || "trial";
    Array.prototype.forEach.call(sheet.querySelectorAll("[data-quick]"), function (b) {
      b.addEventListener("click", function () { $("xDate").value = U.addDays(+this.getAttribute("data-quick")); });
    });
    $("xSave").addEventListener("click", function () {
      store.setSubscription(biz.id, $("xDate").value, $("xPlan").value).then(function () {
        closeSheet(); toast("الاشتراك اتحدث"); reload();
      }).catch(function (e) { toast(e.message, true); });
    });
  }

  function reload() {
    return store.listBusinesses().then(function (l) { list = l; render(); });
  }

  $("loginForm").onsubmit = function (e) {
    e.preventDefault();
    var fd = new FormData(this);
    store.superLogin(fd.get("username").trim(), fd.get("password")).then(function (s) {
      if (!s) return toast("بيانات غلط", true);
      loginEl.hidden = true; appEl.hidden = false; reload();
    });
  };
  $("logout").addEventListener("click", function () { store.superLogout().then(function () { location.reload(); }); });

  store.superCurrent().then(function (s) {
    if (s) { loginEl.hidden = true; appEl.hidden = false; reload(); }
    else loginEl.hidden = false;
  });
})();
