"use strict";

const auth = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return auth.json(res, 405, { error: "Method not allowed" });
  const s = auth.readSession(req);
  if (!s) return auth.json(res, 401, { ok: false });
  return auth.json(res, 200, { ok: true, exp: s.exp });
};
