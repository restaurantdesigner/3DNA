// SVG plan renderer (browser + Node). Produces existing-condition and proposed plans from the shared data.
import { LOGO_WHITE, LOGO_DARK, LOGO_W, LOGO_H, xPathD } from '../data/brand.js?v=mxj2hu9n';
import { PERIMETER, EXCLUDED, STORAGE, COLUMNS, OPENINGS, WINDOWS, RAMP, VADO_RAMP, BAYS, STALL_LINES, STREETS, TEXT_LABELS, GROSS_AREA } from '../data/site.js?v=mxj2hu9n';
import { LAYOUTS } from '../data/layouts.js?v=mxj2hu9n';
import { archFor } from '../data/architecture.js?v=mxj2hu9n';
import { spec, footprint, clearancePoly } from '../data/spec.js?v=mxj2hu9n';
import { CATEGORY_META } from '../data/equipment.js?v=mxj2hu9n';
import { area, centroid, polygonArea, rectPoly, bbox } from '../data/geom.js?v=mxj2hu9n';

export const ZONE_COLORS = {
  arrival: '#ffb000', staff: '#7b8290', wet: '#4fa3c7', circulation: '#59606b', cardio: '#ff7a1a', strength: '#ffc24d',
  freeweights: '#e04e1b', functional: '#f2c14e', studio: '#c792ea', recovery: '#7fb3ff', mobility: '#9ad1d4',
};
const THEMES = {
  dark: { bg: '#0c0d0f', floor: '#1a1c20', wall: '#c9c4bb', wallLine: '#e8e2d6', text: '#e8e2d6', sub: '#8d8a84', excl: '#24262b', grid: '#16181b', accent: '#ff7a1a', street: '#121316', stall: '#f5d33c', car: '#5c6068', ramp: '#2a2d33' },
  light: { bg: '#f6f4ef', floor: '#ffffff', wall: '#2b2b2b', wallLine: '#111', text: '#1b1b1b', sub: '#6d6a64', excl: '#e4e1da', grid: '#efece6', accent: '#e0601a', street: '#ebe8e1', stall: '#d6b100', car: '#9aa0a8', ramp: '#dedad2' },
};

const VB = { x0: -1.5, y0: -2.2, x1: 46, y1: 38.2 };
const S = 100; // 1 m = 100 svg units
const tx = (X) => +((X - VB.x0) * S).toFixed(1);
const ty = (Y) => +((VB.y1 - Y) * S).toFixed(1);
const pts = (poly) => poly.map(([x, y]) => `${tx(x)},${ty(y)}`).join(' ');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const L = (o, lang) => (o && typeof o === 'object' ? o[lang] ?? o.en : o);

/** Miter offset of a simple polygon. d > 0 = outward. */
export function offsetPolygon(poly, d) {
  const ccw = polygonArea(poly) > 0, n = poly.length, lines = [];
  for (let i = 0; i < n; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % n];
    const len = Math.hypot(x2 - x1, y2 - y1);
    let nx = (y2 - y1) / len, ny = -(x2 - x1) / len; // right-hand normal
    if (!ccw) { nx = -nx; ny = -ny; }
    lines.push([[x1 + nx * d, y1 + ny * d], [x2 + nx * d, y2 + ny * d]]);
  }
  return lines.map((l, i) => {
    const m = lines[(i - 1 + n) % n];
    const [p1, p2] = m, [p3, p4] = l;
    const den = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
    if (Math.abs(den) < 1e-9) return p3;
    const a = p1[0] * p2[1] - p1[1] * p2[0], b = p3[0] * p4[1] - p3[1] * p4[0];
    return [(a * (p3[0] - p4[0]) - (p1[0] - p2[0]) * b) / den, (a * (p3[1] - p4[1]) - (p1[1] - p2[1]) * b) / den];
  });
}

