(function () {
  "use strict";

  var SPECIALTIES = [
    ["windows", "Windows"],
    ["plaster", "Plaster"],
    ["masonry", "Masonry"],
    ["roofing", "Roofing"],
    ["carpentry/millwork", "Carpentry / millwork"],
    ["paint", "Paint"],
    ["general restoration", "General restoration"],
    ["other", "Other"]
  ];
  var SPECIALTY_LABELS = new Map(SPECIALTIES);

  var heading = document.getElementById("hero-heading");
  var lede = document.getElementById("hero-lede");
  var form = document.getElementById("filters");
  var qInput = document.getElementById("q");
  var citySelect = document.getElementById("city");
  var specialtySelect = document.getElementById("specialty");
  var clearButton = document.getElementById("clear-filters");
  var status = document.getElementById("status");
  var sampleNote = document.getElementById("sample-note");
  var grid = document.getElementById("listing-grid");

  var defaultHeading = heading.textContent;
  var defaultLede = lede.textContent;
  var listings = [];
  var ready = false;
  /* UTC date so every visitor sees the same featured set. */
  var today = new Date().toISOString().slice(0, 10);

  function citySlug(city) {
    return String(city || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function norm(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function specialtyLabel(value) {
    var key = String(value || "").trim().toLowerCase();
    return SPECIALTY_LABELS.get(key) || String(value || "");
  }

  /* Featured when featured is true and featured_until is blank or still today-or-later. */
  function isFeatured(listing) {
    if (!listing || listing.featured !== true) return false;
    if (listing.featured_until == null || listing.featured_until === "") return true;
    var day = String(listing.featured_until).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return true;
    return day >= today;
  }

  function safeUrl(value) {
    try {
      var url = new URL(String(value));
      if (url.protocol === "http:" || url.protocol === "https:") return url;
    } catch (err) {
      return null;
    }
    return null;
  }

  function telHref(phone) {
    var raw = String(phone || "").trim();
    if (!raw) return "";
    var keep = raw.replace(/[^\d+]/g, "");
    return keep ? "tel:" + keep : "";
  }

  function formatReviewed(iso) {
    var match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    if (!match) return "";
    var date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    }).format(date);
  }

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    qInput.value = params.get("q") || "";
    var specialty = params.get("specialty") || "";
    specialtySelect.value = SPECIALTY_LABELS.has(specialty) ? specialty : "";
    return params.get("city") || "";
  }

  function writeUrl() {
    var params = new URLSearchParams();
    var q = qInput.value.trim();
    if (q) params.set("q", q);
    if (citySelect.value) params.set("city", citySelect.value);
    if (specialtySelect.value) params.set("specialty", specialtySelect.value);
    var qs = params.toString();
    var next = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash;
    var current = window.location.pathname + window.location.search + window.location.hash;
    if (next !== current) history.replaceState(null, "", next);
  }

  function selectedCity() {
    var option = citySelect.selectedOptions[0];
    if (!option || !option.value) return null;
    return {
      slug: option.value,
      name: option.dataset.name || option.textContent,
      state: option.dataset.state || ""
    };
  }

  function applyHeadings() {
    var city = selectedCity();
    var description = document.querySelector('meta[name="description"]');
    var canonical = document.querySelector('link[rel="canonical"]');

    if (!city) {
      document.title = SITE_NAME + " — Historic home restoration contractors";
      heading.textContent = defaultHeading;
      lede.textContent = defaultLede;
      if (description && typeof SITE_DESCRIPTION === "string") {
        description.setAttribute("content", SITE_DESCRIPTION);
      }
    } else {
      document.title = city.name + " historic home restoration contractors | " + SITE_NAME;
      heading.textContent = "Restoration contractors in " + city.name;
      lede.textContent = city.state
        ? "Specialists who list " + city.name + ", " + city.state + ". Homeowners browse free."
        : "Specialists who list " + city.name + ". Homeowners browse free.";
      if (description) {
        var place = city.state ? city.name + ", " + city.state : city.name;
        description.setAttribute(
          "content",
          "Historic home restoration contractors in " + place + ". Windows, plaster, masonry, roofing, millwork, paint, and general restoration."
        );
      }
    }

    if (canonical) {
      var url = new URL(window.location.href);
      canonical.href = url.origin + url.pathname + url.search;
    }
  }

  function addCityOption(slug, name, state) {
    var option = document.createElement("option");
    option.value = slug;
    option.dataset.name = name;
    option.dataset.state = state || "";
    option.textContent = state ? name + ", " + state : name;
    citySelect.append(option);
  }

  function fillCities(pendingSlug) {
    var groups = new Map();
    listings.forEach(function (item) {
      var slug = citySlug(item.city);
      if (!slug) return;
      if (!groups.has(slug)) {
        groups.set(slug, { slug: slug, name: item.city, states: new Set() });
      }
      if (item.state) groups.get(slug).states.add(String(item.state));
    });

    Array.from(groups.values())
      .sort(function (a, b) {
        return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
      })
      .forEach(function (city) {
        var states = Array.from(city.states);
        addCityOption(city.slug, city.name, states.length === 1 ? states[0] : "");
      });

    if (pendingSlug && !groups.has(pendingSlug)) {
      var name = pendingSlug.replace(/-/g, " ").replace(/\b[a-z]/g, function (c) {
        return c.toUpperCase();
      });
      addCityOption(pendingSlug, name, "");
    }

    citySelect.value = pendingSlug || "";
  }

  function haystack(listing) {
    var specs = (listing.specialties || [])
      .map(function (item) {
        return specialtyLabel(item) + " " + item;
      })
      .join(" ");
    return norm([listing.name, listing.city, listing.state, listing.description, specs].join(" "));
  }

  function hasSpecialty(listing, key) {
    return (listing.specialties || []).some(function (item) {
      return String(item).trim().toLowerCase() === key;
    });
  }

  function visibleListings() {
    var q = norm(qInput.value.trim());
    var city = citySelect.value;
    var specialty = specialtySelect.value;
    return listings
      .filter(function (item) {
        if (city && citySlug(item.city) !== city) return false;
        if (specialty && !hasSpecialty(item, specialty)) return false;
        if (q && haystack(item).indexOf(q) === -1) return false;
        return true;
      })
      .sort(function (a, b) {
        var featuredDelta = (isFeatured(a) ? 0 : 1) - (isFeatured(b) ? 0 : 1);
        if (featuredDelta) return featuredDelta;
        var cityDelta = String(a.city).localeCompare(String(b.city), "en", { sensitivity: "base" });
        if (cityDelta) return cityDelta;
        return String(a.name).localeCompare(String(b.name), "en", { sensitivity: "base" });
      });
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function renderCard(listing) {
    var featured = isFeatured(listing);
    var card = el("article", featured ? "card featured" : "card");

    if (featured) {
      var media = el("div", "card-media");
      var photo = safeUrl(listing.photo);
      var letter = el("div", "monogram");
      letter.setAttribute("aria-hidden", "true");
      letter.textContent = String(listing.name || "?").trim().charAt(0).toUpperCase() || "?";
      media.append(letter);
      if (photo) {
        var img = document.createElement("img");
        img.className = "card-photo";
        img.src = photo.href;
        img.alt = "";
        img.decoding = "async";
        img.addEventListener("error", function () {
          img.remove();
        });
        media.append(img);
      }
      card.append(media);
    }

    var body = el("div", "card-body");
    var badges = el("div", "badges");
    if (featured) {
      var featuredBadge = el("span", "badge badge-featured");
      featuredBadge.textContent = "Featured";
      badges.append(featuredBadge);
    }
    if (listing.example === true) {
      var exampleBadge = el("span", "badge badge-example");
      exampleBadge.textContent = "Example";
      badges.append(exampleBadge);
    }
    if (badges.childNodes.length) body.append(badges);

    var title = el("h2");
    title.textContent = listing.name;
    body.append(title);

    var where = el("p", "where");
    var cityLink = document.createElement("a");
    cityLink.href = "index.html?city=" + encodeURIComponent(citySlug(listing.city));
    var place = listing.state ? listing.city + ", " + listing.state : listing.city;
    cityLink.textContent = "Serves " + place;
    where.append(cityLink);
    body.append(where);

    var specs = listing.specialties || [];
    if (specs.length) {
      var list = el("ul", "specs");
      specs.forEach(function (item) {
        var li = document.createElement("li");
        li.textContent = specialtyLabel(item);
        list.append(li);
      });
      body.append(list);
    }

    if (listing.description) {
      var desc = el("p", "desc");
      desc.textContent = listing.description;
      body.append(desc);
    }

    var reviewed = formatReviewed(listing.verified_date);
    if (reviewed) {
      var reviewedLine = el("p", "reviewed");
      reviewedLine.textContent = "Reviewed " + reviewed;
      body.append(reviewedLine);
    }

    var actions = el("div", "card-actions");
    var phoneHref = telHref(listing.phone);
    if (phoneHref) {
      var call = document.createElement("a");
      call.className = "call";
      call.href = phoneHref;
      var callLabel = el("span", "sr-only");
      callLabel.textContent = "Call ";
      call.append(callLabel);
      call.append(document.createTextNode(String(listing.phone).trim()));
      actions.append(call);
    }

    var website = safeUrl(listing.website);
    if (website) {
      var web = document.createElement("a");
      web.className = "web";
      web.href = website.href;
      web.target = "_blank";
      web.rel = "noopener noreferrer";
      web.textContent = website.hostname.replace(/^www\./i, "");
      var tab = el("span", "sr-only");
      tab.textContent = " (opens in a new tab)";
      web.append(tab);
      actions.append(web);
    }

    if (actions.childNodes.length) body.append(actions);
    card.append(body);
    return card;
  }

  function renderSpot(city) {
    var card = el("article", "card spot");
    var body = el("div", "card-body");
    var badges = el("div", "badges");
    var badge = el("span", "badge badge-featured");
    badge.textContent = "Featured";
    badges.append(badge);
    body.append(badges);

    var title = el("p", "spot-title");
    title.textContent = city
      ? "Featured spots available for " + city.name + " contractors"
      : "Featured spots available for contractors";
    body.append(title);

    var note = el("p", "spot-note");
    note.textContent = city
      ? "A Featured listing is shown first in " + city.name + ", on a larger card."
      : "A Featured listing is shown first in its city, on a larger card.";
    body.append(note);

    var link = document.createElement("a");
    link.className = "spot-link";
    link.href = "contractors.html";
    link.textContent = "For contractors";
    body.append(link);

    card.append(body);
    return card;
  }

  function render() {
    var city = selectedCity();
    var filtersOn = Boolean(qInput.value.trim() || citySelect.value || specialtySelect.value);
    clearButton.hidden = !filtersOn;
    var shown = visibleListings();

    if (!shown.length) {
      grid.replaceChildren();
      if (!listings.length && !filtersOn) {
        status.textContent = "No listings yet.";
      } else if (city) {
        status.textContent = "No listings match in " + city.name + ".";
      } else {
        status.textContent = "No listings match these filters.";
      }
      return;
    }

    var noun = shown.length === 1 ? "listing" : "listings";
    status.textContent = city
      ? "Showing " + shown.length + " " + noun + " in " + city.name
      : "Showing " + shown.length + " " + noun;

    var fragment = document.createDocumentFragment();
    if (!shown.some(isFeatured)) fragment.append(renderSpot(city));
    shown.forEach(function (listing) {
      fragment.append(renderCard(listing));
    });
    grid.replaceChildren(fragment);
  }

  function update() {
    if (!ready) return;
    writeUrl();
    applyHeadings();
    render();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    update();
  });
  qInput.addEventListener("input", update);
  citySelect.addEventListener("change", update);
  specialtySelect.addEventListener("change", update);
  clearButton.addEventListener("click", function () {
    qInput.value = "";
    citySelect.value = "";
    specialtySelect.value = "";
    update();
  });

  window.addEventListener("popstate", function () {
    var pending = readUrl();
    if (![...citySelect.options].some(function (option) { return option.value === pending; }) && pending) {
      var name = pending.replace(/-/g, " ").replace(/\b[a-z]/g, function (c) {
        return c.toUpperCase();
      });
      addCityOption(pending, name, "");
    }
    citySelect.value = pending;
    update();
  });

  var pendingCity = readUrl();
  if (pendingCity) {
    var earlyName = pendingCity.replace(/-/g, " ").replace(/\b[a-z]/g, function (letter) {
      return letter.toUpperCase();
    });
    document.title = earlyName + " historic home restoration contractors | " + SITE_NAME;
    heading.textContent = "Restoration contractors in " + earlyName;
  }

  fetch("data/listings.json", { headers: { Accept: "application/json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("Could not load listings.");
      return response.json();
    })
    .then(function (data) {
      if (!Array.isArray(data)) throw new Error("Listings file is not a list.");
      listings = data.filter(function (item) {
        return item && item.name && item.city;
      });
      fillCities(pendingCity);
      var allExamples = listings.length > 0 && listings.every(function (item) {
        return item.example === true;
      });
      sampleNote.hidden = !allExamples;
      ready = true;
      update();
    })
    .catch(function () {
      sampleNote.hidden = true;
      grid.replaceChildren();
      status.textContent = "Listings could not be loaded. Refresh the page. If you opened this site as a file on your computer, use a local web server instead (see the README).";
    });
})();
