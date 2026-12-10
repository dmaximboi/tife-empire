"use strict";

const auth = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return auth.json(res, 405, { error: "Method not allowed" });
  return auth.json(res, 200, { ok: true }, { "Set-Cookie": auth.cookieHeader("") });
};
