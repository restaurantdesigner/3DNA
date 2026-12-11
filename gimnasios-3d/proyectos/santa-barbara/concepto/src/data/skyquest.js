// SKY MONKEY QUEST — a hands-only ceiling route ("monkey-bar odyssey") for layout B (main option).
// Plan metres: X = east, Y = north (same frame as site.js / layouts.js). Heights above the finished floor.
// The rig hangs from the soffit slab (clear height 2.80 m, ASSUMED until surveyed). Anchoring to be confirmed by a
// structural engineer — see docs/SKY_QUEST.md.
//
// Pure data + a pure clash checker: runs in the browser and in Node (`node tools/…` or a one-off import).
// The ceiling-service geometry below MIRRORS src/viewer/building.js (ducts, LED runs, track rails, slats, downlights):
// if that file changes, update CEILING here and re-run checkSkyQuest().
import { pointInPolygon } from './geom.js?v=mxj2hu9n';

export const H = 2.8;

/** Grip heights (m above floor). A 1.80 m member reaches ≈2.30–2.35 m with straight arms: at 2.38 m the feet clear
 *  the floor with slightly bent knees — the classic low-ceiling "tuck hang". Taller members tuck more. */
export const GRIP = { bars: 2.38, ladder: 2.38, rings: 2.27, peg: 2.33, rope: 2.25, rest: 2.32, spin: 2.37, lache: 2.38, balls: 2.3, chain: 2.28, rail: 2.45 };
/** Rig width (between the two side rails) and spacing of the elements along the route. */
export const RIG = { width: 0.5, top: 2.47, hangerPitch: 1.2 };
export const PITCH = { bars: 0.4, ladder: 0.3, rings: 0.6, peg: 0.3, rope: 0.9, rest: 0.8, spin: 0.45, lache: 0.85, balls: 0.5, chain: 0.55 };

/** Speeds (m/s) for the time estimate: a strong athlete and a fit regular member; rests counted as fixed time (s). */
export const PACE = {
  athlete: { bars: 0.5, ladder: 0.5, rings: 0.38, peg: 0.16, rope: 0.32, spin: 0.36, lache: 0.45, balls: 0.3, chain: 0.34, rest: 12 },
  member: { bars: 0.28, ladder: 0.28, rings: 0.2, peg: 0.08, rope: 0.16, spin: 0.17, lache: 0.2, balls: 0.14, chain: 0.17, rest: 30 },
};

export const TYPE_NAMES = {
  bars: { en: 'Monkey bars', es: 'Barras' },
  ladder: { en: 'Horizontal ladder', es: 'Escalera horizontal' },
  rings: { en: 'Swing rings', es: 'Anillas' },
  peg: { en: 'Peg plank', es: 'Tabla de clavijas' },
  rope: { en: 'Rope vines', es: 'Lianas de cuerda' },
  rest: { en: 'Rest platform (elbow slings)', es: 'Descanso (cinchas de codo)' },
  spin: { en: 'Rolling rungs (they spin in the hand)', es: 'Barras giratorias (ruedan en la mano)' },
  lache: { en: 'Lache leaps (swing and fly to the next bar)', es: 'Saltos lache (balanceo y vuelo a la siguiente barra)' },
  balls: { en: 'Cannonball grips', es: 'Bolas de agarre' },
  chain: { en: 'Chain handles (they swing)', es: 'Asas con cadena (se balancean)' },
};

/** The route, in travel order. Each segment is a polyline; consecutive segments share their end / start point. */
export const SEGMENTS = [
  { id: 'A', type: 'bars', pts: [[18.05, 12.85], [13.9, 12.85]], name: { en: 'X-Gate Sprint', es: 'Sprint X-Gate' } },
  { id: 'B', type: 'rings', pts: [[13.9, 12.85], [10.9, 12.85]], name: { en: 'Gallery Rings', es: 'Anillas de la galería' } },
  { id: 'C', type: 'spin', pts: [[10.9, 12.85], [7.0, 12.85]], name: { en: 'Rolling Rungs', es: 'Barras giratorias' } },
  { id: 'R1', type: 'rest', pts: [[7.0, 12.85], [6.2, 12.85]], name: { en: 'Crossroads Rest', es: 'Descanso del cruce' } },
  { id: 'D', type: 'peg', pts: [[6.2, 12.85], [6.2, 15.5]], name: { en: 'Peg Climb', es: 'Clavijas' } },
  { id: 'E', type: 'rope', pts: [[6.2, 15.5], [3.1, 15.5]], name: { en: 'Rope Vines', es: 'Lianas' } },
  { id: 'F', type: 'bars', pts: [[3.1, 15.5], [3.1, 17.7]], name: { en: 'Tunnel Entry', es: 'Entrada al túnel' } },
  { id: 'F2', type: 'lache', pts: [[3.1, 17.7], [3.1, 20.3]], name: { en: 'Tunnel Leap', es: 'Salto del túnel' } },
  { id: 'R2', type: 'rest', pts: [[3.1, 20.3], [3.1, 21.1]], name: { en: 'Tunnel Rest', es: 'Descanso del túnel' } },
  { id: 'G', type: 'balls', pts: [[3.1, 21.1], [3.1, 25.4]], name: { en: 'Cannonball Alley', es: 'Callejón de bolas' } },
  { id: 'H', type: 'rings', pts: [[3.1, 25.4], [3.1, 28.95], [6.6, 28.95]], name: { en: 'North Rings', es: 'Anillas norte' } },
  { id: 'I', type: 'bars', loop: true, pts: [[6.6, 28.95], [6.6, 26.9], [10.6, 26.9], [10.6, 28.95]], name: { en: 'Turf Loop', es: 'Bucle del césped' } },
  { id: 'R3', type: 'rest', pts: [[10.6, 28.95], [11.4, 28.95]], name: { en: 'Loop Rest', es: 'Descanso del bucle' } },
  { id: 'J', type: 'bars', pts: [[11.4, 28.95], [14.7, 28.95]], name: { en: 'North Aisle Run', es: 'Pasillo norte' } },
  { id: 'J2', type: 'chain', pts: [[14.7, 28.95], [18.0, 28.95]], name: { en: 'Chain Gang', es: 'Las cadenas' } },
  { id: 'K', type: 'rings', pts: [[18.0, 28.95], [21.6, 28.95]], name: { en: 'Final Rings', es: 'Anillas finales' } },
  { id: 'L', type: 'ladder', pts: [[21.6, 28.95], [22.9, 28.95]], name: { en: 'Summit Ladder', es: 'Escalera final' } },
];
/** Closing side of the Turf Loop (shared with the aisle) — built, but not part of the one-way Full Quest length. */
export const LOOP_CLOSE = { id: 'I2', type: 'bars', pts: [[10.6, 28.95], [6.6, 28.95]], name: { en: 'Turf Loop — return side (laps)', es: 'Bucle — lado de retorno (vueltas)' } };