function carSymbol(b, th) {
  const dims = { S: [3.9, 1.75], M: [4.4, 1.8], L: [4.8, 1.95] }[b.size];
  const body = rectPoly(b.c[0], b.c[1], dims[0], dims[1], b.rot);
  const cab = rectPoly(b.c[0] - Math.cos((b.rot * Math.PI) / 180) * 0.2, b.c[1] - Math.sin((b.rot * Math.PI) / 180) * 0.2, dims[0] * 0.45, dims[1] * 0.8, b.rot);
  return `<polygon points="${pts(body)}" fill="none" stroke="${th.car}" stroke-width="3" rx="20"/><polygon points="${pts(cab)}" fill="none" stroke="${th.car}" stroke-width="2"/>` +
    `<text x="${tx(b.c[0])}" y="${ty(b.c[1]) + 12}" font-size="34" text-anchor="middle" fill="${th.sub}" font-weight="600">${esc(b.id)}</text>`;
}

function itemSymbol(it, idx, th, lang, showClr) {
  const s = spec(it.k), fp = footprint(it), col = s.cat === 'fixture' ? th.sub : CATEGORY_META[s.cat]?.color || th.text;
  let g = '';
  if (showClr && s.cat !== 'fixture' && s.cat !== 'floor') g += `<polygon points="${pts(clearancePoly(it, 0.5))}" fill="${col}" fill-opacity="0.07" stroke="${col}" stroke-opacity="0.35" stroke-dasharray="8 8" stroke-width="2"/>`;
  const fill = s.cat === 'floor' ? (s.model === 'turf' ? '#2f4a2c' : s.model === 'platform' ? '#4a3a2a' : '#2a2d33') : th.floor;
  g += `<polygon points="${pts(fp)}" fill="${fill}" fill-opacity="${s.cat === 'floor' ? 0.9 : 1}" stroke="${col}" stroke-width="${s.cat === 'fixture' ? 2.5 : 4}"/>`;
  if (s.cat !== 'floor' && s.cat !== 'fixture') {
    // front marker: short bar on the user side (+Y local)
    const r = (it.r * Math.PI) / 180, fx = it.x - Math.sin(r) * (s.d / 2 - 0.12), fy = it.y + Math.cos(r) * (s.d / 2 - 0.12);
    g += `<polygon points="${pts(rectPoly(fx, fy, s.w * 0.6, 0.08, it.r))}" fill="${col}"/>`;
  }
  const name = L(s.name, lang);
  return `<g class="item" data-item="${idx}" data-key="${it.k}" data-zone="${it.z}"><title>${esc(name)} — ${s.w.toFixed(2)} × ${s.d.toFixed(2)} m</title>${g}</g>`;
}

function dimLine(x1, y1, x2, y2, label, th, off = 0) {
  const a = [tx(x1), ty(y1)], b = [tx(x2), ty(y2)];
  const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  return `<g class="dim"><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${th.sub}" stroke-width="2.5"/>` +
    [a, b].map((p) => `<line x1="${p[0] - 14}" y1="${p[1] + 14}" x2="${p[0] + 14}" y2="${p[1] - 14}" stroke="${th.sub}" stroke-width="3"/>`).join('') +
    `<text x="${mx}" y="${my - 14 + off}" font-size="40" fill="${th.sub}" text-anchor="middle" transform="rotate(${ang > 90 || ang < -90 ? ang + 180 : ang} ${mx} ${my})">${label}</text></g>`;
}

