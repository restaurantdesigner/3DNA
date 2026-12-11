// LAYOUT ALTERNATIVES A / B / C — zones (polygons, metres) and equipment placements.
// Item: { k: catalogue key, x, y: centre (m), r: rotation in degrees CCW (0 = user faces north / +Y), z: zone id }.
// Every placement is machine-checked by tools/validate.mjs (inside envelope, no column / equipment overlap, clearances, evacuation routes).
import { box, area } from './geom.js?v=mxj05xxu';
import { STORAGE } from './site.js?v=mxj05xxu';

const I = (k, x, y, r = 0, z = '') => ({ k, x, y, r, z });
const Yn = (X) => 32.65 + (X - 0.741) * 0.13304; // inner face of the sloped north wall (from PDF vectors)
const Xdiag = (Y) => 24.871 + (Y - 1.482) * 0.7795; // chamfered SE wall

// ── ZONES SHARED BY ALL ALTERNATIVES (front of house, wet areas, back of house)
const SHARED_ZONES = [
  { id: 'entrance', short: { en: 'Vestibule', es: 'Vestíbulo' }, cat: 'arrival', poly: box(11.9, 1.5, 14.9, 3.4), name: { en: 'Entrance vestibule', es: 'Vestíbulo de entrada' } },
  { id: 'reception', short: { en: 'Reception', es: 'Recepción' }, cat: 'arrival', poly: [[14.9, 1.5], [17.55, 1.5], [17.55, 6.25], [11.75, 6.25], [11.75, 3.4], [14.9, 3.4]], name: { en: 'Reception & digital check-in', es: 'Recepción y check-in digital' } },
  { id: 'admin', short: { en: 'Office', es: 'Oficina' }, cat: 'staff', poly: box(17.6, 1.6, 21.0, 4.6), name: { en: 'Staff office & administration', es: 'Oficina de personal y administración' } },
  { id: 'changing-f', short: { en: 'Women', es: 'Mujeres' }, cat: 'wet', poly: box(5.6, 1.6, 8.45, 11.4), name: { en: 'Female changing rooms & showers', es: 'Vestuario femenino y duchas' } },
  { id: 'changing-m', short: { en: 'Men', es: 'Hombres' }, cat: 'wet', poly: box(8.65, 1.6, 11.5, 11.4), name: { en: 'Male changing rooms & showers', es: 'Vestuario masculino y duchas' } },
  { id: 'accessible', short: { en: 'Access. WC', es: 'Aseo acc.' }, cat: 'wet', poly: box(1.0, 11.6, 3.4, 14.3), name: { en: 'Accessible WC / changing / shower', es: 'Aseo, vestuario y ducha accesibles' } },
  { id: 'cleaning', cat: 'staff', poly: box(3.55, 11.6, 5.15, 14.3), name: { en: 'Cleaning & consumables store', es: 'Cuarto de limpieza y consumibles' } },
  { id: 'storage', short: { en: 'Storage / tech', es: 'Almacén / técnico' }, cat: 'staff', poly: STORAGE.poly, name: { en: 'Existing storage → storage & technical (HVAC / electrical / IT)', es: 'Almacén existente → almacén y cuarto técnico (climatización / electricidad / IT)' } },
  { id: 'tunnel', cat: 'circulation', poly: [[0.95, 14.45], [5.4, 14.45], [5.4, 17.55], [4.5, 18.1], [4.34, 25.45], [0.82, 25.45]], name: { en: 'The Performance Tunnel (LED gallery link)', es: 'El Túnel de Rendimiento (galería LED de conexión)' } },
  { id: 'gallery', cat: 'circulation', poly: box(11.6, 6.3, 15.2, 13.0), name: { en: 'Member gallery', es: 'Galería de socios' } },
  { id: 'exit2-lobby', cat: 'circulation', poly: [[24.2, 25.6], [28.1, 25.6], [27.55, 28.75], [27.2, 31.6], [25.15, 31.4], [24.2, 31.0]], name: { en: 'Exit 2 lobby (kept clear)', es: 'Vestíbulo Salida 2 (libre)' } },
];
const LOUNGE_POLY = [[21.1, 1.55], [24.92, 1.55], [Xdiag(6.2) - 0.05, 6.2], [17.6, 6.2], [17.6, 4.7], [21.1, 4.7]];

// Front-of-house + wet-area fixtures used by every alternative
const changing = (mirror) => {
  const m = (x) => (mirror ? 5.6 + 11.5 - x : x);
  const z = mirror ? 'changing-m' : 'changing-f';
  return [
    // wet end (south): three showers in a row against the south wall, each its own cubicle with a glass door;
    // the WC an enclosed cubicle against the split wall, door facing the room; the vanity on the outer wall,
    // leaving ≈0.9 m clear in front of the showers
    I('lockers', m(5.85), 8.75, 0, z), I('lockers-s', m(5.85), 5.1, 0, z), I('changing-bench', m(6.65), 7.6, 0, z),
    I('vanity', m(5.856), 3.6, mirror ? 90 : -90, z), I('wc', m(7.694), 4.0, mirror ? -90 : 90, z),
    I('shower', m(6.075), 2.1, 0, z), I('shower', m(7.025), 2.1, 0, z), I('shower', m(7.975), 2.1, 0, z),
  ];
};
const FRONT_OF_HOUSE = [
  I('reception-desk', 16.0, 3.75, 0, 'reception'), I('turnstiles', 13.25, 5.6, 0, 'reception'),
  I('office-desk', 19.3, 3.5, 0, 'admin'), I('office-desk', 19.3, 2.2, 180, 'admin'),
  ...changing(false), ...changing(true), I('accessible-suite', 2.2, 12.95, 0, 'accessible'),
  // staff side of the reception desk, cleaner's room, technical room, drinking water by the changing rooms
  I('staff-chair', 17.0, 2.6, 90, 'reception'), I('staff-chair', 17.0, 3.3, 90, 'reception'),
  I('shelving', 3.8, 12.6, -90, 'cleaning'), I('cleaning-sink', 4.6, 11.9, 0, 'cleaning'),
  I('shelving', 25.75, 21.7, 0, 'storage'), I('shelving', 27.0, 21.7, 0, 'storage'), I('hvac-unit', 26.6, 25.0, 180, 'storage'), I('elec-cabinet', 24.65, 23.5, -90, 'storage'),
  I('water-station', 9.3, 13.55, 180, 'recovery'),
];
// lounge: the bar against the office wall with its stools in front (clear of the glass screen); a sofa
// group (sofa, coffee table, two armchairs facing it, side tables) and two café tables by the screen
const BAR = I('bar', 19.35, 5.05, 0, 'lounge');
const LOUNGE_ITEMS = [
  I('sofa', 22.6, 2.1, 0, 'lounge'), I('side-table', 24.1, 2.05, 0, 'lounge'),
  I('lounge-table', 22.6, 3.05, 0, 'lounge'), I('armchair', 22.0, 4.05, 180, 'lounge'), I('armchair', 23.2, 4.05, 180, 'lounge'),
  I('bistro', 24.5, 5.35, 0, 'lounge'), I('bistro', 26.3, 5.35, 0, 'lounge'), BAR,
];

