// Preliminary investment model — ALL FIGURES ARE PLANNING ASSUMPTIONS, NOT QUOTATIONS. Prices exclude IVA (21%).
// Unit rates are order-of-magnitude allowances for Spanish (Granada) fit-out works, to be replaced by contractor
// and supplier quotations. Equipment is computed bottom-up from the layout's equipment list using supplier tariff medians.
import { LAYOUTS } from '../data/layouts.js';
import { spec } from '../data/spec.js';
import { GROSS_AREA, NET_AREA } from '../data/site.js';

export const IVA = 0.21;
export const SCENARIOS = {
  economy: { en: 'Economy', es: 'Económico', desc: { en: 'Robust commercial finishes, mixed new / refurbished equipment, essential digital layer.', es: 'Acabados comerciales robustos, equipamiento mixto nuevo / reacondicionado, capa digital básica.' }, eqFactor: 0.85 },
  premium: { en: 'Premium', es: 'Premium', desc: { en: 'The proposed concept: industrial-luxury finishes, new commercial equipment, full LED and media design.', es: 'El concepto propuesto: acabados industrial-luxury, equipamiento comercial nuevo, diseño LED y multimedia completo.' }, eqFactor: 1.0 },
  flagship: { en: 'Flagship', es: 'Flagship', desc: { en: 'Signature brand experience: top-tier equipment brands, bespoke joinery, immersive media and wellness upgrades.', es: 'Experiencia de marca insignia: marcas de equipamiento de gama alta, carpintería a medida, multimedia inmersiva y mejoras de wellness.' }, eqFactor: 1.4 },
};

/** Equipment subtotal (excl. IVA) for a layout at supplier list-price medians (fixtures excluded — they sit in other lines). */
export function equipmentBase(layoutId = 'A') {
  let t = 0, n = 0;
  for (const it of LAYOUTS[layoutId].items) { const s = spec(it.k); if (s.cat === 'fixture') continue; t += s.price || 0; n++; }
  return { total: Math.round(t), units: n };
}