// Ramp symbol as on drawing 00.1: outline + V lines from the top (high) corners down to the street (low) edge,
// with an arrow and the level difference. bb = axis-aligned poly [x0,y0]..[x1,y1].
function rampSymbol(poly, th, lang, { label = true, rise = null, fill = true } = {}) {
  const bb = bbox(poly), mx = (bb.x0 + bb.x1) / 2;
  let g = `<g class="ramp" pointer-events="${label ? 'auto' : 'none'}">`;
  if (label) g += `<title>${esc(L(RAMP.name, lang))}</title>`;
  if (fill) g += `<polygon points="${pts(poly)}" fill="${th.ramp}" stroke="${th.text}" stroke-width="5"/>`;
  g += `<polyline points="${tx(bb.x0)},${ty(bb.y1)} ${tx(mx)},${ty(bb.y0)} ${tx(bb.x1)},${ty(bb.y1)}" fill="none" stroke="${th.text}" stroke-width="3"/>`;
  for (let y = bb.y0 + 0.5; y < bb.y1 - 0.2; y += 0.5) g += `<line x1="${tx(bb.x0)}" y1="${ty(y)}" x2="${tx(bb.x1)}" y2="${ty(y)}" stroke="${th.text}" stroke-opacity="0.25" stroke-width="2"/>`;
  if (label) {
    const cy = (bb.y0 + bb.y1) / 2;
    g += `<text x="${tx(mx)}" y="${ty(cy)}" transform="rotate(-90 ${tx(mx)} ${ty(cy)})" font-size="36" font-weight="800" fill="${th.text}" text-anchor="middle" paint-order="stroke" stroke="${th.ramp}" stroke-width="10" letter-spacing="3">${lang === 'es' ? 'RAMPA ↑' : 'RAMP ↑'}${rise ? ` +${rise.toFixed(2)} m` : ''}</text>`;
  }
  return g + '</g>';
}

/**
 * @param {object} o  mode: 'existing' | 'proposed'; layout: 'A'|'B'|'C'; lang; theme; show: {...}; title; idPrefix
 */
