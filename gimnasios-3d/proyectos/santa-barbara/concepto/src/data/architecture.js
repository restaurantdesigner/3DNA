// PROPOSED ARCHITECTURE — new partitions, glazing and feature surfaces (metres). Shared by all layout alternatives.
// Existing perimeter walls, columns, storage room, residential core and portal are untouched (protected).

const W = (id, type, pts, doors = [], extra = {}) => ({ id, type, pts, doors, ...extra });
// type: 'solid' = 120 mm stud wall w/ acoustic infill · 'wet' = 150 mm moisture-resistant wall · 'glass' = frameless glazing · 'acoustic' = double-leaf acoustic wall
export const PARTITIONS = [
  W('changing-north', 'wet', [[5.45, 11.45], [11.6, 11.45]], [{ a: [6.95, 11.45], b: [7.95, 11.45] }, { a: [9.95, 11.45], b: [10.95, 11.45] }]),
  W('changing-east', 'wet', [[11.6, 1.46], [11.6, 11.45]]),
  W('changing-split', 'wet', [[8.55, 1.46], [8.55, 11.45]]),
  W('accessible-east', 'wet', [[3.47, 11.48], [3.47, 14.35]]),
  W('wc-north', 'wet', [[0.9, 14.35], [5.29, 14.35]], [{ a: [1.6, 14.35], b: [2.6, 14.35] }, { a: [3.9, 14.35], b: [4.7, 14.35] }]),
  W('vestibule-north', 'glass', [[11.6, 3.4], [14.9, 3.4]], [{ a: [12.75, 3.4], b: [14.05, 3.4], sliding: true }]),
  W('vestibule-east', 'glass', [[14.9, 1.46], [14.9, 3.4]]),
  W('admin-west', 'solid', [[17.55, 1.46], [17.55, 4.6]], [{ a: [17.55, 3.7], b: [17.55, 4.55] }]),
  W('admin-north', 'solid', [[17.55, 4.6], [21.05, 4.6]]),
  W('admin-east', 'solid', [[21.05, 1.46], [21.05, 4.6]]),
  W('control-screen', 'glass', [[14.75, 6.3], [28.6, 6.3]], [{ a: [23.2, 6.3], b: [24.2, 6.3], controlled: true }]),
  W('studio-front', 'glass', [[15.24, 25.45], [24.45, 25.45]], [{ a: [15.5, 25.45], b: [16.45, 25.45] }], { acousticNote: true }),
];

/** Architectural feature surfaces (rendered in 3D + plans). Coordinates are wall segments. */
export const FEATURES = [
  { id: 'media-wall', kind: 'screen', a: [12.0, 17.38], b: [24.3, 17.52], z0: 0.9, z1: 2.3, name: { en: 'LED media wall — cardio', es: 'Muro LED multimedia — cardio' } },
  { id: 'mirror-fw', kind: 'mirror', a: [11.7, 25.53], b: [15.2, 25.53], z0: 0.3, z1: 2.3, name: { en: 'Mirror wall — free weights', es: 'Muro de espejo — peso libre' } },
  { id: 'mirror-studio', kind: 'mirror', a: [15.4, 21.2], b: [24.3, 21.2], z0: 0.3, z1: 2.4, name: { en: 'Mirror wall — studio', es: 'Muro de espejo — estudio' } },
  { id: 'mirror-strength', kind: 'mirror', a: [15.4, 6.33], b: [18.8, 6.33], z0: 0.3, z1: 2.2, name: { en: 'Mirror panel — strength circuit', es: 'Panel de espejo — circuito de fuerza' } },
  { id: 'tunnel-led-w', kind: 'ledwall', a: [0.85, 17.6], b: [0.8, 25.4], z0: 0.0, z1: 2.6, name: { en: 'Performance Tunnel — rhythmic LED fins', es: 'Túnel de rendimiento — aletas LED rítmicas' } },
  { id: 'tunnel-type', kind: 'typography', a: [4.36, 25.3], b: [4.48, 18.3], z0: 1.0, z1: 2.0, text: 'PERFORM', name: { en: 'Illuminated typography', es: 'Tipografía iluminada' } },
  { id: 'reception-wall', kind: 'brandwall', a: [17.53, 1.6], b: [17.53, 4.5], z0: 0.0, z1: 2.6, text: 'MAXI X', name: { en: 'Back-lit brand wall', es: 'Muro de marca retroiluminado' } },
  { id: 'facade-sign', kind: 'facade', a: [11.6, 1.2], b: [15.2, 1.2], z0: 2.45, z1: 2.95, text: 'MAXI X', name: { en: 'Illuminated façade signage', es: 'Rótulo de fachada iluminado' } },
  { id: 'wayfinding-1', kind: 'wayfinding', a: [11.62, 7.0], b: [11.62, 10.8], z0: 1.6, z1: 2.1, text: '→ CHANGING · VESTUARIOS', name: { en: 'Wayfinding band', es: 'Banda de señalética' } },
];

