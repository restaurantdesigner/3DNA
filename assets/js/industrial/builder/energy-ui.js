/*
 * 3DNA FactoryBuilder — Energy & Process Intelligence: visual layer helpers.
 *   decorateLinks(F, em)            pipe size, particle density and speed of every link from the demand it carries
 *   ENG_VIEWS                       engineering views (networks to show, engine view)
 *   equipmentRows(id, e, em, cfg)   inspection parameters relevant to one equipment item
 *   linkRows(link, em)              inspection parameters of one engineering connection
 *   sankeySvg(sankey)               interactive Sankey diagram (energy sources → conversion → uses → losses / recovery)
 *   applyEnergyToInvest(inv, em)    energy and water costs + optimization investment into the investment estimate
 * Tags: "c" calculated estimate · "a" illustrative assumption · "v" public figure.
 */
import { CARRIER, UNIT, linkFlows, MEASURES } from "./energy.js?v=en1";

const NET_BASE = { steam: 0.3, condensate: 0.18, gas: 0.15, cooling: 0.27, water: 0.19, air: 0.11, recovery: 0.2, co2: 0.13, power: 0.07, control: 0.05, waste: 0.18, fire: 0.2 };
// operating conditions per network (illustrative assumptions)
export const COND = {
  steam: { T: "184 °C", P: "10 bar(g)", medium: "Saturated steam" },
  condensate: { T: "90–105 °C", P: "0.2–12 bar(g)", medium: "Condensate / feedwater" },
  gas: { T: "Ambient", P: "4 bar(g) → 0.3 bar(g) at burners", medium: "Natural gas" },
  cooling: { T: "28 °C supply / 38 °C return", P: "3.5 bar(g)", medium: "Cooling water" },
  water: { T: "12 °C", P: "4 bar(g)", medium: "Treated process water" },
  air: { T: "Ambient, dried", P: "7 bar(g)", medium: "Instrument / plant air" },
  recovery: { T: "75 °C supply / 55 °C return", P: "3 bar(g)", medium: "Hot-water loop" },
  co2: { T: "≈ 30 °C", P: "Near atmospheric", medium: "Scrubbed CO₂" },
  power: { T: "—", P: "400 V / 11 kV", medium: "Electricity" }
};
export const ENG_VIEWS = [
  { id: "full", name: "Full facility", nets: [], view: "realistic" },
  { id: "steam", name: "Steam network", nets: ["gas", "steam", "condensate"], view: "realistic" },
  { id: "power", name: "Electrical network", nets: ["power"], view: "realistic" },
  { id: "cooling", name: "Cooling network", nets: ["cooling"], view: "realistic" },
  { id: "water", name: "Process water", nets: ["water"], view: "realistic" },
  { id: "recovery", name: "Heat recovery", nets: ["recovery", "condensate"], view: "realistic" },
  { id: "thermal", name: "Thermal view", nets: [], view: "thermal" },
  { id: "material", name: "Material flow", nets: ["process", "co2"], view: "realistic" }
];
// networks that form one physical system (for upstream / downstream path highlighting)
export const FAMILY = { steam: ["gas", "steam", "condensate"], condensate: ["steam", "condensate"], gas: ["gas", "steam"], cooling: ["cooling"], water: ["water"], recovery: ["recovery"], power: ["power"], air: ["air"], co2: ["co2"], process: ["process"], waste: ["waste"], fire: ["fire"], control: ["control"] };

const fmt = (v, d = 0) => (v == null || !isFinite(v) ? "—" : v.toLocaleString("en-CA", { minimumFractionDigits: d, maximumFractionDigits: d }));
export const qty = (carrier, v) => { const [u, d] = UNIT[carrier] || ["", 0]; return `${fmt(v, v < 10 && d === 0 ? 1 : d)} ${u}`; };

export function decorateLinks(F, em) {
  const flows = linkFlows(F.links, em.demand);
  const max = {};
  for (const l of F.links) { const fl = flows[l.id]; if (fl) max[l.net] = Math.max(max[l.net] || 0, fl.flow); }
  // closed heat-recovery loop: every leg carries the recovered heat while the measure is on
  if (em.totals.recoveredMW > 0) { const legs = F.links.filter((l) => l.net === "recovery" && flows[l.id] && flows[l.id].flow <= 1e-6); const n = Math.max(1, F.links.filter((l) => l.net === "recovery" && /-C$/.test(l.from)).length); for (const l of legs) flows[l.id].flow = (em.totals.recoveredMW * 1000) / (/^HRX|^HRP-01$/.test(l.from) && /^HRP/.test(l.to) ? 1 : n); for (const l of F.links) { const fl = flows[l.id]; if (fl) max[l.net] = Math.max(max[l.net] || 0, fl.flow); } }
  for (const l of F.links) {
    const fl = flows[l.id], base = NET_BASE[l.net];
    if (!fl || !base) continue;
    const k = max[l.net] > 0 ? Math.sqrt(fl.flow / max[l.net]) : 0;
    l.flow = fl.flow; l.carrier = fl.carrier; l.idle = fl.flow <= 1e-6;
    l.r = l.idle ? base * 0.45 : base * (0.55 + 0.9 * k);
    l.weight = l.idle ? 0.25 : 0.45 + 1.6 * k;
    l.speed = l.idle ? 0.2 : 0.55 + 0.9 * k;
  }
  return flows;
}

