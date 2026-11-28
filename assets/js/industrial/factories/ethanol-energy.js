/*
 * 3DNA Digital Twin — Canadian ethanol facility: detailed energy engineering (conceptual).
 *
 * Adds the energy equipment the overview model leaves out (gas metering skid, steam meter and header, control
 * valves, reboilers, sieve vaporiser, condensate receiver and pumps, deaerator, boiler feed pumps, fermenter
 * coolers) and the energy networks at equipment level, each connection carrying a flow value.
 *
 * Every flow is derived from the model inputs in ethanol-canada.data.js (production, operating days, 5.0 MJ/L heat,
 * 0.20 kWh/L electricity, 400 m³/day water) plus the engineering assumptions listed in EA below. The totals always
 * reconcile with the investment model; the splits between consumers are conceptual assumptions, not plant data.
 */
import { ASSUMPTIONS as A } from "./ethanol-canada.data.js?v=ca2";

// ---------------------------------------------------------------- engineering assumptions (tag "a" wherever shown)
export const EA = {
  boilerEff: 0.85,           // natural-gas fire-tube boilers, fraction of fuel heat into steam
  steamBar: 10,              // saturated steam pressure, bar(g)
  dhSteam: 2.34,             // MJ/kg, feedwater ≈ 105 °C → saturated steam 10 bar(g)
  latent: 2.0,               // MJ/kg released by condensing steam at the consumer
  gasHHV: 37.9,              // MJ/m³ natural gas
  blowdown: 0.03,            // boiler blow-down, fraction of steam
  split: { cook: 0.25, liq1: 0.05, liq2: 0.05, rebBeer: 0.40, rebRect: 0.12, vap: 0.08, dea: 0.05 },
  ferment: 0.68,             // MJ released by fermentation per litre of ethanol
  cwDT: 8,                   // K, cooling-water temperature rise
  cool: { cond: 1100, mash: 450, prod: 80 },   // kW rejected by condenser, mash cooler, product cooler
  cycles: 4,                 // cooling-tower cycles of concentration
  roRecovery: 0.75,          // reverse-osmosis permeate fraction
  power: { grain: 15, mill: 65, ferm: 50, dist: 25, sieve: 8, tank: 10, co: 45, boiler: 30, cool: 30, tower: 15, air: 15, ro: 10, ww: 5, admin: 10, fire: 0 },  // kW, sums to the 0.20 kWh/L average
  airNm3h: 90                // compressed air, Nm³/h at 7 bar(g)
};

// ---------------------------------------------------------------- derived figures
const perDay = (A.capacity.v * 1e6) / A.days.v;                    // L/day
const heatMW = (perDay * A.thermal.v) / 86400;                     // fuel heat, MW (average)
const steamTh = (heatMW * EA.boilerEff) / EA.dhSteam * 3.6;       // t/h
const st = Object.fromEntries(Object.entries(EA.split).map(([k, f]) => [k, steamTh * f]));
const kWof = (th) => (th / 3.6) * EA.latent * 1000;                // kW released by t/h of condensing steam
const condRet = st.liq1 + st.liq2 + st.rebBeer + st.rebRect + st.vap;      // indirect users return condensate
const feedTh = steamTh * (1 + EA.blowdown);
const makeup = feedTh - condRet - st.dea;                          // t/h ≈ m³/h
const gasM3h = (heatMW * 3600) / EA.gasHHV;
const elecKW = (perDay * A.power.v) / 24;
const fermKW = (perDay * EA.ferment) / 86.4;                       // MJ/day → kW
const coolKW = { cond: EA.cool.cond, mash: EA.cool.mash, prod: EA.cool.prod, ferm: fermKW / 4 };
const cwM3h = (kW) => (kW / (4.186 * EA.cwDT)) * 3.6;
const coolTot = coolKW.cond + coolKW.mash + coolKW.prod + fermKW;
const evap = (coolTot / 2400) * 3.6, towerMU = evap * EA.cycles / (EA.cycles - 1);
const wellM3h = A.water.v / 24, perm = wellM3h * EA.roRecovery, reject = wellM3h - perm;
const procW = perm - towerMU - makeup;

