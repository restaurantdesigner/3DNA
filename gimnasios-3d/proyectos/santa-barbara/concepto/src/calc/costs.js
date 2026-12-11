// Preliminary investment model — ALL FIGURES ARE PLANNING ASSUMPTIONS, NOT QUOTATIONS. Prices exclude IVA (21%).
// 2026-12-11: rates recalibrated to the client's target budget — Premium, main layout B ≈ 380 k€ excl. IVA (lean fit-out:
// existing slab, structure and façade openings reused; HVAC sized to the minimum RITE scheme). Equipment stays at supplier list medians.
// Unit rates are order-of-magnitude allowances for Spanish (Granada) fit-out works, to be replaced by contractor
// and supplier quotations. Equipment is computed bottom-up from the layout's equipment list using supplier tariff medians.
import { LAYOUTS, SELECTED } from '../data/layouts.js?v=mxj3in59';
import { spec } from '../data/spec.js?v=mxj3in59';
import { GROSS_AREA, NET_AREA } from '../data/site.js?v=mxj3in59';

export const IVA = 0.21;
export const SCENARIOS = {
  economy: { en: 'Economy', es: 'Económico', desc: { en: 'Robust commercial finishes, mixed new / refurbished equipment, essential digital layer.', es: 'Acabados comerciales robustos, equipamiento mixto nuevo / reacondicionado, capa digital básica.' }, eqFactor: 0.85 },
  premium: { en: 'Premium', es: 'Premium', desc: { en: 'The proposed concept: industrial-luxury finishes, new commercial equipment, full LED and media design.', es: 'El concepto propuesto: acabados industrial-luxury, equipamiento comercial nuevo, diseño LED y multimedia completo.' }, eqFactor: 1.0 },
  flagship: { en: 'Flagship', es: 'Flagship', desc: { en: 'Signature brand experience: top-tier equipment brands, bespoke joinery, immersive media and wellness upgrades.', es: 'Experiencia de marca insignia: marcas de equipamiento de gama alta, carpintería a medida, multimedia inmersiva y mejoras de wellness.' }, eqFactor: 1.4 },
};

/** Equipment subtotal (excl. IVA) for a layout at supplier list-price medians (fixtures excluded — they sit in other lines). */
export function equipmentBase(layoutId = SELECTED) {
  let t = 0, n = 0;
  for (const it of LAYOUTS[layoutId].items) { const s = spec(it.k); if (s.cat === 'fixture') continue; t += s.price || 0; n++; }
  return { total: Math.round(t), units: n };
}