/** Game levels: every level ends at a checkpoint pad (tap = stop the clock). Black X = Gold + 3 laps of the Turf Loop. */
export const LEVELS = [
  { id: 'bronze', color: '#c98a55', to: 'cp1', name: { en: 'BRONZE · South Sprint', es: 'BRONCE · Sprint sur' }, note: { en: 'X-Gate to the crossroads: bars, rings, rolling rungs', es: 'De la X al cruce: barras, anillas, barras giratorias' } },
  { id: 'silver', color: '#cfd3d8', to: 'cp2', name: { en: 'SILVER · Into the Tunnel', es: 'PLATA · Al túnel' }, note: { en: '+ pegs, rope vines and the Tunnel Leap', es: '+ clavijas, lianas y el salto del túnel' } },
  { id: 'gold', color: '#f3c98b', to: 'finish', name: { en: 'GOLD · Full Quest', es: 'ORO · Quest completo' }, note: { en: 'The whole route to the bell', es: 'Todo el recorrido hasta la campana' } },
  { id: 'blackx', color: '#ffffff', to: 'finish', laps: 3, name: { en: 'BLACK X · Legend', es: 'BLACK X · Leyenda' }, note: { en: 'Gold + 3 extra laps of the Turf Loop, no feet on the floor', es: 'Oro + 3 vueltas extra al bucle, sin pisar el suelo' } },
];

/** Stations: floor-level start / finish (flush impact tiles + timer post), checkpoints (sensor pads). */
export const STATIONS = [
  { id: 'start', type: 'start', at: [18.4, 12.85], mat: [17.45, 12.25, 18.75, 13.1], name: { en: 'START — under the walkway X', es: 'SALIDA — bajo la X del pasillo' } },
  { id: 'cp1', type: 'checkpoint', at: [6.2, 12.85], name: { en: 'Checkpoint 1 — crossroads', es: 'Control 1 — cruce' } },
  { id: 'cp2', type: 'checkpoint', at: [3.1, 20.7], name: { en: 'Checkpoint 2 — tunnel', es: 'Control 2 — túnel' } },
  { id: 'cp3', type: 'checkpoint', at: [11.0, 28.95], name: { en: 'Checkpoint 3 — after the loop', es: 'Control 3 — tras el bucle' } },
  { id: 'finish', type: 'finish', at: [22.9, 28.95], mat: [21.4, 28.6, 23.3, 29.3], name: { en: 'FINISH — ring the bell', es: 'META — toca la campana' } },
];

/** Suspended X light sculptures (X GOLD concept; hung at ≈2.38 m, i.e. AT grip height). Defaults = the brief /
 *  architecture.js (FEATURES_EAST, kind 'ceilx') on 2026-12-11; pass the live list to checkSkyQuest({ xSpots }).
 *  Keep-out: the rig edge stays ≥ 0.3 m outside the circle around the X (radius = size · √2 / 2). */
export const X_SPOTS = [
  { id: 'ceil-x-gallery', at: [13.4, 9.7], size: 2.2 }, { id: 'ceil-x-walk', at: [19.6, 12.2], size: 1.5 }, { id: 'ceil-x-hall', at: [27.4, 15.7], size: 1.4 },
];
export const X_CLEAR = 0.3;
export const xKeepOut = (x) => (x.size || 1.5) * Math.SQRT2 / 2 + X_CLEAR;

