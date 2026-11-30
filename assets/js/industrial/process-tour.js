/* 3DNA Industrial — process tour film (#film on the landing page and /<lang>/industrial/process-tour/).
 * Chapters jump to a step and start the film; while it plays, the current chapter is highlighted and the
 * science panel shows the principle behind that step. "Copy link" copies the film page's address. */
for (const root of document.querySelectorAll("[data-tour]")) {
  const v = root.querySelector("[data-tour-v]");
  const btns = [...root.querySelectorAll("[data-tour-at]")];
  const st = root.querySelector("[data-tour-st]"), sp = root.querySelector("[data-tour-sp]");
  let data = { names: [], science: [] };
  try { data = JSON.parse(root.querySelector("[data-tour-data]").textContent); } catch {}
  const times = btns.map((b) => Number(b.dataset.tourAt));
  let cur = 0;
  const show = (i) => {
    if (i === cur) return; cur = i;
    btns.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    if (st) st.textContent = data.names[i] || "";
    if (sp) { sp.classList.remove("is-in"); sp.textContent = data.science[i] || ""; void sp.offsetWidth; sp.classList.add("is-in"); }
  };
  const at = (t) => { let i = 0; times.forEach((x, k) => { if (t >= x - 0.25) i = k; }); return i; };
  if (v) v.addEventListener("timeupdate", () => show(at(v.currentTime)));
  btns.forEach((b, i) => b.addEventListener("click", () => {
    show(i);
    if (!v) return;
    const go = () => { v.currentTime = times[i]; v.play().catch(() => {}); };
    if (v.readyState >= 1) go(); else { v.preload = "auto"; v.addEventListener("loadedmetadata", go, { once: true }); v.load(); }
  }));
  // a chapter number in the hash (#film-7) selects that chapter
  const m = location.hash.match(/^#film-(\d{1,2})$/);
  if (m && btns[+m[1]]) { show(+m[1]); root.scrollIntoView({ block: "start" }); }
  const cp = root.querySelector("[data-tour-copy]");
  if (cp) cp.addEventListener("click", async () => {
    const url = cp.dataset.tourCopy, label = cp.textContent;
    try { await navigator.clipboard.writeText(url); }
    catch { const i = document.createElement("input"); i.value = url; document.body.append(i); i.select(); document.execCommand && document.execCommand("copy"); i.remove(); }
    cp.textContent = cp.dataset.copied || "✓"; setTimeout(() => (cp.textContent = label), 1800);
  });
}
