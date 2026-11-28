/*
 * 3DNA Digital Twin — Energy exploration layer (Interactive Factory).
 *
 * schemaSvg(): the micro-diagram in the guided-tour card — a clean horizontal flow (source → distribution →
 *   users → return / balance) with the current step's nodes lit and the chapter's key figures.
 * mountExplore(): manual exploration in three levels, over the full-screen 3D view.
 *   Level 1 · Facility ...... energy views, live totals (model estimates), where heat and power go, optimization scenarios
 *   Level 2 · Department .... camera flies to the department, its buildings open (cutaway), its energy users listed
 *   Level 3 · Equipment ..... function, operating principle, tagged specifications, every energy connection with its
 *                             flow, and the full upstream / downstream path highlighted in 3D
 * Every figure is a model estimate (calculated from the inputs and listed assumptions), never a measurement.
 */
const svgEsc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------------------------------------------------------------- micro-diagram
function wrap(label, max = 13) {
  const words = String(label).split(" "), lines = [""];
  for (const w of words) { const cur = lines[lines.length - 1]; if ((cur + " " + w).trim().length > max && cur) lines.push(w); else lines[lines.length - 1] = (cur + " " + w).trim(); }
  return lines.slice(0, 2);
}
export function schemaSvg(sc, hl = [0, 0], col = "#facc15", tagHtml = () => "") {
  // phones: a narrower drawing so the labels stay readable when it is scaled to the card
  const small = typeof matchMedia === "function" && matchMedia("(max-width: 600px)").matches;
  const n = sc.nodes.length, W = small ? 400 : 640, gap = W / n, nw = gap - (small ? 10 : 26), nh = 44, y0 = 8, H = sc.loop ? 84 : 60;
  const [a, b] = [Math.min(hl[0], hl[1]), Math.max(hl[0], hl[1])];
  let g = "";
  for (let i = 0; i < n; i++) {
    const x = i * gap + 4, on = i >= a && i <= b, L = wrap(sc.nodes[i], small ? 9 : 13);
    g += `<g class="${on ? "on" : ""}"><rect x="${x}" y="${y0}" width="${nw}" height="${nh}" rx="9"/>${L.map((t, k) => `<text x="${x + nw / 2}" y="${y0 + nh / 2 + (k - (L.length - 1) / 2) * 13 + 4}">${svgEsc(t)}</text>`).join("")}</g>`;
    if (i < n - 1) {
      const x1 = x + nw + 2, x2 = (i + 1) * gap + 2, flow = i >= a && i < b || (a === b && i === a && false);
      const act = i >= a && i < b;
      g += `<path class="ar${act ? " on" : ""}" d="M${x1} ${y0 + nh / 2}H${x2 - 5}"/><path class="hd${act ? " on" : ""}" d="M${x2 - 7} ${y0 + nh / 2 - 4}L${x2 - 1} ${y0 + nh / 2}L${x2 - 7} ${y0 + nh / 2 + 4}z"/>`;
      void flow;
    }
  }
  if (sc.loop) {
    const xl = (n - 1) * gap + 4 + nw / 2, xf = 4 + nw / 2, yb = y0 + nh, yl = H - 10, act = b === n - 1 || a === 0 && b === 0;
    g += `<path class="lp${act ? " on" : ""}" d="M${xl} ${yb + 2}V${yl}H${xf}V${yb + 7}"/><path class="hd${act ? " on" : ""}" d="M${xf - 4} ${yb + 9}L${xf} ${yb + 3}L${xf + 4} ${yb + 9}z"/><text class="lt" x="${(xl + xf) / 2}" y="${yl - 4}">return / recovery</text>`;
  }
  return `<div class="tw-sch" style="--sc:${col}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${svgEsc(sc.nodes.join(" → "))}">${g}</svg>${sc.figs && sc.figs.length ? `<ul class="tw-sch__f">${sc.figs.map(([v, k]) => `<li>${svgEsc(v)} ${tagHtml(k)}</li>`).join("")}</ul>` : ""}</div>`;
}

// ---------------------------------------------------------------- manual exploration
const VIEW_DEFS = [
  ["all", "Facility", ["gas", "steam", "condensate", "power", "cooling", "water", "air", "co2"]],
  ["steam", "Gas & steam", ["gas", "steam"]],
  ["condensate", "Condensate", ["condensate"]],
  ["power", "Electricity", ["power"]],
  ["cooling", "Cooling", ["cooling"]],
  ["water", "Water", ["water", "waste"]],
  ["air", "Compressed air", ["air"]],
  ["co2", "CO₂", ["co2"]]
];
const SKIP = new Set(["lamp", "tree", "truck", "graintruck", "worker", "sign", "skip", "monument", "parking", "gate", "muster", "rack", "bund", "conveyor", "hydrant"]);