// ── geometry helpers
const len2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const polyLength = (pts) => pts.slice(1).reduce((s, p, i) => s + len2(pts[i], p), 0);
function segDist(p, a, b) { // distance point → segment
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function segSegDist(a, b, c, d) {
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return 0;
  return Math.min(segDist(a, c, d), segDist(b, c, d), segDist(c, a, b), segDist(d, a, b));
}
/** Distance from a polyline to a polygon (0 if they overlap / it runs inside). */
function polyToPolygon(pts, poly) {
  if (pts.some((p) => pointInPolygon(p, poly))) return 0;
  let m = Infinity;
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < poly.length; j++) m = Math.min(m, segSegDist(pts[i], pts[i + 1], poly[j], poly[(j + 1) % poly.length]));
  return m;
}
const rect = (cx, cy, w, d, rotDeg = 0) => {
  const r = (rotDeg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
};
const bbox = (poly) => ({ x0: Math.min(...poly.map((p) => p[0])), x1: Math.max(...poly.map((p) => p[0])), y0: Math.min(...poly.map((p) => p[1])), y1: Math.max(...poly.map((p) => p[1])) });

/** Point at distance s along the whole route (main segments in order). Returns { p:[x,y], dir:[dx,dy], seg, segIdx, sInSeg }. */
export function routePolyline() {
  const pts = [];
  for (const s of SEGMENTS) for (const p of s.pts) if (!pts.length || len2(pts[pts.length - 1], p) > 1e-6) pts.push(p);
  return pts;
}
export function sampleRoute(s) {
  let acc = 0;
  for (let k = 0; k < SEGMENTS.length; k++) {
    const seg = SEGMENTS[k], L = polyLength(seg.pts);
    if (s <= acc + L || k === SEGMENTS.length - 1) {
      let r = Math.max(0, Math.min(L, s - acc));
      const sIn = r;
      for (let i = 0; i < seg.pts.length - 1; i++) {
        const a = seg.pts[i], b = seg.pts[i + 1], l = len2(a, b);
        if (r <= l || i === seg.pts.length - 2) { const t = l ? Math.min(1, r / l) : 0; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], seg, segIdx: k, sInSeg: sIn, segLen: L, s0: acc }; }
        r -= l;
      }
    }
    acc += L;
  }
}

/** Route distance of a station (first route point within 0.2 m of it). */
export function stationDistance(id) {
  const st = STATIONS.find((x) => x.id === id); if (!st) return -1;
  if (st.type === 'start') return 0;
  if (st.type === 'finish') return SEGMENTS.reduce((a, g) => a + polyLength(g.pts), 0);
  const L = SEGMENTS.reduce((a, g) => a + polyLength(g.pts), 0);
  for (let x = 0; x <= L; x += 0.05) { const p = sampleRoute(x).p; if (Math.hypot(p[0] - st.at[0], p[1] - st.at[1]) < 0.2) return x; }
  return -1;
}
export const TOTAL_LENGTH = SEGMENTS.reduce((s, g) => s + polyLength(g.pts), 0);
export const LOOP_LENGTH = polyLength(SEGMENTS.find((s) => s.id === 'I').pts) + polyLength(LOOP_CLOSE.pts);
export const ELEMENT_COUNT = (() => {
  const c = {};
  for (const s of [...SEGMENTS, LOOP_CLOSE]) c[s.type] = (c[s.type] || 0) + (s.type === 'rest' ? 1 : Math.round(polyLength(s.pts) / PITCH[s.type]));
  return c;
})();
/** Estimated time (s) for each profile, cumulative at every segment end. */
export function estimate(profile = 'member') {
  const P = PACE[profile]; let t = 0;
  const splits = SEGMENTS.map((s) => { t += s.type === 'rest' ? P.rest : polyLength(s.pts) / P[s.type]; return { id: s.id, t }; });
  return { total: t, splits };
}
/** Race clock (s) at route distance d for a profile — used by the HUD timer. */
export function clockAt(d, profile = 'member') {
  const P = PACE[profile]; let acc = 0, t = 0;
  for (const s of SEGMENTS) {
    const L = polyLength(s.pts), dt = s.type === 'rest' ? P.rest : L / P[s.type];
    if (d <= acc + L) return t + (L ? (d - acc) / L : 0) * dt;
    acc += L; t += dt;
  }
  return t;
}
export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ── ceiling services (mirror of src/viewer/building.js for layout B — heights below the soffit H)
export const CEILING = {
  ducts: { r: 0.2, zAxis: H - 0.32, lines: [[[2.4, 13.6], [2.4, 29.6], [26.5, 29.6]], [[2.4, 13.6], [24.2, 13.6]], [[13.3, 13.6], [13.3, 8.0]]] }, // Ø400, bottom at 2.28 m
  ledRunZ: H - 0.36, // suspended linear LED runs, 1.8 m pitch along each zone's long axis (not in the tunnel / circulation: one run)
  trackRailZ: H - 0.16, trackHeadLow: H - 0.37, // black track rail + spot heads down to ≈2.43 m, on every route bbox ≥ 3 m (centre line)
  slatsZ: [H - 0.145, H - 0.025], // black E–W slats, 50 mm wide at 160 mm pitch (all zones except wet / staff / tunnel)
  downlightZ: H - 0.04, // flush lens, regular 2.0 m (circulation) / 2.4 m grid
};

