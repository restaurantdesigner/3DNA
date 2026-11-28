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
const co2Th = (perDay * 0.789 * 0.957) / 24 / 1000;                // t/h CO₂ from fermentation

const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), n0 = (x) => Math.round(x).toLocaleString("en-US");
const th = (x) => `${f1(x)} t/h`, kw = (x) => (x >= 1000 ? `${f2(x / 1000)} MW` : `${n0(x)} kW`), m3 = (x) => `${x >= 10 ? n0(x) : f1(x)} m³/h`;
export const FLOWS = { co2Th, perDay, heatMW, steamTh, st, condRet, feedTh, makeup, gasM3h, elecKW, fermKW, coolKW, coolTot, cwM3h, evap, towerMU, wellM3h, perm, reject, procW };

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
  ...[-37, -34.5, -25, -22.5].map((x, i) => E(`fhx-${i + 1}`, "fermcooler", "plateHx", [x, -15.5], { w: 0.9, l: 1.8, h: 2.1, color: "paintBlue" }, { n: i + 1, area: "fermentation" })),
  // optimization scenarios (visible only while the scenario is on)
  E("hrx", "hrx", "plateHx", [18, -8], { w: 1.1, l: 2.2, h: 2.4, color: "paintGreen" }, { area: "distillation", scenario: "hr" }),
  E("hrp", "hrpump", "pump", [15.5, -8], { color: "paintGreen" }, { area: "distillation", scenario: "hr" }),
  E("fv", "flashvessel", "vessel", [-26, 37.5], { r: 0.6, h: 2.4, legs: 0.5, mat: "insulation" }, { area: "utilities", scenario: "cd" }),
  E("chp", "chp", "egen", [6, 40], {}, { area: "utilities", scenario: "chp" })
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
  hrx: { name: "Heat-recovery exchanger", fn: "Optimization scenario: moves condenser heat into the mash water.", specs: [["Heat recovered", `≈ ${kw((steamTh * 0.18 * EA.dhSteam / 3.6) * 1000)}`, "a"]] },
  hrpump: { name: "Recovery loop pump", fn: "Optimization scenario: circulates the heat-recovery loop.", specs: [] },
  flashvessel: { name: "Flash vessel", fn: "Optimization scenario: recovers flash steam from the hot condensate.", specs: [] },
  chp: { name: "CHP gas engine", fn: "Optimization scenario: gas engine generator sized to the average electrical load.", specs: [["Electrical output", kw(elecKW), "a"], ["Electrical efficiency", "38 %", "a"], ["Heat efficiency", "45 %", "a"]] },
  fermcooler: { name: "Fermenter plate cooler", fn: "External plate exchanger: beer is circulated through it and cooling water removes the heat of fermentation.", specs: [["Heat removed", `≈ ${kw(coolKW.ferm)}`, "e"]] }
};

// ---------------------------------------------------------------- energy links (each carries its flow)
const L = (id, net, from, to, name, extra = {}) => ({ id, net, from, to, name, ...extra });
const w = (x, max) => 0.5 + 1.8 * Math.min(1, x / max);          // particle density from the share of the main flow
export const NETS = {
  gas: { name: "Natural Gas", color: 0xfde047, style: "pipe", tier: 1, r: 0.16, desc: "Pipeline gas through the pressure-reduction and metering skid to the boiler burners." },
  recovery: { name: "Heat Recovery", color: 0x22c55e, style: "pipe", tier: 1, r: 0.2, desc: "Optimization scenarios: recovered heat from the condenser and the CHP engine (shown when a scenario is on)." },
  co2: { name: "CO₂", color: 0x94a3b8, style: "pipe", tier: 1, r: 0.18, desc: "Fermentation off-gas from each fermenter to the CO₂ scrubber." },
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
    ...[1, 2, 3, 4].map((i) => P(`pm-ag${i}`, "cab-ferm", `ferm-${i}`, `Motor · agitator ${i}`, 8, { direct: i <= 2 })),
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
    L("ww-aer", "waste", "clarifier", "aeration", "To aeration basin", { direct: true }),
    // fermentation CO₂
    ...[1, 2, 3, 4].map((i) => L(`co2-f${i}`, "co2", `ferm-${i}`, "scrubber", `CO₂ · fermenter ${i}`, { flow: th(co2Th / 4), direct: true, desc: "Fermentation off-gas to the scrubber, where water captures the alcohol it carries." })),
    // scenario: heat recovery (closed loop condenser → exchanger → mash water, loop pump back)
    L("hr-1", "recovery", "condenser", "hrx", "Recovery loop · condenser heat", { scenario: "hr", flow: kw(hrMW * 1000), weight: 1.8 }),
    L("hr-2", "recovery", "hrx", "slurry", "Preheated water to mashing", { scenario: "hr", flow: `${m3(procW)} · ${kw(hrMW * 1000)}` }),
    L("hr-3", "recovery", "hrx", "hrp", "Recovery loop return", { scenario: "hr", kind: "return", direct: true, flow: "loop" }),
    L("hr-4", "recovery", "hrp", "condenser", "Recovery loop to condenser", { scenario: "hr", kind: "return", flow: "loop" }),
    // scenario: flash steam recovery
    L("cd-fl1", "condensate", "cdt", "fv", "Condensate to flash vessel", { scenario: "cd", direct: true, flow: th(condRet) }),
    L("cd-fl2", "steam", "fv", "dea", "Flash steam to deaerator", { scenario: "cd", direct: true, flow: kw(0.02 * heatMW * 1000 * EA.boilerEff) }),
    // scenario: water recirculation
    L("wr-1", "water", "scrubber", "slurry", "Scrubber water to mashing", { scenario: "wr", flow: m3(wellM3h * 0.15) }),
    L("wr-2", "water", "cdt", "cooling", "Polished condensate to tower make-up", { scenario: "wr", flow: m3(wellM3h * 0.15) }),
    // scenario: combined heat and power
    L("chp-gas", "gas", "gms", "chp", "Gas to CHP engine", { scenario: "chp", direct: true, flow: kw(elecKW / 0.38) }),
    L("chp-pw", "power", "chp", "mcc", "CHP generator to electrical room", { scenario: "chp", flow: kw(elecKW) }),
    L("chp-ht", "recovery", "chp", "dea", "Engine heat to boiler feedwater", { scenario: "chp", flow: kw(elecKW / 0.38 * 0.45) })
  ];
}
// ids of the overview links this module replaces
export const REPLACES = /^(pw-|st-|cr-|cw|ca-|ww-|wt-)/;

