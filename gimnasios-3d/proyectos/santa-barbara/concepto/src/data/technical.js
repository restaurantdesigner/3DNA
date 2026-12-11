// MAXI X Santa Bárbara — technical infrastructure (MODO TÉCNICO), layout B.
// Every item here is a PRELIMINARY DESIGN PROPOSAL by 3DNA.ES. No dimension, capacity, acoustic value or
// regulatory compliance is claimed: thicknesses, positions and coverages are indicative and drawn to explain the
// concept. Plan coordinates are the project's site metres (X east, Y north, see src/data/site.js); h = metres above
// the existing floor. Client-facing text is Spanish.
import { pointInPolygon, centroid } from './geom.js?v=mxje08s0';
import { PERIMETER, EXCLUDED } from './site.js?v=mxje08s0';
import { H, SEGMENTS, LOOP_CLOSE, polyLength, coordinateCeiling, CEILING } from './skyquest.js?v=mxje08s0';

export const DISCLAIMER = 'Propuesta preliminar de 3DNA.ES. Posiciones, espesores y coberturas son orientativos y no representan valores calculados ni cumplimiento normativo verificado.';
export const SCHEMATIC = 'Esquema ilustrativo: no se dispone de levantamiento topográfico ni de mediciones acústicas del local.';

// ── technical systems (MODO TÉCNICO layers) — colour = legend
export const SYSTEMS = [
  { id: 'acoustic', name: 'Aislamiento acústico', color: '#c9a86a', desc: 'Techo acústico suspendido y aislado, lana mineral, aislamiento perimetral, sellado de pasos de instalaciones y paneles absorbentes en las salas de mayor actividad.' },
  { id: 'vibration', name: 'Aislamiento antivibratorio', color: '#e07a3f', desc: 'Suspensiones antivibratorias del techo, apoyos elásticos de la unidad de ventilación, anclajes aislados del Sky Monkey Quest y suelos flotantes en peso libre y halterofilia.' },
  { id: 'leveling', name: 'Nivelación de suelos', color: '#7fb069', desc: 'Superficie existente irregular, preparación, capa de nivelación y nivel de suelo acabado propuesto. Esquema ilustrativo hasta disponer de levantamiento.' },
  { id: 'flooring', name: 'Pavimentos', color: '#a57c52', desc: 'Pavimento deportivo por zonas: estándar, reforzado de alto impacto en peso libre / halterofilia / funcional y antideslizante en zonas húmedas.' },
  { id: 'cctv', name: 'Videovigilancia CCTV', color: '#3d8bfd', desc: 'Cámaras para la operación 24 h en accesos, recepción, circulaciones, zonas de entrenamiento, Performance Tunnel, Sky Monkey Quest y aproximación a salidas. Nunca en vestuarios, duchas ni aseos.' },
  { id: 'audio', name: 'Sistema de sonido', color: '#b45cff', desc: 'Sonido distribuido por zonas independientes, altavoces con montaje desacoplado, control centralizado y gestión nocturna.' },
  { id: 'hvac', name: 'Ventilación y climatización', color: '#37c6d0', desc: 'Conductos de aire exterior con recuperador, difusores de impulsión, extracción de zonas húmedas y unidades interiores de climatización.' },
  { id: 'electrical', name: 'Instalación eléctrica', color: '#ffd23f', desc: 'Cuadro general en el cuarto técnico, subcuadros de zona y bandejas portacables por las circulaciones.' },
  { id: 'lighting', name: 'Iluminación', color: '#ffb347', desc: 'Iluminación arquitectónica lineal y alumbrado de emergencia y señalización de evacuación.' },
  { id: 'fire', name: 'Protección contra incendios', color: '#ff4d4d', desc: 'Detección automática, pulsadores, sirenas, extintores y central de incendios en recepción.' },
  { id: 'access', name: 'Control de acceso', color: '#ff6fb5', desc: 'Tornos con lector digital, lectores en puertas de personal, salidas de emergencia supervisadas y taquillas inteligentes.' },
  { id: 'data', name: 'Infraestructura de datos', color: '#e8e8f0', desc: 'Rack de comunicaciones, red troncal, puntos de acceso WiFi y alimentación PoE de cámaras y lectores.' },
];
export const SYS = Object.fromEntries(SYSTEMS.map((s) => [s.id, s]));