// ── LAYOUT A — PREMIUM CLUB, entrance up the C/ Santa Bárbara ramp (superseded by D as the main option)
const A = {
  id: 'A',
  name: { en: 'A · MAXI X Premium Club', es: 'A · MAXI X Club Premium' },
  summary: {
    en: 'Balanced premium club: cardio wall facing digital screens, selectorised strength circuit, 3 lifting platforms, functional arena, group studio, recovery lounge and a social lounge at the street front.',
    es: 'Club premium equilibrado: muro de cardio frente a pantallas, circuito de fuerza guiado, 3 plataformas de levantamiento, arena funcional, estudio colectivo, zona de recuperación y lounge social a fachada.',
  },
  zones: [
    ...SHARED_ZONES,
    { id: 'lounge', cat: 'arrival', poly: LOUNGE_POLY, name: { en: 'Premium lounge & smoothie bar', es: 'Lounge premium y barra de smoothies' } },
    { id: 'cardio', cat: 'cardio', poly: box(11.8, 13.1, 24.45, 17.3), name: { en: 'Cardio wall', es: 'Muro de cardio' } },
    { id: 'cardio-east', cat: 'cardio', poly: [[25.03, 8.8], [30.4, 8.8], [29.55, 14.4], [25.03, 14.4]], name: { en: 'Cardio studio east', es: 'Cardio este' } },
    { id: 'strength', cat: 'strength', poly: box(15.45, 6.55, 24.3, 11.15), name: { en: 'Strength circuit', es: 'Circuito de fuerza' } },
    { id: 'recovery', cat: 'recovery', poly: [[5.55, 13.3], [11.0, 13.3], [11.0, 17.25], [5.55, 17.25]], name: { en: 'Recovery & mobility lounge', es: 'Zona de recuperación y movilidad' } },
    { id: 'pt', cat: 'mobility', poly: [[0.85, 25.6], [4.45, 25.6], [4.45, Yn(4.45) - 0.1], [0.82, Yn(0.82) - 0.1]], name: { en: 'Personal training & mobility', es: 'Entrenamiento personal y movilidad' } },
    { id: 'functional', cat: 'functional', poly: [[4.55, 25.6], [11.7, 25.6], [11.7, Yn(11.7) - 0.1], [4.55, Yn(4.55) - 0.1]], name: { en: 'Functional training arena', es: 'Arena de entrenamiento funcional' } },
    { id: 'freeweights', cat: 'freeweights', poly: box(11.7, 25.6, 15.38, 30.4), name: { en: 'Free weights', es: 'Peso libre' } },
    { id: 'powerlifting', cat: 'freeweights', poly: [[11.7, 30.4], [22.8, 30.4], [22.8, Yn(22.8) - 0.1], [11.7, Yn(11.7) - 0.1]], name: { en: 'Powerlifting platforms', es: 'Plataformas de powerlifting' } },
    { id: 'plateloaded', cat: 'strength', poly: box(15.4, 25.6, 24.0, 28.75), name: { en: 'Plate-loaded strength', es: 'Fuerza con discos' } },
    { id: 'studio', cat: 'studio', poly: box(15.4, 21.35, 24.3, 25.35), name: { en: 'Group training studio (glazed, acoustic box)', es: 'Estudio de clases colectivas (acristalado, caja acústica)' } },
  ],
  items: [
    ...FRONT_OF_HOUSE, ...LOUNGE_ITEMS,
    // Cardio wall — 6 treadmills + 2 rowers facing the LED media wall
    ...[0, 1, 2, 3, 4, 5].map((i) => I('treadmill', 12.6 + i * 1.45, 16.0, 0, 'cardio')),
    I('rower', 21.4, 15.75, 0, 'cardio'), I('rower', 22.5, 15.75, 0, 'cardio'),
    // Cardio east — facing the chamfered façade wall
    I('elliptical', 28.32, 9.35, -90, 'cardio-east'), I('elliptical', 28.32, 10.65, -90, 'cardio-east'), I('elliptical', 28.32, 11.95, -90, 'cardio-east'),
    I('stair-climber', 28.2, 13.35, -90, 'cardio-east'),
    I('upright-bike', 25.8, 9.6, -90, 'cardio-east'), I('upright-bike', 25.8, 10.8, -90, 'cardio-east'), I('recumbent-bike', 25.88, 12.3, -90, 'cardio-east'),
    // Strength circuit (selectorised)
    I('chest-press', 16.2, 7.4, 0, 'strength'), I('shoulder-press', 18.2, 7.4, 0, 'strength'), I('lat-pulldown', 20.2, 7.35, 0, 'strength'), I('seated-row', 22.2, 7.4, 0, 'strength'),
    I('leg-extension', 16.2, 10.3, 180, 'strength'), I('leg-curl', 17.9, 10.3, 180, 'strength'), I('pec-fly', 20.2, 10.3, 180, 'strength'),
    I('hip-abductor', 21.8, 10.25, 180, 'strength'), I('abdominal', 23.5, 10.4, 180, 'strength'),
    // Recovery & mobility
    I('recliner', 7.5, 15.2, 0, 'recovery'), I('recliner', 8.5, 15.2, 0, 'recovery'), I('hydro-bed', 10.3, 15.75, 0, 'recovery'),
    I('foam-rack', 10.35, 13.6, 0, 'recovery'), I('mat', 8.0, 16.9, 90, 'recovery'),
    // Personal training & mobility
    I('functional-trainer', 1.38, 30.0, -90, 'pt'), I('stretch-station', 2.3, 32.0, 90, 'pt'), I('inbody', 1.3, 28.5, -90, 'pt'),
    I('mat', 2.0, 26.6, 90, 'pt'), I('mat', 2.0, 27.4, 90, 'pt'),
    // Functional arena
    I('rig', 7.2, 32.1, 0, 'functional'), I('turf', 8.0, 26.6, 0, 'functional'), I('sled', 5.4, 26.6, 90, 'functional'),
    I('kb-rack', 10.6, 31.4, 180, 'functional'), I('storage', 10.68, 32.9, 180, 'functional'), I('plyo-boxes', 5.3, 28.2, 0, 'functional'),
    // Free weights
    I('dumbbell-rack', 12.92, 26.0, 0, 'freeweights'), I('dumbbell-rack-heavy', 14.75, 26.0, 0, 'freeweights'),
    I('adjustable-bench', 12.3, 28.0, 0, 'freeweights'), I('adjustable-bench', 13.5, 28.0, 0, 'freeweights'), I('adjustable-bench', 14.7, 28.0, 0, 'freeweights'),
    // Powerlifting platforms (rack sits on platform)
    ...[13.55, 16.7, 19.85].flatMap((x) => [I('platform', x, 32.75, 180, 'powerlifting'), I('power-rack', x, 32.95, 180, 'powerlifting')]),
    I('plate-tree', 21.9, 33.6, 0, 'powerlifting'), I('plate-tree', 22.0, 32.3, 0, 'powerlifting'),
    // Plate-loaded
    I('smith', 17.3, 26.6, 0, 'plateloaded'), I('leg-press', 20.1, 27.0, 0, 'plateloaded'), I('hack-squat', 22.2, 27.0, 0, 'plateloaded'),
    // Group studio — 12 mat stations + storage
    ...[22.3, 23.4, 24.5].flatMap((y) => [17.2, 19.3, 21.4, 23.4].map((x) => I('mat', x, y, 90, 'studio'))),
    I('storage', 15.9, 23.4, -90, 'studio'),
  ],
  routes: [
    { id: 'R1', name: { en: 'Main entrance → member gallery', es: 'Entrada principal → galería' }, poly: box(11.75, 1.5, 14.75, 13.0) },
    { id: 'R2', name: { en: 'Hall walkway (accessible route)', es: 'Pasillo de sala (itinerario accesible)' }, poly: box(5.45, 11.75, 24.3, 12.95) },
    { id: 'R3', name: { en: 'Walkway → Exit 1', es: 'Pasillo → Salida 1' }, poly: box(22.9, 12.95, 24.45, 15.1) },
    { id: 'R4', name: { en: 'Exit 1 approach', es: 'Aproximación Salida 1' }, poly: box(22.9, 15.12, 29.0, 17.3) },
    { id: 'R5', name: { en: 'Recovery bypass → accessible WC & tunnel', es: 'Paso a aseo accesible y túnel' }, poly: box(5.55, 11.75, 6.9, 14.95) },
    { id: 'R6', name: { en: 'Tunnel link', es: 'Conexión por el túnel' }, poly: box(1.15, 14.95, 6.9, 16.45) },
    { id: 'R7', name: { en: 'Performance Tunnel', es: 'Túnel de rendimiento' }, poly: box(1.15, 16.45, 4.05, 25.55) },
    { id: 'R8', name: { en: 'North-wing connector', es: 'Conector ala norte' }, poly: box(3.0, 25.55, 4.45, 30.35) },
    { id: 'R9', name: { en: 'North aisle → Exit 2', es: 'Pasillo norte → Salida 2' }, poly: box(3.0, 28.75, 27.3, 30.35) },
  ],
};