/** Ceiling LED runs exactly as building.js builds them: [[x,y],[x,y]] lines for every zone of the layout. */
export function ledRuns(zones) {
  const out = [];
  for (const z of zones) {
    if (z.id === 'tunnel' || z.id === 'storage') continue;
    const bb = bbox(z.poly), horiz = bb.x1 - bb.x0 >= bb.y1 - bb.y0, sp = z.cat === 'circulation' ? 99 : 1.8;
    for (let o = (horiz ? bb.y0 : bb.x0) + 0.9; o < (horiz ? bb.y1 : bb.x1) - 0.5; o += sp) {
      const s0 = (horiz ? bb.x0 : bb.y0) + 0.5, s1 = (horiz ? bb.x1 : bb.y1) - 0.5; let start = null;
      for (let s = s0; s <= s1 + 1e-6; s += 0.25) {
        const p = horiz ? [s, o] : [o, s], inside = pointInPolygon(p, z.poly);
        if (inside && start === null) start = s;
        if ((!inside || s + 0.25 > s1) && start !== null) { const e = inside ? s : s - 0.25; if (e - start > 0.8) out.push({ zone: z.id, a: horiz ? [start, o] : [o, start], b: horiz ? [e, o] : [o, e] }); start = null; }
      }
    }
  }
  return out;
}
export function trackRails(routes) {
  return routes.filter(Boolean).map((r) => { const bb = bbox(r.poly), horiz = bb.x1 - bb.x0 >= bb.y1 - bb.y0, cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2; return { id: r.id, horiz, len: horiz ? bb.x1 - bb.x0 : bb.y1 - bb.y0, a: horiz ? [bb.x0, cy] : [cx, bb.y0], b: horiz ? [bb.x1, cy] : [cx, bb.y1] }; }).filter((r) => r.len >= 3);
}

// ── ceiling coordination package: what the Sky Monkey Quest changes in the ceiling so that nothing clashes
/** Duct crossing = a flat-oval 600 × 200 section over the rig (bottom 2.50 m, rig top 2.47 m), 0.3 m tapers each side. */
export const DUCT_RAISE = { half: 0.6, taper: 0.3, w: 0.6, h: 0.2, bottom: 2.5 };
const LED_CLEAR = 0.3, RAIL_CLEAR = 0.35;
function segParam(p1, p2, q1, q2) { // parameter u (0..1) along q where p-segment crosses it, or null
  const r = [p2[0] - p1[0], p2[1] - p1[1]], sv = [q2[0] - q1[0], q2[1] - q1[1]], den = r[0] * sv[1] - r[1] * sv[0];
  if (Math.abs(den) < 1e-9) return null;
  const w = [q1[0] - p1[0], q1[1] - p1[1]], t = (w[0] * sv[1] - w[1] * sv[0]) / den, u = (w[0] * r[1] - w[1] * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? u : null;
}
/**
 * Coordinated ceiling for layout B: ducts with raised flat-oval spans where the rig crosses them, LED runs stopped
 * 0.30 m short of the rig, track rails cut back to 0.35 m from the rig (pieces < 1.0 m dropped).
 * Returns { ducts: [{ a, b, raised: [[s0, s1]] }], ledRuns, trackRails, changes: [{ en, es }] }.
 */
export function coordinateCeiling(layout, segs = [...SEGMENTS, LOOP_CLOSE]) {
  const half = RIG.width / 2;
  const rigDist = (p) => Math.min(...segs.flatMap((g) => g.pts.slice(1).map((b, i) => segDist(p, g.pts[i], b)))) - half;
  const trim = (a, b, clr, minLen) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.05)), out = []; let st = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ok = rigDist(p) >= clr;
      if (ok && st === null) st = t;
      if ((!ok || i === n) && st !== null) { const e = ok ? t : (i - 1) / n; if ((e - st) * L >= minLen) out.push([st, e]); st = null; }
    }
    return out.map(([t0, t1]) => ({ a: [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], b: [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1] }));
  };
  const changes = [], T = (en, es) => changes.push({ en, es });
  // ducts
  const ducts = [];
  for (const line of CEILING.ducts.lines) for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), raised = [];
    for (const g of segs) for (let j = 0; j < g.pts.length - 1; j++) {
      const u = segParam(g.pts[j], g.pts[j + 1], a, b); if (u === null) continue;
      const sc = u * L, r = [Math.max(0, sc - DUCT_RAISE.half), Math.min(L, sc + DUCT_RAISE.half)];
      if (!raised.some((q) => Math.abs((q[0] + q[1]) / 2 - sc) < 0.05)) {
        raised.push(r);
        const at = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u].map((v) => v.toFixed(1)).join(', ');
        T(`Duct Ø400 at (${at}) under segment ${g.id}: 1.2 m flat-oval 600 × 200 raised section (bottom 2.50 m) + 0.3 m transitions`, `Conducto Ø400 en (${at}) bajo el tramo ${g.id}: tramo ovalado plano 600 × 200 de 1,2 m elevado (cara inferior 2,50 m) + transiciones de 0,3 m`);
      }
    }
    ducts.push({ a, b, raised });
  }
  // LED runs
  const ledIn = ledRuns(layout.zones), ledOut = [], ledCut = {};
  for (const r of ledIn) { const pcs = trim(r.a, r.b, LED_CLEAR, 0.8); const L0 = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), L1 = pcs.reduce((x, q) => x + Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), 0); if (L0 - L1 > 0.05) ledCut[r.zone] = (ledCut[r.zone] || 0) + (L0 - L1); pcs.forEach((q) => ledOut.push({ zone: r.zone, ...q })); }
  for (const [z, m] of Object.entries(ledCut)) T(`LED runs in ${z}: stopped 0.30 m short of the rig (${m.toFixed(1)} m of run removed; the rig's own LED line replaces it)`, `Líneas LED en ${z}: cortadas 0,30 m antes del rig (${m.toFixed(1)} m menos; la línea LED del rig las sustituye)`);
  // track rails
  const railIn = trackRails(layout.routes), railOut = [];
  for (const r of railIn) {
    const pcs = trim(r.a, r.b, RAIL_CLEAR, 1.0), L1 = pcs.reduce((x, q) => x + Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), 0);
    pcs.forEach((q) => railOut.push({ id: r.id, horiz: r.horiz, len: Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), ...q }));
    if (r.len - L1 > 0.05) T(pcs.length ? `Track rail ${r.id}: cut back to 0.35 m from the rig (${(r.len - L1).toFixed(1)} m removed, ${pcs.length} piece${pcs.length > 1 ? 's' : ''} kept)` : `Track rail ${r.id}: removed (runs along the rig; the rig's LED side rail lights the aisle)`, pcs.length ? `Carril de focos ${r.id}: recortado a 0,35 m del rig (${(r.len - L1).toFixed(1)} m menos, ${pcs.length} tramo${pcs.length > 1 ? 's' : ''})` : `Carril de focos ${r.id}: eliminado (va a lo largo del rig; el LED del larguero ilumina el pasillo)`);
  }
  return { ducts, ledRuns: ledOut, trackRails: railOut, changes };
}