// ── PHASE 01 / 02 — construction build-ups (top → bottom). t = drawn thickness in metres (ILLUSTRATIVE ONLY).
export const CEILING_STACK = [
  { id: 'c-slab', name: 'Forjado existente (bajo viviendas)', t: 0.30, color: '#8b8882', desc: 'Forjado de hormigón que separa el club de las viviendas. Su espesor, composición y capacidad portante deben verificarse.', paths: ['aéreo', 'impacto', 'estructural'] },
  { id: 'c-hangers', name: 'Suspensiones antivibratorias', t: 0.10, color: '#e07a3f', desc: 'Cuelgues con elemento elástico que desacoplan el techo del forjado para reducir la transmisión de vibraciones por la estructura. Tipo, carga y separación según cálculo.', paths: ['estructural'] },
  { id: 'c-wool', name: 'Lana mineral acústica', t: 0.06, color: '#e9d8a6', desc: 'Relleno absorbente de la cámara que amortigua la resonancia entre forjado y techo. Densidad y espesor a definir por cálculo acústico.', paths: ['aéreo'] },
  { id: 'c-board1', name: 'Placa acústica — capa 1', t: 0.02, color: '#d9d4c7', desc: 'Primera capa de placa de alta densidad del techo multicapa.', paths: ['aéreo'] },
  { id: 'c-damp', name: 'Capa amortiguante', t: 0.01, color: '#b7a88a', desc: 'Lámina o adhesivo viscoelástico entre placas que reduce la vibración de la membrana.', paths: ['aéreo', 'estructural'] },
  { id: 'c-board2', name: 'Placa acústica — capa 2', t: 0.02, color: '#cfc9bb', desc: 'Segunda capa de placa, juntas contrapeadas con la primera.', paths: ['aéreo'] },
  { id: 'c-perim', name: 'Aislamiento perimetral y sellado', t: 0.03, color: '#c9a86a', desc: 'Junta elástica perimetral que evita el contacto rígido techo-muro (transmisión por flancos) y sellado acústico de los pasos de conductos, cables y anclajes.', paths: ['flancos', 'aéreo'] },
];
export const FLOOR_STACK = [
  { id: 'f-finish', name: 'Pavimento deportivo final', t: 0.04, color: '#3a3f46', desc: 'Pavimento de caucho deportivo. Espesor y dureza según zona y equipamiento.' },
  { id: 'f-heavy', name: 'Refuerzo de alto impacto (peso libre / halterofilia)', t: 0.05, color: '#a57c52', desc: 'Plataformas y losetas de alta absorción en zonas de caída de peso. Solución y espesor a definir según cargas y vibración.' },
  { id: 'f-underlay', name: 'Base acústica antivibratoria', t: 0.025, color: '#c9a86a', desc: 'Capa elástica bajo el pavimento para reducir el ruido de impacto y la vibración hacia el forjado y el aparcamiento.' },
  { id: 'f-level', name: 'Capa de nivelación preliminar', t: 0.04, color: '#7fb069', desc: 'Mortero autonivelante o recrecido para corregir las irregularidades. Espesor variable a definir tras el levantamiento.' },
  { id: 'f-prep', name: 'Preparación de superficie', t: 0.01, color: '#9fb3a0', desc: 'Limpieza, fresado o granallado, reparación de fisuras y imprimación del soporte existente.' },
  { id: 'f-existing', name: 'Superficie existente irregular', t: 0.02, color: '#6f6a63', desc: 'Pavimento actual del aparcamiento, con pendientes y desniveles. Sin levantamiento topográfico: se representa de forma ilustrativa.' },
  { id: 'f-slab', name: 'Losa estructural existente (sobre aparcamiento)', t: 0.25, color: '#8b8882', desc: 'Losa de hormigón sobre el nivel de aparcamiento. Capacidad portante y espesor a verificar por técnico competente.' },
];
export const FLOOR_INSPECT = [
  { id: 'existing', name: 'Estado existente', layers: ['f-existing'] },
  { id: 'ffl', name: 'Nivel de suelo acabado propuesto', layers: ['ffl'] },
  { id: 'prep', name: 'Preparación del soporte', layers: ['f-prep'] },
  { id: 'level', name: 'Capas de nivelación', layers: ['f-level'] },
  { id: 'iso', name: 'Aislamiento acústico', layers: ['f-underlay'] },
  { id: 'final', name: 'Pavimento final', layers: ['f-finish', 'f-heavy'] },
];
// flooring zones (layout B zone ids)
export const FLOOR_ZONES = [
  { id: 'heavy', name: 'Pavimento reforzado de alto impacto', color: '#c4703a', zones: ['freeweights', 'powerlifting', 'functional', 'plateloaded'] },
  { id: 'sport', name: 'Pavimento deportivo estándar', color: '#5b6b7a', zones: ['cardio', 'cardio-east', 'lounge', 'ride-deck', 'warmup', 'strength', 'pt', 'studio', 'tunnel'] },
  { id: 'wet', name: 'Pavimento antideslizante zonas húmedas', color: '#5aa6a0', zones: ['changing-f', 'changing-m', 'accessible'] },
  { id: 'arrival', name: 'Pavimento de acceso y circulación', color: '#9a8f7c', zones: ['reception', 'cafe', 'gallery', 'exit2-lobby', 'south-exit', 'creator'] },
];