// ── LAYOUT B — HIGH-PERFORMANCE STRENGTH & FUNCTIONAL
const B = {
  id: 'B',
  name: { en: 'B · High-Performance Strength & Functional', es: 'B · Alto Rendimiento: Fuerza y Funcional' },
  summary: {
    en: 'Training-first club: 5 lifting platforms, 10 m turf track and an 8 m rig, conditioning zone with air bikes and ergs, combat studio. Reduced lounge and selectorised machines.',
    es: 'Club orientado al entrenamiento: 5 plataformas, pista de césped de 10 m y rig de 8 m, zona de acondicionamiento con air bikes y ergómetros, estudio de combate. Lounge y máquinas guiadas reducidos.',
  },
  zones: [
    ...SHARED_ZONES,
    { id: 'lounge', cat: 'arrival', poly: LOUNGE_POLY, name: { en: 'Fuel bar', es: 'Fuel bar' } },
    { id: 'cardio', cat: 'cardio', poly: box(11.8, 13.1, 24.45, 17.3), name: { en: 'Engine room (cardio & ergs)', es: 'Sala de motores (cardio y ergómetros)' } },
    { id: 'conditioning', cat: 'functional', poly: [[25.1, 8.8], [30.4, 8.8], [29.55, 14.4], [25.1, 14.4]], name: { en: 'Conditioning corner', es: 'Rincón de acondicionamiento' } },
    { id: 'strength', cat: 'freeweights', poly: box(15.45, 6.55, 24.3, 11.15), name: { en: 'Strength floor', es: 'Planta de fuerza' } },
    { id: 'recovery', cat: 'mobility', poly: [[5.55, 13.3], [11.0, 13.3], [11.0, 17.25], [5.55, 17.25]], name: { en: 'Warm-up & mobility', es: 'Calentamiento y movilidad' } },
    { id: 'pt', cat: 'mobility', poly: [[0.85, 25.6], [4.45, 25.6], [4.45, Yn(4.45) - 0.1], [0.82, Yn(0.82) - 0.1]], name: { en: 'Coaching & assessment', es: 'Coaching y valoración' } },
    { id: 'functional', cat: 'functional', poly: [[4.55, 25.6], [15.3, 25.6], [15.3, 30.4], [12.9, 30.4], [12.9, Yn(12.9) - 0.1], [4.55, Yn(4.55) - 0.1]], name: { en: 'Performance arena (10 m turf, 8 m rig)', es: 'Arena de rendimiento (césped 10 m, rig 8 m)' } },
    { id: 'powerlifting', cat: 'freeweights', poly: [[12.9, 30.4], [22.8, 30.4], [22.8, Yn(22.8) - 0.1], [12.9, Yn(12.9) - 0.1]], name: { en: 'Platform row', es: 'Fila de plataformas' } },
    { id: 'plateloaded', cat: 'strength', poly: box(15.4, 25.6, 24.0, 28.75), name: { en: 'Heavy plate-loaded', es: 'Fuerza pesada con discos' } },
    { id: 'studio', cat: 'studio', poly: box(15.4, 21.35, 24.3, 25.35), name: { en: 'Combat & conditioning studio', es: 'Estudio de combate y acondicionamiento' } },
  ],
  items: [
    ...FRONT_OF_HOUSE, BAR, I('sofa', 22.6, 2.1, 0, 'lounge'), I('lounge-table', 22.6, 3.05, 0, 'lounge'), I('bistro', 24.5, 5.35, 0, 'lounge'),
    ...[0, 1, 2, 3].map((i) => I('treadmill', 12.6 + i * 1.45, 16.0, 0, 'cardio')),
    ...[18.3, 19.3, 20.3, 21.3].map((x) => I('rower', x, 15.75, 0, 'cardio')), I('ski-erg', 22.4, 16.4, 0, 'cardio'),
    I('air-bike', 27.8, 9.4, -90, 'conditioning'), I('air-bike', 27.8, 10.6, -90, 'conditioning'), I('air-bike', 27.8, 11.8, -90, 'conditioning'),
    I('ski-erg', 28.0, 13.2, -90, 'conditioning'), I('plyo-boxes', 25.9, 10.0, 90, 'conditioning'), I('kb-rack', 25.6, 12.35, -90, 'conditioning'),
    I('platform', 16.95, 7.9, 0, 'strength'), I('power-rack', 16.95, 7.75, 0, 'strength'), I('platform', 20.6, 7.9, 0, 'strength'), I('power-rack', 20.6, 7.75, 0, 'strength'),
    I('smith', 17.1, 10.3, 180, 'strength'), I('adjustable-bench', 20.45, 10.4, 90, 'strength'), I('dumbbell-rack', 23.0, 10.6, 180, 'strength'),
    I('adjustable-bench', 23.3, 8.4, 0, 'strength'),
    I('stretch-station', 8.0, 16.6, 90, 'recovery'), I('foam-rack', 10.35, 13.6, 0, 'recovery'), I('mat', 8.0, 14.5, 90, 'recovery'), I('mat', 8.0, 15.4, 90, 'recovery'),
    I('functional-trainer', 1.38, 30.0, -90, 'pt'), I('inbody', 1.3, 28.5, -90, 'pt'), I('mat', 2.0, 26.6, 90, 'pt'), I('mat', 2.0, 27.4, 90, 'pt'),
    I('turf-xl', 9.8, 26.6, 0, 'functional'), I('sled', 5.4, 26.6, 90, 'functional'), I('sled', 6.6, 26.6, 90, 'functional'),
    I('rig-xl', 8.8, 32.1, 0, 'functional'), I('plyo-boxes', 5.3, 28.2, 0, 'functional'),
    ...[14.7, 17.9, 21.1].flatMap((x) => [I('platform', x, 32.75, 180, 'powerlifting'), I('power-rack', x, 32.95, 180, 'powerlifting')]),
    I('dumbbell-rack-heavy', 17.3, 26.0, 0, 'plateloaded'), I('adjustable-bench', 16.6, 28.0, 0, 'plateloaded'), I('adjustable-bench', 17.6, 28.0, 0, 'plateloaded'),
    I('leg-press', 20.1, 27.0, 0, 'plateloaded'), I('hack-squat', 22.2, 27.0, 0, 'plateloaded'),
    ...[17.65, 19.55, 21.45, 23.35].map((x) => I('heavy-bag', x, 23.3, 0, 'studio')), I('storage', 15.9, 23.3, -90, 'studio'),
  ],
  routes: [],
};

