/*
 * 3DNA FactoryBuilder — Energy & Process Intelligence: conceptual energy and resource model.
 *   energyModel(cfg, layout, { mode, measures }) → demands per equipment and per carrier, network flows,
 *     balance (sources → conversion → consumers → losses / recovery), annual costs, optimization effects
 * Inputs come from the configuration engine (model.configure: production, flows, stages, editable financial
 * assumptions such as thermal MJ/L, electricity kWh/L, water use, energy prices). Splits by consumer, operating-mode
 * factors, temperatures, pressures and the optimization measures are ILLUSTRATIVE ASSUMPTIONS (tag "a"); quantities
 * derived from them are CALCULATED ESTIMATES (tag "c"); the water use per litre is a public figure (tag "v").
 * Mass and energy balances close within these assumptions; nothing here is measured or real-time data.
 */
export const MODES = {
  standby: { name: "Standby", prod: 0, power: 0.12, thermal: 0.05, cooling: 0.05, water: 0.05, note: "Plant ready, no production; base electrical loads, tanks kept warm." },
  startup: { name: "Start-up", prod: 0.3, power: 0.6, thermal: 0.85, cooling: 0.35, water: 0.55, note: "Heating up cookers and columns, filling fermenters; production ramping." },
  normal: { name: "Normal operation", prod: 1, power: 1, thermal: 1, cooling: 1, water: 1, note: "Design throughput at the configured target." },
  peak: { name: "Peak production", prod: null, power: null, thermal: null, cooling: null, water: null, note: "All stages at the bottleneck's maximum sustainable throughput." },
  maintenance: { name: "Maintenance", prod: 0, power: 0.25, thermal: 0.1, cooling: 0.1, water: 0.3, note: "Production stopped; cleaning, inspections, utilities at minimum." },
  optimized: { name: "Energy optimization", prod: 1, power: 1, thermal: 1, cooling: 1, water: 1, optimize: true, note: "Normal throughput with every optimization measure active." }
};
export const MEASURES = {
  heatRecovery: { name: "Heat recovery (condenser heat → mash preheating)", steamCut: 0.18, capexPerMW: 450000, basis: "Assumption: recovered condenser heat at ≈ 75 °C preheats the mash; cuts process steam ≈ 18 %." },
  condensate: { name: "Condensate recovery (60 % → 90 % return)", from: 0.6, to: 0.9, capex: 180000, basis: "Assumption: insulated return line, flash vessel and pumps; hot condensate replaces cold make-up water." },
  water: { name: "Water recirculation (−30 % fresh water)", cut: 0.3, capexPerM3h: 9000, basis: "Assumption: polished condensate and cooling blow-down reuse." },
  chp: { name: "Combined heat and power (gas engine)", elecEff: 0.38, heatEff: 0.45, capexPerKWe: 1400, maintPerMWh: 12, basis: "Assumption: gas engine sized to the average electrical load; exhaust and jacket heat raise steam." }
};
// consumer splits (assumptions)
const THERMAL_SPLIT = { cook: 0.25, liq: 0.10, dist: 0.55, dehy: 0.07, other: 0.03 };
const COOL_SPLIT = { ferm: 0.22, mash: 0.15, cond: 0.58, prod: 0.05 };
const POWER_SPLIT = { grain: 0.05, milling: 0.18, cooking: 0.06, fermentation: 0.14, distillation: 0.08, dehydration: 0.04, coproducts: 0.15, storage: 0.02, cooling: 0.12, air: 0.06, water: 0.05, wastewater: 0.03, admin: 0.02 };
const LATENT = 2.2, CP = 4.19;                 // MJ/kg steam (net, 10 bar(g) saturated → condensate) · kJ/kg·K water