// ── PHASE 03 — CCTV. pos [X,Y,h], target [X,Y,h], hfov degrees (adjustable in the UI), range m (illustrative)
export const CAMERAS = [
  { id: 'CAM-01', name: 'Entrada principal', pos: [26.2, 13.3, 2.55], target: [29.2, 16.4, 1.2], hfov: 80, range: 7 },
  { id: 'CAM-02', name: 'Control de acceso digital (tornos)', pos: [29.0, 13.2, 2.55], target: [26.6, 15.6, 1.0], hfov: 70, range: 6 },
  { id: 'CAM-03', name: 'Recepción', pos: [25.4, 17.1, 2.55], target: [27.8, 14.2, 1.0], hfov: 75, range: 6 },
  { id: 'CAM-04', name: 'Pasillo principal (galería)', pos: [23.9, 12.4, 2.5], target: [8.0, 12.4, 1.0], hfov: 55, range: 16 },
  { id: 'CAM-05', name: 'Zona de cardio', pos: [12.2, 17.0, 2.55], target: [22.0, 14.0, 0.8], hfov: 85, range: 12 },
  { id: 'CAM-06', name: 'Escaparate de cardio (C/ Santa Bárbara)', pos: [27.6, 5.4, 2.55], target: [18.0, 3.0, 0.8], hfov: 75, range: 11 },
  { id: 'CAM-07', name: 'Circuito de fuerza', pos: [24.0, 10.9, 2.55], target: [16.0, 7.4, 0.8], hfov: 85, range: 10 },
  { id: 'CAM-08', name: 'Peso libre y plataformas de halterofilia', pos: [22.4, 30.8, 2.55], target: [13.0, 34.0, 0.8], hfov: 85, range: 11 },
  { id: 'CAM-09', name: 'Fuerza con discos', pos: [15.7, 25.9, 2.55], target: [23.2, 28.4, 0.8], hfov: 80, range: 9 },
  { id: 'CAM-10', name: 'Arena de entrenamiento funcional', pos: [11.3, 26.0, 2.55], target: [5.5, 33.0, 0.6], hfov: 85, range: 10 },
  { id: 'CAM-11', name: 'Performance Tunnel', pos: [3.0, 14.7, 2.5], target: [3.0, 25.0, 1.2], hfov: 60, range: 11 },
  { id: 'CAM-12', name: 'Sky Monkey Quest — pasillo norte', pos: [26.8, 29.7, 2.45], target: [4.0, 29.0, 2.0], hfov: 50, range: 22 },
  { id: 'CAM-13', name: 'Sky Monkey Quest — cruce y clavijas', pos: [9.0, 13.0, 2.5], target: [3.2, 16.0, 2.0], hfov: 70, range: 8 },
  { id: 'CAM-14', name: 'Aproximación Salida 2', pos: [24.6, 26.0, 2.55], target: [27.4, 29.4, 1.2], hfov: 70, range: 6 },
  { id: 'CAM-15', name: 'Aproximación salida sur', pos: [14.4, 6.1, 2.55], target: [13.4, 1.6, 1.0], hfov: 70, range: 6 },
  { id: 'CAM-16', name: 'Estudio de entrenamiento colectivo', pos: [28.0, 25.1, 2.55], target: [17.0, 22.0, 0.8], hfov: 80, range: 12 },
];
export const PRIVATE_ZONES = ['changing-f', 'changing-m', 'accessible']; // never covered (checked by tools/validate)

