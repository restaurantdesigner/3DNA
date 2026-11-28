/*
 * 3DNA FactoryBuilder — conceptual layout generator.
 *   generateFactory(cfg) → { F, inventory, stats, checks }
 * F follows the factory schema read by ../engine.js (site, roads, rack, areas, equipment, paths, streams,
 * connections, networks, links, catalog …), so the existing procedural equipment library, engineering-network
 * routing, selection and views render the generated plant without any manual modelling.
 *
 * Layout rules (conceptual): a pipe rack runs west → east through the middle of the site; process departments
 * sit north of it in process order (raw material → milling → cooking → fermentation → distillation →
 * dehydration → product storage and loading); co-products, utilities, wastewater, electrical and administration
 * sit south of it. Each department is packed in rows of equipment blocks with clearances; departments are
 * separated by service lanes; a perimeter road, the fence and the site size follow the packed extents.
 */
import ref from "../factories/ethanol.js?v=ind18";
import { DEPARTMENTS } from "./model.js?v=fb2";

const SECOND_ROW = new Set(); const CLR = 4, DEPT_GAP = 12, RACK_W = 10, RACK_CLEAR = 9, ROAD = 8;

export function generateFactory(cfg) {
  const S = cfg.S, prod = cfg.product, inp = cfg.input;
  const scale = (cap, base) => Math.cbrt(cap / base);
  const blocks = Object.fromEntries(Object.keys(DEPARTMENTS).map((k) => [k, []]));
  const inv = [];                                       // inventory rows: one per priced equipment unit / part
  const items = [];                                     // 3D equipment entries
  const E = (id, kind, type, params = {}, extra = {}) => ({ id, kind, type, params, ...extra });
  const blockOf = (dept, w, d, parts, order = 0) => blocks[dept].push({ w, d, parts, order });
  const one = (dept, e, w, d, order = 0) => blockOf(dept, w, d, [{ ...e, dx: 0, dz: 0 }], order);
  const invRow = (id, stage, name, dept, cap, unit, price, installF, obj, extra = {}) => inv.push({ id, stage, name, dept, cap, unit, price, install: price * installF, obj: obj || id, ...extra });
  const st = (id) => S[id];
  const all0 = (type) => { const s0 = Object.values(S).find((x) => x.type === type); return s0 ? Array.from({ length: s0.units }, (_, i) => `${type}-${String(i + 1).padStart(2, "0")}`) : []; };
  const ids = (s) => Array.from({ length: s ? s.units : 0 }, (_, i) => `${s.type}-${String(i + 1).padStart(2, "0")}`);

  // ---------------------------------------------------------------- raw material
  { const s = st("silos"), k = scale(s.unitCap, 600), r = 4.5 * k;
    ids(s).forEach((id, i) => { one("grain", E(id, "bin", "silo", { r, h: 12 * k, hopper: 2.5 }, { n: i + 1 }), 2 * r + 2, 2 * r + 2, 0); invRow(id, s, `Grain storage bin ${i + 1}`, "grain", s.unitCap, s.unit, s.unitCost, s.install, id, { dims: `Ø ${(2 * r).toFixed(1)} × ${(12 * k + 2.5).toFixed(0)} m` }); }); }
  { const s = st("cleaning"); ids(s).forEach((id, i) => { one("grain", E(id, "cleaner", "building", { w: 6, d: 5, h: 5, windows: false, doors: 1, wall: "wallDark" }, { n: i + 1 }), 6, 5, 1); invRow(id, s, `Grain cleaner ${i + 1}`, "grain", s.unitCap, s.unit, s.unitCost, s.install, id, { dims: "6 × 5 × 5 m" }); }); }
  { const s = st("receiving"); ids(s).forEach((id, i) => { const w = 16 + 4 * s.sizeIndex; one("grain", E(id, "receiving", "building", { w, d: 8, h: 7, doors: 2, wall: "wallDark" }, { n: i + 1 }), w, 8, 2); invRow(id, s, `Truck intake pit ${i + 1}`, "grain", s.unitCap, s.unit, s.unitCost, s.install, id, { dims: `${w} × 8 × 7 m` }); }); }
  // ---------------------------------------------------------------- milling
  { const s = st("milling"); ids(s).forEach((id, i) => { const w = 10 + 3 * s.sizeIndex; one("milling", E(id, "mill", "building", { w, d: 9, h: 10, doors: 1 }, { n: i + 1 }), w, 9); invRow(id, s, `Hammer mill line ${i + 1}`, "milling", s.unitCap, s.unit, s.unitCost, s.install, id, { dims: `${w} × 9 × 10 m` }); }); }
  // ---------------------------------------------------------------- cooking
  { const s = st("mash"); ids(s).forEach((id, i) => { const r = 2 * scale(s.unitCap, 40); one("cooking", E(id, "slurry", "tank", { r, h: 4.5, roof: "flat" }, { n: i + 1 }), 2 * r + 2, 2 * r + 2, 0); invRow(id, s, `Slurry system ${i + 1}`, "cooking", s.unitCap, s.unit, s.unitCost, s.install, id); }); }
  { const s = st("liq"), k = scale(s.unitCap, 83); ids(s).forEach((id, i) => { const r = 2.2 * k; one("cooking", E(id, "liq", "tank", { r, h: 5.5 * k, roof: "dome" }, { n: i + 1 }), 2 * r + 2, 2 * r + 2, 1); invRow(id, s, `Liquefaction tank ${i + 1}`, "cooking", s.unitCap, s.unit, s.unitCost, s.install, id, { dims: `Ø ${(2 * r).toFixed(1)} × ${(5.5 * k).toFixed(1)} m` }); }); }
  one("cooking", E("COL-01", "cooler", "exchanger", { r: 0.6, len: 5 }), 6, 2.5, 2);
  // ---------------------------------------------------------------- fermentation
  { const s = st("ferm"), k = scale(s.unitCap, 283), r = 3.6 * k;
    ids(s).forEach((id, i) => { one("fermentation", E(id, "fermenter", "tank", { r, h: 7 * k, roof: "dome", legs: 1.6, agitator: true }, { n: i + 1 }), 2 * r + 2.5, 2 * r + 2.5, 0);
      const hx = id.replace("FRM", "FHX"); one("fermentation", E(hx, "fermcooler", "plateHx", { w: 0.9, l: 1.4 * Math.sqrt(k), h: 2.0, color: "paintBlue" }, { n: i + 1 }), 3.4, 2.4, 0); invRow(hx, null, `Fermenter cooler ${i + 1} (plate heat exchanger)`, "fermentation", null, "", 60000, 0.3, hx, { dims: "≈ 2.2 × 1.0 × 2.2 m" }); invRow(id, s, `Fermenter ${i + 1}`, "fermentation", s.unitCap, s.unit, s.unitCost, s.install, id, { standby: i >= s.n, dims: `Ø ${(2 * r).toFixed(1)} × ${(7 * k + 1.6).toFixed(1)} m` }); });
    const bw = 3 * Math.sqrt(k);
    one("fermentation", E("BWL-01", "beerwell", "tank", { r: bw, h: 7 * Math.sqrt(k), roof: "dome" }), 2 * bw + 2, 2 * bw + 2, 1);
    one("fermentation", E("YST-01", "yeast", "vessel", { r: 1.4, h: 4, legs: 1.2 }), 4, 4, 1);
    one("fermentation", E("SCR-01", "scrubber", "column", { r: 0.7, h: 10, step: 5, mat: "steel" }), 3, 3, 1); }
  // ---------------------------------------------------------------- distillation (parallel trains)
  { const s = st("dist"), k = Math.sqrt(s.unitCap / 20);
    ids(s).forEach((id, i) => {
      blockOf("distillation", 18, 16, [
        { ...E(id, "beercol", "column", { r: 0.95 * k, h: 18, step: 6 }, { n: i + 1 }), dx: -4, dz: -4 },
        { ...E(`${id}-R`, "rectifier", "column", { r: 0.8 * k, h: 20, step: 6 }, { n: i + 1 }), dx: 2, dz: -4 },
        { ...E(`${id}-S`, "structure", "structure", { w: 12, d: 6, levels: 3, lh: 5 }), dx: 0, dz: 3.5 },
        { ...E(`${id}-C`, "condenser", "exchanger", { r: 0.7, len: 5 }), dx: 6.5, dz: 7.5 },
        { ...E(`${id}-V`, "valve", "valve", { color: "cabRed" }), dx: -6, dz: 7.5 }
      ]);
      invRow(`${id}-V`, null, `Steam control valve · distillation train ${i + 1}`, "distillation", null, "", 18000, 0.35, `${id}-V`);
      invRow(id, s, `Distillation train ${i + 1} — beer column`, "distillation", s.unitCap, s.unit, s.unitCost * 0.45, s.install, id, { standby: i >= s.n });
      invRow(`${id}-R`, s, `Distillation train ${i + 1} — rectifier`, "distillation", s.unitCap, s.unit, s.unitCost * 0.35, s.install, `${id}-R`);
      invRow(`${id}-S`, s, `Distillation train ${i + 1} — reboilers, condensers and structure`, "distillation", s.unitCap, s.unit, s.unitCost * 0.2, s.install, `${id}-S`);
    });
    if (prod.polish) one("distillation", E("POL-01", "rectifier", "column", { r: 0.7, h: 16, step: 6 }, { n: 99 }), 4, 4, 1); }
  // ---------------------------------------------------------------- dehydration
  if (st("dehy")) { const s = st("dehy");
    ids(s).forEach((id, i) => { blockOf("dehydration", 12, 14, ["A", "B", "C", "D"].map((p, j) => ({ ...E(`${id}-${p}`, "sieve", "vessel", { r: 0.9 * Math.sqrt(s.unitCap / 2200) ** 0.5, h: 6, mat: "insulation", legs: 1.4 }, { n: i * 4 + j + 1 }), dx: (j % 2) * 6 - 3, dz: Math.floor(j / 2) * 7 - 3.5 })));
      ["A", "B", "C", "D"].forEach((p) => invRow(`${id}-${p}`, s, `Molecular-sieve unit ${i + 1} — vessel ${p}`, "dehydration", s.unitCap, s.unit, s.unitCost / 4, s.install, `${id}-${p}`)); }); }
  one(st("dehy") ? "dehydration" : "distillation", E("PCL-01", "prodcooler", "exchanger", { r: 0.55, len: 4 }), 5, 2.5, 2);
  // ---------------------------------------------------------------- product storage and loading
  one("storage", E("DAY-01", "day", "tank", { r: 1.8, h: 5, roof: "cone" }, { n: 1 }), 5, 5, 0);
  one("storage", E("DAY-02", "day", "tank", { r: 1.8, h: 5, roof: "cone" }, { n: 2 }), 5, 5, 0);
  if (prod.denature) one("storage", E("DEN-01", "denaturant", "tank", { r: 1.6, h: 4, roof: "cone", band: "cabRed" }), 5, 5, 0);
  { const s = st("store"), k = scale(s.unitCap, 500), r = 4.6 * k;
    ids(s).forEach((id, i) => { one("storage", E(id, "tank", "tank", { r, h: 7.5 * k, roof: "cone", label: i === 0 ? "ETHANOL|" + (prod.dehydration ? "99.5 %" : "95 %") : "" }, { n: i + 1, tankFarm: true }), 2 * r + 5, 2 * r + 5, 1); invRow(id, s, `Ethanol storage tank ${i + 1}`, "storage", s.unitCap, s.unit, s.unitCost, s.install, id, { dims: `Ø ${(2 * r).toFixed(1)} × ${(7.5 * k).toFixed(1)} m` }); }); }
  { const s = st("loading"); ids(s).forEach((id, i) => { one("storage", E(id, "loading", "canopy", { w: 12, d: 16, h: 7 }, { n: i + 1 }), 14, 18, 3); invRow(id, s, `Tanker loading bay ${i + 1}`, "storage", s.unitCap, s.unit, s.unitCost, s.install, id, { dims: "12 × 16 m canopy" }); }); }
  // ---------------------------------------------------------------- co-products
  { const s = st("cent"); ids(s).forEach((id, i) => { one("coproducts", E(id, "centrifuge", "centrifuge", { n: 1 }, { n: i + 1 }), 7, 6, 0); invRow(id, s, `Decanter centrifuge ${i + 1}`, "coproducts", s.unitCap, s.unit, s.unitCost, s.install, id, { standby: i >= s.n }); }); }
  one("coproducts", E("TST-01", "tstank", "tank", { r: 2.6, h: 5, roof: "dome" }), 7, 7, 1);
  { const s = st("wdg"); ids(s).forEach((id, i) => { const w = s.unitCap > 300 ? 26 : 18; one("coproducts", E(id, "wdg", "bunker", { w, d: 10, h: 3 }, { n: i + 1 }), w, 10, 2); invRow(id, s, `WDG bunker ${i + 1}`, "coproducts", s.unitCap, s.unit, s.unitCost, s.install, id, { dims: `${w} × 10 m` }); }); }
  // ---------------------------------------------------------------- utilities
  { const s = st("steam"); ids(s).forEach((id, i) => { const w = 7 + 2 * s.sizeIndex; one("utilities", E(id, "boiler", "building", { w, d: 10, h: 9, doors: 1 }, { n: i + 1 }), w, 10, 0); invRow(id, s, `Steam boiler ${i + 1} (${cfg.energy.name.toLowerCase()})`, "utilities", s.unitCap, s.unit, s.unitCost, s.install, id, { standby: i >= s.n, dims: `${w} × 10 × 9 m house` }); });
    one("utilities", E("STK-01", "stack", "stack", { r: 0.9, h: 22 }), 3, 3, 0); }
  { const s = st("cooling"), per = 4, towers = Math.ceil(s.units / per);
    for (let t = 0; t < towers; t++) { const cells = Math.min(per, s.units - t * per), cw = 8 * Math.sqrt(s.unitCap / 1.5); one("utilities", E(`CWT-T${t + 1}`, "cooling", "coolingTower", { cells, cw, d: 9 * Math.sqrt(s.unitCap / 1.5), h: 8 }, { n: t + 1 }), cells * cw + 2, 9 * Math.sqrt(s.unitCap / 1.5) + 2, 1); }
    ids(s).forEach((id, i) => invRow(id, s, `Cooling-tower cell ${i + 1}`, "utilities", s.unitCap, s.unit, s.unitCost, s.install, `CWT-T${Math.floor(i / per) + 1}`, { standby: i >= s.n })); }
  one("utilities", E("CWP-01", "cwpump", "building", { w: 8, d: 5, h: 4, windows: false, doors: 1, wall: "wallDark" }), 8, 5, 1);
  one("utilities", E("CMP-01", "compressor", "building", { w: 8, d: 6, h: 4.5, windows: false, doors: 1, wall: "wallDark" }), 8, 6, 1);
  { const s = st("water"); ids(s).forEach((id, i) => { one("utilities", E(id, "ro", "building", { w: 12, d: 8, h: 6, doors: 1 }, { n: i + 1 }), 12, 8, 2); invRow(id, s, `Reverse-osmosis train ${i + 1}`, "utilities", s.unitCap, s.unit, s.unitCost, s.install, id); }); }
  one("utilities", E("WTK-01", "wtank", "tank", { r: 3, h: 6, roof: "flat" }, { n: 1 }), 7, 7, 2);
  one("utilities", E("WTK-02", "wtank", "tank", { r: 3, h: 6, roof: "flat" }, { n: 2 }), 7, 7, 2);
  { const s = st("wells"); ids(s).forEach((id, i) => { one("utilities", E(id, "well", "wellhead", {}, { n: i + 1 }), 4, 4, 3); invRow(id, s, `Deep well ${i + 1}`, "utilities", s.unitCap, s.unit, s.unitCost, s.install, id); }); }
  if (inp.energy === "biomass") one("utilities", E("FUY-01", "fuelyard", "bunker", { w: 30, d: 14, h: 4 }), 30, 14, 3);
  // ---------------------------------------------------------------- wastewater
  one("wastewater", E("WWP-01", "wwpump", "building", { w: 6, d: 5, h: 4, windows: false, doors: 1, wall: "wallDark" }), 6, 5, 0);
  { const s = st("ww"), k = Math.sqrt(s.unitCap / 15);
    ids(s).forEach((id, i) => { const r = 7 * k; blockOf("wastewater", 2 * r + 18 * k, 2 * r + 2, [{ ...E(id, "clarifier", "clarifier", { r }, { n: i + 1 }), dx: -9 * k, dz: 0 }, { ...E(`${id}-B`, "aeration", "basin", { w: 14 * k, d: 9 * k, h: 3 }, { n: i + 1 }), dx: r + 1, dz: 0 }], 1);
      invRow(id, s, `Wastewater line ${i + 1} — clarifier`, "wastewater", s.unitCap, s.unit, s.unitCost * 0.5, s.install, id); invRow(`${id}-B`, s, `Wastewater line ${i + 1} — aeration basin`, "wastewater", s.unitCap, s.unit, s.unitCost * 0.5, s.install, `${id}-B`); }); }
  // ---------------------------------------------------------------- electrical and fire
  { const s = st("power"); one("electrical", E("SUB-01", "substation", "substation", { w: 14 + 5 * s.units, d: 16, units: s.units }), 14 + 5 * s.units + 2, 18, 0);
    ids(s).forEach((id, i) => invRow(id, s, `Power transformer ${i + 1}`, "electrical", s.unitCap, s.unit, s.unitCost, s.install, "SUB-01", { standby: i >= s.n })); }
  one("electrical", E("MCC-01", "mcc", "building", { w: 10, d: 6, h: 5, windows: false, doors: 1, wall: "wallDark" }), 10, 6, 1);
  one("electrical", E("GEN-01", "egen", "egen", {}), 6, 4, 1);
  one("electrical", E("FWT-01", "firetank", "tank", { r: 5, h: 9, roof: "cone", band: "fireRed" }), 12, 12, 2);
  one("electrical", E("FWP-01", "firepump", "building", { w: 7, d: 5, h: 4, windows: false, doors: 1, wall: "wallDark" }), 7, 5, 2);
  // ---------------------------------------------------------------- administration
  one("admin", E("ADM-01", "admin", "office", { w: 26, d: 13, floors: 3, sign: { title: "3DNA FACTORYBUILDER", sub: "CONCEPTUAL ETHANOL FACILITY" } }), 26, 13, 0);
  one("admin", E("LAB-01", "lab", "office", { w: 13, d: 9, floors: 2 }), 13, 9, 0);
  one("admin", E("PRK-01", "parking", "parking", { w: 30, d: 18, cars: 16 }), 30, 18, 1);
  one("admin", E("GTE-01", "gate", "gatehouse", {}, { rot: Math.PI / 2 }), 6, 6, 1);
  // aux rows (fixed budget items)
  for (const [id, dept, name, price] of cfg.aux) if (price) invRow(id, null, name, dept, null, "", price, 0.35, id);

  // ---------------------------------------------------------------- engineering components (energy and utility systems)
  // Every item below is connected to a network in the engineering graph; prices are illustrative assumptions.
  const comp = (dept, id, kind, type, params, w, d, order, name, price, extra = {}) => { one(dept, E(id, kind, type, params, extra), w, d, order); if (name) invRow(id, null, name, dept, null, "", price, 0.35, id, extra.dims ? { dims: extra.dims } : {}); };
  // steam consumers get a control-valve station; distillation trains get theirs in the train block
  all0("MSH").forEach((m) => comp("cooking", "CV-" + m, "valve", "valve", { color: "cabRed" }, 3.4, 1.6, 0, `Steam control valve · ${m}`, 18000));
  comp("cooking", "CV-LIQ-01", "valve", "valve", { color: "cabRed" }, 3.4, 1.6, 1, "Steam control valve · liquefaction", 18000);
  comp("cooking", "HRX-01", "hrx", "plateHx", { w: 1.1, l: 2.2, h: 2.4, color: "paintGreen" }, 3.6, 2.4, 2, "Heat-recovery exchanger (condenser heat → mash)", 0, { dims: "option — priced in Energy optimization" });
  comp("cooking", "HRP-01", "hrpump", "pump", { color: "paintGreen" }, 3, 2, 2, "Heat-recovery loop pump", 0);
  comp("fermentation", "BTP-01", "xferpump", "pump", { color: "paintBlue" }, 3, 2, 1, "Beer transfer pump", 25000);
  comp("storage", "PTP-01", "xferpump", "pump", { color: "paintBlue" }, 3, 2, 0, "Product transfer pump", 25000);
  comp("coproducts", "CO2-01", "co2skid", "vessel", { r: 1.2, h: 5, legs: 1.2, mat: "white" }, 4, 4, 1, "CO₂ recovery skid (option)", 0, { dims: "option — not in the base budget" });
  // steam plant: gas metering, steam header with flow meter, feedwater and condensate stations
  if (inp.energy === "gas") comp("utilities", "GMS-01", "gasskid", "gasSkid", {}, 6, 3.6, 0, "Gas pressure-reduction and metering skid", 150000);
  comp("utilities", "FMS-01", "meter", "meter", { color: "cabRed" }, 2, 1.2, 0, "Steam flow meter", 12000);
  comp("utilities", "STH-01", "header", "header", { len: 7, branches: Math.min(6, 2 + all0("DST").length + all0("MSH").length), color: "cabRed" }, 7.6, 1.6, 0, "Steam distribution header", 45000);
  comp("utilities", "DEA-01", "deaerator", "deaerator", { r: 1.0, len: 5 }, 6.2, 2.8, 1, "Deaerator and feedwater tank", 220000);
  for (const x of ["A", "B"]) comp("utilities", "BFP-" + x, "bfpump", "pump", { color: "cabRed" }, 2.8, 1.8, 1, `Boiler feed pump ${x}`, 28000);
  comp("utilities", "CDT-01", "condtank", "tank", { r: 1.3, h: 3, roof: "dome", ladder: false }, 3.4, 3.4, 1, "Condensate receiver tank", 40000);
  for (const x of ["A", "B"]) comp("utilities", "CDP-" + x, "cdpump", "pump", { color: "paintBlue" }, 2.8, 1.8, 1, `Condensate return pump ${x}`, 18000);
  // cooling water: duty / standby pumps, supply and return headers
  for (const x of ["A", "B"]) comp("utilities", "CWP-" + x, "cwpumpu", "pump", { color: "paintBlue" }, 2.8, 1.8, 2, `Cooling-water pump ${x}`, 35000);
  comp("utilities", "CWS-01", "header", "header", { len: 6, branches: 4, color: "paintBlue" }, 6.6, 1.6, 2, "Cooling-water supply header", 30000);
  comp("utilities", "CWR-01", "header", "header", { len: 6, branches: 4, color: "paintBlue", y: 1.2 }, 6.6, 1.6, 2, "Cooling-water return header", 30000);
  // process water: pumps and meter; compressed air receiver
  for (const x of ["A", "B"]) comp("utilities", "PWP-" + x, "pwpump", "pump", { color: "paintGreen" }, 2.8, 1.8, 3, `Process-water pump ${x}`, 15000);
  comp("utilities", "FMW-01", "meter", "meter", { color: "paintGreen" }, 2, 1.2, 3, "Process-water flow meter", 8000);
  comp("utilities", "ART-01", "receiver", "vessel", { r: 0.8, h: 3, legs: 0.8, mat: "white" }, 2.4, 2.4, 1, "Compressed-air receiver", 22000);

  // ---------------------------------------------------------------- pack departments
  const placed = {}, areaBox = {};
  const pack = (dept, x0, side) => {
    const list = blocks[dept].sort((a, b) => a.order - b.order);
    if (!list.length) return 0;
    const area = list.reduce((a, b) => a + (b.w + CLR) * (b.d + CLR), 0);
    const maxW = Math.max(...list.map((b) => b.w + CLR));
    const W = Math.max(maxW, Math.min(90, Math.sqrt(area) * 1.15));
    let x = 0, z = 0, rowD = 0, usedW = 0;
    const sgn = side === "n" ? -1 : 1, z0 = sgn * (RACK_W / 2 + RACK_CLEAR);
    let order = list[0].order;
    for (const b of list) {
      // one row per department, facing the pipe rack: nothing stands between an item and the rack, so the
      // conceptual pipe routes (item → rack lane) never pass through other equipment; bigger plants grow longer
      if (x > 0 && SECOND_ROW.has(b.parts[0].kind)) { /* low items may share a second row */ }
      order = b.order;
      const cx = x0 + x + (b.w + CLR) / 2, cz = z0 + sgn * (z + (b.d + CLR) / 2);
      for (const p of b.parts) { const { dx, dz, ...e } = p; e.pos = [cx + dx, cz + sgn * -dz]; e.area = dept; items.push(e); placed[e.id] = e; }
      x += b.w + CLR; usedW = Math.max(usedW, x); rowD = Math.max(rowD, b.d + CLR);
    }
    z += rowD;
    areaBox[dept] = { x: [x0, x0 + usedW], z: side === "n" ? [z0 - z, z0] : [z0, z0 + z] };
    return usedW;
  };
  const north = ["grain", "milling", "cooking", "fermentation", "distillation", "dehydration", "storage"], south = ["admin", "utilities", "coproducts", "wastewater", "electrical"];
  let xn = 0; for (const d of north) { const w = pack(d, xn, "n"); if (w) xn += w + DEPT_GAP; }
  // south row: utilities sit opposite the process core (cooking → distillation) so steam, cooling and water runs stay short
  const rowW = (d) => blocks[d].reduce((a, b) => a + b.w + CLR, 0);
  const core = ["cooking", "fermentation", "distillation"].filter((d) => areaBox[d]);
  const coreC = core.length ? (Math.min(...core.map((d) => areaBox[d].x[0])) + Math.max(...core.map((d) => areaBox[d].x[1]))) / 2 : xn / 2;
  // fill the space left of utilities with the south departments that fit (largest first); the rest follow it
  const room = Math.max(0, coreC - rowW("utilities") / 2 - DEPT_GAP), others = south.filter((d) => d !== "utilities" && blocks[d].length).sort((a, b) => rowW(b) - rowW(a));
  const left = []; let used = 0; for (const d of others) if (used + rowW(d) + DEPT_GAP <= room) { left.push(d); used += rowW(d) + DEPT_GAP; }
  const southOrder = [...south.filter((d) => left.includes(d)), "utilities", ...south.filter((d) => d !== "utilities" && !left.includes(d))];
  let xs = coreC - rowW("utilities") / 2 - used; const xs0 = xs;
  for (const d of southOrder) { const w = pack(d, xs, "s"); if (w) xs += w + DEPT_GAP; }
  const minX = Math.min(0, xs0), maxX = Math.max(xn, xs) - DEPT_GAP, width = maxX - minX;
  // centre on x = 0
  const shift = -(minX + width / 2);
  for (const e of items) e.pos = [e.pos[0] + shift, e.pos[1]];
  for (const b of Object.values(areaBox)) b.x = [b.x[0] + shift, b.x[1] + shift];

  // ---------------------------------------------------------------- site, roads, rack, fence
  const zs = Object.values(areaBox).flatMap((b) => b.z), X0 = minX + shift - 6, X1 = minX + shift + width + 6, Z0 = Math.min(...zs) - 4, Z1 = Math.max(...zs) + 4;
  const rx0 = X0 - ROAD / 2 - 4, rx1 = X1 + ROAD / 2 + 4, rz0 = Z0 - ROAD / 2 - 4, rz1 = Z1 + ROAD / 2 + 4;
  const site = { x: [rx0 - ROAD / 2 - 6, rx1 + ROAD / 2 + 6], z: [rz0 - ROAD / 2 - 6, rz1 + ROAD / 2 + 6] };
  const fence = { x: [site.x[0] - 2, site.x[1] + 2], z: [site.z[0] - 2, site.z[1] + 2] };
  const roads = [
    { x: (rx0 + rx1) / 2, z: rz0, w: rx1 - rx0 + ROAD, d: ROAD }, { x: (rx0 + rx1) / 2, z: rz1, w: rx1 - rx0 + ROAD, d: ROAD },
    { x: rx0, z: (rz0 + rz1) / 2, w: ROAD, d: rz1 - rz0, lines: false }, { x: rx1, z: (rz0 + rz1) / 2, w: ROAD, d: rz1 - rz0, lines: false }
  ];
  const procX = north.filter((d) => areaBox[d]).flatMap((d) => areaBox[d].x), utilX = south.filter((d) => areaBox[d]).flatMap((d) => areaBox[d].x);
  const rack = { x: [Math.min(...procX, ...utilX) + 2, Math.max(...procX, ...utilX) - 2], z: 0, w: RACK_W, tiers: [6, 8.2, 10.4], bay: 7 };
  items.push({ id: "RCK-01", kind: "rack", type: "pipeRack", pos: [(rack.x[0] + rack.x[1]) / 2, 0], params: { len: rack.x[1] - rack.x[0], w: RACK_W, tiers: rack.tiers, bay: 7 }, area: "utilities" });
  // bund around the tank farm
  const tanks = items.filter((e) => e.tankFarm);
  if (tanks.length) { const r = tanks[0].params.r + 3, xs2 = tanks.map((t) => t.pos[0]), zs2 = tanks.map((t) => t.pos[1]); items.push({ id: "BND-01", kind: "bund", type: "bund", pos: [(Math.min(...xs2) + Math.max(...xs2)) / 2, (Math.min(...zs2) + Math.max(...zs2)) / 2], params: { w: Math.max(...xs2) - Math.min(...xs2) + 2 * r, d: Math.max(...zs2) - Math.min(...zs2) + 2 * r, h: 1.2 }, area: "storage" }); }
  // local control panels and hydrants: one per department, at the rack side of the department
  const cabinets = [], hydrants = [];
  for (const [d, b] of Object.entries(areaBox)) {
    const side = DEPARTMENTS[d].side, zEdge = side === "n" ? -(RACK_W / 2 + 3) : RACK_W / 2 + 3;
    const cab = { id: `CAB-${d.slice(0, 3).toUpperCase()}`, kind: "cabinet", type: "cabinet", pos: [b.x[0] + 3, zEdge], params: {}, area: d }; items.push(cab); cabinets.push(cab); placed[cab.id] = cab;
    const hyd = { id: `HYD-${d.slice(0, 3).toUpperCase()}`, kind: "hydrant", type: "hydrant", pos: [b.x[1] - 3, zEdge], params: {}, area: d }; items.push(hyd); hydrants.push(hyd); placed[hyd.id] = hyd;
  }
  // decor: lamps along the main walkway, trees on the verges, vehicles on the perimeter road
  const lampN = Math.max(3, Math.floor(width / 40));
  for (let i = 0; i <= lampN; i++) items.push({ id: `LMP-${i}`, kind: "lamp", type: "lamp", pos: [minX + shift + (width * i) / lampN, RACK_W / 2 + 4.6], params: { h: 8 }, decor: true, area: "admin", rot: Math.PI / 2 });
  const treeN = Math.floor((rx1 - rx0) / 14);
  for (let i = 0; i <= treeN; i++) { items.push({ id: `TRS-${i}`, kind: "tree", type: "tree", pos: [rx0 + 7 + i * 14, rz1 + ROAD / 2 + 3], params: { s: 0.85, seed: i }, decor: true, area: "admin" }); items.push({ id: `TRN-${i}`, kind: "tree", type: "tree", pos: [rx0 + 7 + i * 14, rz0 - ROAD / 2 - 3], params: { s: 0.8, seed: i + 50 }, decor: true, area: "admin" }); }
  const ld = placed["LDG-01"], rc = placed["RCV-01"];
  const vehicles = [];
  if (ld) { items.push({ id: "TRK-01", kind: "truck", type: "truck", pos: [ld.pos[0], rz0], params: {}, area: "storage" }, { id: "TRK-02", kind: "truck", type: "truck", pos: [ld.pos[0], rz0], params: {}, area: "storage" });
    vehicles.push({ ids: ["TRK-01", "TRK-02"], path: [[rx0, rz1], [rx0, rz0], [ld.pos[0], rz0], [rx1, rz0], [rx1, rz1]], stopAt: 2, stop: 7, speed: 10 }); }
  if (rc) { items.push({ id: "GTR-01", kind: "graintruck", type: "grainTruck", pos: [rc.pos[0], rz0], params: {}, area: "grain" });
    vehicles.push({ ids: ["GTR-01"], path: [[rx1, rz1], [rx0, rz1], [rx0, rz0], [rc.pos[0], rz0], [rx1, rz0]], stopAt: 3, stop: 8, speed: 9 }); }

  // ---------------------------------------------------------------- process connections (production network)
  const has = (id) => !!placed[id];
  const all = (prefix) => Object.keys(placed).filter((id) => new RegExp(`^${prefix}-\\d{2}$`).test(id)).sort();
  // straight (direct) routes only for neighbours in the same department; longer runs go up to the pipe rack
  const same = (a, b) => placed[a] && placed[b] && placed[a].area === placed[b].area && Math.hypot(placed[a].pos[0] - placed[b].pos[0], placed[a].pos[1] - placed[b].pos[1]) < 13;
  const conns = [];
  const C = (from, to, stream, extra = {}) => { if (has(from) && has(to) && from !== to) conns.push({ id: `PR-${String(conns.length + 1).padStart(3, "0")}`, from, to, stream, direct: same(from, to), ...extra }); };
  const bins = all("SIL"), cleaners = all("CLN"), mills = all("MIL"), mash = all("MSH"), liqs = all("LIQ"), ferms = all("FRM"), trains = all("DST"), sieves = all("DHY"), cents = all("CNT"), tanksL = all("TNK"), bays = all("LDG"), wdgs = all("WDG");
  all("RCV").forEach((r) => bins.forEach((b, i) => { if (i % all("RCV").length === all("RCV").indexOf(r)) C(r, b, "grain"); }));
  bins.forEach((b, i) => C(b, cleaners[i % cleaners.length], "grain"));
  cleaners.forEach((c, i) => C(c, mills[i % mills.length], "grain"));
  mills.forEach((m, i) => C(m, mash[i % mash.length], "mash"));
  mash.forEach((m) => C(m, liqs[0], "mash"));
  liqs.forEach((l, i) => { if (i) C(liqs[i - 1], l, "mash"); });
  C(liqs[liqs.length - 1], "COL-01", "mash");
  ferms.forEach((f) => C("COL-01", f, "mash"));
  if (ferms[0]) { C("YST-01", ferms[0], "mash"); C(ferms[0], "SCR-01", "co2", { fromPort: "in" }); }
  ferms.forEach((f) => C(f, "BWL-01", "beer"));
  trains.forEach((t) => { C("BWL-01", t, "beer"); C(t, `${t}-R`, "ethanol"); cents.forEach((c, i) => { if (i % trains.length === trains.indexOf(t)) C(t, c, "stillage", { fromPort: "bottom" }); }); });
  const rectifiers = trains.map((t) => `${t}-R`);
  const afterDist = has("POL-01") ? "POL-01" : null;
  if (afterDist) rectifiers.forEach((r) => C(r, "POL-01", "ethanol"));
  const dhyUnits = [...new Set(Object.keys(placed).filter((id) => /^DHY-\d{2}-[A-D]$/.test(id)).map((id) => id.slice(0, 6)))];
  if (dhyUnits.length) { dhyUnits.forEach((u, i) => { (afterDist ? [afterDist] : rectifiers).forEach((r, j) => { if (j % dhyUnits.length === i || afterDist) C(r, `${u}-C`, "ethanol"); }); C(`${u}-D`, "PCL-01", "ethanol"); }); }
  else (afterDist ? [afterDist] : rectifiers).forEach((r) => C(r, "PCL-01", "ethanol"));
  C("PCL-01", "DAY-01", "ethanol"); C("DAY-01", "DAY-02", "ethanol", { direct: true });
  tanksL.forEach((t) => C("DAY-02", t, "ethanol"));
  bays.forEach((b, i) => C(tanksL[i % tanksL.length], b, "ethanol"));
  if (has("DEN-01")) bays.forEach((b) => C("DEN-01", b, "denat"));
  cents.forEach((c, i) => { C(c, "TST-01", "thin"); C(c, wdgs[i % wdgs.length], "stillage"); });

  // ---------------------------------------------------------------- engineering networks
  // Each link: network, source, destination, purpose, direction (supply / return). Flows, sizes and animation are
  // assigned afterwards from the energy model (builder/energy.js), so every visible line carries a defined demand.
  const links = [];
  const CODE = { power: "EL", control: "CT", steam: "ST", condensate: "CD", gas: "NG", cooling: "CW", water: "WT", recovery: "HR", air: "CA", co2: "C2", waste: "WW", fire: "FW" };
  const Lk = (net, from, to, name, extra = {}) => { if (has(from) && has(to) && from !== to) links.push({ id: `${CODE[net] || net.toUpperCase().slice(0, 2)}-${String(links.filter((l) => l.net === net).length + 1).padStart(3, "0")}`, net, from, to, name, direct: same(from, to), ...extra }); };
  const boilers = all("BLR"), towers = Object.keys(placed).filter((id) => /^CWT-T\d+$/.test(id));
  const steamUsers = [...mash, liqs[0], ...trains.map((t) => `${t}-S`), ...dhyUnits.map((u) => `${u}-C`)].filter(Boolean);
  const valveOf = (u) => (/^DST-\d+-S$/.test(u) ? u.replace(/-S$/, "-V") : has("CV-" + u) ? "CV-" + u : null);
  // natural gas → boilers
  boilers.forEach((bl) => Lk("gas", "GMS-01", bl, "Natural gas to boiler burner", { kind: "supply" }));
  // steam: boilers → meter → header → control valves → consumers
  boilers.forEach((bl) => Lk("steam", bl, "FMS-01", "Steam from boiler", { kind: "supply" }));
  Lk("steam", "FMS-01", "STH-01", "Steam to distribution header", { kind: "supply" });
  steamUsers.forEach((u) => { const v = valveOf(u); if (v) { Lk("steam", "STH-01", v, "Steam branch", { kind: "supply" }); Lk("steam", v, u, "Controlled steam supply", { kind: "supply" }); } else Lk("steam", "STH-01", u, "Steam branch", { kind: "supply" }); });
  // condensate and boiler feedwater: consumers → receiver → return pumps → deaerator → feed pumps → boilers
  steamUsers.forEach((u) => Lk("condensate", u, "CDT-01", "Condensate return", { kind: "return" }));
  ["CDP-A", "CDP-B"].forEach((p) => { Lk("condensate", "CDT-01", p, "Condensate to pump", { kind: "return" }); Lk("condensate", p, "DEA-01", "Condensate to deaerator", { kind: "return" }); });
  ["BFP-A", "BFP-B"].forEach((p) => { Lk("condensate", "DEA-01", p, "Feedwater to pump", { kind: "supply" }); boilers.forEach((bl) => Lk("condensate", p, bl, "Boiler feedwater", { kind: "supply" })); });
  // electricity: substation → MCC → department panels → motors
  Lk("power", "SUB-01", "MCC-01", "Main feeder (MV)"); Lk("power", "GEN-01", "MCC-01", "Standby generator feeder");
  cabinets.forEach((c) => Lk("power", "MCC-01", c.id, `LV feeder · ${DEPARTMENTS[c.area].name}`));
  const motorRe = /^(RCV|CLN|MIL|MSH|FRM|CNT|BTP|PTP|HRP|LDG)-\d+$|^DST-\d+-S$|^DHY-\d+-C$/;
  Object.values(placed).filter((e) => motorRe.test(e.id)).forEach((e) => { const cab = cabinets.find((c) => c.area === e.area); if (cab) Lk("power", cab.id, e.id, "Motor feeder", { motor: true }); });
  [...boilers, "CWP-A", "CWP-B", "BFP-A", "BFP-B", "CDP-A", "CDP-B", "PWP-A", "PWP-B", "CMP-01", ...all("ROT"), ...all("WEL"), "WWP-01", "FWP-01", "ADM-01", ...towers].forEach((id) => Lk("power", "MCC-01", id, "LV feeder · utilities", { motor: /-[AB]$|^WEL|^CMP/.test(id) }));
  // automation and control
  Lk("power", "MCC-01", "CWP-01", "LV feeder · pump house (lighting, ventilation, controls)");
  cabinets.forEach((c) => Lk("control", "ADM-01", c.id, "Control network")); ["MCC-01", "FWP-01", ...boilers, "STH-01", "DEA-01"].forEach((id) => Lk("control", "ADM-01", id, "Control network"));
  // cooling water: tower basins → pumps → supply header → consumers → return header → towers
  towers.forEach((t) => ["CWP-A", "CWP-B"].forEach((p) => Lk("cooling", t, p, "Cold-water basin to pump", { kind: "supply" })));
  ["CWP-A", "CWP-B"].forEach((p) => Lk("cooling", p, "CWS-01", "Pump discharge to supply header", { kind: "supply" }));
  const coolUsers = [...ferms.map((x) => x.replace("FRM", "FHX")), "COL-01", "PCL-01", ...trains.map((t) => `${t}-C`)].filter((id) => has(id));
  coolUsers.forEach((u) => { Lk("cooling", "CWS-01", u, "Cooling water supply", { kind: "supply" }); Lk("cooling", u, "CWR-01", "Warm cooling water return", { kind: "return" }); });
  towers.forEach((t) => Lk("cooling", "CWR-01", t, "Return to cooling tower", { kind: "return" }));
  // process water: wells → RO → meter → storage → pumps → users; make-up to deaerator and towers
  all("WEL").forEach((w) => Lk("water", w, all("ROT")[0], "Raw well water"));
  all("ROT").forEach((r) => Lk("water", r, "FMW-01", "Treated water"));
  Lk("water", "FMW-01", "WTK-01", "Treated water to storage"); Lk("water", "WTK-01", "WTK-02", "Storage balance line");
  ["PWP-A", "PWP-B"].forEach((p) => Lk("water", "WTK-01", p, "Suction to process-water pump"));
  mash.forEach((m) => ["PWP-A", "PWP-B"].forEach((p) => Lk("water", p, m, "Process water to mashing")));
  Lk("water", "WTK-02", "DEA-01", "Boiler make-up water"); towers.forEach((t) => Lk("water", "WTK-02", t, "Cooling-tower make-up"));
  // heat recovery (closed loop): condensers → recovery exchanger → mash; loop pump returns the water
  trains.forEach((t) => { Lk("recovery", `${t}-C`, "HRX-01", "Recovered condenser heat (hot water)", { kind: "supply" }); Lk("recovery", "HRP-01", `${t}-C`, "Cooled loop water back to condenser", { kind: "return" }); });
  Lk("recovery", "HRX-01", "HRP-01", "Loop water to circulation pump", { kind: "return" });
  mash.forEach((m) => Lk("recovery", "HRX-01", m, "Mash preheating", { kind: "supply" }));
  // compressed air: compressor → receiver → users
  Lk("air", "CMP-01", "ART-01", "Compressed air to receiver");
  trains.forEach((t) => Lk("air", "ART-01", `${t}-S`, "Instrument air · distillation")); dhyUnits.forEach((u) => Lk("air", "ART-01", `${u}-C`, "Instrument air · molecular sieve")); mills.forEach((m) => Lk("air", "ART-01", m, "Plant air · dust filters"));
  // CO₂: fermenter off-gas → scrubber (process) → recovery skid
  Lk("co2", "SCR-01", "CO2-01", "Scrubbed CO₂ to recovery skid (option)");
  // wastewater and fire protection
  Lk("waste", "BWL-01", "WWP-01", "Process drains"); boilers.forEach((bl) => Lk("waste", bl, "WWP-01", "Boiler blow-down")); all("ROT").forEach((r) => Lk("waste", r, "WWP-01", "RO reject"));
  all("WWT").forEach((c) => { Lk("waste", "WWP-01", c, "To clarifier"); Lk("waste", c, `${c}-B`, "To aeration basin"); });
  Lk("fire", "FWT-01", "FWP-01", "Fire-water suction"); hydrants.forEach((h) => Lk("fire", "FWP-01", h.id, `Hydrant · ${DEPARTMENTS[h.area].name}`));
  // material transfer pumps on the production line
  if (has("BTP-01")) C("BWL-01", "BTP-01", "beer"); if (has("PTP-01") && tanksL[0]) C(tanksL[0], "PTP-01", "ethanol");

  // ---------------------------------------------------------------- factory object
  const areas = Object.entries(areaBox).map(([id, b]) => ({ id, step: DEPARTMENTS[id].step, color: DEPARTMENTS[id].color, x: [b.x[0] - 2, b.x[1] + 2], z: [b.z[0] - 2, b.z[1] + 2], name: DEPARTMENTS[id].name, desc: `${DEPARTMENTS[id].name} — generated by the conceptual layout rules.` })).sort((a, b) => a.step - b.step);
  const NETS = {
    ...ref.networks,
    process: { ...ref.networks.process, name: "Material & product flow" },
    steam: { ...ref.networks.steam, name: "Steam generation & distribution", desc: "Saturated steam from the boilers through the meter and header to control valves at every consumer." },
    condensate: { name: "Condensate return & feedwater", color: 0xfdba74, style: "insulated", tier: 1, r: 0.18, desc: "Condensate from every consumer to the receiver, return pumps, deaerator and boiler feed pumps." },
    gas: { name: "Natural gas supply", color: 0xfde047, style: "pipe", tier: 1, r: 0.16, desc: "Gas from the pressure-reduction and metering skid to the boiler burners." },
    recovery: { name: "Heat recovery loop", color: 0xec4899, style: "insulated", tier: 1, r: 0.2, desc: "Closed hot-water loop: condenser heat preheats the mash; the loop pump returns the cooled water." },
    co2: { name: "CO₂ recovery", color: 0xcbd5e1, style: "pipe", tier: 1, r: 0.14, desc: "Scrubbed fermentation CO₂ to a recovery skid (option)." }
  };
  const catalog = { ...ref.catalog,
    valve: { name: "Control-valve station", fn: "Globe control valve with actuator, isolating valves and bypass — regulates the supply to one consumer.", specs: [] },
    header: { name: "Distribution header", fn: "Manifold that splits the supply into branches for individual consumers.", specs: [] },
    fermcooler: { name: "Fermenter cooler", fn: "Plate heat exchanger: cooling water removes the heat released by fermentation.", specs: [] },
    hrx: { name: "Heat-recovery exchanger", fn: "Transfers condenser heat into the incoming mash (closed hot-water loop).", specs: [] },
    hrpump: { name: "Heat-recovery loop pump", fn: "Circulates the closed hot-water loop between condensers and the recovery exchanger.", specs: [] },
    xferpump: { name: "Transfer pump", fn: "Moves beer or finished ethanol between process steps.", specs: [] },
    co2skid: { name: "CO₂ recovery skid", fn: "Compresses and purifies fermentation CO₂ for sale or use (option).", specs: [] },
    gasskid: { name: "Gas metering skid", fn: "Pressure reduction, filtration and fiscal metering of natural gas.", specs: [] },
    meter: { name: "Flow meter", fn: "Measures the flow in a main line for energy accounting.", specs: [] },
    deaerator: { name: "Deaerator", fn: "Removes dissolved oxygen from feedwater and stores it hot for the boilers.", specs: [] },
    bfpump: { name: "Boiler feed pump", fn: "Pumps deaerated feedwater into the boilers (duty / standby).", specs: [] },
    condtank: { name: "Condensate receiver", fn: "Collects condensate returned from the consumers.", specs: [] },
    cdpump: { name: "Condensate return pump", fn: "Pumps condensate to the deaerator (duty / standby).", specs: [] },
    cwpumpu: { name: "Cooling-water pump", fn: "Circulates cooling water from the tower basin to the consumers (duty / standby).", specs: [] },
    pwpump: { name: "Process-water pump", fn: "Supplies treated water to mashing (duty / standby).", specs: [] },
    receiver: { name: "Compressed-air receiver", fn: "Buffers compressed air for instruments and actuators.", specs: [] },
    cleaner: { name: "Grain cleaner", fn: "Removes stones, straw and dust before storage and milling.", specs: [] }, fuelyard: { name: "Biomass fuel yard", fn: "Covered storage for boiler fuel.", specs: [] } };
  for (const k of Object.keys(catalog)) catalog[k] = { ...catalog[k], specs: [] };
  const streams = { grain: { color: 0xf2c14e, name: "Grain" }, ...ref.streams };
  const F = {
    id: "factory-builder", name: "3DNA FactoryBuilder — conceptual ethanol facility", short: "FactoryBuilder",
    site, fence, rack, roads, areas, equipment: items, streams, connections: conns, networks: NETS, links, catalog, vehicles,
    paths: [{ pts: [[X0, RACK_W / 2 + 3.5], [X1, RACK_W / 2 + 3.5]] }],
    lawns: [[(rx0 + rx1) / 2, rz1 + ROAD / 2 + 3, rx1 - rx0, 3.5], [(rx0 + rx1) / 2, rz0 - ROAD / 2 - 3, rx1 - rx0, 3.5]],
    paving: [{ kind: "slab", x: (Math.min(...procX) + Math.max(...procX)) / 2, z: (Math.min(...north.filter((d) => areaBox[d]).flatMap((d) => areaBox[d].z)) - RACK_W / 2) / 2, w: Math.max(...procX) - Math.min(...procX) + 6, d: Math.abs(Math.min(...north.filter((d) => areaBox[d]).flatMap((d) => areaBox[d].z))) - RACK_W / 2 + 4 }],
    zoneLines: ["milling", "cooking", "fermentation", "distillation", "dehydration"].filter((d) => areaBox[d])
  };

  // ---------------------------------------------------------------- checks and statistics
  const checks = [];
  const fp = (e) => { const p = e.params; if (p.r) return [p.r + 0.5, p.r + 0.5]; if (e.type === "coolingTower") return [(p.cells * p.cw) / 2, p.d / 2]; if (p.w) return [p.w / 2, (p.d || p.w) / 2]; return [1, 1]; };
  const solid = items.filter((e) => !e.decor && !["rack", "bund", "parking", "truck", "graintruck", "structure", "cabinet", "hydrant"].includes(e.kind));
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const a = solid[i], b = solid[j];
    if (a.id.split("-").slice(0, 2).join("-") === b.id.split("-").slice(0, 2).join("-")) continue;   // parts of one block
    const [aw, ad] = fp(a), [bw, bd] = fp(b);
    if (Math.abs(a.pos[0] - b.pos[0]) < aw + bw && Math.abs(a.pos[1] - b.pos[1]) < ad + bd) checks.push({ level: "error", msg: `Geometry overlap: ${a.id} and ${b.id}.` });
  }
  const idSet = new Set(items.map((e) => e.id));
  if (idSet.size !== items.length) checks.push({ level: "error", msg: "Duplicate equipment IDs." });
  for (const c of [...conns, ...links]) if (!idSet.has(c.from) || !idSet.has(c.to)) checks.push({ level: "error", msg: `Connection ${c.id} references a missing equipment ID.` });
  const connected = new Set([...conns, ...links].flatMap((c) => [c.from, c.to]));
  const lonely = items.filter((e) => !e.decor && !["rack", "bund", "parking", "truck", "graintruck", "gate", "lab", "structure", "stack", "fuelyard", "wtank"].includes(e.kind) && !connected.has(e.id) && !/-[A-D]$/.test(e.id) && !/-B$/.test(e.id));
  for (const e of lonely) checks.push({ level: "warn", msg: `${e.id} has no engineering connection.` });
  const siteArea = (site.x[1] - site.x[0]) * (site.z[1] - site.z[0]);
  const buildingKinds = ["receiving", "cleaner", "mill", "boiler", "cwpump", "compressor", "ro", "wwpump", "mcc", "firepump", "gate"];
  const buildingArea = items.filter((e) => buildingKinds.includes(e.kind)).reduce((a, e) => a + (e.params.w || 6) * (e.params.d || e.params.w || 6), 0)
    + items.filter((e) => e.kind === "admin" || e.kind === "lab").reduce((a, e) => a + e.params.w * e.params.d * (e.params.floors || 1), 0);
  const stats = { siteArea, siteW: site.x[1] - site.x[0], siteD: site.z[1] - site.z[0], buildingArea, rackLength: rack.x[1] - rack.x[0], equipmentCount: items.filter((e) => !e.decor && !["truck", "graintruck"].includes(e.kind)).length, departments: areas.length, connections: conns.length, links: links.length };
  return { F, inventory: inv, stats, checks };
}
