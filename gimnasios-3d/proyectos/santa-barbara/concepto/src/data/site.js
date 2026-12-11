// EXISTING CONDITION — reconstructed from "PARKING SANTA BÁRBARA MAXIHOTELES distrib 01.pdf" (plano 00.1, Julio 2024, E 1:150).
// Source coordinates are kept in PDF points (pt) so every vertex is traceable back to the drawing; pt() converts to metres.
// Scale calibration: vector stall lines in the PDF measure 2.50–2.55 m x 5.00 m at 1 pt = 0.0529 m (standard Spanish bays) → 1:150 confirmed.
// Wall geometry comes from the raster underlay of the PDF (≈0.06 m/px) cross-checked with the vector aisle outline → tolerance ±0.15 m.
import { pt, ptLen, area, box } from './geom.js?v=mxj2hu9n';

const P = (arr) => arr.map(pt);

/** Inner face of the walls bounding the parking floor (usable footprint). Traced clockwise from the NW corner. */
export const PERIMETER_PT = [
  [114, 133], // NW corner (West party wall / North wall)
  [565, 73],  // North wall, east end (meets existing enclosed room)
  [575, 156], // Enclosed room SW corner
  [614, 152], // Enclosed room SE corner → East facade (C/ Acera de Canasteros)
  [621, 207], // Exit 2 zone
  [632, 268], // Storage NE
  [641, 348], // Storage SE / start of residential portal wall
  [388, 350], // Pocket SW (stalls 20-22)
  [388, 268], // Pocket NW / residential core NE corner
  [182, 268], // Residential core NW
  [185, 408], // Residential core SW
  [195, 416],
  [309, 415],
  [310, 421],
  [382, 421],
  [650, 418], // Portal wall meets East facade — Exit 1
  [657, 464],
  [676, 586], // Start of chamfered SE corner
  [570, 722], // Chamfer meets South facade (C/ Santa Bárbara)
  [203, 723], // South facade west end (community vado wall)
  [200, 533],
  [117, 533],
];
export const PERIMETER = P(PERIMETER_PT);

/** Areas inside/adjacent to the plot that are NOT part of the parking premises and must be preserved. */
export const EXCLUDED = [
  { id: 'core', name: { en: 'Residential core (not part of premises)', es: 'Núcleo residencial (no forma parte del local)' },
    poly: P([[182, 268], [388, 268], [388, 350], [388, 418], [382, 421], [310, 421], [309, 415], [195, 416], [185, 408]]) },
  { id: 'portal', name: { en: 'Residential community portal & access corridor — preserved', es: 'Portal y pasillo de acceso de la comunidad — se preserva' },
    poly: P([[388, 350], [641, 348], [650, 418], [382, 421]]) },
  { id: 'vado', name: { en: 'Community vehicle access (vado) — preserved', es: 'Vado de la comunidad — se preserva' },
    poly: P([[117, 533], [200, 533], [203, 723], [114, 723]]) },
  { id: 'neroom', name: { en: 'Existing enclosed room (use unverified) — retained', es: 'Recinto cerrado existente (uso sin verificar) — se mantiene' },
    poly: P([[565, 73], [607, 66], [614, 152], [575, 156]]) },
];

/** Existing storage room (almacén) — protected existing walls, reused as storage / technical. */
export const STORAGE = { id: 'almacen', poly: P([[562, 269], [632, 269], [637, 345], [562, 345]]) };

/** Openings in the envelope (metres). a/b lie on the perimeter edge. */
export const OPENINGS = [
  { id: 'vehicle', type: 'vehicle', a: pt([325, 723]), b: pt([382, 723]), h: 2.4,
    name: { en: 'Existing vehicle access (C/ Santa Bárbara) → proposed main entrance', es: 'Acceso de vehículos existente (C/ Santa Bárbara) → entrada principal propuesta' } },
  { id: 'exit1', type: 'exit', a: pt([651, 424]), b: pt([655, 452]), h: 2.1,
    name: { en: 'Exit 1 (Salida 1) — C/ Acera de Canasteros', es: 'Salida 1 — C/ Acera de Canasteros' } },
  { id: 'exit2', type: 'exit', a: pt([618, 185]), b: pt([620, 204]), h: 2.1,
    name: { en: 'Exit 2 (Salida 2) — C/ Acera de Canasteros', es: 'Salida 2 — C/ Acera de Canasteros' } },
];