export function energyModel(cfg, layout, { mode = "normal", measures = {} } = {}) {
  const f = cfg.fin, inp = cfg.input, en = cfg.energy, hours = cfg.hours;
  const M = MODES[mode] || MODES.normal;
  const on = { ...measures }; if (M.optimize) for (const k of Object.keys(MEASURES)) on[k] = true;
  const peak = Math.min(1.15, cfg.configuredL / Math.max(1, cfg.producedL));
  const fx = (k) => (mode === "peak" ? peak : M[k]);
  const prodF = fx("prod");
  const hL = (cfg.producedL / inp.days / hours) * prodF;                          // L/h at this mode
  const hLn = cfg.producedL / inp.days / hours;                                  // L/h at normal operation

  // ---------------- thermal side
  const qProcess = (hLn * f.thermal / 3600) * fx("thermal");                     // MW process heat demand (before measures)
  const hrMW = on.heatRecovery ? qProcess * MEASURES.heatRecovery.steamCut : 0;    // recovered heat replaces steam
  const steamHeat = qProcess - hrMW;                                              // MW delivered by steam
  const steamTh = (steamHeat * 3600) / LATENT / 1000;                             // t/h
  const condRet = on.condensate ? MEASURES.condensate.to : MEASURES.condensate.from;
  const sensible = (CP * 80) / 1000;                                              // MJ/kg to heat make-up 10 → 90 °C
  const feedHeatMW = (steamTh * 1000 * (1 - condRet) * sensible) / 3600;          // extra heat for cold make-up
  let boilerHeatMW = steamHeat + feedHeatMW;
  // CHP: electricity on site, its heat raises steam
  const powerBaseKW = (hLn * f.power) * fx("power");
  const chpKWe = on.chp && prodF > 0 ? powerBaseKW * 0.9 : 0;
  const chpFuelMW = chpKWe / 1000 / MEASURES.chp.elecEff, chpHeatMW = Math.min(boilerHeatMW * 0.8, chpFuelMW * MEASURES.chp.heatEff);
  boilerHeatMW -= chpHeatMW;
  const eff = en.eff;
  const boilerFuelMW = boilerHeatMW / eff;
  const electricBoilerKW = inp.energy === "electric" ? boilerFuelMW * 1000 : 0;
  const fuelMW = inp.energy === "electric" ? 0 : boilerFuelMW;                    // gas or biomass input
  const distLossMW = steamHeat * 0.05;
  const flueMW = boilerFuelMW * (1 - eff) + chpFuelMW * (1 - MEASURES.chp.elecEff - MEASURES.chp.heatEff);

  // ---------------- electrical side
  const powerKW = powerBaseKW + electricBoilerKW;
  const gridKW = Math.max(0, powerKW - chpKWe);
  const elecLossKW = powerKW * 0.03;

  // ---------------- cooling and water
  const coolMW = Math.max(0, (hLn * 4.5 / 3600) * fx("cooling") - hrMW * 0.9);
  const freshWater = (hLn * f.waterUse / 1000) * fx("water") * (on.water ? 1 - MEASURES.water.cut : 1);   // m³/h
  const wasteWater = freshWater * 0.3;

  // ---------------- per-equipment demands (by carrier)
  const S = cfg.S, eq = layout.F.equipment;
  const ids = (re) => eq.filter((e) => re.test(e.id)).map((e) => e.id);
  const D = {};                                                                  // id → { steam kg/h, power kW, cool kW, water m³/h, gas MW, air Nm³/h, rec kW, ... }
  const add = (id, k, v) => { if (!id) return; D[id] = D[id] || {}; D[id][k] = (D[id][k] || 0) + v; };
  const spread = (list, k, total) => { if (!list.length) return; for (const id of list) add(id, k, total / list.length); };
  const kgh = (MW) => (MW * 3600) / LATENT;                                       // steam kg/h for a heat duty
  const steamShare = steamHeat / Math.max(1e-9, qProcess);
  spread(ids(/^MSH-\d+$/), "steam", kgh(qProcess * THERMAL_SPLIT.cook * steamShare));
  spread(ids(/^LIQ-01$/), "steam", kgh(qProcess * THERMAL_SPLIT.liq * steamShare));
  spread(ids(/^DST-\d+-S$/), "steam", kgh(qProcess * THERMAL_SPLIT.dist * steamShare));
  spread(ids(/^DHY-\d+-C$/).length ? ids(/^DHY-\d+-C$/) : ids(/^DST-\d+-S$/), "steam", kgh(qProcess * (THERMAL_SPLIT.dehy + THERMAL_SPLIT.other) * steamShare));
  const coolKW = coolMW * 1000;
  spread(ids(/^FHX-\d+$/), "cool", coolKW * COOL_SPLIT.ferm);
  spread(ids(/^COL-01$/), "cool", coolKW * COOL_SPLIT.mash);
  spread(ids(/^DST-\d+-C$/), "cool", coolKW * COOL_SPLIT.cond);
  spread(ids(/^PCL-01$/), "cool", coolKW * COOL_SPLIT.prod);
  // electricity by department, spread over that department's motors
  const motorsOf = (dept, re) => eq.filter((e) => e.area === dept && re.test(e.id)).map((e) => e.id);
  const P = (k) => powerBaseKW * POWER_SPLIT[k];
  spread([...motorsOf("grain", /^(RCV|CLN)-\d+$/)], "power", P("grain"));
  spread(motorsOf("milling", /^MIL-\d+$/), "power", P("milling"));
  spread(motorsOf("cooking", /^(MSH|LIQ|HRP)-\d+$/), "power", P("cooking"));
  spread([...motorsOf("fermentation", /^(FRM|BTP)-\d+$/)], "power", P("fermentation"));
  spread(motorsOf("distillation", /^(DST-\d+-S|RFP-\d+)$/), "power", P("distillation"));
  spread(motorsOf("dehydration", /^(DHY-\d+-C|VAC-\d+)$/), "power", P("dehydration"));
  spread(motorsOf("coproducts", /^CNT-\d+$/), "power", P("coproducts"));
  spread(motorsOf("storage", /^(PTP-\d+|LDG-\d+)$/), "power", P("storage"));
  spread([...ids(/^CWT-T\d+$/), ...ids(/^CWP-[AB]$/)], "power", P("cooling"));
  spread(ids(/^CMP-01$/), "power", P("air"));
  spread([...ids(/^WEL-\d+$/), ...ids(/^ROT-\d+$/), ...ids(/^PWP-[AB]$/)], "power", P("water"));
  spread(ids(/^WWP-01$/), "power", P("wastewater"));
  spread(ids(/^ADM-01$/), "power", P("admin"));
  if (electricBoilerKW) spread(ids(/^BLR-\d+$/), "power", electricBoilerKW);
  spread(ids(/^(BFP|CDP)-[AB]$/), "power", powerBaseKW * 0.015);
  // department panels and the pump house: lighting, ventilation, controls (≈ 1 % of the load each, assumption)
  for (const id of [...ids(/^CAB-[A-Z]+$/), ...ids(/^CWP-01$/)]) add(id, "power", powerBaseKW * 0.01);
  spread(ids(/^BLR-\d+$/), "power", powerBaseKW * 0.03);                         // burner fans and controls (assumption)
  // the per-item loads share the plant electrical load: normalise so they sum exactly to it (no load outside the total)
  { const blr = ids(/^BLR-\d+$/), eb = (id) => (electricBoilerKW && blr.includes(id) ? electricBoilerKW / blr.length : 0);
    const keys = Object.keys(D).filter((id) => D[id].power), sum = keys.reduce((a, id) => a + D[id].power - eb(id), 0), k = sum > 0 ? powerBaseKW / sum : 1;
    for (const id of keys) D[id].power = (D[id].power - eb(id)) * k + eb(id); }
  // boilers take feedwater equal to the steam they raise (condensate + make-up)
  spread(ids(/^BLR-\d+$/), "steam", steamTh * 1000);
  // water users
  spread(ids(/^MSH-\d+$/), "water", freshWater * 0.55);
  spread(ids(/^DEA-01$/), "water", freshWater * 0.12);
  spread(ids(/^CWT-T\d+$/), "water", freshWater * 0.33);
  // fuel, air, recovered heat, CO2
  spread(ids(/^BLR-\d+$/), "fuel", fuelMW);
  spread([...ids(/^DST-\d+-S$/), ...ids(/^DHY-\d+-C$/), ...ids(/^MIL-\d+$/)], "air", 0.012 * hLn * 0.06 + 6);     // Nm³/h (assumption)
  if (hrMW) { spread(ids(/^MSH-\d+$/), "rec", hrMW * 1000); }
  const co2th = (hL * 0.789 * 0.957) / 1000;                                       // t/h CO₂ from fermentation (stoichiometry)
  spread(ids(/^SCR-01$/), "co2", co2th * 1000);                                   // kg/h scrubbed CO₂ available to the recovery skid

  // ---------------- costs (annual, at this mode, operating hours of the configuration)
  const opH = inp.days * hours;
  const costGas = fuelMW * 3.6 * opH * f.fuelPrice + chpFuelMW * 3.6 * opH * ENERGY_PRICE_GAS(f, inp);
  const costPower = gridKW * opH * f.powerPrice;
  const costWater = freshWater * opH * f.waterCost;
  const chpMaint = chpKWe / 1000 * opH * MEASURES.chp.maintPerMWh;
  const annualCost = costGas + costPower + costWater + chpMaint;
  const L = hL * opH;
  const totalInMW = fuelMW + chpFuelMW + gridKW / 1000;
  const mjPerL = hL > 0 ? (totalInMW * 3600) / hL : null;

  // optimization investment (only the measures that are on)
  const capex = (on.heatRecovery ? MEASURES.heatRecovery.capexPerMW * Math.max(0.5, qProcess * MEASURES.heatRecovery.steamCut) : 0) + (on.condensate ? MEASURES.condensate.capex : 0) +
    (on.water ? MEASURES.water.capexPerM3h * (hLn * f.waterUse / 1000) * MEASURES.water.cut : 0) + (on.chp ? MEASURES.chp.capexPerKWe * powerBaseKW * 0.9 : 0);

  // energy distribution by production stage (MW, thermal + electrical)
  const stages = [
    ["Grain & milling", (P("grain") + P("milling")) / 1000, 0],
    ["Mash & liquefaction", P("cooking") / 1000, qProcess * (THERMAL_SPLIT.cook + THERMAL_SPLIT.liq)],
    ["Fermentation", P("fermentation") / 1000, 0],
    ["Distillation", P("distillation") / 1000, qProcess * THERMAL_SPLIT.dist],
    ["Dehydration", P("dehydration") / 1000, qProcess * (THERMAL_SPLIT.dehy + THERMAL_SPLIT.other)],
    ["Co-products", P("coproducts") / 1000, 0],
    ["Utilities", (P("cooling") + P("air") + P("water") + P("wastewater")) / 1000, 0],
    ["Storage & admin", (P("storage") + P("admin")) / 1000, 0]
  ].map(([name, e, t]) => ({ name, elec: e, heat: t }));

  // Sankey (MW): sources → conversion → uses → losses / recovery
  const sankey = { nodes: [], links: [] };
  const N = (id, name, col) => { sankey.nodes.push({ id, name, col }); };
  const LK = (a, b, v, color) => { if (v > 1e-4) sankey.links.push({ a, b, v, color }); };
  N("fuel", inp.energy === "biomass" ? "Biomass" : inp.energy === "electric" ? "Electric boilers" : "Natural gas", 0); N("grid", "Grid electricity", 0); if (on.chp) N("chpf", "Gas to CHP", 0);
  N("boil", "Boilers", 1); if (on.chp) N("chp", "CHP engine", 1); N("elec", "Electrical distribution", 1);
  N("steam", "Steam network", 2); if (hrMW) N("rec", "Heat recovery loop", 2);
  N("proc", "Process heat use", 3); N("drives", "Motors and drives", 3);
  N("cool", "Cooling-tower rejection", 4); N("flue", "Flue-gas losses", 4); N("dloss", "Distribution losses", 4); N("product", "Retained in products", 4);
  const boilIn = inp.energy === "electric" ? 0 : fuelMW;
  LK("fuel", "boil", boilIn, "#f97316"); LK("grid", "elec", gridKW / 1000, "#facc15");
  if (on.chp) { LK("chpf", "chp", chpFuelMW, "#fb923c"); LK("chp", "elec", chpKWe / 1000, "#facc15"); LK("chp", "steam", chpHeatMW, "#f97316"); LK("chp", "flue", chpFuelMW - chpKWe / 1000 - chpHeatMW, "#94a3b8"); }
  if (electricBoilerKW) LK("elec", "boil", electricBoilerKW / 1000, "#facc15");
  LK("boil", "steam", boilerHeatMW, "#f97316"); LK("boil", "flue", boilerFuelMW * (1 - eff), "#94a3b8");
  LK("steam", "proc", steamHeat - distLossMW + Math.max(0, feedHeatMW - feedHeatMW), "#f97316"); LK("steam", "dloss", distLossMW + feedHeatMW, "#cbd5e1");
  if (hrMW) { LK("rec", "proc", hrMW, "#ec4899"); LK("proc", "rec", hrMW, "#ec4899"); }
  LK("elec", "drives", (powerBaseKW - elecLossKW) / 1000, "#facc15"); LK("elec", "dloss", elecLossKW / 1000, "#cbd5e1");
  const procOut = Math.max(0, steamHeat - distLossMW) + hrMW;
  LK("proc", "cool", Math.min(procOut, coolMW), "#3b82f6"); LK("proc", "product", Math.max(0, procOut - coolMW - hrMW), "#a3a3a3");
  LK("drives", "cool", (powerBaseKW - elecLossKW) / 1000 * 0.15, "#3b82f6"); LK("drives", "product", (powerBaseKW - elecLossKW) / 1000 * 0.85, "#a3a3a3");

  return {
    mode, modeInfo: M, measures: on, prodF, hL, opH,
    totals: { powerKW, gridKW, chpKWe, thermalMW: qProcess, steamTh, boilerHeatMW, fuelMW, chpFuelMW, coolMW, freshWater, wasteWater, recoverableMW: hrMW || qProcess * MEASURES.heatRecovery.steamCut, recoveredMW: hrMW, lossesMW: flueMW + distLossMW + elecLossKW / 1000 + feedHeatMW, condRet, co2th, mjPerL },
    cost: { gas: costGas, power: costPower, water: costWater, chpMaint, total: annualCost, perL: L > 0 ? annualCost / L : null },
    capex, stages, sankey, demand: D,
    params: { steamP: 10, steamT: 184, condT: 90, cwSupplyT: 28, cwReturnT: 38, hrT: 75, gasP: 4, airP: 7, waterT: 12 }
  };
}
const ENERGY_PRICE_GAS = (f, inp) => (inp.energy === "biomass" ? 5.0 : f.fuelPrice);