const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), n0 = (x) => Math.round(x).toLocaleString("en-US");
const th = (x) => `${f1(x)} t/h`, kw = (x) => (x >= 1000 ? `${f2(x / 1000)} MW` : `${n0(x)} kW`), m3 = (x) => `${x >= 10 ? n0(x) : f1(x)} m³/h`;
export const FLOWS = { perDay, heatMW, steamTh, st, condRet, feedTh, makeup, gasM3h, elecKW, fermKW, coolKW, coolTot, cwM3h, evap, towerMU, wellM3h, perm, reject, procW };

// ---------------------------------------------------------------- equipment
const E = (id, kind, type, pos, params = {}, extra = {}) => ({ id, kind, type, pos, params, ...extra });
export const EQUIPMENT = [
  // boiler house surroundings: gas skid, deaerator, feed and condensate stations, steam meter and header
  E("gms", "gasskid", "gasSkid", [-20, 42], { w: 6, d: 3.5 }, { area: "utilities" }),
  E("fms", "steammeter", "meter", [-10, 22.5], { color: "cabRed" }, { area: "utilities" }),
  E("sth", "header", "header", [-10, 28], { len: 6, branches: 6, color: "cabRed" }, { area: "utilities", rot: Math.PI / 2 }),
  E("dea", "deaerator", "deaerator", [-32, 30], { r: 1.0, len: 5 }, { area: "utilities" }),
  E("bfp-a", "bfpump", "pump", [-30.5, 24.5], { color: "cabRed" }, { n: 1, area: "utilities" }),
  E("bfp-b", "bfpump", "pump", [-33.5, 24.5], { color: "cabRed" }, { n: 2, area: "utilities" }),
  E("cdt", "cdtank", "vessel", [-34, 36.5], { r: 0.9, h: 3, legs: 0.6, mat: "insulation" }, { area: "utilities" }),
  E("cdp-a", "cdpump", "pump", [-30.5, 35.5], { color: "paintGreen" }, { n: 1, area: "utilities" }),
  E("cdp-b", "cdpump", "pump", [-30.5, 38.5], { color: "paintGreen" }, { n: 2, area: "utilities" }),
  // steam control valves at every consumer
  E("cv-cook", "steamvalve", "valve", [-62, -10], { color: "cabRed" }, { n: 1, area: "cooking" }),
  E("cv-liq1", "steamvalve", "valve", [-42, -18], { color: "cabRed" }, { n: 2, area: "cooking" }),
  E("cv-liq2", "steamvalve", "valve", [-53.5, -34], { color: "cabRed" }, { n: 3, area: "cooking" }),
  E("cv-reb1", "steamvalve", "valve", [1, -27], { color: "cabRed" }, { n: 4, area: "distillation" }),
  E("cv-reb2", "steamvalve", "valve", [19.5, -27], { color: "cabRed" }, { n: 5, area: "distillation" }),
  E("cv-vap", "steamvalve", "valve", [24, -24.5], { color: "cabRed" }, { n: 6, area: "dehydration" }),
  // reboilers and the sieve vaporiser
  E("reb-beer", "reboiler", "exchanger", [1, -31], { r: 0.7, len: 4.5 }, { n: 1, area: "distillation" }),
  E("reb-rect", "reboiler", "exchanger", [19.5, -31], { r: 0.6, len: 4 }, { n: 2, area: "distillation" }),
  E("sieve-vap", "vaporiser", "exchanger", [24, -28.5], { r: 0.55, len: 3.6 }, { area: "dehydration" }),
  // one plate cooler per fermenter, in the aisle between the two rows
  ...[-34, -22, -30, -18].map((x, i) => E(`fhx-${i + 1}`, "fermcooler", "plateHx", [x, -30], { w: 0.9, l: 1.8, h: 2.1, color: "paintBlue" }, { n: i + 1, area: "fermentation" }))
];