const row = (k, v, tag = "c") => ({ k, v, tag });
export function equipmentRows(id, e, em, cfg) {
  const d = em.demand[id] || {}, rows = [], p = em.params, opH = em.opH, f = cfg.fin;
  const kind = e ? e.kind : "";
  const thermalKW = d.steam ? (d.steam * 2.2) / 3.6 : 0;
  if (/^BLR-/.test(id)) {
    const n = Object.keys(em.demand).filter((x) => /^BLR-/.test(x)).length, s = cfg.S.steam;
    rows.push(row("Design capacity", `${fmt(s.unitCap, 0)} t/h steam per boiler`, "a"), row("Operating capacity", `${fmt(em.totals.steamTh / n, 2)} t/h steam`), row("Steam conditions", `${p.steamT} °C · ${p.steamP} bar(g)`, "a"),
      row("Fuel input", `${fmt((d.fuel || 0) * 1000, 0)} kW`), row("Utilization", `${fmt((em.totals.steamTh / n / s.unitCap) * 100, 0)} %`),
      row("Recoverable energy", `${fmt((d.fuel || 0) * 1000 * 0.04, 0)} kW (economiser on flue gas)`, "a"), row("Fuel cost", `C$${fmt((d.fuel || 0) * 3.6 * opH * f.fuelPrice / 1000, 0)} k/year`));
  } else {
    if (d.steam && !/^BLR-/.test(id)) rows.push(row("Steam demand", `${fmt(d.steam, 0)} kg/h`), row("Thermal demand", `${fmt(thermalKW, 0)} kW`), row("Steam conditions", `${p.steamT} °C · ${p.steamP} bar(g) at the header`, "a"));
    if (d.cool) rows.push(row("Cooling duty", `${fmt(d.cool, 0)} kW`), row("Cooling water", `${fmt(d.cool / (4.19 * 10) * 3.6, 1)} m³/h at Δt 10 K`), row("Temperatures", `${p.cwSupplyT} °C supply · ${p.cwReturnT} °C return`, "a"));
    if (d.water) rows.push(row("Water demand", `${fmt(d.water, 1)} m³/h`), row("Water conditions", `${p.waterT} °C · 4 bar(g)`, "a"));
    if (d.fuel) rows.push(row("Fuel", `${fmt(d.fuel * 1000, 0)} kW`));
    if (d.air) rows.push(row("Compressed air", `${fmt(d.air, 0)} Nm³/h at ${p.airP} bar(g)`, "a"));
    if (d.rec) rows.push(row("Recovered heat received", `${fmt(d.rec, 0)} kW`));
    if (d.co2) rows.push(row("CO₂", `${fmt(d.co2, 0)} kg/h`));
    if (/-C$/.test(id) && /^DST-/.test(id)) rows.push(row("Recoverable energy", `${fmt((d.cool || 0) * 0.3, 0)} kW at ≈ ${p.hrT} °C`, "a"));
  }
  if (d.power) rows.push(row("Electrical demand", `${fmt(d.power, d.power < 10 ? 1 : 0)} kW`), row("Electricity cost", `C$${fmt(d.power * opH * f.powerPrice / 1000, 0)} k/year`));
  if (/^(CWP|BFP|CDP|PWP)-[AB]$/.test(id)) rows.push(row("Arrangement", id.endsWith("A") ? "Duty pump" : "Standby pump (N+1)", "a"));
  if (/^(STH|CWS|CWR)-01$/.test(id)) rows.push(row("Function", id === "STH-01" ? "Steam distribution manifold" : id === "CWS-01" ? "Cooling-water supply manifold" : "Cooling-water return manifold", "a"));
  if (id === "DEA-01") rows.push(row("Operating point", "≈ 105 °C · 0.2 bar(g)", "a"), row("Condensate return", `${fmt(em.totals.condRet * 100, 0)} %`, "a"));
  if (id === "CDT-01") rows.push(row("Condensate returned", `${fmt(em.totals.steamTh * 1000 * em.totals.condRet, 0)} kg/h at ≈ ${p.condT} °C`));
  if (steamCost(d, em, f)) rows.push(row("Steam cost", `C$${fmt(steamCost(d, em, f) / 1000, 0)} k/year`));
  return rows;
}
const steamCost = (d, em, f) => (d.steam && em.totals.steamTh > 0 && !d.fuel ? (d.steam / (em.totals.steamTh * 1000)) * em.cost.gas : 0);