// unit: 'm2g' gross area · 'm2n' net area · 'ls' lump sum · 'eq' equipment factor × base · 'pct' % of works subtotal
export const LINES = [
  { id: 'demolition', en: 'Demolition & strip-out', es: 'Demolición y desmontajes', unit: 'm2g', rate: { economy: 16, premium: 22, flagship: 30 }, note: { en: 'Removal of parking markings, sealing, minor demolition, waste management.', es: 'Retirada de señalización de parking, sellados, demoliciones menores, gestión de residuos.' } },
  { id: 'architecture', en: 'Architectural works', es: 'Obra arquitectónica', unit: 'm2n', rate: { economy: 120, premium: 175, flagship: 260 }, note: { en: 'Partitions, glazed screens, doors, façade storefront, wall finishes, acoustic treatment.', es: 'Tabiquería, mamparas de vidrio, puertas, escaparate de fachada, revestimientos, tratamiento acústico.' } },
  { id: 'flooring', en: 'Flooring systems', es: 'Pavimentos', unit: 'm2n', rate: { economy: 42, premium: 62, flagship: 95 }, note: { en: 'Sports rubber (supplier median 23.2 €/m² material), turf track, wood/terrazzo in lounge, levelling.', es: 'Caucho deportivo (mediana proveedor 23,2 €/m² material), pista de césped, madera/terrazo en lounge, nivelación.' } },
  { id: 'lighting', en: 'Lighting (LED design)', es: 'Iluminación (diseño LED)', unit: 'm2n', rate: { economy: 35, premium: 58, flagship: 90 }, note: { en: 'Linear LED, amber accent runs, scenes / DALI control, emergency lighting.', es: 'LED lineal, líneas de acento ámbar, escenas / control DALI, alumbrado de emergencia.' } },
  { id: 'electrical', en: 'Electrical installation', es: 'Instalación eléctrica', unit: 'm2n', rate: { economy: 50, premium: 70, flagship: 95 }, note: { en: 'Supply upgrade (to be confirmed with utility), distribution boards, power to cardio, data cabling.', es: 'Aumento de potencia (a confirmar con distribuidora), cuadros, alimentación de cardio, cableado de datos.' } },
  { id: 'hvac', en: 'HVAC & ventilation', es: 'Climatización y ventilación', unit: 'm2n', rate: { economy: 105, premium: 145, flagship: 200 }, note: { en: 'High-occupancy mechanical ventilation with heat recovery (RITE), cooling / heating, extraction from changing rooms.', es: 'Ventilación mecánica con recuperación de calor para alta ocupación (RITE), climatización, extracción de vestuarios.' } },
  { id: 'plumbing', en: 'Plumbing & drainage', es: 'Fontanería y saneamiento', unit: 'ls', rate: { economy: 26000, premium: 36000, flagship: 52000 }, note: { en: 'Water supply, DHW production, shower drainage — a pumping station may be needed if below sewer level (unverified).', es: 'Abastecimiento, ACS, saneamiento de duchas — puede requerir bombeo si está por debajo del colector (sin verificar).' } },
  { id: 'changing', en: 'Changing rooms fit-out', es: 'Equipamiento de vestuarios', unit: 'ls', rate: { economy: 42000, premium: 62000, flagship: 92000 }, note: { en: 'Lockers, benches, vanities, sanitaryware, shower finishes, accessible suite.', es: 'Taquillas, bancos, lavabos, sanitarios, acabados de duchas, aseo accesible.' } },
  { id: 'equipment', en: 'Fitness equipment', es: 'Equipamiento fitness', unit: 'eq', rate: { economy: 0.85, premium: 1.0, flagship: 1.4 }, note: { en: 'Bottom-up from the layout equipment schedule at supplier list-price medians; economy assumes part-refurbished, flagship premium brands.', es: 'Calculado desde el listado de equipamiento con medianas de tarifa de proveedor; económico supone parte reacondicionado, flagship marcas premium.' } },
  { id: 'access', en: 'Access control & security', es: 'Control de accesos y seguridad', unit: 'ls', rate: { economy: 8000, premium: 14000, flagship: 22000 }, note: { en: 'Turnstiles, app / QR access, CCTV, intrusion alarm (24/7 operation possible).', es: 'Tornos, acceso por app / QR, CCTV, alarma de intrusión (posible operación 24/7).' } },
  { id: 'digital', en: 'Digital & AV', es: 'Digital y audiovisual', unit: 'ls', rate: { economy: 10000, premium: 22000, flagship: 42000 }, note: { en: 'Media wall, zone screens, sound system, Wi-Fi, member app integration.', es: 'Pantalla gigante, pantallas por zona, sonido, Wi-Fi, integración con app de socios.' } },
  { id: 'furniture', en: 'Furniture & joinery', es: 'Mobiliario y carpintería', unit: 'ls', rate: { economy: 14000, premium: 27000, flagship: 48000 }, note: { en: 'Sculptural reception desk, lounge, smoothie bar, office.', es: 'Recepción escultórica, lounge, barra de smoothies, oficina.' } },
  { id: 'branding', en: 'Branding & wayfinding', es: 'Branding y señalética', unit: 'ls', rate: { economy: 7000, premium: 15000, flagship: 30000 }, note: { en: 'Illuminated typography, façade sign (subject to municipal licence), wayfinding.', es: 'Tipografía iluminada, rótulo de fachada (sujeto a licencia municipal), señalética.' } },
  { id: 'fees', en: 'Professional fees & licences', es: 'Honorarios y licencias', unit: 'pct', rate: { economy: 0.10, premium: 0.11, flagship: 0.12 }, note: { en: 'Architecture, MEP engineering, project & activity licence, health & safety, tax on works (ICIO) — % of works.', es: 'Arquitectura, ingeniería de instalaciones, licencias de obra y actividad, seguridad y salud, ICIO — % de obras.' } },
  { id: 'contingency', en: 'Contingency', es: 'Imprevistos', unit: 'pct', rate: { economy: 0.10, premium: 0.10, flagship: 0.12 }, note: { en: 'Unknowns: structure, existing services, regulatory requirements. Applied to works + fees.', es: 'Incógnitas: estructura, instalaciones existentes, requisitos normativos. Aplicado a obras + honorarios.' } },
];

export const QUANTITIES = { m2g: GROSS_AREA, m2n: NET_AREA };

/** Compute a scenario. overrides: { [lineId]: { rate?, amount? } } (amount wins). */
export function compute(scenario, { layout = 'A', overrides = {}, withIva = false } = {}) {
  const eq = equipmentBase(layout);
  const rows = []; let works = 0;
  for (const L of LINES) {
    if (L.unit === 'pct') continue;
    const o = overrides[L.id] || {}, rate = o.rate ?? L.rate[scenario];
    let qty, amount;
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
