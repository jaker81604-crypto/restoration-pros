(function () {
  "use strict";

  var featured = document.getElementById("get-featured");
  if (featured) {
    var href = typeof STRIPE_FEATURED_LINK === "string" && STRIPE_FEATURED_LINK
      ? STRIPE_FEATURED_LINK
      : "#";
    featured.href = href;
    if (/^https?:\/\//i.test(href)) {
      featured.target = "_blank";
      featured.rel = "noopener noreferrer";
    }
  }

  var form = document.getElementById("listing-request");
  if (!form) return;

  if (typeof CONTACT_EMAIL === "string" && CONTACT_EMAIL) {
    var simple = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(CONTACT_EMAIL);
    form.action = "https://formsubmit.co/" + (simple ? CONTACT_EMAIL : encodeURIComponent(CONTACT_EMAIL));
  }

  var next = document.getElementById("form-next");
  if (next) next.value = new URL("thanks.html", window.location.href).href;

  var subject = document.getElementById("form-subject");
  if (subject) subject.value = SITE_NAME + " listing request";
})();