/** Hazard sets for layout B. */
const NO_FLY_CATS = ['wet', 'staff'];
const NO_FLY_IDS = ['south-exit']; // kept-clear vehicle ramp / secondary exit
const MOVING_CARDIO = ['treadmill', 'spin-bike', 'upright-bike', 'air-bike', 'elliptical', 'rower', 'recumbent', 'stair'];
/** Fall zone from the rig edge: a member who lets go lands within ≈0.5 m of the line under the hands. Bikes and other
 *  stationary cardio keep 0.7 m; belt machines (treadmills) and rowers keep 1.0 m (moving belt / seat rail, run-off). */
const CARDIO_CLEAR = (k) => (['treadmill', 'rower', 'elliptical'].includes(k) ? 1.0 : 0.7);
const TALL = 2.0; // equipment taller than this cannot sit under the rig

/**
 * Clash / rule check of the route against layout B. Returns [{ sev: 'block' | 'clash' | 'advisory', seg, what, at, d, fix }].
 * block    — breaks a hard rule from the brief (must be 0)
 * clash    — touches a ceiling service: needs coordination, the resolution is given in `fix`
 * advisory — operational note (equipment to move / park during Sky Monkey sessions)
 */
export function checkSkyQuest({ layout, columns, openings, catalogue, xSpots = X_SPOTS, signs = [], coordinated = true }) {
  const out = [], half = RIG.width / 2;
  // ceiling services to test: as built by building.js, or with the Sky Monkey Quest coordination package applied
  const C = coordinated ? coordinateCeiling(layout) : null;
  const ductLines = C
    ? C.ducts.flatMap(({ a, b, raised }) => { // keep only the round (low) pieces: raised span + its tapers clear the rig top
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), cut = raised.map(([s0, s1]) => [s0 - DUCT_RAISE.taper, s1 + DUCT_RAISE.taper]).sort((x, y) => x[0] - y[0]), pcs = []; let s = 0;
      for (const [c0, c1] of cut) { if (c0 > s + 0.01) pcs.push([s, c0]); s = Math.max(s, c1); }
      if (s < L - 0.01) pcs.push([s, L]);
      const P = (t) => [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L];
      return pcs.map(([s0, s1]) => [P(s0), P(s1)]);
    })
    : CEILING.ducts.lines.flatMap((l) => l.slice(1).map((b, i) => [l[i], b]));
  const LEDS = C ? C.ledRuns : ledRuns(layout.zones), RAILS = C ? C.trackRails : trackRails(layout.routes);
  const all = [...SEGMENTS, LOOP_CLOSE];
  const T = (en, es) => ({ en, es });
  const add = (sev, seg, what, d, fix, at) => out.push({ sev, seg: seg.id, what, d: Math.round(d * 100) / 100, fix, at });
  for (const seg of all) {
    const P = seg.pts;
    // zones that must not be overflown
    for (const z of layout.zones) {
      if (!NO_FLY_CATS.includes(z.cat) && !NO_FLY_IDS.includes(z.id)) continue;
      const d = polyToPolygon(P, z.poly) - half;
      if (d < 0.1) add('block', seg, T(`over / at the edge of ${z.id} (${z.cat})`, `sobre / en el borde de ${z.id} (${z.cat})`), d, T('move the route', 'mover el recorrido'));
    }
    // columns ≥ 0.3 m from the rig edge
    for (const c of columns) {
      const d = polyToPolygon(P, rect(c.c[0], c.c[1], c.w, c.d)) - half;
      if (d < 0.3) add('block', seg, T(`column ${c.id} at ${d.toFixed(2)} m from the rig edge`, `pilar ${c.id} a ${d.toFixed(2)} m del borde del rig`), d, T('shift the route ≥ 0.30 m clear', 'separar el recorrido ≥ 0,30 m'), c.c);
    }
    // exits and the speed gates
    for (const o of openings) { const m = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2], d = Math.min(...P.slice(1).map((p, i) => segDist(m, P[i], p))) - half; if (d < 1.5) add('block', seg, T(`within 1.5 m of door ${o.id}`, `a menos de 1,5 m de la puerta ${o.id}`), d, T('keep doors clear', 'mantener las puertas libres'), m); }
    // X sculptures
    for (const x of xSpots) { const d = Math.min(...P.slice(1).map((p, i) => segDist(x.at, P[i], p))) - half, r = xKeepOut(x); if (d < r) add('block', seg, T(`inside the ${x.id} keep-out (rig edge ${d.toFixed(2)} m from the centre, needs ${r.toFixed(2)} m)`, `dentro de la zona libre de ${x.id} (borde a ${d.toFixed(2)} m del centro, mínimo ${r.toFixed(2)} m)`), d, T('route around the X', 'rodear la X'), x.at); }
    // suspended signs (panel hangs 2.15–2.50 m, i.e. inside the rig band): ≥ 0.30 m clear of the rig edge
    for (const g of signs) { const pts = [0, 0.25, 0.5, 0.75, 1].map((t) => [g.a[0] + (g.b[0] - g.a[0]) * t, g.a[1] + (g.b[1] - g.a[1]) * t]); const d = Math.min(...pts.map((q) => Math.min(...P.slice(1).map((p, i) => segDist(q, P[i], p))))) - half; if (d < 0.3) add('block', seg, T(`hanging sign ${g.id} ${d.toFixed(2)} m from the rig edge`, `rótulo colgado ${g.id} a ${d.toFixed(2)} m del borde del rig`), d, T('move the sign ≥ 0.30 m beside the route', 'desplazar el rótulo ≥ 0,30 m al lado del recorrido'), pts[2]); }
    // equipment: moving cardio ≥ 1.0 m from the rig edge; tall kit never under it; other kit under the rig = advisory
    for (const it of layout.items) {
      const s = catalogue[it.k]; if (!s) continue;
      const fp = rect(it.x, it.y, s.w, s.d, it.r), d = polyToPolygon(P, fp) - half;
      if (it.k === 'speed-gates' && d < 1.5) add('block', seg, T('near the speed gates', 'cerca de los tornos'), d, T('keep gates clear', 'mantener los tornos libres'), [it.x, it.y]);
      else if (MOVING_CARDIO.includes(it.k) && d < CARDIO_CLEAR(it.k)) add('block', seg, T(`${it.k} at ${d.toFixed(2)} m (fall hazard)`, `${it.k} a ${d.toFixed(2)} m (riesgo de caída)`), d, T(`keep ≥ ${CARDIO_CLEAR(it.k)} m from cardio`, `mantener ≥ ${CARDIO_CLEAR(it.k)} m del cardio`), [it.x, it.y]);
      else if (MOVING_CARDIO.includes(it.k) && d < CARDIO_CLEAR(it.k) + 0.15) add('advisory', seg, T(`${it.k} only ${d.toFixed(2)} m from the rig edge (limit ${CARDIO_CLEAR(it.k)} m)`, `${it.k} a solo ${d.toFixed(2)} m del borde del rig (límite ${CARDIO_CLEAR(it.k)} m)`), d, T('do not move this unit closer to the route', 'no acercar este equipo al recorrido'), [it.x, it.y]);
      else if (s.h > TALL && d < 0.3 && s.cat !== 'floor') add('block', seg, T(`${it.k} (${s.h} m tall) under the rig`, `${it.k} (${s.h} m de alto) bajo el rig`), d, T('move the route or the unit', 'mover el recorrido o el equipo'), [it.x, it.y]);
      else if (d < 0.25 && s.cat !== 'floor' && it.k !== 'speed-gates' && !MOVING_CARDIO.includes(it.k)) add('advisory', seg, T(`${it.k} under / beside the rig`, `${it.k} bajo / junto al rig`), d, s.cat === 'functional' ? T('park it off the lane during Sky Monkey sessions', 'aparcarlo fuera de la pista durante las sesiones Quest') : T('shift the unit ≥ 0.3 m from the fall line', 'separar el equipo ≥ 0,3 m de la línea de caída'), [it.x, it.y]);
    }
    // ducts: crossing = clash; parallel closer than 0.2 m = clash
    for (const line of ductLines) for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < P.length - 1; j++) {
      const d = segSegDist(P[j], P[j + 1], line[i], line[i + 1]) - half - CEILING.ducts.r;
      if (d <= -half - CEILING.ducts.r + 1e-6) add('clash', seg, T(`crosses the Ø400 duct ${JSON.stringify(line[i])}→${JSON.stringify(line[i + 1])} (duct bottom 2.28 m)`, `cruza el conducto Ø400 ${JSON.stringify(line[i])}→${JSON.stringify(line[i + 1])} (cara inferior 2,28 m)`), 0, T('flat-oval 300 × 200 transition over the rig, between two hangers (bottom ≥ 2.50 m)', 'transición a conducto ovalado plano 300 × 200 por encima del rig, entre dos cuelgues (cara inferior ≥ 2,50 m)'));
      else if (d < 0.2) add('clash', seg, T(`runs ${d.toFixed(2)} m from the Ø400 duct`, `pasa a ${d.toFixed(2)} m del conducto Ø400`), d, T('keep ≥ 0.20 m for hanger fixing, or shift the duct', 'dejar ≥ 0,20 m para fijar los cuelgues, o desplazar el conducto'));
    }
    // suspended LED runs (2.44 m) and track rails (heads to ≈2.43 m)
    for (const r of LEDS) for (let j = 0; j < P.length - 1; j++) {
      const d = segSegDist(P[j], P[j + 1], r.a, r.b) - half;
      if (d < 0.15) add('clash', seg, T(`LED run in ${r.zone} ${d < 0 ? 'crossed' : `at ${d.toFixed(2)} m`}`, `línea LED en ${r.zone} ${d < 0 ? 'cruzada' : `a ${d.toFixed(2)} m`}`), Math.max(0, d), T('stop the LED run 0.3 m short of the rig (rig carries its own LED, see doc)', 'cortar la línea LED 0,3 m antes del rig (el rig lleva su propio LED, ver doc)'));
    }
    for (const r of RAILS) for (let j = 0; j < P.length - 1; j++) {
      const d = segSegDist(P[j], P[j + 1], r.a, r.b) - half;
      if (d < 0.3) add('clash', seg, T(`track-light rail ${r.id} ${d < 0 ? 'crossed / directly above' : `at ${d.toFixed(2)} m`}`, `carril de focos ${r.id} ${d < 0 ? 'cruzado / justo encima' : `a ${d.toFixed(2)} m`}`), Math.max(0, d), T('delete that rail run: an LED line in the rig\'s side rail lights the aisle instead', 'eliminar ese tramo de carril: una línea LED en el larguero del rig ilumina el pasillo'));
    }
  }
  // dedupe identical messages per segment
  const seen = new Set();
  return out.filter((c) => { const k = c.sev + c.seg + c.what.en; if (seen.has(k)) return false; seen.add(k); return true; });
}