// ── LAYOUT C — LUXURY BOUTIQUE FITNESS & WELLNESS
const C = {
  id: 'C',
  name: { en: 'C · Luxury Boutique Fitness & Wellness', es: 'C · Boutique de Lujo: Fitness y Bienestar' },
  summary: {
    en: 'Low-density, high-ticket concept: reformer Pilates studio, ride studio, private PT suite, infrared sauna + cold plunge wellness corner and an extended lounge. Fewer machines, more service.',
    es: 'Concepto de baja densidad y alto ticket: estudio de reformer, estudio de ciclo, suite de entrenamiento personal, rincón wellness con sauna de infrarrojos y baño de frío y lounge ampliado.',
  },
  zones: [
    ...SHARED_ZONES,
    { id: 'lounge', cat: 'arrival', poly: LOUNGE_POLY, name: { en: 'Members lounge & café', es: 'Lounge de socios y café' } },
    { id: 'cardio', cat: 'cardio', poly: box(11.8, 13.1, 24.45, 17.3), name: { en: 'Boutique cardio', es: 'Cardio boutique' } },
    { id: 'wellness', cat: 'recovery', poly: [[25.1, 8.8], [30.4, 8.8], [29.55, 14.4], [25.1, 14.4]], name: { en: 'Wellness: infrared sauna & cold plunge', es: 'Wellness: sauna de infrarrojos y baño de frío' } },
    { id: 'strength', cat: 'strength', poly: box(15.45, 6.55, 24.3, 11.15), name: { en: 'Signature strength gallery', es: 'Galería de fuerza signature' } },
    { id: 'recovery', cat: 'mobility', poly: [[5.55, 13.3], [11.0, 13.3], [11.0, 17.25], [5.55, 17.25]], name: { en: 'Private PT suite', es: 'Suite privada de entrenamiento personal' } },
    { id: 'pt', cat: 'mobility', poly: [[0.85, 25.6], [4.45, 25.6], [4.45, Yn(4.45) - 0.1], [0.82, Yn(0.82) - 0.1]], name: { en: 'Mobility & stretch', es: 'Movilidad y estiramientos' } },
    { id: 'functional', cat: 'studio', poly: [[4.55, 25.6], [11.7, 25.6], [11.7, Yn(11.7) - 0.1], [4.55, Yn(4.55) - 0.1]], name: { en: 'Reformer Pilates studio', es: 'Estudio de Pilates reformer' } },
    { id: 'freeweights', cat: 'freeweights', poly: box(11.7, 25.6, 15.38, 30.4), name: { en: 'Free weights', es: 'Peso libre' } },
    { id: 'powerlifting', cat: 'freeweights', poly: [[11.7, 30.4], [22.8, 30.4], [22.8, Yn(22.8) - 0.1], [11.7, Yn(11.7) - 0.1]], name: { en: 'Strength bay', es: 'Bahía de fuerza' } },
    { id: 'plateloaded', cat: 'strength', poly: box(15.4, 25.6, 24.0, 28.75), name: { en: 'Plate-loaded', es: 'Fuerza con discos' } },
    { id: 'studio', cat: 'studio', poly: box(15.4, 21.35, 24.3, 25.35), name: { en: 'Ride studio (12 bikes)', es: 'Estudio de ciclo (12 bicis)' } },
  ],
  items: [
    ...FRONT_OF_HOUSE, ...LOUNGE_ITEMS,
    ...[0, 1, 2, 3, 4].map((i) => I('treadmill', 12.6 + i * 1.45, 16.0, 0, 'cardio')),
    I('upright-bike', 19.9, 16.4, 0, 'cardio'), I('upright-bike', 20.8, 16.4, 0, 'cardio'), I('recumbent-bike', 21.9, 16.2, 0, 'cardio'),
    I('sauna', 28.2, 10.0, -90, 'wellness'), I('cold-plunge', 27.9, 12.6, 90, 'wellness'),
    I('recliner', 26.0, 9.6, -90, 'wellness'), I('recliner', 26.0, 10.7, -90, 'wellness'),
    I('chest-press', 16.2, 7.4, 0, 'strength'), I('lat-pulldown', 18.2, 7.35, 0, 'strength'), I('seated-row', 20.2, 7.4, 0, 'strength'),
    I('leg-extension', 16.2, 10.3, 180, 'strength'), I('leg-curl', 17.9, 10.3, 180, 'strength'), I('hip-abductor', 20.2, 10.25, 180, 'strength'),
    I('functional-trainer', 8.3, 16.7, 180, 'recovery'), I('mat', 7.6, 14.3, 90, 'recovery'), I('mat', 7.6, 15.2, 90, 'recovery'),
    I('adjustable-bench', 10.3, 15.0, 0, 'recovery'), I('inbody', 10.4, 16.78, 180, 'recovery'),
    I('stretch-station', 2.3, 32.0, 90, 'pt'), I('foam-rack', 1.1, 30.2, -90, 'pt'), I('mat', 2.0, 26.6, 90, 'pt'), I('mat', 2.0, 27.4, 90, 'pt'),
    ...[5.2, 6.3, 7.4, 8.5, 9.6, 10.7].map((x) => I('reformer', x, 27.0, 0, 'functional')),
    I('dumbbell-rack', 12.95, 26.0, 0, 'freeweights'), I('adjustable-bench', 12.3, 28.0, 0, 'freeweights'), I('adjustable-bench', 13.5, 28.0, 0, 'freeweights'),
    I('platform', 13.55, 32.75, 180, 'powerlifting'), I('power-rack', 13.55, 32.95, 180, 'powerlifting'),
    I('smith', 17.2, 32.4, 180, 'powerlifting'), I('cable-crossover', 20.9, 32.6, 180, 'powerlifting'),
    I('leg-press', 20.1, 27.0, 0, 'plateloaded'),
    ...[22.5, 24.4].flatMap((y) => [16.6, 17.9, 19.2, 20.5, 21.8, 23.1].map((x) => I('spin-bike', x, y, 180, 'studio'))),
  ],
  routes: [],
};