// ---------------------------------------------------------------- optimization scenarios (shown on the 3D networks)
// Same assumptions as the FactoryBuilder energy model (builder/energy.js MEASURES), applied to this plant.
const HOURS = A.days.v * 24, gasCostMW = HOURS * 3.6 * A.gasPrice.v, powCostKW = HOURS * A.powerPrice.v;
const steamHeatMW = (t) => (t * EA.dhSteam) / 3.6;
const hrSteam = steamTh * 0.18, hrMW = steamHeatMW(hrSteam);
const chpKW = elecKW, chpGas = chpKW / 0.38, chpHeat = chpGas * 0.45;
export const SCENARIOS = [
  { id: "hr", name: "Heat recovery", what: "Condenser heat preheats the mash water through a recovery exchanger and loop pump.",
    capex: 450000 * hrMW, basis: "Assumption: recovered condenser heat at ≈ 75 °C cuts process steam ≈ 18 %; C$450k per MW recovered.",
    d: { fuelKW: -(hrMW / EA.boilerEff) * 1000, steam: -hrSteam, coolKW: -hrMW * 1000 } },
  { id: "cd", name: "Condensate & flash steam", what: "A flash vessel recovers flash steam from the hot condensate into the deaerator.",
    capex: 180000, basis: "Assumption: flash vessel, insulated return and controls; ≈ 2 % of boiler fuel saved.",
    d: { fuelKW: -0.02 * heatMW * 1000, waterM3: -0.15 } },
  { id: "wr", name: "Water recirculation", what: "Scrubber water returns to mashing; polished condensate tops up the cooling tower.",
    capex: 9000 * wellM3h * 0.3, basis: "Assumption: −30 % well water; C$9k per m³/h of fresh water saved.",
    d: { waterM3: -wellM3h * 0.3 } },
  { id: "chp", name: "Combined heat and power", what: "A gas engine sized to the average electrical load; its jacket and exhaust heat preheat the boiler feedwater.",
    capex: 1400 * chpKW, basis: "Assumption: 38 % electrical, 45 % heat efficiency; C$1,400 per kWe; C$12/MWh maintenance.",
    d: { fuelKW: chpGas - chpHeat / EA.boilerEff, gridKW: -chpKW, maint: (12 * chpKW * HOURS) / 1000 } }
];
export const BASE = { fuelKW: heatMW * 1000, gridKW: elecKW, steam: steamTh, coolKW: coolTot, waterM3: wellM3h, gasCostMW, powCostKW, hours: HOURS };
export function scenarioTotals(on) {
  const t = { ...BASE, capex: 0, maint: 0 };
  for (const s of SCENARIOS) if (on.includes(s.id)) { for (const [k, v] of Object.entries(s.d)) t[k] = (t[k] || 0) + v; t.capex += s.capex; }
  t.cost = (t.fuelKW / 1000) * gasCostMW + t.gridKW * powCostKW + t.maint;
  return t;
}

