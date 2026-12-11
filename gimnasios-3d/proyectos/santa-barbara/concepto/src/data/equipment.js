// EQUIPMENT CATALOGUE — footprint w (local X) × d (local Y, user faces +Y) × h, metres.
// clr = operational clearance (front / back / side) after ASTM F2115 (treadmills: 2.0 m behind, 0.5 m sides) and ACSM facility guidance (0.6 m around strength units).
// price = indicative LIST price, EUR excl. IVA. src 'list' = median of models sampled from the supplier tariffs supplied by the client
// (American Strength / American Strength Premium / GymDescuento, 2026 — see data/supplier_prices.json). src 'assumed' = 3DNA planning allowance.
// Checked against the three tariffs on 2026-12-10: single-model prices where the tariff has the exact machine
// (stepmill, upright bike, air bike, ski erg, dual-pulley trainer, pec fly, abductor/adductor, crunch); medians of
// the matching models otherwise; dumbbells at the GymDescuento rubber-hex rate (2.22 EUR/kg). None of these are quotations.

const E = (key, en, es, cat, w, d, h, clr, price, src, model, extra = {}) => ({ key, name: { en, es }, cat, w, d, h, clr, price, src, model, ...extra });
const C = (f, b, s) => ({ f, b, s });

export const CATALOGUE = Object.fromEntries([
  // ── CARDIO
  E('treadmill', 'Commercial treadmill', 'Cinta de correr comercial', 'cardio', 0.9, 2.1, 1.6, C(0.3, 2.0, 0.5), 1523, 'list', 'treadmill'),
  E('elliptical', 'Elliptical cross-trainer', 'Elíptica', 'cardio', 0.75, 2.0, 1.75, C(0.3, 0.6, 0.5), 931.5, 'list', 'elliptical'),
  E('stair-climber', 'Stair climber (low-step)', 'Escaladora (escalón bajo)', 'cardio', 0.85, 1.5, 2.05, C(0.3, 0.6, 0.5), 1325, 'list', 'stair',
    { note: { en: 'Requires ≥2.90 m clear height — conditional on survey', es: 'Requiere ≥2,90 m de altura libre — condicionado a medición' } }),
  E('upright-bike', 'Upright bike', 'Bicicleta vertical', 'cardio', 0.6, 1.25, 1.4, C(0.3, 0.6, 0.5), 663, 'list', 'bike'),
  E('recumbent-bike', 'Recumbent bike', 'Bicicleta reclinada', 'cardio', 0.7, 1.65, 1.3, C(0.3, 0.6, 0.5), 729, 'list', 'recumbent'),
  E('spin-bike', 'Indoor cycle', 'Bicicleta de ciclo indoor', 'cardio', 0.55, 1.2, 1.2, C(0.3, 0.4, 0.3), 541, 'list', 'spin'),
  E('air-bike', 'Air bike', 'Bicicleta de aire', 'cardio', 0.7, 1.3, 1.3, C(0.3, 0.6, 0.5), 420, 'list', 'airbike'),
  E('rower', 'Rowing machine', 'Remo', 'cardio', 0.6, 2.45, 0.55, C(0.5, 0.5, 0.5), 414, 'list', 'rower'),
  E('ski-erg', 'Ski ergometer', 'Ergómetro de esquí', 'cardio', 0.6, 1.3, 2.1, C(0.9, 0.3, 0.5), 409, 'list', 'skierg'),
  // ── STRENGTH (selectorised / plate-loaded)
  E('chest-press', 'Chest press', 'Press de pecho', 'strength', 1.4, 1.6, 1.6, C(0.6, 0.6, 0.6), 1200, 'list', 'selector'),
  E('shoulder-press', 'Shoulder press', 'Press de hombro', 'strength', 1.4, 1.6, 1.6, C(0.6, 0.6, 0.6), 983, 'list', 'selector'),
  E('lat-pulldown', 'Lat pulldown', 'Jalón al pecho', 'strength', 1.4, 1.5, 2.2, C(0.6, 0.6, 0.6), 959, 'list', 'pulldown'),
  E('seated-row', 'Seated row', 'Remo sentado', 'strength', 1.4, 1.6, 1.6, C(0.6, 0.6, 0.6), 983, 'list', 'selector'),
  E('leg-extension', 'Leg extension', 'Extensión de cuádriceps', 'strength', 1.3, 1.5, 1.5, C(0.6, 0.6, 0.6), 959, 'list', 'selector'),
  E('leg-curl', 'Seated leg curl', 'Curl femoral sentado', 'strength', 1.3, 1.6, 1.5, C(0.6, 0.6, 0.6), 1110, 'list', 'selector'),
  E('pec-fly', 'Pec fly / rear delt', 'Contractora / deltoide posterior', 'strength', 1.3, 1.5, 2.0, C(0.6, 0.6, 0.6), 983, 'list', 'pulldown'),
  E('hip-abductor', 'Hip abductor / adductor', 'Abductor / adductor', 'strength', 0.9, 1.7, 1.4, C(0.6, 0.6, 0.6), 1065, 'list', 'selector'),
  E('abdominal', 'Abdominal crunch', 'Abdominal', 'strength', 1.2, 1.3, 1.4, C(0.6, 0.6, 0.6), 1110, 'list', 'selector'),
  E('leg-press', '45° leg press', 'Prensa de piernas 45°', 'strength', 1.6, 2.3, 1.5, C(0.6, 0.6, 0.6), 1256, 'list', 'legpress'),
  E('hack-squat', 'Hack squat', 'Hack squat', 'strength', 1.4, 2.2, 1.6, C(0.6, 0.6, 0.6), 1256, 'list', 'hack'),
  E('smith', 'Smith machine', 'Máquina Smith', 'strength', 2.2, 1.6, 2.3, C(0.9, 0.6, 0.6), 1175, 'list', 'smith'),
  E('functional-trainer', 'Functional trainer (dual pulley)', 'Poleas dobles regulables', 'strength', 1.6, 1.0, 2.2, C(1.5, 0.3, 0.6), 1269, 'list', 'cable'),
  E('cable-crossover', 'Cable crossover', 'Cruce de poleas', 'strength', 3.6, 1.2, 2.3, C(1.2, 0.3, 0.6), 1234, 'list', 'crossover'),
  // ── FREE WEIGHTS & PERFORMANCE
  E('power-rack', 'Power rack + Olympic bar & 150 kg bumper set', 'Jaula de potencia + barra olímpica y 150 kg de discos', 'freeweights', 1.4, 1.6, 2.3, C(0.9, 0.9, 0.9), 964 + 162 + 465, 'list', 'rack', { on: 'platform' }),
  E('platform', 'Lifting platform 3.0 × 2.5 m', 'Plataforma de halterofilia 3,0 × 2,5 m', 'floor', 3.0, 2.5, 0.05, C(0, 0, 0), 1100, 'assumed', 'platform'),
  E('adjustable-bench', 'Adjustable bench', 'Banco regulable', 'freeweights', 0.65, 1.45, 0.5, C(0.6, 0.6, 0.6), 298, 'list', 'bench'),
  E('dumbbell-rack', 'Dumbbell rack 2-tier + 2.5–25 kg pairs', 'Rack mancuernas 2 alturas + pares 2,5–25 kg', 'freeweights', 2.4, 0.75, 0.95, C(0.85, 0, 0), 361 + 611, 'list', 'dbrack'),
  E('dumbbell-rack-heavy', 'Dumbbell rack + 27.5–40 kg pairs', 'Rack mancuernas + pares 27,5–40 kg', 'freeweights', 1.2, 0.75, 0.95, C(0.85, 0, 0), 361 + 899, 'list', 'dbrack'),
  E('plate-tree', 'Plate tree', 'Árbol de discos', 'freeweights', 0.7, 0.7, 1.3, C(0.4, 0.4, 0.4), 133, 'list', 'platetree'),
  // ── FUNCTIONAL
  E('rig', 'Functional rig (low-height custom, 2.40 m)', 'Rig funcional (altura reducida, 2,40 m)', 'functional', 4.6, 1.4, 2.4, C(1.2, 1.2, 0.3), 1270, 'list', 'rig',
    { note: { en: 'Height limited by assumed 2.80 m ceiling — no overhead pull-ups above 2.40 m', es: 'Altura limitada por techo supuesto de 2,80 m' } }),
  E('turf', 'Sled turf track', 'Pista de césped para trineo', 'floor', 6.6, 1.8, 0.02, C(0, 0, 0), 1045, 'list', 'turf'),
  E('sled', 'Push / pull sled', 'Trineo de empuje / arrastre', 'functional', 1.0, 0.8, 0.9, C(0, 0, 0), 460, 'list', 'sled', { on: 'turf' }),
  E('kb-rack', 'Kettlebell rack + 8–32 kg set', 'Rack de kettlebells + juego 8–32 kg', 'functional', 1.5, 0.5, 0.8, C(0.9, 0, 0.3), 279 + 640, 'list', 'kbrack'),
  E('storage', 'Accessory storage system', 'Sistema de almacenaje de accesorios', 'functional', 2.0, 0.6, 2.0, C(0.9, 0, 0.3), 279, 'list', 'storage'),
  E('plyo-boxes', 'Soft plyo boxes (set of 3)', 'Cajones pliométricos (juego de 3)', 'functional', 1.2, 0.8, 0.75, C(0.6, 0.6, 0.4), 329, 'list', 'plyo'),
  E('heavy-bag', 'Heavy bag on free-standing frame', 'Saco pesado con soporte autoportante', 'functional', 1.0, 1.0, 2.2, C(0.9, 0.9, 0.9), 450, 'assumed', 'bagstand'),
  // ── MOBILITY / RECOVERY / WELLNESS
  E('mat', 'Training mat', 'Esterilla de entrenamiento', 'floor', 0.6, 1.8, 0.02, C(0, 0, 0), 45, 'assumed', 'mat'),
  E('stretch-station', 'Stretching station', 'Estación de estiramientos', 'mobility', 1.0, 1.9, 2.1, C(0.6, 0.3, 0.3), 398, 'list', 'stretch'),
  E('foam-rack', 'Foam roller & band wall rack', 'Rack mural de rodillos y bandas', 'mobility', 1.2, 0.4, 1.2, C(0.8, 0, 0.2), 350, 'assumed', 'foamrack'),
  E('recliner', 'Compression-therapy recovery chair', 'Sillón de recuperación con presoterapia', 'recovery', 0.8, 1.6, 1.1, C(0.6, 0.3, 0.3), 1800, 'assumed', 'recliner'),
  E('hydro-bed', 'Dry hydromassage bed', 'Cama de hidromasaje en seco', 'recovery', 1.0, 2.3, 0.9, C(0.6, 0.3, 0.4), 14000, 'assumed', 'hydrobed'),
  E('sauna', 'Infrared sauna cabin (2 pers.)', 'Cabina de sauna de infrarrojos (2 pers.)', 'recovery', 2.0, 1.6, 2.1, C(0.9, 0, 0.1), 9000, 'assumed', 'sauna',
    { note: { en: 'Subject to electrical capacity and ventilation design', es: 'Sujeto a potencia eléctrica y diseño de ventilación' } }),
  E('cold-plunge', 'Cold plunge tub', 'Bañera de inmersión en frío', 'recovery', 2.0, 1.0, 1.0, C(0.9, 0.2, 0.3), 7000, 'assumed', 'plunge',
    { note: { en: 'Subject to drainage, waterproofing and slab load (≈1 t)', es: 'Sujeto a desagüe, impermeabilización y carga en forjado (≈1 t)' } }),
  E('reformer', 'Pilates reformer', 'Reformer de pilates', 'mobility', 0.7, 2.4, 0.5, C(0.4, 0.4, 0.5), 3200, 'assumed', 'reformer'),
  E('inbody', 'Body-composition analyser', 'Analizador de composición corporal', 'mobility', 0.6, 0.9, 1.1, C(0.6, 0, 0.2), 6000, 'assumed', 'inbody'),
  // ── FIXTURES (costed in the construction / furniture lines of the calculator, not as equipment)
  E('reception-desk', 'Sculptural reception desk', 'Mostrador escultórico de recepción', 'fixture', 1.0, 3.4, 1.1, C(0, 0, 0), null, 'fixture', 'desk'),
  E('turnstiles', 'Access-control speed gates (2 + 1 accessible lane)', 'Tornos de control de acceso (2 + 1 carril accesible)', 'fixture', 3.0, 1.2, 1.0, C(0, 0, 0), null, 'fixture', 'gates', { passable: true }),
  E('sofa', 'Lounge sofa', 'Sofá lounge', 'fixture', 2.4, 0.9, 0.75, C(0, 0, 0), null, 'fixture', 'sofa'),
  E('armchair', 'Lounge armchair', 'Butaca lounge', 'fixture', 0.8, 0.8, 0.75, C(0, 0, 0), null, 'fixture', 'armchair'),
  E('lounge-table', 'Low table', 'Mesa baja', 'fixture', 1.0, 0.6, 0.4, C(0, 0, 0), null, 'fixture', 'table'),
  E('staff-chair', 'Reception stool', 'Taburete de recepción', 'fixture', 0.5, 0.5, 1.0, C(0, 0, 0), null, 'fixture', 'staffchair'),
  E('reception-desk-s', 'Reception desk — compact 2.4 m (check-in + shop / café till)', 'Mostrador de recepción compacto 2,4 m (check-in + caja tienda / café)', 'fixture', 1.0, 2.4, 1.1, C(0, 0, 0), null, 'fixture', 'desk'),
  E('cafe-table', 'Round café table Ø0.7 m (stone top)', 'Mesa de café redonda Ø0,7 m (sobre de piedra)', 'fixture', 0.7, 0.7, 0.74, C(0, 0, 0), null, 'fixture', 'cafetable'),
  E('cafe-chair', 'Café lounge armchair (bouclé, oak frame)', 'Butaca de café (bouclé, estructura de roble)', 'fixture', 0.7, 0.7, 0.8, C(0, 0, 0), null, 'fixture', 'cafechair'),
  E('planter', 'Tall planter — olive / ficus tree', 'Macetero alto — olivo / ficus', 'fixture', 0.6, 0.6, 1.8, C(0, 0, 0), null, 'fixture', 'planter'),
  E('planter-s', 'Planter — monstera / fern (low)', 'Macetero — monstera / helecho (bajo)', 'fixture', 0.45, 0.45, 1.25, C(0, 0, 0), null, 'fixture', 'planter'),
  E('speed-gates', 'Speed gates — 2 lanes (0.6 m + 0.9 m accessible, free exit in emergency)', 'Tornos rápidos — 2 calles (0,6 m + 0,9 m accesible, salida libre en emergencia)', 'fixture', 2.1, 1.2, 1.0, C(0, 0, 0), null, 'fixture', 'gates', { passable: true, lanes: [0.6, 0.9] }),
  E('retail-wall', 'MAXI SHOP wall unit — supplements, drinks & merch', 'Mueble MAXI SHOP — suplementos, bebidas y merchandising', 'fixture', 1.2, 0.45, 2.0, C(0, 0, 0), null, 'fixture', 'retail'),
  E('merch-table', 'MAXI SHOP display table', 'Mesa expositora MAXI SHOP', 'fixture', 1.2, 0.7, 0.9, C(0, 0, 0), null, 'fixture', 'merchtable'),
  E('shelving', 'Steel shelving unit', 'Estantería metálica', 'fixture', 1.2, 0.45, 1.9, C(0, 0, 0), null, 'fixture', 'shelving'),
  E('cleaning-sink', 'Cleaner\'s sink', 'Vertedero de limpieza', 'fixture', 0.6, 0.5, 0.9, C(0, 0, 0), null, 'fixture', 'cleansink'),
  E('hvac-unit', 'Ventilation / heat-recovery unit', 'Unidad de ventilación con recuperador', 'fixture', 1.6, 0.8, 1.8, C(0, 0, 0), null, 'fixture', 'hvac'),
  E('elec-cabinet', 'Electrical & IT cabinets', 'Cuadro eléctrico y rack de datos', 'fixture', 1.0, 0.4, 2.0, C(0, 0, 0), null, 'fixture', 'elec'),
  E('water-station', 'Water refill station', 'Fuente de agua', 'fixture', 0.5, 0.4, 1.2, C(0, 0, 0), null, 'fixture', 'water'),
  E('side-table', 'Side table', 'Mesa auxiliar', 'fixture', 0.45, 0.45, 0.5, C(0, 0, 0), null, 'fixture', 'sidetable'),
  E('bistro', 'Café table with two chairs', 'Mesa de cafetería con dos sillas', 'fixture', 1.6, 0.75, 0.75, C(0, 0, 0), null, 'fixture', 'bistro'),
  E('bar', 'Smoothie & coffee bar', 'Barra de smoothies y café', 'fixture', 3.2, 0.7, 1.1, C(0, 0, 0), null, 'fixture', 'bar'),
  E('office-desk', 'Office workstation', 'Puesto de oficina', 'fixture', 1.4, 0.7, 0.75, C(0, 0, 0), null, 'fixture', 'officedesk'),
  E('lockers', 'Smart lockers (3 tiers)', 'Taquillas inteligentes (3 alturas)', 'fixture', 0.45, 4.4, 1.9, C(0, 0, 0), null, 'fixture', 'lockers'),
  E('changing-bench', 'Changing bench', 'Banco de vestuario', 'fixture', 0.4, 3.0, 0.45, C(0, 0, 0), null, 'fixture', 'cbench'),
  E('shower', 'Shower cubicle', 'Ducha', 'fixture', 0.94, 1.0, 2.1, C(0, 0, 0), null, 'fixture', 'shower'),
  E('wc', 'WC cubicle', 'Cabina de inodoro', 'fixture', 1.0, 1.5, 2.1, C(0, 0, 0), null, 'fixture', 'wc'),
  E('vanity', 'Vanity & grooming counter', 'Encimera de lavabos y tocador', 'fixture', 1.4, 0.5, 0.9, C(0, 0, 0), null, 'fixture', 'vanity'),
  // content studio (Instagram / influencer shoots) — furniture and media kit, costed in the furniture / AV lines
  E('creator-desk', 'Content-studio desk 2.0 m (walnut, LED front)', 'Mesa de estudio de contenido 2,0 m (nogal, frontal LED)', 'fixture', 2.0, 0.9, 0.75, C(0, 0, 0), null, 'fixture', 'creatordesk'),
  E('creator-chair', 'Studio lounge chair', 'Butaca de estudio', 'fixture', 0.75, 0.75, 1.0, C(0, 0, 0), null, 'fixture', 'armchair'),
  E('camera-rig', 'Camera + ring light on a ceiling pantograph', 'Cámara + aro de luz en pantógrafo de techo', 'fixture', 0.6, 0.6, 1.7, C(0, 0, 0), null, 'fixture', 'camrig'),
  E('softbox', 'LED softbox on a ceiling pantograph (track-mounted)', 'Softbox LED en pantógrafo de techo (sobre carril)', 'fixture', 0.55, 0.55, 1.9, C(0, 0, 0), null, 'fixture', 'softbox'),
  E('accessible-suite', 'Accessible WC + shower suite', 'Aseo y ducha accesibles', 'fixture', 2.2, 2.5, 2.1, C(0, 0, 0), null, 'fixture', 'acc'),
].map((e) => [e.key, e]));

export const CATEGORY_META = {
  cardio: { en: 'Cardio', es: 'Cardio', color: '#ff7a1a' },
  strength: { en: 'Strength machines', es: 'Máquinas de fuerza', color: '#ffb000' },
  freeweights: { en: 'Free weights & powerlifting', es: 'Peso libre y powerlifting', color: '#e04e1b' },
  functional: { en: 'Functional training', es: 'Entrenamiento funcional', color: '#f2c14e' },
  mobility: { en: 'Mobility & PT', es: 'Movilidad y EP', color: '#9ad1d4' },
  recovery: { en: 'Recovery & wellness', es: 'Recuperación y bienestar', color: '#7fb3ff' },
  floor: { en: 'Floor systems', es: 'Sistemas de suelo', color: '#8a8f98' },
  fixture: { en: 'Fixtures & furniture', es: 'Mobiliario e instalaciones', color: '#b9b4aa' },
};