// ── LAYOUT D — LAYOUT A PROGRAMME, MAIN ENTRANCE FROM C/ ACERA DE CANASTEROS (through Exit 1)
// Same club as A (same equipment, changing rooms, lounge, studio, recovery, PT, functional, platforms).
// Changes: the vestibule + reception + access control move to the east bay behind Exit 1; the members enter
// through the gates straight onto the hall walkway (R2) that leads to the changing rooms. The former vehicle
// access on C/ Santa Bárbara becomes a glazed secondary exit; the old reception area takes the east cardio group
// as a street-front cardio window; the lounge stays on C/ Santa Bárbara, now inside the controlled area.
const FOH_EAST = [
  // the drinking-water station moves off the open floor onto the changing-room wall in the member gallery
  ...FRONT_OF_HOUSE.filter((it) => it.z !== 'reception' && it.z !== 'storage' && it.k !== 'water-station'),
  // technical room moved off the façade into the windowless corner by the changing rooms (door onto the hall walkway)
  I('hvac-unit', 11.0, 16.4, 90, 'tech'), I('elec-cabinet', 11.25, 14.3, 90, 'tech'), I('shelving', 9.85, 15.9, -90, 'tech'),
  // GROUP TRAINING STUDIO opened into the former almacén (west wall removed): one 13 m room in three bays —
  // mats (functional / HIIT) · Pilates reformers · indoor cycles at window W03 (seen from C/ Acera de Canasteros)
  I('storage', 15.9, 23.4, -90, 'studio'),
  ...[22.2, 23.3, 24.4].flatMap((y) => [17.3, 19.25].map((x) => I('mat', x, y, 90, 'studio'))),
  ...[21.2, 22.4, 23.6].map((x) => I('reformer', x, 23.35, 0, 'studio')),
  ...[22.3, 23.45, 24.6].flatMap((y) => [25.5, 27.2].map((x) => I('spin-bike', x, y, 90, 'studio'))),
  // fill-out (commercial density): upright bikes above the office, stretch/mobility kit in the warm-up corner and the
  // Exit 2 lobby (escape path kept 1.2 m clear), plate storage in the plate-loaded zone
  I('upright-bike', 18.25, 5.35, 90, 'lounge'), I('upright-bike', 20.4, 5.25, 90, 'lounge'),
  I('mat', 7.9, 14.2, 90, 'warmup'), I('mat', 7.9, 15.0, 90, 'warmup'), I('foam-rack', 9.25, 14.3, -90, 'warmup'),
  I('stretch-station', 24.85, 27.2, 0, 'exit2-lobby'), I('mat', 24.75, 29.6, 0, 'exit2-lobby'),
  I('plate-tree', 23.55, 26.2, 0, 'plateloaded'),
  I('water-station', 11.85, 10.4, 90, 'gallery'),
  // RIDE deck behind the C/ Santa Bárbara window: 6 indoor cycles facing the street; 2 rowers in the member gallery
  ...[2.35, 3.95, 5.55].flatMap((y) => [12.25, 13.1].map((x) => I('spin-bike', x, y, 180, 'ride-deck'))),
  I('rower', 12.05, 8.1, 0, 'gallery'), I('rower', 12.95, 8.1, 0, 'gallery'),
  // arrival hall: 2-lane speed gates on the entrance axis, reception desk on the left facing the walkway,
  // staff behind it, MAXI SHOP wall + display table on the right
  I('speed-gates', 25.72, 16.25, 90, 'reception'),
  I('reception-desk-s', 27.75, 14.2, 90, 'reception'), I('staff-chair', 27.2, 13.2, 0, 'reception'), I('staff-chair', 28.5, 13.2, 0, 'reception'),
  I('retail-wall', 27.25, 17.12, 180, 'reception'), I('retail-wall', 28.45, 17.12, 180, 'reception'),
  // MAXI café before the gates (guests + members): bar against the studio glass under pendant lights, a green wall
  // opposite the street window, two round tables with bouclé tub chairs, an olive tree between them
  I('bar', 27.0, 9.3, 0, 'cafe'),
  I('cafe-table', 29.3, 11.0, 0, 'cafe'), I('cafe-chair', 29.3, 10.25, 0, 'cafe'), I('cafe-chair', 29.3, 11.75, 180, 'cafe'),
  I('cafe-table', 26.95, 11.6, 0, 'cafe'), I('cafe-chair', 26.95, 10.85, 0, 'cafe'), I('cafe-chair', 26.95, 12.35, 180, 'cafe'),
  I('planter', 28.15, 12.3, 0, 'cafe'),
];
const D = {
  id: 'D', arch: 'east', selected: true, openAlmacen: true,
  rampDeck: { deck: box(11.75, 1.45, 13.65, 6.3), lane: [13.65, 14.98], stairTop: 4.1, risers: 4 }, // demountable deck over the ramp (see 'ride-deck') // almacén west + north walls removed → part of the group studio
  name: { en: 'D · ★ MAIN OPTION — MAXI X, entrance on C/ Acera de Canasteros (level, no ramp)', es: 'D · ★ OPCIÓN PRINCIPAL — MAXI X, entrada por C/ Acera de Canasteros (a nivel, sin rampa)' },
  brand: 'MAXI X',
  summary: {
    en: 'Layout A programme with the main entrance through Exit 1 on C/ Acera de Canasteros: one arrival hall (no vestibule) with the reception desk, 2-lane speed gates on the entrance axis, a MAXI SHOP wall and the MAXI café open to guests, then straight onto the hall walkway to the changing rooms. A MAXI X content studio for Instagram / influencer shoots opens off the reception. C/ Santa Bárbara keeps a glazed secondary exit, street-front cardio windows on both sides of the office — treadmills and indoor cycles facing the street, open to the strength circuit (every window shows training; no lounge, no recovery room); a warm-up corner replaces the recovery lounge at the changing-room crossroads.',
    es: 'Programa de la distribución A con la entrada principal por la Salida 1 en C/ Acera de Canasteros: un único hall de llegada (sin vestíbulo) con recepción, tornos de 2 calles en el eje de la entrada, un mueble MAXI SHOP y el MAXI café abierto a invitados, con salida directa al pasillo que lleva a los vestuarios. Junto a la recepción, un estudio de contenido MAXI X para grabaciones de Instagram e influencers. C/ Santa Bárbara mantiene una salida secundaria acristalada, escaparates de cardio a ambos lados de la oficina — cintas y bicis mirando a la calle, abiertos al circuito de fuerza (cada ventana muestra entrenamiento; sin lounge ni sala de recuperación); un rincón de calentamiento sustituye a la zona de recuperación en el cruce de vestuarios.',
  },
  openingNames: {
    vehicle: { en: 'Secondary exit — former vehicle access, glazed (C/ Santa Bárbara)', es: 'Salida secundaria — antiguo acceso de vehículos, acristalado (C/ Santa Bárbara)' },
    exit1: { en: 'Main entrance — Exit 1 (C/ Acera de Canasteros)', es: 'Entrada principal — Salida 1 (C/ Acera de Canasteros)' },
  },
  textLabels: { 'Entrance / exit': { en: 'Secondary exit', es: 'Salida secundaria' }, 'Exit 1': { en: 'MAIN ENTRANCE', es: 'ENTRADA PRINCIPAL', at: [31.25, 13.4], rot: -90 } },
  entry: { at: [30.05, 16.5], dir: 180 }, // entrance arrow on the plans (points into the building)
  zones: [
    ...SHARED_ZONES.filter((z) => !['entrance', 'reception', 'storage'].includes(z.id)),
    { id: 'reception', short: { en: 'Arrival · shop', es: 'Llegada · tienda' }, cat: 'arrival', poly: [[25.1, 12.9], [29.82, 12.9], [29.13, 17.35], [25.1, 17.35]], name: { en: 'Arrival hall — reception, speed gates & MAXI SHOP', es: 'Hall de llegada — recepción, tornos y MAXI SHOP' } },
    { id: 'cafe', short: { en: 'MAXI café', es: 'MAXI café' }, cat: 'arrival', floor: 'wood', poly: [[25.1, 8.8], [30.45, 8.8], [29.83, 12.85], [25.1, 12.85]], name: { en: 'MAXI café — open to guests, before the gates', es: 'MAXI café — abierto a invitados, antes de los tornos' } },
    // the ramp is levelled by a DEMOUNTABLE steel deck (no structural work, removable): equipment behind the street window,
    // and a 1.2 m exit lane on the east side with a short stair down to C/ Santa Bárbara (2026-12-11, client request)
    { id: 'ride-deck', short: { en: 'Window RIDE deck', es: 'Tarima RIDE escaparate' }, cat: 'cardio', poly: box(11.75, 1.5, 13.65, 6.3), name: { en: 'Street-window RIDE deck — demountable levelling platform over the ramp', es: 'Tarima RIDE en el escaparate — plataforma desmontable que nivela la rampa' } },
    { id: 'south-exit', cat: 'circulation', poly: box(13.65, 1.5, 14.98, 6.3), name: { en: 'Exit lane — deck + steps down to C/ Santa Bárbara (1.2 m clear)', es: 'Pasillo de salida — tarima + escalones a C/ Santa Bárbara (1,2 m libres)' } },
    { id: 'cardio-east', short: { en: 'Cardio window', es: 'Escaparate cardio' }, cat: 'cardio', poly: box(15.05, 1.5, 17.5, 6.25), name: { en: 'Street-front cardio window (C/ Santa Bárbara)', es: 'Escaparate de cardio a C/ Santa Bárbara' } },
    { id: 'creator', short: { en: 'Content studio', es: 'Estudio de contenido' }, cat: 'studio', poly: [[25.12, 6.38], [28.65, 6.38], [30.42, 8.68], [25.12, 8.68]], name: { en: 'MAXI X content studio (Instagram / influencers)', es: 'Estudio de contenido MAXI X (Instagram / influencers)' } },
    // recovery moves out of the circulation crossroads (changing rooms · hall walkway · tunnel) into the quiet
    // south lounge by the window; the crossroads nook becomes a warm-up corner that people pass on the way in
    ...A.zones.filter((z) => !SHARED_ZONES.some((s) => s.id === z.id) && !['cardio-east', 'recovery', 'studio'].includes(z.id)).map((z) => z.id === 'lounge' ? { ...z, cat: 'cardio', short: { en: 'Street-window run & ride', es: 'Escaparate run & ride' }, name: { en: 'Street-window run & ride — treadmills and bikes facing C/ Santa Bárbara (open to the strength circuit)', es: 'Escaparate run & ride — cintas y bicis mirando a C/ Santa Bárbara (abierto al circuito de fuerza)' } } : z),
    { id: 'tech', short: { en: 'Tech / storage', es: 'Técnico / almacén' }, cat: 'staff', poly: box(9.6, 13.35, 11.55, 17.4), name: { en: 'Technical room & storage (HVAC / electrical / IT) — moved off the façade, windowless', es: 'Cuarto técnico y almacén (climatización / electricidad / IT) — fuera de fachada, sin ventana' } },
    { id: 'studio', short: { en: 'Group studio', es: 'Estudio colectivo' }, cat: 'studio', poly: [[15.4, 21.35], [28.42, 21.4], [28.15, 25.35], [15.4, 25.35]], name: { en: 'Group training studio — opened into the former almacén: mats · Pilates reformers · indoor cycles at window W03', es: 'Estudio de entrenamiento colectivo — ampliado al antiguo almacén: colchonetas · reformers de Pilates · bicis de ciclo en la ventana W03' } },
    { id: 'warmup', short: { en: 'Warm-up', es: 'Calentamiento' }, cat: 'cardio', poly: box(6.95, 13.3, 9.5, 17.3), name: { en: 'Warm-up corner by the changing rooms (air bikes, ski ergs)', es: 'Rincón de calentamiento junto a vestuarios (air bikes, ski ergs)' } },
  ],
  items: [
    ...FOH_EAST,
    // street-window "shop window": the windows show training, not a quiet room — treadmills facing C/ Santa Bárbara,
    // indoor cycles along the chamfer glazing; open to the strength circuit (no glass screen)
    I('treadmill', 21.75, 2.75, 180, 'lounge'), I('treadmill', 23.35, 2.75, 180, 'lounge'),
    I('spin-bike', 24.9, 3.6, 180, 'lounge'), I('spin-bike', 25.7, 4.55, 180, 'lounge'), I('spin-bike', 26.5, 5.5, 180, 'lounge'),
    // warm-up corner at the crossroads (replaces the recovery lounge there)
    I('air-bike', 7.5, 16.35, 0, 'warmup'), I('air-bike', 8.75, 16.35, 0, 'warmup'),
    ...A.items.filter((it) => !FRONT_OF_HOUSE.includes(it) && !LOUNGE_ITEMS.includes(it) && !['cardio-east', 'recovery', 'studio'].includes(it.z)),
    // Street-front cardio window beside the ramp (the ramp itself stays clear): ellipticals facing the glazing,
    // upright bikes behind. The third elliptical, the recumbent and the stair climber of layout A do not fit
    // once the ramp is kept free, so D has 47 equipment units instead of 50.
    I('elliptical', 15.45, 2.75, 180, 'cardio-east'), I('elliptical', 16.47, 2.75, 180, 'cardio-east'),
    I('upright-bike', 15.4, 5.0, 180, 'cardio-east'), I('upright-bike', 16.45, 5.0, 180, 'cardio-east'),
    // MAXI X content studio: two chairs against the logo backdrop, the large desk in front, camera + ring light
    // and two softboxes facing them (shooting axis west → backdrop)
    // Performance Tunnel: a turf sprint / sled lane along the LED-fin wall, kettlebell rack at its start;
    // the walkway keeps ≥1.09 m clear along the opposite (east) side (1.35 m away from the pilaster)
    I('turf', 2.05, 21.75, 90, 'tunnel'), I('sled', 2.05, 19.0, 90, 'tunnel'), I('sled', 2.05, 24.5, -90, 'tunnel'),
    I('kb-rack', 1.2, 17.3, -90, 'tunnel'),
    I('creator-chair', 25.55, 7.0, -90, 'creator'), I('creator-chair', 25.55, 8.05, -90, 'creator'),
    I('creator-desk', 26.45, 7.52, -90, 'creator'),
    I('camera-rig', 28.35, 7.52, 90, 'creator'), I('planter-s', 28.3, 6.62, 0, 'creator'), I('planter-s', 29.2, 8.4, 0, 'creator'), I('softbox', 27.55, 6.9, 60, 'creator'), I('softbox', 27.9, 8.3, 120, 'creator'),
  ],
  routes: [
    { id: 'R1', name: { en: 'Member gallery → exit lane on the deck → steps → secondary exit (C/ Santa Bárbara)', es: 'Galería → pasillo de salida en la tarima → escalones → salida secundaria (C/ Santa Bárbara)' }, poly: box(13.65, 1.5, 14.85, 13.0) },
    A.routes.find((r) => r.id === 'R2'),
    { id: 'R3', name: { en: 'Hall walkway → speed gates', es: 'Pasillo de sala → tornos' }, poly: box(22.9, 12.95, 24.4, 15.6) },
    { id: 'R4', name: { en: 'Cardio wall → speed gates (free exit)', es: 'Muro de cardio → tornos (salida libre)' }, poly: box(22.9, 15.6, 24.4, 16.8) },
    { id: 'R10', name: { en: 'Speed gates → arrival hall → main entrance (Exit 1)', es: 'Tornos → hall → entrada principal (Salida 1)' }, poly: box(26.3, 15.6, 29.0, 16.8) },
    { id: 'R11', name: { en: 'Arrival hall → MAXI café', es: 'Hall → MAXI café' }, poly: box(25.15, 12.0, 26.4, 15.2) },
    { id: 'R12', name: { en: 'Member gallery → cardio window (level, beside the ramp guard)', es: 'Galería → escaparate cardio (a nivel, junto a la protección de la rampa)' }, poly: box(15.45, 5.95, 17.5, 6.5) },
    ...A.routes.filter((r) => ['R5', 'R6', 'R8', 'R9'].includes(r.id)),
    { id: 'R7', name: { en: 'Performance Tunnel walkway (beside the sprint lane)', es: 'Pasillo del túnel (junto a la pista de sprint)' }, poly: box(2.96, 16.45, 4.05, 25.55) },
  ],
};