// ── EAST-ENTRANCE VARIANT (layouts B and C): main entrance through Exit 1 on C/ Acera de Canasteros.
// The south vehicle access becomes a glazed secondary exit; the south vestibule, its glazing and the
// controlled door in the lounge screen are dropped; a new vestibule + reception + control line sit in the east bay.
const DROP_EAST = new Set(['vestibule-north', 'vestibule-east', 'control-screen']);
// (the free-standing lounge screen with 'MAXI X · SANTA BÁRBARA · GRANADA' was removed on 2026-12-11 at the client's request)
export const PARTITIONS_EAST = [
  ...PARTITIONS.filter((p) => !DROP_EAST.has(p.id)),
  // lounge screen: plain glass with a card-controlled door from the strength circuit (the lounge is a members' area)
  // (no lounge-screen: the street-window run & ride zone is open to the strength circuit, so the windows show the club)
  // ONE arrival hall, no vestibule: from Exit 1 straight ahead (west) to the 2-lane speed gates on the column
  // axis x = 25.05; the reception desk on the left, the MAXI SHOP wall on the right, the MAXI café behind the desk.
  // Glass control line from the studio glass to the gates (the gates are free-exit in an emergency).
  // café side: a solid wall carrying a living green wall (the café no longer looks onto the strength machines);
  // reception side: glass, so the desk overlooks the gates and the club
  // group studio extended into the former almacén: new glazed front towards the Exit 2 lobby (replaces the almacén north wall)
  W('studio-front-e', 'glass', [[24.45, 25.45], [28.15, 25.45]]),
  // technical room in the windowless corner by the changing rooms (replaces the façade almacén as tech/storage)
  W('tech-west', 'solid', [[9.55, 13.3], [9.55, 17.45]]),
  W('tech-south', 'solid', [[9.55, 13.3], [11.6, 13.3]], [{ a: [10.1, 13.3], b: [11.0, 13.3] }]),
  W('tech-east', 'solid', [[11.6, 13.3], [11.6, 17.45]]),
  W('cafe-wall', 'solid', [[25.05, 8.75], [25.05, 12.9]]),
  W('control-line-s', 'glass', [[25.05, 12.9], [25.05, 15.25]]),
  // clear glass between the café and the open content studio; glass door for studio guests
  W('reception-south-e', 'glass', [[25.05, 8.75], [30.47, 8.75]], [{ a: [29.0, 8.75], b: [29.9, 8.75] }]),
  // the café / reception side is before the gates: the cardio window beside the ramp is reached from the gallery,
  // so the ramp edge gets a frameless glass guard (the ramp drops ≈0.9 m to C/ Santa Bárbara)
  W('ramp-guard', 'glass', [[15.0, 1.46], [15.0, 6.02]]),
];
export const FEATURES_EAST = [
  // no mirror panel on the cardio-window side of the strength circuit: that edge is now the way into the cardio window
  ...FEATURES.filter((f) => !['reception-wall', 'facade-sign', 'mirror-strength', 'media-wall'].includes(f.id)),
  // ── MAXI X brand system (3DNA.ES proposal): the curved X, reinterpreted from the MAXI HOTELES symbol, as architecture
  { id: 'reception-x', kind: 'xmonument', double: true, face: [0, 1], a: [26.35, 12.84], b: [29.05, 12.84], z0: 0.0, z1: 2.62, name: { en: 'Monumental 2.3 m MAXI X — double-sided feature wall behind the reception desk (hall / café)', es: 'X MAXI monumental de 2,3 m — muro de doble cara tras la recepción (hall / café)' } },
  { id: 'portal-x', kind: 'xportal', face: [-0.99, -0.14], a: [29.157, 17.251], b: [29.369, 15.769], z0: 2.1, z1: 2.8, name: { en: 'Entrance portal at Exit 1 — graphite lining, LED reveal, X in the lintel', es: 'Portal de entrada en la Salida 1 — revestimiento grafito, línea LED, X en el dintel' } },
  { id: 'ceil-x-gallery', kind: 'ceilx', c: [13.4, 9.7], size: 2.2, rot: 0, name: { en: 'Suspended X light sculpture — gallery', es: 'Escultura de luz X suspendida — galería' } },
  { id: 'ceil-x-walk', kind: 'ceilx', c: [21.6, 12.2], size: 1.5, rot: 0, name: { en: 'Suspended X light sculpture — walkway', es: 'Escultura de luz X suspendida — pasillo' } },
  { id: 'ceil-x-hall', kind: 'ceilx', c: [27.4, 15.7], size: 1.4, rot: 0, name: { en: 'Suspended X light sculpture — arrival hall', es: 'Escultura de luz X suspendida — hall de llegada' } },
  { id: 'floor-x', kind: 'floorx', c: [28.25, 16.45], size: 1.1, rot: 90, name: { en: 'Floor X inlay inside the entrance', es: 'X en el suelo a la entrada' } },
  { id: 'tech-x', kind: 'neonx', style: 'halo', face: [1, 0], a: [11.68, 13.5], b: [11.68, 17.3], z0: 0.3, z1: 2.5, name: { en: 'Back-lit cut-metal MAXI X — cardio end wall', es: 'X MAXI de metal retroiluminado — pared final de cardio' } },
  { id: 'cardio-slogan', kind: 'halotype', face: [0, -1], a: [12.4, 17.36], b: [24.0, 17.36], z0: 1.55, z1: 2.0, px: 150, text: 'LA ENERGÍA DE SER MEJOR', name: { en: 'Slogan in back-lit cut-metal letters over the treadmills (no glare for runners)', es: 'Eslogan en letras de metal retroiluminadas sobre las cintas (sin deslumbrar)' } },
  { id: 'cafe-band', kind: 'brandwall', a: [25.4, 8.8], b: [28.6, 8.8], z0: 2.25, z1: 2.6, text: 'MAXI CAFÉ', name: { en: 'Back-lit MAXI CAFÉ band over the bar (studio glass)', es: 'Banda MAXI CAFÉ retroiluminada sobre la barra (vidrio del estudio)' } },
  { id: 'facade-sign', kind: 'facade', a: [30.55, 10.04], b: [29.77, 15.04], z0: 2.45, z1: 2.95, text: 'MAXI X', name: { en: 'Illuminated façade signage (C/ Acera de Canasteros)', es: 'Rótulo de fachada iluminado (C/ Acera de Canasteros)' } },
  { id: 'facade-sign-s', kind: 'facade', a: [16.0, 1.2], b: [24.2, 1.2], z0: 2.45, z1: 2.95, text: 'MAXI X', name: { en: 'Illuminated façade signage (C/ Santa Bárbara)', es: 'Rótulo de fachada iluminado (C/ Santa Bárbara)' } },
  { id: 'shop-band', kind: 'brandwall', a: [28.8, 17.42], b: [26.2, 17.4], z0: 2.15, z1: 2.5, text: 'MAXI SHOP', name: { en: 'Back-lit MAXI SHOP band over the retail wall', es: 'Banda MAXI SHOP retroiluminada sobre el mueble de tienda' } },
  { id: 'reception-wall-s', kind: 'brandwall', a: [28.4, 8.7], b: [25.2, 8.7], z0: 2.25, z1: 2.6, text: 'MAXI X', name: { en: 'MAXI X band — studio side', es: 'Banda MAXI X — lado del estudio' } },
  // content-studio backdrop: slatted walnut panel with the back-lit MAXI X logo, on the west wall, facing the camera
  { id: 'studio-backdrop', kind: 'backdrop', a: [25.08, 8.62], b: [25.08, 6.4], z0: 0.0, z1: 2.55, name: { en: 'Free-standing content-studio backdrop (slatted walnut), facing the façade glazing', es: 'Fondo exento del estudio de contenido (lamas de nogal), orientado al acristalamiento de fachada' } },
  // ── FLOOR WAYFINDING: colour lines on the polished circulation floor (not on rubber), starting at the speed gates.
  //    orange = changing rooms · cyan = tunnel / functional / free weights · green = exits
  // one subtle illuminated pathway (30 mm recessed LED inlay in the brand colour) along the main spine: gates → walkway → tunnel.
  // The three coloured floor lines (orange / cyan / green) were dropped on 2026-12-11 at the client's request.
  { id: 'pathway', kind: 'floorline', brand: true, width: 0.035, noArrows: true, color: '#f3c98b', pts: [[24.25, 15.95], [23.6, 15.95], [23.6, 12.3], [6.2, 12.3], [6.2, 15.7], [3.5, 15.7], [3.5, 25.45]], name: { en: 'Illuminated pathway — recessed LED line in the brand colour', es: 'Camino iluminado — línea LED empotrada en el color de marca' } },
  // ── MIRRORS: every training zone gets a mirror wall it faces (floor-to-2.3 m, 0.3 m kick plate)
  // signature feature at the end of the strength aisle: the curved brand X in neon on a black panel (back of the café wall), amber brand colour
  { id: 'neon-x', kind: 'neonx', face: [-1, 0], a: [24.98, 8.9], b: [24.98, 12.8], z0: 0.15, z1: 2.55, color: '#ff8a1f', name: { en: 'Signature neon X — strength circuit end wall', es: 'X de neón — muro final del circuito de fuerza' } },
  { id: 'mirror-warmup', kind: 'mirror', a: [7.0, 17.5], b: [9.45, 17.5], z0: 0.3, z1: 2.3, name: { en: 'Mirror wall — warm-up corner', es: 'Espejo — zona de calentamiento' } },
  { id: 'mirror-functional', kind: 'mirror', a: [4.65, 25.53], b: [11.6, 25.53], z0: 0.3, z1: 2.3, name: { en: 'Mirror wall — functional arena', es: 'Espejo — arena funcional' } },
  { id: 'mirror-pt', kind: 'mirror', a: [0.95, 25.8], b: [0.92, 32.3], z0: 0.3, z1: 2.3, name: { en: 'Mirror wall — personal training & mobility', es: 'Espejo — entrenamiento personal y movilidad' } },
  { id: 'mirror-power', kind: 'mirror', a: [12.0, 33.97], b: [22.5, 35.36], z0: 0.3, z1: 2.3, name: { en: 'Mirror wall — powerlifting platforms', es: 'Espejo — plataformas de powerlifting' } },
  { id: 'mirror-gt-w', kind: 'mirror', a: [15.33, 21.4], b: [15.33, 25.3], z0: 0.3, z1: 2.4, name: { en: 'Mirror wall — group studio (west)', es: 'Espejo — estudio colectivo (oeste)' } },
  // greenery in the content studio: a moss & fern band crowning the backdrop and two green side strips framing it
  { id: 'studio-green-top', kind: 'greenwall', a: [25.13, 6.42], b: [25.13, 8.6], z0: 1.95, z1: 2.5, name: { en: 'Preserved moss & fern band over the studio backdrop', es: 'Banda de musgo y helechos sobre el fondo del estudio' } },
  { id: 'studio-green-l', kind: 'greenwall', a: [25.13, 6.42], b: [25.13, 6.62], z0: 0.1, z1: 1.95, name: { en: 'Green strip — studio backdrop (left)', es: 'Franja verde — fondo del estudio (izq.)' } },
  { id: 'studio-green-r', kind: 'greenwall', a: [25.13, 8.4], b: [25.13, 8.6], z0: 0.1, z1: 1.95, name: { en: 'Green strip — studio backdrop (right)', es: 'Franja verde — fondo del estudio (dcha.)' } },
  { id: 'studio-x', kind: 'neonx', style: 'halo', panel: false, wash: false, face: [1, 0], a: [25.17, 8.35], b: [25.17, 6.67], z0: 0.85, z1: 2.05, name: { en: 'Back-lit cut-metal MAXI X — content-studio backdrop', es: 'X MAXI de metal retroiluminado — fondo del estudio de contenido' } },
  // MAXI café: living green wall on the café side of the control line, pendant lights over the bar
  { id: 'cafe-greenwall', kind: 'greenwall', a: [25.05, 8.85], b: [25.05, 12.85], z0: 0.1, z1: 2.55, name: { en: 'Living green wall (preserved moss + plants), café', es: 'Jardín vertical (musgo preservado + plantas), café' } },
  { id: 'cafe-pendants', kind: 'pendants', a: [25.8, 9.3], b: [28.2, 9.3], z0: 1.95, count: 4, name: { en: 'Pendant lights over the café bar', es: 'Lámparas colgantes sobre la barra del café' } },
  // ── WAYFINDING (hanging double-sided signs + wall signs). Front faces the right of a → b.
  { id: 'sign-gates', kind: 'hangsign', a: [24.0, 15.35], b: [24.0, 17.05], z0: 2.15, z1: 2.5, text: '← VESTUARIOS  ·  CARDIO ↑', sub: 'CHANGING ROOMS · CARDIO', back: 'SALIDA · MAXI CAFÉ ↑', backSub: 'EXIT · CAFÉ', name: { en: 'Hanging sign behind the gates', es: 'Señal colgante tras los tornos' } },
  { id: 'sign-walkway', kind: 'hangsign', a: [19.0, 11.6], b: [19.0, 13.1], z0: 2.15, z1: 2.5, text: 'VESTUARIOS · TÚNEL ↑', sub: 'CHANGING · TUNNEL', back: 'SALIDA · CAFÉ ↑', backSub: 'EXIT · CAFÉ', name: { en: 'Hanging sign — hall walkway', es: 'Señal colgante — pasillo de sala' } },
  { id: 'sign-tunnel', kind: 'hangsign', a: [5.0, 16.1], b: [5.0, 17.5], z0: 2.15, z1: 2.5, text: 'TÚNEL · FUNCIONAL ↑', sub: 'TUNNEL · FUNCTIONAL · FREE WEIGHTS', back: 'VESTUARIOS · SALIDA ↑', backSub: 'CHANGING · EXIT', name: { en: 'Hanging sign — tunnel link', es: 'Señal colgante — conexión al túnel' } },
  { id: 'sign-exit2', kind: 'hangsign', a: [20.0, 29.5], b: [20.0, 30.7], z0: 2.15, z1: 2.5, text: 'PESO LIBRE · TÚNEL ↑', sub: 'FREE WEIGHTS · TUNNEL', back: 'SALIDA 2 ↑', backSub: 'EXIT 2', name: { en: 'Hanging sign — north aisle', es: 'Señal colgante — pasillo norte' } },
  { id: 'sign-gallery', kind: 'hangsign', a: [14.2, 7.6], b: [12.4, 7.6], z0: 2.15, z1: 2.5, text: '← CARDIO  ·  SALIDA ↑', sub: 'CARDIO WINDOW · SECONDARY EXIT', back: 'VESTUARIOS · CLUB ↑', backSub: 'CHANGING · CLUB', name: { en: 'Hanging sign — member gallery', es: 'Señal colgante — galería' } },
  { id: 'sign-women', kind: 'hangsign', wall: true, a: [8.15, 11.45], b: [6.75, 11.45], z0: 2.15, z1: 2.45, text: 'MUJERES', sub: 'WOMEN', name: { en: 'Door sign — women', es: 'Rótulo — mujeres' } },
  { id: 'sign-men', kind: 'hangsign', wall: true, a: [11.15, 11.45], b: [9.75, 11.45], z0: 2.15, z1: 2.45, text: 'HOMBRES', sub: 'MEN', name: { en: 'Door sign — men', es: 'Rótulo — hombres' } },
  { id: 'sign-acc', kind: 'hangsign', wall: true, a: [2.8, 14.35], b: [1.4, 14.35], z0: 2.15, z1: 2.45, text: 'ASEO ACCESIBLE', sub: 'ACCESSIBLE WC', name: { en: 'Door sign — accessible WC', es: 'Rótulo — aseo accesible' } },
];
/** Architecture set used by a layout: 'default' (entrance on C/ Santa Bárbara) or 'east' (entrance on C/ Acera de Canasteros). */
// layout C: the east entrance of B without the almacén opening and the new technical room
// Layout C (light variant of B): the same walls, plus more greenery — living walls on the lounge side of the
// office and on the warm-up side of the tech room (preserved moss + plants, oak frame, as in the café).
const GREEN_C = [
  { id: 'lounge-greenwall-n', kind: 'greenwall', a: [21.0, 4.66], b: [17.6, 4.66], z0: 0.1, z1: 2.55, name: { en: 'Living green wall — lounge side of the office', es: 'Jardín vertical — lado salón de la oficina' } },
  { id: 'lounge-greenwall-e', kind: 'greenwall', a: [21.11, 1.6], b: [21.11, 4.55], z0: 0.1, z1: 2.55, name: { en: 'Living green wall — lounge, office east wall', es: 'Jardín vertical — salón, muro este de la oficina' } },
  { id: 'warmup-greenwall', kind: 'greenwall', a: [9.49, 17.3], b: [9.49, 14.85], z0: 0.1, z1: 2.55, name: { en: 'Living green wall — warm-up area', es: 'Jardín vertical — zona de calentamiento' } },
];
export const ARCH = {
  default: { partitions: PARTITIONS, features: FEATURES },
  east: { partitions: PARTITIONS_EAST, features: FEATURES_EAST },
  eastc: { partitions: PARTITIONS_EAST, features: [...FEATURES_EAST, ...GREEN_C] },
};
export const archKey = (layout) => (layout && layout.arch) || 'default';
export const archFor = (layout) => ARCH[archKey(layout)];

/** Floor finish per zone category (proposed condition). */
export const FLOOR_FINISH = {
  arrival: 'terrazzo', staff: 'vinyl', wet: 'tile', circulation: 'polished', cardio: 'rubber', strength: 'rubber',
  freeweights: 'rubber-heavy', functional: 'rubber', studio: 'wood', recovery: 'wood', mobility: 'wood',
};

/** Linear LED lighting runs per zone category (ceiling-mounted, direction in degrees). */
export const LIGHT_RUNS = { spacing: 1.8, inset: 0.6 };