// unit: 'm2g' gross area · 'm2n' net area · 'ls' lump sum · 'eq' equipment factor × base · 'pct' % of works subtotal
export const LINES = [
  { id: 'demolition', en: 'Demolition & strip-out', es: 'Demolición y desmontajes', unit: 'm2g', rate: { economy: 8, premium: 10, flagship: 14 }, note: { en: 'Removal of parking markings, sealing, minor demolition, waste management.', es: 'Retirada de señalización de parking, sellados, demoliciones menores, gestión de residuos.' } },
  { id: 'architecture', en: 'Architectural works', es: 'Obra arquitectónica', unit: 'm2n', rate: { economy: 50, premium: 56, flagship: 110 }, note: { en: 'Partitions, glazed screens, doors, façade storefront, wall finishes, acoustic treatment.', es: 'Tabiquería, mamparas de vidrio, puertas, escaparate de fachada, revestimientos, tratamiento acústico.' } },
  { id: 'flooring', en: 'Flooring systems', es: 'Pavimentos', unit: 'm2n', rate: { economy: 26, premium: 33, flagship: 55 }, note: { en: 'Sports rubber (supplier median 23.2 €/m² material), turf track, wood/terrazzo in lounge, levelling.', es: 'Caucho deportivo (mediana proveedor 23,2 €/m² material), pista de césped, madera/terrazo en lounge, nivelación.' } },
  { id: 'lighting', en: 'Lighting (LED design)', es: 'Iluminación (diseño LED)', unit: 'm2n', rate: { economy: 24, premium: 34, flagship: 64 }, note: { en: 'Narrow-beam downlights (≈2.4 m grid), column uplights, café pendants, Linear LED, amber accent runs, scenes / DALI control, emergency lighting.', es: 'LED lineal, líneas de acento ámbar, escenas / control DALI, alumbrado de emergencia.' } },
  { id: 'electrical', en: 'Electrical installation', es: 'Instalación eléctrica', unit: 'm2n', rate: { economy: 25, premium: 30, flagship: 45 }, note: { en: 'Supply upgrade (to be confirmed with utility), distribution boards, power to cardio, data cabling.', es: 'Aumento de potencia (a confirmar con distribuidora), cuadros, alimentación de cardio, cableado de datos.' } },
  { id: 'hvac', en: 'HVAC & ventilation', es: 'Climatización y ventilación', unit: 'm2n', rate: { economy: 48, premium: 58, flagship: 85 }, note: { en: 'High-occupancy mechanical ventilation with heat recovery (RITE), cooling / heating, extraction from changing rooms.', es: 'Ventilación mecánica con recuperación de calor para alta ocupación (RITE), climatización, extracción de vestuarios.' } },
  { id: 'plumbing', en: 'Plumbing & drainage', es: 'Fontanería y saneamiento', unit: 'ls', rate: { economy: 14000, premium: 18000, flagship: 26000 }, note: { en: 'Water supply, DHW production, shower drainage — a pumping station may be needed if below sewer level (unverified).', es: 'Abastecimiento, ACS, saneamiento de duchas — puede requerir bombeo si está por debajo del colector (sin verificar).' } },
  { id: 'changing', en: 'Changing rooms fit-out', es: 'Equipamiento de vestuarios', unit: 'ls', rate: { economy: 19000, premium: 26000, flagship: 42000 }, note: { en: 'Lockers, benches, vanities, sanitaryware, shower finishes, accessible suite.', es: 'Taquillas, bancos, lavabos, sanitarios, acabados de duchas, aseo accesible.' } },
  { id: 'ramp-deck', en: 'Ramp levelling deck (demountable)', es: 'Tarima niveladora de la rampa (desmontable)', unit: 'ls', rate: { economy: 5000, premium: 6500, flagship: 9000 }, note: { en: 'Bolt-together steel deck ≈12 m² over the vehicle ramp at club level, sports-rubber top, black fascia, 4-riser exit stair with lit nosings, glass guard and handrail. No structural work, fully removable.', es: 'Tarima de acero atornillada ≈12 m² sobre la rampa a nivel del club, acabado de caucho deportivo, frente negro, escalera de salida de 4 peldaños con bordes iluminados, barandilla de vidrio y pasamanos. Sin obra estructural, totalmente desmontable.' } },
  { id: 'equipment', en: 'Fitness equipment', es: 'Equipamiento fitness', unit: 'eq', rate: { economy: 0.85, premium: 1.0, flagship: 1.4 }, note: { en: 'Bottom-up from the layout equipment schedule at supplier list-price medians; economy assumes part-refurbished, flagship premium brands.', es: 'Calculado desde el listado de equipamiento con medianas de tarifa de proveedor; económico supone parte reacondicionado, flagship marcas premium.' } },
  { id: 'access', en: 'Access control & security', es: 'Control de accesos y seguridad', unit: 'ls', rate: { economy: 6000, premium: 9000, flagship: 14000 }, note: { en: 'Turnstiles, app / QR access, CCTV, intrusion alarm (24/7 operation possible).', es: 'Tornos, acceso por app / QR, CCTV, alarma de intrusión (posible operación 24/7).' } },
  { id: 'digital', en: 'Digital & AV', es: 'Digital y audiovisual', unit: 'ls', rate: { economy: 5000, premium: 6000, flagship: 20000 }, note: { en: 'Zone screens (the cardio LED media wall was replaced by back-lit metal lettering), sound system, Wi-Fi, member app integration, content-studio camera / lighting kit.', es: 'Pantalla gigante, pantallas por zona, sonido, Wi-Fi, integración con app de socios, kit de cámara / iluminación del estudio de contenido.' } },
  { id: 'furniture', en: 'Furniture & joinery', es: 'Mobiliario y carpintería', unit: 'ls', rate: { economy: 9000, premium: 12000, flagship: 26000 }, note: { en: 'Reception desk, lounge, smoothie bar, office, content-studio desk, chairs and backdrop.', es: 'Mostrador de recepción, lounge, barra de smoothies, oficina, mesa, butacas y fondo del estudio de contenido.' } },
  { id: 'branding', en: 'Branding & wayfinding', es: 'Branding y señalética', unit: 'ls', rate: { economy: 5000, premium: 9000, flagship: 16000 }, note: { en: 'Illuminated typography, façade sign (subject to municipal licence), wayfinding.', es: 'Tipografía iluminada, rótulo de fachada (sujeto a licencia municipal), señalética.' } },
  { id: 'fees', en: 'Professional fees & licences', es: 'Honorarios y licencias', unit: 'pct', rate: { economy: 0.09, premium: 0.10, flagship: 0.11 }, note: { en: 'Architecture, MEP engineering, project & activity licence, health & safety, tax on works (ICIO) — % of works.', es: 'Arquitectura, ingeniería de instalaciones, licencias de obra y actividad, seguridad y salud, ICIO — % de obras.' } },
  { id: 'contingency', en: 'Contingency', es: 'Imprevistos', unit: 'pct', rate: { economy: 0.08, premium: 0.08, flagship: 0.10 }, note: { en: 'Unknowns: structure, existing services, regulatory requirements. Applied to works + fees.', es: 'Incógnitas: estructura, instalaciones existentes, requisitos normativos. Aplicado a obras + honorarios.' } },
];