export const CATALOG = {
  gasskid: { name: "Gas pressure-reduction and metering skid", fn: "Reduces the pipeline gas pressure, filters and meters the gas burned in the boilers.", specs: [["Gas flow", `≈ ${n0(gasM3h)} m³/h`, "e"], ["Heating value", `${EA.gasHHV} MJ/m³`, "a"]] },
  steammeter: { name: "Steam flow meter", fn: "Measures the total steam leaving the boiler house.", specs: [["Steam", `≈ ${th(steamTh)}`, "e"], ["Pressure", `${EA.steamBar} bar(g) saturated`, "a"]] },
  header: { name: "Steam distribution header", fn: "Manifold that splits the boiler steam into one branch per consumer, each with its own control valve.", specs: [["Branches", "7 consumers", "c"], ["Steam", `≈ ${th(steamTh)}`, "e"]] },
  deaerator: { name: "Deaerator and feedwater tank", fn: "Heats the condensate and make-up water with steam to strip oxygen before it is pumped into the boilers.", specs: [["Feedwater", `≈ ${th(feedTh)}`, "e"], ["Make-up", `≈ ${m3(makeup)}`, "e"]] },
  bfpump: { name: "Boiler feed pump", fn: "Pumps deaerated feedwater into the boilers; one duty and one standby.", specs: [["Arrangement", "Duty / standby", "c"]] },
  cdtank: { name: "Condensate receiver", fn: "Collects the condensate returning from the indirect steam users.", specs: [["Return", `≈ ${th(condRet)}`, "e"]] },
  cdpump: { name: "Condensate return pump", fn: "Pumps the collected condensate to the deaerator; one duty and one standby.", specs: [["Arrangement", "Duty / standby", "c"]] },
  steamvalve: { name: "Steam control valve", fn: "Regulates the steam to one consumer from its temperature or flow controller.", specs: [["Actuator", "Pneumatic (instrument air)", "c"]] },
  reboiler: { name: "Reboiler", fn: "Steam-heated exchanger that boils the liquid at the bottom of a distillation column.", specs: [] },
  vaporiser: { name: "Sieve feed vaporiser", fn: "Vaporises and superheats the rectified alcohol before it enters the molecular sieve.", specs: [] },
  fermcooler: { name: "Fermenter plate cooler", fn: "External plate exchanger: beer is circulated through it and cooling water removes the heat of fermentation.", specs: [["Heat removed", `≈ ${kw(coolKW.ferm)}`, "e"]] }
};