/** Structural columns / pilasters read from the drawing. size in metres (w along X, d along Y). All treated as PROTECTED. */
const col = (id, x, y, wpt = 9.5, dpt = 9.5, kind = 'column') => ({ id, c: pt([x, y]), w: ptLen(wpt), d: ptLen(dpt), kind });
export const COLUMNS = [
  // North wing interior line (≈ Y 30.9 m)
  col('C01', 219, 166), col('C02', 330, 166, 14, 12), col('C03', 441, 164, 7, 16), col('C04', 548, 143, 6, 6),
  col('C05', 548, 167, 12, 12), col('C06', 554, 215, 10, 10),
  // Pocket / storage line (≈ Y 25.3 m) and portal wall
  col('C08', 384, 272), col('C09', 453, 267, 9, 10), col('C10', 563, 275, 10, 10), col('C12', 455, 347, 8, 8), col('C13', 566, 342),
  // South wing grid (X ≈ 5.6 / 11.2 / 15.1 / 19.0 / 24.7 m ; Y ≈ 6.3 / 11.4 / 14.8 m)
  col('C20', 386, 534), col('C21', 460, 534), col('C22', 568, 470), col('C23', 566, 531, 12, 12), col('C24', 568, 602),
  col('C25', 386, 631), col('C26', 458, 631), col('C27', 199, 472, 11, 8), col('C28', 205, 534, 12, 8),
  col('C29', 311, 533, 12, 8), col('C30', 313, 631, 12, 8), col('C31', 206, 631, 12, 8),
  // Wall pilasters
  col('P01', 213, 121, 14, 5, 'pilaster'), col('P02', 305, 109, 8, 5, 'pilaster'), col('P03', 410, 95, 9, 5, 'pilaster'),
  col('P04', 514, 80, 8, 5, 'pilaster'), col('P05', 623, 215, 10, 10, 'pilaster'), col('P06', 632, 275, 9, 9, 'pilaster'),
  col('P07', 663, 464, 8, 8, 'pilaster'), col('P08', 672, 529, 8, 10, 'pilaster'), col('P09', 118, 346, 6, 9, 'pilaster'),
  col('P10', 118, 466, 6, 8, 'pilaster'), col('P11', 180, 345, 6, 9, 'pilaster'), col('P12', 458, 420, 8, 6, 'pilaster'),
  col('P13', 567, 419, 8, 6, 'pilaster'),
];

/** Existing vehicle ramp from C/ Santa Bárbara (V symbol on drawing 00.1 between bay 12* and bay 01, ≈3.0 × 5.0 m).
 * The parking floor sits ABOVE C/ Santa Bárbara: cars climb the ramp (north = up). Exit 1 / Exit 2 on C/ Acera de
 * Canasteros are level with the street (no ramp). The level difference is not dimensioned on the drawing:
 * rise = 0.90 m is an ASSUMPTION (≈18 % over 5 m) to be replaced by the survey. */
export const RAMP = {
  id: 'ramp', poly: P([[326, 628], [383, 628], [383, 723], [326, 723]]), rise: 0.9, low: 'south',
  name: { en: 'Existing vehicle ramp up from C/ Santa Bárbara (≈3.0 × 5.0 m, rise ≈0.9 m assumed)', es: 'Rampa de vehículos existente desde C/ Santa Bárbara (≈3,0 × 5,0 m, desnivel ≈0,9 m supuesto)' },
};
/** Community vado ramp (outside the premises, preserved) — drawn with the same symbol. */
export const VADO_RAMP = { poly: P([[117, 533], [200, 533], [203, 723], [114, 723]]) };

/** Street façades (indices of PERIMETER edges i → i+1) on C/ Acera de Canasteros and C/ Santa Bárbara.
 * Per the client: every façade opening is glazed floor to ceiling (the openings stay separate, between piers). */
export const FACADE_EDGES = [3, 4, 5, 15, 16, 17, 18];

