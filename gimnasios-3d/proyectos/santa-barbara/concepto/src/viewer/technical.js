// MAXI X — MODO TÉCNICO: technical digital twin layered on the existing viewer (layout B).
// Everything drawn here is a preliminary 3DNA.ES design proposal (see src/data/technical.js): positions, thicknesses
// and coverages are indicative. The module only adds its own 'technical' group to the scene; it changes the
// architecture only through reversible material opacity / visibility, restored when the mode is closed.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from '../data/technical.js?v=mxjdit6s';
import { PERIMETER } from '../data/site.js?v=mxjdit6s';
import { LAYOUTS } from '../data/layouts.js?v=mxjdit6s';
import { ledRuns, CEILING, RIG } from '../data/skyquest.js?v=mxjdit6s';
import { pointInPolygon, centroid } from '../data/geom.js?v=mxjdit6s';
import { V } from './building.js?v=mxjdit6s';

const H = T.H;
const LAY = LAYOUTS.B;
const zoneById = (id) => LAY.zones.find((z) => z.id === id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NOTE = 'Propuesta preliminar · requiere verificación profesional';

// ── geometry helpers (plan metres → scene, see building.js V)
function shape(poly) { return new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x - 15, y - 18.5))); }
function flat(poly, h) { const g = new THREE.ShapeGeometry(shape(poly)); g.rotateX(-Math.PI / 2); g.translate(0, h, 0); return g; }
function prism(poly, y0, y1) { const g = new THREE.ExtrudeGeometry(shape(poly), { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g; }
function bar(a, b, w, h, z) { // box between plan points a→b, width w, height h, centred at height z
  const A = V(a[0], a[1], z), B = V(b[0], b[1], z), L = A.distanceTo(B) || 0.01;
  const g = new THREE.BoxGeometry(L, h, w); const m = new THREE.Matrix4().makeRotationY(Math.atan2(-(B.z - A.z), B.x - A.x));
  g.applyMatrix4(m); g.translate((A.x + B.x) / 2, z, (A.z + B.z) / 2); return g;
}
function tube(a, b, r, z) { const A = V(a[0], a[1], z), B = V(b[0], b[1], z); const g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 12, 1, true); g.rotateZ(Math.PI / 2); g.rotateY(Math.atan2(-(B.z - A.z), B.x - A.x)); g.translate((A.x + B.x) / 2, z, (A.z + B.z) / 2); return g; }
function at(g, p, z) { g.translate(...V(p[0], p[1], z).toArray()); return g; }
const mat = (c, o = 1, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.1, transparent: o < 1, opacity: o, depthWrite: o >= 1, ...extra });
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, side: THREE.DoubleSide });
function tag(text, cls = 'ttag') { const d = document.createElement('div'); d.className = cls; d.textContent = text; return new CSS2DObject(d); }