// ---------------------------------------------------------------- how each energy system works (equipment inspection)
export const HOW = {
  substation: "Two step-down transformers take the utility's medium voltage to the plant distribution voltage; breakers isolate each transformer.",
  mcc: "Medium-voltage switchgear feeds the motor control centre: one starter or variable-speed drive per motor, with overload protection, grouped by department.",
  egen: "A diesel generator starts automatically on grid loss and carries the essential bus: controls, fire pumps and emergency lighting.",
  cabinet: "A local control panel: I/O, motor starters and the department's field wiring, linked to the control room.",
  gasskid: "Pipeline gas passes a filter, pressure-reducing valves and a meter before the boiler burners; a slam-shut valve isolates it on fault.",
  boiler: "Fire-tube boilers: the burner fires into the furnace tube, hot gases pass through the tube bundle and boil the water around it; saturated steam leaves from the top.",
  steammeter: "Measures the steam leaving the boiler house — the basis for steam accounting per consumer.",
  header: "A steam manifold: one inlet from the boilers, one branch per consumer, drains and a pressure gauge.",
  steamvalve: "The consumer's temperature controller positions this pneumatic valve, so each user takes only the steam it needs.",
  cooker: "Live steam is injected into the mash; it condenses instantly, heating the mash to cooking temperature in seconds.",
  liq: "Steam heats the jacket or coil of the tank; the enzymes break the starch down while it holds temperature.",
  reboiler: "Steam condenses on one side of the tube bundle and boils the column bottoms on the other; the vapour rises through the column trays.",
  vaporiser: "Condensing steam vaporises and superheats the alcohol so it enters the molecular sieve as a vapour.",
  cdtank: "Collects hot condensate from every indirect steam user; vents flash steam and feeds the return pumps.",
  cdpump: "Pumps condensate to the deaerator; the standby pump starts if the duty pump fails.",
  deaerator: "Steam heats the feedwater close to boiling, stripping dissolved oxygen and CO₂ that would corrode the boilers.",
  bfpump: "Multistage pumps raise the feedwater above boiler pressure; level control in the boiler sets the flow.",
  cooling: "Warm water is sprayed over fill while fans draw air through it; a small part evaporates and cools the rest.",
  cwpump: "Duty / standby centrifugal pumps draw from the tower basin and push cold water through the supply main to every heat source.",
  condenser: "Cooling water flows through the tubes; alcohol vapour from the column top condenses on the outside and drains as reflux and product.",
  cooler: "Hot mash on one side, cooling water on the other: the mash leaves at fermentation temperature.",
  fermcooler: "Beer is pumped from the fermenter through the plate pack and back; cooling water removes the heat released by the yeast.",
  prodcooler: "Cools the hot anhydrous ethanol from the sieves before it goes to the shift tanks.",
  fermenter: "Yeast turns sugar into ethanol and CO₂ and releases heat; the external cooler holds the temperature.",
  scrubber: "Fermentation CO₂ rises through water sprays that capture the alcohol it carries; the water returns to the process.",
  well: "A submersible pump lifts raw groundwater to the treatment plant.",
  ro: "High-pressure pumps push water through spiral membranes in pressure vessels: clean permeate passes, dissolved salts leave in the reject.",
  wtank: "Buffer storage for treated water between the RO plant and its users.",
  compressor: "Oil-injected screw compressors fill the receiver; a refrigerant dryer removes moisture so valve actuators stay dry.",
  receiver: "Stores compressed air and damps pressure swings so the compressors run in long cycles.",
  wwpump: "Submersible pumps lift the collected drains, blow-down and RO reject to the treatment line.",
  hrx: "A plate exchanger moves condenser heat into the mash water instead of rejecting it at the cooling tower.",
  hrpump: "Circulates the recovery loop water between the condenser and the recovery exchanger.",
  flashvessel: "Hot condensate drops in pressure and part of it flashes to low-pressure steam, which is sent to the deaerator.",
  chp: "A gas engine drives a generator; its jacket water and exhaust heat are recovered into the boiler feedwater."
};

