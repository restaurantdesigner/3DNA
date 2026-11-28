/*
 * 3DNA Digital Twin — dashboard (generic UI around the engine).
 *   mountDashboard(root, factory, ui, lang)
 * root: the .tw element of templates/industrial-plant.html; factory: a config from ./factories/;
 * ui: interface text (assets/i18n/industrial.json → twin, embedded in the page as JSON).
 * Left panel: project (case study) · equipment list · process steps and streams.
 * Right panel: selected equipment / network connection · investment (CAD) · production · data sources.
 * Stage: Engineering Networks layers (select all / hide all / reset), Trace Connections, Energy Flow.
 * All figures come from the factory's data module and finance model; they are illustrative.
 */
import { createTwin, tr, nameOf } from "./engine.js?v=ind23";
import { schemaSvg, mountExplore } from "./energy-explore.js?v=ex3";
import { mountRegister } from "./register.js?v=rg2";
import { mountInside } from "./process-inside.js?v=pi3";

const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
const FLAG = `<svg class="tw-flag" viewBox="0 0 24 12" width="22" height="11" role="img" aria-label="Canada"><rect width="24" height="12" fill="#fff"/><rect width="6" height="12" fill="#d52b1e"/><rect x="18" width="6" height="12" fill="#d52b1e"/><path d="M12 2.2l.75 1.45 .9-.4-.35 2.1 1.15-1.05.25.75 1.2-.2-.45 1.35.55.3-2.2 1.75.25.85-1.85-.25V10h-.5V8.85l-1.85.25.25-.85-2.2-1.75.55-.3-.45-1.35 1.2.2.25-.75 1.15 1.05-.35-2.1.9.4z" fill="#d52b1e"/></svg>`;
const PIN = `<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.5" fill="currentColor"/></svg>`;