export function initTechnical(ctx) {
  const { scene, camera, controls, renderer, canvas, state, getWorld, layoutGroups } = ctx;
  if (/quest\.html$/.test(location.pathname)) { document.querySelector('#btnTech')?.remove(); return null; }
  const $ = (s) => document.querySelector(s);
  const root = new THREE.Group(); root.name = 'technical'; root.visible = false; scene.add(root);
  const G = {}; for (const s of T.SYSTEMS) { G[s.id] = new THREE.Group(); G[s.id].name = 'tech-' + s.id; root.add(G[s.id]); }
  const extra = { context: new THREE.Group(), conflicts: new THREE.Group(), ceilStack: new THREE.Group(), floorStack: new THREE.Group() };
  for (const g of Object.values(extra)) root.add(g);
  const pickables = [];
  const info = (o, sys, title, desc, more = {}) => { o.userData.tech = { sys, title, desc, ...more }; pickables.push(o); return o; };
  const add = (sys, geo, material, title, desc, more) => { const m = new THREE.Mesh(geo, material); (G[sys] || extra[sys]).add(m); if (title) info(m, sys, title, desc, more); return m; };
  const C = (id) => T.SYS[id].color;

  // ── context: residential flats above + parking below (simplified volumes)
  const ctxG = extra.context;
  const flats = add('context', prism(PERIMETER, H + 0.35, H + 0.35 + 2.9), mat(0xe9e3d6, 0.16), 'Viviendas ocupadas (volumen simplificado)', 'Nivel residencial sobre el club. Toda la propuesta acústica y antivibratoria se orienta a proteger estas viviendas del ruido aéreo, del ruido de impacto, de la vibración estructural y de la transmisión por flancos.', { sysName: 'Contexto' });
  const flatsEdge = new THREE.LineSegments(new THREE.EdgesGeometry(prism(PERIMETER, H + 0.35, H + 0.35 + 2.9)), new THREE.LineBasicMaterial({ color: 0xd8cdb6, transparent: true, opacity: 0.5 })); ctxG.add(flatsEdge);
  const park = add('context', prism(PERIMETER, -3.1, -0.35), mat(0x5a5d63, 0.22), 'Aparcamiento (nivel inferior, volumen simplificado)', 'Nivel de aparcamiento bajo la losa del club. El pavimento deportivo y las bases antivibratorias limitan la transmisión de impactos hacia la estructura.', { sysName: 'Contexto' });
  ctxG.add(new THREE.LineSegments(new THREE.EdgesGeometry(prism(PERIMETER, -3.1, -0.35)), new THREE.LineBasicMaterial({ color: 0x8a8d93, transparent: true, opacity: 0.5 })));
  const lab = (o, text, p, z, cls) => { const t = tag(text, cls); t.position.copy(V(p[0], p[1], z)); o.add(t); return t; };
  lab(ctxG, 'VIVIENDAS OCUPADAS', [16, 20], H + 1.9, 'ttag big');
  lab(ctxG, 'APARCAMIENTO', [16, 20], -1.6, 'ttag big');
  lab(ctxG, '↑ Ruido aéreo', [8, 9], H + 0.8, 'ttag path');
  lab(ctxG, '↑ Ruido de impacto', [20, 32], H + 0.8, 'ttag path');
  lab(ctxG, '↕ Vibración estructural', [26, 22], H + 0.8, 'ttag path');
  lab(ctxG, '↗ Transmisión por flancos', [2, 30], H + 0.8, 'ttag path');
  lab(ctxG, '↓ Impacto hacia la losa', [18, 33], -0.8, 'ttag path');

  // ── PHASE 01 acoustic
  add('acoustic', flat(PERIMETER, H - 0.06), glow(C('acoustic'), 0.22), 'Techo acústico suspendido y aislado', 'Techo multicapa (placas de alta densidad + capa amortiguante + lana mineral en la cámara) colgado con suspensiones antivibratorias, lo más cerca posible del forjado para conservar altura libre. Espesor total a definir por cálculo acústico.');
  const perim = []; for (let i = 0; i < PERIMETER.length; i++) perim.push(bar(PERIMETER[i], PERIMETER[(i + 1) % PERIMETER.length], 0.08, 0.08, H - 0.07));
  add('acoustic', mergeGeometries(perim), mat(C('acoustic')), 'Aislamiento perimetral', 'Junta elástica perimetral entre techo y muros: evita el puente rígido que transmitiría vibración por los flancos.');
  const seals = [[5.4, 13.6], [2.4, 25.5], [9.6, 13.6], [11.6, 13.6], [13.3, 11.2], [24.2, 13.6], [8.6, 11.4], [3.4, 29.6]].map((p) => { const g = new THREE.TorusGeometry(0.27, 0.04, 8, 24); g.rotateY(Math.PI / 2); return at(g, p, CEILING.ducts.zAxis); });
  add('acoustic', mergeGeometries(seals), mat(C('acoustic')), 'Sellado acústico de pasos de instalaciones', 'Sellado elástico y collarines acústicos donde conductos, bandejas y anclajes atraviesan tabiques y techo.');
  const panels = [[[5.2, 33.7], [11.2, 33.7]], [[16.0, 21.55], [28.0, 21.55]], [[11.85, 26.0], [11.85, 30.2]], [[12.3, 35.3], [22.4, 35.3]]].map(([a, b]) => bar(a, b, 0.05, 1.5, 1.65));
  add('acoustic', mergeGeometries(panels), mat(0xb9a07a), 'Paneles absorbentes de pared', 'Paneles fonoabsorbentes en las salas de mayor actividad (funcional, estudio colectivo, peso libre) para reducir la reverberación. Ubicación y superficie a definir.');

  // ── vibration
  const hangPts = T.clubGrid(1.2), hangGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5), hm = new THREE.InstancedMesh(hangGeo, mat(C('vibration')), hangPts.length);
  hangPts.forEach((p, i) => hm.setMatrixAt(i, new THREE.Matrix4().setPosition(V(p[0], p[1], H - 0.16 + 0.02))));
  G.vibration.add(hm); info(hm, 'vibration', 'Suspensiones antivibratorias del techo', 'Cuelgues con elemento elástico en retícula aproximada de 1,2 m. Tipo, frecuencia propia, carga y separación definitivas según cálculo.');
  const anchors = []; for (const r of T.routePoints(RIG.hangerPitch)) for (const sd of [-1, 1]) { const q = [r.p[0] - r.dir[1] * 0.25 * sd, r.p[1] + r.dir[0] * 0.25 * sd]; anchors.push(at(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), q, H - 0.03)); anchors.push(at(new THREE.CylinderGeometry(0.01, 0.01, H - RIG.top, 5), q, (H + RIG.top) / 2)); }
  add('vibration', mergeGeometries(anchors), mat(C('vibration')), 'Anclajes aislados Sky Monkey Quest', 'Cada cuelgue del recorrido (dos cada 1,2 m) se ancla al forjado con un elemento antivibratorio, independiente del techo acústico y sellado en el paso. Cargas dinámicas y capacidad del forjado a verificar.');
  const ahuIso = [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]].map(([dx, dy]) => at(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10), [T.HVAC.ahu.at[0] + dx, T.HVAC.ahu.at[1] + dy], 0.06));
  add('vibration', mergeGeometries(ahuIso), mat(C('vibration')), 'Apoyos antivibratorios de la unidad de ventilación', 'Amortiguadores de muelle o elastómero bajo la unidad de ventilación y conexiones flexibles en los conductos.');
  for (const z of T.FLOOR_ZONES.find((f) => f.id === 'heavy').zones) { const zz = zoneById(z); if (zz) add('vibration', flat(zz.poly, 0.03), glow(C('vibration'), 0.28), 'Suelo flotante / plataformas antivibratorias — ' + zz.name.es.split(/[—(]/)[0].trim(), 'Aislamiento específico bajo las zonas de caída de peso y halterofilia: plataformas y capas elásticas que reducen la transmisión de impactos a la losa. Solución a definir con el estudio de vibraciones.'); }

  // ── leveling (illustrative uneven surface, FFL) + flooring
  const xs = PERIMETER.map((p) => p[0]), ys = PERIMETER.map((p) => p[1]);
  const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
  const EXAG = 8, hfun = (x, y) => 0.025 * Math.sin(x * 0.35) + 0.02 * Math.cos(y * 0.28 + 1.3) + 0.012 * Math.sin((x + y) * 0.9) - 0.004 * (y - 18);
  const pos = [], col = [], step = 0.5, cA = new THREE.Color('#2f6fd6'), cB = new THREE.Color('#e0c23a'), cC = new THREE.Color('#d6452f'), tmp = new THREE.Color();
  const colAt = (v) => { const k = Math.max(0, Math.min(1, (v + 0.07) / 0.14)); return k < 0.5 ? tmp.copy(cA).lerp(cB, k * 2) : tmp.copy(cB).lerp(cC, (k - 0.5) * 2); };
  for (let x = bx0; x < bx1; x += step) for (let y = by0; y < by1; y += step) {
    if (!pointInPolygon([x + step / 2, y + step / 2], PERIMETER)) continue;
    const q = [[x, y], [x + step, y], [x + step, y + step], [x, y + step]].map(([a, b]) => ({ p: V(a, b, 0.05 + hfun(a, b) * EXAG), c: colAt(hfun(a, b)).clone() }));
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i].p.toArray()); col.push(q[i].c.r, q[i].c.g, q[i].c.b); }
  }
  const ug = new THREE.BufferGeometry(); ug.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ug.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ug.computeVertexNormals();
  const uneven = add('leveling', ug, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), 'Estado existente — superficie irregular (esquema ilustrativo)', T.SCHEMATIC + ' Los colores y la escala vertical (exagerada ×8) solo ilustran el concepto de irregularidad; no son cotas reales.');
  uneven.userData.inspect = 'existing';
  lab(G.leveling, 'Esquema ilustrativo · escala vertical ×8 · sin levantamiento', [17, 0.2], 0.4, 'ttag warn');
  const ffl = add('leveling', flat(PERIMETER, 0.36), glow(C('leveling'), 0.22), 'Nivel de suelo acabado propuesto', 'Plano de referencia del suelo terminado. Su cota definitiva depende del levantamiento, de la altura libre disponible, de los umbrales accesibles y de las pendientes de desagüe.');
  ffl.userData.inspect = 'ffl';
  for (const e of T.EMERGENCY.exits) add('leveling', at(new THREE.BoxGeometry(0.6, 0.05, 0.6), e.at, 0.03), mat(C('leveling')), 'Umbral accesible — ' + e.name, 'Transición sin resaltos entre el suelo acabado y el umbral existente. Cota y pendiente a verificar (accesibilidad).');
  for (const p of [[6.6, 3.0], [9.8, 3.0], [2.2, 12.6]]) add('leveling', at(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), p, 0.02), mat(0x3aa0c8), 'Sumidero de zona húmeda', 'Las pendientes hacia los sumideros de duchas se resuelven en la capa de nivelación. Trazado de desagües a verificar.');
  for (const f of T.FLOOR_ZONES) for (const z of f.zones) { const zz = zoneById(z); if (zz) add('flooring', flat(zz.poly, 0.02), glow(f.color, 0.55), f.name + ' — ' + zz.name.es.split(/[—(]/)[0].trim(), T.FLOOR_STACK.find((l) => l.id === (f.id === 'heavy' ? 'f-heavy' : 'f-finish')).desc); }

  // ── exploded build-ups (ceiling above the roof, floor below the slab)
  const stackLayers = {};
  const buildStack = (list, grp, dir) => list.forEach((l, i) => {
    const y = dir > 0 ? H + 0.9 + (list.length - 1 - i) * 0.95 : -0.9 - i * 0.95;
    const m = add(dir > 0 ? 'ceilStack' : 'floorStack', prism(PERIMETER, y, y + Math.max(0.04, l.t)), mat(l.color, 0.85), l.name, l.desc + (l.paths ? ' Vías consideradas: ' + l.paths.join(', ') + '.' : '') + ' Espesor dibujado ilustrativo.');
    m.userData.layer = l.id; stackLayers[l.id] = m;
    const t = tag(l.name, 'ttag layer'); t.position.copy(V(bx1 + 0.6, (by0 + by1) / 2, y + 0.05)); m.add(t);
  });
  buildStack(T.CEILING_STACK, extra.ceilStack, 1); buildStack(T.FLOOR_STACK, extra.floorStack, -1);
  extra.ceilStack.visible = extra.floorStack.visible = false;

  // ── CCTV
  const camObjs = [];
  const camMat = mat(0xf2f4f8), coneMat = new THREE.MeshBasicMaterial({ color: C('cctv'), transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }), edgeMat = new THREE.LineBasicMaterial({ color: C('cctv'), transparent: true, opacity: 0.55 });
  function camBasis(c) { const P = V(...c.pos), Q = V(...c.target); const f = Q.clone().sub(P).normalize(); const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(); const u = new THREE.Vector3().crossVectors(r, f); return { P, f, r, u }; }
  function coneGeo(c) {
    const { P, f, r, u } = camBasis(c), th = Math.tan(THREE.MathUtils.degToRad(c.hfov / 2)), tv = th * 9 / 16, L = c.range;
    const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => P.clone().addScaledVector(f, L).addScaledVector(r, a * th * L).addScaledVector(u, b * tv * L));
    const g = new THREE.BufferGeometry(); const v = []; for (let i = 0; i < 4; i++) v.push(...P.toArray(), ...cs[i].toArray(), ...cs[(i + 1) % 4].toArray());
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
  }
  for (const c of T.CAMERAS) {
    const o = new THREE.Group(); G.cctv.add(o);
    const { P, f } = camBasis(c);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.3), camMat); body.position.copy(P); body.lookAt(P.clone().add(f)); o.add(body);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), glow(0x111111)); lens.rotation.x = Math.PI / 2; lens.position.z = 0.16; body.add(lens);
    info(body, 'cctv', `${c.id} · ${c.name}`, `Cámara fija para operación 24 h. Ángulo horizontal ilustrativo ${c.hfov}°, alcance dibujado ${c.range} m. Cobertura real, resolución y grabación a definir; revisar requisitos de privacidad y protección de datos.`, { cam: c.id });
    const cone = new THREE.Mesh(coneGeo(c), coneMat); o.add(cone); const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cone.geometry), edgeMat); o.add(edges);
    const t = tag(c.id, 'ttag cam'); t.position.copy(P.clone().add(new THREE.Vector3(0, 0.25, 0))); o.add(t);
    camObjs.push({ c, o, body, cone, edges });
  }
  function rebuildCone(id) { const k = camObjs.find((x) => x.c.id === id); k.cone.geometry.dispose(); k.cone.geometry = coneGeo(k.c); k.edges.geometry.dispose(); k.edges.geometry = new THREE.EdgesGeometry(k.cone.geometry); }

  // ── audio
  const audio = {};
  const discGeo = new THREE.CircleGeometry(1, 40); discGeo.rotateX(-Math.PI / 2);
  for (const z of T.AUDIO_ZONES) {
    const grp = new THREE.Group(); G.audio.add(grp);
    let pts = [];
    if (z.zones && !z.wall) pts = T.gridIn(z.zones.map((id) => zoneById(id)?.poly).filter(Boolean), z.spacing).map((p) => ({ p, h: H - 0.12 }));
    if (z.wall) pts = z.wall.map(([x, y, h, a]) => ({ p: [x, y], h, wall: a }));
    if (z.route) pts = T.routePoints(6).map((r) => ({ p: [r.p[0] + r.dir[1] * 0.7, r.p[1] - r.dir[0] * 0.7], h: H - 0.12 }));
    const zc = new THREE.Color(z.color), spk = [];
    for (const s of pts) {
      const m = new THREE.Mesh(s.wall != null ? new THREE.BoxGeometry(0.16, 0.26, 0.18) : new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18), mat(0x1b1b1f, 1, { emissive: zc, emissiveIntensity: 0.35 }));
      m.position.copy(V(s.p[0], s.p[1], s.h)); grp.add(m);
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, H - s.h - 0.05, 6), mat(C('vibration'))); mount.position.copy(V(s.p[0], s.p[1], (H + s.h) / 2)); if (s.wall == null) grp.add(mount);
      info(m, 'audio', `Altavoz ${s.wall != null ? 'de pared' : 'de techo'} · ${z.name}`, `Zona de audio independiente «${z.name}». Montaje desacoplado (soporte elástico) del techo y del forjado; orientado hacia la zona de uso. Modelo, potencia y posición definitivas según estudio electroacústico.`, { audio: z.id });
      const d = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: zc, transparent: true, opacity: 0.2, depthWrite: false })); d.position.copy(V(s.p[0], s.p[1], 0.05)); grp.add(d);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: zc, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide })); grp.add(cone);
      spk.push({ s, d, cone });
    }
    audio[z.id] = { z, grp, spk, on: true, level: z.level };
  }
  function applyAudio(id) {
    const a = audio[id]; a.grp.visible = a.on;
    const k = a.level / 100, r = 1.0 + 2.2 * k;
    for (const { s, d, cone } of a.spk) {
      d.scale.setScalar(r); d.material.opacity = 0.06 + 0.32 * k;
      const hgt = s.h - 0.05; cone.scale.set(r, hgt, r); cone.position.copy(V(s.p[0], s.p[1], hgt / 2 + 0.05)); cone.material.opacity = 0.02 + 0.07 * k; cone.visible = s.wall == null;
    }
  }
  Object.keys(audio).forEach(applyAudio);
  add('audio', at(new THREE.BoxGeometry(0.6, 1.9, 0.6), T.AUDIO_CORE.rack, 0.95), mat(0x26262c, 1, { emissive: new THREE.Color(C('audio')), emissiveIntensity: 0.25 }), 'Gestión central de audio', T.AUDIO_CORE.label + '. Control de volumen independiente por zona y perfil nocturno.');
  const cablePts = [];
  for (const a of Object.values(audio)) { if (!a.spk.length) continue; const c0 = a.spk[0].s.p, r0 = T.AUDIO_CORE.rack, z = 2.6; cablePts.push(V(r0[0], r0[1], z), V(c0[0], r0[1], z), V(c0[0], r0[1], z), V(c0[0], c0[1], z)); }
  const cables = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cablePts), new THREE.LineDashedMaterial({ color: C('audio'), dashSize: 0.25, gapSize: 0.15 })); cables.computeLineDistances(); G.audio.add(cables);
  lab(G.audio, 'Diagrama conceptual de distribución sonora · no es una simulación acústica validada', [14, 36.6], 3.0, 'ttag warn');

  // ── HVAC
  add('hvac', mergeGeometries(T.HVAC.ducts.flatMap((line) => line.slice(1).map((p, i) => tube(line[i], p, T.HVAC.ductR, T.HVAC.ductZ)))), mat(C('hvac'), 0.75, { side: THREE.DoubleSide }), 'Conductos de aire exterior (impulsión)', 'Red de conductos Ø400 de aire exterior filtrado desde el recuperador. Caudales y dimensiones según las necesidades de ventilación a calcular.');
  const diff = []; for (const line of T.HVAC.ducts) for (let i = 0; i < line.length - 1; i++) { const L = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]); for (let s = 1.5; s < L; s += 3) diff.push(at(new THREE.BoxGeometry(0.45, 0.06, 0.45), [line[i][0] + ((line[i + 1][0] - line[i][0]) * s) / L, line[i][1] + ((line[i + 1][1] - line[i][1]) * s) / L], T.HVAC.ductZ - T.HVAC.ductR - 0.03)); }
  add('hvac', mergeGeometries(diff), mat(0xdff6f8), 'Difusores de impulsión', 'Difusores repartidos a lo largo de los conductos. Posición y número a definir por el proyecto de climatización.');
  add('hvac', mergeGeometries(T.HVAC.extract.flatMap((l) => l.slice(1).map((p, i) => tube(l[i], p, 0.1, H - 0.25)))), mat(0x7a9ea2), 'Extracción de zonas húmedas', 'Extracción independiente de vestuarios, duchas y aseos con salida al exterior a definir.');
  add('hvac', at(new THREE.BoxGeometry(...T.HVAC.ahu.size), T.HVAC.ahu.at, 0.12 + T.HVAC.ahu.size[1] / 2), mat(C('hvac')), T.HVAC.ahu.name, 'Recuperador de calor en el cuarto técnico. Tomas de aire exterior y expulsión, nivel sonoro y mantenimiento a resolver en proyecto.');
  add('hvac', mergeGeometries(T.HVAC.ac.map((p) => at(new THREE.BoxGeometry(0.85, 0.22, 0.85), p, H - 0.2))), mat(0x9fe3e8), 'Unidades interiores de climatización', 'Unidades interiores tipo cassette o conductos. Potencia, sistema y ubicación de las unidades exteriores a definir (impacto acústico en el entorno residencial).');

  // ── electrical
  add('electrical', at(new THREE.BoxGeometry(1.0, 2.0, 0.35), T.ELECTRICAL.main.at, 1.0), mat(C('electrical')), T.ELECTRICAL.main.name, 'Acometida y cuadro general. Potencia y protecciones según proyecto eléctrico.');
  for (const s of T.ELECTRICAL.sub) add('electrical', at(new THREE.BoxGeometry(0.6, 0.9, 0.2), s.at, 1.5), mat(C('electrical')), s.name, 'Subcuadro de zona: alumbrado, tomas, equipos de cardio y climatización.');
  add('electrical', mergeGeometries(T.ELECTRICAL.trays.flatMap((l) => l.slice(1).map((p, i) => bar(l[i], p, 0.3, 0.07, T.ELECTRICAL.trayZ)))), mat(C('electrical'), 0.85), 'Bandejas portacables', 'Recorridos principales por las circulaciones, soportados de forma independiente del techo acústico.');

  // ── lighting
  add('lighting', mergeGeometries(ledRuns(LAY.zones).map((r) => bar(r.a, r.b, 0.06, 0.04, CEILING.ledRunZ))), glow(C('lighting')), 'Iluminación arquitectónica lineal', 'Líneas LED suspendidas por zonas, coordinadas con el Sky Monkey Quest y los conductos. Escenas día / tarde / rendimiento.');
  const emg = []; for (const r of LAY.routes.filter(Boolean)) { const xs2 = r.poly.map((p) => p[0]), ys2 = r.poly.map((p) => p[1]); const x0 = Math.min(...xs2), x1 = Math.max(...xs2), y0 = Math.min(...ys2), y1 = Math.max(...ys2), hz = x1 - x0 >= y1 - y0, L = hz ? x1 - x0 : y1 - y0; for (let s = 0.8; s < L; s += T.EMERGENCY.spacing) emg.push(at(new THREE.BoxGeometry(0.3, 0.06, 0.12), hz ? [x0 + s, (y0 + y1) / 2] : [(x0 + x1) / 2, y0 + s], H - 0.25)); }
  add('lighting', mergeGeometries(emg), glow(0x3ddc84), 'Alumbrado de emergencia', 'Luminarias autónomas a lo largo de los recorridos de evacuación. Número, autonomía y niveles según normativa a verificar.');
  for (const e of T.EMERGENCY.exits) add('lighting', at(new THREE.BoxGeometry(0.5, 0.2, 0.05), e.at, 2.35), glow(0x3ddc84), 'Señal de salida — ' + e.name, 'Señalización luminosa de evacuación.');

  // ── fire
  add('fire', mergeGeometries(T.clubGrid(T.FIRE.detectorSpacing).map((p) => at(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 14), p, H - 0.08))), mat(0xf4f4f4, 1, { emissive: new THREE.Color(C('fire')), emissiveIntensity: 0.5 }), 'Detectores automáticos', 'Detección automática en todo el local, coordinada con el rig, los conductos y el techo acústico. Tipo y distribución según normativa a verificar.');
  add('fire', mergeGeometries(T.FIRE.callPoints.map((p) => at(new THREE.BoxGeometry(0.12, 0.12, 0.06), p, 1.4))), mat(C('fire')), 'Pulsadores de alarma', 'Junto a salidas y recorridos de evacuación.');
  add('fire', mergeGeometries(T.FIRE.sounders.map((p) => at(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 14), p, 2.45))), mat(C('fire')), 'Sirenas de alarma', 'Avisadores acústicos y luminosos. Niveles adaptados a la zona y al entorno residencial.');
  add('fire', mergeGeometries(T.FIRE.extinguishers.map((p) => at(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 12), p, 0.45))), mat(C('fire')), 'Extintores', 'Extintores portátiles junto a salidas y cuartos técnicos.');
  add('fire', at(new THREE.BoxGeometry(0.5, 0.6, 0.15), T.FIRE.panel.at, 1.5), mat(C('fire')), T.FIRE.panel.name, 'Central de incendios visible desde recepción, conectada a sirenas, detectores y control de accesos para liberar salidas.');

  // ── access control
  for (const a of T.ACCESS) {
    const geo = a.kind === 'turnstile' ? new THREE.BoxGeometry(1.2, 1.0, 1.4) : a.kind === 'locker' ? new THREE.BoxGeometry(0.6, 0.3, 0.6) : new THREE.BoxGeometry(0.14, 0.2, 0.06);
    add('access', at(geo, a.at, a.kind === 'turnstile' ? 0.5 : a.kind === 'locker' ? 2.0 : 1.3), mat(C('access'), a.kind === 'turnstile' ? 0.55 : 1), a.name, a.kind === 'exit' ? 'Salida de evacuación siempre libre desde el interior; contacto supervisado y alarma de apertura para la operación 24 h.' : 'Acceso digital mediante app / QR. Registro y protección de datos a revisar.');
  }

  // ── data
  add('data', at(new THREE.BoxGeometry(0.6, 2.0, 0.8), T.DATA.rack.at, 1.0), mat(0x2a2a33, 1, { emissive: new THREE.Color(C('data')), emissiveIntensity: 0.2 }), T.DATA.rack.name, 'Comunicaciones, grabación CCTV y control de accesos. Alimentación ininterrumpida a valorar.');
  const bb = []; for (const l of T.DATA.backbone) for (let i = 0; i < l.length - 1; i++) bb.push(bar(l[i], l[i + 1], 0.12, 0.05, T.DATA.z));
  add('data', mergeGeometries(bb), mat(C('data'), 0.9), 'Red troncal de datos', 'Cableado estructurado hacia recepción, cámaras (PoE), lectores, altavoces en red y puntos WiFi.');
  add('data', mergeGeometries(T.clubGrid(T.DATA.apSpacing).map((p) => at(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 18), p, H - 0.1))), mat(0xffffff, 1, { emissive: new THREE.Color(0x8888ff), emissiveIntensity: 0.3 }), 'Puntos de acceso WiFi', 'Cobertura WiFi para socios y equipos conectados. Número y ubicación según estudio de cobertura.');

  // ── conflicts
  for (const k of T.conflicts(LAY)) {
    const col2 = k.status === 'coordinado' ? 0x3ddc84 : 0xff9f1a;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), glow(col2)); m.position.copy(V(k.at[0], k.at[1], k.h)); extra.conflicts.add(m);
    info(m, 'conflicts', k.name, k.desc, { status: k.status, sysList: k.systems });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 30), glow(col2, 0.7)); ring.rotation.x = Math.PI / 2; ring.position.copy(m.position); extra.conflicts.add(ring);
  }

  // ═══ state, UI
  const S = { open: false, view: 'tech', layers: new Set(T.SYSTEMS.map((s) => s.id)), alpha: 0.35, isolate: false, explode: false, section: false, cutY: 18, inspect: new Set(T.FLOOR_INSPECT.map((f) => f.id)), cam: null, cctv: null, savedCam: null, savedLabels: null, conflicts: true };
  const matCache = new Map();
  const hiddenWorld = [];
  function archMeshes(fn) {
    const w = getWorld(); if (!w) return;
    w.root.traverse((o) => { if (o.isMesh && o.material && !o.isReflector && !(o.material.isShaderMaterial)) fn(o); });
  }
  function setArchAlpha(a) {
    archMeshes((o) => {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!matCache.has(m)) matCache.set(m, { t: m.transparent, o: m.opacity, d: m.depthWrite });
        const c = matCache.get(m);
        if (a >= 0.999) { m.transparent = c.t; m.opacity = c.o; m.depthWrite = c.d; } else { m.transparent = true; m.opacity = c.o * a; m.depthWrite = false; }
        m.needsUpdate = true;
      }
    });
  }
  function restoreArch() { for (const [m, c] of matCache) { m.transparent = c.t; m.opacity = c.o; m.depthWrite = c.d; m.needsUpdate = true; } matCache.clear(); }
  function setWorldHidden(floor, upper) {
    const w = getWorld(); if (!w) return;
    while (hiddenWorld.length) { const [o, v] = hiddenWorld.pop(); o.visible = v; }
    const list = [];
    if (floor) list.push(w.groups.floorBase, ...Object.values(layoutGroups()).map((d) => d.floors));
    if (upper) list.push(w.groups.above, w.groups.ceiling);
    for (const o of list) if (o) { hiddenWorld.push([o, o.visible]); o.visible = false; }
  }

  // camera tween
  let tw = null;
  function tweenTo(p, t, dur = 1100) { tw = { t0: performance.now(), dur, fp: camera.position.clone(), tp: p, ft: controls.target.clone(), tt: t }; }
  function tick() {
    if (tw) { const k = Math.min(1, (performance.now() - tw.t0) / tw.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; camera.position.lerpVectors(tw.fp, tw.tp, e); controls.target.lerpVectors(tw.ft, tw.tt, e); if (k >= 1) tw = null; }
    if (S.cctv) { const k = camObjs.find((x) => x.c.id === S.cctv); const { P } = camBasis(k.c); camera.position.copy(P); controls.target.copy(V(...k.c.target)); camera.lookAt(controls.target); $('#cctvTime').textContent = new Date().toLocaleString('es-ES'); }
    if (S.open && extra.conflicts.visible) { const s = 1 + Math.sin(performance.now() / 260) * 0.15; extra.conflicts.children.forEach((m, i) => { if (i % 2) m.scale.setScalar(s); }); }
    if (S.open) requestAnimationFrame(tick);
  }
  const VIEWS = {
    overview: () => tweenTo(new THREE.Vector3(30, 26, 30), new THREE.Vector3(0, 0.5, 0)),
    explode: () => tweenTo(new THREE.Vector3(62, 7, 46), new THREE.Vector3(6, 1.2, 0)),
    section: () => { const z = -(S.cutY - 18.5); tweenTo(new THREE.Vector3(6, 4.5, z - 20), new THREE.Vector3(0, 1.2, z)); },
  };

  // section clipping
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  function applySection() { clip.constant = S.cutY - 18.5; renderer.clippingPlanes = S.section ? [clip] : []; }

  // ── apply everything
  function apply() {
    const tech = S.view !== 'arch';
    root.visible = S.open;
    const EXPL = ['acoustic', 'vibration', 'leveling', 'flooring'];
    for (const s of T.SYSTEMS) G[s.id].visible = tech && S.layers.has(s.id) && (!S.explode || EXPL.includes(s.id));
    extra.context.visible = tech && !S.explode && (S.layers.has('acoustic') || S.layers.has('vibration') || S.section);
    extra.conflicts.visible = tech && S.conflicts;
    extra.ceilStack.visible = tech && S.explode && (S.layers.has('acoustic') || S.layers.has('vibration'));
    const insp = tech && (S.layers.has('leveling') || S.layers.has('flooring'));
    extra.floorStack.visible = tech && S.explode && insp;
    for (const l of T.FLOOR_STACK) { const want = T.FLOOR_INSPECT.some((f) => S.inspect.has(f.id) && f.layers.includes(l.id)); stackLayers[l.id].visible = want; }
    uneven.visible = S.inspect.has('existing'); ffl.visible = S.inspect.has('ffl');
    flats.visible = flatsEdge.visible = park.visible = !S.explode; extra.conflicts.visible = extra.conflicts.visible && !S.explode;
    setWorldHidden(S.open && tech && S.layers.has('leveling'), S.open && tech && S.explode);
    setArchAlpha(!S.open ? 1 : tech ? S.alpha : 1);
    applySection();
    renderPanel();
  }

  // ── panel markup
  const panel = document.createElement('aside'); panel.id = 'techPanel'; panel.className = 'glass hidden'; document.querySelector('#app').appendChild(panel);
  const tip = document.createElement('div'); tip.id = 'techTip'; tip.className = 'hidden'; document.querySelector('#app').appendChild(tip);
  const hud = document.createElement('div'); hud.id = 'cctvHud'; hud.className = 'hidden'; hud.innerHTML = '<div class="ctl"><b id="cctvId"></b> <span id="cctvName"></span></div><div class="ctr"><i></i> REC · <span id="cctvTime"></span></div><div class="cbl">Vista simulada de CCTV · ilustrativa</div><div class="cbr"><label>Ángulo <input type="range" id="cctvFov" min="40" max="110" step="1"> <em id="cctvFovV"></em></label><button class="chip" id="cctvExit">Salir de la cámara</button></div>';
  document.querySelector('#app').appendChild(hud);
  const sec = document.createElement('div'); sec.id = 'techSection'; sec.className = 'glass hidden'; document.querySelector('#app').appendChild(sec);

  function stackSvg(list, title) {
    const W = 360, y0 = 26; let y = y0; const rows = list.map((l) => { const h = Math.max(14, Math.min(46, l.t * 260)); const r = `<g class="ly" data-l="${l.id}"><rect x="8" y="${y}" width="120" height="${h}" fill="${l.color}"/><text x="138" y="${y + h / 2 + 4}">${esc(l.name)}</text></g>`; y += h + 3; return r; });
    return `<svg viewBox="0 0 ${W} ${y + 8}" width="100%"><text class="st" x="8" y="16">${title}</text>${rows.join('')}</svg>`;
  }
  sec.innerHTML = `<div class="hd"><b>Sección constructiva interactiva</b><button class="chip" id="secClose">×</button></div>
    <div class="cols"><div>${stackSvg(T.CEILING_STACK, 'TECHO ACÚSTICO (bajo viviendas)')}</div><div>${stackSvg(T.FLOOR_STACK, 'SUELO (sobre aparcamiento)')}</div></div>
    <p class="fine">Espesores dibujados ilustrativos, no a escala. Composición, espesores y prestaciones a definir por cálculo acústico y estructural.</p>`;
  sec.querySelector('#secClose').onclick = () => sec.classList.add('hidden');
  sec.querySelectorAll('.ly').forEach((g) => (g.onclick = () => { const id = g.dataset.l; sec.querySelectorAll('.ly').forEach((x) => x.classList.toggle('on', x === g)); if (!S.explode) { S.explode = true; apply(); VIEWS.explode(); } showInfo(stackLayers[id]); flash(stackLayers[id]); }));

  function flash(m) { if (!m) return; const mm = m.material; const o = mm.opacity; let n = 0; const iv = setInterval(() => { mm.opacity = n % 2 ? o : 1; if (++n > 5) { clearInterval(iv); mm.opacity = o; } }, 160); }

  function renderPanel() {
    const sw = (c) => `<i style="background:${c}"></i>`;
    const sysRow = (s) => `<div class="sys${S.layers.has(s.id) ? ' on' : ''}" data-s="${s.id}"><label>${sw(s.color)}<input type="checkbox" ${S.layers.has(s.id) ? 'checked' : ''}><span>${s.name}</span></label><button class="mini" data-i="${s.id}" title="Información">i</button></div>${S.layers.has(s.id) ? sub(s.id) : ''}`;
    panel.innerHTML = `<div class="thead"><div><b>MODO TÉCNICO</b><small>Gemelo digital técnico · propuesta preliminar 3DNA.ES</small></div><button class="chip" id="techExit">Salir</button></div>
      <section><h4>Vista</h4><div class="seg wrap" id="techViews">
        <button data-v="arch" class="${S.view === 'arch' ? 'on' : ''}">Vista arquitectónica</button><button data-v="tech" class="${S.view === 'tech' && !S.explode && !S.section ? 'on' : ''}">Vista técnica</button>
        <button data-v="explode" class="${S.explode ? 'on' : ''}">Vista explosionada</button><button data-v="section" class="${S.section ? 'on' : ''}">Vista en sección</button></div>
        ${S.section ? `<label class="slider"><span>Plano de corte (Y ${S.cutY.toFixed(1)} m)</span><input type="range" id="techCut" min="3" max="34" step="0.5" value="${S.cutY}"></label>` : ''}
        <label class="slider"><span>Transparencia de arquitectura</span><input type="range" id="techAlpha" min="0.05" max="1" step="0.05" value="${S.alpha}"></label>
        <div class="btns"><button class="chip" id="techAll">Mostrar todas las instalaciones</button><button class="chip" id="techNone">Ocultar todas las instalaciones</button>
        <button class="chip${S.isolate ? ' act' : ''}" id="techIso">Aislar sistema</button><button class="chip" id="techReset">Restablecer vista</button><button class="chip" id="techSec">Sección constructiva</button></div>
        ${S.isolate ? '<p class="hint">Pulsa un sistema para verlo solo.</p>' : ''}</section>
      <section><h4>Sistemas técnicos</h4><div class="syslist">${T.SYSTEMS.map(sysRow).join('')}
        <div class="sys${S.conflicts ? ' on' : ''}" data-s="conflicts"><label>${sw('#ff9f1a')}<input type="checkbox" ${S.conflicts ? 'checked' : ''}><span>Interferencias entre sistemas</span></label></div></div></section>
      <section><h4>Leyenda</h4><div class="legend">${T.SYSTEMS.map((s) => `<span>${sw(s.color)}${s.name}</span>`).join('')}<span>${sw('#3ddc84')}Interferencia coordinada / emergencia</span><span>${sw('#ff9f1a')}Interferencia a coordinar</span></div></section>
      <section><details><summary>Requiere verificación profesional</summary><ul class="ver">${T.VERIFY.map((v) => `<li>${v}</li>`).join('')}</ul></details><p class="fine">${T.DISCLAIMER}</p></section>`;
    wire();
  }
  function sub(id) {
    if (id === 'leveling') return `<div class="subp"><small>Modo de inspección del suelo</small>${T.FLOOR_INSPECT.map((f) => `<label class="tog"><input type="checkbox" data-insp="${f.id}" ${S.inspect.has(f.id) ? 'checked' : ''}><span>${f.name}</span></label>`).join('')}<small class="warn">${T.SCHEMATIC}</small></div>`;
    if (id === 'cctv') return `<div class="subp"><small>Cámaras (pulsa para seleccionar)</small><div class="camlist">${T.CAMERAS.map((c) => `<button data-cam="${c.id}" class="${S.cam === c.id ? 'on' : ''}" title="${esc(c.name)}">${c.id.slice(4)}</button>`).join('')}</div>
      ${S.cam ? (() => { const c = T.CAMERAS.find((x) => x.id === S.cam); return `<div class="camsel"><b>${c.id}</b> ${esc(c.name)}<label class="slider"><span>Ángulo de visión ${c.hfov}°</span><input type="range" id="camFov" min="40" max="110" step="1" value="${c.hfov}"></label><button class="chip act" id="camView">Ver cámara</button></div>`; })() : ''}
      <small class="warn">Sin cámaras en vestuarios, duchas ni aseos. Revisión de privacidad y requisitos legales pendiente.</small></div>`;
    if (id === 'audio') return `<div class="subp"><small>Zonas de audio · volumen por zona</small>${Object.values(audio).map((a) => `<div class="az"><label class="tog"><input type="checkbox" data-az="${a.z.id}" ${a.on ? 'checked' : ''}><i style="background:${a.z.color}"></i><span>${a.z.name}</span></label><input type="range" min="0" max="100" value="${a.level}" data-vol="${a.z.id}"></div>`).join('')}
      <details><summary>Gestión nocturna del sonido</summary><ul class="ver">${T.NIGHT_MODE.map((n) => `<li>${n}</li>`).join('')}</ul></details><small class="warn">Diagrama conceptual de distribución sonora, no una simulación acústica validada.</small></div>`;
    if (id === 'acoustic') return '<div class="subp"><small>Techo multicapa, viviendas encima y aparcamiento debajo. Abre la sección constructiva para inspeccionar cada capa.</small></div>';
    return '';
  }
  function wire() {
    panel.querySelector('#techExit').onclick = () => close();
    panel.querySelectorAll('#techViews button').forEach((b) => (b.onclick = () => setViewMode(b.dataset.v)));
    const cut = panel.querySelector('#techCut'); if (cut) cut.oninput = (e) => { S.cutY = +e.target.value; applySection(); e.target.previousElementSibling.textContent = `Plano de corte (Y ${S.cutY.toFixed(1)} m)`; };
    panel.querySelector('#techAlpha').oninput = (e) => { S.alpha = +e.target.value; setArchAlpha(S.view === 'arch' ? 1 : S.alpha); };
    panel.querySelector('#techAll').onclick = () => { S.layers = new Set(T.SYSTEMS.map((s) => s.id)); S.isolate = false; if (S.view === 'arch') S.view = 'tech'; apply(); };
    panel.querySelector('#techNone').onclick = () => { S.layers.clear(); apply(); };
    panel.querySelector('#techIso').onclick = () => { S.isolate = !S.isolate; renderPanel(); };
    panel.querySelector('#techReset').onclick = () => reset();
    panel.querySelector('#techSec').onclick = () => sec.classList.toggle('hidden');
    panel.querySelectorAll('.sys').forEach((row) => {
      const id = row.dataset.s;
      row.querySelector('input').onchange = (e) => {
        if (id === 'conflicts') { S.conflicts = e.target.checked; return apply(); }
        if (S.isolate) { S.layers = new Set([id]); S.isolate = false; } else if (e.target.checked) S.layers.add(id); else S.layers.delete(id);
        if (S.view === 'arch') S.view = 'tech';
        apply();
        if (id === 'leveling' && S.layers.has('leveling')) tweenTo(new THREE.Vector3(26, 16, 26), new THREE.Vector3(0, 0, 0));
      };
      const ib = row.querySelector('[data-i]'); if (ib) ib.onclick = () => { const s = T.SYS[id]; showInfoRaw(s.name, s.desc, 'Sistema técnico', s.color); };
    });
    panel.querySelectorAll('[data-insp]').forEach((c) => (c.onchange = (e) => { if (e.target.checked) S.inspect.add(c.dataset.insp); else S.inspect.delete(c.dataset.insp); apply(); }));
    panel.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = () => selectCam(b.dataset.cam)));
    const fov = panel.querySelector('#camFov'); if (fov) fov.oninput = (e) => { const c = T.CAMERAS.find((x) => x.id === S.cam); c.hfov = +e.target.value; e.target.previousElementSibling.textContent = `Ángulo de visión ${c.hfov}°`; rebuildCone(c.id); };
    const cv = panel.querySelector('#camView'); if (cv) cv.onclick = () => enterCam(S.cam);
    panel.querySelectorAll('[data-az]').forEach((c) => (c.onchange = (e) => { audio[c.dataset.az].on = e.target.checked; applyAudio(c.dataset.az); }));
    panel.querySelectorAll('[data-vol]').forEach((r) => (r.oninput = (e) => { audio[r.dataset.vol].level = +e.target.value; applyAudio(r.dataset.vol); }));
  }
  function setViewMode(v) {
    if (v === 'arch') { S.view = 'arch'; S.explode = S.section = false; apply(); return VIEWS.overview(); }
    S.view = 'tech';
    if (v === 'tech') { S.explode = S.section = false; apply(); return VIEWS.overview(); }
    if (v === 'explode') { S.explode = !S.explode; S.section = false; apply(); return S.explode ? VIEWS.explode() : VIEWS.overview(); }
    if (v === 'section') { S.section = !S.section; S.explode = false; apply(); return S.section ? VIEWS.section() : VIEWS.overview(); }
  }
  function selectCam(id) { S.cam = id; if (!S.layers.has('cctv')) S.layers.add('cctv'); apply(); const c = T.CAMERAS.find((x) => x.id === id); const k = camObjs.find((x) => x.c.id === id); showInfo(k.body); const P = V(...c.pos); tweenTo(P.clone().add(new THREE.Vector3(5, 6, 5)), V(c.target[0], c.target[1], 0.5)); camObjs.forEach((x) => { x.cone.material = x.c.id === id ? selCone : coneMat; }); }
  const selCone = coneMat.clone(); selCone.opacity = 0.3;
  function enterCam(id) {
    const c = T.CAMERAS.find((x) => x.id === id); if (!c) return;
    S.savedCam = { p: camera.position.clone(), t: controls.target.clone(), fov: camera.fov };
    S.cctv = id; controls.enabled = false; tw = null;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(c.hfov / 2)) / Math.max(0.5, camera.aspect))); camera.updateProjectionMatrix();
    root.visible = false; setWorldHidden(false, false); renderer.clippingPlanes = [];
    setArchAlpha(1);
    document.body.classList.add('cctv-on'); hud.classList.remove('hidden');
    $('#cctvId').textContent = c.id; $('#cctvName').textContent = c.name; const f = $('#cctvFov'); f.value = c.hfov; $('#cctvFovV').textContent = c.hfov + '°';
    f.oninput = (e) => { c.hfov = +e.target.value; $('#cctvFovV').textContent = c.hfov + '°'; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(c.hfov / 2)) / Math.max(0.5, camera.aspect))); camera.updateProjectionMatrix(); rebuildCone(c.id); };
  }
  function exitCam() {
    if (!S.cctv) return; S.cctv = null; controls.enabled = true; hud.classList.add('hidden'); document.body.classList.remove('cctv-on');
    if (S.savedCam) { camera.fov = S.savedCam.fov; camera.updateProjectionMatrix(); camera.position.copy(S.savedCam.p); controls.target.copy(S.savedCam.t); }
    apply();
  }
  hud.querySelector('#cctvExit').onclick = exitCam;

  // ── info / tooltip / picking
  function showInfoRaw(title, desc, cat, color, extraHtml = '') {
    $('#infoBody').innerHTML = `<div class="cat" style="color:${color || 'var(--acc)'}">${esc(cat)}</div><h3>${esc(title)}</h3><p class="tdesc">${esc(desc)}</p>${extraHtml}<div class="note">${NOTE}</div>`;
    $('#info').classList.remove('collapsed'); document.body.classList.remove('hide-right');
  }
  function showInfo(o) {
    const d = o?.userData.tech; if (!d) return;
    const sys = T.SYS[d.sys], cat = sys ? sys.name : d.sys === 'conflicts' ? 'Interferencia entre sistemas' : d.sysName || 'Sección constructiva';
    let ex = '';
    if (d.status) ex += `<p class="tstat"><b>Estado:</b> ${esc(d.status)} · <b>Sistemas:</b> ${d.sysList.map((s) => T.SYS[s].name).join(', ')}</p>`;
    if (d.cam) ex += `<div class="row"><button class="chip" id="tiCam">Ver cámara</button></div>`;
    showInfoRaw(d.title, d.desc, cat, sys?.color || (d.status === 'coordinado' ? '#3ddc84' : '#ff9f1a'), ex);
    const b = $('#tiCam'); if (b) b.onclick = () => { S.cam = d.cam; enterCam(d.cam); };
  }
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const vis = pickables.filter((o) => { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; });
    const hits = ray.intersectObjects(vis, false);
    return hits.find((h) => !S.section || h.point.z >= -clip.constant - 0.01)?.object || null;
  }
  let down = null, lastMove = 0;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!S.open || S.cctv || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const o = pick(e); if (!o) return;
    if (o.userData.tech.cam) selectCam(o.userData.tech.cam);
    showInfo(o); if (o.userData.layer) flash(o);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!S.open || S.cctv || e.buttons) { tip.classList.add('hidden'); return; }
    const now = performance.now(); if (now - lastMove < 60) return; lastMove = now;
    const o = pick(e); if (!o) { tip.classList.add('hidden'); canvas.style.cursor = ''; return; }
    const d = o.userData.tech; tip.innerHTML = `<i style="background:${T.SYS[d.sys]?.color || '#ff9f1a'}"></i>${esc(d.title)}`; tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 12 + 'px'; tip.classList.remove('hidden'); canvas.style.cursor = 'pointer';
  });
  canvas.addEventListener('pointerleave', () => tip.classList.add('hidden'));
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && S.cctv) exitCam(); });

  // ── open / close
  function open(what = 'all') {
    if (!getWorld()) return;
    if (state.view !== 'orbit') ctx.setView('orbit');
    S.savedLayout = { mode: state.mode, layout: state.layout };
    if (state.mode !== 'proposed' || state.layout !== 'B') { state.mode = 'proposed'; state.layout = 'B'; ctx.applyState(); }
    S.open = true; state.tech = true;
    S.savedLabels = state.labels; if (state.labels) { state.labels = false; ctx.applyState(); }
    S.view = 'tech'; S.explode = S.section = false;
    if (what && what !== 'all' && T.SYS[what]) S.layers = new Set([what]); else S.layers = new Set(T.SYSTEMS.map((s) => s.id));
    document.body.classList.add('techmode'); panel.classList.remove('hidden'); $('#btnTech')?.classList.add('on');
    apply(); VIEWS.overview(); requestAnimationFrame(tick);
    showInfoRaw('Infraestructura técnica e instalaciones', 'Diseñado para funcionar. Preparado para convivir. Selecciona sistemas en el panel izquierdo y pulsa cualquier componente para ver su descripción.', 'MODO TÉCNICO', '#94805A');
  }
  function close() {
    exitCam(); S.open = false; state.tech = false; S.section = false; renderer.clippingPlanes = [];
    restoreArch(); setWorldHidden(false, false); root.visible = false; sec.classList.add('hidden'); tip.classList.add('hidden');
    document.body.classList.remove('techmode'); panel.classList.add('hidden'); $('#btnTech')?.classList.remove('on');
    if (S.savedLabels) state.labels = true;
    if (S.savedLayout) { state.mode = S.savedLayout.mode; state.layout = S.savedLayout.layout; }
    $('#infoBody').innerHTML = ''; ctx.applyState();
  }
  function reset() { exitCam(); S.layers = new Set(T.SYSTEMS.map((s) => s.id)); S.view = 'tech'; S.explode = S.section = false; S.alpha = 0.35; S.isolate = false; S.cam = null; S.inspect = new Set(T.FLOOR_INSPECT.map((f) => f.id)); for (const a of Object.values(audio)) { a.on = true; a.level = a.z.level; applyAudio(a.z.id); } apply(); VIEWS.overview(); }
  $('#btnTech')?.addEventListener('click', () => (S.open ? close() : open('all')));
  return { open, close, isOpen: () => S.open, state: S };
}
