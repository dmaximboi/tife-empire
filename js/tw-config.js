"use strict";
window.tailwind = window.tailwind || {};
window.tailwind.config = {
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        sf: "rgb(var(--sf) / <alpha-value>)",
        sf2: "rgb(var(--sf2) / <alpha-value>)",
        tx: "rgb(var(--tx) / <alpha-value>)",
        mu: "rgb(var(--mu) / <alpha-value>)",
        gold: "rgb(var(--gold) / <alpha-value>)",
        gold2: "rgb(var(--gold2) / <alpha-value>)",
        ln: "rgb(var(--ln) / <alpha-value>)",
        og: "rgb(var(--og) / <alpha-value>)"
      },
      fontFamily: {
        serif: ["Playfair Display", "Georgia", "serif"],
        sans: ["Poppins", "system-ui", "sans-serif"]
      }
    }
  }
};