export const QUANTITIES = { m2g: GROSS_AREA, m2n: NET_AREA };

/** Compute a scenario. overrides: { [lineId]: { rate?, amount? } } (amount wins). */
export function compute(scenario, { layout = SELECTED, overrides = {}, withIva = false } = {}) {
  const eq = equipmentBase(layout);
  const rows = []; let works = 0;
  for (const L of LINES) {
    if (L.unit === 'pct') continue;
    const o = overrides[L.id] || {}, rate = o.rate ?? L.rate[scenario];
    let qty, amount;
    if (L.id === 'ramp-deck' && !LAYOUTS[layout].rampDeck) continue; // only layouts that level the ramp
    if (L.unit === 'eq') { qty = eq.total; amount = rate * eq.total; }
    else if (L.unit === 'ls') { qty = 1; amount = rate; }
    else { qty = QUANTITIES[L.unit]; amount = rate * qty; }
    if (o.amount != null) amount = o.amount;
    amount = Math.round(amount); works += amount; rows.push({ ...L, rateUsed: rate, qty, amount, overridden: o.amount != null || o.rate != null });
  }
  const fees = LINES.find((l) => l.id === 'fees'), cont = LINES.find((l) => l.id === 'contingency');
  const fr = overrides.fees?.rate ?? fees.rate[scenario], feeAmt = Math.round(overrides.fees?.amount ?? works * fr);
  rows.push({ ...fees, rateUsed: fr, qty: works, amount: feeAmt, overridden: overrides.fees != null });
  const cr = overrides.contingency?.rate ?? cont.rate[scenario], contAmt = Math.round(overrides.contingency?.amount ?? (works + feeAmt) * cr);
  rows.push({ ...cont, rateUsed: cr, qty: works + feeAmt, amount: contAmt, overridden: overrides.contingency != null });
  const net = works + feeAmt + contAmt, iva = Math.round(net * IVA);
  return { scenario, rows, works, net, iva, total: withIva ? net + iva : net, perM2: Math.round(net / GROSS_AREA), equipment: eq };
}
