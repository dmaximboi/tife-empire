"use strict";

const auth = require("../lib/auth");
const store = require("../lib/store");

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    const data = await store.load();
    return auth.json(res, 200, {
      cats: data.cats,
      products: data.products,
      defaults: !data.cats || !data.products
    });
  }

  if (req.method !== "POST") return auth.json(res, 405, { error: "Method not allowed" });
  if (!auth.requireAdmin(req, res)) return;

  try {
    const body = await auth.readBody(req);
    const data = await store.load();
    if (!Array.isArray(data.cats)) data.cats = [];
    if (!Array.isArray(data.products)) data.products = [];
    const op = body.op;

    if (op === "seed" && Array.isArray(body.cats) && Array.isArray(body.products)) {
      if (!data.cats.length) {
        data.cats = body.cats.map(function (c) { return store.sanitizeCat(c, null); }).filter(function (c) { return c.n; });
        data.products = body.products.map(function (p) { return store.sanitizeProduct(p, null); }).filter(function (p) { return p.name; });
      }
    } else if (op === "upsertCategory") {
      const name = store.clamp(body.n, 40);
      if (!name) return auth.json(res, 400, { error: "Category name is required." });
      const i = data.cats.findIndex(function (x) { return x.n === name || (body.oldN && x.n === body.oldN); });
      const next = store.sanitizeCat(body, i >= 0 ? data.cats[i] : null);
      if (body.oldN && body.oldN !== next.n) {
        data.products.forEach(function (p) { if (p.cat === body.oldN) p.cat = next.n; });
      }
      if (i >= 0) data.cats[i] = next;
      else data.cats.push(next);
    } else if (op === "removeCategory") {
      data.cats = data.cats.filter(function (x) { return x.n !== body.n; });
      data.products = data.products.filter(function (p) { return p.cat !== body.n; });
    } else if (op === "upsertProduct") {
      const i = data.products.findIndex(function (x) { return x.id === body.id; });
      const next = store.sanitizeProduct(body, i >= 0 ? data.products[i] : null);
      if (!next.name) return auth.json(res, 400, { error: "Product name is required." });
      if (i >= 0) data.products[i] = next;
      else data.products.push(next);
    } else if (op === "removeProduct") {
      data.products = data.products.filter(function (p) { return p.id !== body.id; });
    } else {
      return auth.json(res, 400, { error: "Unknown operation." });
    }

    const backend = await store.save(data);
    return auth.json(res, 200, { ok: true, cats: data.cats, products: data.products, storage: backend });
  } catch (e) {
    return auth.json(res, 400, { error: e.message || "Bad request" });
  }
};