// ── PHASE 04 — audio zones (layout B zone ids). Speakers generated on a grid inside each zone (ceiling) unless listed.
export const AUDIO_ZONES = [
  { id: 'a-reception', name: 'Recepción y café', color: '#f2c14e', zones: ['reception', 'cafe'], spacing: 3.4, level: 45 },
  { id: 'a-cardio', name: 'Zona de cardio', color: '#ff7a1a', zones: ['cardio', 'cardio-east', 'lounge', 'ride-deck', 'warmup'], spacing: 3.6, level: 60 },
  { id: 'a-free', name: 'Peso libre', color: '#e04e1b', zones: ['freeweights', 'powerlifting'], spacing: 3.6, level: 60 },
  { id: 'a-strength', name: 'Fuerza', color: '#ffb000', zones: ['strength', 'plateloaded'], spacing: 3.6, level: 55 },
  { id: 'a-functional', name: 'Entrenamiento funcional', color: '#7fb069', zones: ['functional', 'pt'], spacing: 3.6, level: 60 },
  { id: 'a-tunnel', name: 'Performance Tunnel', color: '#3d8bfd', zones: ['tunnel'], wall: [[0.95, 16.5, 2.2, 90], [5.25, 19.5, 2.2, -90], [0.95, 22.5, 2.2, 90]], level: 55 },
  { id: 'a-sky', name: 'Sky Monkey Quest', color: '#b45cff', route: true, level: 50 },
  { id: 'a-circ', name: 'Vestuarios y circulaciones', color: '#9ad1d4', zones: ['changing-f', 'changing-m', 'gallery', 'exit2-lobby', 'south-exit'], spacing: 4.2, level: 35 },
];
export const AUDIO_CORE = { rack: [10.9, 16.6], label: 'Rack de audio: matriz DSP, amplificadores multicanal y control central' };
export const NIGHT_MODE = [
  'Perfil nocturno (22:00–07:00) con niveles máximos limitados por zona desde la matriz central.',
  'Limitadores bloqueados por contraseña; sin subgraves ni altavoces de gran potencia de bajas frecuencias.',
  'Altavoces orientados hacia el suelo, con soportes desacoplados del techo y del forjado.',
  'Monitorización de nivel sonoro y valores límite a definir con el estudio acústico y la normativa municipal.',
];

