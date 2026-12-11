// SKY MONKEY QUEST — plan sheet: the general plan of variant B (svgplan.js, unchanged) with the Quest overlaid and
// explained in its own side panel. Browser + Node.  renderSkyQuestPlan({ lang: 'es' | 'en', theme: 'light' | 'dark' })
import { renderPlan } from './svgplan.js?v=mxj2hu9n';
import { LAYOUTS, EXTRA_CATALOGUE } from '../data/layouts.js?v=mxj2hu9n';
import { COLUMNS } from '../data/site.js?v=mxj2hu9n';
import { CATALOGUE } from '../data/equipment.js?v=mxj2hu9n';
import { FEATURES_EAST } from '../data/architecture.js?v=mxj2hu9n';
import { LOGO_WHITE, LOGO_DARK, LOGO_W, LOGO_H } from '../data/brand.js?v=mxj2hu9n';
import * as SQ from '../data/skyquest.js?v=mxj2hu9n';

// plan transform — must match svgplan.js (checked against the base viewBox below)
const VB = { x0: -1.5, y0: -2.2, x1: 46, y1: 38.2 }, S = 100;
const tx = (X) => +((X - VB.x0) * S).toFixed(1), ty = (Y) => +((VB.y1 - Y) * S).toFixed(1);
const pl = (pts) => pts.map(([x, y]) => `${tx(x)},${ty(y)}`).join(' ');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const L = (o, lang) => (o && typeof o === 'object' ? o[lang] ?? o.en : o);

const THEME = {
  dark: { bg: '#0c0d0f', text: '#e8e2d6', sub: '#8d8a84', veil: 0.62, steel: '#050505', line: '#f3c98b', panel: '#121316' },
  light: { bg: '#f6f4ef', text: '#1b1b1b', sub: '#6d6a64', veil: 0.6, steel: '#141414', line: '#b8873f', panel: '#ffffff' },
};
const GOLD = '#d6a35c', MAT = '#2e7d9a', LEVEL_COL = { bronze: '#c98a55', silver: '#9aa3ad', gold: '#d6a35c', blackx: '#111111' };

