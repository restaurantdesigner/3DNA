// MAXI X · SANTA BÁRBARA — interactive architectural digital twin (Three.js r170). 3DNA.ES
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { PERIMETER, EXCLUDED, STORAGE, COLUMNS, OPENINGS, BAYS, STREETS, GROSS_AREA, DEFAULT_CEILING_HEIGHT } from '../data/site.js?v=mxji8k5q';
import { LAYOUTS, SELECTED, SCORES, CRITERIA, weightedScore } from '../data/layouts.js?v=mxji8k5q';
import { archFor, archKey } from '../data/architecture.js?v=mxji8k5q';
import { CATEGORY_META } from '../data/equipment.js?v=mxji8k5q';
import { spec, footprint } from '../data/spec.js?v=mxji8k5q';
import { area, centroid, pointInPolygon, rectPoly, distPointSeg } from '../data/geom.js?v=mxji8k5q';
import { ZONE_COLORS } from '../plan/svgplan.js?v=mxji8k5q';
import { initMaterials, MAT, batchStatic } from './models.js?v=mxji8k5q';
import { buildWorld, V, CX, CY } from './building.js?v=mxji8k5q';
import { SHOTS, DURATION, poseAt } from './tour.js?v=mxji8k5q';
import { CONCEPTS, DEFAULT_CONCEPT } from '../data/brand.js?v=mxji8k5q';
import { Heartbeat } from './heartbeat.js?v=mxji8k5q';
import { applyInteriorTheme } from './theme.js?v=mxji8k5q';
import { initTechnical } from './technical.js?v=mxji8k5q';

// ── i18n
const UI = {
  en: { brand: 'Brand concept', panel: 'Controls', condition: 'Condition', existing: 'Existing parking', proposed: 'Proposed club', layout: 'Layout alternative', view: 'View', orbit: '3D orbit', top: 'Top plan', fps: 'First person', tour: 'Cinematic tour', lighting: 'Lighting scenario', day: 'Day', evening: 'Evening', performance: 'Performance', display: 'Display', walls: 'Walls', ceiling: 'Ceiling', labels: 'Labels', above: 'Building above (indicative)', explode: 'Exploded view', height: 'Ceiling height', assumed: 'assumed', zones: 'Zones', exit: 'Exit',
    overview: 'Project overview', gross: 'Gross area', units: 'Equipment units', zonesN: 'Zones', exits: 'Exits', mix: 'Equipment mix', tipSel: 'Click any machine or zone to inspect it. Drag to orbit · scroll to zoom · right-drag to pan.',
    dims: 'Footprint', height2: 'Height', clr: 'Clearance (front / back / side)', zone: 'Zone', price: 'Indicative list price', priceNote: 'excl. IVA · supplier tariff median — not a quotation', assumedPrice: 'planning allowance (assumed)', focus: 'Focus', close: 'Close', area: 'Area', items: 'Items in zone',
    fpsDesk: '<b>Click</b> to look around · <b>WASD / arrows</b> move · <b>Shift</b> run · <b>M</b> music · <b>Esc</b> release', fpsTouch: 'Drag to look · joystick to walk', score: 'Weighted score', existingInfo: 'Existing condition: 22 parking bays, two pedestrian exits to C/ Acera de Canasteros and a vehicle access on C/ Santa Bárbara, reconstructed from drawing 00.1 at 1:150.', columnsProt: 'Structural columns (protected)', selected: 'Selected solution',
  },
  es: { brand: 'Concepto de marca', panel: 'Controles', condition: 'Estado', existing: 'Parking actual', proposed: 'Club propuesto', layout: 'Alternativa de distribución', view: 'Vista', orbit: 'Órbita 3D', top: 'Planta', fps: 'Primera persona', tour: 'Recorrido cinematográfico', lighting: 'Escenario de iluminación', day: 'Día', evening: 'Tarde', performance: 'Rendimiento', display: 'Visualización', walls: 'Muros', ceiling: 'Techo', labels: 'Etiquetas', above: 'Edificio superior (indicativo)', explode: 'Vista explosionada', height: 'Altura libre', assumed: 'supuesta', zones: 'Zonas', exit: 'Salir',
    overview: 'Resumen del proyecto', gross: 'Superficie bruta', units: 'Unidades de equipamiento', zonesN: 'Zonas', exits: 'Salidas', mix: 'Mezcla de equipamiento', tipSel: 'Pulsa una máquina o zona para inspeccionarla. Arrastra para orbitar · rueda para zoom · botón derecho para desplazar.',
    dims: 'Huella', height2: 'Altura', clr: 'Espacio libre (frontal / posterior / lateral)', zone: 'Zona', price: 'Precio de tarifa indicativo', priceNote: 'sin IVA · mediana de tarifa de proveedor — no es un presupuesto', assumedPrice: 'partida de planificación (supuesta)', focus: 'Enfocar', close: 'Cerrar', area: 'Superficie', items: 'Elementos en la zona',
    fpsDesk: '<b>Clic</b> para mirar · <b>WASD / flechas</b> mover · <b>Mayús</b> correr · <b>M</b> música · <b>Esc</b> salir', fpsTouch: 'Arrastra para mirar · joystick para caminar', score: 'Puntuación ponderada', existingInfo: 'Estado actual: 22 plazas, dos salidas peatonales a C/ Acera de Canasteros y acceso de vehículos por C/ Santa Bárbara, reconstruido del plano 00.1 a E 1:150.', columnsProt: 'Pilares estructurales (protegidos)', selected: 'Solución seleccionada',
  },
};
const params = new URLSearchParams(location.search);
const state = {
  lang: params.get('lang') === 'en' || (!params.get('lang') && sessionStorage.getItem('sbfc-lang') === 'en') ? 'en' : 'es', /* Spanish first */ mode: params.get('mode') === 'existing' ? 'existing' : 'proposed', layout: LAYOUTS[params.get('layout')] ? params.get('layout') : SELECTED,
  concept: CONCEPTS[params.get('concept')] ? params.get('concept') : DEFAULT_CONCEPT,
  view: 'orbit', lighting: ['day', 'evening', 'performance'].includes(params.get('lighting')) ? params.get('lighting') : 'evening',
  walls: true, ceiling: false, labels: !matchMedia('(max-width: 900px)').matches, above: false, explode: 0, H: DEFAULT_CEILING_HEIGHT, zone: null, selected: null,
};
let lightChosen = params.has('lighting');
const t = (k) => UI[state.lang][k] ?? k;
const L = (o) => (o && typeof o === 'object' ? o[state.lang] ?? o.en : o);
const $ = (s) => document.querySelector(s);
const isTouch = matchMedia('(pointer: coarse)').matches;
const isNarrow = () => matchMedia('(max-width: 900px)').matches;
if (params.has('embed')) document.body.classList.add('embed');

