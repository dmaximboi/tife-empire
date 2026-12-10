"use strict";

const auth = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return auth.json(res, 405, { error: "Method not allowed" });
  const gated = !!auth.readGate(req);
  const admin = !!auth.readSession(req);
  return auth.json(res, 200, {
    ok: gated || admin,
    googleRequired: auth.googleRequired()
  });
};
