"use strict";

(function () {
  function ic(n, c) {
    return (ICONS[n] || "").replace("<svg ", '<svg class="' + c + '" ');
  }
  function hydrate(root) {
    (root || document).querySelectorAll("i[data-i]").forEach(function (e) {
      e.outerHTML = ic(e.getAttribute("data-i"), e.className);
    });
  }
  function showLogin(err) {
    document.getElementById("loginView").classList.remove("hidden");
    document.getElementById("dashView").classList.add("hidden");
    document.getElementById("logout").classList.add("hidden");
    var box = document.getElementById("loginErr");
    if (err) {
      box.textContent = err;
      box.classList.remove("hidden");
    } else box.classList.add("hidden");
  }
  function showDash() {
    document.getElementById("loginView").classList.add("hidden");
    document.getElementById("dashView").classList.remove("hidden");
    document.getElementById("logout").classList.remove("hidden");
    renderAll();
  }

  function tab(name) {
    ["orders", "products", "sections", "security"].forEach(function (t) {
      document.getElementById("tab-" + t).classList.toggle("hidden", t !== name);
    });
    document.querySelectorAll("[data-tab]").forEach(function (b) {
      var on = b.getAttribute("data-tab") === name;
      b.classList.toggle("o", !on);
    });
  }

  function fillCatSelect() {
    document.getElementById("pcat").innerHTML = TPE.catalog().cats.map(function (c) {
      return "<option>" + TPE.escapeHtml(c.n) + "</option>";
    }).join("");
  }

  var orderCache = [];

  function renderOrders() {
    TPE.orders().then(function (list) {
      orderCache = list;
      var box = document.getElementById("orderList");
      if (!list.length) {
        box.innerHTML = '<p class="text-mu">No orders yet.</p>';
        return;
      }
      box.innerHTML = list.map(function (o) {
        var items = (o.items || []).map(function (i) {
          return TPE.escapeHtml(i.name) + " × " + i.qty;
        }).join("<br>") || "Custom request";
        return '<article class="tile rounded-2xl p-4">' +
          '<div class="flex flex-wrap justify-between gap-2"><b>' + TPE.escapeHtml(o.name) + "</b>" +
          '<span class="text-xs text-gold uppercase">' + TPE.escapeHtml(o.status) + " · " + TPE.escapeHtml(o.channel) + "</span></div>" +
          '<p class="text-xs text-mu mt-1">' + TPE.escapeHtml(new Date(o.created).toLocaleString()) + " · " + TPE.escapeHtml(o.id) + "</p>" +
          (o.phone ? '<p class="text-sm mt-1">' + TPE.escapeHtml(o.phone) + "</p>" : "") +
          '<p class="text-sm mt-2">' + items + "</p>" +
          (o.note ? '<p class="note mt-2">' + TPE.escapeHtml(o.note) + "</p>" : "") +
          '<div class="flex gap-2 mt-3">' +
          '<button type="button" class="btn !py-1 !px-3 text-sm" data-st="' + TPE.escapeHtml(o.id) + '" data-s="processing">Processing</button>' +
          '<button type="button" class="btn o !py-1 !px-3 text-sm" data-st="' + TPE.escapeHtml(o.id) + '" data-s="done">Done</button></div></article>';
      }).join("");
    }).catch(function (err) {
      showLogin(err.message);
    });
  }

  function renderProducts() {
    fillCatSelect();
    document.getElementById("prodRows").innerHTML = TPE.catalog().products.map(function (p) {
      return "<tr><td><img class=\"thumb\" src=\"" + TPE.escapeHtml(TPE.safeImg(p.img)) + "\" alt=\"\"></td>" +
        "<td>" + TPE.escapeHtml(p.name) + "</td><td>" + TPE.escapeHtml(p.cat) + "</td><td>" + TPE.escapeHtml(p.tag || "—") + "</td>" +
        '<td class="whitespace-nowrap"><button type="button" class="text-gold" data-ed="' + TPE.escapeHtml(p.id) + '">Edit</button> · ' +
        '<button type="button" class="text-mu" data-del="' + TPE.escapeHtml(p.id) + '">Remove</button></td></tr>';
    }).join("");
  }

  function renderCats() {
    document.getElementById("catRows").innerHTML = TPE.catalog().cats.map(function (c) {
      return "<tr><td><img class=\"thumb\" src=\"" + TPE.escapeHtml(TPE.safeImg(c.img)) + "\" alt=\"\"></td>" +
        "<td>" + TPE.escapeHtml(c.n) + "</td><td>" + TPE.escapeHtml(c.d) + "</td>" +
        '<td class="whitespace-nowrap"><button type="button" class="text-gold" data-ced="' + TPE.escapeHtml(c.n) + '">Edit</button> · ' +
        '<button type="button" class="text-mu" data-cdel="' + TPE.escapeHtml(c.n) + '">Remove</button></td></tr>';
    }).join("");
  }

  function renderAll() {
    renderOrders();
    renderProducts();
    renderCats();
  }

  document.getElementById("loginBtn").addEventListener("click", async function () {
    var res = await TPE.login(document.getElementById("pin").value);
    if (res.ok) {
      document.getElementById("pin").value = "";
      await TPE.boot();
      showDash();
    } else showLogin(res.error);
  });
  document.getElementById("pin").addEventListener("keydown", function (e) {
    if (e.key === "Enter") document.getElementById("loginBtn").click();
  });
  document.getElementById("logout").addEventListener("click", async function () {
    await TPE.logout();
    showLogin("");
  });
  document.getElementById("tabs").addEventListener("click", function (e) {
    var t = e.target.closest("[data-tab]");
    if (t) tab(t.getAttribute("data-tab"));
  });

  document.getElementById("prodForm").addEventListener("submit", function (e) {
    e.preventDefault();
    TPE.upsertProduct({
      id: document.getElementById("pid").value || undefined,
      name: document.getElementById("pname").value,
      cat: document.getElementById("pcat").value,
      desc: document.getElementById("pdesc").value,
      price: document.getElementById("pprice").value,
      tag: document.getElementById("ptag").value,
      img: document.getElementById("pimg").value
    }).then(function () {
      document.getElementById("prodForm").reset();
      document.getElementById("pid").value = "";
      renderProducts();
    }).catch(function (err) { alert(err.message); });
  });
  document.getElementById("prodReset").addEventListener("click", function () {
    document.getElementById("prodForm").reset();
    document.getElementById("pid").value = "";
  });

  document.getElementById("catForm").addEventListener("submit", function (e) {
    e.preventDefault();
    TPE.upsertCategory({
      oldN: document.getElementById("cold").value || undefined,
      n: document.getElementById("cname").value,
      i: document.getElementById("cicon").value,
      d: document.getElementById("cdesc").value,
      img: document.getElementById("cimg").value
    }).then(function () {
      document.getElementById("catForm").reset();
      document.getElementById("cold").value = "";
      renderCats();
      fillCatSelect();
    }).catch(function (err) { alert(err.message); });
  });
  document.getElementById("catReset").addEventListener("click", function () {
    document.getElementById("catForm").reset();
    document.getElementById("cold").value = "";
  });

  document.addEventListener("click", function (e) {
    var st = e.target.closest("[data-st]");
    if (st) {
      TPE.setOrderStatus(st.getAttribute("data-st"), st.getAttribute("data-s")).then(function (list) {
        orderCache = list;
        renderOrders();
      });
    }
    var ed = e.target.closest("[data-ed]");
    if (ed) {
      var p = TPE.catalog().products.filter(function (x) { return x.id === ed.getAttribute("data-ed"); })[0];
      if (!p) return;
      document.getElementById("pid").value = p.id;
      document.getElementById("pname").value = p.name;
      document.getElementById("pcat").value = p.cat;
      document.getElementById("pdesc").value = p.desc;
      document.getElementById("pprice").value = p.price;
      document.getElementById("ptag").value = p.tag || "";
      document.getElementById("pimg").value = p.img;
      tab("products");
      window.scrollTo(0, 0);
    }
    var del = e.target.closest("[data-del]");
    if (del && confirm("Remove this product?")) {
      TPE.removeProduct(del.getAttribute("data-del")).then(renderProducts);
    }
    var ced = e.target.closest("[data-ced]");
    if (ced) {
      var c = TPE.catalog().cats.filter(function (x) { return x.n === ced.getAttribute("data-ced"); })[0];
      if (!c) return;
      document.getElementById("cold").value = c.n;
      document.getElementById("cname").value = c.n;
      document.getElementById("cicon").value = c.i;
      document.getElementById("cdesc").value = c.d;
      document.getElementById("cimg").value = c.img;
      tab("sections");
    }
    var cdel = e.target.closest("[data-cdel]");
    if (cdel && confirm("Remove this section and its products?")) {
      TPE.removeCategory(cdel.getAttribute("data-cdel")).then(function () {
        renderCats();
        renderProducts();
      });
    }
  });

  TPE.sessionOk().then(function (ok) {
    if (ok) return TPE.boot().then(showDash);
    showLogin("");
  });
  hydrate();
})();