export function linkRows(l, em) {
  const c = COND[l.net], rows = [];
  if (c) rows.push(row("Medium", c.medium, "a"));
  rows.push(row("Direction", l.kind === "return" ? "Return" : l.kind === "supply" ? "Supply" : "Forward", null));
  if (l.carrier) rows.push(row("Flow", l.idle ? "No flow in this scenario" : qty(l.carrier, l.flow)));
  if (l.carrier === "steam" && !l.idle) rows.push(row("Thermal power carried", `${fmt(l.flow * 2.2 / 3.6, 0)} kW`));
  if (l.carrier === "cool" && !l.idle) rows.push(row("Water flow", `${fmt(l.flow / (4.19 * 10) * 3.6, 1)} m³/h`));
  if (c) rows.push(row("Temperature", c.T, "a"), row("Pressure", c.P, "a"));
  rows.push(row("Route length", `≈ ${fmt(l.len)} m`, null));
  if (l.carrier === "power" && !l.idle) rows.push(row("Annual energy", `${fmt(l.flow * em.opH / 1000, 0)} MWh`));
  return rows;
}

// Sankey: nodes in columns, link widths ∝ MW; hover shows values (SVG <title>)
export function sankeySvg(sk, W = 340, H = 230) {
  if (!sk.links.length) return "";
  const cols = Math.max(...sk.nodes.map((n) => n.col)) + 1, pad = 8, nw = 9;
  const val = (id) => Math.max(sk.links.filter((l) => l.a === id).reduce((a, l) => a + l.v, 0), sk.links.filter((l) => l.b === id).reduce((a, l) => a + l.v, 0));
  const used = sk.nodes.filter((n) => val(n.id) > 1e-4);
  const scale = Math.min(...Array.from({ length: cols }, (_, c) => { const ns = used.filter((n) => n.col === c); const tot = ns.reduce((a, n) => a + val(n.id), 0); return tot > 0 ? (H - pad * (ns.length + 1)) / tot : Infinity; }));
  const pos = {};
  for (let c = 0; c < cols; c++) { let y = pad; for (const n of used.filter((x) => x.col === c)) { const h = Math.max(2, val(n.id) * scale); pos[n.id] = { x: pad + (c * (W - 2 * pad - nw)) / (cols - 1), y, h, out: y, inn: y }; y += h + pad; } }
  let paths = "";
  for (const l of sk.links) {
    const A = pos[l.a], B = pos[l.b]; if (!A || !B) continue;
    const w = Math.max(1, l.v * scale), y0 = A.out + w / 2, y1 = B.inn + w / 2; A.out += w; B.inn += w;
    const x0 = A.x + nw, x1 = B.x, mx = (x0 + x1) / 2;
    const back = x1 <= x0;
    const d = back ? `M${x0},${y0} C${x0 + 30},${y0} ${x1 - 30},${y1 + 0} ${x1},${y1}` : `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
    paths += `<path d="${d}" stroke="${l.color}" stroke-width="${w.toFixed(1)}" fill="none" stroke-opacity=".42" class="sk-l"><title>${sk.nodes.find((n) => n.id === l.a).name} → ${sk.nodes.find((n) => n.id === l.b).name}: ${fmt(l.v, 2)} MW</title></path>`;
  }
  const nodes = used.map((n) => { const p = pos[n.id], right = n.col >= cols - 1; return `<g class="sk-n"><rect x="${p.x}" y="${p.y}" width="${nw}" height="${p.h}" rx="2"><title>${n.name}: ${fmt(val(n.id), 2)} MW</title></rect><text x="${right ? p.x - 4 : p.x + nw + 4}" y="${p.y + p.h / 2 + 3}" text-anchor="${right ? "end" : "start"}">${n.name}</text></g>`; }).join("");
  return `<svg class="fb-sankey" viewBox="0 0 ${W} ${H}" role="img" aria-label="Energy flow diagram">${paths}${nodes}</svg>`;
}

export function applyEnergyToInvest(inv, em, capexOn) {
  const lines = inv.opexLines.map(([k, v]) => [k, k === "Energy" ? em.cost.gas + em.cost.power + em.cost.chpMaint : k === "Water" ? em.cost.water : v]);
  const opex = lines.reduce((a, x) => a + x[1], 0);
  const capexLines = capexOn && em.capex > 0 ? [...inv.capexLines, ["Energy optimization", em.capex]] : inv.capexLines;
  const capex = capexLines.reduce((a, x) => a + x[1], 0);
  const ebitda = inv.revenue - opex;
  const L = inv.revEth / inv.ethPrice;
  return { ...inv, opexLines: lines, opex, capexLines, capex, ebitda, margin: inv.revenue ? ebitda / inv.revenue : 0, costPerL: L ? opex / L : 0, netCostPerL: L ? (opex - inv.revCo) / L : 0, payback: ebitda > 0 ? capex / ebitda : null };
}
export { MEASURES };
