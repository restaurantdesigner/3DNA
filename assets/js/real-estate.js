/*
 * Real estate pages (markup from scripts/real-estate.js)
 *   catalogue: filters (type, bedrooms, location) and price sort, with a live result count
 *   property page: photo viewer — a photo opens full size in a <dialog>; previous / next buttons,
 *   arrow keys and swipe; Escape or × closes it
 */
(function () {
  "use strict";
  var form = document.querySelector("[data-re-filter]");
  var grid = document.querySelector("[data-re-grid]");
  if (!form || !grid) return;
  var items = Array.prototype.slice.call(grid.querySelectorAll("[data-re-item]"));
  var original = items.slice();
  var shown = document.querySelector("[data-re-shown]"), none = document.querySelector("[data-re-none]");
  var forms = JSON.parse(form.getAttribute("data-shown") || "{}");
  var rules = window.Intl && Intl.PluralRules ? new Intl.PluralRules(form.getAttribute("data-locale")) : null;
  var val = function (name) { var f = form.elements[name]; return f ? f.value : ""; };

  var purposeVal = function () { var c = form.querySelector('input[name="purpose"]:checked'); return c ? c.value : ""; };
  var setPurpose = function (key) {
    var r = form.querySelector('input[name="purpose"][value="' + (key || "") + '"]');
    if (r) r.checked = true;
  };

  function apply() {
    var type = val("type"), beds = Number(val("beds") || 0), loc = val("loc"), sort = val("sort"), purpose = purposeVal(), n = 0;
    items.forEach(function (li) {
      var ok = (!purpose || (" " + li.getAttribute("data-purposes") + " ").indexOf(" " + purpose + " ") >= 0) &&
        (!type || li.getAttribute("data-type") === type) &&
        Number(li.getAttribute("data-beds")) >= beds &&
        (!loc || li.getAttribute("data-loc") === loc);
      li.hidden = !ok;
      if (ok) n++;
    });
    var order = original.slice();
    if (sort) {
      order.sort(function (a, b) {
        var pa = a.getAttribute("data-price"), pb = b.getAttribute("data-price");
        if (!pa) return pb ? 1 : 0;                      // "price on request" last
        if (!pb) return -1;
        return sort === "asc" ? pa - pb : pb - pa;
      });
    }
    order.forEach(function (li) { grid.appendChild(li); });
    var key = rules ? rules.select(n) : (n === 1 ? "one" : "other");
    shown.textContent = (forms[key] || forms.other || "{n}").replace("{n}", n);
    none.hidden = n > 0;
  }
  form.addEventListener("change", function () {
    apply();
    // keep the chosen purpose in the address, so the filtered list can be shared
    if (window.history && history.replaceState) {
      var p = purposeVal();
      history.replaceState(null, "", location.pathname + (p ? "?p=" + p : "") + location.hash);
    }
  });
  // purpose tiles ("¿Qué buscas?") filter the list in place
  Array.prototype.forEach.call(document.querySelectorAll("[data-re-purpose]"), function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      setPurpose(a.getAttribute("data-re-purpose"));
      form.dispatchEvent(new Event("change"));
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  // a shared link (?p=golf) opens filtered
  var start = (location.search.match(/[?&]p=([a-z-]+)/) || [])[1];
  if (start) { setPurpose(start); apply(); }
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  var reset = document.querySelector("[data-re-reset]");
  if (reset) reset.addEventListener("click", function () { form.reset(); apply(); });
})();

(function () {
  "use strict";
  var box = document.querySelector("[data-re-lightbox]");
  var data = document.querySelector("[data-re-photos]");
  if (!box || !data || typeof box.showModal !== "function") return;   // without <dialog> the photos stay inline
  var photos = JSON.parse(data.textContent);
  var img = box.querySelector("[data-re-lb-img]"), count = box.querySelector("[data-re-lb-count]");
  var of = box.getAttribute("data-of") || "{i} / {n}";
  var i = 0;

  function show(n) {
    i = (n + photos.length) % photos.length;
    var p = photos[i];
    img.src = p.src; img.width = p.width; img.height = p.height; img.alt = p.alt;
    box.style.setProperty("--re-lb-bg", 'url("' + String(p.src).replace(/["\\]/g, "") + '")');   // blurred fill (landing pages)
    count.textContent = of.replace("{i}", i + 1).replace("{n}", photos.length);
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-re-photo]"), function (b) {
    b.addEventListener("click", function () { show(Number(b.getAttribute("data-re-photo"))); box.showModal(); });
  });
  Array.prototype.forEach.call(box.querySelectorAll("[data-re-lb-step]"), function (b) {
    b.addEventListener("click", function () { show(i + Number(b.getAttribute("data-re-lb-step"))); });
  });
  box.querySelector("[data-re-lb-close]").addEventListener("click", function () { box.close(); });
  box.addEventListener("click", function (e) { if (e.target === box) box.close(); });     // the dark area around the photo
  box.addEventListener("keydown", function (e) {
    if (photos.length < 2) return;
    if (e.key === "ArrowRight") show(i + 1);
    if (e.key === "ArrowLeft") show(i - 1);
  });
  var x0 = null;
  box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", function (e) {
    if (x0 == null || photos.length < 2) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
  });
})();