// ── SKY MONKEY HOUR: the Quest is a separate, bookable session run when the club floor is closed to everyone else
export const SESSION = {
  name: { en: 'SKY MONKEY HOUR', es: 'SKY MONKEY HOUR' },
  tagline: { en: 'The club closes. The ceiling opens.', es: 'El club cierra. El techo se abre.' },
  when: { en: 'Only when no one else is training: 06:00–07:00 before opening, 22:00–23:00 after closing, or private hire. The floor is closed to other members.', es: 'Solo cuando no entrena nadie más: 06:00–07:00 antes de abrir, 22:00–23:00 tras el cierre, o en alquiler privado. La sala queda cerrada al resto de socios.' },
  capacity: { en: 'Max. 8 climbers · 1 coach + 1 spotter · wave starts every 45 s, one climber per segment', es: 'Máx. 8 escaladores · 1 entrenador + 1 ayudante · salidas en oleadas cada 45 s, un escalador por tramo' },
  // 60-minute format (minutes)
  plan: [
    { min: 15, en: 'Set-up (staff, before the session): park the movable kit, lay crash mats along the whole route, Quest light scene, timing on', es: 'Montaje (personal, antes de la sesión): apartar el material móvil, colchonetas en todo el recorrido, escena de luz Quest, cronometraje activo' },
    { min: 10, en: 'Warm-up and grip prep: dead hangs and scap pulls on the rest slings, chalk', es: 'Calentamiento y agarre: colgadas pasivas y activas en las cinchas de descanso, magnesio' },
    { min: 15, en: 'Technique: one station per element — rolling rungs, lache leap, cannonballs, chains', es: 'Técnica: una estación por elemento — barras giratorias, salto lache, bolas, cadenas' },
    { min: 30, en: 'Runs: level attempts (Bronze → Black X), relay and ghost race', es: 'Intentos: niveles (Bronce → Black X), relevos y carrera contra el fantasma' },
    { min: 5, en: 'Bell, leaderboard, SkyCam clips sent to phones', es: 'Campana, clasificación y clips SkyCam enviados al móvil' },
  ],
  formats: [
    { id: 'trial', en: 'Time trial', es: 'Contrarreloj', note: { en: 'Your level, your clock; split at every checkpoint pad', es: 'Tu nivel, tu tiempo; parcial en cada control' } },
    { id: 'ghost', en: 'Ghost race', es: 'Carrera fantasma', note: { en: 'Race the gold light that runs your personal best (or the club record) along the rig', es: 'Compite contra la luz dorada que recorre el rig a tu mejor marca (o al récord del club)' } },
    { id: 'relay', en: 'Monkey relay', es: 'Relevo mono', note: { en: 'Teams of 3: legs Start→CP1, CP1→CP2, CP2→Bell; tag at the pad', es: 'Equipos de 3: tramos Salida→C1, C1→C2, C2→Campana; relevo al tocar el control' } },
    { id: 'league', en: 'Sky Monkey League', es: 'Liga Sky Monkey', note: { en: 'Monthly ranking per level; Black X names on the wall by the bell', es: 'Ranking mensual por nivel; los Black X en la pared junto a la campana' } },
    { id: 'hire', en: 'Private hire · hotel guests', es: 'Alquiler privado · huéspedes', note: { en: 'Teams, birthdays (16+), MAXI HOTELES guest experience; content shoot with the studio', es: 'Empresas, cumpleaños (16+), experiencia para huéspedes de MAXI HOTELES; grabación con el estudio' } },
  ],
  extras: [
    { en: 'SkyCam: 3 fixed cameras (start, Tunnel Leap, bell) cut an automatic clip of every run, sent by QR', es: 'SkyCam: 3 cámaras fijas (salida, salto del túnel, campana) montan un clip automático de cada intento, enviado por QR' },
    { en: 'NFC wristband: tap at START, every checkpoint and the bell — splits go to the member app', es: 'Pulsera NFC: se toca en la SALIDA, en cada control y en la campana — los parciales van a la app' },
    { en: 'Quest light scene: club lights to 20 %, rig LED to 100 %, the route glows in the dark', es: 'Escena de luz Quest: luces del club al 20 %, LED del rig al 100 %, el recorrido brilla en la oscuridad' },
    { en: 'Badges: Bronze / Silver / Gold / Black X chalk bags and wall plates', es: 'Insignias: bolsas de magnesio y placas Bronce / Plata / Oro / Black X' },
  ],
};
/** Kit that staff wheel / lift off the lane before a session (light or castored). */
export const SESSION_PARK = ['plyo-boxes', 'adjustable-bench', 'flat-bench', 'sled', 'foam-rack', 'mat', 'stability-ball', 'med-ball-rack'];
/**
 * Session set-up for layout B: items to park (within 0.6 m of the rig centre line) and 1.2 × 1.0 m crash mats laid
 * along the whole route wherever the floor is free. Returns { park: [{ k, x, y }], mats: [{ c:[x,y], dir:[dx,dy], seg }] }.
 */
