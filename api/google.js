"use strict";

const auth = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return auth.json(res, 405, { error: "Method not allowed" });
  if (!auth.googleRequired()) return auth.json(res, 400, { error: "Google staff gate is not configured." });

  try {
    const body = await auth.readBody(req);
    const cred = String(body.credential || "");
    if (!cred || cred.length > 4096) return auth.json(res, 400, { error: "Missing Google token." });

    const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(cred));
    if (!r.ok) return auth.json(res, 401, { error: "Google token was rejected." });
    const info = await r.json();
    const email = String(info.email || "").trim().toLowerCase();
    const allowed = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const audOk = String(info.aud || "") === String(process.env.GOOGLE_CLIENT_ID || "");
    const issOk = info.iss === "https://accounts.google.com" || info.iss === "accounts.google.com";
    const verified = info.email_verified === true || info.email_verified === "true";
    if (!audOk || !issOk || !verified) {
      return auth.json(res, 401, { error: "Google sign-in failed." });
    }
    if (!email || email !== allowed) {
      return auth.json(res, 403, { error: "This Google account is not staff." });
    }
    return auth.json(res, 200, { ok: true }, { "Set-Cookie": auth.gateCookie(auth.makeGate()) });
  } catch (e) {
    return auth.json(res, 400, { error: e.message || "Bad request" });
  }
};