// ── renderer / scene
const canvas = $('#c3d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio, isTouch ? 1.25 : 1.75);
renderer.setPixelRatio(pixelRatio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.info.autoReset = false;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
// near / far kept tight: a 0.05–400 m range left too little depth precision on phones (floor layers flickered)
const camera = new THREE.PerspectiveCamera(50, 1, 0.2, 240);
camera.position.set(22, 30, 34);
const ortho = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 300);
ortho.position.set(0, 120, 0.001); ortho.up.set(0, 0, -1); ortho.lookAt(0, 0, 0);
let activeCam = camera;
const labelRenderer = new CSS2DRenderer({ element: $('#labels') });
// a zone dot is clickable: it selects its zone (the name stays shown while selected)
$('#labels').addEventListener('click', (e) => { const p = e.target.closest('.pin[data-zone]'); if (p) { e.stopPropagation(); selectZone(p.dataset.zone, false); } });
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 2; controls.maxDistance = 110; controls.target.set(0, 0, 0);
const orthoControls = new OrbitControls(ortho, canvas);
orthoControls.enableRotate = false; orthoControls.enabled = false; orthoControls.screenSpacePanning = true; orthoControls.zoomToCursor = true;
const plc = new PointerLockControls(camera, canvas);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })  /* MSAA on phones too: without it thin lit edges shimmered under bloom */);
const renderPass = new RenderPass(scene, camera);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.22, 0.9);
composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass());

// ── lights
const hemi = new THREE.HemisphereLight(0xfff3e2, 0x1a1a1c, 1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0dd, 1); sun.position.set(-30, 40, 30); scene.add(sun);
const accentPts = [[13.4, 3.2], [16.0, 4.5], [23.5, 3.5], [2.6, 21], [8.0, 30.5], [16.7, 32.5], [18.0, 15.5], [27.0, 11.5], [19.8, 23.3], [8.2, 15.0]].map(([x, y]) => {
  const p = new THREE.PointLight(0xffa050, 1, 9, 1.6); p.position.copy(V(x, y, 2.3)); scene.add(p); return p;
});
const LIGHTING = {
  day: { bg: 0xaab6c2, env: 1.0, hemi: 1.6, sun: 2.4, exposure: 1.0, white: [1.6, 1.5, 1.35], amber: [1.6, 1.15, 0.7], pts: 0.25, ptCol: 0xfff0dd, bloom: [0.1, 0.2, 0.95] },
  evening: { bg: 0x0b0e14, env: 0.42, hemi: 0.55, sun: 0.05, exposure: 1.05, white: [2.2, 1.85, 1.45], amber: [3.0, 1.55, 0.45], pts: 5, ptCol: 0xffa050, bloom: [0.28, 0.22, 0.9] },
  performance: { bg: 0x040405, env: 0.22, hemi: 0.22, sun: 0.0, exposure: 1.15, white: [1.3, 1.3, 1.45], amber: [4.0, 1.0, 0.15], pts: 8, ptCol: 0xff5a1a, bloom: [0.42, 0.28, 0.86] },
};

// ── world
initMaterials();
let world;
const layoutGroups = () => world.layoutData;
function build() {
  if (world) { scene.remove(world.root); world.root.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); }); }
  world = buildWorld({ H: state.H, lang: state.lang });
  scene.add(world.root);
  // draw-call batching (originals stay as hidden pick/bounds proxies)
  batchStatic(world.groups.columns); for (const g of [...world.groups.features.children]) if (g.userData.arch) batchStatic(g);
  for (const d of Object.values(world.layoutData)) { d.hi.children.forEach((m) => { m.visible = false; }); batchStatic(d.equip); batchStatic(d.floors); batchStatic(d.fit); }
  buildNavGrid();
  applyState();
}

// Mirrors are planar Reflectors (building.js); only those within ~14 m of the camera render their reflection.
const _mp = new THREE.Vector3();
function cullMirrors(cam) {
  if (!world) return;
  // hysteresis (on < 13 m, off > 16 m) so a mirror does not blink between reflective and flat at the threshold
  for (const r of world.reflectors) { r.getWorldPosition(_mp); const d = _mp.distanceTo(cam.position); if (d < 13) r.visible = true; else if (d > 16) r.visible = false; }
}