export function sessionSetup(layout, catalogue, columns = []) {
  const segs = [...SEGMENTS, LOOP_CLOSE], park = [], blockers = [];
  const dRoute = (p) => Math.min(...segs.flatMap((g) => g.pts.slice(1).map((b, i) => segDist(p, g.pts[i], b))));
  for (const it of layout.items) {
    const sp = catalogue[it.k]; if (!sp || sp.cat === 'floor') continue;
    const fp = rect(it.x, it.y, sp.w, sp.d, it.r);
    const near = Math.min(...fp.map(dRoute), dRoute([it.x, it.y])) < 0.65;
    if (near && SESSION_PARK.includes(it.k)) park.push({ k: it.k, x: it.x, y: it.y });
    else blockers.push(fp);
  }
  for (const c of columns) blockers.push(rect(c.c[0], c.c[1], c.w + 0.1, c.d + 0.1));
  for (const z of layout.zones) if (NO_FLY_CATS.includes(z.cat)) blockers.push(z.poly);
  const mats = [];
  for (const g of segs) for (let i = 0; i < g.pts.length - 1; i++) {
    const a = g.pts[i], b = g.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    for (let s = 0.5; s < L; s += 1.0) {
      const c = [a[0] + d[0] * s, a[1] + d[1] * s];
      if (mats.some((m) => Math.hypot(m.c[0] - c[0], m.c[1] - c[1]) < 0.9)) continue; // shared lanes (loop return side)
      const m = rect(c[0], c[1], d[0] ? 1.0 : 1.2, d[0] ? 1.2 : 1.0);
      const probe = [...m, c, ...m.map((q) => [(q[0] + c[0]) / 2, (q[1] + c[1]) / 2])];
      const hit = blockers.some((bp) => probe.some((q) => pointInPolygon(q, bp)) || bp.some((q) => pointInPolygon(q, m)));
      if (!hit) mats.push({ c, dir: d, seg: g.id, poly: m });
    }
  }
  return { park, mats };
}

