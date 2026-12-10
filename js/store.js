"use strict";

(function (global) {
  var KEYS = { cart: "tpe_cart_v1" };
  var PHONE = "2349030944163";
  var MAX_LEN = { name: 80, desc: 400, cat: 40, price: 40, tag: 20, note: 800 };
  var IMG_OK = /^(https:\/\/[^\s]+|\/[^\s]+|images\/[^\s]+)$/i;
  var cache = { cats: [], products: [] };
  var authed = false;

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clamp(s, n) {
    return String(s == null ? "" : s).trim().slice(0, n);
  }

  function safeImg(url, fallback) {
    var u = String(url || "").trim();
    if (!u) return fallback || "";
    if (u.indexOf("javascript:") === 0 || u.indexOf("data:text") === 0) return fallback || "";
    if (IMG_OK.test(u) || u.indexOf("https://") === 0) return u;
    return fallback || "";
  }

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function defaultCatalog() {
    return {
      cats: JSON.parse(JSON.stringify(global.TPE_DEFAULT_CATS || [])),
      products: JSON.parse(JSON.stringify(global.TPE_DEFAULT_PRODUCTS || []))
    };
  }

  function applyCatalog(d) {
    if (d && Array.isArray(d.cats) && d.cats.length && Array.isArray(d.products)) {
      cache.cats = d.cats;
      cache.products = d.products;
    } else {
      var def = defaultCatalog();
      cache.cats = def.cats;
      cache.products = def.products;
    }
  }

  async function api(url, opts) {
    var res = await fetch(url, Object.assign({ credentials: "same-origin", headers: { "Content-Type": "application/json" } }, opts || {}));
    var data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function boot() {
    try {
      var d = await api("/api/catalog");
      applyCatalog(d.defaults ? null : d);
      if (d.defaults) {
        try {
          var sess = await fetch("/api/session", { credentials: "same-origin" });
          if (sess.ok) {
            await api("/api/catalog", { method: "POST", body: JSON.stringify({ op: "seed", cats: cache.cats, products: cache.products }) });
          }
        } catch (e) { /* shop still works from defaults */ }
      }
    } catch (e) {
      applyCatalog(null);
    }
    try {
      var s = await fetch("/api/session", { credentials: "same-origin" });
      authed = s.ok;
    } catch (e) {
      authed = false;
    }
    return cache;
  }

  async function login(password) {
    try {
      await api("/api/login", { method: "POST", body: JSON.stringify({ password: password }) });
      authed = true;
      return { ok: true };
    } catch (e) {
      authed = false;
      return { ok: false, error: e.message };
    }
  }

  async function logout() {
    try { await api("/api/logout", { method: "POST", body: "{}" }); } catch (e) { /* ignore */ }
    authed = false;
  }

  async function sessionOk() {
    try {
      var s = await fetch("/api/session", { credentials: "same-origin" });
      authed = s.ok;
      return s.ok;
    } catch (e) {
      authed = false;
      return false;
    }
  }

  function catalog() {
    return cache;
  }

  async function catalogOp(body) {
    var d = await api("/api/catalog", { method: "POST", body: JSON.stringify(body) });
    applyCatalog(d);
    return d;
  }

  function cart() {
    var list = read(KEYS.cart, []);
    return Array.isArray(list) ? list : [];
  }
  function setCart(list) { write(KEYS.cart, list); }

  function addToCart(id, qty) {
    var q = Math.max(1, Math.min(20, parseInt(qty, 10) || 1));
    var list = cart();
    var i = list.findIndex(function (x) { return x.id === id; });
    if (i >= 0) list[i].qty = Math.min(20, list[i].qty + q);
    else list.push({ id: id, qty: q });
    setCart(list);
    return list;
  }

  function setQty(id, qty) {
    var q = Math.max(0, Math.min(20, parseInt(qty, 10) || 0));
    var list = cart().filter(function (x) {
      if (x.id !== id) return true;
      x.qty = q;
      return q > 0;
    });
    setCart(list);
    return list;
  }

  function clearCart() { setCart([]); }

  function cartItems() {
    return cart().map(function (line) {
      var p = cache.products.filter(function (x) { return x.id === line.id; })[0];
      return p ? { product: p, qty: line.qty } : null;
    }).filter(Boolean);
  }

  function orderText(customer) {
    var items = cartItems();
    var lines = items.map(function (x, i) {
      return (i + 1) + ". " + x.product.name + " × " + x.qty + " (" + x.product.cat + ")";
    });
    var name = clamp(customer && customer.name, MAX_LEN.name) || "a customer";
    var phone = clamp(customer && customer.phone, 20);
    var note = clamp(customer && customer.note, MAX_LEN.note);
    var msg = "Hello Tife Preorder Empire, my name is " + name + ".\nI want to preorder:\n" + lines.join("\n");
    if (phone) msg += "\nMy WhatsApp: " + phone;
    if (note) msg += "\nNote: " + note;
    return msg;
  }

  function waUrl(text) {
    return "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(text);
  }

  function orderPayload(customer, channel, extraNote) {
    var items = cartItems();
    return {
      name: clamp(customer && customer.name, MAX_LEN.name),
      phone: clamp(customer && customer.phone, 20),
      note: clamp(extraNote != null ? extraNote : (customer && customer.note), MAX_LEN.note),
      channel: channel,
      items: items.map(function (x) {
        return { id: x.product.id, name: x.product.name, cat: x.product.cat, qty: x.qty, img: x.product.img };
      })
    };
  }

  async function submitOrder(customer, channel) {
    if (!cartItems().length) throw new Error("Your bag is empty.");
    var data = await api("/api/orders", { method: "POST", body: JSON.stringify(orderPayload(customer, channel)) });
    return data.order;
  }

  async function submitRequest(customer) {
    var payload = orderPayload(customer, "online");
    if (!payload.name) throw new Error("Please enter your name.");
    if (!payload.note && !payload.items.length) throw new Error("Tell us what you want, or add items to your bag.");
    var data = await api("/api/orders", { method: "POST", body: JSON.stringify(payload) });
    return data.order;
  }

  async function orders() {
    var d = await api("/api/orders");
    return d.orders || [];
  }

  async function setOrderStatus(id, status) {
    var d = await api("/api/orders", { method: "PATCH", body: JSON.stringify({ id: id, status: status }) });
    return d.orders || [];
  }

  global.TPE = {
    PHONE: PHONE,
    escapeHtml: escapeHtml,
    clamp: clamp,
    safeImg: safeImg,
    boot: boot,
    login: login,
    logout: logout,
    sessionOk: sessionOk,
    catalog: catalog,
    upsertCategory: function (cat) { return catalogOp(Object.assign({ op: "upsertCategory" }, cat)); },
    removeCategory: function (name) { return catalogOp({ op: "removeCategory", n: name }); },
    upsertProduct: function (p) { return catalogOp(Object.assign({ op: "upsertProduct" }, p)); },
    removeProduct: function (id) { return catalogOp({ op: "removeProduct", id: id }); },
    cart: cart,
    cartItems: cartItems,
    addToCart: addToCart,
    setQty: setQty,
    clearCart: clearCart,
    orderText: orderText,
    waUrl: waUrl,
    wa: waUrl,
    submitOrder: submitOrder,
    submitRequest: submitRequest,
    orders: orders,
    setOrderStatus: setOrderStatus
  };
})(window);