// ── state application
function setSeg(id, v) { document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
function applyState() {
  const G = world.groups, prop = state.mode === 'proposed';
  G.existing.visible = !prop; G.partitions.visible = prop && state.walls; G.features.visible = prop;
  G.ceiling.visible = state.ceiling; G.ceilingFit.visible = prop && state.ceiling;
  G.existing.children.forEach((c) => { if (c.userData.isCeiling) c.visible = state.ceiling; });
  if (!prop) G.ceiling.children.forEach((c) => { if (c.userData.isCeiling) c.visible = false; });
  else G.ceiling.children.forEach((c) => { c.visible = true; });
  G.walls.visible = state.walls; G.above.visible = state.above;
  G.context.children.forEach((c) => { if (c.userData.proposedOnly) c.visible = prop; });
  G.labels.visible = state.labels;
  G.labels.children.forEach((l) => { if (l.userData.mode) l.visible = !prop; });
  for (const m of world.wallMeshes) m.material = world.matSwap.walls[state.mode];
  world.matSwap.floorMesh.material = world.matSwap.floor[state.mode];
  world.matSwap.colMat.color.setHex(world.matSwap.colFinish[state.mode].color); // pink micro-cement in the proposal
  applyInteriorTheme(world, prop && LAYOUTS[state.layout].theme === 'light' ? 'light' : 'dark'); // layout C: B in light tones + light oak
  const store = G.partitions.getObjectByName('storefront'); if (store) store.visible = prop;
  // architecture set of the current layout (partitions, features, façade signage, Exit 1 door)
  const ak = archKey(LAYOUTS[state.layout]);
  for (const grp of [G.partitions, G.features, G.context]) grp.children.forEach((c) => { if (c.userData.arch) c.visible = prop && c.userData.arch === ak; });
  G.walls.children.forEach((c) => { if (c.userData.exitDoor === 'exit1') c.visible = !(prop && ak.startsWith('east')); if (c.userData.almacen) c.visible = !(prop && LAYOUTS[state.layout].openAlmacen); });
  for (const [id, d] of Object.entries(layoutGroups())) {
    d.group.visible = prop && id === state.layout;
    d.labels.visible = state.labels; d.fit.visible = state.ceiling;
  }
  setSeg('segMode', state.mode); setSeg('segLayout', state.layout); setSeg('segView', state.view); setSeg('segLight', state.lighting); setSeg('segConcept', state.concept);
  $('#secLayout').style.display = prop ? '' : 'none';
  $('#layoutName').innerHTML = `${L(LAYOUTS[state.layout].name)}${LAYOUTS[state.layout].selected ? ` · <b style="color:var(--acc)">${t('selected')}</b>` : ''}<br>${L(LAYOUTS[state.layout].summary)}`;
  $('#tWalls').checked = state.walls; $('#tCeiling').checked = state.ceiling; $('#tLabels').checked = state.labels; $('#tAbove').checked = state.above;
  applyLighting(); applyExplode(); renderZoneList();
  if (!state.selected) renderOverview();
  buildNavGrid();
}

function applyLighting() {
  const c = LIGHTING[state.lighting];
  scene.background = new THREE.Color(c.bg);
  scene.environmentIntensity = c.env; hemi.intensity = c.hemi; sun.intensity = c.sun; renderer.toneMappingExposure = c.exposure;
  MAT.ledWhite.color.setRGB(...c.white); MAT.led.color.setRGB(...c.amber);
  MAT.accent.emissiveIntensity = state.lighting === 'day' ? 0.6 : state.lighting === 'evening' ? 1.6 : 2.6;
  MAT.screen.emissiveIntensity = state.lighting === 'day' ? 0.3 : 0.7;
  if (world) { const L = state.lighting, ms = world.matSwap; ms.beamMat.opacity = L === 'day' ? 0.04 : L === 'evening' ? 0.1 : 0.14; ms.poolMat.opacity = L === 'day' ? 0.3 : 0.5; ms.upMat.opacity = L === 'day' ? 0.6 : 1.0; }
  for (const p of accentPts) { p.intensity = state.mode === 'existing' ? c.pts * 0.25 : c.pts; p.color.set(c.ptCol); }
  bloom.strength = c.bloom[0]; bloom.radius = c.bloom[1]; bloom.threshold = c.bloom[2];
  applyConcept();
}

// MAXI X brand concept (X GOLD / ENERGY / PERFORMANCE / MONOCHROME): recolours the X installations, brand bands,
// LED lines, accents, column uplights and accent lights in real time
function applyConcept() {
  const k = CONCEPTS[state.concept], day = state.lighting === 'day', col = (h) => new THREE.Color(h);
  MAT.accent.color.set(k.accent); MAT.accent.emissive.set(k.accent);
  MAT.led.color.copy(col(k.neon)).multiplyScalar(day ? 1.3 : 2.4);
  if (!world?.brand) return;
  const b = world.brand;
  b.neonMat.color.copy(col(k.neon)).multiplyScalar(day ? 1.2 : 2.2);
  for (const m of [b.haloMat, b.washMat, b.inlayMat, b.floorXMat, ...(b.lineMats || [])]) m.color.set(k.neon);
  for (const m of b.textMats) m.color.copy(col(k.neon)).multiplyScalar(day ? 1.0 : 1.6);
  for (const m of b.haloTextMats || []) m.color.copy(col(k.neon)).multiplyScalar(day ? 1.2 : 2.0);
  b.metalMat.color.set(state.concept === 'gold' ? 0xc9a46a : state.concept === 'energy' ? 0x8a6a4a : state.concept === 'performance' ? 0x8a96a3 : 0x2a2a2a);
  world.upMat.color.set(k.up);
  if (state.lighting !== 'day') for (const p of accentPts) p.color.set(k.light);
}

// exploded view: vertical separation of systems
const EXPLODE = { floorBase: 0, proposedFloor: 0, existing: 0, equipment: 1.6, partitions: 3.4, features: 3.4, columns: 5.0, walls: 5.0, excluded: 5.0, ceilingFit: 7.2, ceiling: 8.6, above: 12, labels: 0, context: 0, zoneHi: 0 };
function applyExplode() {
  const e = state.explode;
  for (const [k, g] of Object.entries(world.groups)) g.position.y = (EXPLODE[k] || 0) * e;
  for (const d of Object.values(layoutGroups())) { d.equip.position.y = 1.6 * e; d.fit.position.y = 7.2 * e; d.labels.position.y = 1.6 * e; }
  const cm = world.ceilingMat; if (cm) { const ex = e > 0.02; cm.transparent = ex; cm.opacity = ex ? 0.32 : 1; cm.depthWrite = !ex; cm.needsUpdate = true; }
  if (e > 0.02 && !state.ceiling) { world.groups.ceiling.visible = true; }
  else if (!state.ceiling) world.groups.ceiling.visible = false;
}

// ── zones list & overview
function renderZoneList() {
  const el = $('#zoneList'); el.innerHTML = '';
  if (state.mode === 'existing') {
    for (const o of OPENINGS) { const b = document.createElement('button'); const on = (state.mode === 'proposed' && LAYOUTS[state.layout].openingNames?.[o.id]) || o.name; b.innerHTML = `<i style="background:var(--acc)"></i>${L(on).split('(')[0]}`; b.onclick = () => flyTo(V((o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2, 0), 9); el.appendChild(b); }
    return;
  }
  for (const z of LAYOUTS[state.layout].zones) {
    if (['gallery', 'cleaning'].includes(z.id)) continue;
    const b = document.createElement('button'); b.className = state.zone === z.id ? 'on' : '';
    b.innerHTML = `<i style="background:${ZONE_COLORS[z.cat]}"></i>${L(z.name).split(/[(—]/)[0].trim()}<small>${area(z.poly).toFixed(0)} m²</small>`;
    b.onclick = () => selectZone(z.id, true); el.appendChild(b);
  }
}
function equipmentUnits(lay) { return lay.items.filter((i) => !['fixture', 'floor'].includes(spec(i.k).cat)); }
function renderOverview() {
  const body = $('#infoBody');
  if (state.mode === 'existing') {
    body.innerHTML = `<div class="cat">${t('existing')}</div><h3>Parking privado · MAXIHOTELES</h3><p style="color:var(--sub)">${t('existingInfo')}</p>
      <div class="kpis"><div class="kpi"><b>${GROSS_AREA.toFixed(0)} m²</b><span>${t('gross')}</span></div><div class="kpi"><b>22</b><span>P</span></div>
      <div class="kpi"><b>${COLUMNS.filter((c) => c.kind === 'column').length}</b><span>${t('columnsProt')}</span></div><div class="kpi"><b>2 + 1</b><span>${t('exits')}</span></div></div>`;
    return;
  }
  const lay = LAYOUTS[state.layout], eq = equipmentUnits(lay);
  const byCat = {}; for (const i of eq) { const c = spec(i.k).cat; byCat[c] = (byCat[c] || 0) + 1; }
  const max = Math.max(...Object.values(byCat));
  body.innerHTML = `<div class="cat">${t('overview')}</div><h3>${L(lay.name)}</h3>
    <div class="kpis"><div class="kpi"><b>${GROSS_AREA.toFixed(0)} m²</b><span>${t('gross')}</span></div><div class="kpi"><b>${eq.length}</b><span>${t('units')}</span></div>
    <div class="kpi"><b>${lay.zones.length}</b><span>${t('zonesN')}</span></div><div class="kpi"><b>${weightedScore(lay.id)}/100</b><span>${t('score')}</span></div></div>
    <h4>${t('mix')}</h4><div class="bars">${Object.entries(byCat).map(([c, n]) => `<div><span>${L(CATEGORY_META[c])}</span><i style="width:${(n / max) * 120}px;background:${CATEGORY_META[c].color}"></i>${n}</div>`).join('')}</div>
    <p class="hint">${t('tipSel')}</p>`;
}

// ── selection
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const selBox = new THREE.BoxHelper(undefined, 0xff7a1a); selBox.visible = false; scene.add(selBox);
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (state.tech) return; // MODO TÉCNICO handles its own picking (technical.js)
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5 || state.view === 'fps' || state.view === 'tour') return;
  const r = canvas.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, activeCam);
  if (state.mode !== 'proposed') return;
  const d = layoutGroups()[state.layout];
  const hit = raycaster.intersectObjects(d.equip.children, true)[0];
  if (hit) { let o = hit.object; while (o && !o.userData.selectable) o = o.parent; if (o) return selectItem(o); }
  const zh = raycaster.intersectObjects(d.hi.children, false)[0];
  if (zh) return selectZone(zh.object.userData.zoneId, false);
  clearSelection();
});
function clearSelection() { document.body.classList.remove('has-sel'); if (isNarrow()) $('#info').classList.add('collapsed'); state.selected = null; state.zone = null; selBox.visible = false; highlightZone(null); renderOverview(); renderZoneList(); }
function selectItem(o) {
  state.selected = o; selBox.setFromObject(o); selBox.visible = true; document.body.classList.add('has-sel');
  const s = o.userData.spec, it = o.userData.item, z = o.userData.zone;
  const price = s.price ? `€ ${Math.round(s.price).toLocaleString(state.lang === 'es' ? 'es-ES' : 'en-GB')}` : '—';
  $('#infoBody').innerHTML = `<div class="cat">${L(CATEGORY_META[s.cat])}</div><h3>${L(s.name)}</h3>
    <table><tr><td>${t('dims')}</td><td>${s.w.toFixed(2)} × ${s.d.toFixed(2)} m</td></tr><tr><td>${t('height2')}</td><td>${s.h.toFixed(2)} m</td></tr>
    ${s.clr && s.cat !== 'fixture' ? `<tr><td>${t('clr')}</td><td>${s.clr.f} / ${s.clr.b} / ${s.clr.s} m</td></tr>` : ''}
    <tr><td>${t('zone')}</td><td>${z ? L(z.name).split(/[(—]/)[0] : '—'}</td></tr>
    <tr><td>${t('price')}</td><td>${price}</td></tr></table>
    ${s.price ? `<div class="hint">${s.src === 'list' ? t('priceNote') : t('assumedPrice')}</div>` : ''}
    ${s.note ? `<div class="note">${L(s.note)}</div>` : ''}
    ${s.h > state.H - 0.35 ? `<div class="note">⚠ ${state.lang === 'es' ? 'Altura del equipo cercana a la altura libre (2,80 m)' : 'Unit height close to the 2.80 m clear height'} (${state.H.toFixed(2)} m)</div>` : ''}
    <div class="row"><button class="chip" id="bFocus">${t('focus')}</button><button class="chip" id="bClose">${t('close')}</button></div>`;
  $('#bFocus').onclick = () => flyTo(o.getWorldPosition(new THREE.Vector3()), Math.max(4, s.w * 2.2));
  $('#bClose').onclick = clearSelection;
  $('#info').classList.remove('collapsed');
  parent !== window && parent.postMessage({ type: 'sbfc:selected', key: it.k }, '*');
}
function highlightZone(id) {
  document.querySelectorAll('#labels .pin[data-zone]').forEach((p) => p.classList.toggle('is-on', p.dataset.zone === id));
  for (const d of Object.values(layoutGroups())) d.hi.children.forEach((m) => { m.material.opacity = m.userData.zoneId === id ? 0.28 : 0; m.visible = m.userData.zoneId === id; });
}
function selectZone(id, fly) {
  const z = LAYOUTS[state.layout].zones.find((q) => q.id === id); if (!z) return;
  state.zone = id; state.selected = null; selBox.visible = false; highlightZone(id); renderZoneList(); document.body.classList.add('has-sel');
  const items = LAYOUTS[state.layout].items.filter((i) => i.z === id);
  const counts = {}; for (const i of items) { const n = L(spec(i.k).name); counts[n] = (counts[n] || 0) + 1; }
  $('#infoBody').innerHTML = `<div class="cat">${t('zone')}</div><h3>${L(z.name)}</h3><table><tr><td>${t('area')}</td><td>${area(z.poly).toFixed(1)} m²</td></tr></table>
    ${items.length ? `<h4>${t('items')}</h4><table>${Object.entries(counts).map(([n, c]) => `<tr><td>${n}</td><td>× ${c}</td></tr>`).join('')}</table>` : ''}
    <div class="row"><button class="chip" id="bClose">${t('close')}</button></div>`;
  $('#bClose').onclick = clearSelection;
  if (isNarrow()) $('#info').classList.remove('collapsed');
  if (fly) { const c = centroid(z.poly); const span = Math.sqrt(area(z.poly)); flyTo(V(c[0], c[1], 0), Math.max(7, span * 1.6)); }
}

