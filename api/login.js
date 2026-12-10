"use strict";

const auth = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return auth.json(res, 405, { error: "Method not allowed" });
  if (!auth.password()) return auth.json(res, 500, { error: "ADMIN_PASSWORD is not set on the server." });
  if (auth.googleRequired() && !auth.readGate(req)) {
    return auth.json(res, 403, { error: "Staff Google account required first." });
  }
  if (auth.locked(req)) return auth.json(res, 429, { error: "Too many attempts. Try again later." });

  try {
    const body = await auth.readBody(req);
    const pin = String(body.password || "");
    if (pin.length < 8 || pin.length > 64) {
      auth.fail(req);
      return auth.json(res, 400, { error: "Password must be 8–64 characters." });
    }
    if (!auth.timingEqual(pin, auth.password())) {
      auth.fail(req);
      return auth.json(res, 401, { error: "Wrong password." });
    }
    auth.clearFail(req);
    const token = auth.makeToken();
    return auth.json(res, 200, { ok: true }, { "Set-Cookie": auth.cookieHeader(token) });
  } catch (e) {
    return auth.json(res, 400, { error: e.message || "Bad request" });
  }
};