// ---------------------------------------------------------------- energy links (each carries its flow)
const L = (id, net, from, to, name, extra = {}) => ({ id, net, from, to, name, ...extra });
const w = (x, max) => 0.5 + 1.8 * Math.min(1, x / max);          // particle density from the share of the main flow
export const NETS = {
  gas: { name: "Natural Gas", color: 0xfde047, style: "pipe", tier: 1, r: 0.16, desc: "Pipeline gas through the pressure-reduction and metering skid to the boiler burners." },
  condensate: { name: "Condensate & Feedwater", color: 0xfdba74, style: "insulated", tier: 1, r: 0.18, desc: "Condensate from the indirect steam users to the receiver, return pumps and deaerator, then feedwater to the boilers." }
};
export function energyLinks() {
  const S = (id, from, to, name, t, extra) => L(id, "steam", from, to, name, { kind: "supply", flow: `${th(t)} · ${kw(kWof(t))}`, weight: w(t, steamTh), speed: 1.2, ...extra });
  const C = (id, from, to, name, t, extra) => L(id, "condensate", from, to, name, { kind: "return", flow: th(t), weight: w(t, steamTh), ...extra });
  const P = (id, from, to, name, k, extra) => L(id, "power", from, to, name, { flow: k ? kw(k) : "standby", weight: w(k, elecKW), idle: !k, ...extra });
  const CW = (k, to, name, kW) => [
    L(`cws-${k}`, "cooling", "cwpump", to, `CW supply · ${name}`, { kind: "supply", flow: `${m3(cwM3h(kW))} · ${kw(kW)}`, weight: w(cwM3h(kW), 120), desc: `Cooling-water supply to the ${name.toLowerCase()}.` }),
    L(`cwr-${k}`, "cooling", to, "cooling", `CW return · ${name}`, { kind: "return", flow: `${m3(cwM3h(kW))} · +${EA.cwDT} K`, weight: w(cwM3h(kW), 120), desc: `Warm return from the ${name.toLowerCase()} to the cooling tower.` })
  ];
  const pk = EA.power;
  return [
    // natural gas
    L("ng-boiler", "gas", "gms", "boiler", "Gas to boiler burners", { flow: `${n0(gasM3h)} m³/h · ${kw(heatMW * 1000)}`, weight: 2, desc: "Metered natural gas to the boiler burners." }),
    // steam: boiler → meter → header → control valve → consumer
    S("st-main", "boiler", "fms", "Main steam", steamTh, { r: 0.42, desc: "Saturated steam from the boilers to the flow meter." }),
    S("st-hdr", "fms", "sth", "Steam to header", steamTh, { r: 0.42, direct: true }),
    S("st-cv-cook", "sth", "cv-cook", "Steam branch · jet cooker", st.cook),
    S("st-cook", "cv-cook", "cooker", "Direct injection · jet cooker", st.cook, { direct: true, desc: "Live steam injected into the mash — condenses into the product, nothing returns." }),
    S("st-cv-liq1", "sth", "cv-liq1", "Steam branch · liquefaction 1", st.liq1),
    S("st-liq1", "cv-liq1", "liq-1", "Steam · liquefaction 1", st.liq1, { direct: true }),
    S("st-cv-liq2", "sth", "cv-liq2", "Steam branch · liquefaction 2", st.liq2),
    S("st-liq2", "cv-liq2", "liq-2", "Steam · liquefaction 2", st.liq2, { direct: true }),
    S("st-cv-reb1", "sth", "cv-reb1", "Steam branch · beer-column reboiler", st.rebBeer, { r: 0.36 }),
    S("st-reb1", "cv-reb1", "reb-beer", "Steam · beer-column reboiler", st.rebBeer, { direct: true, r: 0.36 }),
    S("st-cv-reb2", "sth", "cv-reb2", "Steam branch · rectifier reboiler", st.rebRect),
    S("st-reb2", "cv-reb2", "reb-rect", "Steam · rectifier reboiler", st.rebRect, { direct: true }),
    S("st-cv-vap", "sth", "cv-vap", "Steam branch · sieve vaporiser", st.vap),
    S("st-vap", "cv-vap", "sieve-vap", "Steam · sieve vaporiser", st.vap, { direct: true }),
    S("st-dea", "sth", "dea", "Pegging steam · deaerator", st.dea),
    // condensate and feedwater
    C("cd-liq1", "liq-1", "cdt", "Condensate · liquefaction 1", st.liq1),
    C("cd-liq2", "liq-2", "cdt", "Condensate · liquefaction 2", st.liq2),
    C("cd-reb1", "reb-beer", "cdt", "Condensate · beer-column reboiler", st.rebBeer),
    C("cd-reb2", "reb-rect", "cdt", "Condensate · rectifier reboiler", st.rebRect),
    C("cd-vap", "sieve-vap", "cdt", "Condensate · sieve vaporiser", st.vap),
    C("cd-pa", "cdt", "cdp-a", "Condensate to pump (duty)", condRet, { direct: true }),
    C("cd-pb", "cdt", "cdp-b", "Condensate to pump (standby)", 0, { direct: true, idle: true, flow: "standby" }),
    C("cd-dea", "cdp-a", "dea", "Condensate to deaerator", condRet),
    C("fw-pa", "dea", "bfp-a", "Feedwater to pump (duty)", feedTh, { kind: "supply", direct: true }),
    C("fw-pb", "dea", "bfp-b", "Feedwater to pump (standby)", 0, { kind: "supply", direct: true, idle: true, flow: "standby" }),
    C("fw-boiler", "bfp-a", "boiler", "Boiler feedwater", feedTh, { kind: "supply", direct: true }),
    // electricity: substation → MCC → feeders → individual motors
    P("pw-main", "substation", "mcc", "Main feeder (MV)", elecKW, { desc: "Utility supply from the substation transformers to the motor control centre." }),
    P("pw-egen", "egen", "mcc", "Standby generator feeder", 0, { desc: "Emergency power for essential loads (controls, fire pumps, lighting)." }),
    ...[["grain", "cab-grain", "Grain handling"], ["mill", "cab-mill", "Hammer mill"], ["ferm", "cab-ferm", "Fermentation"], ["dist", "cab-dist", "Distillation"], ["sieve", "cab-sieve", "Molecular sieve"], ["tank", "cab-tank", "Tank farm and loading"], ["co", "cab-co", "Decanter centrifuges"], ["boiler", "boiler", "Boiler house"], ["cool", "cwpump", "Cooling-water pumps"], ["tower", "cooling", "Cooling tower fans"], ["air", "compressor", "Air compressors"], ["ro", "ro", "Reverse osmosis and wells"], ["ww", "wwpump", "Wastewater pumps"], ["fire", "firepump", "Fire pumps (essential)"], ["admin", "admin", "Offices and control room"]]
      .map(([k, to, name]) => P(`pw-${k}`, "mcc", to, `Feeder · ${name}`, pk[k], { desc: `Low-voltage feeder from the motor control centre: ${name.toLowerCase()}.` })),
    P("pm-mill", "cab-mill", "mill", "Motor · hammer mill", pk.mill, { direct: true }),
    P("pm-elev", "cab-grain", "elevator", "Motor · bucket elevator", pk.grain * 0.6),
    ...[1, 2, 3, 4].map((i) => P(`pm-ag${i}`, "cab-ferm", `ferm-${i}`, `Motor · agitator ${i}`, 8)),
    P("pm-p1", "cab-ferm", "pump-1", "Motor · beer transfer pump", pk.ferm - 32),
    P("pm-p2", "cab-dist", "pump-2", "Motor · distillation pumps", pk.dist),
    P("pm-p3", "cab-tank", "pump-3", "Motor · loading pump", pk.tank),
    P("pm-cf", "cab-co", "centrifuge", "Motor · decanter centrifuges", pk.co, { direct: true }),
    P("pm-bfp", "boiler", "bfp-a", "Motor · boiler feed pump", 15, { direct: true }),
    P("pm-cdp", "boiler", "cdp-a", "Motor · condensate pump", 4),
    P("pm-w1", "ro", "well-1", "Motor · well pump 1", 3),
    P("pm-w2", "ro", "well-2", "Motor · well pump 2", 3),
    // cooling water: pump station → each heat source → back to the tower
    L("cw-tower", "cooling", "cooling", "cwpump", "Cold-water basin to pumps", { kind: "supply", direct: true, flow: `${m3(cwM3h(coolTot))} · ${kw(coolTot)}`, weight: 2.3, r: 0.36 }),
    ...CW("cond", "condenser", "Condenser", coolKW.cond),
    ...CW("mash", "cooler", "Mash cooler", coolKW.mash),
    ...CW("prod", "prodcooler", "Product cooler", coolKW.prod),
    ...[1, 2, 3, 4].flatMap((i) => CW(`f${i}`, `fhx-${i}`, `Fermenter ${i} cooler`, coolKW.ferm)),
    // process water
    L("pw-well1", "water", "well-1", "ro", "Well water 1", { direct: true, flow: m3(wellM3h / 2), desc: "Raw water from deep well 1 to reverse osmosis (2 deep wells: public figure)." }),
    L("pw-well2", "water", "well-2", "ro", "Well water 2", { direct: true, flow: m3(wellM3h / 2), desc: "Raw water from deep well 2 to reverse osmosis." }),
    L("pw-store", "water", "ro", "wt-1", "RO permeate to storage", { direct: true, flow: m3(perm) }),
    L("pw-store2", "water", "wt-1", "wt-2", "Storage balance line", { direct: true, flow: m3(towerMU + makeup) }),
    L("pw-mash", "water", "wt-1", "slurry", "Process water · mashing", { flow: m3(procW), desc: "Make-up water to the slurry tank." }),
    L("wt-boiler", "water", "wt-2", "dea", "Boiler make-up · deaerator", { flow: m3(makeup) }),
    L("wt-tower", "water", "wt-2", "cooling", "Cooling-tower make-up", { direct: true, flow: m3(towerMU) }),
    // compressed air
    L("ca-recv", "air", "compressor", "receiver", "Compressed air to receiver", { direct: true, flow: `${EA.airNm3h} Nm³/h` }),
    L("ca-dist", "air", "receiver", "dist-structure", "Instrument air · distillation valves", { flow: `${Math.round(EA.airNm3h * 0.35)} Nm³/h` }),
    L("ca-sieve", "air", "receiver", "sieve-3", "Instrument air · sieve switching valves", { flow: `${Math.round(EA.airNm3h * 0.25)} Nm³/h`, desc: "Air for the valve actuators that switch the sieve vessels." }),
    L("ca-cook", "air", "receiver", "cv-cook", "Instrument air · steam valves", { flow: `${Math.round(EA.airNm3h * 0.1)} Nm³/h` }),
    L("ca-mill", "air", "receiver", "mill", "Plant air · dust-filter pulsing", { flow: `${Math.round(EA.airNm3h * 0.3)} Nm³/h` }),
    // wastewater
    L("ww-ferm", "waste", "beerwell", "wwpump", "Process drains · fermentation"),
    L("ww-boiler", "waste", "boiler", "wwpump", "Boiler blow-down", { flow: th(steamTh * EA.blowdown) }),
    L("ww-ro", "waste", "ro", "wwpump", "RO reject", { flow: m3(reject) }),
    L("ww-tower", "waste", "cooling", "wwpump", "Cooling-tower blow-down", { flow: m3(towerMU - evap) }),
    L("ww-clar", "waste", "wwpump", "clarifier", "To clarifier", { direct: true }),
    L("ww-aer", "waste", "clarifier", "aeration", "To aeration basin", { direct: true })
  ];
}
// ids of the overview links this module replaces
export const REPLACES = /^(pw-|st-|cr-|cw|ca-|ww-|wt-)/;