// catalogue header film: loads and plays (muted, inline, looped) only without reduced motion;
// otherwise the poster stays as a still. Paused while the tab is hidden.
(function () {
  "use strict";
  var v = document.querySelector("[data-re-hero-video]");
  if (!v) return;
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) return;
  v.muted = true;
  v.src = v.getAttribute("data-src");
  var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
  play();
  document.addEventListener("visibilitychange", function () { if (document.hidden) v.pause(); else play(); });
})();

// 3D site model: its module (three.js) loads when the viewer comes near the screen
(function () {
  "use strict";
  var root = document.querySelector("[data-site-model-root]");
  if (!root) return;
  var load = function () {
    if (root.getAttribute("data-sm-loaded")) return;
    root.setAttribute("data-sm-loaded", "1");
    var s = document.createElement("script");
    s.type = "module"; s.src = root.getAttribute("data-sm-src");
    s.onerror = function () { root.classList.add("is-no-webgl"); };
    document.head.appendChild(s);
  };
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); load(); } }, { rootMargin: "600px 0px" });
    io.observe(root);
  } else load();
})();

// Interactive 3D viewer (listing.viewer): the model loads in an iframe only after the visitor presses
// «explorar en 3d» (or fullscreen); fullscreen uses the element's own fullscreen, or fills the window
(function () {
  "use strict";
  var box = document.querySelector("[data-re-viewer]");
  if (!box) return;
  var go = box.querySelector("[data-re-viewer-go]");
  var fs = box.querySelector("[data-re-viewer-fs]");
  var enterLabel = fs ? fs.getAttribute("aria-label") : "";
  var exitLabel = fs ? (fs.getAttribute("data-exit") || enterLabel) : "";
  var frame = null;
  // phones: nothing loads until the visitor asks for it, and the model opens straight on the villa
  // (intro=0: no landing screen, no globe flight; the globe still loads when «ubicación» is chosen)
  var phone = window.matchMedia && matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  var open = function (auto) {
    if (frame) return;
    box.classList.add("is-loading");
    frame = document.createElement("iframe");
    frame.src = box.getAttribute("data-src") + (phone ? "&intro=0" : "");
    frame.title = box.getAttribute("data-title") || "";
    frame.setAttribute("allow", "fullscreen; xr-spatial-tracking");
    frame.setAttribute("allowfullscreen", "");
    frame.addEventListener("load", function () {
      box.classList.remove("is-loading"); box.classList.add("is-live");
      if (auto !== true) { try { frame.focus({ preventScroll: true }); } catch (e) {} }
    });
    box.insertBefore(frame, box.firstChild);
  };
  go.addEventListener("click", open);
  // the model starts loading as the block nears the screen, so it opens on the app's own branded landing
  // screen; without IntersectionObserver the poster button stays the way in
  if (!phone && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); open(true); }
    }, { rootMargin: "300px 0px" });
    io.observe(box);
  }
  // links to the model (the hero's «descubrir la villa») also press the app's own «explorar en 3d»
  // once its landing screen is ready (same-origin frame); the page itself scrolls to the block
  // while the model fills most of the screen the page's floating buttons step aside (styled for phones)
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      document.body.classList.toggle("re-viewer-on", entries[0].intersectionRatio > 0.6);
    }, { threshold: [0, 0.6, 1] }).observe(box);
  }
  var enter = function () {
    if (phone) { open(); return; }
    open(true);
    var tries = 0;
    var tick = function () {
      tries += 1;
      var btn = null;
      try { btn = frame.contentDocument && frame.contentDocument.getElementById("landing-cta"); } catch (e) { return; }
      if (btn && !btn.disabled) { btn.click(); return; }
      if (tries < 720) setTimeout(tick, 250); // up to 3 min while the model loads (slow phones, background tabs)
    };
    tick();
  };
  var id = box.id;
  if (id) {
    document.querySelectorAll('a[href="#' + id + '"]').forEach(function (a) { a.addEventListener("click", enter); });
    if (location.hash === "#" + id) enter();
  }
  if (!fs) return;
  var native = !!(box.requestFullscreen && document.fullscreenEnabled);
  var isFull = function () { return document.fullscreenElement === box || box.classList.contains("is-max"); };
  var setMax = function (on) {
    box.classList.toggle("is-max", on);
    document.documentElement.classList.toggle("re-viewer-lock", on);
    sync();
  };
  var sync = function () {
    var on = isFull();
    fs.setAttribute("aria-label", on ? exitLabel : enterLabel);
    fs.setAttribute("title", on ? exitLabel : enterLabel);
    fs.setAttribute("aria-pressed", on ? "true" : "false");
  };
  fs.addEventListener("click", function () {
    open();
    if (box.classList.contains("is-max")) { setMax(false); return; }
    if (document.fullscreenElement === box) { document.exitFullscreen(); return; }
    // the browser's own fullscreen where allowed; otherwise (iPhone, refused request) fill the window
    if (native) box.requestFullscreen().catch(function () { setMax(true); });
    else setMax(true);
  });
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && box.classList.contains("is-max")) setMax(false);
  });
  sync();
})();
