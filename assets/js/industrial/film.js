/* 3DNA Industrial — process film (#film and /<lang>/industrial/process-tour/).
 * Before the film plays, the heading lies over the picture; a click anywhere on it starts the film with sound.
 * The cover fades out while the film runs and comes back when it ends. */
for (const frame of document.querySelectorAll("[data-film]")) {
  const v = frame.querySelector("video"), cover = frame.querySelector("[data-film-cover]");
  if (!v || !cover) continue;
  const set = (on) => frame.classList.toggle("is-playing", on);
  v.addEventListener("play", () => set(true));
  v.addEventListener("ended", () => set(false));
  cover.addEventListener("click", () => { v.preload = "auto"; v.play().catch(() => {}); });
}