// ---------------------------------------------------------------- Energy Flow: guided engineering journey
// The camera follows each flow from its source through the distribution to the users and back; buildings open
// (cutaway) as the journey reaches them. Tags: v verified · b benchmark · a assumption · c conceptual · e estimate.
const powIds = ["grain", "mill", "ferm", "dist", "sieve", "tank", "co", "boiler", "cool", "tower", "air", "ro", "ww", "fire", "admin"].map((k) => `pw-${k}`);
const steamIds = ["st-main", "st-hdr", "st-cv-cook", "st-cook", "st-cv-liq1", "st-liq1", "st-cv-liq2", "st-liq2", "st-cv-reb1", "st-reb1", "st-cv-reb2", "st-reb2", "st-cv-vap", "st-vap", "st-dea"];
const cwAll = ["cw-tower", ...["cond", "mash", "prod", "f1", "f2", "f3", "f4"].flatMap((k) => [`cws-${k}`, `cwr-${k}`])];
const pct = (x) => `${Math.round(x * 100)} %`;
export const TOUR = [
  // electricity
  { ch: "Electricity", nets: ["power"], links: ["pw-main", "pw-egen"], follow: "pw-main", title: "Grid → substation → electrical room",
    text: "Utility power is stepped down by two transformers and travels on the cable tray to the electrical room.",
    facts: [[`${kw(elecKW)} average`, "e"], [`${A.power.v} kWh/L`, "b"], [`${n0(elecKW * 24 * A.days.v / 1000)} MWh/year`, "e"]] },
  { ch: "Electricity", nets: ["power"], links: ["pw-main", ...powIds], focus: ["mcc"], reveal: ["mcc"], title: "Inside the electrical room",
    text: "Switchgear and the motor control centre: one starter or drive per motor, grouped into 15 department feeders.",
    facts: [["15 feeders", "c"], [`Mill ${kw(EA.power.mill)}`, "a"], [`Centrifuges ${kw(EA.power.co)}`, "a"]] },
  { ch: "Electricity", nets: ["power"], links: ["pw-mill", "pm-mill", "pw-grain", "pm-elev", "pw-ferm", ...[1, 2, 3, 4].map((i) => `pm-ag${i}`), "pm-p1"], focus: ["mill", "ferm-1", "ferm-4", "cab-ferm"], reveal: ["mill"], title: "Feeders → panels → motors",
    text: "Inside the mill building the hammer-mill motors; at fermentation one agitator per tank and the beer transfer pump.",
    facts: [["4 agitators × 8 kW", "a"], [`Mill motor ${kw(EA.power.mill)}`, "a"]] },
  // gas and steam
  { ch: "Gas & steam", nets: ["gas"], links: ["ng-boiler"], follow: "ng-boiler", reveal: ["boiler"], title: "Gas skid → boiler burners",
    text: "Pipeline gas is filtered, reduced and metered, then fired in the boiler burners.",
    facts: [[`Gas ${n0(gasM3h)} m³/h`, "e"], [`Fuel ${kw(heatMW * 1000)}`, "e"], [`${A.thermal.v} MJ/L`, "a"]] },
  { ch: "Gas & steam", nets: ["gas", "steam", "condensate"], links: ["ng-boiler", "st-main", "fw-boiler"], focus: ["boiler"], reveal: ["boiler"], title: "Inside the boiler house",
    text: "Fire-tube boilers: the burner fires through the furnace tube and the hot gases boil the water around the tubes; saturated steam leaves from the top.",
    facts: [[`Steam ${th(steamTh)}`, "e"], [`${EA.steamBar} bar(g)`, "a"], [`Efficiency ${pct(EA.boilerEff)}`, "a"]] },
  { ch: "Gas & steam", nets: ["steam"], links: ["st-main", "st-hdr"], follow: "st-main", title: "Main steam → meter → header",
    text: "The main steam line passes the flow meter into the distribution header, which splits it per consumer.",
    facts: [[`${th(steamTh)} · ${kw(steamHeatMW(steamTh) * 1000)}`, "e"]] },
  { ch: "Gas & steam", nets: ["steam"], links: steamIds.slice(1), focus: ["sth", "cv-cook", "cv-liq1", "cv-reb1", "cv-reb2", "cv-vap", "dea"], title: "Header → seven control valves",
    text: "Each branch has a pneumatic control valve driven by its consumer's temperature loop.",
    facts: [[`Beer reboiler ${pct(EA.split.rebBeer)}`, "a"], [`Jet cooker ${pct(EA.split.cook)}`, "a"], [`Rectifier ${pct(EA.split.rebRect)}`, "a"], [`Vaporiser ${pct(EA.split.vap)}`, "a"]] },
  { ch: "Gas & steam", nets: ["steam"], links: ["st-cv-cook", "st-cook", "st-cv-liq1", "st-liq1", "st-cv-liq2", "st-liq2"], follow: "st-cv-cook", followMs: 7000, title: "Steam to cooking",
    text: "Live steam is injected into the mash in the jet cooker; the liquefaction tanks are heated indirectly.",
    facts: [[`Cooker ${th(st.cook)}`, "e"], [`Liquefaction 2 × ${th(st.liq1)}`, "e"], ["Continuous jet cooker", "v"]] },
  { ch: "Gas & steam", nets: ["steam"], links: ["st-cv-reb1", "st-reb1", "st-cv-reb2", "st-reb2", "st-cv-vap", "st-vap"], follow: "st-cv-reb1", followMs: 7000, title: "Steam to distillation",
    text: "The largest users: the beer-column reboiler, the rectifier reboiler and the sieve vaporiser.",
    facts: [[`Beer reboiler ${th(st.rebBeer)} · ${kw(kWof(st.rebBeer))}`, "e"], [`Rectifier ${kw(kWof(st.rebRect))}`, "e"], ["No stillage drying", "v"]] },
  // condensate return
  { ch: "Condensate", nets: ["condensate"], links: ["cd-liq1", "cd-liq2", "cd-reb1", "cd-reb2", "cd-vap", "cd-pa", "cd-pb"], follow: "cd-reb1", followMs: 7000, title: "Condensate back to the receiver",
    text: "Every indirect user returns its hot condensate: water and heat the boiler does not have to replace.",
    facts: [[`Return ${th(condRet)}`, "e"], [`${pct(condRet / steamTh)} of the steam`, "e"]] },
  { ch: "Condensate", nets: ["condensate", "water", "steam"], links: ["cd-dea", "wt-boiler", "st-dea", "fw-pa", "fw-pb", "fw-boiler"], focus: ["cdp-a", "dea", "bfp-a", "boiler"], reveal: ["boiler"], title: "Deaerator → feed pumps → boilers",
    text: "Condensate and make-up water meet in the deaerator; duty / standby feed pumps close the loop back into the boilers.",
    facts: [[`Feedwater ${th(feedTh)}`, "e"], [`Make-up ${m3(makeup)}`, "e"], [`Blow-down ${pct(EA.blowdown)}`, "a"]] },
  // fermentation temperature control and cooling water
  { ch: "Cooling", nets: ["cooling"], links: ["cw-tower", "cws-cond", "cwr-cond"], focus: ["cooling", "cwpump"], reveal: ["cwpump"], title: "Cooling tower and pump house",
    text: "Inside the pump house: duty / standby pumps between the suction and discharge headers send cold water to every heat source.",
    facts: [[`Circulation ${m3(cwM3h(coolTot))}`, "e"], [`ΔT ${EA.cwDT} K`, "a"]] },
  { ch: "Cooling", nets: ["cooling"], links: ["cws-cond", "cwr-cond", "cws-prod", "cwr-prod"], follow: "cws-cond", followMs: 6500, title: "Cold water to the condenser",
    text: "The condenser takes the biggest share: the reboiler heat leaves the plant here, through the cooling water.",
    facts: [[`Condenser ${kw(coolKW.cond)} · ${m3(cwM3h(coolKW.cond))}`, "a"]] },
  { ch: "Cooling", nets: ["cooling", "co2"], links: ["cws-mash", "cwr-mash", ...[1, 2, 3, 4].flatMap((i) => [`cws-f${i}`, `cwr-f${i}`]), ...[1, 2, 3, 4].map((i) => `co2-f${i}`)], focus: ["fhx-1", "fhx-2", "fhx-3", "fhx-4", "cooler"], title: "Fermentation temperature control",
    text: "Beer circulates through a plate cooler on each fermenter; the CO₂ released goes to the scrubber.",
    facts: [[`Fermentation ${kw(fermKW)}`, "e"], [`${kw(coolKW.ferm)} per fermenter`, "e"], ["4 × 283,000 L", "v"], [`CO₂ ${th(co2Th)}`, "e"]] },
  { ch: "Cooling", nets: ["cooling", "water", "waste"], links: [...cwAll, "wt-tower", "ww-tower"], focus: ["cooling", "cwpump", "wt-2"], title: "Warm return and tower make-up",
    text: "All warm returns go back to the tower, which rejects the heat by evaporation; treated water replaces evaporation and blow-down.",
    facts: [[`Heat rejected ${kw(coolTot)}`, "e"], [`Evaporation ${m3(evap)}`, "e"], [`Make-up ${m3(towerMU)}`, "e"]] },
  // water
  { ch: "Water", nets: ["water", "waste"], links: ["pw-well1", "pw-well2", "pw-store", "ww-ro"], focus: ["well-1", "well-2", "ro"], reveal: ["ro"], title: "Wells → reverse osmosis",
    text: "Inside the RO plant: cartridge filters, high-pressure pumps and membrane pressure vessels; permeate to storage, reject to wastewater.",
    facts: [[`> ${n0(A.water.v * 1000)} L/day`, "v"], [`Permeate ${m3(perm)}`, "e"], [`Recovery ${pct(EA.roRecovery)}`, "a"]] },
  { ch: "Water", nets: ["water"], links: ["pw-store2", "pw-mash", "wt-boiler", "wt-tower"], follow: "pw-mash", followMs: 6500, title: "Treated water to its users",
    text: "Mashing, boiler make-up through the deaerator, and cooling-tower make-up.",
    facts: [[`Mashing ${m3(procW)}`, "e"], [`Boiler ${m3(makeup)}`, "e"], [`Tower ${m3(towerMU)}`, "e"]] },
  // compressed air
  { ch: "Compressed air", nets: ["air"], links: ["ca-recv", "ca-dist", "ca-sieve", "ca-cook", "ca-mill", "pw-air"], focus: ["compressor", "receiver"], reveal: ["compressor"], title: "Compressors → receiver → valves",
    text: "Inside the compressor house: screw compressors and a refrigerant dryer; instrument air drives the steam and sieve valves.",
    facts: [[`${EA.airNm3h} Nm³/h at 7 bar(g)`, "a"], [`${kw(EA.power.air)}`, "a"]] },
  // balance
  { ch: "Balance", nets: ["gas", "steam", "condensate", "power", "cooling", "water", "air"], links: null, focus: null, title: "Energy per litre",
    text: `Heat ${A.thermal.v} MJ/L in gas and ${A.power.v} kWh/L (${(A.power.v * 3.6).toFixed(2)} MJ) electricity; about ${pct(coolTot / (heatMW * 1000))} of the fuel heat leaves through the cooling tower — the target of heat recovery.`,
    facts: [[`${(A.thermal.v + A.power.v * 3.6).toFixed(1)} MJ/L`, "e"], [`Fuel ${kw(heatMW * 1000)}`, "e"], [`Electricity ${kw(elecKW)}`, "e"], [`Tower ${kw(coolTot)}`, "e"]] }
];

