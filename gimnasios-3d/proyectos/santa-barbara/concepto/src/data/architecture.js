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
  { id: 'reception-wall', kind: 'brandwall', a: [17.53, 1.6], b: [17.53, 4.5], z0: 0.0, z1: 2.6, text: 'SANTA BÁRBARA', name: { en: 'Back-lit brand wall', es: 'Muro de marca retroiluminado' } },
  { id: 'facade-sign', kind: 'facade', a: [11.6, 1.2], b: [15.2, 1.2], z0: 2.45, z1: 2.95, text: 'SANTA BÁRBARA · URBAN FITNESS CLUB', name: { en: 'Illuminated façade signage', es: 'Rótulo de fachada iluminado' } },
  { id: 'lounge-screen', kind: 'screen', a: [25.4, 2.2], b: [27.6, 5.0], z0: 1.0, z1: 2.1, name: { en: 'Lounge digital screen', es: 'Pantalla digital lounge' } },
  { id: 'wayfinding-1', kind: 'wayfinding', a: [11.62, 7.0], b: [11.62, 10.8], z0: 1.6, z1: 2.1, text: '→ CHANGING · VESTUARIOS', name: { en: 'Wayfinding band', es: 'Banda de señalética' } },
];

/** Floor finish per zone category (proposed condition). */
export const FLOOR_FINISH = {
  arrival: 'terrazzo', staff: 'vinyl', wet: 'tile', circulation: 'polished', cardio: 'rubber', strength: 'rubber',
  freeweights: 'rubber-heavy', functional: 'rubber', studio: 'wood', recovery: 'wood', mobility: 'wood',
};

/** Linear LED lighting runs per zone category (ceiling-mounted, direction in degrees). */
export const LIGHT_RUNS = { spacing: 1.8, inset: 0.6 };
