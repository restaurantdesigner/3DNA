/*
 * 3DNA Industrial — Equipment Register (Interactive Factory and FactoryBuilder).
 *
 * Built only from the model the 3D scene is rendered from: F.equipment (stable ids), F.catalog (function, tagged
 * specifications), F.areas (departments), F.links (engineering connections) and the energy model's per-equipment
 * demand map. No separate inventory: when the factory is regenerated the register is rebuilt from the new model.
 *
 * Demand is the item's own load only (a department's feeder load that is not itemised to a motor sits on the
 * department's local panel), so equipment and department totals never double count. Figures are conceptual model
 * estimates or assumptions — never certified specifications or measurements.
 *
 * mountRegister(container, ctx) → { select(id), setSystem(net), rows, csv() }
 * ctx: { F, links, demand, prices {gas C$/GJ, power C$/kWh}, hours, latent MJ/kg, cwDT K, tags {power,…},
 *        inventory? (FactoryBuilder rows: id, cap, unit, stage), currency, facility (label), shareUrl(params) → url,
 *        onFocus(id), esc, hex, nameOf(item), tagLabel {v,b,a,c,e} }
 */
const SKIP = new Set(["lamp", "tree", "truck", "graintruck", "worker", "sign", "skip", "monument", "parking", "gate", "muster", "bund", "decor", "car"]);
const SYS = { power: "Electrical", steam: "Steam", condensate: "Condensate & feedwater", gas: "Natural gas", cooling: "Cooling water", water: "Process water", air: "Compressed air", waste: "Wastewater", co2: "CO₂", recovery: "Heat recovery", process: "Production process", control: "Automation & control", fire: "Fire protection" };
const ENERGY = [["all", "All equipment"], ["any", "Any energy use"], ["power", "Electrical"], ["steam", "Steam"], ["cool", "Cooling water"], ["water", "Process water"], ["air", "Compressed air"], ["gas", "Natural gas"], ["none", "No direct energy use"]];
const ICON_EYE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const ICON_SHARE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="18" cy="5" r="3" fill="currentColor"/><circle cx="6" cy="12" r="3" fill="currentColor"/><circle cx="18" cy="19" r="3" fill="currentColor"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
const fmt = (v, d = 0) => (v == null || !isFinite(v) ? "—" : Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
const kwTxt = (x) => (x >= 1000 ? `${fmt(x / 1000, 2)} MW` : `${fmt(x, x < 10 ? 1 : 0)} kW`);

export function buildRows(ctx) {
  const { F, links, demand = {}, prices = {}, hours = 8400, latent = 2.0, cwDT = 8, inventory = [] } = ctx;
  const inv = new Map(inventory.map((r) => [r.obj || r.id, r]));
  const steamTotal = Object.values(demand).reduce((a, d) => a + (d.steam || 0), 0);
  const gasTotalMW = Object.values(demand).reduce((a, d) => a + (d.gas || 0), 0);
  const gasCostYr = gasTotalMW * 3.6 * hours * (prices.gas || 0);
  const areaOf = new Map((F.areas || []).map((a) => [a.id, a]));
  return F.equipment.filter((e) => !e.decor && !SKIP.has(e.kind) && !e.scenario).map((e) => {
    const c = (F.catalog || {})[e.kind] || {}, d = demand[e.id] || {}, iv = inv.get(e.id);
    const nets = [...new Set(links.filter((l) => (l.from === e.id || l.to === e.id) && !l.scenario).map((l) => l.net))];
    const elec = d.power || 0, steamKgh = d.steam || 0, thermKW = steamKgh ? (steamKgh / 3600) * latent * 1000 : 0, gasKW = (d.gas || 0) * 1000;
    const cwM3h = d.cool ? (d.cool / (4.186 * cwDT)) * 3.6 : 0;
    const util = iv && iv.stage && isFinite(iv.stage.util) ? iv.stage.util : null;
    const cap = iv && iv.cap ? `${fmt(iv.cap, iv.cap < 10 ? 1 : 0)} ${iv.unit || ""}`.trim() : null;
    const capSpec = (c.specs || []).find(([k]) => /capacity|volume|size/i.test(k));
    const elecMWh = (elec * hours) / 1000, elecCost = elec * hours * (prices.power || 0);
    const gasCost = gasKW ? (gasKW / 1000) * 3.6 * hours * (prices.gas || 0) : 0;
    const steamShare = steamKgh && steamTotal ? (steamKgh / steamTotal) * gasCostYr : 0;
    const main = elec ? ["Electrical", kwTxt(elec), "power"] : gasKW ? ["Fuel", kwTxt(gasKW), "gas"] : steamKgh ? ["Steam", `${fmt(steamKgh)} kg/h`, "steam"] : d.cool ? ["Cooling", `${fmt(cwM3h, 1)} m³/h`, "cool"] : d.water ? ["Water", `${fmt(d.water, 1)} m³/h`, "water"] : d.air ? ["Air", `${fmt(d.air)} Nm³/h`, "air"] : null;
    return {
      id: e.id, item: e, name: ctx.nameOf(e), kind: e.kind, typeName: c.name || e.kind, dept: e.area || "other", deptName: String((areaOf.get(e.area) || {}).name || e.area || "Other").split(":")[0],
      fn: c.fn || null, specs: c.specs || [], qty: 1,
      installed: cap || (capSpec ? `${capSpec[1]}` : null), installedTag: cap ? "e" : capSpec ? capSpec[2] : null,
      operating: cap && util != null ? `${fmt(iv.cap * util, 1)} ${iv.unit || ""}`.trim() : null, util,
      elec, thermKW, steamKgh, cwM3h, coolKW: d.cool || 0, water: d.water || 0, air: d.air || 0, gasKW,
      elecMWh, thermMWh: ((thermKW || gasKW) * hours) / 1000, elecCost, gasCost, steamShare, nets, main
    };
  });
}

export function mountRegister(container, ctx) {
  const { esc, hex } = ctx, T = ctx.tagLabel || { v: "Verified", b: "Benchmark", a: "Assumption", c: "Conceptual", e: "Estimate" };
  const tag = (k) => (k ? `<em class="rg-tag rg-tag--${k}">${esc(T[k] || k)}</em>` : "");
  const tg = ctx.tags || {};
  let rows = buildRows(ctx);
  let q = "", sys = "all", type = "all", energy = "all", selected = null;
  const open = new Set();
  const depts = () => { const order = (ctx.F.areas || []).map((a) => a.id); return [...new Set(rows.map((r) => r.dept))].sort((a, b) => order.indexOf(a) - order.indexOf(b)); };
  const NET = ctx.F.networks || {};
  const types = () => [...new Map(rows.map((r) => [r.kind, r.typeName])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const match = (r) => {
    if (q && !`${r.name} ${r.id} ${r.typeName} ${r.deptName}`.toLowerCase().includes(q)) return false;
    if (sys !== "all" && !r.nets.includes(sys)) return false;
    if (type !== "all" && r.kind !== type) return false;
    if (energy === "any" && !(r.elec || r.steamKgh || r.coolKW || r.water || r.air || r.gasKW)) return false;
    if (energy === "none" && (r.elec || r.steamKgh || r.coolKW || r.water || r.air || r.gasKW)) return false;
    if (energy === "power" && !r.elec) return false; if (energy === "steam" && !r.steamKgh) return false; if (energy === "cool" && !r.coolKW) return false;
    if (energy === "water" && !r.water) return false; if (energy === "air" && !r.air) return false; if (energy === "gas" && !r.gasKW) return false;
    return true;
  };
  const shareBtn = (params, title, text) => `<button type="button" class="rg-ic" data-share data-share-title="${esc(title)}" data-share-text="${esc(text)}" data-share-url="${esc(ctx.shareUrl(params))}" aria-label="Share ${esc(title)}" title="Share">${ICON_SHARE}</button>`;
  const NA = `<span class="rg-na">Not available</span>`;
  const line = (k, v, t) => `<li><span>${esc(k)}</span><b>${v}</b>${t ? tag(t) : ""}</li>`;
  function card(r) {
    const isOpen = open.has("eq:" + r.id), sel = selected === r.id;
    const det = !isOpen ? "" : `<ul class="rg-det">
      ${line("Equipment ID", `<code>${esc(r.id)}</code>`)}${line("Type", esc(r.typeName))}${line("Department", esc(r.deptName))}${line("Quantity", "1")}
      ${r.fn ? `<li class="rg-fn">${esc(r.fn)}</li>` : ""}
      ${line("Installed capacity", r.installed ? esc(r.installed) : NA, r.installed ? r.installedTag : null)}
      ${r.operating ? line("Operating capacity", esc(r.operating), "e") : ""}
      ${r.util != null ? line("Utilization", `${fmt(r.util * 100)} %`, "e") : ""}
      ${r.elec ? line("Electrical demand", kwTxt(r.elec), tg.power || "e") : ""}
      ${r.gasKW ? line("Fuel input (gas)", kwTxt(r.gasKW), tg.gas || "e") : ""}
      ${r.steamKgh ? line("Steam consumption", `${fmt(r.steamKgh)} kg/h`, tg.steam || "e") + line("Thermal demand", kwTxt(r.thermKW), tg.steam || "e") : ""}
      ${r.coolKW ? line("Cooling water", `${fmt(r.cwM3h, 1)} m³/h · ${kwTxt(r.coolKW)}`, tg.cool || "e") : ""}
      ${r.water ? line("Process water", `${fmt(r.water, 1)} m³/h`, tg.water || "e") : ""}
      ${r.air ? line("Compressed air", `${fmt(r.air)} Nm³/h`, tg.air || "e") : ""}
      ${r.elec ? line("Annual electricity", `${fmt(r.elecMWh)} MWh`, "e") : ""}
      ${r.gasKW || r.thermKW ? line(r.gasKW ? "Annual fuel" : "Annual heat", `${fmt(r.thermMWh)} MWh`, "e") : ""}
      ${r.elecCost || r.gasCost ? line("Annual energy cost", `${ctx.currency || "C$"} ${fmt((r.elecCost + r.gasCost) / 1000, 1)}k`, "e") : ""}
      ${r.steamShare ? line("Steam cost (share of boiler fuel)", `${ctx.currency || "C$"} ${fmt(r.steamShare / 1000, 1)}k`, "e") : ""}
      ${r.specs.filter(([k]) => !/capacity/i.test(k)).map(([k, v, t]) => line(k, esc(v), t)).join("")}
      <li class="rg-nets">${r.nets.length ? r.nets.map((n) => `<button type="button" data-rg-sys="${n}"><i style="background:${hex((NET[n] || {}).color || 0x888888)}"></i>${esc(SYS[n] || (NET[n] || {}).name || n)}</button>`).join("") : `<span class="rg-na">No engineering connection in the model</span>`}</li>
      <li class="rg-src">Source: conceptual model (${esc(ctx.facility || "")}) — quantities and loads are estimates and assumptions, not certified specifications or measurements.</li>
    </ul>`;
    return `<li class="rg-card${sel ? " is-sel" : ""}${isOpen ? " is-open" : ""}" data-rg-id="${esc(r.id)}">
      <div class="rg-row"><button type="button" class="rg-main" data-rg-toggle="${esc(r.id)}" aria-expanded="${isOpen}"><span><b>${esc(r.name)}</b><small>${esc(r.id)} · ×1</small></span>${r.main ? `<em class="rg-fig rg-fig--${r.main[2]}">${esc(r.main[1])}</em>` : ""}</button>
      <button type="button" class="rg-ic" data-rg-view="${esc(r.id)}" aria-label="View ${esc(r.name)} in 3D" title="View in 3D">${ICON_EYE}</button>${shareBtn({ eq: r.id }, `${r.name} · ${r.id}`, `${r.name} (${r.id}) in the ${ctx.facility} — conceptual 3D digital twin by 3DNA Industrial.`)}</div>${det}</li>`;
  }
  function draw() {
    const ds = depts(), sysList = [...new Set(rows.flatMap((r) => r.nets))].filter((n) => SYS[n] || NET[n]);
    const head = `<div class="rg-head"><h3>Equipment Register</h3><span>${rows.length} units · ${ds.length} departments</span>${shareBtn({}, `${ctx.facility} · Equipment Register`, `Equipment register of the ${ctx.facility} — conceptual 3D digital twin by 3DNA Industrial.`)}</div>
      <input type="search" class="rg-q" data-rg-q placeholder="Search equipment, ID or department…" aria-label="Search equipment" value="${esc(q)}">
      <div class="rg-filters">
        <select data-rg-f="sys" aria-label="Filter by engineering system"><option value="all">All systems</option>${sysList.map((n) => `<option value="${n}"${sys === n ? " selected" : ""}>${esc(SYS[n] || NET[n].name)}</option>`).join("")}</select>
        <select data-rg-f="type" aria-label="Filter by equipment type"><option value="all">All types</option>${types().map(([k, n]) => `<option value="${esc(k)}"${type === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
        <select data-rg-f="energy" aria-label="Filter by energy consumption">${ENERGY.map(([k, n]) => `<option value="${k}"${energy === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
      </div>
      <div class="rg-acts"><button type="button" data-rg-all>Expand all</button><button type="button" data-rg-none>Collapse all</button><button type="button" data-rg-csv>Export equipment schedule</button></div>`;
    const filtering = q || sys !== "all" || type !== "all" || energy !== "all";
    const body = ds.map((d) => {
      const all = rows.filter((r) => r.dept === d), vis = all.filter(match); if (!vis.length) return "";
      const a = (ctx.F.areas || []).find((x) => x.id === d) || {}, e = all.reduce((s, r) => s + r.elec, 0), th = all.reduce((s, r) => s + r.thermKW + r.gasKW, 0);
      const isOpen = open.has("d:" + d) || filtering;
      return `<div class="rg-dept${isOpen ? " is-open" : ""}" data-rg-dept="${esc(d)}"><div class="rg-dh"><button type="button" data-rg-dtoggle="${esc(d)}" aria-expanded="${isOpen}"><i style="background:${hex(a.color || 0x888888)}"></i><span><b>${esc(all[0].deptName)}</b><small>${all.length} units${e ? ` · ${kwTxt(e)} el.` : ""}${th ? ` · ${kwTxt(th)} th.` : ""}</small></span><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>${shareBtn({ dept: d }, `${all[0].deptName} · ${ctx.facility}`, `${all[0].deptName} department of the ${ctx.facility} — conceptual 3D digital twin by 3DNA Industrial.`)}</div>
        ${isOpen ? `<ul class="rg-list">${vis.map(card).join("")}</ul>` : ""}</div>`;
    }).join("") || `<p class="rg-empty">No equipment matches the filters.</p>`;
    const tot = rows.reduce((s, r) => s + r.elec, 0);
    container.innerHTML = `${head}<div class="rg-body">${body}</div><p class="rg-foot">${kwTxt(tot)} itemised electrical demand ${tag("e")} · own loads only; a department's remaining feeder load sits on its local panel.</p>`;
  }
  container.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.matches("[data-share]")) return;
    if (b.dataset.rgToggle) { const k = "eq:" + b.dataset.rgToggle; open.has(k) ? open.delete(k) : open.add(k); draw(); return; }
    if (b.dataset.rgDtoggle) { const k = "d:" + b.dataset.rgDtoggle; open.has(k) ? open.delete(k) : open.add(k); draw(); return; }
    if (b.dataset.rgView) { selected = b.dataset.rgView; open.add("eq:" + selected); draw(); ctx.onFocus && ctx.onFocus(selected); return; }
    if (b.dataset.rgSys) { sys = b.dataset.rgSys; draw(); ctx.onSystem && ctx.onSystem(sys); return; }
    if (b.matches("[data-rg-all]")) { depts().forEach((d) => open.add("d:" + d)); draw(); return; }
    if (b.matches("[data-rg-none]")) { [...open].forEach((k) => open.delete(k)); draw(); return; }
    if (b.matches("[data-rg-csv]")) { download(); return; }
  });
  container.addEventListener("input", (e) => { if (e.target.matches("[data-rg-q]")) { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; draw(); const i = container.querySelector("[data-rg-q]"); i.focus(); i.setSelectionRange(pos, pos); } });
  container.addEventListener("change", (e) => { const f = e.target.dataset.rgF; if (!f) return; if (f === "sys") sys = e.target.value; if (f === "type") type = e.target.value; if (f === "energy") energy = e.target.value; draw(); if (f === "sys") ctx.onSystem && ctx.onSystem(sys); });

  function csv() {
    const cur = ctx.currency || "C$", head = [`# 3DNA Industrial — Equipment schedule · ${ctx.facility}`, ...(ctx.csvMeta || []).map((m) => `# ${m}`), "# Classification: quantities and loads are conceptual model estimates (E) or assumptions (A); verified public figures marked V. Not certified specifications or measurements.", "# Own loads only: a department's remaining feeder load sits on its local panel (no double counting)."];
    const cols = ["Equipment ID", "Name", "Type", "Department", "Quantity", "Installed capacity", "Operating capacity", "Utilization %", "Electrical kW", "Fuel kW", "Steam kg/h", "Thermal kW", "Cooling water m3/h", "Process water m3/h", "Compressed air Nm3/h", "Annual electricity MWh", "Annual fuel/heat MWh", `Annual energy cost ${cur}`, "Connected systems", "Data classification", "Share link"];
    const q2 = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const n = (v, d = 1) => (v ? +v.toFixed(d) : "");
    const lines = rows.map((r) => [r.id, r.name, r.typeName, r.deptName, 1, r.installed || "Not available", r.operating || "", r.util != null ? Math.round(r.util * 100) : "", n(r.elec), n(r.gasKW, 0), n(r.steamKgh, 0), n(r.thermKW, 0), n(r.cwM3h), n(r.water), n(r.air, 0), n(r.elecMWh, 0), n(r.thermMWh, 0), n(r.elecCost + r.gasCost, 0), r.nets.map((x) => SYS[x] || x).join("; "), "Estimate / assumption (conceptual model)", ctx.shareUrl({ eq: r.id }, true)].map(q2).join(","));
    return [...head, cols.join(","), ...lines].join("\n");
  }
  function download() {
    const blob = new Blob(["﻿" + csv()], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `3dna-equipment-schedule-${(ctx.fileTag || "plant").replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  draw();
  return {
    get rows() { return rows; }, csv,
    has: (id) => rows.some((r) => r.id === id),
    select(id, { scroll = true } = {}) {                       // 3D → register
      selected = id; if (!id) { draw(); return; }
      const r = rows.find((x) => x.id === id); if (!r) { draw(); return; }
      open.add("d:" + r.dept); open.add("eq:" + id); draw();
      if (scroll) { const el = container.querySelector(`[data-rg-id="${CSS.escape(id)}"]`); if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    },
    setSystem(n) { sys = n && (SYS[n] || NET[n]) ? n : "all"; draw(); },
    openDept(d) { open.add("d:" + d); draw(); const el = container.querySelector(`[data-rg-dept="${CSS.escape(d)}"]`); if (el) el.scrollIntoView({ block: "start" }); },
    refresh(next) { Object.assign(ctx, next || {}); rows = buildRows(ctx); draw(); }
  };
}