// ── camera animation
let fly = null;
function flyTo(target, dist = 10) {
  if (state.view === 'top') { fly = { t0: performance.now(), dur: 900, fromT: orthoControls.target.clone(), toT: target.clone(), fromZ: ortho.zoom, toZ: Math.min(6, 40 / dist) }; return; }
  if (state.view !== 'orbit') setView('orbit');
  const dir = camera.position.clone().sub(controls.target).normalize();
  if (dir.y < 0.35) { dir.y = 0.55; dir.normalize(); }
  fly = { t0: performance.now(), dur: 1100, fromT: controls.target.clone(), toT: target.clone(), fromP: camera.position.clone(), toP: target.clone().add(dir.multiplyScalar(dist)) };
}

// ── navigation grid for first-person collisions (0.1 m)
const NAV = { res: 0.1, x0: -3, y0: -3, nx: 380, ny: 420, grid: null };
function buildNavGrid() {
  if (!world) return;
  const { res, x0, y0, nx, ny } = NAV, g = new Uint8Array(nx * ny);
  const sidewalk = [[-2, 1.13], [31, 1.13], [31, -2.4], [-2, -2.4]];
  const openRects = OPENINGS.map((o) => { const c = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2], len = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]); return rectPoly(c[0], c[1], len - 0.1, 1.4, Math.atan2(o.b[1] - o.a[1], o.b[0] - o.a[0]) * 180 / Math.PI); });
  const blockers = [...EXCLUDED.filter((e) => e.id !== 'vado').map((e) => e.poly), ...(state.mode === 'proposed' && LAYOUTS[state.layout].openAlmacen ? [] : [STORAGE.poly]), ...COLUMNS.map((c) => rectPoly(c.c[0], c.c[1], c.w, c.d, 0))];
  if (state.mode === 'proposed') for (const it of LAYOUTS[state.layout].items) { const s = spec(it.k); if (s.cat !== 'floor' && !s.passable) blockers.push(footprint(it)); }
  else for (const b of BAYS) { const [l, w] = { S: [3.9, 1.75], M: [4.4, 1.8], L: [4.8, 1.95] }[b.size]; blockers.push(rectPoly(b.c[0], b.c[1], l, w, b.rot)); }
  const bbs = blockers.map((p) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), p]; });
  // with the entrance on C/ Acera de Canasteros the first-person walk can start on that street too
  const eastStreet = state.mode === 'proposed' && archKey(LAYOUTS[state.layout]).startsWith('east') ? STREETS.find((s) => s.id === 'canasteros').poly : null;
  const segs = [];
  if (state.mode === 'proposed') for (const p of archFor(LAYOUTS[state.layout]).partitions) for (let i = 0; i < p.pts.length - 1; i++) segs.push([p.pts[i], p.pts[i + 1], p.doors]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const P = [x0 + (i + 0.5) * res, y0 + (j + 0.5) * res];
    const street = (P[1] < 1.1 || (eastStreet && pointInPolygon(P, eastStreet)));
    let ok = pointInPolygon(P, PERIMETER) || pointInPolygon(P, sidewalk) || STREETS.some((s) => pointInPolygon(P, s.poly)) && !pointInPolygon(P, PERIMETER) && street || openRects.some((r) => pointInPolygon(P, r));
    if (ok && pointInPolygon(P, PERIMETER) === false && !pointInPolygon(P, sidewalk) && !openRects.some((r) => pointInPolygon(P, r))) ok = street;
    if (ok) for (const b of bbs) if (P[0] >= b[0] && P[0] <= b[2] && P[1] >= b[1] && P[1] <= b[3] && pointInPolygon(P, b[4])) { ok = false; break; }
    if (ok) for (const [a, b, doors] of segs) if (distPointSeg(P, a, b) < 0.1 && !doors.some((d) => distPointSeg(P, d.a, d.b) < 0.12 && Math.hypot(P[0] - (d.a[0] + d.b[0]) / 2, P[1] - (d.a[1] + d.b[1]) / 2) < Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) / 2)) { ok = false; break; }
    g[j * nx + i] = ok ? 1 : 0;
  }
  NAV.grid = g;
}
function walkable(X, Y, r = 0.22) {
  const { res, x0, y0, nx, ny, grid } = NAV; if (!grid) return true;
  for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) {
    const i = Math.floor((X + dx - x0) / res), j = Math.floor((Y + dy - y0) / res);
    if (i < 0 || j < 0 || i >= nx || j >= ny || !grid[j * nx + i]) return false;
  }
  return true;
}