export function renderPlan(o = {}) {
  const mode = o.mode || 'proposed', lang = o.lang || 'en', th = THEMES[o.theme || 'dark'];
  const show = { zones: true, equipment: true, labels: true, columns: true, dims: true, routes: false, clearances: false, partitions: true, features: true, streets: true, titleblock: true, ...(o.show || {}) };
  const layout = LAYOUTS[o.layout || 'A'];
  const { partitions: PARTITIONS, features: FEATURES } = archFor(mode === 'proposed' ? layout : null);
  const opName = (op) => (mode === 'proposed' && layout.openingNames?.[op.id]) || op.name;
  const W = (VB.x1 - VB.x0) * S, H = (VB.y1 - VB.y0) * S;
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="plan-svg" font-family="Inter, 'Helvetica Neue', Arial, sans-serif" data-mode="${mode}" data-layout="${layout.id}">`);
  out.push(`<defs><pattern id="${o.idPrefix || ''}hatch" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="24" stroke="${th.sub}" stroke-opacity="0.35" stroke-width="3"/></pattern></defs>`);
  out.push(`<rect width="${W}" height="${H}" fill="${th.bg}"/>`);
  // grid (1 m)
  let grid = '';
  for (let x = Math.ceil(VB.x0); x <= VB.x1; x++) grid += `<line x1="${tx(x)}" y1="0" x2="${tx(x)}" y2="${H}"/>`;
  for (let y = Math.ceil(VB.y0); y <= VB.y1; y++) grid += `<line x1="0" y1="${ty(y)}" x2="${W}" y2="${ty(y)}"/>`;
  out.push(`<g stroke="${th.grid}" stroke-width="2">${grid}</g>`);
  if (show.streets) for (const s of STREETS) {
    out.push(`<polygon points="${pts(s.poly)}" fill="${th.street}"/>`);
    out.push(`<text x="${tx(s.label[0])}" y="${ty(s.label[1])}" font-size="64" letter-spacing="8" fill="${th.sub}" text-anchor="middle" ${s.rot ? `transform="rotate(${s.rot} ${tx(s.label[0])} ${ty(s.label[1])})"` : ''}>${esc(s.name.toUpperCase())}</text>`);
  }
  // walls: outer band between offset polygon and perimeter
  const outer = offsetPolygon(PERIMETER, 0.3);
  out.push(`<path d="M${pts(outer)}Z M${pts(PERIMETER)}Z" fill-rule="evenodd" fill="${th.wall}"/>`);
  out.push(`<polygon points="${pts(PERIMETER)}" fill="${th.floor}" stroke="${th.wallLine}" stroke-width="3" class="floor"/>`);
  // excluded areas
  for (const e of EXCLUDED) {
    out.push(`<g class="excluded" data-excl="${e.id}"><title>${esc(L(e.name, lang))}</title><polygon points="${pts(e.poly)}" fill="${th.excl}"/><polygon points="${pts(e.poly)}" fill="url(#${o.idPrefix || ''}hatch)"/></g>`);
  }
  out.push(rampSymbol(VADO_RAMP.poly, th, lang, { label: false, fill: false }));
  // storage room (existing walls)
  if (!(mode === 'proposed' && layout && layout.openAlmacen)) out.push(`<polygon points="${pts(STORAGE.poly)}" fill="${mode === 'existing' ? th.floor : th.excl}" stroke="${th.wall}" stroke-width="18"/>`);
  // openings: break the wall band + arrow
  // floor-to-ceiling windows: wall band replaced by a glazing symbol (frame lines + glass line), on every plan
  {
    const ccwP = polygonArea(PERIMETER) > 0;
    for (const w of WINDOWS) {
      const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ux = (w.b[0] - w.a[0]) / len, uy = (w.b[1] - w.a[1]) / len;
      const nx = ccwP ? uy : -uy, ny = ccwP ? -ux : ux; // outward normal
      const O = (p, d) => [p[0] + nx * d, p[1] + ny * d];
      const band = [w.a, w.b, O(w.b, 0.3), O(w.a, 0.3)];
      out.push(`<g class="window" data-window="${w.id}"><title>${esc(lang === 'es' ? `Ventanal de suelo a techo ${w.id} — ${len.toFixed(2)} m` : `Floor-to-ceiling window ${w.id} — ${len.toFixed(2)} m`)}</title>` +
        `<polygon points="${pts(band)}" fill="${th.floor}" stroke="${th.wallLine}" stroke-width="3"/>` +
        `<line x1="${tx(O(w.a, 0.15)[0])}" y1="${ty(O(w.a, 0.15)[1])}" x2="${tx(O(w.b, 0.15)[0])}" y2="${ty(O(w.b, 0.15)[1])}" stroke="#5fb4ff" stroke-width="7"/>` +
        `<line x1="${tx(O(w.a, 0.08)[0])}" y1="${ty(O(w.a, 0.08)[1])}" x2="${tx(O(w.b, 0.08)[0])}" y2="${ty(O(w.b, 0.08)[1])}" stroke="#5fb4ff" stroke-opacity="0.5" stroke-width="2"/>` +
        `<line x1="${tx(O(w.a, 0.22)[0])}" y1="${ty(O(w.a, 0.22)[1])}" x2="${tx(O(w.b, 0.22)[0])}" y2="${ty(O(w.b, 0.22)[1])}" stroke="#5fb4ff" stroke-opacity="0.5" stroke-width="2"/></g>`);
    }
  }
  for (const op of OPENINGS) {
    const [a, b] = [op.a, op.b];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const gap = rectPoly(c[0], c[1], len, 0.9, ang);
    out.push(`<polygon points="${pts(gap)}" fill="${th.floor}"/>`);
    out.push(`<polygon points="${pts(gap)}" fill="${th.accent}" fill-opacity="0.18" stroke="${th.accent}" stroke-width="3" class="opening" data-opening="${op.id}"><title>${esc(L(opName(op), lang))}</title></polygon>`);
  }
  if (mode === 'existing') {
    for (const sl of STALL_LINES) out.push(`<polygon points="${pts(sl)}" fill="${th.stall}"/>`);
    for (const b of BAYS) out.push(carSymbol(b, th));
    out.push(rampSymbol(RAMP.poly, th, lang, { rise: RAMP.rise }));
  }
  if (mode === 'proposed') {
    if (show.zones) for (const z of layout.zones) {
      const col = ZONE_COLORS[z.cat] || th.sub;
      out.push(`<g class="zone" data-zone="${z.id}"><title>${esc(L(z.name, lang))} — ${area(z.poly).toFixed(1)} m²</title><polygon points="${pts(z.poly)}" fill="${col}" fill-opacity="${z.cat === 'circulation' ? 0.06 : 0.13}" stroke="${col}" stroke-opacity="0.55" stroke-width="3" stroke-dasharray="${z.cat === 'circulation' ? '14 10' : 'none'}"/></g>`);
    }
    out.push(rampSymbol(RAMP.poly, th, lang, { rise: RAMP.rise }));
    if (layout.rampDeck) { // demountable levelling deck over the ramp + exit stair
      const rd = layout.rampDeck, bd = bbox(rd.deck), [lx0, lx1] = rd.lane, yb = rd.stairTop - rd.risers * 0.3;
      out.push(`<g><title>${esc(lang === 'es' ? 'Tarima desmontable a ±0,00 sobre la rampa (sin obra estructural) + escalones de salida' : 'Demountable deck at ±0.00 over the ramp (no structural work) + exit steps')}</title>`);
      out.push(`<polygon points="${pts(rd.deck)}" fill="${th.floor}" stroke="${th.text}" stroke-width="4"/>`);
      out.push(`<rect x="${tx(lx0)}" y="${ty(bd.y1)}" width="${((lx1 - lx0) * S).toFixed(1)}" height="${((bd.y1 - rd.stairTop) * S).toFixed(1)}" fill="${th.floor}" stroke="${th.text}" stroke-width="4"/>`);
      for (let k = 0; k <= rd.risers; k++) { const y = rd.stairTop - k * 0.3; out.push(`<line x1="${tx(lx0)}" y1="${ty(y)}" x2="${tx(lx1)}" y2="${ty(y)}" stroke="${th.text}" stroke-width="3"/>`); }
      out.push(`<text x="${tx((bd.x0 + bd.x1) / 2)}" y="${ty(bd.y0 + 0.35)}" font-size="26" font-weight="700" fill="${th.text}" text-anchor="middle">${lang === 'es' ? 'TARIMA ±0,00' : 'DECK ±0.00'}</text>`);
      out.push(`<line x1="${tx(lx0)}" y1="${ty(bd.y0)}" x2="${tx(lx0)}" y2="${ty(rd.stairTop)}" stroke="#9fc7e8" stroke-width="6"/></g>`);
    }
    if (show.routes) for (const r of layout.routes) out.push(`<polygon points="${pts(r.poly)}" fill="#3ddc84" fill-opacity="0.12" stroke="#3ddc84" stroke-width="3" stroke-dasharray="20 12"><title>${esc(L(r.name, lang))}</title></polygon>`);
    if (show.equipment) layout.items.forEach((it, i) => out.push(itemSymbol(it, i, th, lang, show.clearances)));
    if (show.features) for (const f of FEATURES) {
      if (f.kind === 'facade') continue;
      if (f.kind === 'floorline') { for (const pl of [f.pts, ...(f.branches || [])]) out.push(`<polyline points="${pl.map((p) => `${tx(p[0])},${ty(p[1])}`).join(' ')}" fill="none" stroke="${f.color}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><title>${esc(L(f.name, lang))}</title></polyline>`); continue; }
      if (f.kind === 'pendants' || f.kind === 'hangsign') { if (f.kind === 'pendants') continue; }
      if (f.c) { // point features (suspended / floor X): the curved brand X at its size
        out.push(`<path d="${xPathD(tx(f.c[0]), ty(f.c[1]), f.size * (S || 1))}" fill="none" stroke="#d9b77e" stroke-width="5" stroke-dasharray="${f.kind === 'ceilx' ? '14 8' : 'none'}" opacity="0.9"><title>${esc(L(f.name, lang))}</title></path>`);
        continue;
      }
      const col = f.color || (['neonx', 'xmonument', 'xportal', 'halotype'].includes(f.kind) ? '#d9b77e' : f.kind === 'mirror' ? '#9fc7e8' : f.kind === 'screen' ? '#ff7a1a' : f.kind === 'greenwall' ? '#4a7d3a' : '#ffb000');
      out.push(`<line x1="${tx(f.a[0])}" y1="${ty(f.a[1])}" x2="${tx(f.b[0])}" y2="${ty(f.b[1])}" stroke="${col}" stroke-width="10" stroke-linecap="round"><title>${esc(L(f.name, lang))}</title></line>`);
    }
    if (show.partitions) for (const p of PARTITIONS) {
      const color = p.type === 'glass' ? '#9fc7e8' : th.wallLine, wdt = p.type === 'glass' ? 6 : p.type === 'wet' ? 15 : 12;
      for (let i = 0; i < p.pts.length - 1; i++) {
        const a = p.pts[i], b = p.pts[i + 1];
        // split around doors
        const L2 = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L2, uy = (b[1] - a[1]) / L2;
        const cuts = p.doors.map((d) => [((d.a[0] - a[0]) * ux + (d.a[1] - a[1]) * uy), ((d.b[0] - a[0]) * ux + (d.b[1] - a[1]) * uy)]).filter(([s, e]) => s >= -0.01 && e <= L2 + 0.01).sort((m, n) => m[0] - n[0]);
        let t0 = 0;
        for (const [s, e] of [...cuts, [L2, L2]]) {
          if (s > t0) out.push(`<line x1="${tx(a[0] + ux * t0)}" y1="${ty(a[1] + uy * t0)}" x2="${tx(a[0] + ux * s)}" y2="${ty(a[1] + uy * s)}" stroke="${color}" stroke-width="${wdt}"/>`);
          if (e > s && s < L2) {
            const r = (e - s) * S, cx = tx(a[0] + ux * s), cy = ty(a[1] + uy * s);
            out.push(`<path d="M${cx},${cy} l${(uy * r).toFixed(1)},${(ux * r).toFixed(1)} A${r},${r} 0 0 0 ${tx(a[0] + ux * e)},${ty(a[1] + uy * e)}" fill="none" stroke="${th.sub}" stroke-width="2"/>`);
          }
          t0 = e;
        }
      }
    }
  }
  if (show.columns) for (const c of COLUMNS) {
    const poly = rectPoly(c.c[0], c.c[1], c.w, c.d, 0);
    out.push(`<polygon class="column" points="${pts(poly)}" fill="${th.wall}" stroke="${th.wallLine}" stroke-width="2"><title>${c.id} — ${c.kind} ≈ ${c.w.toFixed(2)} × ${c.d.toFixed(2)} m (protected)</title></polygon>`);
  }
  if (show.labels) {
    if (mode === 'proposed') for (const z of layout.zones) {
      if (['gallery', 'exit2-lobby', 'cleaning', 'south-exit'].includes(z.id)) continue;
      const [cx, cy] = z.id === 'tunnel' ? [2.6, 21.5] : centroid(z.poly);
      const nm = L(z.short || z.name, lang).split(/[(—]/)[0].trim();
      const rot = z.id === 'tunnel' ? `transform="rotate(-90 ${tx(cx)} ${ty(cy)})"` : '';
      out.push(`<g class="zlabel" pointer-events="none" ${rot}><text x="${tx(cx)}" y="${ty(cy)}" font-size="${z.short ? 32 : 38}" font-weight="700" fill="${th.text}" text-anchor="middle" paint-order="stroke" stroke="${th.bg}" stroke-width="10" letter-spacing="1">${esc(nm.toUpperCase())}</text>` +
        `<text x="${tx(cx)}" y="${ty(cy) + 44}" font-size="32" fill="${th.sub}" text-anchor="middle" paint-order="stroke" stroke="${th.bg}" stroke-width="8">${area(z.poly).toFixed(1)} m²</text></g>`);
    }
    for (const t of TEXT_LABELS) {
      if (mode === 'proposed' && ['Storage'].includes(t.t.en)) continue;
      const over = mode === 'proposed' && layout.textLabels?.[t.t.en];
      const at = (over && over.at) || t.at, rotA = over && over.rot ? `transform="rotate(${over.rot} ${tx(at[0])} ${ty(at[1])})"` : '';
      out.push(`<text ${rotA} x="${tx(at[0])}" y="${ty(at[1])}" font-size="${over && over.en === 'MAIN ENTRANCE' ? 46 : 40}" fill="${th.accent}" text-anchor="middle" font-weight="${over && over.en === 'MAIN ENTRANCE' ? 800 : 600}" paint-order="stroke" stroke="${th.bg}" stroke-width="8">${esc(L(over || t.t, lang))}</text>`);
    }
  }
  if (mode === 'proposed' && layout.entry) {
    const { at: [ex, ey], dir } = layout.entry, r = (dir * Math.PI) / 180, ux = Math.cos(r), uy = Math.sin(r), px = -uy, py = ux;
    const P = (a, b) => `${tx(ex + ux * a + px * b)},${ty(ey + uy * a + py * b)}`;
    out.push(`<polygon class="entry-arrow" points="${P(0.55, 0)} ${P(-0.25, 0.55)} ${P(-0.05, 0)} ${P(-0.25, -0.55)}" fill="${th.accent}" stroke="${th.bg}" stroke-width="4"/>`);
  }
  if (show.dims) {
    const bb = bbox(PERIMETER);
    out.push(dimLine(bb.x0, -1.2, 30.48, -1.2, `${(30.48 - bb.x0).toFixed(2)} m`, th));
    out.push(dimLine(-0.6, 1.43, -0.6, 35.83, `${(35.83 - 1.43).toFixed(2)} m`, th));
    out.push(dimLine(0.74, 37.1, 24.61, 37.1, `${(24.61 - 0.74).toFixed(2)} m`, th));
    // scale bar & north arrow
    const sx = 26.5, sy = 37.6;
    for (let i = 0; i < 5; i++) out.push(`<rect x="${tx(sx + i)}" y="${ty(sy)}" width="${S}" height="18" fill="${i % 2 ? th.bg : th.text}" stroke="${th.text}" stroke-width="2"/>`);
    out.push(`<text x="${tx(sx)}" y="${ty(sy) - 12}" font-size="30" fill="${th.sub}">0</text><text x="${tx(sx + 5)}" y="${ty(sy) - 12}" font-size="30" fill="${th.sub}" text-anchor="end">5 m</text>`);
    const nx = tx(32.6), ny = ty(36.9);
    out.push(`<g transform="translate(${nx} ${ny})"><circle r="52" fill="none" stroke="${th.sub}" stroke-width="3"/><path d="M0,-44 L16,24 L0,12 L-16,24Z" fill="${th.accent}"/><text y="-60" font-size="34" text-anchor="middle" fill="${th.text}" font-weight="700">N</text></g>`);
  }
  if (show.titleblock) {
    const lay = mode === 'existing' ? { en: 'Existing condition — private parking, 22 bays', es: 'Estado actual — parking privado, 22 plazas' } : layout.name;
    const X0 = tx(34.6); let y = ty(37.2);
    const T = (txt, size, fill, weight = 400, dy = size * 1.35) => { y += dy; return `<text x="${X0}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}">${esc(txt)}</text>`; };
    let g = `<g class="titleblock"><rect x="${X0 - 40}" y="${ty(37.6)}" width="${tx(45.6) - X0 + 40}" height="${ty(-1.8) - ty(37.6)}" fill="none" stroke="${th.sub}" stroke-opacity="0.4" stroke-width="3"/>`;
    // 3DNA.ES wordmark (white on the dark theme, ink on the light one), 44 px high, baseline where the text was
    g += `<image x="${X0}" y="${y - 40}" height="44" width="${(44 * LOGO_W / LOGO_H).toFixed(1)}" href="${th === THEMES.light ? LOGO_DARK : LOGO_WHITE}"/>`;
    g += T('MAXI X', 78, th.text, 800, 110) + T('SANTA BÁRBARA · GRANADA', 52, th.text, 300);
    { // long names wrap onto two lines at the first comma / dash after ~20 characters
      const full = L(lay, lang).toUpperCase(), cut = full.length > 40 ? full.slice(20).search(/[,—(]/) : -1;
      if (cut >= 0) { g += T(full.slice(0, 20 + cut).trim(), 34, th.accent, 700, 90); g += T(full.slice(20 + cut).replace(/^[,—\s]+/, '').trim(), 28, th.accent, 600, 34); }
      else g += T(full, 34, th.accent, 700, 90);
    }
    g += T('C/ Acera de Canasteros 1 · C/ Santa Bárbara · Granada', 28, th.sub, 400, 60);
    g += T(`${lang === 'es' ? 'Superficie bruta del local' : 'Gross premises area'}: ${GROSS_AREA.toFixed(1)} m²`, 28, th.sub);
    if (mode === 'proposed' && show.zones) {
      y += 50;
      const seen = new Set();
      for (const z of layout.zones) {
        g += `<rect x="${X0}" y="${y + 22}" width="34" height="34" fill="${ZONE_COLORS[z.cat]}" fill-opacity="0.6"/>`;
        g += `<text x="${X0 + 50}" y="${y + 50}" font-size="27" fill="${th.text}">${esc(L(z.name, lang).split(/[(—]/)[0].trim())}</text><text x="${tx(45.4)}" y="${y + 50}" font-size="27" fill="${th.sub}" text-anchor="end">${area(z.poly).toFixed(1)} m²</text>`;
        y += 46; seen.add(z.id);
      }
      const eq = layout.items.filter((i) => !['fixture', 'floor'].includes(spec(i.k).cat)).length;
      g += T(`${lang === 'es' ? 'Unidades de equipamiento' : 'Equipment units'}: ${eq}`, 30, th.text, 700, 70);
    }
    if (mode === 'existing') {
      y += 40;
      for (const [c, en, es] of [[th.stall, 'Parking bay lines (PDF vectors)', 'Líneas de plaza (vectores PDF)'], [th.wall, 'Existing walls & columns (protected)', 'Muros y pilares existentes (protegidos)'], [th.excl, 'Excluded: residential core / portal / vado', 'Excluido: núcleo / portal / vado'], [th.accent, 'Openings: vehicle access, Exit 1, Exit 2', 'Huecos: acceso vehículos, Salida 1, Salida 2'], ['#5fb4ff', 'Separate floor-to-ceiling windows between piers', 'Ventanales de suelo a techo, separados por machones'], [th.ramp, 'Vehicle ramp up from C/ Santa Bárbara (+0.90 m, assumed)', 'Rampa de subida desde C/ Santa Bárbara (+0,90 m, supuesto)']]) {
        g += `<rect x="${X0}" y="${y + 22}" width="34" height="34" fill="${c}"/><text x="${X0 + 50}" y="${y + 50}" font-size="27" fill="${th.text}">${esc(lang === 'es' ? es : en)}</text>`; y += 46;
      }
    }
    y = ty(-0.2);
    g += `<text x="${X0}" y="${y}" font-size="24" fill="${th.sub}">${lang === 'es' ? 'Concepto preliminar · Escala gráfica · Cotas ±0,15 m · No apto para obra' : 'Preliminary concept · Graphic scale · Dimensions ±0.15 m · Not for construction'}</text>`;
    g += `<text x="${X0}" y="${y + 36}" font-size="24" fill="${th.sub}">${lang === 'es' ? 'Base: Plano 00.1 Distribución, E 1:150 (Julio 2024)' : 'Base: Drawing 00.1 Distribución, 1:150 (July 2024)'}</text>`;
    out.push(g + '</g>');
  }
  out.push(`</svg>`);
  return out.join('\n');
}
