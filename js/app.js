"use strict";

(function () {
  var SPAN = ["col-span-2 row-span-2", "", "", "", "", "col-span-2"];
  var cur = "All";
  var R = [
    ["home", "Home", "home"],
    ["shop", "Shop", "squares-2x2"],
    ["order", "Order", "clipboard-document-check"],
    ["about", "About", "information-circle"],
    ["contact", "Contact", "chat-bubble-left-right"]
  ];

  function ic(n, c) {
    return (ICONS[n] || "").replace("<svg ", '<svg class="' + c + '" ');
  }
  function hydrate(root) {
    (root || document).querySelectorAll("i[data-i]").forEach(function (e) {
      e.outerHTML = ic(e.getAttribute("data-i"), e.className);
    });
  }
  function cats() { return TPE.catalog().cats; }
  function products() { return TPE.catalog().products; }
  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("on"); }, 2400);
  }

  function cartCount() {
    var n = TPE.cart().reduce(function (s, x) { return s + x.qty; }, 0);
    var b = document.getElementById("cartCount");
    b.textContent = String(n);
    b.classList.toggle("hidden", n === 0);
  }

  function renderBento() {
    var html = cats().map(function (c, k) {
      var big = k === 0;
      var img = TPE.safeImg(c.img, "");
      return '<a href="#shop" data-cat="' + TPE.escapeHtml(c.n) + '" class="tile rounded-3xl p-5 flex flex-col justify-between bento-tile ' + (SPAN[k] || "") + '">' +
        (img ? '<img src="' + TPE.escapeHtml(img) + '" alt="' + TPE.escapeHtml(c.n) + '" onerror="this.onerror=null;this.src=\'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&amp;fit=crop&amp;w=800&amp;q=80\'">' : "") +
        '<span class="shade"></span><span class="copy flex flex-col justify-between h-full">' +
        '<span class="grid place-items-center rounded-2xl bg-black/35 text-gold ' + (big ? "w-14 h-14" : "w-10 h-10") + '"><i data-i="' + TPE.escapeHtml(c.i) + '" class="' + (big ? "w-8 h-8" : "w-5 h-5") + '"></i></span>' +
        '<span><b class="font-serif ' + (big ? "text-3xl" : "text-lg") + ' block">' + TPE.escapeHtml(c.n) + "</b>" +
        (big ? '<span class="text-white/80 text-sm">' + TPE.escapeHtml(c.d) + "</span>" : "") +
        "</span></span></a>";
    }).join("");
    html += '<a href="#contact" class="tile rounded-3xl p-5 col-span-2 flex items-center justify-between gap-3"><span><b class="font-serif text-lg block">Can’t find it?</b><span class="text-mu text-sm">Ask us. We source on request.</span></span><span class="grid place-items-center w-12 h-12 rounded-full bg-gold text-og"><i data-i="arrow-right" class="w-5 h-5"></i></span></a>';
    document.getElementById("bento").innerHTML = html;
  }

  function pcard(p, cls) {
    return '<article data-p="' + TPE.escapeHtml(p.id) + '" class="tile rounded-3xl cursor-pointer group ' + (cls || "") + '">' +
      '<div class="aspect-square overflow-hidden relative"><img loading="lazy" src="' + TPE.escapeHtml(TPE.safeImg(p.img)) + '" alt="' + TPE.escapeHtml(p.name) + '" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" onerror="this.onerror=null;this.src=\'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&amp;fit=crop&amp;w=800&amp;q=80\'">' +
      (p.tag ? '<span class="absolute top-2 left-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gold text-og">' + TPE.escapeHtml(p.tag) + "</span>" : "") +
      '</div><div class="p-3"><span class="text-[10px] text-gold uppercase tracking-wider">' + TPE.escapeHtml(p.cat) + "</span>" +
      '<h3 class="font-serif font-bold text-sm sm:text-base leading-tight mt-0.5 min-h-[2.5rem]">' + TPE.escapeHtml(p.name) + "</h3>" +
      '<div class="flex items-center justify-between gap-2 mt-2"><span class="text-xs text-mu">' + TPE.escapeHtml(p.price || "Ask for price") + "</span>" +
      '<button type="button" data-add="' + TPE.escapeHtml(p.id) + '" class="grid place-items-center w-9 h-9 rounded-full bg-gold text-og" aria-label="Add ' + TPE.escapeHtml(p.name) + '"><i data-i="shopping-bag" class="w-4 h-4"></i></button></div></div></article>';
  }

  function renderFeat() {
    document.getElementById("feat").innerHTML = products().filter(function (p) { return p.tag === "Hot"; }).slice(0, 10).map(function (p) {
      return pcard(p, "w-44 shrink-0 snap-start");
    }).join("");
  }

  function renderShop() {
    var q = document.getElementById("q").value.toLowerCase();
    document.getElementById("chips").innerHTML = ["All"].concat(cats().map(function (c) { return c.n; })).map(function (n) {
      var on = n === cur;
      return '<button type="button" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-f="' + TPE.escapeHtml(n) + '" class="shop-tab' + (on ? " on" : "") + '">' + TPE.escapeHtml(n) + "</button>";
    }).join("");
    var list = products().filter(function (p) {
      return (cur === "All" || p.cat === cur) && (p.name + p.desc + p.cat).toLowerCase().indexOf(q) > -1;
    });
    document.getElementById("none").classList.toggle("hidden", list.length > 0);
    document.getElementById("shopGrid").innerHTML = list.map(function (p) { return pcard(p); }).join("");
    hydrate(document.getElementById("shopGrid"));
    hydrate(document.getElementById("chips"));
  }

  function customer() {
    return {
      name: document.getElementById("cn").value,
      phone: document.getElementById("cp").value,
      note: document.getElementById("cm").value,
      cat: document.getElementById("cc").value
    };
  }

  function contactMessage() {
    var c = customer();
    var extra = c.cat ? "Category: " + c.cat + ". " : "";
    var bag = TPE.cartItems();
    if (bag.length) return TPE.orderText({ name: c.name, phone: c.phone, note: extra + (c.note || "") });
    return "Hello Tife Preorder Empire, my name is " + (c.name.trim() || "a customer") + ". I’m interested in: " + c.cat + ". " + c.note;
  }

  function openP(id) {
    var p = products().filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    document.getElementById("mbody").innerHTML =
      '<img src="' + TPE.escapeHtml(TPE.safeImg(p.img)) + '" alt="' + TPE.escapeHtml(p.name) + '" class="w-full aspect-square object-cover">' +
      '<div class="p-6"><span class="text-xs text-gold uppercase tracking-wider">' + TPE.escapeHtml(p.cat) + "</span>" +
      '<h3 class="font-serif text-2xl font-bold mt-1">' + TPE.escapeHtml(p.name) + "</h3>" +
      '<p class="text-mu text-sm mt-2">' + TPE.escapeHtml(p.desc) + "</p>" +
      '<p class="mt-3 font-semibold">' + TPE.escapeHtml(p.price || "Ask for price") + "</p>" +
      '<div class="flex gap-2 mt-5"><button type="button" data-add="' + TPE.escapeHtml(p.id) + '" class="btn flex-1">Add to bag</button>' +
      '<a target="_blank" rel="noopener" href="' + TPE.wa("Hello Tife Preorder Empire, I want to preorder: " + p.name) + '" class="btn o flex-1">WhatsApp</a></div></div>';
    document.getElementById("modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    hydrate(document.getElementById("mbody"));
  }

  function closeP() {
    document.getElementById("modal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function renderCart() {
    var items = TPE.cartItems();
    var box = document.getElementById("cartList");
    var checkout = document.getElementById("cartCheckout");
    if (checkout) checkout.hidden = !items.length;
    if (!items.length) {
      box.innerHTML = '<div class="empty-bag"><p class="text-mu text-sm">Your bag is empty.</p><a href="#shop" class="btn mt-4" data-close-cart>Browse the shop</a></div>';
      hydrate(box);
      return;
    }
    box.innerHTML = items.map(function (x) {
      return '<div class="flex gap-3 items-center">' +
        '<img class="thumb" src="' + TPE.escapeHtml(TPE.safeImg(x.product.img)) + '" alt="">' +
        '<div class="flex-1 min-w-0"><b class="block text-sm truncate">' + TPE.escapeHtml(x.product.name) + "</b>" +
        '<span class="text-xs text-mu">' + TPE.escapeHtml(x.product.cat) + "</span></div>" +
        '<div class="flex items-center gap-1">' +
        '<button type="button" class="icon-btn" data-qty="' + TPE.escapeHtml(x.product.id) + '" data-d="-1">−</button>' +
        "<span>" + x.qty + "</span>" +
        '<button type="button" class="icon-btn" data-qty="' + TPE.escapeHtml(x.product.id) + '" data-d="1">+</button></div></div>';
    }).join("");
  }

  function openCart() {
    document.getElementById("drawer").classList.add("on");
    document.getElementById("drawer").setAttribute("aria-hidden", "false");
    renderCart();
  }
  function closeCart() {
    document.getElementById("drawer").classList.remove("on");
    document.getElementById("drawer").setAttribute("aria-hidden", "true");
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src + (src.indexOf("?") >= 0 ? "&" : "?") + "tpe=1";
    });
  }

  async function makeCollage() {
    var items = TPE.cartItems().slice(0, 6);
    if (!items.length) throw new Error("Bag is empty.");
    var canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0b0a0d";
    ctx.fillRect(0, 0, 1200, 630);
    var n = items.length;
    var cols = n <= 2 ? n : (n <= 4 ? 2 : 3);
    var rows = Math.ceil(n / cols);
    var w = 1200 / cols;
    var h = 560 / rows;
    var imgs = await Promise.all(items.map(function (x) { return loadImage(x.product.img); }));
    imgs.forEach(function (img, i) {
      var x = (i % cols) * w;
      var y = Math.floor(i / cols) * h;
      if (img) {
        var scale = Math.max(w / img.width, h / img.height);
        var sw = w / scale;
        var sh = h / scale;
        var sx = (img.width - sw) / 2;
        var sy = (img.height - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
      } else {
        ctx.fillStyle = "#1f1c25";
        ctx.fillRect(x, y, w, h);
      }
      ctx.fillStyle = "rgba(0,0,0,.45)";
      ctx.fillRect(x, y + h - 36, w, 36);
      ctx.fillStyle = "#e5b94a";
      ctx.font = "16px Poppins, sans-serif";
      ctx.fillText(items[i].product.name.slice(0, 28), x + 10, y + h - 14);
    });
    ctx.fillStyle = "#e5b94a";
    ctx.font = "bold 22px Playfair Display, serif";
    ctx.fillText("Tife Preorder Empire", 24, 610);
    return canvas;
  }

  function downloadCanvas(canvas) {
    canvas.toBlob(function (blob) {
      if (!blob) { toast("Could not build collage (image CORS)."); return; }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "tife-order-collage.png";
      a.click();
      URL.revokeObjectURL(a.href);
    }, "image/png");
  }

  var WHY = [
    ["check-badge", "Quality Products", "Carefully chosen items you can trust."],
    ["banknotes", "Affordable Prices", "Fair pricing, no hidden surprises."],
    ["shield-check", "Reliable Preorders", "Clear updates from order to delivery."]
  ];
  var STEPS = [
    ["chat-bubble-left-ellipsis", "Tell us what you want", "Add items to your bag, or send a photo or link on WhatsApp."],
    ["tag", "Get your quote", "We confirm the price and expected arrival time."],
    ["credit-card", "Pay to confirm", "Make payment as agreed so we can place your preorder."],
    ["truck", "Receive your order", "We update you on arrival and arrange delivery or pickup."]
  ];
  var FAQ = [
    ["What is a preorder?", "You request an item, we source it for you, and it’s delivered once it arrives."],
    ["How do I order many items?", "Add them to your bag, then send the bag on WhatsApp or submit online for admin."],
    ["Can I ask for something not listed?", "Yes. Tell us what you need and we’ll check if we can get it."]
  ];

  document.getElementById("why").innerHTML = WHY.map(function (w) {
    return '<div class="tile rounded-3xl p-6"><i data-i="' + w[0] + '" class="w-8 h-8 text-gold"></i><h3 class="font-serif text-xl font-bold mt-3">' + w[1] + '</h3><p class="text-mu text-sm mt-1">' + w[2] + "</p></div>";
  }).join("");
  document.getElementById("vals").innerHTML = WHY.concat([["gift", "Made for you", "Tell us what you love."]]).map(function (w, k) {
    return '<div class="tile rounded-3xl p-5 ' + (k === 1 ? "mt-6" : "") + '"><i data-i="' + w[0] + '" class="w-7 h-7 text-gold"></i><b class="block font-serif mt-2">' + w[1] + '</b><span class="text-mu text-xs">' + w[2] + "</span></div>";
  }).join("");
  document.getElementById("steps").innerHTML = STEPS.map(function (s, k) {
    return '<li class="relative flex gap-4"><span class="relative z-10 grid place-items-center w-11 h-11 shrink-0 rounded-full bg-gold text-og"><i data-i="' + s[0] + '" class="w-5 h-5"></i></span><div class="tile rounded-2xl p-4 flex-1"><span class="text-xs text-gold">STEP ' + (k + 1) + '</span><h3 class="font-serif text-lg font-bold">' + s[1] + '</h3><p class="text-mu text-sm">' + s[2] + "</p></div></li>";
  }).join("");
  document.getElementById("faq").innerHTML = FAQ.map(function (f) {
    return '<details class="tile rounded-2xl p-4"><summary class="flex items-center justify-between cursor-pointer list-none font-medium">' + f[0] + '<i data-i="chevron-down" class="chev w-5 h-5 text-gold transition"></i></summary><p class="text-mu text-sm mt-2">' + f[1] + "</p></details>";
  }).join("");

  function fillCats() {
    document.getElementById("cc").innerHTML = cats().map(function (c) {
      return "<option>" + TPE.escapeHtml(c.n) + "</option>";
    }).join("");
  }

  document.getElementById("dnav").innerHTML = R.map(function (r) {
    return '<a href="#' + r[0] + '" data-r="' + r[0] + '" class="px-4 py-2 rounded-full text-sm text-mu">' + r[1] + "</a>";
  }).join("");
  document.getElementById("bnav").innerHTML = R.map(function (r) {
    return '<a href="#' + r[0] + '" data-r="' + r[0] + '" class="flex flex-col items-center gap-0.5 py-2 text-[11px] text-mu"><i data-i="' + r[2] + '" class="w-6 h-6"></i>' + r[1] + "</a>";
  }).join("");

  function route() {
    var r = location.hash.replace("#", "");
    if (!R.some(function (x) { return x[0] === r; })) r = "home";
    R.forEach(function (x) { document.getElementById("v-" + x[0]).classList.toggle("on", x[0] === r); });
    document.querySelectorAll("[data-r]").forEach(function (a) {
      var on = a.getAttribute("data-r") === r;
      a.classList.toggle("text-gold", on);
      a.classList.toggle("text-mu", !on);
      if (a.closest("#dnav")) a.classList.toggle("bg-gold/15", on);
    });
    if (r === "shop") renderShop();
    window.scrollTo(0, 0);
  }

  document.addEventListener("click", function (e) {
    var add = e.target.closest("[data-add]");
    if (add) {
      e.preventDefault();
      e.stopPropagation();
      TPE.addToCart(add.getAttribute("data-add"), 1);
      cartCount();
      toast("Added to bag");
      return;
    }
    var a = e.target.closest("[data-p]");
    if (a && !e.target.closest("button") && !e.target.closest("a")) openP(a.getAttribute("data-p"));
    if (e.target.closest("[data-close]")) closeP();
    if (e.target.closest("[data-close-cart]")) closeCart();
    var qbtn = e.target.closest("[data-qty]");
    if (qbtn) {
      var id = qbtn.getAttribute("data-qty");
      var line = TPE.cart().filter(function (x) { return x.id === id; })[0];
      var next = (line ? line.qty : 1) + Number(qbtn.getAttribute("data-d"));
      TPE.setQty(id, next);
      cartCount();
      renderCart();
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeP(); closeCart(); } });
  document.getElementById("chips").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-f]");
    if (btn) { cur = btn.getAttribute("data-f"); renderShop(); }
  });
  document.getElementById("q").addEventListener("input", renderShop);
  document.getElementById("bento").addEventListener("click", function (e) {
    var a = e.target.closest("[data-cat]");
    if (a) cur = a.getAttribute("data-cat");
  });
  document.getElementById("cartBtn").addEventListener("click", openCart);

  document.getElementById("sendWa").addEventListener("click", function () {
    var c = customer();
    if (!c.name.trim() && !TPE.cartItems().length && !c.note.trim()) {
      toast("Add a name, a note, or items in your bag.");
      return;
    }
    try {
      if (TPE.cartItems().length) {
        TPE.submitOrder(Object.assign(c, { note: (c.cat ? c.cat + ". " : "") + c.note }), "whatsapp").catch(function () {});
      }
    } catch (err) { /* optional save */ }
    window.open(TPE.wa(contactMessage()), "_blank", "noopener");
  });

  document.getElementById("contactForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var c = customer();
    var payload = { name: c.name, phone: c.phone, note: (c.cat ? c.cat + ". " : "") + c.note };
    TPE.submitRequest(payload).then(function () {
      if (TPE.cartItems().length) TPE.clearCart();
      cartCount();
      document.getElementById("contactForm").reset();
      fillCats();
      toast("Request sent. Admin can see it on the live site.");
    }).catch(function (err) {
      toast(err.message || "Could not submit.");
    });
  });

  function bagCustomer() {
    return {
      name: document.getElementById("bagName").value || document.getElementById("cn").value,
      phone: document.getElementById("bagPhone").value || document.getElementById("cp").value,
      note: document.getElementById("bagNote").value || document.getElementById("cm").value
    };
  }

  function bindCount(id, out) {
    var el = document.getElementById(id);
    var box = document.getElementById(out);
    if (!el || !box) return;
    function go() { box.textContent = el.value.length + " / " + (el.maxLength || 800); }
    el.addEventListener("input", go);
    go();
  }
  bindCount("cm", "cmCount");
  bindCount("bagNote", "bagCount");

  document.getElementById("checkoutWa").addEventListener("click", function () {
    var c = bagCustomer();
    TPE.submitOrder(c, "whatsapp").then(function (order) {
      var url = TPE.wa(TPE.orderText(c));
      TPE.clearCart();
      cartCount();
      closeCart();
      window.open(url, "_blank", "noopener");
      toast("Order " + order.id + " saved and WhatsApp opened.");
    }).catch(function (err) { toast(err.message); });
  });

  document.getElementById("checkoutOnline").addEventListener("click", function () {
    TPE.submitOrder(bagCustomer(), "online").then(function () {
      TPE.clearCart();
      cartCount();
      closeCart();
      toast("Order submitted. Open Admin to view it.");
    }).catch(function (err) { toast(err.message); });
  });

  document.getElementById("dlCollage").addEventListener("click", function () {
    makeCollage().then(downloadCanvas).catch(function (err) { toast(err.message); });
  });

  ["hwa", "cta"].forEach(function (i) {
    document.getElementById(i).href = TPE.wa("Hello Tife Preorder Empire, I’d like to place an order.");
  });

  window.addEventListener("hashchange", route);
  TPE.boot().then(function () {
    document.getElementById("mq").innerHTML = [0, 1].map(function () {
      return cats().map(function (c) {
        return '<span class="flex items-center gap-3">' + TPE.escapeHtml(c.n) + '<i data-i="sparkles" class="w-4 h-4 text-gold"></i></span>';
      }).join("");
    }).join("");
    renderBento();
    renderFeat();
    fillCats();
    cartCount();
    hydrate();
    route();
  });
})();
