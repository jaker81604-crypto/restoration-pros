(function () {
  "use strict";

  document.querySelectorAll("[data-site-name]").forEach(function (el) {
    el.textContent = SITE_NAME;
  });

  document.querySelectorAll("[data-site-price]").forEach(function (el) {
    el.textContent = FEATURED_MONTHLY_PRICE;
  });

  var page = document.body.getAttribute("data-page");
  if (page === "contractors") {
    document.title = "For contractors — " + SITE_NAME;
  } else if (page === "thanks") {
    document.title = "Message received — " + SITE_NAME;
  } else   if (page === "home") {
    document.title = SITE_NAME + " — Historic home restoration contractors";
  }

  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealNodes = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealNodes.forEach(function (node) { node.classList.add("is-in"); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.16 });
    revealNodes.forEach(function (node) { observer.observe(node); });
  }
})();