// ---------------------------------------------------------------- Energy Flow: guided tour (energy only)
// tags: v verified · b benchmark · a assumption · c conceptual · e estimate (calculated from the model)
const powIds = ["grain", "mill", "ferm", "dist", "sieve", "tank", "co", "boiler", "cool", "tower", "air", "ro", "ww", "fire", "admin"].map((k) => `pw-${k}`);
const steamIds = ["st-main", "st-hdr", "st-cv-cook", "st-cook", "st-cv-liq1", "st-liq1", "st-cv-liq2", "st-liq2", "st-cv-reb1", "st-reb1", "st-cv-reb2", "st-reb2", "st-cv-vap", "st-vap", "st-dea"];
const cdIds = ["cd-liq1", "cd-liq2", "cd-reb1", "cd-reb2", "cd-vap", "cd-pa", "cd-pb", "cd-dea", "fw-pa", "fw-pb", "fw-boiler"];
const cwAll = ["cw-tower", ...["cond", "mash", "prod", "f1", "f2", "f3", "f4"].flatMap((k) => [`cws-${k}`, `cwr-${k}`])];
const pct = (x) => `${Math.round(x * 100)} %`;
export const TOUR = [
  { ch: "Electricity", nets: ["power"], links: ["pw-main", "pw-egen"], focus: ["substation", "mcc", "egen"], title: "Substation → motor control centre",
    text: "Grid supply is stepped down by two transformers and fed to the motor control centre; the standby generator sits on the essential bus.",
    facts: [[`${kw(elecKW)} average`, "e"], [`${A.power.v} kWh/L`, "b"], [`${n0(elecKW * 24 * A.days.v / 1000)} MWh/year`, "e"]] },
  { ch: "Electricity", nets: ["power"], links: powIds, focus: ["mcc"], title: "15 low-voltage feeders",
    text: "Each feeder runs on the cable tray to a department panel. Biggest: hammer mill, centrifuges, fermentation, boiler house and cooling pumps.",
    facts: [[`Mill ${kw(EA.power.mill)}`, "a"], [`Centrifuges ${kw(EA.power.co)}`, "a"], [`Fermentation ${kw(EA.power.ferm)}`, "a"], [`Boiler house ${kw(EA.power.boiler)}`, "a"]] },
  { ch: "Electricity", nets: ["power"], links: ["pw-mill", "pm-mill", "pw-grain", "pm-elev", "pw-ferm", ...[1, 2, 3, 4].map((i) => `pm-ag${i}`), "pm-p1"], focus: ["mill", "elevator", "ferm-1", "ferm-4", "cab-ferm"], title: "Motors · milling and fermentation",
    text: "Panel to motor: the hammer-mill drive, the bucket elevator, one agitator on every fermenter and the beer transfer pump.",
    facts: [["4 agitators × 8 kW", "a"], [`Mill motor ${kw(EA.power.mill)}`, "a"]] },
  { ch: "Electricity", nets: ["power"], links: ["pw-dist", "pm-p2", "pw-co", "pm-cf", "pw-tank", "pm-p3", "pw-boiler", "pm-bfp", "pm-cdp", "pw-ro", "pm-w1", "pm-w2"], focus: ["pump-2", "centrifuge", "boiler", "bfp-a", "well-1", "ro"], title: "Motors · distillation, co-products and utilities",
    text: "Distillation pumps, decanter centrifuges, the boiler feed and condensate pumps, and the two well pumps.",
    facts: [[`Centrifuges ${kw(EA.power.co)}`, "a"], ["Feed pump 15 kW", "a"], ["Well pumps 2 × 3 kW", "a"]] },
  { ch: "Gas & steam", nets: ["gas", "steam"], links: ["ng-boiler", "st-main", "st-hdr"], focus: ["gms", "boiler", "fms", "sth"], title: "Gas skid → boilers → steam header",
    text: "Pipeline gas is reduced, filtered and metered, then burned in the boilers. Saturated steam passes the flow meter into the distribution header.",
    facts: [[`Gas ${n0(gasM3h)} m³/h`, "e"], [`Fuel ${kw(heatMW * 1000)}`, "e"], [`Boiler efficiency ${pct(EA.boilerEff)}`, "a"], [`Steam ${th(steamTh)} at ${EA.steamBar} bar(g)`, "e"]] },
  { ch: "Gas & steam", nets: ["steam"], links: steamIds.slice(1), focus: ["sth", "cv-cook", "cv-liq1", "cv-reb1", "cv-reb2", "cv-vap", "dea"], title: "Header → 7 control valves",
    text: "The header splits the steam into one branch per consumer, each with a pneumatic control valve driven by the consumer's temperature loop.",
    facts: [[`Beer reboiler ${pct(EA.split.rebBeer)}`, "a"], [`Jet cooker ${pct(EA.split.cook)}`, "a"], [`Rectifier ${pct(EA.split.rebRect)}`, "a"], [`Vaporiser ${pct(EA.split.vap)}`, "a"], [`Liquefaction ${pct(EA.split.liq1 + EA.split.liq2)}`, "a"], [`Deaerator ${pct(EA.split.dea)}`, "a"]] },
  { ch: "Gas & steam", nets: ["steam"], links: ["st-cv-cook", "st-cook", "st-cv-liq1", "st-liq1", "st-cv-liq2", "st-liq2"], focus: ["cv-cook", "cooker", "liq-1", "liq-2", "cv-liq2"], title: "Cooking: direct injection and liquefaction",
    text: "The jet cooker takes live steam straight into the mash — it condenses into the product. The liquefaction tanks are heated indirectly and return their condensate.",
    facts: [[`Cooker ${th(st.cook)} · ${kw(kWof(st.cook))}`, "e"], [`Liquefaction 2 × ${th(st.liq1)}`, "e"], ["Continuous jet cooker", "v"]] },
  { ch: "Gas & steam", nets: ["steam"], links: ["st-cv-reb1", "st-reb1", "st-cv-reb2", "st-reb2", "st-cv-vap", "st-vap"], focus: ["reb-beer", "reb-rect", "sieve-vap", "beercol", "rectifier"], title: "Distillation: reboilers and sieve vaporiser",
    text: "The largest steam users: the beer-column reboiler boils the beer, the rectifier reboiler concentrates the vapour to ≈ 94 %, the vaporiser feeds the sieves.",
    facts: [[`Beer reboiler ${th(st.rebBeer)} · ${kw(kWof(st.rebBeer))}`, "e"], [`Rectifier ${kw(kWof(st.rebRect))}`, "e"], [`Vaporiser ${kw(kWof(st.vap))}`, "e"], ["No stillage drying", "v"]] },
  { ch: "Condensate", nets: ["condensate"], links: ["cd-liq1", "cd-liq2", "cd-reb1", "cd-reb2", "cd-vap", "cd-pa", "cd-pb"], focus: ["cdt", "reb-beer", "liq-1", "sieve-vap"], title: "Condensate return",
    text: "Every indirect user sends its hot condensate back to the receiver: water and heat the boiler does not have to replace.",
    facts: [[`Return ${th(condRet)}`, "e"], [`${pct(condRet / steamTh)} of the steam`, "e"], ["Cooker steam is not recoverable", "c"]] },
  { ch: "Condensate", nets: ["condensate", "water", "steam"], links: ["cd-dea", "wt-boiler", "st-dea", "fw-pa", "fw-pb", "fw-boiler", "pm-bfp"], focus: ["cdp-a", "dea", "bfp-a", "bfp-b", "boiler"], title: "Deaerator and boiler feed",
    text: "Condensate and RO make-up water meet in the deaerator, where pegging steam strips the oxygen. Duty / standby feed pumps push it back into the boilers.",
    facts: [[`Feedwater ${th(feedTh)}`, "e"], [`Make-up ${m3(makeup)}`, "e"], [`Blow-down ${pct(EA.blowdown)}`, "a"]] },
  { ch: "Cooling", nets: ["cooling"], links: ["cw-tower", "cws-cond", "cwr-cond"], focus: ["cooling", "cwpump", "condenser"], title: "Tower → pumps → condenser",
    text: "The condenser takes the biggest share of the cooling water: the reboiler heat leaves the plant here, through the tower.",
    facts: [[`Circulation ${m3(cwM3h(coolTot))}`, "e"], [`Condenser ${kw(coolKW.cond)} · ${m3(cwM3h(coolKW.cond))}`, "a"], [`ΔT ${EA.cwDT} K`, "a"]] },
  { ch: "Cooling", nets: ["cooling"], links: ["cws-mash", "cwr-mash", ...[1, 2, 3, 4].flatMap((i) => [`cws-f${i}`, `cwr-f${i}`])], focus: ["cooler", "fhx-1", "fhx-2", "fhx-3", "fhx-4", "cwpump"], title: "Mash cooler and 4 fermenter coolers",
    text: "Cooked mash is cooled to fermentation temperature; during fermentation the beer circulates through a plate cooler on each fermenter.",
    facts: [[`Mash cooler ${kw(coolKW.mash)}`, "a"], [`Fermentation ${kw(fermKW)}`, "e"], [`${kw(coolKW.ferm)} per fermenter`, "e"], ["4 × 283,000 L", "v"]] },
  { ch: "Cooling", nets: ["cooling", "water", "waste"], links: [...cwAll, "wt-tower", "ww-tower"], focus: ["cooling", "cwpump", "wt-2", "wwpump"], title: "Heat rejection and tower make-up",
    text: "All warm returns go back to the tower, which rejects the heat by evaporation. Make-up water replaces evaporation and blow-down.",
    facts: [[`Heat rejected ${kw(coolTot)}`, "e"], [`Evaporation ${m3(evap)}`, "e"], [`Make-up ${m3(towerMU)}`, "e"], [`${EA.cycles} cycles of concentration`, "a"]] },
  { ch: "Water", nets: ["water", "waste"], links: ["pw-well1", "pw-well2", "pw-store", "ww-ro"], focus: ["well-1", "well-2", "ro", "wt-1"], title: "Wells → reverse osmosis",
    text: "Two deep wells feed the reverse-osmosis unit; the permeate goes to storage, the reject to wastewater.",
    facts: [[`> ${n0(A.water.v * 1000)} L/day`, "v"], [`Wells ${m3(wellM3h)}`, "e"], [`Permeate ${m3(perm)}`, "e"], [`Recovery ${pct(EA.roRecovery)}`, "a"]] },
  { ch: "Water", nets: ["water"], links: ["pw-store2", "pw-mash", "wt-boiler", "wt-tower"], focus: ["wt-1", "wt-2", "slurry", "dea", "cooling"], title: "Treated water to three users",
    text: "Mashing, boiler make-up through the deaerator, and cooling-tower make-up.",
    facts: [[`Mashing ${m3(procW)}`, "e"], [`Boiler ${m3(makeup)}`, "e"], [`Tower ${m3(towerMU)}`, "e"]] },
  { ch: "Compressed air", nets: ["air"], links: ["ca-recv", "ca-dist", "ca-sieve", "ca-cook", "ca-mill", "pw-air"], focus: ["compressor", "receiver", "sieve-3", "dist-structure"], title: "Compressors → receiver → users",
    text: "Instrument air drives the steam control valves and the sieve switching valves; plant air pulses the mill dust filters.",
    facts: [[`${EA.airNm3h} Nm³/h at 7 bar(g)`, "a"], [`Compressors ${kw(EA.power.air)}`, "a"], ["4 sieve vessels", "v"]] },
  { ch: "Balance", nets: ["gas", "steam", "condensate", "power", "cooling", "water", "air"], links: null, focus: null, title: "Energy per litre",
    text: `Heat ${A.thermal.v} MJ/L in gas, ${A.power.v} kWh/L (${(A.power.v * 3.6).toFixed(2)} MJ) electricity; about ${pct(coolTot / (heatMW * 1000))} of the fuel heat leaves through the cooling tower.`,
    facts: [[`${(A.thermal.v + A.power.v * 3.6).toFixed(1)} MJ/L total`, "e"], [`Fuel ${kw(heatMW * 1000)}`, "e"], [`Electricity ${kw(elecKW)}`, "e"], [`Tower ${kw(coolTot)}`, "e"]] }
];