// ---------------------------------------------------------------- micro-diagrams for the tour card (one per chapter)
// a clean horizontal schematic: source → distribution → users → return / balance; the active step lights its nodes
export const SCHEMAS = {
  "Electricity": { nodes: ["Substation", "Electrical room", "Feeders", "Department panels", "Motors & loads"],
    figs: [[`${kw(elecKW)} average`, "e"], [`${n0(elecKW * 24 * A.days.v / 1000)} MWh/yr`, "e"], ["15 feeders", "c"]] },
  "Gas & steam": { nodes: ["Gas skid", "Boiler house", "Steam header", "Control valves", "Process users", "Condensate"], loop: true,
    figs: [[`Fuel ${kw(heatMW * 1000)}`, "e"], [`Steam ${th(steamTh)}`, "e"], [`${EA.steamBar} bar(g)`, "a"]] },
  "Condensate": { nodes: ["Steam users", "Receiver", "Return pumps", "Deaerator", "Feed pumps", "Boilers"], loop: true,
    figs: [[`Return ${th(condRet)}`, "e"], [`${pct(condRet / steamTh)} recovered`, "e"], [`Make-up ${m3(makeup)}`, "e"]] },
  "Cooling": { nodes: ["Cooling tower", "Pump house", "Supply main", "Heat sources", "Warm return"], loop: true,
    figs: [[`${m3(cwM3h(coolTot))}`, "e"], [`${kw(coolTot)} rejected`, "e"], [`ΔT ${EA.cwDT} K`, "a"]] },
  "Water": { nodes: ["Wells", "Reverse osmosis", "Storage", "Process users", "Wastewater"],
    figs: [[`Wells ${m3(wellM3h)}`, "e"], [`Permeate ${m3(perm)}`, "e"], [`Reject ${m3(reject)}`, "e"]] },
  "Compressed air": { nodes: ["Compressors", "Dryer", "Receiver", "Air header", "Valves & instruments"],
    figs: [[`${EA.airNm3h} Nm³/h`, "a"], ["7 bar(g)", "a"], [`${kw(EA.power.air)}`, "a"]] },
  "Balance": { nodes: ["Gas + power in", "Boilers & motors", "Steam · cooling · air", "Ethanol out", "Heat to tower"],
    figs: [[`${(A.thermal.v + A.power.v * 3.6).toFixed(1)} MJ/L`, "e"], [`${pct(coolTot / (heatMW * 1000))} of fuel heat to tower`, "e"]] }
};
// which schematic nodes each tour step shows (by step title)
const HL = {
  "Grid → substation → electrical room": [0, 1], "Inside the electrical room": [1, 2], "Feeders → panels → motors": [2, 4],
  "Gas skid → boiler burners": [0, 1], "Inside the boiler house": [1, 1], "Main steam → meter → header": [1, 2], "Header → seven control valves": [2, 3],
  "Steam to cooking": [3, 4], "Steam to distillation": [3, 4],
  "Condensate back to the receiver": [0, 2], "Deaerator → feed pumps → boilers": [2, 5],
  "Cooling tower and pump house": [0, 1], "Cold water to the condenser": [2, 3], "Fermentation temperature control": [3, 3], "Warm return and tower make-up": [4, 4],
  "Wells → reverse osmosis": [0, 1], "Treated water to its users": [2, 3],
  "Compressors → receiver → users": [0, 4], "Energy per litre": [0, 4]
};
for (const st of TOUR) st.hl = HL[st.title] || [0, 0];