/** Solid façade piers read from drawing 00.1 (dark pilaster boxes on the façade line) and confirmed by the site photos
 * of 2026-12-11: the street front is NOT a continuous glass band — it is a row of separate ≈2–3 m openings
 * (today closed by roller shutters) between masonry piers. [x, y, half-length along the façade] in metres. */
export const FACADE_PIERS = [
  // C/ Santa Bárbara (south), east → west
  [24.26, 1.47, 0.70], [19.62, 1.45, 0.94], [15.33, 1.44, 0.44], [10.86, 1.44, 1.05], [6.10, 1.43, 0.70],
  // chamfer at the corner (C/ Santa Bárbara × C/ Acera de Canasteros)
  [30.20, 8.25, 0.60], [28.00, 5.40, 1.00], [25.65, 2.20, 0.35],
  // C/ Acera de Canasteros (east), south → north
  [30.40, 8.80, 0.30], [29.75, 11.95, 0.40], [29.50, 15.20, 0.35], [28.55, 21.70, 0.35], [28.20, 25.20, 0.35], [27.70, 29.30, 0.45],
];

/** Floor-to-ceiling windows (inside: floor to ceiling; outside the sill sits on the ≈0.9 m plinth): each façade edge
 * glazed only BETWEEN solid piers — FACADE_PIERS, the corners, pilasters / columns touching the façade and the piers
 * beside every door opening. at the corners, at pilasters /
 * columns touching the façade and beside every door opening. Segments run in perimeter order (a → b). */
export const WINDOWS = (() => {
  const out = [], END = 0.25, PIER = 0.12, MIN = 0.8;
  for (const i of FACADE_EDGES) {
    const a = PERIMETER[i], b = PERIMETER[(i + 1) % PERIMETER.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const proj = (p) => ({ t: (p[0] - a[0]) * ux + (p[1] - a[1]) * uy, d: Math.abs((p[0] - a[0]) * uy - (p[1] - a[1]) * ux) });
    const blocks = [[-1, END], [len - END, len + 1]];
    for (const c of COLUMNS) { const q = proj(c.c), r = Math.max(c.w, c.d) / 2; if (q.d < r + 0.45 && q.t > -r && q.t < len + r) blocks.push([q.t - r - PIER, q.t + r + PIER]); }
    for (const [x, y, h] of FACADE_PIERS) { const q = proj([x, y]); if (q.d < 0.6 && q.t > -h && q.t < len + h) blocks.push([q.t - h, q.t + h]); }
    for (const o of OPENINGS) { const qa = proj(o.a), qb = proj(o.b); if (qa.d < 0.45 && qb.d < 0.45 && Math.max(qa.t, qb.t) > 0 && Math.min(qa.t, qb.t) < len) blocks.push([Math.min(qa.t, qb.t) - 0.25, Math.max(qa.t, qb.t) + 0.25]); }
    blocks.sort((m, n) => m[0] - n[0]);
    let t = 0;
    for (let [s, e] of blocks) { s = Math.min(s, len - END); if (s - t >= MIN) out.push({ edge: i, a: [a[0] + ux * t, a[1] + uy * t], b: [a[0] + ux * s, a[1] + uy * s] }); t = Math.max(t, e); }
  }
  return out.map((w, k) => ({ ...w, id: 'W' + String(k + 1).padStart(2, '0'), type: 'window' }));
})();

/** Existing parking bays: centre (pt), orientation of the car axis ('h' = E-W, 'v' = N-S) and rotation tweak (deg). */
const bay = (id, x, y, o, size = 'M', rot = 0) => ({ id, c: pt([x, y]), rot: (o === 'h' ? 0 : 90) + rot, size });
export const BAYS = [
  bay('13', 164, 150, 'h'), bay('14', 268, 141, 'h'), bay('15', 363, 141, 'v'), bay('16', 411, 137, 'v'),
  bay('17', 466, 134, 'v'), bay('18', 517, 134, 'v'), bay('19', 586, 242, 'h'), bay('20', 537, 304, 'v'),
  bay('21', 484, 304, 'v'), bay('22', 419, 304, 'v'), bay('09', 425, 452, 'h', 'L'), bay('08', 425, 501, 'h', 'L'),
  bay('07', 499, 452, 'v', 'S'), bay('06', 615, 497, 'h'), bay('05', 612, 566, 'h', 'L'), bay('04', 592, 632, 'h', 'S', -12),
  bay('03', 533, 677, 'v', 'M', 18), bay('02', 486, 674, 'v', 'L'), bay('01', 422, 674, 'v', 'L'), bay('10', 167, 501, 'h', 'L'),
  bay('11*', 233, 576, 'v'), bay('11*', 233, 668, 'v'), bay('12*', 282, 576, 'v'), bay('12*', 282, 668, 'v'),
];

/** Yellow stall lines exactly as vector-traced from the PDF (pt rectangles → metres). Used for the existing-condition plan. */
export const STALL_LINES_PT = [
  [[539.5, 73.7], [541.4, 185.9]], [[490.1, 80.8], [491.9, 186]], [[434, 88.3], [436, 186]], [[385.1, 95.9], [386.9, 186]],
  [[320.4, 104.6], [322.2, 158.2]], [[212.4, 124.2], [214.4, 159.7]], [[222.1, 169.4], [321.2, 171.4]], [[338.9, 185], [540.5, 187]],
  [[559.8, 220], [618.8, 221.9]], [[547.8, 221.4], [549.6, 259.8]], [[459.6, 258.8], [548.8, 260.8]], [[505.6, 259.2], [509.3, 344.6]],
  [[569.3, 268.3], [626.4, 270.2]], [[453.8, 274.9], [457.7, 345.5]], [[387.1, 276.5], [389.4, 344.5]], [[561.1, 279.7], [563, 338]],
  [[474.2, 416.6], [476.2, 528.8]], [[521.4, 416.6], [523.3, 492.2]], [[379.8, 424.2], [381.6, 528.8]], [[573, 463.2], [657.1, 465.1]],
  [[124, 471.4], [190.3, 473.3]], [[562.2, 474], [564.1, 525.4]], [[214.9, 474.5], [216.8, 531.1]], [[380.6, 475.6], [475.2, 477.5]],
  [[475.2, 491.3], [522.4, 493.2]], [[573, 524.4], [666.6, 526.3]], [[380.6, 527.9], [475.2, 529.8]], [[211.6, 528.8], [302.9, 532]],
  [[256.3, 530.4], [261, 721.4]], [[562.2, 535.3], [564.1, 594.5]], [[318.8, 538.7], [320.8, 620.8]], [[573, 594.4], [668.9, 596.3]],
  [[390.6, 624.2], [453.2, 626]], [[462.6, 624.2], [506.4, 626]], [[505.4, 625.2], [507.4, 721.3]], [[457.2, 635], [459.1, 721.3]],
  [[506.2, 636.5], [547, 638.4]],
];
export const STALL_LINES = STALL_LINES_PT.map(([a, b]) => { const p = pt(a), q = pt(b); return box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])); });