// Larger-format variants used by layout B
export const EXTRA_CATALOGUE = {
  'rig-xl': { base: 'rig', w: 8.0, price: 2600, src: 'assumed', name: { en: 'Functional rig 8 m (low-height custom)', es: 'Rig funcional 8 m (altura reducida)' } },
  'lockers-s': { base: 'lockers', d: 1.6, name: { en: 'Smart lockers (short bank)', es: 'Taquillas inteligentes (módulo corto)' } },
  'turf-xl': { base: 'turf', w: 10.2, price: 1045 * 2, src: 'list', name: { en: 'Sled turf track 10 m', es: 'Pista de césped para trineo 10 m' } },
};

// Routes shared by all alternatives (B and C reuse A's circulation strategy)
B.routes = A.routes; C.routes = A.routes;

export const LAYOUTS = { A, B, C, D };
export const SELECTED = 'D'; // main option, agreed with the client (level entrance from C/ Acera de Canasteros)

/** 2026-12-11: accessibility re-scored after reading the vehicle ramp — A/B/C enter up the ≈0.9 m ramp on C/ Santa Bárbara
 * (needs a platform lift / steps); D enters level from C/ Acera de Canasteros. Efficiency D 5: the east strip now holds the content studio.
 * Qualitative evaluation 1–5 (5 = best; construction: 5 = simplest). Rationale documented in docs/LAYOUT_EVALUATION.md. */
