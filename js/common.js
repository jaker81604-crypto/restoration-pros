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
  } else if (page === "home") {
    document.title = SITE_NAME + " — Historic home restoration contractors";
  }
})();