// ── PHASE 05 — engineering infrastructure (schematic positions)
export const HVAC = {
  ducts: CEILING.ducts.lines, ductZ: CEILING.ducts.zAxis, ductR: CEILING.ducts.r,
  ahu: { at: [10.6, 14.7], size: [1.6, 1.0, 1.1], name: 'Unidad de ventilación con recuperador de calor (sobre apoyos antivibratorios)' },
  extract: [[[8.6, 13.6], [8.6, 4.0]], [[7.0, 4.0], [10.2, 4.0]], [[2.4, 13.6], [2.2, 12.6]]],
  ac: [[18.0, 15.2], [22.5, 15.2], [14.5, 15.2], [19.5, 8.8], [22.5, 4.0], [27.5, 10.6], [27.5, 15.0], [8.5, 30.0], [13.5, 28.0], [19.5, 27.2], [17.0, 33.0], [20.5, 23.4], [26.0, 23.4], [3.0, 19.0]],
};
export const ELECTRICAL = {
  main: { at: [10.1, 17.0], name: 'Cuadro general de baja tensión (cuarto técnico)' },
  sub: [{ at: [25.4, 16.6], name: 'Subcuadro recepción y café' }, { at: [12.0, 29.4], name: 'Subcuadro zona norte' }, { at: [24.0, 6.6], name: 'Subcuadro zona sur' }],
  trays: [[[5.5, 12.2], [24.3, 12.2]], [[3.4, 29.9], [24.3, 29.9]], [[1.3, 14.4], [1.3, 25.6]], [[24.6, 12.2], [24.6, 29.9]], [[24.6, 12.2], [24.6, 6.6]], [[10.1, 12.2], [10.1, 17.0]], [[24.6, 16.6], [25.4, 16.6]]],
  trayZ: 2.62,
};
export const EMERGENCY = {
  exits: [{ at: [29.1, 16.5], name: 'Salida 1 — acceso principal' }, { at: [27.3, 29.4], name: 'Salida 2' }, { at: [13.4, 1.7], name: 'Salida sur (C/ Santa Bárbara)' }],
  spacing: 5.5,
};
export const FIRE = {
  panel: { at: [26.0, 16.9], name: 'Central de detección de incendios (recepción)' },
  detectorSpacing: 6.2,
  callPoints: [[28.7, 17.0], [26.9, 28.9], [13.9, 2.1], [5.6, 25.7], [24.2, 12.9]],
  sounders: [[20.0, 15.2], [8.0, 29.0], [20.0, 8.6], [3.0, 20.0], [20.0, 33.0], [27.0, 11.0]],
  extinguishers: [[28.6, 15.0], [26.6, 28.6], [14.6, 2.0], [11.4, 16.9], [5.6, 25.8], [15.6, 12.0], [24.0, 25.8]],
};
export const ACCESS = [
  { at: [27.3, 15.0], kind: 'turnstile', name: 'Tornos de acceso con lector QR / app (2 calles, una accesible)' },
  { at: [28.9, 16.2], kind: 'reader', name: 'Lector digital y videoportero — entrada principal (acceso 24 h)' },
  { at: [27.2, 29.1], kind: 'exit', name: 'Salida 2 — barra antipánico con contacto supervisado' },
  { at: [13.4, 2.0], kind: 'exit', name: 'Salida sur — barra antipánico con contacto supervisado' },
  { at: [17.8, 4.4], kind: 'reader', name: 'Lector de personal — oficina' },
  { at: [10.0, 13.5], kind: 'reader', name: 'Lector de personal — cuarto técnico' },
  { at: [7.0, 6.0], kind: 'locker', name: 'Taquillas inteligentes — vestuario femenino' },
  { at: [10.1, 6.0], kind: 'locker', name: 'Taquillas inteligentes — vestuario masculino' },
];
export const DATA = {
  rack: { at: [11.2, 14.4], name: 'Rack de comunicaciones: router, switches PoE, NVR de CCTV' },
  apSpacing: 9,
  backbone: [[[11.2, 14.4], [11.2, 12.4], [24.6, 12.4], [24.6, 29.7], [3.4, 29.7]], [[11.2, 12.4], [1.5, 12.4], [1.5, 25.6]], [[24.6, 12.4], [24.6, 6.4]], [[24.6, 15.4], [27.3, 15.4]]],
  z: 2.58,
};

// ── conflicts between systems (PHASE 05) — positions computed from the Sky Monkey coordination where possible
export function conflicts(layout) {
  const out = [];
  const co = coordinateCeiling(layout);
  for (const d of co.ducts) for (const [s0, s1] of d.raised) {
    const L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]), u = (s0 + s1) / 2 / L;
    out.push({ id: 'k-duct-' + out.length, at: [d.a[0] + (d.b[0] - d.a[0]) * u, d.a[1] + (d.b[1] - d.a[1]) * u], h: 2.45, status: 'coordinado', systems: ['hvac', 'vibration'],
      name: 'Conducto de ventilación × estructura Sky Monkey Quest', desc: 'El conducto Ø400 cruza el recorrido. Propuesta: tramo de sección oval plana elevado sobre el rig. Requiere verificación del caudal y de la pérdida de carga.' });
  }
  out.push({ id: 'k-anchors', at: [18.0, 12.85], h: 2.6, status: 'a coordinar', systems: ['vibration', 'acoustic'], name: 'Anclajes Sky Monkey Quest × techo acústico',
    desc: 'Los cuelgues del rig (dos cada 1,2 m) atraviesan el techo acústico. Deben anclarse al forjado con elementos aislantes y sellarse en cada paso; la capacidad del forjado para estas cargas dinámicas debe verificarse.' });
  out.push({ id: 'k-led', at: [8.0, 12.85], h: 2.44, status: 'coordinado', systems: ['lighting'], name: 'Iluminación lineal × Sky Monkey Quest',
    desc: 'Las líneas LED y los carriles de focos se interrumpen antes del recorrido (paquete de coordinación del techo).' });
  out.push({ id: 'k-ductceil', at: [2.4, 21.0], h: 2.6, status: 'a coordinar', systems: ['hvac', 'acoustic'], name: 'Conductos × techo acústico',
    desc: 'Los conductos quedan bajo el techo acústico; sus soportes no deben puentear el techo con el forjado. Sellado acústico en cada paso a través de tabiques.' });
  out.push({ id: 'k-speakers', at: [19.0, 14.0], h: 2.65, status: 'a coordinar', systems: ['audio', 'acoustic'], name: 'Altavoces × techo acústico',
    desc: 'Los altavoces no deben perforar ni cargar el techo acústico sin cajas de respaldo y soportes desacoplados.' });
  out.push({ id: 'k-detect', at: [6.2, 15.5], h: 2.7, status: 'a coordinar', systems: ['fire', 'vibration'], name: 'Detección de incendios × Sky Monkey Quest',
    desc: 'Los detectores deben mantener las distancias normativas a obstáculos del techo como el rig. Reubicar en fase de proyecto.' });
  out.push({ id: 'k-height', at: [13.3, 10.6], h: 2.28, status: 'a verificar', systems: ['hvac', 'acoustic', 'vibration'], name: 'Altura libre disponible',
    desc: 'Techo acústico, conductos, iluminación y Sky Monkey Quest comparten una altura libre medida de 2,80 m. Debe confirmarse con levantamiento antes de fijar las cotas.' });
  return out;
}

