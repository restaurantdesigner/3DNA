/*
 * Restaurants page, "Proyectos en desarrollo": a project card's cover film (scripts/projects.js).
 * The film is black and white (CSS) and downloads only when first needed:
 *   - mouse / pen: plays while the pointer is over the card or the card has keyboard focus, pauses after
 *   - touch screens (no hover): plays while most of the card is on screen
 * With prefers-reduced-motion it never plays; the still cover stays.
 */
(function () {
  "use strict";
  var cards = document.querySelectorAll(".rproj__card");
  if (!cards.length) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var canHover = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;

  function setup(card) {
    var video = card.querySelector(".rproj__video");
    if (!video) return null;
    var wanted = false;
    function play() {
      wanted = true;
      if (!video.getAttribute("src")) { video.src = video.getAttribute("data-src"); video.load(); }
      var p = video.play();
      if (p && p.then) p.then(function () { if (wanted) card.classList.add("is-playing"); else video.pause(); }).catch(function () {});
      else card.classList.add("is-playing");
    }
    function stop() {
      wanted = false;
      card.classList.remove("is-playing");
      if (!video.paused) video.pause();
    }
    return { play: play, stop: stop };
  }

  // "hero" cards: the film plays by itself while the card is in view, slow, black and white turning to
  // colour and back before it loops (the same treatment as the project page's hero)
  var grey = function (f) { return f < 0.12 ? 1 : f < 0.42 ? 1 - (f - 0.12) / 0.30 : f < 0.82 ? 0 : (f - 0.82) / 0.18; };
  Array.prototype.forEach.call(document.querySelectorAll('.rproj__card[data-mode="hero"]'), function (card) {
    var v = card.querySelector(".rproj__video");
    if (!v) return;
    var raf = 0, last = "", hoverColour = card.getAttribute("data-hover") === "colour"; // colour comes from CSS on hover instead
    var tick = function () {
      if (v.duration && !hoverColour) { var g = grey(v.currentTime / v.duration).toFixed(2); if (g !== last) { last = g; v.style.filter = "grayscale(" + g + ")"; } }
      raf = v.paused ? 0 : requestAnimationFrame(tick);
    };
    v.addEventListener("playing", function () { card.classList.add("is-playing"); if (!raf) raf = requestAnimationFrame(tick); });
    var play = function () { if (!v.getAttribute("src")) { v.src = v.getAttribute("data-src"); v.load(); } var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) play(); else v.pause(); }); }, { threshold: 0.3 }).observe(card);
    else play();
  });

  var players = [];
  for (var i = 0; i < cards.length; i++) {
    if (cards[i].getAttribute("data-mode") === "hero") continue;
    var pl = setup(cards[i]);
    if (!pl) continue;
    players.push([cards[i], pl]);
    if (canHover) {
      cards[i].addEventListener("mouseenter", pl.play);
      cards[i].addEventListener("mouseleave", pl.stop);
      cards[i].addEventListener("focus", pl.play);
      cards[i].addEventListener("blur", pl.stop);
    }
  }
  if (!canHover && players.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        for (var j = 0; j < players.length; j++) if (players[j][0] === e.target) (e.isIntersecting ? players[j][1].play : players[j][1].stop)();
      });
    }, { threshold: 0.6 });
    players.forEach(function (p) { io.observe(p[0]); });
  }
  // a hidden tab never keeps a film running
  document.addEventListener("visibilitychange", function () { if (document.hidden) players.forEach(function (p) { p[1].stop(); }); });
})();

/*
 * Share icon on a fitness project card (.fproj__share, scripts/projects.js): shares the card's own page
 * (/<fitness page>/c/<id>/: link preview with the card's image and text, then straight on to the card).
 * Phones and other systems with a share sheet: the share sheet (WhatsApp, Telegram…). Elsewhere: the text
 * and the link are copied, with a short "copied" note.
 */
(function () {
  "use strict";
  function note(btn, msg) {
    var old = btn.querySelector(".fproj__share-toast"); if (old) old.remove();
    var t = document.createElement("span"); t.className = "fproj__share-toast"; t.setAttribute("role", "status"); t.textContent = msg;
    btn.appendChild(t); setTimeout(function () { t.remove(); }, 1900);
  }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      var a = document.createElement("textarea"); a.value = text; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(a); a.select(); var done = false; try { done = document.execCommand("copy"); } catch (e) {} a.remove(); done ? ok() : fail();
    });
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".fproj__share");
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    var url = new URL(btn.getAttribute("data-share-url"), location.origin).href;
    var title = btn.getAttribute("data-share-title") || document.title, text = btn.getAttribute("data-share-text") || "";
    var fallback = function () { copy(text + "\n" + url).then(function () { note(btn, btn.getAttribute("data-share-copied") || "OK"); }, function () { window.prompt("", url); }); };
    if (navigator.share) navigator.share({ title: title, text: text, url: url }).catch(function (err) { if (!err || err.name !== "AbortError") fallback(); });
    else fallback();
    if (window.gtag) try { window.gtag("event", "share", { method: navigator.share ? "share_sheet" : "copy", content_type: "project_card", item_id: btn.getAttribute("data-share-url") }); } catch (x) {}
  });
})();