// ---------------------------------------------------------------- where the energy goes (explore panel)
// heat: fuel → boiler losses + steam to each consumer (splits are the assumptions in EA); power: feeder loads (EA.power)
const sk = (t) => steamHeatMW(t) * 1000;
export const BREAKDOWN = {
  heat: [["Boiler losses", heatMW * 1000 * (1 - EA.boilerEff), "#64748b"], ["Distillation", sk(st.rebBeer + st.rebRect), "#3b82f6"], ["Jet cooker", sk(st.cook), "#f97316"], ["Liquefaction", sk(st.liq1 + st.liq2), "#fb923c"], ["Sieve vaporiser", sk(st.vap), "#22d3ee"], ["Deaerator", sk(st.dea), "#fdba74"]],
  power: [["Hammer mill", EA.power.mill, "#f59e0b"], ["Fermentation", EA.power.ferm, "#a855f7"], ["Centrifuges", EA.power.co, "#a16207"], ["Boiler house", EA.power.boiler, "#f97316"], ["Cooling pumps + fans", EA.power.cool + EA.power.tower, "#3b82f6"], ["Distillation", EA.power.dist, "#60a5fa"], ["Other", EA.power.grain + EA.power.sieve + EA.power.tank + EA.power.air + EA.power.ro + EA.power.ww + EA.power.admin, "#94a3b8"]]
};