/** Indicative cost model (EUR, ex VAT) — ESTIMATE ONLY, see docs/SKY_QUEST.md. */
export const COST = {
  perMetre: { low: 650, high: 1100 }, // steel rig, hangers, grips, finish, install (per metre of route)
  anchorsPerMetre: 1 / RIG.hangerPitch * 2, // two hangers every 1.2 m
  extras: [
    { en: 'Structural survey + anchor pull-out tests', es: 'Estudio estructural + ensayos de arranque', low: 3500, high: 6000 },
    { en: 'Start / finish / checkpoint timing (sensor pads, posts, display)', es: 'Cronometraje salida / meta / controles', low: 4000, high: 9000 },
    { en: 'Impact tiles + ≈45 folding crash mats (full-route session set-up) + trolley', es: 'Losetas de impacto + ≈45 colchonetas plegables (montaje de sesión en todo el recorrido) + carro', low: 5000, high: 9000 },
    { en: 'SkyCam (3 cameras + auto-clip software) and NFC wristbands', es: 'SkyCam (3 cámaras + software de clips) y pulseras NFC', low: 3000, high: 7000 },
    { en: 'Duct transitions, LED / track-rail changes, ceiling cut-outs', es: 'Transiciones de conductos, cambios de LED / carriles', low: 2500, high: 6000 },
  ],
};
