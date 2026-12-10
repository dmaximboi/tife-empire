"use strict";

const crypto = require("crypto");
const COOKIE = "tpe_admin";
const MAX_AGE = 60 * 60 * 12;
const fails = new Map();

function secret() {
  return process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || "";
}

function password() {
  return process.env.ADMIN_PASSWORD || "";
}

function hmac(value) {
  return crypto.createHmac("sha256", secret()).update(value).digest("hex");
}

function timingEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  if (x.length !== y.length) {
    crypto.timingSafeEqual(x, x);
    return false;
  }
  return crypto.timingSafeEqual(x, y);
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  const out = {};
  raw.split(";").forEach(function (part) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function cookieHeader(token) {
  const secure = process.env.VERCEL ? "; Secure" : "";
  if (!token) {
    return COOKIE + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" + secure;
  }
  return COOKIE + "=" + encodeURIComponent(token) + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + MAX_AGE + secure;
}

function makeToken() {
  const exp = Date.now() + MAX_AGE * 1000;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = exp + "." + nonce;
  return payload + "." + hmac(payload);
}

function readSession(req) {
  const token = parseCookies(req)[COOKIE];
  if (!token || !secret()) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const payload = parts[0] + "." + parts[1];
  if (!timingEqual(parts[2], hmac(payload))) return null;
  const exp = Number(parts[0]);
  if (!exp || Date.now() > exp) return null;
  return { exp: exp };
}

function ip(req) {
  return (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "unknown";
}

function locked(req) {
  const row = fails.get(ip(req));
  return row && row.until && Date.now() < row.until;
}

function fail(req) {
  const key = ip(req);
  const row = fails.get(key) || { n: 0, until: 0 };
  row.n += 1;
  if (row.n >= 5) {
    row.until = Date.now() + 15 * 60 * 1000;
    row.n = 0;
  }
  fails.set(key, row);
  return row;
}

function clearFail(req) {
  fails.delete(ip(req));
}

function json(res, code, body, extra) {
  const headers = Object.assign({ "Content-Type": "application/json; charset=utf-8" }, extra || {});
  Object.keys(headers).forEach(function (k) {
    res.setHeader(k, headers[k]);
  });
  res.statusCode = code;
  res.end(JSON.stringify(body));
}

const GATE = "tpe_gate";
const GATE_AGE = 60 * 60 * 24 * 7;

function googleRequired() {
  return !!(process.env.ADMIN_EMAIL && process.env.GOOGLE_CLIENT_ID);
}

function gateCookie(token) {
  const secure = process.env.VERCEL ? "; Secure" : "";
  if (!token) return GATE + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" + secure;
  return GATE + "=" + encodeURIComponent(token) + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + GATE_AGE + secure;
}

function makeGate() {
  const exp = Date.now() + GATE_AGE * 1000;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = "g." + exp + "." + nonce;
  return payload + "." + hmac(payload);
}

function readGate(req) {
  const token = parseCookies(req)[GATE];
  if (!token || !secret()) return null;
  const last = token.lastIndexOf(".");
  if (last < 0) return null;
  const payload = token.slice(0, last);
  const sig = token.slice(last + 1);
  if (!timingEqual(sig, hmac(payload))) return null;
  const parts = payload.split(".");
  const exp = Number(parts[1]);
  if (!exp || Date.now() > exp) return null;
  return { exp: exp };
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let n = 0;
    req.on("data", function (c) {
      n += c.length;
      if (n > 2e6) {
        reject(new Error("Too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", function () {
      const raw = Buffer.concat(chunks).toString("utf8") || "{}";
      try { resolve(JSON.parse(raw)); }
      catch (e) { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

function requireAdmin(req, res) {
  if (!readSession(req)) {
    json(res, 401, { error: "Sign in required." });
    return false;
  }
  return true;
}

module.exports = {
  password,
  timingEqual,
  cookieHeader,
  makeToken,
  readSession,
  locked,
  fail,
  clearFail,
  json,
  readBody,
  requireAdmin,
  googleRequired,
  gateCookie,
  makeGate,
  readGate
};
