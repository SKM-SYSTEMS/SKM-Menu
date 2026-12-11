/* SKM Menu — data layer.
   One interface, two drivers:
     LocalStore  (demo)  -> localStorage, seeded with SKM_SEED
     ApiStore    (live)  -> POST/GET to api/*.php on the PHP + MySQL build
   Screens only ever call SKMStore.* and never touch storage directly,
   so swapping the driver changes no screen code. */
(function () {
  "use strict";

  var CFG = window.SKM_CONFIG || { driver: "local", storageKey: "skm_menu_v1", apiBase: "api" };

  /* ---------- helpers ---------- */
  function uid(prefix) {
    var rnd = (window.crypto && crypto.randomUUID) ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
    return (prefix || "id") + "-" + rnd;
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function addDays(days) {
    var d = new Date(); d.setDate(d.getDate() + Number(days || 0));
    return d.toISOString().slice(0, 10);
  }
  var AR = { "ا": "a", "أ": "a", "إ": "e", "آ": "a", "ب": "b", "ت": "t", "ث": "th", "ج": "g",
    "ح": "h", "خ": "kh", "د": "d", "ذ": "z", "ر": "r", "ز": "z", "س": "s", "ش": "sh",
    "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ق": "k",
    "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "w", "ي": "y", "ى": "a",
    "ة": "a", "ء": "", "ئ": "e", "ؤ": "o", "لا": "la" };

  /* Latin-only slug: Arabic names get a simple transliteration so the menu link
     and its QR code stay readable on any device. */
  function slugify(name) {
    var s = String(name || "").trim().toLowerCase();
    s = s.replace(/\s+/g, "-");
    s = s.split("").map(function (ch) { return AR[ch] !== undefined ? AR[ch] : ch; }).join("");
    s = s.replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
    if (!s) s = "menu-" + Math.random().toString(36).slice(2, 6);
    return s.slice(0, 40);
  }

  /* ---------- LocalStore (demo driver) ---------- */
  function LocalStore() {
    this.key = CFG.storageKey;
    this._load();
  }

  LocalStore.prototype._load = function () {
    var raw = null;
    try { raw = localStorage.getItem(this.key); } catch (e) { raw = null; }
    if (!raw) {
      this.db = clone(window.SKM_SEED);
      this.db.superSession = null;
      this.db.sessions = {};
      this._save();
      return;
    }
    try {
      this.db = JSON.parse(raw);
    } catch (e) {
      this.db = clone(window.SKM_SEED);
      this.db.superSession = null;
      this.db.sessions = {};
      this._save();
    }
    if (!this.db.businesses) this.db.businesses = clone(window.SKM_SEED).businesses;
    if (!this.db.superSession) this.db.superSession = null;
    if (!this.db.sessions) this.db.sessions = {};
  };

  LocalStore.prototype._save = function () {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.db));
      return true;
    } catch (e) {
      if (e && (e.name === "QuotaExceededError" || e.code === 22)) {
        throw new Error("مساحة التخزين في المتصفح اتملت. جرّب تحذف صورة كبيرة أو تستخدم صورة أصغر.");
      }
      throw e;
    }
  };

  LocalStore.prototype.reset = function () {
    this.db = clone(window.SKM_SEED);
    this.db.superSession = null;
    this.db.sessions = {};
    this._save();
  };

  LocalStore.prototype._biz = function (id) {
    var b = this.db.businesses.filter(function (x) { return x.id === id; })[0];
    if (!b) throw new Error("المحل غير موجود");
    return b;
  };

  /* public surface ---------------------------------------------------- */
  LocalStore.prototype.listBusinesses = function () {
    return Promise.resolve(this.db.businesses.map(function (b) {
      return {
        id: b.id, slug: b.slug, name: b.name, tagline: b.tagline, logo: b.logo,
        colors: b.colors, status: b.status, subscription: b.subscription,
        itemCount: (b.items || []).length
      };
    }));
  };

  LocalStore.prototype.getBusiness = function (slug) {
    var b = this.db.businesses.filter(function (x) { return x.slug === slug; })[0];
    if (!b) return Promise.resolve(null);
    var out = clone(b);
    out.categories = (out.categories || []).slice().sort(function (a, c) { return a.sort - c.sort; });
    out.items = (out.items || []).slice().sort(function (a, c) { return (a.sort || 0) - (c.sort || 0); });
    delete out.users;
    return Promise.resolve(out);
  };

  LocalStore.prototype.getBusinessById = function (id) {
    var b = this.db.businesses.filter(function (x) { return x.id === id; })[0];
    if (!b) return Promise.resolve(null);
    var out = clone(b); delete out.users;
    return Promise.resolve(out);
  };

  LocalStore.prototype.createBusiness = function (data) {
    var slug = slugify(data.slug || data.name);
    if (!slug) throw new Error("اكتب اسم أو لينك صحيح");
    if (this.db.businesses.some(function (b) { return b.slug === slug; })) {
      throw new Error("اللينك «" + slug + "» مستخدم بالفعل، اختار غيره");
    }
    var days = Number(data.trialDays || 14);
    var biz = {
      id: uid("b"), slug: slug, name: data.name, tagline: data.tagline || "",
      phone: data.phone || "", whatsapp: data.whatsapp || "", address: data.address || "",
      currency: "ج.م", logo: "",
      colors: { primary: "#0f766e", accent: "#f59e0b" },
      hours: { open: "09:00", close: "23:00" },
      status: "active",
      subscription: { plan: "trial", starts_at: today(), expires_at: addDays(days) },
      users: [{ username: data.username || "owner", password: data.password || "1234", role: "owner" }],
      categories: [], items: []
    };
    this.db.businesses.push(biz);
    this._save();
    return Promise.resolve(clone(biz));
  };

  LocalStore.prototype.updateBusiness = function (id, patch) {
    var b = this._biz(id);
    Object.keys(patch).forEach(function (k) {
      if (k === "id" || k === "users") return;
      b[k] = patch[k];
    });
    this._save();
    return Promise.resolve(clone(b));
  };

  LocalStore.prototype.setStatus = function (id, status) {
    var b = this._biz(id); b.status = status; this._save();
    return Promise.resolve(b.status);
  };

  LocalStore.prototype.setSubscription = function (id, expiresAt, plan) {
    var b = this._biz(id);
    b.subscription = b.subscription || { plan: "trial", starts_at: today() };
    b.subscription.expires_at = expiresAt;
    if (plan) b.subscription.plan = plan;
    this._save();
    return Promise.resolve(b.subscription);
  };

  LocalStore.prototype.deleteBusiness = function (id) {
    this.db.businesses = this.db.businesses.filter(function (b) { return b.id !== id; });
    this._save();
    return Promise.resolve(true);
  };

  /* categories */
  LocalStore.prototype.listCategories = function (bid) {
    var b = this._biz(bid);
    return Promise.resolve(clone(b.categories || []).sort(function (a, c) { return a.sort - c.sort; }));
  };

  LocalStore.prototype.saveCategory = function (bid, cat) {
    var b = this._biz(bid);
    b.categories = b.categories || [];
    if (cat.id) {
      var found = b.categories.filter(function (c) { return c.id === cat.id; })[0];
      if (!found) throw new Error("القسم غير موجود");
      Object.assign(found, cat);
    } else {
      var max = b.categories.reduce(function (m, c) { return Math.max(m, c.sort || 0); }, 0);
      b.categories.push({ id: uid("c"), name: cat.name, sort: max + 1, visible: cat.visible !== false });
    }
    this._save();
    return Promise.resolve(true);
  };

  LocalStore.prototype.deleteCategory = function (bid, cid) {
    var b = this._biz(bid);
    b.categories = (b.categories || []).filter(function (c) { return c.id !== cid; });
    b.items = (b.items || []).filter(function (i) { return i.category_id !== cid; });
    this._save();
    return Promise.resolve(true);
  };

  LocalStore.prototype.moveCategory = function (bid, cid, dir) {
    var b = this._biz(bid);
    var list = (b.categories || []).slice().sort(function (a, c) { return a.sort - c.sort; });
    var i = list.findIndex(function (c) { return c.id === cid; });
    var j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return Promise.resolve(false);
    var tmp = list[i].sort; list[i].sort = list[j].sort; list[j].sort = tmp;
    b.categories = list;
    this._save();
    return Promise.resolve(true);
  };

  /* items */
  LocalStore.prototype.listItems = function (bid) {
    var b = this._biz(bid);
    return Promise.resolve(clone(b.items || []).sort(function (a, c) { return (a.sort || 0) - (c.sort || 0); }));
  };

  LocalStore.prototype.saveItem = function (bid, item) {
    var b = this._biz(bid);
    b.items = b.items || [];
    if (item.id) {
      var found = b.items.filter(function (i) { return i.id === item.id; })[0];
      if (!found) throw new Error("الصنف غير موجود");
      Object.assign(found, item);
    } else {
      var max = b.items.reduce(function (m, i) { return Math.max(m, i.sort || 0); }, 0);
      var copy = Object.assign({}, item);
      copy.id = uid("i"); copy.sort = max + 1;
      if (copy.available === undefined) copy.available = true;
      b.items.push(copy);
    }
    this._save();
    return Promise.resolve(true);
  };

  LocalStore.prototype.deleteItem = function (bid, iid) {
    var b = this._biz(bid);
    b.items = (b.items || []).filter(function (i) { return i.id !== iid; });
    this._save();
    return Promise.resolve(true);
  };

  LocalStore.prototype.toggleItem = function (bid, iid) {
    var b = this._biz(bid);
    var it = (b.items || []).filter(function (i) { return i.id === iid; })[0];
    if (!it) throw new Error("الصنف غير موجود");
    it.available = !it.available;
    this._save();
    return Promise.resolve(it.available);
  };

  /* images: demo keeps a compressed data URL in storage */
  LocalStore.prototype.uploadImage = function (file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error("اختار صورة"));
      if (!/^image\//.test(file.type)) return reject(new Error("الملف مش صورة"));
      if (file.size > 8 * 1024 * 1024) return reject(new Error("الصورة كبيرة، اختار أقل من 8 ميجا"));
      var img = new Image();
      var reader = new FileReader();
      reader.onload = function () { img.src = reader.result; };
      reader.onerror = function () { reject(new Error("مش قادر أقرأ الصورة")); };
      img.onload = function () {
        var max = 900;
        var w = img.width, h = img.height;
        if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
        else if (h >= w && h > max) { w = Math.round(w * max / h); h = max; }
        var cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function () { reject(new Error("الصورة تالفة أو صيغتها غير مدعومة")); };
      reader.readAsDataURL(file);
    });
  };

  /* auth (demo only: credentials are checked in the browser) */
  LocalStore.prototype.login = function (bid, username, password) {
    var b = this._biz(bid);
    var u = (b.users || []).filter(function (x) { return x.username === username && x.password === password; })[0];
    if (!u) return Promise.resolve(null);
    this.db.sessions[bid] = { username: u.username, at: Date.now() };
    this._save();
    return Promise.resolve({ username: u.username, role: u.role || "owner" });
  };

  LocalStore.prototype.logout = function (bid) {
    delete this.db.sessions[bid];
    this._save();
    return Promise.resolve(true);
  };

  LocalStore.prototype.currentUser = function (bid) {
    return Promise.resolve(this.db.sessions[bid] || null);
  };

  LocalStore.prototype.superLogin = function (username, password) {
    var s = this.db.superAdmin || (window.SKM_SEED && window.SKM_SEED.superAdmin);
    if (!s || username !== s.username || password !== s.password) return Promise.resolve(null);
    this.db.superSession = { username: username, at: Date.now() };
    this._save();
    return Promise.resolve(this.db.superSession);
  };

  LocalStore.prototype.superLogout = function () {
    this.db.superSession = null; this._save(); return Promise.resolve(true);
  };

  LocalStore.prototype.superCurrent = function () { return Promise.resolve(this.db.superSession); };

  /* ---------- ApiStore (PHP + MySQL build, next milestone) ---------- */
  function ApiStore() { this.base = CFG.apiBase || "api"; }

  ApiStore.prototype._call = function (path, body) {
    var url = this.base.replace(/\/$/, "") + "/" + path;
    var opts = { credentials: "same-origin", headers: { "Content-Type": "application/json" } };
    if (body === undefined) { opts.method = "GET"; }
    else { opts.method = "POST"; opts.body = JSON.stringify(body); }
    return fetch(url, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok || data.error) throw new Error(data.error || ("خطأ في الاتصال (" + r.status + ")"));
        return data;
      });
    });
  };

  ["listBusinesses", "getBusiness", "getBusinessById", "createBusiness", "updateBusiness",
   "setStatus", "setSubscription", "deleteBusiness", "listCategories", "saveCategory",
   "deleteCategory", "moveCategory", "listItems", "saveItem", "deleteItem", "toggleItem",
   "logout", "currentUser", "superLogout", "superCurrent"].forEach(function (m) {
    ApiStore.prototype[m] = function () {
      var args = Array.prototype.slice.call(arguments);
      return this._call(m, { args: args });
    };
  });

  ApiStore.prototype.login = function (bid, username, password) {
    return this._call("login", { business_id: bid, username: username, password: password });
  };
  ApiStore.prototype.superLogin = function (username, password) {
    return this._call("superLogin", { username: username, password: password });
  };
  ApiStore.prototype.uploadImage = function (file, bid) {
    var fd = new FormData();
    fd.append("image", file);
    if (bid) fd.append("business_id", bid);
    return fetch(this.base.replace(/\/$/, "") + "/upload.php", {
      method: "POST", credentials: "same-origin", body: fd
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.error) throw new Error(d.error);
      return d.url;
    });
  };

  /* ---------- subscription helpers (shared by both drivers) ---------- */
  function subscriptionState(biz) {
    if (!biz) return { ok: false, reason: "missing" };
    if (biz.status === "suspended") return { ok: false, reason: "suspended", daysLeft: 0 };
    var exp = biz.subscription && biz.subscription.expires_at;
    if (!exp) return { ok: true, reason: "no_expiry", daysLeft: null };
    var end = new Date(exp + "T23:59:59");
    var days = Math.ceil((end - new Date()) / 86400000);
    return { ok: days >= 0, reason: days >= 0 ? "active" : "expired", daysLeft: days, expiresAt: exp };
  }

  window.SKMStore = new (CFG.driver === "api" ? ApiStore : LocalStore)();
  window.SKMStore.util = { uid: uid, slugify: slugify, today: today, addDays: addDays, subscriptionState: subscriptionState };
})();