// ── views
const keys = {};
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'KeyP') $('#stats').classList.toggle('hidden'); if (e.code === 'KeyM' && state.view === 'fps') toggleSound(); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
let fpsYaw = 0, fpsPitch = 0;
// first-person soundtrack (heartbeat + drone), on by default, toggled with the ♪ button or the M key; remembered
const heart = new Heartbeat();
let soundOn = true; try { soundOn = localStorage.getItem('sbfc-sound') !== '0'; } catch (e) {}
function syncSound() {
  const b = $('#btnSound'); if (b) { b.textContent = soundOn ? '♪ ON' : '♪ OFF'; b.classList.toggle('on', soundOn); }
  if (soundOn && state.view === 'fps' && !document.hidden) heart.start(); else heart.stop();
}
function toggleSound() { soundOn = !soundOn; try { localStorage.setItem('sbfc-sound', soundOn ? '1' : '0'); } catch (e) {} syncSound(); }
document.addEventListener('visibilitychange', () => syncSound());
function setView(v) {
  const prev = state.view; state.view = v;
  if (prev === 'tour' && v !== 'tour') stopTour(true);
  controls.enabled = v === 'orbit'; orthoControls.enabled = v === 'top';
  activeCam = v === 'top' ? ortho : camera; renderPass.camera = activeCam;
  $('#fpsHelp').classList.toggle('hidden', v !== 'fps'); $('#joy').classList.toggle('hidden', !(v === 'fps' && isTouch));
  document.body.classList.toggle('fpsmode', v === 'fps');
  if (v === 'fps') {
    clearSelection(); state.labels = false;
    $('#fpsHelp').innerHTML = isTouch ? t('fpsTouch') : t('fpsDesk');
    state.ceiling = true; state.explode = 0; $('#rExplode').value = 0;
    camera.fov = 70; camera.updateProjectionMatrix();
    camera.position.copy(V(13.4, -1.2, 1.65)); fpsYaw = 0; fpsPitch = 0; applyFpsRotation();
  } else if (prev === 'fps') { plc.unlock(); state.labels = true; camera.fov = 50; camera.updateProjectionMatrix(); state.ceiling = false; camera.position.set(22, 30, 34); controls.target.set(0, 0, 0); }
  if (v === 'top') { state.ceiling = false; fitOrtho(); }
  if (v === 'tour') startTour();
  syncSound();
  if (v === 'orbit' && prev === 'top') { camera.position.set(0, 52, 0.01); controls.target.set(0, 0, 0); }
  applyState();
}
function applyFpsRotation() { camera.quaternion.setFromEuler(new THREE.Euler(fpsPitch, fpsYaw, 0, 'YXZ')); }
canvas.addEventListener('click', () => { if (state.view === 'fps' && !isTouch && !plc.isLocked) plc.lock(); });
plc.addEventListener('change', () => { const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); fpsYaw = e.y; fpsPitch = e.x; });
// touch look
let touchLook = null;
canvas.addEventListener('touchstart', (e) => { if (state.view === 'fps' && e.touches.length === 1) touchLook = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
canvas.addEventListener('touchmove', (e) => { if (state.view !== 'fps' || !touchLook) return; const tt = e.touches[0]; fpsYaw -= (tt.clientX - touchLook[0]) * 0.005; fpsPitch = Math.max(-1.2, Math.min(1.2, fpsPitch - (tt.clientY - touchLook[1]) * 0.004)); touchLook = [tt.clientX, tt.clientY]; applyFpsRotation(); }, { passive: true });
canvas.addEventListener('touchend', () => { touchLook = null; });
const joy = { x: 0, y: 0 };
(() => {
  const el = $('#joy'), knob = el.querySelector('.knob'); let id = null;
  const mv = (e) => { const r = el.getBoundingClientRect(); const p = e.changedTouches ? e.changedTouches[0] : e; let dx = p.clientX - (r.left + 60), dy = p.clientY - (r.top + 60); const m = Math.hypot(dx, dy); if (m > 45) { dx *= 45 / m; dy *= 45 / m; } joy.x = dx / 45; joy.y = dy / 45; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  el.addEventListener('pointerdown', (e) => { id = e.pointerId; el.setPointerCapture(id); mv(e); });
  el.addEventListener('pointermove', (e) => { if (id === e.pointerId) mv(e); });
  el.addEventListener('pointerup', () => { id = null; joy.x = joy.y = 0; knob.style.transform = ''; });
})();
function updateFps(dt) {
  const run = keys.ShiftLeft || keys.ShiftRight ? 2.6 : 1.4;
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  let s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
  heart.setPace(!f && !s ? 0 : run > 2 ? 1 : 0.5);
  if (!f && !s) return;
  const fw = new THREE.Vector3(); camera.getWorldDirection(fw); fw.y = 0; fw.normalize();
  const rt = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0));
  const mv = fw.multiplyScalar(f).add(rt.multiplyScalar(s)); if (mv.lengthSq() > 1) mv.normalize(); mv.multiplyScalar(run * dt);
  const X = camera.position.x + CX, Y = -camera.position.z + CY;
  const nX = X + mv.x, nY = Y - mv.z;
  if (walkable(nX, nY)) { camera.position.x += mv.x; camera.position.z += mv.z; }
  else if (walkable(nX, Y)) camera.position.x += mv.x;
  else if (walkable(X, nY)) camera.position.z += mv.z;
  camera.position.y = 1.65 + Math.sin(performance.now() / 160) * 0.012;
}
function fitOrtho() {
  const a = canvas.clientWidth / canvas.clientHeight, half = 21;
  ortho.left = -half * a; ortho.right = half * a; ortho.top = half; ortho.bottom = -half; ortho.zoom = 1; ortho.updateProjectionMatrix();
  orthoControls.target.set(0, 0, 0); ortho.position.set(0, 120, 0.001);
}

// ── tour
const tour = { playing: false, t: 0, saved: null };
function startTour() {
  tour.saved = { ceiling: state.ceiling, above: state.above, labels: state.labels, lighting: state.lighting, explode: state.explode, mode: state.mode };
  state.mode = 'proposed'; state.labels = false; state.explode = 0; $('#rExplode').value = 0;
  tour.t = 0; tour.playing = true; document.body.classList.add('tourmode');
  $('#tourbar').classList.remove('hidden'); $('#caption').classList.remove('hidden'); $('#tourPlay').textContent = '❚❚';
  clearSelection();
}
function stopTour(fromSetView) {
  tour.playing = false; document.body.classList.remove('tourmode');
  $('#tourbar').classList.add('hidden'); $('#caption').classList.add('hidden'); $('#branding').classList.add('hidden');
  if (tour.saved) Object.assign(state, tour.saved, { ceiling: false });
  camera.fov = 50; camera.updateProjectionMatrix(); camera.position.set(22, 30, 34); controls.target.set(0, 0, 0);
  if (!fromSetView) setView('orbit');
}
let lastShot = null;
function updateTour(dt) {
  if (tour.playing) tour.t += dt;
  if (tour.t >= DURATION) { tour.t = DURATION; tour.playing = false; $('#tourPlay').textContent = '↺'; }
  const p = poseAt(tour.t);
  camera.position.copy(p.pos); camera.lookAt(p.target); camera.fov = p.fov; camera.updateProjectionMatrix();
  if (p.shot !== lastShot) {
    lastShot = p.shot; state.ceiling = p.shot.ceiling; state.above = p.shot.above;
    if (p.shot.lighting && !lightChosen) state.lighting = p.shot.lighting; // a lighting chosen by the visitor or the link wins over the tour's
    applyState();
  }
  $('#caption').textContent = L(p.sub ? p.shot.caption2 : p.shot.caption);
  $('#branding').classList.toggle('hidden', !(p.shot.branding && tour.t > 54));
  $('#tourProg').style.width = `${(tour.t / DURATION) * 100}%`;
  $('#tourTime').textContent = `00:${String(Math.floor(tour.t)).padStart(2, '0')}`;
}
$('#tourPlay').onclick = () => { if (tour.t >= DURATION) { tour.t = 0; lastShot = null; } tour.playing = !tour.playing; $('#tourPlay').textContent = tour.playing ? '❚❚' : '▶'; };
$('#tourStop').onclick = () => setView('orbit');

// ── UI wiring
function applyI18n() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  $('#btnLang').textContent = state.lang === 'en' ? 'ES' : 'EN';
}
document.querySelectorAll('#segMode button').forEach((b) => (b.onclick = () => { state.mode = b.dataset.v; clearSelection(); applyState(); }));
document.querySelectorAll('#segLayout button').forEach((b) => (b.onclick = () => { state.layout = b.dataset.v; clearSelection(); applyState(); }));
document.querySelectorAll('#segView button').forEach((b) => (b.onclick = () => setView(b.dataset.v)));
document.querySelectorAll('#segLight button').forEach((b) => (b.onclick = () => { lightChosen = true; state.lighting = b.dataset.v; applyState(); }));
document.querySelectorAll('#segConcept button').forEach((b) => (b.onclick = () => { state.concept = b.dataset.v; setSeg('segConcept', state.concept); applyConcept(); }));
$('#tWalls').onchange = (e) => { state.walls = e.target.checked; applyState(); };
$('#tCeiling').onchange = (e) => { state.ceiling = e.target.checked; applyState(); };
$('#tLabels').onchange = (e) => { state.labels = e.target.checked; applyState(); };
$('#tAbove').onchange = (e) => { state.above = e.target.checked; applyState(); };
$('#rExplode').oninput = (e) => {
  const was = state.explode; state.explode = +e.target.value; applyExplode();
  if (was === 0 && state.explode > 0 && state.view === 'orbit') { fly = { t0: performance.now(), dur: 1200, fromT: controls.target.clone(), toT: new THREE.Vector3(0, 4, 0), fromP: camera.position.clone(), toP: new THREE.Vector3(34, 18, 30) }; }
};
let hTimer;
// ceiling height is fixed at the measured 2.80 m (slider removed)
$('#btnLang').onclick = () => { state.lang = state.lang === 'en' ? 'es' : 'en'; try { sessionStorage.setItem('sbfc-lang', state.lang); } catch (e) {} applyI18n(); build(); };
// ← back to the presentation: leaves fullscreen first; then the previous page (same site), else closes a tab the
// site opened, else goes to the presentation page next to the viewer
$('#btnBack').onclick = async () => {
  if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (e) {} }
  let same = false; try { same = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
  if (same && history.length > 1) history.back();
  else if (window.opener) window.close();
  else location.href = './';
};
$('#btnFull').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
$('#btnPanel').onclick = () => { document.body.classList.toggle('panel-open'); requestAnimationFrame(resize); };
$('#btnSound').onclick = toggleSound; syncSound();
// collapsible side panels (desktop): always OPEN on load, so visitors see where the options are; collapsing is per visit
function setSide(side, hide) {
  document.body.classList.toggle(`hide-${side}`, hide);
  $(side === 'left' ? '#tgLeft' : '#tgRight').textContent = (side === 'left') === hide ? '›' : '‹';
}
for (const side of ['left', 'right']) {
  try { localStorage.removeItem(`sbfc-hide-${side}`); } catch (e) {}
  setSide(side, false);
  $(side === 'left' ? '#tgLeft' : '#tgRight').onclick = () => setSide(side, !document.body.classList.contains(`hide-${side}`));
}