export function renderSkyQuestPlan(o = {}) {
  const lang = o.lang === 'en' ? 'en' : 'es', th = THEME[o.theme === 'dark' ? 'dark' : 'light'];
  const T = (en, es) => (lang === 'es' ? es : en);
  const base = renderPlan({ mode: 'proposed', layout: 'B', lang, theme: o.theme === 'dark' ? 'dark' : 'light', show: { titleblock: false }, idPrefix: 'sq' });
  const vb = base.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  if (!vb || +vb[1] !== (VB.x1 - VB.x0) * S || +vb[2] !== (VB.y1 - VB.y0) * S) throw new Error('svgplan.js viewBox changed — update VB in skyquest-plan.js');
  const W = +vb[1], Hh = +vb[2];
  const layout = LAYOUTS.B, catalogue = { ...CATALOGUE };
  for (const [k, v] of Object.entries(EXTRA_CATALOGUE || {})) catalogue[k] = { ...CATALOGUE[v.base], ...v };
  const segs = [...SQ.SEGMENTS, SQ.LOOP_CLOSE], half = SQ.RIG.width / 2;
  const setup = SQ.sessionSetup(layout, catalogue, COLUMNS);
  const coord = SQ.coordinateCeiling(layout);
  const out = [];

  // 1 — veil: the general plan stays readable but steps back
  out.push(`<rect x="0" y="0" width="${tx(30.9)}" height="${Hh}" fill="${th.bg}" fill-opacity="${th.veil}"/>`);

  // 2 — session crash mats + kit parked before the session
  out.push(`<g class="sq-mats">${setup.mats.map((m) => `<polygon points="${pl(m.poly)}" fill="${MAT}" fill-opacity="0.32" stroke="${MAT}" stroke-width="2"/>`).join('')}</g>`);
  for (const p of setup.park) {
    const sp = catalogue[p.k]; if (!sp) continue;
    out.push(`<rect x="${tx(p.x - sp.w / 2)}" y="${ty(p.y + sp.d / 2)}" width="${sp.w * S}" height="${sp.d * S}" fill="none" stroke="${MAT}" stroke-width="4" stroke-dasharray="10 7"/><text x="${tx(p.x)}" y="${ty(p.y) + 10}" font-size="30" font-weight="800" fill="${MAT}" text-anchor="middle">P</text>`);
  }

  // 3 — fall zone (0.7 m from the rig edge) and the X keep-outs
  const routeLines = segs.map((g) => g.pts);
  out.push(`<g fill="none" stroke="${GOLD}" stroke-opacity="0.14" stroke-width="${(SQ.RIG.width + 1.4) * S}" stroke-linejoin="round" stroke-linecap="butt">${routeLines.map((p) => `<polyline points="${pl(p)}"/>`).join('')}</g>`);
  for (const f of FEATURES_EAST.filter((f) => f.kind === 'ceilx')) {
    const r = SQ.xKeepOut({ size: f.size });
    out.push(`<circle cx="${tx(f.c[0])}" cy="${ty(f.c[1])}" r="${r * S}" fill="none" stroke="${GOLD}" stroke-width="3" stroke-dasharray="6 10" opacity="0.8"/>`);
  }

  // 4 — the rig: black twin rails / spine, gold grips at their real pitch
  out.push(`<g fill="none" stroke="${th.steel}" stroke-width="${SQ.RIG.width * S}" stroke-linejoin="round" stroke-opacity="0.92">${SQ.SEGMENTS.map((g) => `<polyline points="${pl(g.pts)}"/>`).join('')}<polyline points="${pl(SQ.LOOP_CLOSE.pts)}" stroke-opacity="0.55"/></g>`);
  const sym = [];
  const along = (P, pitch, fn) => {
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], Ls = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / Ls, (b[1] - a[1]) / Ls], n = [-d[1], d[0]];
      for (let s = pitch / 2; s < Ls; s += pitch) fn([a[0] + d[0] * s, a[1] + d[1] * s], d, n, Math.round(s / pitch));
    }
  };
  const across = (p, n, w, col, sw) => `<line x1="${tx(p[0] + n[0] * w)}" y1="${ty(p[1] + n[1] * w)}" x2="${tx(p[0] - n[0] * w)}" y2="${ty(p[1] - n[1] * w)}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
  for (const g of segs) {
    const P = g.pts, t = g.type, pitch = SQ.PITCH[t];
    if (t === 'bars' || t === 'ladder') along(P, pitch, (p, d, n) => sym.push(across(p, n, half - 0.03, GOLD, t === 'bars' ? 5 : 4)));
    else if (t === 'spin') along(P, pitch, (p, d, n) => sym.push(across(p, n, half - 0.06, GOLD, 9) + `<circle cx="${tx(p[0] + n[0] * (half - 0.03))}" cy="${ty(p[1] + n[1] * (half - 0.03))}" r="7" fill="#888"/><circle cx="${tx(p[0] - n[0] * (half - 0.03))}" cy="${ty(p[1] - n[1] * (half - 0.03))}" r="7" fill="#888"/>`));
    else if (t === 'lache') along(P, pitch, (p, d, n) => sym.push(across(p, n, half - 0.03, '#fff1d6', 7)));
    else if (t === 'rings') along(P, pitch, (p, d, n, k) => { const o = (k % 2 ? 1 : -1) * 0.1; sym.push(`<circle cx="${tx(p[0] + n[0] * o)}" cy="${ty(p[1] + n[1] * o)}" r="9" fill="none" stroke="${GOLD}" stroke-width="4"/>`); });
    else if (t === 'balls') along(P, pitch, (p, d, n, k) => { const o = (k % 2 ? 1 : -1) * 0.07; sym.push(`<circle cx="${tx(p[0] + n[0] * o)}" cy="${ty(p[1] + n[1] * o)}" r="8" fill="${GOLD}"/>`); });
    else if (t === 'peg') along(P, pitch, (p, d, n, k) => { const o = (k % 2 ? 1 : -1) * 0.08; sym.push(`<circle cx="${tx(p[0] + n[0] * o)}" cy="${ty(p[1] + n[1] * o)}" r="4.5" fill="${GOLD}"/>`); });
    else if (t === 'rope') along(P, pitch, (p) => sym.push(`<circle cx="${tx(p[0])}" cy="${ty(p[1])}" r="7" fill="none" stroke="${GOLD}" stroke-width="5"/>`));
    else if (t === 'chain') along(P, pitch, (p, d, n) => sym.push(across(p, n, 0.09, GOLD, 5) + `<circle cx="${tx(p[0])}" cy="${ty(p[1])}" r="3.5" fill="${GOLD}"/>`));
    else if (t === 'rest') { const a = P[0], b = P[P.length - 1]; sym.push(`<line x1="${tx(a[0])}" y1="${ty(a[1])}" x2="${tx(b[0])}" y2="${ty(b[1])}" stroke="#7a7a7a" stroke-width="${SQ.RIG.width * S - 12}" stroke-opacity="0.9"/>`); }
  }
  out.push(`<g class="sq-elements">${sym.join('')}</g>`);
  // direction arrows (every ≈4 m along the one-way route)
  for (let s = 2; s < SQ.TOTAL_LENGTH - 1; s += 4.2) {
    const r = SQ.sampleRoute(s), a = Math.atan2(-r.dir[1], r.dir[0]) * 180 / Math.PI;
    out.push(`<g transform="translate(${tx(r.p[0])} ${ty(r.p[1])}) rotate(${a.toFixed(1)})"><path d="M-14,-14 L8,0 L-14,14" fill="none" stroke="${th.line}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  }

  // 5 — ceiling coordination: raised duct sections
  for (const dct of coord.ducts) for (const [s0, s1] of dct.raised) {
    const Ld = Math.hypot(dct.b[0] - dct.a[0], dct.b[1] - dct.a[1]), P = (s) => [dct.a[0] + (dct.b[0] - dct.a[0]) * s / Ld, dct.a[1] + (dct.b[1] - dct.a[1]) * s / Ld];
    const horiz = Math.abs(dct.b[0] - dct.a[0]) > Math.abs(dct.b[1] - dct.a[1]), m = P(Math.min(Ld, s1 + 0.15));
    out.push(`<line x1="${tx(P(s0)[0])}" y1="${ty(P(s0)[1])}" x2="${tx(P(s1)[0])}" y2="${ty(P(s1)[1])}" stroke="#7fa7c9" stroke-width="60" stroke-opacity="0.55"/>`);
    out.push(`<text x="${tx(m[0]) + (horiz ? 10 : 42)}" y="${ty(m[1]) + (horiz ? -42 : 10)}" font-size="28" font-weight="800" fill="#4f7ea6" paint-order="stroke" stroke="${th.bg}" stroke-width="8">↑Ø400</text>`);
  }

  // 6 — stations, impact tiles, segment tags
  for (const st of SQ.STATIONS) {
    const [x, y] = st.at;
    if (st.mat) { const [x0, y0, x1, y1] = st.mat; out.push(`<rect x="${tx(x0)}" y="${ty(y1)}" width="${(x1 - x0) * S}" height="${(y1 - y0) * S}" fill="${GOLD}" fill-opacity="0.18" stroke="${GOLD}" stroke-width="4"/>`); }
    if (st.type === 'start' || st.type === 'finish') {
      const lab = st.type === 'start' ? T('START', 'SALIDA') : T('FINISH · BELL', 'META · CAMPANA');
      const dy = st.type === 'start' ? 92 : -72;
      out.push(`<circle cx="${tx(x)}" cy="${ty(y)}" r="30" fill="${st.type === 'start' ? '#1f8a4c' : GOLD}" stroke="${th.bg}" stroke-width="5"/><text x="${tx(x)}" y="${ty(y) + 11}" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">${st.type === 'start' ? 'S' : '🔔'}</text>`);
      out.push(`<text x="${tx(x)}" y="${ty(y) + dy}" font-size="34" font-weight="800" fill="${th.text}" text-anchor="middle" paint-order="stroke" stroke="${th.bg}" stroke-width="8">${esc(lab)}</text>`);
    } else {
      const k = st.id.replace('cp', '');
      out.push(`<rect x="${tx(x) - 24}" y="${ty(y) - 24}" width="48" height="48" transform="rotate(45 ${tx(x)} ${ty(y)})" fill="${th.bg}" stroke="${GOLD}" stroke-width="6"/><text x="${tx(x)}" y="${ty(y) + 10}" font-size="28" font-weight="900" fill="${th.text}" text-anchor="middle">${k}</text>`);
    }
  }
  const TAG = { A: [0, -0.75], B: [0, -0.75], C: [0, -0.75], R1: [0, 0.75], D: [-0.75, 0.4], E: [0, 0.75], F: [0.8, 0], F2: [0.8, 0], R2: [0.8, 0], G: [0.8, 0], H: [-0.85, 0], I: [0, -0.8], R3: [0, 0.75], J: [0, 0.75], J2: [0, 0.75], K: [0, 0.75], L: [0, -0.75] };
  for (const g of SQ.SEGMENTS) {
    const Lg = SQ.polyLength(g.pts); let acc = 0, mid = g.pts[0];
    for (let i = 0; i < g.pts.length - 1; i++) { const a = g.pts[i], b = g.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + l >= Lg / 2) { const t = (Lg / 2 - acc) / l; mid = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; break; } acc += l; }
    if (g.id === 'H') mid = [3.1, 27.2];
    if (g.id === 'I') mid = [8.6, 26.9];
    const off = TAG[g.id] || [0, 0.75], c = [mid[0] + off[0], mid[1] + off[1]];
    out.push(`<line x1="${tx(mid[0])}" y1="${ty(mid[1])}" x2="${tx(c[0])}" y2="${ty(c[1])}" stroke="${th.text}" stroke-width="2" stroke-opacity="0.6"/><circle cx="${tx(c[0])}" cy="${ty(c[1])}" r="${g.id.length > 1 ? 27 : 23}" fill="${th.text}"/><text x="${tx(c[0])}" y="${ty(c[1]) + 9}" font-size="${g.id.length > 1 ? 22 : 26}" font-weight="800" fill="${th.bg}" text-anchor="middle">${g.id}</text>`);
  }

  // 7 — side panel (replaces the general title block)
  const X0 = tx(31.7), X1 = tx(45.6), PW = X1 - X0; let y = ty(37.6);
  const p = [];
  p.push(`<rect x="${X0 - 40}" y="${y}" width="${PW + 40}" height="${ty(-1.8) - y}" fill="${th.panel}" fill-opacity="0.85" stroke="${GOLD}" stroke-width="4"/>`);
  const text = (t, size, fill, weight = 400, dy = size * 1.35, x = X0, anchor = 'start') => { y += dy; p.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(t)}</text>`); };
  const wrap = (t, size, fill, maxCh, weight = 400, lh = 1.3, x = X0) => { const words = String(t).split(' '); let line = ''; for (const w of words) { if ((line + ' ' + w).trim().length > maxCh) { text(line.trim(), size, fill, weight, size * lh, x); line = w; } else line += ' ' + w; } if (line.trim()) text(line.trim(), size, fill, weight, size * lh, x); };
  y += 30; p.push(`<image x="${X0}" y="${y}" height="40" width="${(40 * LOGO_W / LOGO_H).toFixed(1)}" href="${th === THEME.light ? LOGO_DARK : LOGO_WHITE}"/>`); y += 40;
  text('SKY MONKEY QUEST', 76, GOLD, 900, 100);
  text(T('MAXI X Santa Bárbara · variant B · hands-only ceiling route', 'MAXI X Santa Bárbara · variante B · recorrido por el techo, solo con las manos'), 26, th.sub, 400, 44);
  y += 18;
  // KPIs
  const est = SQ.estimate('athlete').total, estM = SQ.estimate('member').total, nEl = Object.entries(SQ.ELEMENT_COUNT).reduce((a, [k, v]) => a + (k === 'rest' ? 0 : v), 0);
  const kpi = [[`${SQ.TOTAL_LENGTH.toFixed(1)} m`, T('one way', 'ida')], [`+${SQ.LOOP_LENGTH.toFixed(1)} m`, T('loop lap', 'vuelta bucle')], [`${nEl}`, T('grips', 'agarres')], [SQ.fmtTime(est), T('athlete', 'atleta')], [SQ.fmtTime(estM), T('member', 'socio')]];
  const kw = PW / kpi.length;
  kpi.forEach(([v, l], i) => { const x = X0 + i * kw; p.push(`<rect x="${x}" y="${y + 6}" width="${kw - 12}" height="96" rx="10" fill="${GOLD}" fill-opacity="0.12" stroke="${GOLD}" stroke-opacity="0.5" stroke-width="2"/><text x="${x + (kw - 12) / 2}" y="${y + 56}" font-size="34" font-weight="800" fill="${th.text}" text-anchor="middle">${esc(v)}</text><text x="${x + (kw - 12) / 2}" y="${y + 88}" font-size="20" fill="${th.sub}" text-anchor="middle">${esc(l)}</text>`); });
  y += 112;
  // what it is
  text(T('WHAT IT IS', 'QUÉ ES'), 30, GOLD, 800, 52);
  wrap(T('A black ceiling grid that reads as design — and is a 55 m monkey route around the whole club: bars, rings, rolling rungs, leaps, cannonballs, chains, ropes and three rest slings. Grips at 2.27–2.38 m, rig fixed to the slab (structure to be confirmed).', 'Una retícula negra en el techo que parece diseño y es un recorrido de 55 m por todo el club: barras, anillas, barras giratorias, saltos, bolas, cadenas, lianas y tres descansos. Agarres a 2,27–2,38 m, rig anclado al forjado (estructura a confirmar).'), 28, th.text, 80);
  // session
  text(SQ.SESSION.name[lang] + ' — ' + T('a session of its own', 'una sesión propia'), 30, GOLD, 800, 56);
  wrap(L(SQ.SESSION.when, lang), 28, th.text, 80);
  wrap(L(SQ.SESSION.capacity, lang), 28, th.text, 80);
  y += 6;
  for (const s of SQ.SESSION.plan) { const before = y; wrap(L(s, lang), 26, th.text, 76, 400, 1.3, X0 + 90); p.push(`<text x="${X0}" y="${before + 26 * 1.3}" font-size="26" font-weight="800" fill="${GOLD}">${s.min}′</text>`); }
  // legend
  text(T('LEGEND', 'LEYENDA'), 30, GOLD, 800, 56);
  const leg = [
    [`<line x1="0" y1="0" x2="60" y2="0" stroke="${th.steel}" stroke-width="40"/><line x1="15" y1="-18" x2="15" y2="18" stroke="${GOLD}" stroke-width="5"/><line x1="45" y1="-18" x2="45" y2="18" stroke="${GOLD}" stroke-width="5"/>`, T('Rig 0.5 m with grips at real pitch (bars, ladder)', 'Rig 0,5 m con agarres a su paso real (barras, escalera)')],
    [`<line x1="0" y1="0" x2="60" y2="0" stroke="${th.steel}" stroke-width="40"/><circle cx="18" cy="0" r="9" fill="none" stroke="${GOLD}" stroke-width="4"/><circle cx="44" cy="0" r="8" fill="${GOLD}"/>`, T('Rings · cannonball grips', 'Anillas · bolas de agarre')],
    [`<line x1="0" y1="0" x2="60" y2="0" stroke="${th.steel}" stroke-width="40"/><line x1="15" y1="-14" x2="15" y2="14" stroke="${GOLD}" stroke-width="9"/><line x1="45" y1="-18" x2="45" y2="18" stroke="#fff1d6" stroke-width="7"/>`, T('Rolling rungs · lache leap bars (0.85 m apart)', 'Barras giratorias · barras de salto lache (a 0,85 m)')],
    [`<line x1="0" y1="0" x2="60" y2="0" stroke="#7a7a7a" stroke-width="30"/>`, T('Rest platform with elbow slings + chalk', 'Descanso con cinchas de codo + magnesio')],
    [`<line x1="0" y1="0" x2="60" y2="0" stroke="${GOLD}" stroke-opacity="0.25" stroke-width="40"/>`, T('Fall zone: 0.7 m from the rig edge', 'Zona de caída: 0,7 m desde el borde del rig')],
    [`<rect x="2" y="-18" width="56" height="36" fill="${MAT}" fill-opacity="0.32" stroke="${MAT}" stroke-width="2"/>`, T(`Session crash mats 1.2 × 1.0 m (${setup.mats.length}); gaps = spotter positions`, `Colchonetas de sesión 1,2 × 1,0 m (${setup.mats.length}); huecos = puestos del ayudante`)],
    [`<rect x="6" y="-16" width="48" height="32" fill="none" stroke="${MAT}" stroke-width="4" stroke-dasharray="10 7"/><text x="30" y="10" font-size="24" font-weight="800" fill="${MAT}" text-anchor="middle">P</text>`, T(`Kit parked before the session (${setup.park.length})`, `Material apartado antes de la sesión (${setup.park.length})`)],
    [`<circle cx="14" cy="0" r="16" fill="#1f8a4c"/><rect x="34" y="-12" width="24" height="24" transform="rotate(45 46 0)" fill="none" stroke="${GOLD}" stroke-width="5"/>`, T('Start · checkpoint tap pad (1–3) · finish bell', 'Salida · control con pulsador (1–3) · campana de meta')],
    [`<line x1="0" y1="0" x2="60" y2="0" stroke="#7fa7c9" stroke-width="30" stroke-opacity="0.55"/>`, T('Duct raised over the rig (flat-oval 600×200, bottom 2.50 m)', 'Conducto elevado sobre el rig (ovalado 600×200, cara inf. 2,50 m)')],
    [`<circle cx="30" cy="0" r="20" fill="none" stroke="${GOLD}" stroke-width="3" stroke-dasharray="6 8"/>`, T('X sculpture keep-out (the route stays clear)', 'Zona libre de la escultura X (el recorrido no entra)')],
  ];
  for (const [g, t] of leg) { y += 52; p.push(`<g transform="translate(${X0} ${y - 9})">${g}</g><text x="${X0 + 84}" y="${y}" font-size="26" fill="${th.text}">${esc(t)}</text>`); }
  // segments
  text(T('ROUTE', 'RECORRIDO'), 30, GOLD, 800, 60);
  for (const g of SQ.SEGMENTS) {
    y += 37;
    p.push(`<text x="${X0}" y="${y}" font-size="25" font-weight="800" fill="${th.text}">${g.id}</text><text x="${X0 + 56}" y="${y}" font-size="25" fill="${th.text}">${esc(L(g.name, lang))}</text><text x="${X0 + 520}" y="${y}" font-size="25" fill="${th.sub}">${esc(L(SQ.TYPE_NAMES[g.type], lang).split(/[(]/)[0].trim())}</text><text x="${X1}" y="${y}" font-size="25" fill="${th.text}" text-anchor="end">${SQ.polyLength(g.pts).toFixed(1)} m</text>`);
  }
  // levels + formats
  text(T('LEVELS', 'NIVELES'), 30, GOLD, 800, 58);
  for (const lv of SQ.LEVELS) {
    const d = SQ.stationDistance(lv.to) + (lv.laps || 0) * SQ.LOOP_LENGTH, t = SQ.clockAt(SQ.stationDistance(lv.to), 'athlete') + (lv.laps || 0) * SQ.LOOP_LENGTH / SQ.PACE.athlete.bars;
    y += 40; p.push(`<rect x="${X0}" y="${y - 26}" width="30" height="30" rx="6" fill="${LEVEL_COL[lv.id]}" stroke="${th.sub}" stroke-width="1.5"/><text x="${X0 + 46}" y="${y}" font-size="26" font-weight="700" fill="${th.text}">${esc(L(lv.name, lang))}</text><text x="${X0 + 470}" y="${y}" font-size="23" fill="${th.sub}">${esc(L(lv.note, lang))}</text><text x="${X1}" y="${y}" font-size="26" fill="${th.sub}" text-anchor="end">${d.toFixed(0)} m · ${SQ.fmtTime(t)}</text>`);
  }
  text(T('FORMATS', 'FORMATOS'), 30, GOLD, 800, 58);
  for (const f of SQ.SESSION.formats) { y += 4; wrap(`${f[lang]} — ${L(f.note, lang)}`, 25, th.text, 88, 400, 1.32); }
  // notes
  y = Math.max(y + 30, ty(1.6));
  wrap(T(`Ceiling coordination applied: 0 clashes (ducts raised at 2 crossings, LED runs and track rails trimmed). Anchoring to the slab, airflow of the raised ducts and evacuation to be confirmed by the engineers. Indicative cost in docs/SKY_QUEST.md.`, `Coordinación del techo aplicada: 0 interferencias (conductos elevados en 2 cruces, líneas LED y carriles recortados). Anclaje al forjado, caudal de los conductos elevados y evacuación a confirmar por los técnicos. Coste orientativo en docs/SKY_QUEST.md.`), 22, th.sub, 104);
  text(T('Preliminary concept · Not for construction', 'Concepto preliminar · No apto para obra'), 22, th.sub, 400, 30);

  const overlay = `<g class="skymonkey-quest">${out.join('\n')}</g>\n<g class="skymonkey-panel">${p.join('\n')}</g>`;
  return base.replace(/<\/svg>\s*$/, `${overlay}\n</svg>`);
}
