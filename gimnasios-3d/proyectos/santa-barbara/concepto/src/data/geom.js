// Shared 2D geometry helpers (browser + Node). Units: metres. X = east, Y = north.

/** PDF sheet: A3 landscape, drawing scale 1:150. 1 pt = 25.4/72 mm on paper -> x150 real. */
export const PT_TO_M = (25.4 / 72) * 150 / 1000; // 0.0529167 m per PDF point
/** Local origin chosen in PDF points (west / south of the plot) so all coordinates are positive. */
export const ORIGIN_PT = { x: 100, y: 750 };

/** Convert a PDF point coordinate [x, y] (y down) to site metres [X, Y] (Y up / north). */
export function pt([x, y]) {
  return [round3((x - ORIGIN_PT.x) * PT_TO_M), round3((ORIGIN_PT.y - y) * PT_TO_M)];
}
export const ptLen = (p) => round3(p * PT_TO_M);
export function round3(v) { return Math.round(v * 1000) / 1000; }

export function polygonArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2; // signed (CCW positive)
}
export const area = (poly) => Math.abs(polygonArea(poly));

export function centroid(poly) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
    const f = x1 * y2 - x2 * y1;
    a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f;
  }
  a /= 2;
  if (Math.abs(a) < 1e-9) return poly[0];
  return [cx / (6 * a), cy / (6 * a)];
}

export function pointInPolygon([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Rectangle polygon from centre, size (w along local x, d along local y) and rotation (deg, CCW). */
export function rectPoly(cx, cy, w, d, rotDeg = 0) {
  const r = (rotDeg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
}
export const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Separating-axis test for convex polygons. Returns true when interiors overlap by more than eps. */
export function convexOverlap(a, b, eps = 0.005) {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
      const nx = y1 - y2, ny = x2 - x1;
      const len = Math.hypot(nx, ny) || 1;
      let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
      for (const [x, y] of a) { const p = (x * nx + y * ny) / len; minA = Math.min(minA, p); maxA = Math.max(maxA, p); }
      for (const [x, y] of b) { const p = (x * nx + y * ny) / len; minB = Math.min(minB, p); maxB = Math.max(maxB, p); }
      if (maxA - eps <= minB || maxB - eps <= minA) return false;
    }
  }
  return true;
}

function segIntersect(p1, p2, p3, p4) {
  const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
  if (Math.abs(d) < 1e-12) return false;
  const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
  const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
  return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6;
}

/** True when convex polygon `inner` lies fully within simple polygon `outer` (no edge crossings). */
export function polyInside(inner, outer) {
  if (!inner.every((p) => pointInPolygon(p, outer))) return false;
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i], b = inner[(i + 1) % inner.length];
    for (let j = 0; j < outer.length; j++) if (segIntersect(a, b, outer[j], outer[(j + 1) % outer.length])) return false;
  }
  return true;
}

/** Minimum distance from point to segment. */
export function distPointSeg([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Expand a rect-like convex polygon about its centroid by `m` metres on every side (approximation for rectangles). */
export function inflateRect(cx, cy, w, d, rot, m) { return rectPoly(cx, cy, w + 2 * m, d + 2 * m, rot); }

export function bbox(poly) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Y of the north wall line at a given X (derived from PDF vectors), used by layouts to stay clear of the sloped wall. */
export function lerp(a, b, t) { return a + (b - a) * t; }
