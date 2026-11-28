/*
 * 3DNA Plant Configurator — facility layout types (Quick scale).
 *
 * Each layout is a spine in unit coordinates (x → east, z → south): the production zones are placed along `path`
 * in process order, `road` is the drawn spine (the same shape as the icon), and the utilities either sit beside
 * the process ("below") or at a point of the shape (the hub of a ring or radial plant, inside a U).
 * The spine is then scaled until no two zones overlap, so every layout works at any production capacity.
 */
const C = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]; });
export const LAYOUTS = [
  { id: "linear", name: "Linear", hint: "One straight process line — the simplest flow and expansion at the end.",
    path: [[[0, 0], [1, 0]]], road: [[[0, 0], [1, 0]]], util: "below" },
  { id: "l", name: "L-Type", hint: "The line turns once — fits corner and square-ish plots.",
    path: [[[0, 0], [0, 1], [1, 1]]], road: [[[0, 0], [0, 1], [1, 1]]], util: [0.62, 0.38] },
  { id: "t", name: "T-Type", hint: "A front line with a central spine — receiving and dispatch on the front, process down the spine.",
    path: [[[0, 0], [1, 0]], [[0.5, 0.32], [0.5, 1]]], road: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], util: "below" },
  { id: "u", name: "U-Type", hint: "Intake and dispatch on the same side; utilities sit inside the U, close to every user.",
    path: [[[0, 0], [0, 1], [1, 1], [1, 0]]], road: [[[0, 0], [0, 1], [1, 1], [1, 0]]], util: [0.5, 0.36] },
  { id: "h", name: "H-Type", hint: "Two parallel process lines joined by a central connector.",
    path: [[[0, 0], [0, 1]], [[0.3, 0.5], [0.7, 0.5]], [[1, 0], [1, 1]]], road: [[[0, 0], [0, 1]], [[0, 0.5], [1, 0.5]], [[1, 0], [1, 1]]], util: "below" },
  { id: "grid", name: "Grid", hint: "Blocks on a road grid — compact, with several access routes.",
    path: [[[0, 0.3], [1, 0.3]], [[1, 0.7], [0, 0.7]]], road: [[[-0.08, 0.3], [1.08, 0.3]], [[-0.08, 0.7], [1.08, 0.7]], [[0.3, -0.1], [0.3, 1.1]], [[0.7, -0.1], [0.7, 1.1]]], util: "below" },
  { id: "ring", name: "Ring", hint: "Process zones around a ring road; utilities at the centre, equidistant to all.",
    path: [C(72)], road: [C(72)], util: [0.5, 0.5], hub: true },
  { id: "radial", name: "Radial", hint: "Spokes from a central utility hub — the shortest utility runs to every zone.",
    radial: true, util: [0.5, 0.5], hub: true }
];
export const layoutById = (id) => LAYOUTS.find((l) => l.id === id) || LAYOUTS[0];

// icon (the road shape) as inline SVG
export function layoutIcon(L) {
  const P = (x, z) => `${(6 + x * 36).toFixed(1)},${(6 + z * 28).toFixed(1)}`;
  let segs = L.road;
  if (L.radial) segs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * Math.PI * 2; return [[0.5, 0.5], [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]]; });
  const lin = L.id === "linear" ? segs.map((s) => s.map(([x]) => [x, 0.5])) : segs;
  const d = lin.map((s) => "M" + s.map(([x, z]) => P(x, z)).join("L")).join("");
  return `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="${d}" class="o"/><path d="${d}" class="i"/></svg>`;
}

// point at fraction t of a list of polylines (jumps between polylines are not counted)
function along(polys, t) {
  const lens = polys.map((p) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0));
  let s = t * lens.reduce((a, b) => a + b, 0);
  for (let k = 0; k < polys.length; k++) {
    if (s > lens[k] && k < polys.length - 1) { s -= lens[k]; continue; }
    const p = polys[k];
    for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s <= l || i === p.length - 1) { const f = l ? Math.min(1, s / l) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; } s -= l; }
  }
  return polys.at(-1).at(-1);
}

/*
 * place(proc, util, layoutId, GAP): sets x / z on every zone and returns the road geometry in world units.
 * proc: process zones in production order ({ W, D }); util: the utilities zone or null.
 */
export function placeZones(proc, util, layoutId, GAP) {
  const L = layoutById(layoutId), n = proc.length;
  const size = (z) => Math.max(z.W, z.D);
  // unit positions
  let unit;
  if (L.radial) unit = proc.map((_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]; });
  else {
    const tot = proc.reduce((a, z) => a + size(z), 0) + GAP * (n - 1); let cum = 0;
    const closed = L.id === "ring";
    unit = proc.map((z) => { const t = (cum + size(z) / 2) / (closed ? tot + GAP : tot); cum += size(z) + GAP; return along(L.path, t); });
  }
  const all = proc.map((z, i) => ({ z, u: unit[i] }));
  if (util && Array.isArray(L.util)) all.push({ z: util, u: L.util });
  // smallest scale at which no two zones overlap (axis-aligned boxes with GAP between them)
  let S = 1;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], dx = Math.abs(a.u[0] - b.u[0]), dz = Math.abs(a.u[1] - b.u[1]);
    const rx = (a.z.W + b.z.W) / 2 + GAP, rz = (a.z.D + b.z.D) / 2 + GAP;
    const need = Math.min(dx > 1e-6 ? rx / dx : Infinity, dz > 1e-6 ? rz / dz : Infinity);
    if (isFinite(need)) S = Math.max(S, need);
  }
  for (const a of all) { a.z.x = a.u[0] * S; a.z.z = a.u[1] * S; }
  // utilities beside the process: centred under the bounding box
  if (util && L.util === "below") {
    const z1 = Math.max(...proc.map((z) => z.z + z.D / 2)), x0 = Math.min(...proc.map((z) => z.x - z.W / 2)), x1 = Math.max(...proc.map((z) => z.x + z.W / 2));
    util.x = (x0 + x1) / 2; util.z = z1 + GAP + util.D / 2;
  }
  // centre the whole plant on the origin
  const zs = util ? [...proc, util] : proc;
  const cx = (Math.min(...zs.map((z) => z.x - z.W / 2)) + Math.max(...zs.map((z) => z.x + z.W / 2))) / 2;
  const cz = (Math.min(...zs.map((z) => z.z - z.D / 2)) + Math.max(...zs.map((z) => z.z + z.D / 2))) / 2;
  for (const z of zs) { z.x -= cx; z.z -= cz; }
  const W = (u) => [u[0] * S - cx, u[1] * S - cz];
  // road spine in world units
  let roads;
  if (L.radial) roads = proc.map((z) => [W([0.5, 0.5]), [z.x, z.z]]);
  else if (L.id === "ring") roads = [{ ring: true, c: W([0.5, 0.5]), r: 0.5 * S }];
  else roads = L.road.map((p) => p.map(W));
  // the utilities link into the spine
  if (util && L.util === "below") roads.push([[util.x, util.z - util.D / 2], [util.x, Math.max(...proc.map((z) => z.z))]]);
  return { roads, S };
}
