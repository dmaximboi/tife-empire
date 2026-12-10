"use strict";

const auth = require("../lib/auth");
const store = require("../lib/store");

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    if (!auth.requireAdmin(req, res)) return;
    const data = await store.load();
    return auth.json(res, 200, { orders: data.orders || [] });
  }

  if (req.method === "POST") {
    try {
      const body = await auth.readBody(req);
      const name = store.clamp(body.name, 80);
      const phone = store.clamp(body.phone, 20).replace(/[^\d+]/g, "");
      const note = store.clamp(body.note, 800);
      const items = Array.isArray(body.items) ? body.items.slice(0, 40).map(function (x) {
        return {
          id: store.clamp(x.id, 24),
          name: store.clamp(x.name, 80),
          cat: store.clamp(x.cat, 40),
          qty: Math.max(1, Math.min(20, parseInt(x.qty, 10) || 1)),
          img: store.safeImg(x.img)
        };
      }).filter(function (x) { return x.name; }) : [];
      if (!name) return auth.json(res, 400, { error: "Please enter your name." });
      if (!note && !items.length) return auth.json(res, 400, { error: "Tell us what you want, or add items to your bag." });
      if (phone && phone.length < 10) return auth.json(res, 400, { error: "Enter a valid phone number." });
      const data = await store.load();
      if (!Array.isArray(data.orders)) data.orders = [];
      const order = {
        id: "ord-" + Date.now().toString(36),
        created: Date.now(),
        status: "new",
        channel: body.channel === "whatsapp" ? "whatsapp" : "online",
        name: name,
        phone: phone,
        note: note,
        items: items
      };
      data.orders.unshift(order);
      data.orders = data.orders.slice(0, 500);
      await store.save(data);
      return auth.json(res, 200, { ok: true, order: order });
    } catch (e) {
      return auth.json(res, 400, { error: e.message || "Bad request" });
    }
  }

  if (req.method === "PATCH") {
    if (!auth.requireAdmin(req, res)) return;
    try {
      const body = await auth.readBody(req);
      const ok = { new: 1, processing: 1, done: 1 };
      if (!ok[body.status]) return auth.json(res, 400, { error: "Invalid status." });
      const data = await store.load();
      (data.orders || []).forEach(function (o) {
        if (o.id === body.id) o.status = body.status;
      });
      await store.save(data);
      return auth.json(res, 200, { ok: true, orders: data.orders || [] });
    } catch (e) {
      return auth.json(res, 400, { error: e.message || "Bad request" });
    }
  }

  return auth.json(res, 405, { error: "Method not allowed" });
};
