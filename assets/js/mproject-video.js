/*
 * Silent looping videos over their poster image (marketing project card and hero, video.mvideo,
 * written by scripts/marketing-projects.js mvideo()). The file is attached when the video comes near
 * the screen (data-mvideo-small on screens narrower than 900 px, data-mvideo-phone, a portrait cut, on phones under 600 px), plays muted while visible and pauses
 * off screen. With prefers-reduced-motion nothing is loaded and the poster stays.
 */
(function () {
  "use strict";
  var vids = document.querySelectorAll("video[data-mvideo]:not([data-mvideo-on])");
  if (!vids.length) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var small = window.matchMedia && matchMedia("(max-width: 900px)").matches;
  var phone = window.matchMedia && matchMedia("(max-width: 600px)").matches;
  var start = function (v) {
    if (!v.getAttribute("src")) {
      v.src = (phone && v.getAttribute("data-mvideo-phone")) || (small && v.getAttribute("data-mvideo-small")) || v.getAttribute("data-mvideo");
      v.muted = true;
    }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  };
  vids.forEach(function (v) { v.setAttribute("data-mvideo-on", ""); });
  if (!("IntersectionObserver" in window)) { vids.forEach(start); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) start(e.target);
      else if (!e.target.paused) e.target.pause();
    });
  }, { rootMargin: "150px 0px" });
  vids.forEach(function (v) { io.observe(v); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) vids.forEach(function (v) { if (!v.paused) v.pause(); });
  });
})();
