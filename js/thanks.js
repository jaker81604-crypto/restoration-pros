(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search);
  if (params.get("featured") !== "1") return;

  var standard = document.getElementById("thanks-default");
  var featured = document.getElementById("thanks-featured");
  if (standard) standard.hidden = true;
  if (featured) featured.hidden = false;
  document.title = "You're Featured! — " + SITE_NAME;
})();