// ── PHASE 08 — items that require professional verification
export const VERIFY = [
  'Cotas existentes del suelo (levantamiento topográfico)',
  'Altura libre disponible bajo forjado',
  'Capacidad portante de la estructura (losa y forjado)',
  'Prestaciones del aislamiento acústico',
  'Transmisión de vibraciones',
  'Capacidad de anclaje del techo',
  'Seguridad contra incendios y evacuación',
  'Necesidades de ventilación',
  'Accesibilidad',
  'Compatibilidad de la operación 24 h con el entorno residencial',
];

// ── helpers: grid points inside zone polygons (and outside excluded areas)
export function gridIn(polys, spacing, inset = 0.6) {
  const pts = [];
  for (const poly of polys) {
    const before = pts.length;
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const nx = Math.max(1, Math.round((x1 - x0) / spacing)), ny = Math.max(1, Math.round((y1 - y0) / spacing));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const p = [x0 + ((i + 0.5) * (x1 - x0)) / nx, y0 + ((j + 0.5) * (y1 - y0)) / ny];
      if (!pointInPolygon(p, poly)) continue;
      if (Math.min(p[0] - x0, x1 - p[0], p[1] - y0, y1 - p[1]) < Math.min(inset, (x1 - x0) / 3, (y1 - y0) / 3)) continue;
      pts.push(p);
    }
    if (pts.length === before) pts.push(centroid(poly));
  }
  return pts;
}
export function clubGrid(spacing) {
  const pts = [];
  const xs = PERIMETER.map((p) => p[0]), ys = PERIMETER.map((p) => p[1]);
  for (let x = Math.min(...xs) + spacing / 2; x < Math.max(...xs); x += spacing) for (let y = Math.min(...ys) + spacing / 2; y < Math.max(...ys); y += spacing) {
    if (pointInPolygon([x, y], PERIMETER) && !EXCLUDED.some((e) => pointInPolygon([x, y], e.poly))) pts.push([x, y]);
  }
  return pts;
}
/** Points along the Sky Monkey route every `step` m (for rig anchors / route speakers). */
export function routePoints(step) {
  const out = [];
  for (const seg of [...SEGMENTS, LOOP_CLOSE]) {
    const P = seg.pts;
    for (let i = 0; i < P.length - 1; i++) {
      const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.round(L / step));
      for (let k = 0; k < n; k++) out.push({ p: [P[i][0] + ((P[i + 1][0] - P[i][0]) * k) / n, P[i][1] + ((P[i + 1][1] - P[i][1]) * k) / n], dir: [(P[i + 1][0] - P[i][0]) / L, (P[i + 1][1] - P[i][1]) / L] });
    }
  }
  return out;
}
export { H, polyLength };