// optimization comparison: conventional (no measures) vs selected measures, at normal operation
export function compareScenarios(cfg, layout, measures) {
  const base = energyModel(cfg, layout, { mode: "normal", measures: {} });
  const opt = energyModel(cfg, layout, { mode: "normal", measures });
  const saving = base.cost.total - opt.cost.total;
  return { base, opt, saving, capex: opt.capex, payback: saving > 0 ? opt.capex / saving : null };
}

// network flows: per link, the demand carried (supply: everything downstream; return: everything upstream)
export const CARRIER = { steam: "steam", condensate: "steam", gas: "fuel", power: "power", cooling: "cool", water: "water", air: "air", recovery: "rec", co2: "co2" };
export const UNIT = { steam: ["kg/h", 0], fuel: ["MW", 2], power: ["kW", 0], cool: ["kW", 0], water: ["m³/h", 1], air: ["Nm³/h", 0], rec: ["kW", 0], co2: ["kg/h", 0] };
export function linkFlows(links, demand) {
  const byNet = {};
  for (const l of links) (byNet[l.net] = byNet[l.net] || []).push(l);
  const out = {};
  for (const [net, ls] of Object.entries(byNet)) {
    const c = CARRIER[net]; if (!c) continue;
    const kids = {}, parents = {};
    // closed loops (cooling, condensate, heat recovery): supply flows walk supply lines only, returns walk return lines only
    for (const l of ls) { if (l.kind === "return") (parents[l.to] = parents[l.to] || []).push(l.from); else (kids[l.from] = kids[l.from] || []).push(l.to); }
    const own = (id) => (demand[id] && demand[id][c]) || 0;
    const memoD = {}, memoU = {};
    const down = (n, seen = new Set()) => { if (n in memoD) return memoD[n]; if (seen.has(n)) return 0; seen.add(n); const v = own(n) + (kids[n] || []).reduce((a, k) => a + down(k, seen), 0); memoD[n] = v; return v; };
    const up = (n, seen = new Set()) => { if (n in memoU) return memoU[n]; if (seen.has(n)) return 0; seen.add(n); const v = own(n) + (parents[n] || []).reduce((a, k) => a + up(k, seen), 0); memoU[n] = v; return v; };
    for (const l of ls) out[l.id] = { carrier: c, flow: l.kind === "return" ? up(l.from) : down(l.to) };
  }
  return out;
}
// complete path through a network: everything upstream of the start and everything downstream of it
export function pathLinks(links, start, nets) {
  const ls = links.filter((l) => nets.includes(l.net));
  const ids = new Set();
  const walk = (node, dir, seen = new Set()) => { if (seen.has(node)) return; seen.add(node); for (const l of ls) { if (dir > 0 && l.from === node) { ids.add(l.id); walk(l.to, dir, seen); } if (dir < 0 && l.to === node) { ids.add(l.id); walk(l.from, dir, seen); } } };
  if (start.link) { ids.add(start.link.id); walk(start.link.to, 1); walk(start.link.from, -1); }
  else { walk(start.node, 1); walk(start.node, -1); }
  return [...ids];
}