// ---------------------------------------------------------------- per-equipment demand (Equipment Register)
// Each item carries only its own load; a department's feeder load that is not itemised to a motor sits on the
// department's local panel, so equipment and department totals never double count. Totals reconcile with the model:
// electricity 333 kW (EA.power), steam to consumers (EA.split), cooling (EA.cool + fermentation), water, air.
const pw = EA.power;
const DEMAND = {
  mill: { power: pw.mill }, elevator: { power: 9 }, "cab-grain": { power: pw.grain - 9 },
  "ferm-1": { power: 8 }, "ferm-2": { power: 8 }, "ferm-3": { power: 8 }, "ferm-4": { power: 8 }, "pump-1": { power: pw.ferm - 32 },
  "pump-2": { power: pw.dist }, "cab-sieve": { power: pw.sieve }, "pump-3": { power: pw.tank }, centrifuge: { power: pw.co },
  boiler: { power: pw.boiler - 15 - 4, gas: heatMW }, "bfp-a": { power: 15 }, "cdp-a": { power: 4 },
  cwpump: { power: pw.cool }, cooling: { power: pw.tower, water: towerMU }, compressor: { power: pw.air },
  ro: { power: pw.ro - 6, water: wellM3h }, "well-1": { power: 3 }, "well-2": { power: 3 }, wwpump: { power: pw.ww }, admin: { power: pw.admin },
  cooker: { steam: st.cook * 1000 }, "liq-1": { steam: st.liq1 * 1000 }, "liq-2": { steam: st.liq2 * 1000 },
  "reb-beer": { steam: st.rebBeer * 1000 }, "reb-rect": { steam: st.rebRect * 1000 }, "sieve-vap": { steam: st.vap * 1000 }, dea: { steam: st.dea * 1000, water: makeup },
  condenser: { cool: coolKW.cond }, cooler: { cool: coolKW.mash }, prodcooler: { cool: coolKW.prod },
  "fhx-1": { cool: coolKW.ferm }, "fhx-2": { cool: coolKW.ferm }, "fhx-3": { cool: coolKW.ferm }, "fhx-4": { cool: coolKW.ferm },
  slurry: { water: procW }, "dist-structure": { air: EA.airNm3h * 0.35 }, "sieve-3": { air: EA.airNm3h * 0.25 }, "cv-cook": { air: EA.airNm3h * 0.1 }
};
DEMAND.mill.air = EA.airNm3h * 0.3;
export const REGISTER = { demand: DEMAND, prices: { gas: A.gasPrice.v, power: A.powerPrice.v }, hours: A.days.v * 24, latent: EA.latent, cwDT: EA.cwDT, tag: { power: "a", steam: "e", cool: "a", water: "e", air: "a", gas: "e" } };

