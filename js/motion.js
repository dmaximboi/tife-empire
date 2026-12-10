"use strict";

(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  function tagReveals(root) {
    var nodes = (root || document).querySelectorAll(".tile, .contact-card, .contact-hero, #steps li, #why > *, #vals > *");
    nodes.forEach(function (el, i) {
      if (el.dataset.revealReady) return;
      el.classList.add("reveal");
      el.classList.add("reveal-d" + ((i % 4) + 1));
      el.dataset.revealReady = "1";
    });
  }

  tagReveals(document);
  var mo = new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeType === 1) tagReveals(n);
      });
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });
})();
