/* 3DNA Industrial — process film (#film and /<lang>/industrial/process-tour/).
 * Before the film plays, the heading lies over the picture; a click anywhere on it starts the film with sound.
 * The cover fades out while the film runs and comes back when it ends. */
// the full-width frame leaves room for the scrollbar (100vw includes it on Windows) and fits under the header
const fit = () => {
  const r = document.documentElement;
  r.style.setProperty("--sbw", Math.max(0, innerWidth - r.clientWidth) + "px");
  const h = document.querySelector("header, .site-header, .header");
  if (h && getComputedStyle(h).position.match(/fixed|sticky/)) r.style.setProperty("--film-top", Math.round(h.getBoundingClientRect().height) + "px");
};
fit(); addEventListener("resize", fit); addEventListener("load", fit);
for (const frame of document.querySelectorAll("[data-film]")) {
  const v = frame.querySelector("video"), cover = frame.querySelector("[data-film-cover]");
  if (!v || !cover) continue;
  const set = (on) => frame.classList.toggle("is-playing", on);
  v.addEventListener("play", () => set(true));
  v.addEventListener("ended", () => set(false));
  cover.addEventListener("click", () => { v.preload = "auto"; v.play().catch(() => {}); });
}