// postMessage API for the presentation website
addEventListener('message', (e) => {
  const m = e.data || {}; if (typeof m !== 'object' || !String(m.type || '').startsWith('sbfc:') || !world) return;
  if (m.type === 'sbfc:lighting' && LIGHTING[m.value]) { lightChosen = true; state.lighting = m.value; applyState(); }
  if (m.type === 'sbfc:concept' && CONCEPTS[m.value]) { state.concept = m.value; setSeg('segConcept', state.concept); applyConcept(); }
  if (m.type === 'sbfc:layout' && LAYOUTS[m.value]) { state.mode = 'proposed'; state.layout = m.value; applyState(); }
  if (m.type === 'sbfc:mode') { state.mode = m.value === 'existing' ? 'existing' : 'proposed'; applyState(); }
  if (m.type === 'sbfc:view') setView(m.value);
  if (m.type === 'sbfc:tech') window.__sbfc?.tech?.[m.value === 'off' ? 'close' : 'open'](m.value || 'all');
  if (m.type === 'sbfc:lang' && UI[m.value]) { state.lang = m.value; applyI18n(); build(); }
  if (m.type === 'sbfc:focusItem') {
    if (state.view !== 'orbit') setView('orbit');
    state.mode = 'proposed'; applyState();
    const g = layoutGroups()[state.layout].items.find((o) => o.userData.item.k === m.key);
    if (g) { selectItem(g); flyTo(g.getWorldPosition(new THREE.Vector3()), Math.max(5.5, g.userData.spec.w * 2.6)); }
  }
});