export async function mountDashboard(root, F, ui, lang) {
  const t = ui, fin = F.finance, cur = fin.currency || { symbol: "€", locale: "en-GB" };
  const num = (v, d = 0) => v == null || !isFinite(v) ? "—" : v.toLocaleString(cur.locale || "en-CA", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" });
  const money = (v, d = 1) => `${v < 0 ? "−" : ""}${cur.symbol}${num(Math.abs(v) / 1e6, d)} M`;
  const $ = (s) => root.querySelector(s);
  const stage = $("[data-stage]");
  const mobile = () => matchMedia("(max-width: 900px)").matches;
  const srcLink = (k) => { const s = (F.sources || {})[k]; return s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title.split(" — ")[0])}</a>` : ""; };

  // phones: panels start closed (bottom sheets), before the 3D model loads
  if (mobile()) root.classList.remove("left-open", "right-open");
  setTimeout(() => root.classList.add("tw-anim"), 400);           // panel transitions only after the first layout

  // ---------------------------------------------------------------- engine
  const loading = $("[data-loading]");
  let twin;
  try { twin = await createTwin(stage, F, { lang, mode: "dashboard", thermalLabel: t.thermalLegend }); }
  catch (e) { console.error(e); loading.textContent = t.webglError; return; }
  loading.remove();
  const NET = twin.networks;

  // ---------------------------------------------------------------- views + tools
  root.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
    twin.setView(b.dataset.view);
    root.querySelectorAll("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    root.classList.toggle("is-process", b.dataset.view === "process");
  }));
  $("[data-home]").addEventListener("click", () => twin.home());
  // light / dark theme (remembered in this browser; dark by default)
  const themeBtn = $("[data-theme-toggle]");
  const applyTheme = (th) => {
    const light = th === "light";
    root.classList.toggle("tw--light", light); document.body.classList.toggle("tw-light", light);
    twin.setTheme(th);
    if (themeBtn) { themeBtn.setAttribute("aria-pressed", String(light)); const l = light ? t.themeDark : t.themeLight; themeBtn.title = l; themeBtn.setAttribute("aria-label", l); }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#eef0f3" : "#070809");
  };
  let savedTheme = "dark"; try { savedTheme = localStorage.getItem("tw-theme") || "dark"; } catch {}
  if (new URLSearchParams(location.search).get("theme") === "light") savedTheme = "light";
  applyTheme(savedTheme);
  themeBtn?.addEventListener("click", () => { const th = root.classList.contains("tw--light") ? "dark" : "light"; applyTheme(th); try { localStorage.setItem("tw-theme", th); } catch {} });
  const fsBtn = $("[data-fullscreen]");
  fsBtn.addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.().catch(() => {}); });
  document.addEventListener("fullscreenchange", () => { fsBtn.setAttribute("aria-pressed", String(!!document.fullscreenElement)); setTimeout(() => twin.resize(), 60); });
  const labelToggles = () => root.querySelectorAll("[data-toggle]").forEach((b) => {
    const side = b.dataset.toggle, open = root.classList.contains(`${side}-open`), name = side === "left" ? t.panels.left : t.panels.right;
    b.setAttribute("aria-expanded", String(open)); b.setAttribute("aria-label", open ? `${t.hidePanel}: ${name}` : name); b.title = open ? `${t.hidePanel}: ${name}` : name;
  });
  root.querySelectorAll("[data-toggle]").forEach((b) => b.addEventListener("click", () => {
    const side = b.dataset.toggle, open = !root.classList.contains(`${side}-open`);
    root.classList.toggle(`${side}-open`, open);
    labelToggles();
    if (mobile() && open) root.classList.remove(side === "left" ? "right-open" : "left-open");
    setTimeout(() => twin.resize(), 320);
  }));
  labelToggles();
  // phones: the panels are bottom sheets; each gets a visible close button (×)
  root.querySelectorAll(".tw__panel").forEach((p) => {
    const side = p.classList.contains("tw__left") ? "left" : "right";
    const x = document.createElement("button"); x.type = "button"; x.className = "tw__sheetx";
    x.setAttribute("aria-label", `${t.close}: ${side === "left" ? t.panels.left : t.panels.right}`); x.innerHTML = "&times;";
    x.addEventListener("click", () => { root.classList.remove(`${side}-open`); labelToggles(); setTimeout(() => twin && twin.resize(), 320); });
    p.prepend(x);
  });
  root.querySelectorAll("[data-tabs]").forEach((box) => box.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => openTab(box, b.dataset.tab))));
  function openTab(box, id) {
    box.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.tab === id)));
    box.querySelectorAll("[data-pane]").forEach((p) => { p.hidden = p.dataset.pane !== id; });
  }
  const rightTabs = root.querySelector(".tw__right [data-tabs]");
  const showRight = (tab) => { if (rightTabs) openTab(rightTabs, tab); if (!root.classList.contains("right-open") && !mobile()) { root.classList.add("right-open"); labelToggles(); setTimeout(() => twin.resize(), 320); } };

  // ---------------------------------------------------------------- project (case study)
  const P = F.project;
  if (P) {
    const rows = [[t.project.country, `${FLAG}<span>${esc(P.country)}</span>`], [t.project.province, esc(P.province)], [t.project.location, `${PIN}<span>${esc(P.location)}</span>`], [t.project.industry, esc(P.industry)], [t.project.technology, esc(P.technology)], [t.project.status, `<span class="tw-status">${esc(P.status)}</span>`], [t.project.developer, esc(P.developer)], [t.project.reference, `<a href="${esc(P.reference.url)}" target="_blank" rel="noopener noreferrer">${esc(P.reference.name)}</a>`]];
    const key = (F.verified || []).filter((v) => ["Current ethanol production", "Daily output and grain", "Fermentation", "Distillation / dehydration", "Feedlot"].includes(v.k));
    $("[data-project]").innerHTML = `<div class="tw-proj__head">${FLAG}<span>${esc(P.location)}, ${esc(P.province)} · ${esc(P.country)}</span></div>
      <h2 class="tw-proj__title">${esc(P.title)}</h2>
      <p class="tw-proj__intro">${esc(P.intro)}</p>
      <dl class="tw-proj__grid">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>
      <p class="tw-k">${esc(t.project.keyFacts)}</p>
      <ul class="tw-facts">${key.map((v) => `<li><span>${esc(v.k)}</span><b>${esc(v.v)}</b><em class="tw-tag tw-tag--v">${esc(t.tags.v)}</em></li>`).join("")}</ul>
      <button type="button" class="tw-linkbtn" data-open-sources>${esc(t.project.openSources)}</button>
      <p class="tw-disclosure">${esc(P.disclosure)}</p>
      `;
    $("[data-open-sources]").addEventListener("click", () => showRight("sources"));
  }

  // ---------------------------------------------------------------- data sources & assumptions
  if (F.sources) {
    const A = F.assumptions;
    $("[data-sources]").innerHTML = `<p class="tw-srcintro">${esc(t.sources.intro)}</p>
      <p class="tw-k">${esc(t.sources.verified)} <em class="tw-tag tw-tag--v">${esc(t.tags.v)}</em></p>
      <ul class="tw-src">${F.verified.map((v) => `<li><b>${esc(v.k)}</b><span>${esc(v.v)}</span><small>${srcLink(v.src)}</small></li>`).join("")}</ul>
      <p class="tw-k">${esc(t.sources.benchmarks)} <em class="tw-tag tw-tag--b">${esc(t.tags.b)}</em></p>
      <ul class="tw-src">${F.benchmarks.map((v) => `<li><b>${esc(v.k)}</b><span>${esc(v.v)}</span><small>${srcLink(v.src)}</small></li>`).join("")}</ul>
      <p class="tw-k">${esc(t.sources.assumptions)} <em class="tw-tag tw-tag--a">${esc(t.tags.a)}</em></p>
      <ul class="tw-src">${Object.values(A).map((a) => `<li><b>${num(a.v, String(a.v).includes(".") ? String(a.v).split(".")[1].length : 0)} ${esc(a.unit)}</b><span>${esc(a.basis)}</span>${a.src ? `<small>${srcLink(a.src)}</small>` : ""}</li>`).join("")}</ul>
      <p class="tw-k">${esc(t.sources.networks)} <em class="tw-tag tw-tag--c">${esc(t.tags.c)}</em></p>
      <p class="tw-srcintro">${esc(F.project.networksNote)}</p>
      <p class="tw-k">${esc(t.sources.list)}</p>
      <ol class="tw-srclist">${Object.values(F.sources).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a> <small>${esc(t.sources.accessed)} ${esc(s.accessed)}</small></li>`).join("")}</ol>
      <p class="tw-disclosure">${esc(F.project.disclosure)}</p>`;
  }

  // ---------------------------------------------------------------- Equipment Register (left panel · bottom sheet on phones)
  const closeSheets = () => { if (!mobile()) return; root.classList.remove("left-open", "right-open"); labelToggles(); };
  const leftTabs = root.querySelector(".tw__left [data-tabs]");
  const eqPane = root.querySelector('[data-pane="equipment"]');
  const R = F.register || {};
  const shareUrl = (p, absolute) => { const u = new URL(location.pathname, location.origin); for (const [k, v] of Object.entries(p || {})) u.searchParams.set(k, v); return absolute ? u.href : u.pathname + u.search; };
  // focus an item from the register or a shared link: camera, highlight, connected networks traced, cutaway, data sheet
  function focusEq(id) {
    const it = F.equipment.find((e) => e.id === id); if (!it) return false;
    if (twin.energy) twin.energyFlow(false);
    twin.select(id, true);
    const p = twin.pathOf(id, Object.keys(NET).filter((n) => !["fire", "control"].includes(n)));
    twin.setTraceLinks(p.all);
    if (it.type === "building") twin.reveal([id], true);
    showRight("detail");
    return true;
  }
  const register = eqPane ? mountRegister(eqPane, {
    F, links: twin.links, demand: R.demand || {}, prices: R.prices || {}, hours: R.hours, latent: R.latent, cwDT: R.cwDT, tags: R.tag || {},
    facility: tr(F.name, lang) || "facility", currency: "C$", fileTag: F.id || "plant", shareUrl, esc, hex, nameOf: (e) => nameOf(F, e, lang), tagLabel: t.tags,
    csvMeta: [`Facility: ${tr(F.name, lang)}`, "Production: 14.0 M L/year (verified public figure)", "Layout: case-study layout (conceptual)", "Assumptions: see the Sources tab and factories/ethanol-energy.js (EA)"],
    onFocus: (id) => { closeSheets(); focusEq(id); },
    onSystem: (n) => { if (n && n !== "all" && NET[n]) { twin.setTraceLinks([]); twin.setNetworks([n]); syncLayers(); } }
  }) : null;
  twin.on("select", (it) => { if (register) register.select(it ? it.id : null, { scroll: !mobile() }); if (!it) twin.setTraceLinks([]); });
  // a small notice (shared link to an item that is not in this facility, …)
  const toast = (msg) => { const n = document.createElement("div"); n.className = "tw-toast"; n.setAttribute("role", "status"); n.textContent = msg; stage.appendChild(n); setTimeout(() => n.classList.add("is-out"), 4200); setTimeout(() => n.remove(), 4700); };
  // deep links: ?eq=ID · ?dept=area · ?net=network
  {
    const qs = new URLSearchParams(location.search), eq = qs.get("eq"), dept = qs.get("dept"), net = qs.get("net");
    const openReg = () => { if (leftTabs) openTab(leftTabs, "equipment"); if (!mobile()) { root.classList.add("left-open"); labelToggles(); setTimeout(() => twin.resize(), 320); } };
    if (eq) setTimeout(() => { if (register && register.has(eq) && focusEq(eq)) { openReg(); register.select(eq); } else toast(`Equipment “${eq}” is not part of this facility.`); }, 700);
    else if (dept) setTimeout(() => { if (F.areas.some((a) => a.id === dept)) { twin.focusArea(dept); openReg(); register && register.openDept(dept); } else toast(`Department “${dept}” is not part of this facility.`); }, 700);
    else if (net) setTimeout(() => { if (NET[net]) { twin.setNetworks([net]); syncLayers(); register && register.setSystem(net); openReg(); } else toast(`Engineering system “${net}” is not part of this facility.`); }, 700);
  }

  // ---------------------------------------------------------------- process steps + streams
  $("[data-steps]").innerHTML = F.areas.map((a) => `<li><button type="button" data-area="${a.id}"><span class="tw-step__n" style="--c:${hex(a.color)}">${String(a.step).padStart(2, "0")}</span><span><b>${esc(tr(a.name, lang))}</b><small>${esc(tr(a.desc, lang))}</small></span></button></li>`).join("");
  $("[data-steps]").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-area]"); if (!b) return;
    if (twin.view === "realistic") root.querySelector('[data-view="process"]').click();
    twin.focus(b.dataset.area);
    $("[data-steps]").querySelectorAll("[data-area]").forEach((x) => x.classList.toggle("is-on", x === b));
  });
  const legend = $("[data-streams]");
  legend.innerHTML = Object.entries(F.streams).map(([k, s]) => `<button type="button" data-stream="${k}" aria-pressed="false"><i style="background:${hex(s.color)}"></i>${esc(tr(s.name, lang))}</button>`).join("");
  legend.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-stream]"); if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    legend.querySelectorAll("[data-stream]").forEach((x) => x.setAttribute("aria-pressed", String(on && x === b)));
    twin.highlightStream(on ? b.dataset.stream : null);
    syncLayers();
  });

  // ---------------------------------------------------------------- engineering networks panel
  const netBox = $("[data-networks]");
  const counts = Object.fromEntries(Object.keys(NET).map((k) => [k, twin.links.filter((l) => l.net === k).length]));
  netBox.innerHTML = `<button type="button" class="tw-nets__head" aria-expanded="false"><span>${esc(t.networks.title)}</span><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
    <div class="tw-nets__body" hidden>
      <ul class="tw-nets__list">${Object.entries(NET).filter(([k]) => counts[k]).map(([k, n]) => `<li><label><input type="checkbox" data-net="${k}"><i style="background:${hex(n.color)}"></i><span>${esc(n.name)}</span><em>${counts[k]}</em></label></li>`).join("")}</ul>
      <div class="tw-nets__btns"><button type="button" data-net-all>${esc(t.networks.all)}</button><button type="button" data-net-none>${esc(t.networks.none)}</button><button type="button" data-net-reset>${esc(t.networks.reset)}</button></div>
      <label class="tw-nets__trace"><input type="checkbox" data-trace><span>${esc(t.networks.trace)}</span></label>
      <button type="button" class="tw-nets__energy" data-energy aria-pressed="false">${esc(t.networks.energy)}</button>
      ${F.energyTour ? `<button type="button" class="tw-nets__energy tw-nets__explore" data-explore>Explore energy systems</button>` : ""}
      ${F.inside ? `<button type="button" class="tw-nets__energy tw-nets__inside" data-inside>Inside the Process</button>` : ""}
      <p class="tw-nets__note">${esc(t.networks.note)}</p>
    </div>`;
  const setNetsOpen = (open) => { const h = netBox.querySelector(".tw-nets__head"); h.setAttribute("aria-expanded", String(open)); netBox.querySelector(".tw-nets__body").hidden = !open; root.classList.toggle("nets-open", open); };
  netBox.querySelector(".tw-nets__head").addEventListener("click", (e) => setNetsOpen(e.currentTarget.getAttribute("aria-expanded") !== "true"));
  // phones: a tap on the 3D view folds the layers panel so the highlighted network can be seen
  stage.addEventListener("pointerdown", (e) => { if (mobile() && root.classList.contains("nets-open") && !e.target.closest(".tw-nets")) setNetsOpen(false); });
  const syncLayers = () => {
    const on = new Set(twin.activeNetworks);
    netBox.querySelectorAll("[data-net]").forEach((c) => { c.checked = on.has(c.dataset.net); });
    netBox.querySelector("[data-energy]").setAttribute("aria-pressed", String(twin.energy));
    netBox.querySelector("[data-trace]").checked = twin.trace;
    netBox.querySelector("[data-energy]").textContent = twin.energy ? t.networks.energyStop : t.networks.energy;
    root.classList.toggle("is-networks", on.size > 0);
  };
  const stopEnergy = () => { if (twin.energy) twin.energyFlow(false); };
  netBox.addEventListener("change", (e) => {
    if (e.target.matches("[data-net]")) { stopEnergy(); twin.setNetworks([...netBox.querySelectorAll("[data-net]:checked")].map((c) => c.dataset.net)); syncLayers(); }
    if (e.target.matches("[data-trace]")) { twin.setTrace(e.target.checked); if (e.target.checked) showRight("detail"); }
  });
  netBox.querySelector("[data-net-all]").addEventListener("click", () => { stopEnergy(); twin.setNetworks(Object.keys(NET)); syncLayers(); });
  netBox.querySelector("[data-net-none]").addEventListener("click", () => { stopEnergy(); twin.setNetworks([]); syncLayers(); });
  netBox.querySelector("[data-net-reset]").addEventListener("click", () => { stopEnergy(); twin.setNetworks([]); twin.setTrace(false); netBox.querySelector("[data-trace]").checked = false; twin.highlightStream(null); legend.querySelectorAll("[data-stream]").forEach((x) => x.setAttribute("aria-pressed", "false")); twin.home(); syncLayers(); });
  // Energy Flow opens with a short rendered film (once per visit, skippable), then the live presentation starts
  const startEnergy = () => { twin.energyFlow(true); syncLayers(); };
  function energyIntro() {
    let seen = false; try { seen = sessionStorage.getItem("tw-energy-intro") === "1"; } catch {}
    if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) { startEnergy(); return; }
    try { sessionStorage.setItem("tw-energy-intro", "1"); } catch {}
    const box = document.createElement("div"); box.className = "tw-intro";
    box.innerHTML = `<video muted playsinline autoplay preload="auto" poster="/images/industrial/energy-intro-poster.webp" src="/images/industrial/energy-intro-720.mp4" aria-label="Energy flows: introduction film"></video><button type="button" class="tw-intro__skip">Skip intro →</button>`;
    stage.appendChild(box);
    const v = box.querySelector("video");
    const done = () => { if (!box.isConnected) return; box.classList.add("is-out"); setTimeout(() => box.remove(), 400); startEnergy(); };
    v.addEventListener("ended", done); v.addEventListener("error", done);
    box.querySelector(".tw-intro__skip").addEventListener("click", done);
    v.play().catch(() => {});
  }
  netBox.querySelector("[data-energy]").addEventListener("click", () => { if (twin.energy) { twin.energyFlow(false); syncLayers(); } else energyIntro(); });
  // ?energy=1 (from the landing's energy film): the visitor has just seen the film, so the live presentation starts directly
  if (new URLSearchParams(location.search).get("energy") === "1") {
    try { sessionStorage.setItem("tw-energy-intro", "1"); } catch {}
    setTimeout(startEnergy, 900);
  }
  // during Energy Flow: the layers panel folds away, a Stop button sits under the caption
  const stopBtn = document.createElement("button"); stopBtn.type = "button"; stopBtn.className = "tw-energy-stop"; stopBtn.hidden = true;
  stopBtn.textContent = t.networks.energyStop; stage.appendChild(stopBtn);
  stopBtn.addEventListener("click", () => { twin.energyFlow(false); syncLayers(); });
  // detailed tour: a card with chapters, the step's explanation, tagged figures and back / pause / next / stop
  const tourCard = document.createElement("div"); tourCard.className = "tw-tour"; tourCard.hidden = true;
  tourCard.setAttribute("aria-live", "polite"); stage.appendChild(tourCard);
  const TOUR = F.energyTour || [];
  const chapters = [...new Set(TOUR.map((x) => x.ch))].map((ch) => ({ ch, idx: TOUR.map((x, i) => (x.ch === ch ? i : -1)).filter((i) => i >= 0) }));
  const tagE = (k) => k === "e" ? `<em class="tw-tag tw-tag--e">Estimate</em>` : tagOf2(k);
  const tagOf2 = (k) => k ? `<em class="tw-tag tw-tag--${k}">${esc(t.tags[k] || k)}</em>` : "";
  const ICON = { prev: '<path d="M15 6l-6 6 6 6"/>', next: '<path d="M9 6l6 6-6 6"/>', pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>' };
  const ico = (k) => `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
  function drawTour(ev) {
    const st = ev.st, col = hex((NET[st.nets[0]] || {}).color || 0xfacc15);
    tourCard.style.setProperty("--tc", col);
    tourCard.innerHTML = `<ol class="tw-tour__chs">${chapters.map((c) => {
        const on = c.idx.includes(ev.step), done = c.idx[c.idx.length - 1] < ev.step;
        const fill = on ? ((c.idx.indexOf(ev.step) + 1) / c.idx.length) * 100 : done ? 100 : 0;
        return `<li><button type="button" data-tour-go="${c.idx[0]}" class="${on ? "is-on" : ""}" aria-current="${on ? "step" : "false"}"><i><b style="width:${fill}%"></b></i><span>${esc(c.ch)}</span></button></li>`; }).join("")}</ol>
      <div class="tw-tour__body">
        <p class="tw-tour__k"><span class="tw-tour__n">${ev.step + 1} / ${ev.total}</span>${esc(st.ch)}</p>
        <h3 class="tw-tour__t">${esc(st.title)}</h3>
        <p class="tw-tour__p">${esc(st.text)}</p>
        ${st.facts && st.facts.length ? `<ul class="tw-tour__facts">${st.facts.map(([v, k]) => `<li>${esc(v)} ${tagE(k)}</li>`).join("")}</ul>` : ""}
        ${F.energySchemas && F.energySchemas[st.ch] ? schemaSvg(F.energySchemas[st.ch], st.hl || [0, 0], col, tagE) : ""}
      </div>
      <div class="tw-tour__ctl">
        <button type="button" data-tour-prev aria-label="Previous step">${ico("prev")}</button>
        <button type="button" data-tour-pause aria-label="${ev.paused ? "Play" : "Pause"}" aria-pressed="${ev.paused}">${ico(ev.paused ? "play" : "pause")}</button>
        <button type="button" data-tour-next aria-label="Next step">${ico("next")}</button>
        <button type="button" class="tw-tour__xp" data-tour-explore>Explore freely</button>
        <button type="button" class="tw-tour__stop" data-tour-stop>${esc(t.networks.energyStop)}</button>
      </div>`;
  }
  tourCard.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.matches("[data-tour-go]")) twin.energyGo(+b.dataset.tourGo);
    else if (b.matches("[data-tour-prev]")) twin.energyGo(lastEv.step - 1);
    else if (b.matches("[data-tour-next]")) twin.energyGo(lastEv.step + 1);
    else if (b.matches("[data-tour-pause]")) twin.energyPause(!lastEv.paused);
    else if (b.matches("[data-tour-stop]")) { twin.energyFlow(false); syncLayers(); }
    else if (b.matches("[data-tour-explore]")) startExplore();
  });
  let lastEv = null, panelsBefore = null;
  const focusMode = (on) => {
    if (on && !panelsBefore) { panelsBefore = ["left-open", "right-open"].filter((c) => root.classList.contains(c)); root.classList.remove("left-open", "right-open"); labelToggles(); }
    else if (!on && panelsBefore) { panelsBefore.forEach((c) => root.classList.add(c)); panelsBefore = null; labelToggles(); }
    root.classList.toggle("is-tour", !!on);
  };
  // manual exploration (three levels: facility → department → equipment)
  const explore = F.energyTour ? mountExplore({ root, stage, twin, F, esc, hex, tag: (k) => tagE(k), nameOf: (it) => nameOf(F, it, lang), onView: (n) => register && register.setSystem(n), canInside: (it) => !!(inside && inside.supports(it)), onInside: (id) => openInside(id), onExit: (next) => { focusMode(false); syncLayers(); if (next === "tour") { focusMode(true); twin.energyFlow(true); syncLayers(); } } }) : null;
  // Inside the Process: equipment-level animated cutaways
  let inside = null;
  function openInside(idOrType) {
    if (!inside) return;
    setNetsOpen(false);
    inside.open(idOrType);
  }
  function startExplore() {
    if (!explore) return;
    if (twin.energy) twin.energyFlow(false);
    setNetsOpen(false); focusMode(true); twin.select(null, false); explore.open(); syncLayers();
  }
  twin.on("select", (it) => { if (explore && explore.isOpen) explore.onSelect(it); });
  inside = F.inside ? mountInside({ root, stage, twin, F, esc, tag: (k) => tagE(k), nameOf: (it) => nameOf(F, it, lang),
    onOpen: () => { if (twin.energy) twin.energyFlow(false); if (explore && explore.isOpen) explore.close(); twin.select(null, false); focusMode(true); },
    onClose: () => { focusMode(false); syncLayers(); } }) : null;
  netBox.querySelector("[data-inside]")?.addEventListener("click", () => openInside());
  { const q = new URLSearchParams(location.search).get("inside"); if (q && inside) setTimeout(() => openInside(q === "1" ? undefined : q), 900); }
  netBox.querySelector("[data-explore]")?.addEventListener("click", startExplore);
  twin.on("energy", (ev) => {
    lastEv = ev;
    const tour = !!(ev && twin.energyTour);
    if (tour && explore && explore.isOpen) explore.close();
    if (tour) { focusMode(true); twin.select(null, false); } else if (!(explore && explore.isOpen)) focusMode(false);
    stopBtn.hidden = !ev || tour; root.classList.toggle("is-energy", !!ev);
    tourCard.hidden = !tour; if (tour) drawTour(ev);
    if (tour && register && ev.st && ev.st.focus && ev.st.focus[0]) register.select(ev.st.focus[0], { scroll: false });
    if (ev && ev.step === 0) setNetsOpen(false);
    syncLayers();
  });
  // keyboard: ← → step, space pauses, Esc stops (only while the tour runs and focus is not in a field)
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && inside && inside.isOpen) { inside.close(); return; }
    if (e.key === "Escape" && explore && explore.isOpen) { explore.close(); focusMode(false); syncLayers(); return; }
    if (!lastEv || !twin.energy || e.target.closest("input, textarea, select")) return;
    if (e.key === "ArrowRight") { twin.energyGo(lastEv.step + 1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { twin.energyGo(lastEv.step - 1); e.preventDefault(); }
    else if (e.key === " " && !e.target.closest("button")) { twin.energyPause(!lastEv.paused); e.preventDefault(); }
    else if (e.key === "Escape") { twin.energyFlow(false); syncLayers(); }
  });

  // ---------------------------------------------------------------- selected equipment / connection
  const detail = $("[data-detail]");
  const tagOf = (k) => k ? `<em class="tw-tag tw-tag--${k}">${esc(t.tags[k])}</em>` : "";
  const linkRow = (l, me) => { const other = l.from === me ? l.to : l.from; const o = F.equipment.find((e) => e.id === other); return `<li><button type="button" data-link="${l.id}"><i style="background:${hex(l.color)}"></i>${l.from === me ? "→" : "←"} ${esc(o ? nameOf(F, o, lang) : other)}<small>${esc(l.name)}</small></button></li>`; };
  const selCard = document.createElement("div"); selCard.className = "tw-selcard"; selCard.hidden = true; stage.appendChild(selCard);
  selCard.addEventListener("click", (e) => {
    if (e.target.closest("[data-sel-close]")) { twin.select(null, false); return; }
    if (e.target.closest("[data-sel-open]")) { root.classList.add("right-open"); root.classList.remove("left-open"); labelToggles(); if (rightTabs) openTab(rightTabs, "detail"); }
  });
  const showSelCard = (it) => {
    if (!it || !mobile()) { selCard.hidden = true; return; }
    const a = F.areas.find((x) => x.id === it.area) || {};
    selCard.innerHTML = `<span class="tw-selcard__dot" style="background:${hex(a.color || 0x888888)}"></span><span class="tw-selcard__t"><small>${esc(tr(a.name, lang))}</small><b>${esc(nameOf(F, it, lang))}</b></span><button type="button" class="tw-selcard__go" data-sel-open>${esc(t.details || "Details")}</button><button type="button" class="tw-selcard__x" data-sel-close aria-label="${esc(t.close)}">×</button>`;
    selCard.hidden = false;
  };
  twin.on("select", showSelCard);
  function showDetail(it) {
    if (!it) { detail.innerHTML = `<p class="tw-empty">${esc(t.detailEmpty)}</p>`; return; }
    const c = F.catalog[it.kind] || {}, a = F.areas.find((x) => x.id === it.area) || {};
    const mine = twin.links.filter((l) => l.from === it.id || l.to === it.id);
    const byNet = Object.keys(NET).map((k) => [k, mine.filter((l) => l.net === k)]).filter(([, ls]) => ls.length);
    detail.innerHTML = `<p class="tw-detail__area"><i style="background:${hex(a.color || 0x888888)}"></i>${a.step ? a.step + ". " : ""}${esc(tr(a.name, lang))}</p>
      <h3 class="tw-detail__name">${esc(nameOf(F, it, lang))}</h3>
      <p class="tw-detail__fn">${esc(tr(c.fn, lang))}</p>
      ${c.specs && c.specs.length ? `<table class="tw-specs"><tbody>${c.specs.map(([k, v, g]) => `<tr><th>${esc(tr(k, lang))}</th><td>${esc(tr(v, lang))} ${tagOf(g)}</td></tr>`).join("")}</tbody></table>` : ""}
      ${byNet.length ? `<p class="tw-detail__k">${esc(t.connections)}</p>${byNet.map(([k, ls]) => `<p class="tw-netname"><i style="background:${hex(NET[k].color)}"></i>${esc(NET[k].name)}</p><ul class="tw-links">${ls.map((l) => linkRow(l, it.id)).join("")}</ul>`).join("")}` : ""}
      <p class="tw-note">${esc(t.illustrative)}</p>`;
    showRight("detail");
  }
  function showLink(l) {
    if (!l) { return; }
    const n = NET[l.net], A = F.equipment.find((e) => e.id === l.from), B = F.equipment.find((e) => e.id === l.to);
    detail.innerHTML = `<p class="tw-detail__area"><i style="background:${hex(n.color)}"></i>${esc(n.name)}</p>
      <h3 class="tw-detail__name">${esc(l.name)}</h3>
      <dl class="tw-flow"><dt>${esc(t.link.from)}</dt><dd><button type="button" data-eq="${l.from}">${esc(A ? nameOf(F, A, lang) : l.from)}</button></dd><dt>${esc(t.link.to)}</dt><dd><button type="button" data-eq="${l.to}">${esc(B ? nameOf(F, B, lang) : l.to)}</button></dd>
      <dt>${esc(t.link.direction)}</dt><dd>${esc(l.kind === "return" ? t.link.ret : l.kind === "supply" ? t.link.supply : t.link.forward)}</dd><dt>${esc(t.link.length)}</dt><dd>≈ ${num(l.len)} m</dd><dt>ID</dt><dd><code>${esc(l.id)}</code></dd></dl>
      <p class="tw-detail__fn">${esc(l.desc || n.desc || "")}</p>
      <p class="tw-note">${esc(l.net === "process" ? t.link.processNote : t.link.conceptual)}</p>`;
    showRight("detail");
  }
  detail.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-eq]"); if (b) { twin.select(b.dataset.eq); return; }
    const k = ev.target.closest("[data-link]"); if (k) twin.selectLink(k.dataset.link);
  });
  twin.on("select", showDetail);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.querySelector("[data-pricing-modal]")?.hidden !== false) twin.select(null, false); });
  twin.on("link", showLink);
  showDetail(null);

  // ---------------------------------------------------------------- investment dashboard (CAD)
  // Scenario switcher, headline indicators, 10-year cumulative performance chart, investor KPIs, revenue mix,
  // then the sliders. Everything is computed by the factory's finance model from the slider values.
  const values = Object.fromEntries(fin.inputs.map((i) => [i.id, i.def]));
  const I = t.inv;
  const groups = [["plant", t.groups.plant], ["market", t.groups.market], ["invest", t.groups.invest]];
  const investPane = $('[data-pane="invest"]');
  $("[data-kpis]").insertAdjacentHTML("beforebegin", `<div class="tw-scen" role="group" aria-label="${esc(t.scenarios)}">${(fin.presets || []).map((p) => `<button type="button" data-preset="${p.id}" aria-pressed="${p.id === "base"}">${esc(p.name)}</button>`).join("")}</div>
    <p class="tw-scen__note">${esc(fin.note || "")}</p>`);
  $("[data-kpis]").classList.add("tw-inv");
  $("[data-inputs]").innerHTML = `<p class="tw-k">${esc(I.drivers)}</p>` + groups.map(([g, label]) => `<fieldset><legend>${esc(label)}</legend>${fin.inputs.filter((i) => i.group === g).map((i) => `
      <label class="tw-range"><span class="tw-range__top"><span>${esc(tr(i.label, lang))}</span><output data-out="${i.id}"></output></span>
      <input type="range" min="${i.min}" max="${i.max}" step="${i.step}" value="${i.def}" data-in="${i.id}" aria-label="${esc(tr(i.label, lang))}"></label>`).join("")}</fieldset>`).join("") +
    `<button type="button" class="tw-reset" data-reset>${esc(t.reset)}</button>`;
  const decimals = (i) => (String(i.step).split(".")[1] || "").length;
  const sign = (v) => (v > 0 ? "is-good" : v < 0 ? "is-bad" : "");
  const payback = (r) => !r.payback ? t.noPayback : r.payback > 25 ? `> 25 ${t.years}` : `${num(r.payback, 1)} ${t.years}`;
  // 10-year cumulative position: initial investment, yearly cumulative EBITDA, break-even marker
  function chartSvg(r) {
    const W = 320, H = 170, pl = 34, pr = 8, pt = 14, pb = 22, n = r.cumulative.length - 1;
    const vals = r.cumulative, lo = Math.min(0, ...vals), hi = Math.max(0, ...vals), span = hi - lo || 1;
    const X = (yr) => pl + ((W - pl - pr) * yr) / n, Y = (v) => pt + ((H - pt - pb) * (hi - v)) / span, bw = (W - pl - pr) / n * 0.62;
    const ticks = 4, step = span / ticks;
    let g = "";
    for (let k = 0; k <= ticks; k++) { const v = lo + step * k; g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" class="g"/><text x="${pl - 4}" y="${Y(v) + 3}" class="ax" text-anchor="end">${num(v / 1e6, 0)}</text>`; }
    g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" class="zero"/>`;
    const bars = vals.map((v, yr) => `<rect data-yr="${yr}" x="${X(yr) - bw / 2}" y="${Math.min(Y(v), Y(0))}" width="${bw}" height="${Math.max(1, Math.abs(Y(v) - Y(0)))}" class="${yr === 0 ? "inv" : v >= 0 ? "pos" : "neg"}"><title>${yr === 0 ? I.initial : I.year + " " + yr}: ${money(v)}</title></rect>`).join("");
    const line = vals.map((v, yr) => `${yr ? "L" : "M"}${X(yr)},${Y(v)}`).join(" ");
    const labels = vals.map((_, yr) => `<text x="${X(yr)}" y="${H - 7}" class="ax" text-anchor="middle">${yr}</text>`).join("");
    let be = "";
    if (r.breakEvenYear && r.breakEvenYear <= n) { const bx = X(r.breakEvenYear); be = `<line x1="${bx}" x2="${bx}" y1="${pt - 4}" y2="${H - pb}" class="be"/><circle cx="${bx}" cy="${Y(0)}" r="4" class="bed"/><text x="${bx + (bx > W - 90 ? -5 : 5)}" y="${pt + 4}" class="bel" text-anchor="${bx > W - 90 ? "end" : "start"}">${esc(I.breakEven)} · ${esc(I.year)} ${num(r.breakEvenYear, 1)}</text>`; }
    return `<svg viewBox="0 0 ${W} ${H}" class="tw-chart" role="img" aria-label="${esc(I.chartTitle)}">${g}${bars}<path d="${line}" class="ln"/>${be}${labels}<text x="${pl - 4}" y="${pt - 4}" class="ax" text-anchor="end">${esc(cur.symbol)} M</text></svg>`;
  }
  function recalc() {
    for (const i of fin.inputs) $(`[data-out="${i.id}"]`).textContent = `${num(values[i.id], decimals(i))} ${tr(i.unit, lang)}`;
    const r = fin.compute(values);
    const hero = [
      [I.ebitda, money(r.ebitda), sign(r.ebitda), I.perYear],
      [I.margin, `${num(r.margin * 100, 1)} %`, sign(r.margin)],
      [I.payback, payback(r), r.payback && r.payback <= 10 ? "is-good" : "is-bad"],
      [I.ratio, `${num(r.ebitdaToCapex * 100, 1)} %`, sign(r.ebitdaToCapex), I.ratioSub]
    ];
    const kpis = [
      [I.capex, money(r.capex), ""], [I.revenue, money(r.revenue), ""], [I.opex, money(r.opex), ""],
      [I.profitPerL, `${r.profitPerL < 0 ? "−" : ""}${cur.symbol}${num(Math.abs(r.profitPerL), 3)}/L`, sign(r.profitPerL)],
      [I.breakEvenPrice, `${cur.symbol}${num(r.breakEvenEthanol, 3)}/L`, values.ethanolPrice > r.breakEvenEthanol ? "is-good" : "is-bad", `${I.vs} ${cur.symbol}${num(values.ethanolPrice, 2)}/L`],
      [I.cum, money(r.cumEbitda), sign(r.cumEbitda), I.cumSub],
      [I.net, money(r.netAfter), sign(r.netAfter), I.netSub],
      [I.costPerL, `${cur.symbol}${num(r.costPerL, 3)}/L`, ""]
    ];
    const ethShare = r.revenue > 0 ? r.revEth / r.revenue : 0;
    $("[data-kpis]").innerHTML = `<div class="tw-hero">${hero.map(([k, v, c, sub], i) => `<div class="tw-hero__k${i === 0 ? " is-main" : ""}"><span>${esc(k)}</span><b class="${c}">${esc(v)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`).join("")}</div>
      <div class="tw-chartbox"><p class="tw-k">${esc(I.chartTitle)}</p>${chartSvg(r)}<p class="tw-chart__read" data-read>${esc(I.chartHint)}</p></div>
      <div class="tw-kgrid">${kpis.map(([k, v, c, sub]) => `<div class="tw-kpi"><span>${esc(k)}</span><b class="${c}">${esc(v)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`).join("")}</div>
      <div class="tw-mix"><p class="tw-k">${esc(I.mix)}</p><div class="tw-mix__bar"><i style="width:${ethShare * 100}%"></i><i style="width:${(1 - ethShare) * 100}%"></i></div>
        <p class="tw-mix__l"><span><em class="e"></em>${esc(I.ethanol)} ${money(r.revEth)} · ${num(ethShare * 100, 0)} %</span><span><em class="c"></em>${esc(I.coproducts)} ${money(r.revDg)} · ${num((1 - ethShare) * 100, 0)} %</span></p></div>`;
    const split = fin.capexSplit.map(([, p, label, color]) => [label, p * r.capex, color]);
    const max = Math.max(...split.map((s) => s[1]));
    $("[data-capex]").innerHTML = split.map(([n, v, c]) => `<li><span class="tw-bar__l">${esc(n)}</span><span class="tw-bar"><i style="width:${(v / max) * 100}%;background:${hex(c)}"></i></span><span class="tw-bar__v">${money(v)}</span></li>`).join("");
    let acc = 0; const C = 2 * Math.PI * 40, OL = fin.opexLabels;
    $("[data-opex]").innerHTML = `<svg viewBox="0 0 120 120" class="tw-donut" role="img" aria-label="${esc(t.opexTitle)}">${r.opexSplit.map(([k, v]) => { const f = v / r.opex, seg = `<circle cx="60" cy="60" r="40" fill="none" stroke="${OL[k][1]}" stroke-width="18" stroke-dasharray="${f * C} ${C}" stroke-dashoffset="${-acc * C}" transform="rotate(-90 60 60)"></circle>`; acc += f; return seg; }).join("")}<text x="60" y="57" text-anchor="middle" class="tw-donut__v">${num(r.opex / 1e6, 1)}</text><text x="60" y="72" text-anchor="middle" class="tw-donut__u">${esc(cur.symbol)} M / ${esc(t.yearShort)}</text></svg>
      <ul class="tw-legend">${r.opexSplit.map(([k, v]) => `<li><i style="background:${OL[k][1]}"></i><span>${esc(OL[k][0])}</span><b>${money(v, 2)}</b></li>`).join("")}</ul>`;
    const d = r.daily, a = r.annual;
    $("[data-prod]").innerHTML = [
      [t.prod.ethanol, `${num(d.ethanol)} L/${t.dayShort}`, `${num(a.ethanol / 1e6, 1)} M L/${t.yearShort}`],
      [t.prod.grain, `${num(d.wheat)} t/${t.dayShort}`, `${num(a.wheat)} t/${t.yearShort}`],
      [t.prod.wdg, `${num(d.wdg)} t/${t.dayShort}`, `${num(a.dgDM)} t DM/${t.yearShort}`],
      [t.prod.co2, `${num(d.co2)} t/${t.dayShort}`, `${num(a.co2)} t/${t.yearShort}`],
      [t.prod.water, `${num(d.water)} m³/${t.dayShort}`, `${num(a.water)} m³/${t.yearShort}`],
      [t.prod.gas, `${num(d.gas)} GJ/${t.dayShort}`, `${num(a.gas)} GJ/${t.yearShort}`],
      [t.prod.power, `${num(d.power, 1)} MWh/${t.dayShort}`, `${num(a.power)} MWh/${t.yearShort}`]
    ].map(([k, v, y]) => `<div class="tw-kpi"><span>${esc(k)}</span><b>${esc(v)}</b><small>${esc(y)}</small></div>`).join("");
    const mmax = Math.max(...r.monthly);
    $("[data-monthly]").innerHTML = r.monthly.map((m, i) => `<li title="${esc(t.months[i])}: ${num(m / 1e6, 2)} M L"><i style="height:${(m / mmax) * 100}%"></i><span>${esc(t.months[i].slice(0, 1))}</span></li>`).join("");
    $("[data-strip]").innerHTML = [[t.strip.capacity, `${num(values.capacity, 1)} M L/${t.yearShort}`], [t.strip.ethanol, `${num(d.ethanol)} L/${t.dayShort}`], [t.strip.grain, `${num(d.wheat)} t/${t.dayShort}`], [t.strip.capex, money(r.capex)], [t.strip.margin, `${num(r.margin * 100, 1)} %`]]
      .map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("");
  }
  const setPreset = (id) => {
    const p = (fin.presets || []).find((x) => x.id === id) || { v: {} };
    for (const i of fin.inputs) { values[i.id] = p.v[i.id] ?? i.def; $(`[data-in="${i.id}"]`).value = values[i.id]; }
    root.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === id)));
    recalc();
  };
  root.querySelector("[data-inputs]").addEventListener("input", (ev) => { const i = ev.target.closest("[data-in]"); if (!i) return; values[i.dataset.in] = parseFloat(i.value); root.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", "false")); recalc(); });
  investPane.addEventListener("click", (ev) => { const b = ev.target.closest("[data-preset]"); if (b) setPreset(b.dataset.preset); });
  investPane.addEventListener("pointerover", (ev) => {
    const bar = ev.target.closest("[data-yr]"); if (!bar) return;
    const r = fin.compute(values), yr = +bar.dataset.yr, v = r.cumulative[yr];
    $("[data-read]").innerHTML = yr === 0 ? `<b>${esc(I.initial)}</b> ${money(v)}` : `<b>${esc(I.year)} ${yr}</b> · ${esc(I.cumPos)} <span class="${sign(v)}">${money(v)}</span>`;
  });
  root.querySelector("[data-reset]").addEventListener("click", () => setPreset("base"));
  recalc();

  // ---------------------------------------------------------------- pricing & packages (modal → WhatsApp with the chosen package)
  const pm = $("[data-pricing-modal]"), pBtn = $("[data-pricing]"), cta = $("[data-pricing-cta]");
  const syncCta = () => {
    const r = pm.querySelector('input[name="tw-package"]:checked');
    const msg = t.pricing.whatsapp.replace("{name}", r.dataset.name.toUpperCase()).replace("{range}", r.dataset.range);
    cta.href = `https://wa.me/${pm.dataset.wa}?text=${encodeURIComponent(msg)}`;
    pm.querySelectorAll(".tw-pkg").forEach((l) => l.classList.toggle("is-on", l.querySelector("input").checked));
  };
  const openPricing = () => { pm.hidden = false; document.documentElement.classList.add("tw-modal-open"); syncCta(); pm.querySelector("input:checked").focus(); };
  const closePricing = () => { pm.hidden = true; document.documentElement.classList.remove("tw-modal-open"); (pBtn || cta)?.focus(); };
  pBtn?.addEventListener("click", openPricing);
  pm.addEventListener("change", syncCta);
  pm.addEventListener("click", (e) => { if (e.target.closest("[data-pricing-close]")) closePricing(); });
  pm.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePricing();
    if (e.key === "Tab") {                                              // keep focus inside the dialog
      const f = [...pm.querySelectorAll("button, a[href], input:checked")].filter((x) => x.offsetParent);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  syncCta();
  return twin;
}