/** Street context (for 3D + plans). */
export const STREETS = [
  { id: 'santa-barbara', name: 'Calle Santa Bárbara', poly: P([[60, 730], [720, 730], [720, 830], [60, 830]]), label: pt([364, 800]) },
  { id: 'canasteros', name: 'Calle Acera de Canasteros', poly: P([[620, 40], [700, 40], [790, 760], [700, 760]]), label: pt([716, 330]), rot: -82 },
];

export const TEXT_LABELS = [
  { t: { en: 'Exit 2', es: 'Salida 2' }, at: pt([560, 200]) },
  { t: { en: 'Exit 1', es: 'Salida 1' }, at: pt([600, 440]) },
  { t: { en: 'Entrance / exit', es: 'Entrada / salida' }, at: pt([358, 748]) },
  { t: { en: 'Community portal', es: 'Portal comunidad' }, at: pt([575, 385]) },
  { t: { en: 'Storage', es: 'Almacén' }, at: pt([598, 307]) },
  { t: { en: 'Community vado', es: 'Vado comunidad' }, at: pt([158, 640]) },
];

/** Verified vs assumed facts — surfaced in the UI and documents. */
export const FACTS = {
  verified: [
    { en: 'Site photos (2026-12-11): the vehicle access is a white sectional door ("HOTELES ENTRADA", keypad) with yellow / anthracite striped jambs; behind it a chevron-grooved concrete ramp rises into the parking, with a railed walkway on its left', es: 'Fotos del sitio (11-12-2026): el acceso de vehículos es una puerta seccional blanca ("HOTELES ENTRADA", teclado) con jambas a rayas amarillas / antracita; detrás, una rampa de hormigón ranurado en espiga sube al parking, con un paso con barandilla a su izquierda' },
    { en: 'Site photos: every street opening is closed by a grey perforated roller shutter whose sill is ≈0.9–1.0 m above the pavement (≈ the parking floor level); low ventilation grilles sit under the openings — this supports the ≈0.9 m level difference', es: 'Fotos del sitio: todos los huecos a calle están cerrados con persianas enrollables grises perforadas, con el antepecho ≈0,9–1,0 m sobre la acera (≈ cota del suelo del parking); bajo los huecos hay rejillas de ventilación — esto confirma el desnivel de ≈0,9 m' },
    { en: 'Site photos: balconies of the dwellings above project over the pavement on both streets; the corner carries a "PARKING" sign for three hotels', es: 'Fotos del sitio: los balcones de las viviendas vuelan sobre la acera en ambas calles; en la esquina hay un cartel de "PARKING" de tres hoteles' },
    { en: 'Drawing scale 1:150 (title block) — confirmed by 2.50 × 5.00 m parking bay vectors', es: 'Escala 1:150 (cajetín) — confirmada con las plazas vectoriales de 2,50 × 5,00 m' },
    { en: '22 parking places (2 tandem, 6 large, 12 medium, 2 small) per drawing legend', es: '22 plazas (2 dobles, 6 grandes, 12 medianas, 2 pequeñas) según leyenda' },
    { en: 'Address: C/ Acera de Canasteros nº 1, corner C/ Santa Bárbara, 18001 Granada', es: 'Dirección: C/ Acera de Canasteros nº 1, esquina C/ Santa Bárbara, 18001 Granada' },
    { en: 'Vehicle access by a ramp up from C/ Santa Bárbara; Exits 1 and 2 on C/ Acera de Canasteros, level with the street (no ramp)', es: 'Acceso de vehículos por rampa de subida desde C/ Santa Bárbara; Salidas 1 y 2 a C/ Acera de Canasteros, a nivel de calle (sin rampa)' },
    { en: 'Existing storage room (almacén) and community portal shown on drawing', es: 'Almacén existente y portal de la comunidad grafiados en plano' },
  ],
  assumed: [
    { en: 'Clear ceiling height 2.80 m (NOT shown on drawing — survey required; adjustable in the 3D model)', es: 'Altura libre 2,80 m (NO consta en plano — requiere medición; ajustable en el modelo 3D)' },
    { en: 'Parking floor ≈0.9 m above C/ Santa Bárbara (vehicle ramp ≈5 m) and level with C/ Acera de Canasteros at Exit 1 — the rise is NOT dimensioned on the drawing; survey required', es: 'Suelo del parking ≈0,9 m por encima de C/ Santa Bárbara (rampa de ≈5 m) y a nivel de C/ Acera de Canasteros en la Salida 1 — el desnivel NO está acotado; requiere medición' },
    { en: 'Column sizes ≈0.50 m read from raster underlay (±0.15 m); structure type and slab loading unknown', es: 'Pilares ≈0,50 m leídos del ráster (±0,15 m); tipo de estructura y sobrecarga de forjado desconocidos' },
    { en: 'Central white area interpreted as residential core outside the premises', es: 'Zona blanca central interpretada como núcleo residencial ajeno al local' },
    { en: 'V-shaped symbols at the vehicle access and the community vado read as ramps', es: 'Los símbolos en V del acceso de vehículos y del vado comunitario se interpretan como rampas' },
  ],
};

export const DEFAULT_CEILING_HEIGHT = 2.8;
export const GROSS_AREA = area(PERIMETER);
export const NET_AREA = GROSS_AREA - area(STORAGE.poly);
export const SITE_META = {
  address: 'C/ Acera de Canasteros 1 · esq. C/ Santa Bárbara · 18001 Granada',
  drawing: 'Plano 00.1 Distribución · Parking privado · MAXIHOTELES GROUP · Julio 2024 · exp. E 2418 · E 1:150',
};