// ── resize, adaptive quality & loop
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h); labelRenderer.setSize(w, h);
  bloom.resolution.set(w / 2, h / 2);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (state.view === 'top') fitOrtho();
}
addEventListener('resize', resize);
const clock = new THREE.Clock();
let frames = 0, acc = 0, lowFor = 0;
function loop() {
  const rawDt = Math.min(clock.getDelta(), 0.5), dt = Math.min(rawDt, 0.1);
  renderer.info.reset();
  if (fly) {
    const k = Math.min(1, (performance.now() - fly.t0) / fly.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    if (fly.fromP) { controls.target.lerpVectors(fly.fromT, fly.toT, e); camera.position.lerpVectors(fly.fromP, fly.toP, e); }
    else { orthoControls.target.lerpVectors(fly.fromT, fly.toT, e); ortho.position.set(orthoControls.target.x, 120, orthoControls.target.z + 0.001); ortho.zoom = fly.fromZ + (fly.toZ - fly.fromZ) * e; ortho.updateProjectionMatrix(); }
    if (k >= 1) fly = null;
  }
  if (state.view === 'orbit') controls.update();
  if (state.view === 'top') orthoControls.update();
  if (state.view === 'fps') updateFps(dt);
  if (state.view === 'tour') updateTour(rawDt);
  if (state.zone) { const ph = 0.18 + Math.sin(performance.now() / 300) * 0.08; layoutGroups()[state.layout].hi.children.forEach((m) => { if (m.userData.zoneId === state.zone) m.material.opacity = ph; }); }
  cullMirrors(activeCam); composer.render(dt);
  labelRenderer.render(scene, activeCam);
  // adaptive resolution
  frames++; acc += dt;
  if (acc > 1) {
    const fps = frames / acc;
    $('#stats').textContent = `${fps.toFixed(0)} fps · ${renderer.info.render.calls} calls · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tris · dpr ${pixelRatio.toFixed(2)}`;
    if (fps < 32 && pixelRatio > 0.8) { if (++lowFor >= 2) { pixelRatio = Math.max(0.8, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); resize(); lowFor = 0; } } else lowFor = 0;
    frames = 0; acc = 0;
  }
  requestAnimationFrame(loop);
}

// ── boot
applyI18n();
if (isNarrow()) $('#info').classList.add('collapsed');
resize();
if (camera.aspect < 0.9) camera.position.multiplyScalar(Math.min(2.1, 1.25 / camera.aspect));
requestAnimationFrame(() => {
  try {
    build();
    $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700);
    if (params.get('view')) setView(params.get('view'));
    if (params.has('tour')) setView('tour');
    window.__sbfc = { state, scene, renderer, setView, applyState, LAYOUTS, walkable, camera, controls, bloom, getWorld: () => world };
    window.__sbfc.tech = initTechnical({ scene, camera, controls, renderer, canvas, state, getWorld: () => world, applyState, layoutGroups, setView });
    if (params.has('tech')) window.__sbfc.tech?.open(params.get('tech') || 'all');
    loop();
    if (parent !== window) parent.postMessage({ type: 'sbfc:ready' }, '*');
  } catch (err) { $('#loadMsg').textContent = 'Error: ' + err.message; console.error(err); }
});