// ---------------------------------------------------------------- Inside the Process (equipment-level explanation)
// Plain-language description of each core unit; values tagged v verified · b benchmark (typical dry-mill range) ·
// a assumption · e estimate (calculated in this model). Labels are drawn next to the animated streams.
export const INSIDE = {
  mill: { name: "Hammer mill", short: "Hammer mill", fn: "Breaks the wheat kernels into a coarse meal so water and enzymes can reach the starch.",
    in: ["Cleaned feed wheat"], transform: "Hammers on a fast rotor shatter the kernels; the meal passes through a screen once it is fine enough.", out: ["Wheat meal to the slurry tank"],
    util: [["Mill motor", kw(EA.power.mill), "a"], ["Plant air · dust filter", `${Math.round(EA.airNm3h * 0.3)} Nm³/h`, "a"]],
    kpi: [["Wheat milled", "≈ 110 t/day", "v"], ["Mill type", "Hammer mill", "v"]],
    labels: { in: "Wheat in", out: "Meal out" } },
  slurry: { name: "Slurry tank (mash preparation)", short: "Slurry tank", fn: "Mixes the meal with process water and enzyme into a pumpable slurry.",
    in: ["Wheat meal", "Process water", "Alpha-amylase enzyme"], transform: "The agitator keeps the meal suspended while it wets and the enzyme starts to work.", out: ["Slurry to the jet cooker"],
    util: [["Process water", m3(procW), "e"]], kpi: [["Wheat", "≈ 110 t/day", "v"]],
    labels: { in: "Meal in", water: "Water + enzyme", out: "Slurry → cooker" } },
  cooker: { name: "Continuous jet cooker", short: "Jet cooker", fn: "Heats the slurry in seconds by injecting live steam, sterilising it and opening up the starch.",
    in: ["Slurry", "Live steam"], transform: "Steam condenses directly into the slurry in the nozzle; the starch granules swell and gelatinise.", out: ["Hot cooked mash to liquefaction"],
    util: [["Steam", `${th(st.cook)} · ${kw(kWof(st.cook))}`, "e"]], kpi: [["Cooking temperature", "≈ 105–120 °C", "b"], ["Contact time", "seconds to minutes", "b"], ["Type", "Continuous jet cooker", "v"]],
    labels: { in: "Slurry in", steam: "Live steam", out: "Cooked mash" } },
  liq: { name: "Liquefaction tank", short: "Liquefaction", fn: "Holds the hot mash while the enzyme cuts the long starch chains into shorter sugars.",
    in: ["Cooked mash"], transform: "A steam coil keeps the mash at temperature; slow circulation, no boiling.", out: ["Liquefied mash to the mash cooler"],
    util: [["Steam (coil)", `${th(st.liq1)} per tank`, "e"]], kpi: [["Temperature", "≈ 85–95 °C", "b"], ["Holding time", "≈ 1–2 h", "b"]],
    labels: { in: "Cooked mash in", steam: "Steam to coil", out: "Liquefied mash" } },
  ferm: { name: "Fermenter", short: "Fermenter", fn: "Yeast turns the sugars into ethanol and CO₂; the heat it releases is removed by an external plate cooler.",
    in: ["Cooled mash (sugars)", "Yeast"], transform: "Yeast ferments the sugars; CO₂ bubbles rise; the agitator keeps solids suspended; beer is circulated through the cooler.", out: ["Beer to the beer well", "CO₂ to the scrubber"],
    util: [["Cooling (plate cooler)", kw(coolKW.ferm), "e"], ["Agitator", "8 kW", "a"]],
    kpi: [["Volume", "283,000 L", "v"], ["Fill time", "≈ 20 h", "v"], ["Fermentation", "48 h", "v"], ["Beer strength", "10–12 % v/v", "v"], ["Temperature", "≈ 30–34 °C", "b"], ["CO₂", th(co2Th / 4), "e"]],
    labels: { in: "Mash in", out: "Beer out", cool: "Cooling loop", gas: "CO₂ → scrubber" } },
  column: { name: "Beer column", short: "Beer column", fn: "Strips the alcohol from the fermented beer: steam heat at the bottom boils it, the vapour rises tray by tray.",
    in: ["Beer (10–12 % v/v)", "Steam heat via the reboiler"], transform: "On every tray rising vapour meets falling liquid; the light alcohol goes up, water and solids go down.", out: ["Alcohol vapour (≈ 94 %) to the rectifier", "Whole stillage to the centrifuges"],
    util: [["Steam (reboiler)", `${th(st.rebBeer)} · ${kw(kWof(st.rebBeer))}`, "e"], ["Cooling (condenser)", kw(coolKW.cond), "a"]],
    kpi: [["Overhead strength", "≈ 94 %", "v"], ["Bottom temperature", "≈ 100–110 °C", "b"], ["Pressure", "near atmospheric", "a"]],
    labels: { in: "Beer feed", heat: "Steam heat", out: "Alcohol vapour", bottoms: "Whole stillage" } },
  rect: { name: "Rectifier column", short: "Rectifier", fn: "Concentrates the alcohol vapour from the beer column before dehydration.",
    in: ["Alcohol vapour from the beer column"], transform: "More trays and reflux refine the vapour; water-rich liquid drains to the bottom.", out: ["Rectified vapour to the molecular sieve", "Water-rich bottoms"],
    util: [["Steam (reboiler)", `${th(st.rebRect)} · ${kw(kWof(st.rebRect))}`, "e"]], kpi: [["Feed strength", "≈ 94 %", "v"]],
    labels: { in: "Vapour in", heat: "Steam heat", out: "To molecular sieve", bottoms: "Water-rich bottoms" } },
  sieve: { name: "Molecular sieve", short: "Molecular sieve", fn: "Removes the last water: zeolite beads adsorb water molecules and let ethanol pass.",
    in: ["Superheated alcohol vapour (≈ 94 %)"], transform: "Two beds adsorb while the other two release their water; the pairs switch on a timed cycle.", out: ["Anhydrous ethanol (99.5 %)", "Regeneration stream back to distillation"],
    util: [["Steam (vaporiser)", kw(kWof(st.vap)), "e"], ["Instrument air · switching valves", `${Math.round(EA.airNm3h * 0.25)} Nm³/h`, "a"]],
    kpi: [["Vessels", "4", "v"], ["Outlet purity", "99.5 %", "v"], ["Upgrade", "2011 (KATZEN design)", "v"]],
    labels: { in: "Vapour ≈ 94 %", out: "Ethanol 99.5 %", regen: "Regeneration" } },
  centrifuge: { name: "Decanter centrifuge", short: "Centrifuge", fn: "Splits the whole stillage into a wet cake and a thin liquid.",
    in: ["Whole stillage from the beer column"], transform: "The spinning bowl throws the solids to the wall; a scroll pushes them to one end while the liquid leaves the other.", out: ["Wet distillers grain (WDG)", "Thin stillage to the feedlot"],
    util: [["Drive motors", kw(EA.power.co), "a"]], kpi: [["WDG moisture", "75–78 %", "v"], ["Thin stillage", "≈ 9 % dissolved solids", "v"]],
    labels: { in: "Whole stillage", out: "Wet cake (WDG)", thin: "Thin stillage" } },
  evap: { name: "Evaporation and drying", short: "Evaporation", na: true, fn: "Not part of this plant: the stillage is not evaporated or dried — wet cake and thin stillage go to the adjacent feedlot, which avoids the plant's largest thermal load (verified public information)." }
};
