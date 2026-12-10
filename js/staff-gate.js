"use strict";

(function () {
  var link = document.getElementById("adminLink");

  function showAdmin(on) {
    if (link) link.hidden = !on;
    document.documentElement.classList.toggle("staff-ok", !!on);
    var pass = document.getElementById("passBox");
    var g = document.getElementById("googleGate");
    if (pass && g) {
      if (on) {
        g.hidden = true;
        pass.hidden = false;
      }
    }
  }

  function loadGis(cb) {
    if (window.google && google.accounts && google.accounts.id) return cb();
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = cb;
    document.head.appendChild(s);
  }

  function startGoogle(clientId) {
    loadGis(function () {
      google.accounts.id.initialize({
        client_id: clientId,
        auto_select: true,
        cancel_on_tap_outside: true,
        callback: function (res) {
          fetch("/api/google", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: res.credential })
          }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
            .then(function (x) {
              if (x.ok) showAdmin(true);
            });
        }
      });
      google.accounts.id.prompt();
      var slot = document.getElementById("gbtn");
      if (slot) {
        google.accounts.id.renderButton(slot, {
          theme: "filled_black",
          size: "large",
          type: "standard",
          text: "continue_with",
          shape: "pill"
        });
      }
    });
  }

  fetch("/api/config", { credentials: "same-origin" })
    .then(function (r) { return r.json(); })
    .then(function (conf) {
      return fetch("/api/gate", { credentials: "same-origin" })
        .then(function (r) { return r.json(); })
        .then(function (g) {
          if (g.ok) {
            showAdmin(true);
            return;
          }
          showAdmin(false);
          if (conf.googleClientId) startGoogle(conf.googleClientId);
          else if (document.getElementById("passBox")) {
            document.getElementById("passBox").hidden = false;
            var gg = document.getElementById("googleGate");
            if (gg) gg.hidden = true;
          }
        });
    })
    .catch(function () {
      if (link) link.hidden = true;
    });
})();
