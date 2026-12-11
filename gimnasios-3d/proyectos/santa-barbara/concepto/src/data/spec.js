// Resolves a placement key to its full specification (catalogue + layout-specific large-format variants).
import { CATALOGUE } from './equipment.js?v=mxj6l5km';
import { EXTRA_CATALOGUE } from './layouts.js?v=mxj6l5km';
import { rectPoly } from './geom.js?v=mxj6l5km';

export function spec(k) {
  if (CATALOGUE[k]) return CATALOGUE[k];
  const x = EXTRA_CATALOGUE[k];
  if (!x) throw new Error('Unknown equipment key: ' + k);
  return { ...CATALOGUE[x.base], ...x, key: k };
}
/** Footprint polygon of a placed item. */
export const footprint = (it) => { const s = spec(it.k); return rectPoly(it.x, it.y, s.w, s.d, it.r); };
/** Clearance envelope: local rect extended by front (+Y), back (-Y) and sides. */
export function clearancePoly(it, sideFactor = 1) {
  const s = spec(it.k), c = s.clr || { f: 0, b: 0, s: 0 };
  const w = s.w + 2 * c.s * sideFactor, d = s.d + c.f + c.b, off = (c.f - c.b) / 2;
  const r = (it.r * Math.PI) / 180;
  return rectPoly(it.x - Math.sin(r) * off, it.y + Math.cos(r) * off, w, d, it.r);
}