export function mountExplore({ root, stage, twin, F, esc, hex, tag, nameOf, money, onExit, onView, canInside, onInside }) {
  const NET = twin.networks, L = twin.links;
  const views = VIEW_DEFS.map(([id, name, nets]) => [id, name, nets.filter((n) => NET[n] && L.some((l) => l.net === n))]).filter((v) => v[2].length);
  const E = F.energyExtra || {};
  let view = "all", level = 1, area = null, item = null, scen = new Set(), traceOn = true, open = false;
  const nets = () => { const v = (views.find((x) => x[0] === view) || views[0])[2].slice(); if (scen.size && NET.recovery) v.push("recovery"); return v; };

  const top = document.createElement("div"); top.className = "tw-xp__top"; top.hidden = true;
  const areasBar = document.createElement("div"); areasBar.className = "tw-xp__areas"; areasBar.hidden = true;
  const panel = document.createElement("aside"); panel.className = "tw-xp__panel"; panel.hidden = true; panel.setAttribute("aria-live", "polite");
  stage.append(top, areasBar, panel);

  const areasWithEnergy = F.areas.filter((a) => twin.areaItems(a.id).some((id) => L.some((l) => l.from === id || l.to === id)));
  const fmt = (v, d = 0) => (v == null || !isFinite(v) ? "—" : v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const kw = (x) => (Math.abs(x) >= 1000 ? `${fmt(x / 1000, 2)} MW` : `${fmt(x)} kW`);
  const linksOf = (id) => L.filter((l) => (l.from === id || l.to === id) && NET[l.net] && !["fire", "control", "process"].includes(l.net) && (!l.scenario || scen.has(l.scenario)));
  const itemOf = (id) => F.equipment.find((e) => e.id === id);
  const catOf = (it) => (F.catalog || {})[it.kind] || {};

  function drawTop() {
    top.innerHTML = `<div class="tw-xp__mode"><button type="button" data-xp-tour>Guided tour</button><button type="button" aria-pressed="true">Explore</button></div>
      <div class="tw-xp__views" role="group" aria-label="Energy view">${views.map(([id, name, ns]) => `<button type="button" data-xp-view="${id}" aria-pressed="${id === view}"><i style="background:${hex((NET[ns[0]] || {}).color || 0xffffff)}"></i>${esc(name)}</button>`).join("")}</div>`;
    areasBar.innerHTML = `<span class="tw-xp__lbl">Departments</span>${areasWithEnergy.map((a) => `<button type="button" data-xp-area="${a.id}" aria-pressed="${a.id === area}"><i style="background:${hex(a.color || 0x888888)}"></i>${esc(String(a.name).split(":")[0])}</button>`).join("")}`;
  }
  const crumbs = () => `<nav class="tw-xp__crumbs"><button type="button" data-xp-l1>Facility</button>${area ? `<span>›</span><button type="button" data-xp-l2>${esc(String((F.areas.find((a) => a.id === area) || {}).name || area).split(":")[0])}</button>` : ""}${item && itemOf(item) ? `<span>›</span><b>${esc(nameOf(itemOf(item)))}</b>` : ""}<button type="button" class="tw-xp__x" data-xp-exit aria-label="Close exploration">×</button></nav>`;

  function drawL1() {
    const T = E.totals ? E.totals([...scen]) : null, B = E.totals ? E.totals([]) : null;
    const row = (k, v, b, unit, f = (x) => fmt(x, 1)) => `<li><span>${esc(k)}</span><b>${f(v)} ${unit}</b>${scen.size && Math.abs(v - b) > 1e-6 ? `<small class="${v < b ? "dn" : "up"}">${v < b ? "−" : "+"}${f(Math.abs(v - b))}</small>` : ""}${tag("e")}</li>`;
    const heat = E.breakdown ? E.breakdown.heat : [], power = E.breakdown ? E.breakdown.power : [];
    const bar = (parts) => { const tot = parts.reduce((s, p) => s + p[1], 0) || 1; return `<div class="tw-xp__bar">${parts.map(([k, v, c]) => `<i style="width:${(v / tot) * 100}%;background:${c}" title="${esc(k)} · ${kw(v)}"></i>`).join("")}</div><ul class="tw-xp__leg">${parts.map(([k, v, c]) => `<li><i style="background:${c}"></i>${esc(k)} <b>${kw(v)}</b></li>`).join("")}</ul>`; };
    panel.innerHTML = `${crumbs()}<h3>Facility energy systems</h3><p class="tw-xp__p">Pick a view, a department or any equipment in 3D. Figures are model estimates from the inputs and listed assumptions — not measurements.</p>
      ${T ? `<ul class="tw-xp__kpi">${row("Fuel (gas)", T.fuelKW / 1000, B.fuelKW / 1000, "MW", (x) => fmt(x, 2))}${row("Grid electricity", T.gridKW, B.gridKW, "kW", (x) => fmt(x))}${row("Steam", T.steam, B.steam, "t/h", (x) => fmt(x, 2))}${row("Heat to tower", T.coolKW / 1000, B.coolKW / 1000, "MW", (x) => fmt(x, 2))}${row("Well water", T.waterM3, B.waterM3, "m³/h", (x) => fmt(x, 1))}${row("Energy cost", T.cost / 1000, B.cost / 1000, "k C$/yr", (x) => fmt(x))}</ul>` : ""}
      ${heat.length ? `<p class="tw-xp__k">Where the fuel heat goes ${tag("a")}</p>${bar(heat)}` : ""}
      ${power.length ? `<p class="tw-xp__k">Where the electricity goes ${tag("a")}</p>${bar(power)}` : ""}
      ${(E.scenarios || []).length ? `<p class="tw-xp__k">Optimization scenarios</p><ul class="tw-xp__scen">${E.scenarios.map((s) => `<li><label><input type="checkbox" data-xp-scen="${s.id}"${scen.has(s.id) ? " checked" : ""}><span><b>${esc(s.name)}</b><small>${esc(s.what)}</small><small>CAPEX ≈ C$${fmt(s.capex / 1000)}k ${tag("a")} · ${esc(s.basis)}</small></span></label></li>`).join("")}</ul>${T && scen.size ? `<p class="tw-xp__sum">Indicative CAPEX C$${fmt(T.capex / 1000)}k · energy saving C$${fmt((B.cost - T.cost) / 1000)}k/yr${B.cost > T.cost ? ` · simple payback ≈ ${fmt(T.capex / (B.cost - T.cost), 1)} years` : ""} ${tag("e")}</p>` : ""}` : ""}`;
  }
  function drawL2() {
    const ids = twin.areaItems(area).filter((id) => { const it = itemOf(id); return it && !SKIP.has(it.kind) && linksOf(id).length; });
    const a = F.areas.find((x) => x.id === area) || {};
    panel.innerHTML = `${crumbs()}<h3>${esc(String(a.name || area).split(":")[0])}</h3><p class="tw-xp__p">${esc(a.desc || "")}</p>
      <p class="tw-xp__k">Energy users · ${ids.length}</p><ul class="tw-xp__list">${ids.map((id) => { const it = itemOf(id), ls = linksOf(id).filter((l) => l.flow && l.flow !== "standby" && l.flow !== "loop"); const main = ls.sort((p, q) => (q.weight || 0) - (p.weight || 0))[0];
        return `<li><button type="button" data-xp-item="${id}"><span><b>${esc(nameOf(it))}</b><small>${esc(id)}</small></span>${main ? `<em style="--c:${hex(main.color || NET[main.net].color)}">${esc(main.flow)}</em>` : ""}</button></li>`; }).join("")}</ul>`;
  }
  function drawL3() {
    const it = itemOf(item); if (!it) { level = 1; return drawL1(); }
    const c = catOf(it), how = (E.how || {})[it.kind], ls = linksOf(item);
    const row = (l) => { const inn = l.to === item, other = itemOf(inn ? l.from : l.to); return `<li><button type="button" data-xp-item="${other ? other.id : ""}"><i style="background:${hex(l.color || NET[l.net].color)}"></i><span>${inn ? "←" : "→"} ${esc(other ? nameOf(other) : "")}<small>${esc(l.name)} · ${esc(NET[l.net].name)}</small></span>${l.flow ? `<em>${esc(l.flow)}</em>` : ""}</button></li>`; };
    const ins = ls.filter((l) => l.to === item), outs = ls.filter((l) => l.from === item);
    panel.innerHTML = `${crumbs()}<p class="tw-xp__id">${esc(it.id)}</p><h3>${esc(nameOf(it))}</h3>
      ${c.fn ? `<p class="tw-xp__p">${esc(c.fn)}</p>` : ""}
      ${how ? `<p class="tw-xp__k">How it works</p><p class="tw-xp__how">${esc(how)}</p>` : ""}
      ${(c.specs || []).length ? `<ul class="tw-xp__specs">${c.specs.map(([k, v, g]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b>${tag(g)}</li>`).join("")}</ul>` : ""}
      ${ins.length ? `<p class="tw-xp__k">Energy in · ${ins.length}</p><ul class="tw-xp__conn">${ins.map(row).join("")}</ul>` : ""}
      ${outs.length ? `<p class="tw-xp__k">Energy out · ${outs.length}</p><ul class="tw-xp__conn">${outs.map(row).join("")}</ul>` : ""}
      ${ls.length ? `<label class="tw-xp__trace"><input type="checkbox" data-xp-trace${traceOn ? " checked" : ""}> Highlight the full path upstream and downstream</label>` : `<p class="tw-xp__p">No energy connection in the model for this item.</p>`}
      ${canInside && canInside(it) ? `<button type="button" class="tw-xp__inside" data-xp-inside="${esc(it.id)}">See the process inside →</button>` : ""}
      ${it.type === "building" ? `<p class="tw-xp__note">Cutaway: the walls are transparent and the roof lifted to show the equipment inside.</p>` : ""}`;
  }
  function draw() { drawTop(); if (level === 3) drawL3(); else if (level === 2) drawL2(); else drawL1(); }
  function applyNets() {
    twin.setNetworks(nets());
    if (onView) onView(view === "all" ? "all" : nets()[0]);
    if (level === 3 && item && traceOn) twin.setTraceLinks(twin.pathOf(item, nets()).all);
    else twin.setTraceLinks([]);
  }
  function goL1() { level = 1; area = null; item = null; twin.select(null, false); twin.reveal([], true); applyNets(); twin.home(); draw(); }
  function goL2(a) { level = 2; area = a; item = null; twin.select(null, false); applyNets(); twin.focusArea(a, { lift: matchMedia("(max-width: 900px)").matches ? 0.5 : 0 }); draw(); }
  function goL3(id) {
    const it = itemOf(id); if (!it) return;
    level = 3; item = id; area = it.area || area;
    twin.select(id, true);
    if (it.type === "building") twin.reveal([...new Set([id, ...twin.areaItems(area)])], true);
    applyNets(); draw();
  }
  function onSelect(it) {                         // a click in 3D while exploring
    if (!open) return;
    if (!it) { if (level === 3) { level = area ? 2 : 1; item = null; applyNets(); draw(); } return; }
    if (it.id === item) return;
    level = 3; item = it.id; area = it.area || area;
    if (it.type === "building") twin.reveal([it.id], false);
    applyNets(); draw();
  }

  top.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.matches("[data-xp-tour]")) { close(); onExit && onExit("tour"); return; }
    if (b.dataset.xpView) { view = b.dataset.xpView; applyNets(); draw(); }
  });
  areasBar.addEventListener("click", (e) => { const b = e.target.closest("[data-xp-area]"); if (b) goL2(b.dataset.xpArea); });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.matches("[data-xp-exit]")) { close(); onExit && onExit(null); return; }
    if (b.matches("[data-xp-l1]")) return goL1();
    if (b.matches("[data-xp-l2]")) return goL2(area);
    if (b.dataset.xpItem) return goL3(b.dataset.xpItem);
    if (b.dataset.xpInside) { onInside && onInside(b.dataset.xpInside); return; }
  });
  panel.addEventListener("change", (e) => {
    const s = e.target.closest("[data-xp-scen]");
    if (s) { s.checked ? scen.add(s.dataset.xpScen) : scen.delete(s.dataset.xpScen); twin.setScenarios([...scen]); applyNets(); draw(); return; }
    if (e.target.matches("[data-xp-trace]")) { traceOn = e.target.checked; applyNets(); }
  });

  function openX() { open = true; top.hidden = areasBar.hidden = panel.hidden = false; root.classList.add("is-explore"); level = 1; area = item = null; applyNets(); twin.home(); draw(); }
  function close() { if (!open) return; open = false; top.hidden = areasBar.hidden = panel.hidden = true; root.classList.remove("is-explore"); twin.select(null, false); twin.setTraceLinks([]); twin.reveal([], true); twin.setScenarios([]); scen.clear(); twin.setNetworks([]); }
  return { open: openX, close, onSelect, get isOpen() { return open; }, goL3, goL2 };
}