export const CRITERIA = [
  { id: 'circulation', en: 'Circulation', es: 'Circulación' },
  { id: 'capacity', en: 'Equipment capacity', es: 'Capacidad de equipamiento' },
  { id: 'efficiency', en: 'Spatial efficiency', es: 'Eficiencia espacial' },
  { id: 'accessibility', en: 'Accessibility', es: 'Accesibilidad' },
  { id: 'experience', en: 'Customer experience', es: 'Experiencia de cliente' },
  { id: 'construction', en: 'Construction simplicity', es: 'Sencillez constructiva' },
  { id: 'commercial', en: 'Commercial potential', es: 'Potencial comercial' },
];
export const SCORES = {
  A: { circulation: 4, capacity: 4, efficiency: 5, accessibility: 3, experience: 5, construction: 4, commercial: 5 },
  B: { circulation: 3, capacity: 5, efficiency: 4, accessibility: 2, experience: 3, construction: 4, commercial: 3 },
  C: { circulation: 5, capacity: 2, efficiency: 3, accessibility: 4, experience: 5, construction: 2, commercial: 3 },
  D: { circulation: 4, capacity: 4, efficiency: 5, accessibility: 5, experience: 5, construction: 4, commercial: 5 },
};
export const WEIGHTS = { circulation: 1, capacity: 1, efficiency: 1, accessibility: 1.2, experience: 1.2, construction: 0.8, commercial: 1.4 };
export function weightedScore(id) {
  const s = SCORES[id]; let t = 0, w = 0;
  for (const c of CRITERIA) { t += s[c.id] * WEIGHTS[c.id]; w += 5 * WEIGHTS[c.id]; }
  return Math.round((t / w) * 100);
}
export const zoneArea = (z) => area(z.poly);
