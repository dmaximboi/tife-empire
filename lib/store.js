"use strict";

const fs = require("fs");
const path = require("path");
const FILE = process.env.VERCEL
  ? path.join("/tmp", "tpe-store.json")
  : path.join(process.cwd(), "data", "runtime-store.json");
const KEY = "tpe_store";

function empty() {
  return { cats: null, products: null, orders: [] };
}

async function kv(cmd, args) {
  const base = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!base || !token) return null;
  const res = await fetch(base, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify([cmd].concat(args || []))
  });
  if (!res.ok) {
    const pathCmd = cmd.toLowerCase();
    const key = encodeURIComponent(args[0]);
    const url = base.replace(/\/$/, "") + "/" + pathCmd + "/" + key;
    const opt = {
      method: pathCmd === "set" ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token }
    };
    if (pathCmd === "set") opt.body = args[1];
    const r2 = await fetch(url, opt);
    if (!r2.ok) throw new Error("KV error");
    const data2 = await r2.json();
    return data2.result;
  }
  const data = await res.json();
  return data.result;
}

async function load() {
  try {
    const fromKv = await kv("GET", [KEY]);
    if (fromKv) return JSON.parse(fromKv);
  } catch (e) { /* fall through */ }
  try {
    if (fs.existsSync(FILE)) return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch (e) { /* fall through */ }
  return empty();
}

async function save(store) {
  const payload = JSON.stringify(store);
  try {
    const ok = await kv("SET", [KEY, payload]);
    if (ok != null) return "kv";
  } catch (e) { /* fall through */ }
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, payload);
    return process.env.VERCEL ? "ephemeral" : "file";
  } catch (e) {
    return "memory";
  }
}

function clamp(s, n) {
  return String(s == null ? "" : s).trim().slice(0, n);
}

function safeImg(url) {
  const u = String(url || "").trim();
  if (!u) return "";
  if (/^(javascript:|data:text)/i.test(u)) return "";
  if (/^(https:\/\/|\/|images\/)/i.test(u)) return u.slice(0, 400);
  return "";
}

function sanitizeCat(cat, prev) {
  let icon = clamp(cat.i || (prev && prev.i) || "sparkles", 40);
  if (!/^[a-z0-9-]+$/i.test(icon)) icon = "sparkles";
  return {
    n: clamp(cat.n, 40),
    i: icon,
    d: clamp(cat.d, 400),
    img: safeImg(cat.img) || (prev && prev.img) || ""
  };
}

function sanitizeProduct(p, prev) {
  let id = clamp(p.id || (prev && prev.id) || ("p" + Date.now()), 24);
  if (!/^[a-z0-9_-]+$/i.test(id)) id = "p" + Date.now();
  let tag = clamp(p.tag, 20);
  if (tag && tag !== "Hot" && tag !== "New") tag = "";
  return {
    id: id,
    name: clamp(p.name, 80),
    cat: clamp(p.cat, 40),
    desc: clamp(p.desc, 400),
    price: clamp(p.price, 40),
    tag: tag,
    img: safeImg(p.img) || (prev && prev.img) || ""
  };
}

module.exports = {
  empty,
  load,
  save,
  clamp,
  safeImg,
  sanitizeCat,
  sanitizeProduct
};
