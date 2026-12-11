// Builds the architectural model (existing + proposed) from the shared data modules.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { PlanarMirror } from './reflector.js?v=mxj2hu9n';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PERIMETER, EXCLUDED, STORAGE, COLUMNS, OPENINGS, WINDOWS, RAMP, BAYS, STALL_LINES, STREETS } from '../data/site.js?v=mxj2hu9n';
import { LAYOUTS } from '../data/layouts.js?v=mxj2hu9n';
import { ARCH, FLOOR_FINISH } from '../data/architecture.js?v=mxj2hu9n';
import { spec } from '../data/spec.js?v=mxj2hu9n';
import { pt, area, centroid, bbox, pointInPolygon, polygonArea } from '../data/geom.js?v=mxj2hu9n';
import { offsetPolygon, ZONE_COLORS } from '../plan/svgplan.js?v=mxj2hu9n';
import { getTexture, textTexture, mediaTexture, brandTexture, haloTextTextures } from './textures.js?v=mxj2hu9n';
import { X_STROKES } from '../data/brand.js?v=mxj2hu9n';
import { MAT, buildModel, contactShadow, buildCar } from './models.js?v=mxj2hu9n';

export const CX = 15, CY = 18.5;
export const V = (X, Y, h = 0) => new THREE.Vector3(X - CX, h, -(Y - CY));
const L = (o, lang) => (o && typeof o === 'object' ? o[lang] ?? o.en : o);

/** The curved brand X as two three.js curves in the local XY plane (x right, y up), height h. */
function xCurves(h) {
  const v = ([x, y]) => new THREE.Vector3(x * h, y * h, 0);
  return X_STROKES.map((segs) => { const cp = new THREE.CurvePath(); for (const sg of segs) cp.add(new THREE.CubicBezierCurve3(...sg.map(v))); return cp; });
}
/** Lit X: neon core + soft halo (+ optional brushed-metal channel behind), all in group g at depth z. */
function addX(g, h, z, { core = 0.03, halo = 0.075, metal = 0, brand }) {
  for (const cv of xCurves(h)) {
    if (metal) { const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 96, metal, 12, false), brand.metalMat); m.position.z = z - Math.sign(z || 1) * metal * 0.9; g.add(m); }
    const t = new THREE.Mesh(new THREE.TubeGeometry(cv, 96, core, 10, false), brand.neonMat); t.position.z = z; t.userData.emissiveFeature = true; g.add(t);
    const hl = new THREE.Mesh(new THREE.TubeGeometry(cv, 96, halo, 10, false), brand.haloMat); hl.position.z = z; hl.renderOrder = 2; g.add(hl);
  }
}

function shapeGeo(poly, holes = []) {
  const s = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x - CX, y - CY)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x - CX, y - CY))));
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g;
}
function prism(poly, y0, y1) {
  const s = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x - CX, y - CY)));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g;
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function segBox(a, b, thick, y0, y1, mat, offset = 0) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, y1 - y0, thick), mat);
  const nx = -Math.sin(ang) * offset, ny = Math.cos(ang) * offset;
  m.position.copy(V((a[0] + b[0]) / 2 + nx, (a[1] + b[1]) / 2 + ny, (y0 + y1) / 2));
  m.rotation.y = ang;
  return m;
}
// A label is a small glowing dot; its name shows on hover, or while its zone is selected (viewer.css .pin).
function label(text, cls = 'zlabel') {
  const d = document.createElement('div'); d.className = `pin pin--${cls}`;
  const dot = document.createElement('i'), name = document.createElement('span');
  name.textContent = text; dot.setAttribute('aria-label', text); d.append(dot, name);
  return new CSS2DObject(d);
}

/** Painted super-graphic: a big arrow (left / right / up / both) plus the destination in bold capitals. */
function arrowTexture(text, color, dir, aspect) {
  const H2 = 256, W2 = Math.max(512, Math.round(H2 * aspect)), c = document.createElement('canvas'); c.width = W2; c.height = H2; const x = c.getContext('2d');
  const arrow = (cx, s) => { // s = +1 → right, -1 → left, 0 → up
    x.save(); x.translate(cx, H2 / 2); if (s === 0) x.rotate(-Math.PI / 2); else if (s < 0) x.scale(-1, 1);
    x.beginPath(); x.moveTo(-90, -38); x.lineTo(20, -38); x.lineTo(20, -95); x.lineTo(110, 0); x.lineTo(20, 95); x.lineTo(20, 38); x.lineTo(-90, 38); x.closePath(); x.fill(); x.restore(); };
  x.fillStyle = color;
  let tx0 = 30, tx1 = W2 - 30;
  if (dir === 'left' || dir === 'both') { arrow(130, -1); tx0 = 260; }
  if (dir === 'right' || dir === 'both') { arrow(W2 - 130, 1); tx1 = W2 - 260; }
  if (dir === 'up') { arrow(130, 0); tx0 = 260; }
  x.font = '900 120px Inter, Arial, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center';
  const tw = x.measureText(text).width, sc = Math.min(1, (tx1 - tx0) / tw);
  x.save(); x.translate((tx0 + tx1) / 2, H2 / 2 + 6); x.scale(sc, 1); x.fillText(text, 0, 0); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function buildWorld({ H, lang }) {
  const root = new THREE.Group();
  const G = (n) => { const g = new THREE.Group(); g.name = n; root.add(g); return g; };
  const groups = {
    context: G('context'), floorBase: G('floorBase'), walls: G('walls'), columns: G('columns'), excluded: G('excluded'),
    existing: G('existing'), proposedFloor: G('proposedFloor'), partitions: G('partitions'), features: G('features'),
    ceiling: G('ceiling'), ceilingFit: G('ceilingFit'), above: G('above'), equipment: G('equipment'), labels: G('labels'), zoneHi: G('zoneHi'),
  };
  const ccw = polygonArea(PERIMETER) > 0;
  const outer = offsetPolygon(PERIMETER, 0.3);

  // ── materials
  const concreteExposed = new THREE.MeshStandardMaterial({ color: 0xa9a59d, map: getTexture('concrete', false), roughness: 0.85 });
  const concreteDark = new THREE.MeshStandardMaterial({ color: 0x8a8884, map: getTexture('concrete', true), roughness: 0.8 });
  const paintExisting = new THREE.MeshStandardMaterial({ color: 0xd9d6cf, map: getTexture('render'), roughness: 0.9 });
  const facadeRender = new THREE.MeshStandardMaterial({ color: 0xf1ece2, map: getTexture('render'), roughness: 0.9 });
  const facadeStone = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('stone'), roughness: 0.8 });
  const exclMat = new THREE.MeshStandardMaterial({ color: 0x2a2c31, roughness: 0.9, transparent: true, opacity: 0.92 });
  const solidWall = new THREE.MeshStandardMaterial({ color: 0x2b2c30, roughness: 0.8 });
  const wetWall = new THREE.MeshStandardMaterial({ color: 0x3b2c22, map: getTexture('wood'), roughness: 0.6 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, metalness: 0.7, roughness: 0.35 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1f, roughness: 0.55 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.02 });
  const reflectors = [];
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.95, side: THREE.DoubleSide });
  const ceilingExisting = new THREE.MeshStandardMaterial({ color: 0xb5b2ab, map: getTexture('concrete', false), roughness: 0.9, side: THREE.DoubleSide });
  const wallsMatSwap = { proposed: concreteDark, existing: paintExisting };

  // ── street context
  for (const s of STREETS) {
    const m = new THREE.Mesh(shapeGeo(s.poly), new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('asphalt'), roughness: 0.95 }));
    m.position.y = s.id === 'santa-barbara' ? -RAMP.rise - 0.02 : -0.02; groups.context.add(m);
  }
  const sidewalk = [[-2, 1.13], [31, 1.13], [31, -0.6], [-2, -0.6]];
  const sw = new THREE.Mesh(shapeGeo(sidewalk), new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('paving'), roughness: 0.85 }));
  sw.position.y = -RAMP.rise + 0.12; groups.context.add(sw); // kerb 12 cm above the street
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -RAMP.rise - 0.04; groups.context.add(ground);
  // indicative residential building above (not surveyed)
  const plotPt = [[112, 131], [606, 64], [622, 205], [652, 418], [678, 586], [572, 725], [112, 725]].map(pt);
  const plotOuter = offsetPolygon(plotPt, 0.3);
  const aboveMat = new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.9, transparent: true, opacity: 0.18, depthWrite: false });
  const massing = new THREE.Mesh(prism(plotOuter, H + 0.35, H + 0.35 + 9.0), aboveMat); groups.above.add(massing);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(massing.geometry, 30), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 }));
  groups.above.add(edges);
  for (let f = 1; f <= 2; f++) { const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(plotOuter.map(([x, y]) => V(x, y, H + 0.35 + f * 3))), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 })); groups.above.add(l); }
  const slab = new THREE.Mesh(prism(plotOuter, H, H + 0.35), new THREE.MeshStandardMaterial({ color: 0x8b8882, roughness: 0.9 })); groups.ceiling.add(slab);

  // ── floor base
  const floorExisting = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('parking'), roughness: 0.92 });
  const floorProposed = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('polished'), roughness: 0.35, metalness: 0.05 });
  const rb = bbox(RAMP.poly), rampHole = [[rb.x0 + 0.01, rb.y0 + 0.05], [rb.x1 - 0.01, rb.y0 + 0.05], [rb.x1 - 0.01, rb.y1], [rb.x0 + 0.01, rb.y1]];
  const floor = new THREE.Mesh(shapeGeo(PERIMETER, [rampHole]), floorProposed); groups.floorBase.add(floor);
  {
    // existing vehicle ramp: concrete slab rising from the C/ Santa Bárbara sidewalk (low, south) to the floor (north)
    const y0 = 1.13, rise = RAMP.rise, len = rb.y1 - y0;
    const g = new THREE.BufferGeometry();
    const vs = [[rb.x0, y0, -rise + 0.12], [rb.x1, y0, -rise + 0.12], [rb.x1, rb.y1, 0.005], [rb.x0, rb.y1, 0.005]].map(([x, y, h]) => V(x, y, h));
    g.setFromPoints([vs[0], vs[1], vs[2], vs[0], vs[2], vs[3]]); g.computeVertexNormals();
    const uv = new Float32Array([0, 0, 1, 0, 1, len / 1.5, 0, 0, 1, len / 1.5, 0, len / 1.5]); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('herringbone', false), roughness: 0.85, side: THREE.DoubleSide }); // chevron-grooved concrete, as on site
    const rm = new THREE.Mesh(g, rampMat); rm.userData.ramp = true; groups.floorBase.add(rm);
    // anti-slip grooves and the side walls (cheeks) down to the slope
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0x8a8884, roughness: 0.9, side: THREE.DoubleSide });
    for (const x of [rb.x0, rb.x1]) {
      const cg = new THREE.BufferGeometry().setFromPoints([V(x, y0, -rise + 0.12), V(x, rb.y1, 0), V(x, y0, 0)]); cg.computeVertexNormals();
      groups.floorBase.add(new THREE.Mesh(cg, cheekMat));
    }
  }
  const floorMatSwap = { proposed: floorProposed, existing: floorExisting };

  // ── perimeter walls with openings (mitred prisms)
  const n = PERIMETER.length, facadeEdges = [];
  const wallMeshes = [];
  for (let i = 0; i < n; i++) {
    const a = PERIMETER[i], b = PERIMETER[(i + 1) % n], a2 = outer[i], b2 = outer[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const cuts = [...OPENINGS, ...WINDOWS].map((o) => {
      const t0 = ((o.a[0] - a[0]) * ux + (o.a[1] - a[1]) * uy) / len, t1 = ((o.b[0] - a[0]) * ux + (o.b[1] - a[1]) * uy) / len;
      const d = Math.abs((o.a[0] - a[0]) * uy - (o.a[1] - a[1]) * ux);
      return d < 0.45 && t0 > -0.05 && t1 < 1.05 ? { o, t0: Math.max(0, Math.min(t0, t1)), t1: Math.min(1, Math.max(t0, t1)) } : null;
    }).filter(Boolean).sort((p, q) => p.t0 - q.t0);
    let t = 0;
    const piece = (s0, s1, y0, y1) => {
      const q = [lerp2(a, b, s0), lerp2(a, b, s1), lerp2(a2, b2, s1), lerp2(a2, b2, s0)];
      const m = new THREE.Mesh(prism(q, y0, y1), concreteDark); groups.walls.add(m); wallMeshes.push(m);
    };
    for (const c of cuts) { if (c.t0 > t) piece(t, c.t0, 0, H); if (c.o.type !== 'window') piece(c.t0, c.t1, c.o.h, H); t = c.t1; c.o._edge = { a, b, a2, b2, t0: c.t0, t1: c.t1 }; }
    if (t < 1) piece(t, 1, 0, H);
    // façade detection: outward side touches a street
    const mid = lerp2(a2, b2, 0.5);
    const nrm = [mid[0] - (a[0] + b[0]) / 2, mid[1] - (a[1] + b[1]) / 2];
    const probe = [mid[0] + nrm[0] * 2, mid[1] + nrm[1] * 2];
    if (STREETS.some((s) => pointInPolygon(probe, s.poly)) || (probe[1] < 1.1 && probe[0] > 5)) facadeEdges.push({ a2, b2, i, cuts });
  }
  // façade cladding: stone plinth + render, above-street parapet up to slab
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x2b2c2e, map: getTexture('grille', false), metalness: 0.5, roughness: 0.6 });
  for (const e of facadeEdges) {
    const off = 0.03;
    const segs = []; let t = 0;
    for (const c of e.cuts) { if (c.t0 > t) segs.push([t, c.t0, 0]); segs.push([c.t0, c.t1, c.o.type === 'window' ? H : c.o.h, c.o.id]); t = c.t1; }
    if (t < 1) segs.push([t, 1, 0]);
    // façades on C/ Santa Bárbara (and the chamfer) stand on the lower street: stone plinth from the pavement up
    const low = Math.min(e.a2[1], e.b2[1]) < 5 ? -RAMP.rise + 0.12 : 0;
    for (const [s0, s1, yb, oid] of segs) {
      const A = lerp2(e.a2, e.b2, s0), Bp = lerp2(e.a2, e.b2, s1);
      if (low < 0 && yb !== 0 && oid !== 'vehicle') {
        groups.context.add(segBox(A, Bp, 0.32, low, 0, facadeStone, ccw ? -0.15 : 0.15));
        // low ventilation grilles under the openings (site photos)
        const gl = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]), ng = Math.max(1, Math.floor(gl / 1.6));
        for (let k = 0; k < ng; k++) { const g0 = lerp2(A, Bp, (k + 0.15) / ng), g1 = lerp2(A, Bp, (k + 0.85) / ng); groups.context.add(segBox(g0, g1, 0.34, low + 0.12, -0.12, grilleMat, ccw ? -0.15 : 0.15)); }
      }
      if (yb === 0) groups.context.add(segBox(A, Bp, 0.05, low, 0.9, facadeStone, ccw ? -off : off));
      groups.context.add(segBox(A, Bp, 0.05, Math.max(yb, 0.9), H + 0.33, facadeRender, ccw ? -off : off));
    }
  }

  // ── openings: entrance storefront (proposed) / garage door (existing), exit doors
  const entrance = OPENINGS.find((o) => o.id === 'vehicle');
  const garageMat = new THREE.MeshStandardMaterial({ color: 0xe8e4da, metalness: 0.3, roughness: 0.5 });
  const garage = segBox(entrance.a, entrance.b, 0.06, -RAMP.rise + 0.12, entrance.h, garageMat, ccw ? 0.15 : -0.15); groups.existing.add(garage);
  for (let k = 1; k < 5; k++) groups.existing.add(segBox(entrance.a, entrance.b, 0.07, k * 0.48 - 0.01, k * 0.48 + 0.01, frameMat, ccw ? 0.15 : -0.15));
  const store = new THREE.Group(); store.name = 'storefront';
  store.add(segBox(entrance.a, entrance.b, 0.03, -RAMP.rise + 0.14, entrance.h - 0.05, MAT.glass, ccw ? 0.15 : -0.15));
  for (let k = 0; k <= 4; k++) { const p = lerp2(entrance.a, entrance.b, k / 4); store.add(segBox([p[0] - 0.03, p[1]], [p[0] + 0.03, p[1]], 0.12, -RAMP.rise + 0.12, entrance.h, frameMat, ccw ? 0.15 : -0.15)); }
  store.add(segBox(entrance.a, entrance.b, 0.14, entrance.h - 0.08, entrance.h, frameMat, ccw ? 0.15 : -0.15));
  store.add(segBox(entrance.a, entrance.b, 0.05, 0.0, 0.025, MAT.accent, ccw ? -0.2 : 0.2));
  groups.partitions.add(store);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.4 });
  for (const o of OPENINGS.filter((x) => x.type === 'exit')) {
    const door = segBox(o.a, o.b, 0.06, 0, o.h, doorMat, ccw ? 0.15 : -0.15); door.userData.exitDoor = o.id; groups.walls.add(door);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.02), new THREE.MeshBasicMaterial({ color: 0x19c25a }));
    const mid = lerp2(o.a, o.b, 0.5); sign.position.copy(V(mid[0], mid[1], o.h + 0.2)); groups.walls.add(sign);
  }

  // ── floor-to-ceiling façade glazing (all street façades): glass, slim black mullions ≈1.2 m, head + sill profiles
  const outN = ccw ? -0.15 : 0.15; // offset toward the middle of the 0.3 m wall band (outward = right of a CCW perimeter)
  // Today (site photos 2026-12-11) every façade opening is closed by a grey perforated roller shutter, sill at the
  // parking floor level; the proposal replaces each shutter with full-height glazing.
  const glazing = new THREE.Group(); glazing.name = 'glazing';
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x8d8f91, map: getTexture('shutter', false), metalness: 0.45, roughness: 0.55 });
  for (const w of WINDOWS) {
    const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    glazing.add(segBox(w.a, w.b, 0.03, 0.0, H, MAT.glass, outN));
    glazing.add(segBox(w.a, w.b, 0.1, H - 0.06, H, frameMat, outN));
    glazing.add(segBox(w.a, w.b, 0.1, 0.0, 0.05, frameMat, outN));
    const nm = Math.max(1, Math.round(len / 1.2));
    for (let k = 0; k <= nm; k++) { const p = lerp2(w.a, w.b, k / nm), q = lerp2(w.a, w.b, Math.min(1, k / nm + 0.05 / len)); glazing.add(segBox(k === nm ? lerp2(w.a, w.b, 1 - 0.05 / len) : p, k === nm ? w.b : q, 0.12, 0, H, frameMat, outN)); }
    const sh = segBox(w.a, w.b, 0.04, 0.0, H, shutterMat, outN); sh.material = shutterMat.clone(); sh.material.map = shutterMat.map.clone(); sh.material.map.needsUpdate = true; sh.material.map.repeat.set(len / 2, 1); groups.existing.add(sh);
    groups.existing.add(segBox(w.a, w.b, 0.2, H - 0.25, H, frameMat, outN)); // shutter box
  }
  groups.partitions.add(glazing);
  // existing garage door jambs: yellow / anthracite bands as on site
  const bandY = new THREE.MeshStandardMaterial({ color: 0xd9b23a, roughness: 0.8 }), bandK = new THREE.MeshStandardMaterial({ color: 0x4a4740, roughness: 0.8 });
  for (const [p0, dir] of [[entrance.a, -1], [entrance.b, 1]]) {
    const ux = (entrance.b[0] - entrance.a[0]), uy = (entrance.b[1] - entrance.a[1]), l = Math.hypot(ux, uy), d = [ux / l * dir, uy / l * dir];
    const q = [p0[0] + d[0] * 0.55, p0[1] + d[1] * 0.55];
    for (let k = 0, z = -RAMP.rise + 0.12; z < H; k++, z += 0.55) groups.existing.add(segBox(p0, q, 0.06, z, Math.min(H, z + 0.55), k % 2 ? bandK : bandY, ccw ? -0.18 : 0.18));
  }

  // ── columns (protected)
  const colMeshes = [];
  // proposal: columns finished in pink micro-cement ("pink concrete"), each grazed by narrow-beam LED uplights
  const colFinish = { existing: { color: 0xa9a59d }, proposed: { color: 0xd9a99c } };
  const lightFx = new THREE.Group(); lightFx.name = 'lightfx'; groups.features.add(lightFx);
  // brand materials (MAXI X): recoloured live by the brand-concept switcher in main.js
  const brand = {
    neonMat: new THREE.MeshBasicMaterial({ color: 0xf3c98b, toneMapped: false }),
    haloMat: new THREE.MeshBasicMaterial({ color: 0xf3c98b, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }),
    washMat: new THREE.MeshBasicMaterial({ map: getTexture('pool'), color: 0xf3c98b, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    inlayMat: new THREE.MeshBasicMaterial({ map: getTexture('xmark'), color: 0xf3c98b, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    floorXMat: new THREE.MeshBasicMaterial({ map: getTexture('xmark'), color: 0xf3c98b, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    metalMat: new THREE.MeshStandardMaterial({ color: 0xc9a46a, metalness: 0.85, roughness: 0.32 }),
    graphite: new THREE.MeshStandardMaterial({ color: 0x1d1e21, metalness: 0.55, roughness: 0.45 }),
    textMats: [], haloTextMats: [], lineMats: [],
  };
  const upMat = new THREE.MeshBasicMaterial({ map: getTexture('scallop'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 1.0 });
  const uplightBody = new THREE.MeshStandardMaterial({ color: 0x111113, metalness: 0.7, roughness: 0.4 });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff0dc, toneMapped: false });
  // the X on columns only at a few landmarks (client: not on every column): gates, walkway, tunnel entrance, north aisle, powerlifting
  const X_COLUMNS = new Set(['C22', 'C21', 'C27', 'C09', 'C02']);
  for (const c of COLUMNS) {
    if (c.kind !== 'column') continue;
    for (const [nx, nz, wd] of [[1, 0, c.d], [-1, 0, c.d], [0, 1, c.w], [0, -1, c.w]]) {
      const hx = nx * (c.w / 2 + 0.004), hz = nz * (c.d / 2 + 0.004);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(wd, H * 0.92), upMat); const p = V(c.c[0], c.c[1], H * 0.46);
      pl.position.set(p.x + hx, p.y, p.z + hz); pl.rotation.y = Math.atan2(nx, nz); pl.userData.noBatch = true; lightFx.add(pl);
      const fx = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.02, 16), uplightBody); const q = V(c.c[0], c.c[1], 0.01);
      fx.position.set(q.x + nx * (c.w / 2 + 0.09), 0.012, q.z + nz * (c.d / 2 + 0.09)); lightFx.add(fx);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), lensMat); lens.userData.emissiveFeature = true; lens.rotation.x = -Math.PI / 2; lens.position.set(fx.position.x, 0.023, fx.position.z); lightFx.add(lens);
      if (nx !== 0 && wd >= 0.25 && X_COLUMNS.has(c.id)) { // back-lit X inlay in the column cladding — only on a few landmark columns
        const q2 = Math.min(0.42, wd * 0.8), xi = new THREE.Mesh(new THREE.PlaneGeometry(q2, q2), brand.inlayMat); const p2 = V(c.c[0], c.c[1], 1.95);
        xi.position.set(p2.x + nx * (c.w / 2 + 0.01), p2.y, p2.z); xi.rotation.y = Math.atan2(nx, nz); xi.userData.noBatch = true; lightFx.add(xi);
      }
    }
  }
  for (const c of COLUMNS) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(c.w, H, c.d), concreteExposed);
    m.position.copy(V(c.c[0], c.c[1], H / 2)); m.userData.column = c; groups.columns.add(m); colMeshes.push(m);
    if (!concreteExposed.userData.finish) concreteExposed.userData.finish = colFinish;
  }

  // ── excluded areas (residential core, portal, NE room) — solid neutral volumes; vado as paved floor
  for (const e of EXCLUDED) {
    if (e.id === 'vado') {
      const m = new THREE.Mesh(shapeGeo(e.poly), new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('paving'), roughness: 0.9 }));
      m.position.y = 0.01; groups.excluded.add(m);
      continue;
    }
    const m = new THREE.Mesh(prism(e.poly, 0, H - 0.02), exclMat); // 2 cm under the wall tops: no z-fighting seen from above m.userData.excluded = e; groups.excluded.add(m);
    const lb = label(L(e.name, lang), 'xlabel'); const c = centroid(e.poly); lb.position.copy(V(c[0], c[1], H + 0.1)); lb.userData.always = true; groups.labels.add(lb);
  }
  // existing storage room walls (north + west), door on west
  const st = STORAGE.poly;
  for (const w of [segBox(st[0], st[1], 0.15, 0, H, concreteDark, 0), segBox(st[3], [st[3][0], 21.9], 0.15, 0, H, concreteDark, 0),
    segBox([st[0][0], 22.9], st[0], 0.15, 0, H, concreteDark, 0), segBox([st[0][0], 21.9], [st[0][0], 22.9], 0.15, 2.1, H, concreteDark, 0)]) {
    w.userData.almacen = true; groups.walls.add(w); // hidden in layouts with openAlmacen (proposed)
  }

  // ── EXISTING condition: stall lines, cars, fluorescent battens
  for (const s of STALL_LINES) { const m = new THREE.Mesh(shapeGeo(s), new THREE.MeshBasicMaterial({ color: 0xf5d33c })); m.position.y = 0.02; groups.existing.add(m); }
  const carCols = [0x2b2f36, 0x9aa1a9, 0x7a1f1f, 0x1f2f45, 0xd8d8d4, 0x3b3f2a];
  BAYS.forEach((b, i) => {
    const [len, wid] = { S: [3.9, 1.75], M: [4.4, 1.8], L: [4.8, 1.95] }[b.size];
    const car = buildCar(len, wid, carCols[i % carCols.length]);
    car.position.copy(V(b.c[0], b.c[1], 0)); car.rotation.y = (b.rot * Math.PI) / 180; groups.existing.add(car);
    const lb = label(`P-${b.id}`, 'blabel'); lb.position.copy(V(b.c[0], b.c[1], 1.6)); lb.userData.mode = 'existing'; groups.labels.add(lb);
  });
  const tubeGeos = [];
  for (let X = 2; X < 29; X += 3.2) for (let Y = 3; Y < 35; Y += 4.2) if (pointInPolygon([X, Y], PERIMETER) && !EXCLUDED.some((e) => pointInPolygon([X, Y], e.poly))) { const g = new THREE.BoxGeometry(1.5, 0.05, 0.08); g.translate(X - CX, H - 0.06, -(Y - CY)); tubeGeos.push(g); }
  groups.existing.add(new THREE.Mesh(mergeGeometries(tubeGeos), MAT.ledWhite));
  const existingCeiling = new THREE.Mesh(shapeGeo(PERIMETER), ceilingExisting); existingCeiling.position.y = H - 0.012; existingCeiling.userData.isCeiling = true; groups.existing.add(existingCeiling);

  // ── PROPOSED: partitions and feature surfaces, one sub-group per architecture set (see ARCH in architecture.js)
  const partMat = { solid: solidWall, wet: wetWall, acoustic: solidWall };
  for (const [key, set] of Object.entries(ARCH)) {
  const partG = new THREE.Group(), featG = new THREE.Group(), ctxG = new THREE.Group();
  partG.name = featG.name = ctxG.name = 'arch-' + key; partG.userData.arch = featG.userData.arch = ctxG.userData.arch = key;
  ctxG.userData.proposedOnly = true;
  groups.partitions.add(partG); groups.features.add(featG); groups.context.add(ctxG);
  const PARTITIONS = set.partitions, FEATURES = set.features;
  if (key.startsWith('east')) {
    // glazed main-entrance door set in Exit 1 (replaces the steel exit door), canopy line above
    const o = OPENINGS.find((x) => x.id === 'exit1'), off = ccw ? 0.15 : -0.15;
    partG.add(segBox(o.a, o.b, 0.03, 0.02, o.h - 0.05, MAT.glass, off));
    for (const k of [0, 0.5, 1]) { const p = lerp2(o.a, o.b, k); partG.add(segBox([p[0], p[1] - 0.03], [p[0], p[1] + 0.03], 0.12, 0, o.h, frameMat, off)); }
    partG.add(segBox(o.a, o.b, 0.14, o.h - 0.08, o.h, frameMat, off));
    partG.add(segBox(o.a, o.b, 0.05, 0.0, 0.025, MAT.accent, ccw ? -0.2 : 0.2));
    ctxG.add(segBox(lerp2(o.a, o.b, -0.25), lerp2(o.a, o.b, 1.25), 1.1, o.h + 0.12, o.h + 0.2, frameMat, ccw ? -0.6 : 0.6));
  }
  for (const p of PARTITIONS) {
    for (let i = 0; i < p.pts.length - 1; i++) {
      const a = p.pts[i], b = p.pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
      const cuts = p.doors.map((d) => [((d.a[0] - a[0]) * ux + (d.a[1] - a[1]) * uy), ((d.b[0] - a[0]) * ux + (d.b[1] - a[1]) * uy), d]).filter(([s, e]) => s >= -0.01 && e <= len + 0.01).sort((m, q) => m[0] - q[0]);
      let t0 = 0;
      const P = (s) => [a[0] + ux * s, a[1] + uy * s];
      const seg = (s, e, y0, y1) => {
        if (e - s < 0.01) return;
        if (p.type === 'glass') {
          partG.add(segBox(P(s), P(e), 0.02, y0, y1, MAT.glass));
          partG.add(segBox(P(s), P(e), 0.06, y0, y0 + 0.05, frameMat));
          partG.add(segBox(P(s), P(e), 0.06, y1 - 0.05, y1, frameMat));
        } else partG.add(segBox(P(s), P(e), p.type === 'wet' ? 0.15 : 0.12, y0, y1, partMat[p.type]));
      };
      for (const [s, e, d] of cuts) {
        seg(t0, s, 0, H); seg(s, e, 2.15, H);
        if (p.type === 'glass') partG.add(segBox(P(s + 0.02), P(e - 0.02), 0.03, 0.05, 2.1, MAT.glass));
        else {
          // hinged door leaf, left a little open so the opening reads as a door; frame on both jambs
          const wd = e - s - 0.06, hinge = P(s + 0.03), ang = Math.atan2(uy, ux), open = 0.35;
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(wd, 2.1, 0.045), leafMat);
          leaf.geometry.translate(wd / 2, 1.05, 0);
          leaf.position.copy(V(hinge[0], hinge[1], 0)); leaf.rotation.y = ang + open; partG.add(leaf);
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.12), frameMat);
          handle.geometry.translate(wd - 0.1, 1.02, 0); handle.position.copy(leaf.position); handle.rotation.y = leaf.rotation.y; partG.add(handle);
          for (const q of [s, e]) partG.add(segBox(P(q - 0.03), P(q + 0.03), (p.type === 'wet' ? 0.15 : 0.12) + 0.02, 0, 2.15, frameMat));
        }
        t0 = e;
      }
      seg(t0, len, 0, H);
    }
  }

  // ── PROPOSED: feature surfaces
  for (const f0 of FEATURES) {
    const f = f0.a ? f0 : f0.pts ? { ...f0, a: f0.pts[0], b: f0.pts[1] } : { ...f0, a: f0.c, b: [f0.c[0] + 0.01, f0.c[1]] }; // polyline features have pts, point features c
    const lenF = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
    const mid = lerp2(f.a, f.b, 0.5), ang = Math.atan2(f.b[1] - f.a[1], f.b[0] - f.a[0]);
    const hgt = f.z1 - f.z0;
    if (f.kind === 'mirror') {
      featG.add(segBox(f.a, f.b, 0.02, f.z0, f.z1, mirrorMat));
      // real planar reflection on the room side (f.face = [nx, ny] in plan; otherwise the side that lies in a zone)
      let nx = Math.sin(ang), ny = -Math.cos(ang);
      if (f.face) [nx, ny] = f.face;
      else {
        const inZone = (q) => Object.values(LAYOUTS).some((l) => l.zones.some((z) => pointInPolygon(q, z.poly)));
        if (!inZone([mid[0] + nx * 0.5, mid[1] + ny * 0.5]) && inZone([mid[0] - nx * 0.5, mid[1] - ny * 0.5])) { nx = -nx; ny = -ny; }
      }
      const tw = Math.min(1024, Math.round(lenF * 180)), th = Math.min(1024, Math.round(tw * hgt / lenF));
      const r = new PlanarMirror(new THREE.PlaneGeometry(lenF, hgt), { textureWidth: tw, textureHeight: th, color: 0xc4c8cc, clipBias: 0.003 });
      r.position.copy(V(mid[0] + nx * 0.016, mid[1] + ny * 0.016, (f.z0 + f.z1) / 2)); r.rotation.y = Math.atan2(nx, -ny);
      r.userData.noBatch = true; r.visible = false; featG.add(r); reflectors.push(r);
    }
    else if (f.kind === 'backdrop') {
      // dark panel with vertical walnut slats and an amber LED reveal around it
      featG.add(segBox(f.a, f.b, 0.03, f.z0, f.z1, frameMat, 0.02));
      const nSl = Math.floor(lenF / 0.09);
      for (let k = 0; k < nSl; k++) { const p0 = lerp2(f.a, f.b, (k * 0.09 + 0.01) / lenF), p1 = lerp2(f.a, f.b, (k * 0.09 + 0.06) / lenF); featG.add(segBox(p0, p1, 0.035, f.z0 + 0.05, f.z1 - 0.05, MAT.woodDark ?? leafMat, 0.045)); }
      featG.add(segBox(f.a, f.b, 0.02, f.z1 - 0.03, f.z1, MAT.led, 0.05));
      featG.add(segBox(f.a, f.b, 0.02, f.z0 + 0.02, f.z0 + 0.05, MAT.led, 0.05));
    }
    else if (f.kind === 'screen') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(lenF, hgt, 0.04), new THREE.MeshBasicMaterial({ map: mediaTexture(f.id === 'media-wall' ? 'cardio' : key.startsWith('east') ? 'maxi' : 'brand'), toneMapped: false }));
      m.position.copy(V(mid[0], mid[1], (f.z0 + f.z1) / 2)); m.rotation.y = ang; m.userData.emissiveFeature = true; featG.add(m);
    } else if (f.kind === 'ledwall') {
      const geos = [];
      for (let s = 0.3; s < lenF; s += 0.55) { const p = lerp2(f.a, f.b, s / lenF); const g = new THREE.BoxGeometry(0.06, hgt, 0.05); g.translate(p[0] - CX + 0.08, (f.z0 + f.z1) / 2, -(p[1] - CY)); geos.push(g); }
      const m = new THREE.Mesh(mergeGeometries(geos), MAT.led); m.userData.accentLed = true; featG.add(m);
    } else if (f.kind === 'greenwall') {
      // living wall: dark backing, oak frame, dense leaf clusters in three greens, grow-light strip on top
      const nx = Math.sin(ang), ny = -Math.cos(ang); // front normal (plan)
      featG.add(segBox(f.a, f.b, 0.05, f.z0, f.z1, frameMat, 0.06 * Math.sign(1)));
      const oak = new THREE.MeshStandardMaterial({ color: 0xb98d5c, roughness: 0.6 });
      for (const z of [f.z0, f.z1 - 0.05]) featG.add(segBox(f.a, f.b, 0.12, z, z + 0.05, oak, 0));
      const greens = [0x2f5a2b, 0x4a7d3a, 0x6c9c4a].map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, flatShading: true }));
      const geos = [[], [], []]; let r = 11; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
      const n = Math.round(lenF * (f.z1 - f.z0) * 150);
      for (let k = 0; k < n; k++) {
        const t = rnd(), z = f.z0 + 0.08 + rnd() * (f.z1 - f.z0 - 0.2), p = lerp2(f.a, f.b, t), d = 0.05 + rnd() * 0.09;
        const g = new THREE.IcosahedronGeometry(0.035 + rnd() * 0.04, 0); g.scale(1, 0.7 + rnd() * 0.5, 0.6);
        g.translate(p[0] + nx * d - CX, z, -(p[1] + ny * d - CY)); geos[k % 3].push(g);
      }
      geos.forEach((gs, i) => { if (gs.length) featG.add(new THREE.Mesh(mergeGeometries(gs), greens[i])); });
      featG.add(segBox(f.a, f.b, 0.03, f.z1 + 0.02, f.z1 + 0.05, MAT.ledWhite, 0.12));
    } else if (f.kind === 'floorline') {
      // painted floor stripe (0.1 m) with rounded joints, just above the floor finish
      const mat = new THREE.MeshBasicMaterial({ color: f.color, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }); if (f.brand) brand.lineMats.push(mat);
      const LW = f.width || 0.1;
      const geos = [];
      for (const pl of [f.pts, ...(f.branches || [])]) for (let k = 0; k < pl.length; k++) {
        const p = V(pl[k][0], pl[k][1], 0.017);
        const d = new THREE.CircleGeometry(LW / 2, 12); d.rotateX(-Math.PI / 2); d.translate(p.x, p.y, p.z); geos.push(d);
        if (k + 1 < pl.length) { const a = pl[k], b = pl[k + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const g = new THREE.PlaneGeometry(len, LW); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(b[1] - a[1], b[0] - a[0])); const m = V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.017); g.translate(m.x, m.y, m.z); geos.push(g); }
      }
      // arrowheads at the line end(s)
      if (!f.noArrows) for (const pl of [f.pts, ...(f.branches || [])]) { const a = pl[pl.length - 2], b = pl[pl.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const sh = new THREE.Shape([new THREE.Vector2(0.28, 0), new THREE.Vector2(-0.05, 0.2), new THREE.Vector2(-0.05, -0.2)]);
        const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.rotateY(an); const p = V(b[0], b[1], 0.018); g.translate(p.x, p.y, p.z); geos.push(g); }
      featG.add(new THREE.Mesh(mergeGeometries(geos.map((g) => g.index ? g.toNonIndexed() : g)), mat));
    } else if (f.kind === 'neonx') {
      // dark feature panel with a big neon "X" (two crossing LED tubes) + a coloured light wash on the floor in front
      const [nx, ny] = f.face, w = lenF, h = f.z1 - f.z0, g = new THREE.Group();
      if (f.panel !== false) g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.7 })));
      if (f.style === 'halo') { // cut-metal X on stand-offs, LEDs behind it: light washes the wall, nobody looks into a light source
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.15, h * 1.15), brand.inlayMat); gl.position.z = 0.025; g.add(gl);
        for (const cv of xCurves(h * 0.84)) { const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 96, 0.032, 10, false), brand.metalMat); m.position.z = 0.07; m.scale.z = 0.45; g.add(m); }
      } else addX(g, h * 0.84, 0.05, { brand }); // the curved MAXI X (geometry in src/data/brand.js)
      g.position.copy(V(mid[0] + nx * 0.06, mid[1] + ny * 0.06, (f.z0 + f.z1) / 2)); g.rotation.y = Math.atan2(nx, -ny); featG.add(g);
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, 2.4), brand.washMat);
      if (f.wash === false) wash.visible = false;
      wash.rotation.x = -Math.PI / 2; wash.rotation.z = Math.atan2(nx, -ny); wash.position.copy(V(mid[0] + nx * 1.0, mid[1] + ny * 1.0, 0.025)); wash.userData.noBatch = true; featG.add(wash);
    } else if (f.kind === 'halotype') {
      // back-lit cut-metal letters on 40 mm stand-offs: the LEDs face the wall, so runners see a glow, never a light source
      const [nx, ny] = f.face, w = lenF, h = f.z1 - f.z0, g = new THREE.Group(), tx = haloTextTextures(f.text, { px: f.px || 150, w: Math.min(8192, Math.round((256 * lenF) / (f.z1 - f.z0))) });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h + 0.5, 0.03), new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.85 })));
      const glowMat = new THREE.MeshBasicMaterial({ map: tx.glow, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
      brand.haloTextMats.push(glowMat);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h * 1.6), glowMat); gl.position.z = 0.02; g.add(gl);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx.face, alphaTest: 0.5, color: 0x2a2724, metalness: 0.8, roughness: 0.35 }));
      face.position.z = 0.06; g.add(face);
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx.face, alphaTest: 0.5, color: 0x16140f, metalness: 0.6, roughness: 0.5 }));
      edge.position.z = 0.045; g.add(edge);
      g.position.copy(V(mid[0] + nx * 0.02, mid[1] + ny * 0.02, (f.z0 + f.z1) / 2)); g.rotation.y = Math.atan2(nx, -ny); featG.add(g);
    } else if (f.kind === 'xmonument') {
      // monumental MAXI X: graphite feature wall, 3D X in brushed champagne metal with a neon face, halo and floor wash; double-sided
      const [nx, ny] = f.face, w = lenF, h = f.z1 - f.z0, g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), brand.graphite));
      for (const sd of f.double ? [1, -1] : [1]) {
        const back = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.15, h * 1.15), brand.inlayMat); back.position.z = sd * 0.062; if (sd < 0) back.rotation.y = Math.PI; back.material = brand.inlayMat; back.scale.set(1, 1, 1); g.add(back);
        addX(g, h * 0.88, sd * 0.16, { core: 0.038, halo: 0.1, metal: 0.06, brand });
        for (const yy of [h / 2 - 0.02, -h / 2 + 0.04]) { const led = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.018, 0.01), brand.neonMat); led.position.set(0, yy, sd * 0.065); g.add(led); }
        const wash = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.05, 2.2), brand.washMat); wash.rotation.x = -Math.PI / 2; wash.rotation.z = Math.atan2(sd * nx, -sd * ny);
        wash.position.copy(V(mid[0] + sd * nx * 1.0, mid[1] + sd * ny * 1.0, 0.026)); wash.userData.noBatch = true; featG.add(wash);
      }
      g.position.copy(V(mid[0], mid[1], (f.z0 + f.z1) / 2)); g.rotation.y = Math.atan2(nx, -ny); featG.add(g);
    } else if (f.kind === 'xportal') {
      // entrance portal: graphite jambs + lintel lining the door, champagne LED reveal, the X in the lintel
      const [nx, ny] = f.face, w = lenF, g = new THREE.Group(), d = 0.3, jw = 0.14, hl = H - f.z0;
      for (const sx of [-1, 1]) { const j = new THREE.Mesh(new THREE.BoxGeometry(jw, H - 0.01, d), brand.graphite); j.position.set(sx * (w / 2 + jw / 2), (H - 0.01) / 2, 0); g.add(j);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, f.z0 - 0.05, 0.03), brand.neonMat); led.position.set(sx * (w / 2 + 0.004), (f.z0 - 0.05) / 2 + 0.02, d / 2 - 0.03); g.add(led); }
      const head = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * jw, hl - 0.01, d), brand.graphite); head.position.set(0, f.z0 + (hl - 0.01) / 2, 0); g.add(head);
      const ledH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, 0.03), brand.neonMat); ledH.position.set(0, f.z0 - 0.004, d / 2 - 0.03); g.add(ledH);
      const xg = new THREE.Group(); addX(xg, hl * 0.72, 0, { core: 0.014, halo: 0.035, brand }); xg.position.set(0, f.z0 + hl / 2, d / 2 + 0.02); g.add(xg);
      g.position.copy(V(mid[0] + nx * (d / 2 + 0.05), mid[1] + ny * (d / 2 + 0.05), 0)); g.rotation.y = Math.atan2(nx, -ny); featG.add(g);
    } else if (f.kind === 'ceilx') {
      // suspended X light sculpture: flat neon X under the slats, on 4 steel cables
      const g = new THREE.Group(), sz = f.size, hy = H - (f.drop ?? 0.42);
      const xg = new THREE.Group(); addX(xg, sz, 0, { core: 0.028, halo: 0.08, metal: 0.04, brand }); xg.rotation.x = -Math.PI / 2; g.add(xg);
      const cab = new THREE.MeshBasicMaterial({ color: 0x222222 });
      for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, H - hy, 6), cab); cb.position.set(sx * sz * 0.47, (H - hy) / 2, -sy * sz * 0.5); g.add(cb); }
      g.position.copy(V(f.c[0], f.c[1], hy)); g.rotation.y = ((f.rot || 0) * Math.PI) / 180; featG.add(g);
    } else if (f.kind === 'floorx') {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(f.size, f.size), brand.floorXMat); m.rotation.x = -Math.PI / 2; m.rotation.z = ((f.rot || 0) * Math.PI) / 180;
      m.position.copy(V(f.c[0], f.c[1], 0.026)); m.userData.noBatch = true; featG.add(m);
    } else if (f.kind === 'wallarrow') {
      const [nx, ny] = f.face, w = lenF, h = f.z1 - f.z0;
      const t = arrowTexture(f.text, f.color, f.dir, w / h);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      pl.position.copy(V(mid[0] + nx * 0.085, mid[1] + ny * 0.085, (f.z0 + f.z1) / 2)); pl.rotation.y = Math.atan2(nx, -ny); featG.add(pl);
    } else if (f.kind === 'pendants') {
      const cable = new THREE.MeshBasicMaterial({ color: 0x111111 });
      const glow = new THREE.MeshStandardMaterial({ color: 0xffe2b8, emissive: 0xffb866, emissiveIntensity: 2.2, roughness: 0.3 });
      const shade = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide });
      for (let k = 0; k < f.count; k++) {
        const p = lerp2(f.a, f.b, f.count > 1 ? k / (f.count - 1) : 0.5), q = V(p[0], p[1], 0);
        const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, H - f.z0 - 0.25, 6), cable); cb.position.set(q.x, (H + f.z0 + 0.25) / 2, q.z); featG.add(cb);
        const sh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.22, 24, 1, true), shade); sh.position.set(q.x, f.z0 + 0.2, q.z); featG.add(sh);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), glow); bulb.position.set(q.x, f.z0 + 0.1, q.z); bulb.userData.emissiveFeature = true; featG.add(bulb);
      }
    } else if (f.kind === 'hangsign') {
      // double-sided suspended sign (or wall-mounted when f.wall): black panel, white type, amber sub-line + LED edge
      const w = lenF, h = f.z1 - f.z0, g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), frameMat));
      for (const [txt, sub, side] of [[f.text, f.sub, 1], [f.back, f.backSub, -1]]) {
        if (!txt) continue;
        const t = textTexture(txt, { w: 2048, h: Math.round(2048 * h / w), color: '#ffffff', font: '800 110px Inter, Arial, sans-serif', sub, subColor: '#ffb000', spacing: 6, bg: '#0e0f11', glow: false });
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.03, h - 0.03), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
        pl.position.z = side * 0.026; if (side < 0) pl.rotation.y = Math.PI; pl.userData.emissiveFeature = true; g.add(pl);
      }
      const edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, 0.055), MAT.accent); edge.position.y = -h / 2 - 0.006; g.add(edge);
      if (!f.wall) for (const sx of [-1, 1]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, H - f.z1, 6), frameMat); rod.position.set(sx * (w / 2 - 0.08), h / 2 + (H - f.z1) / 2, 0); g.add(rod); }
      const nx = Math.sin(ang), ny = -Math.cos(ang), off = f.wall ? 0.12 : 0;
      g.position.copy(V(mid[0] + nx * off, mid[1] + ny * off, (f.z0 + f.z1) / 2)); g.rotation.y = ang; featG.add(g);
    } else if (['typography', 'brandwall', 'facade', 'wayfinding'].includes(f.kind)) {
      const t = f.kind === 'brandwall' || f.kind === 'facade' ? brandTexture(f.text, { px: f.kind === 'facade' ? 120 : 150 }) : textTexture(f.text, { w: 2048, h: 256, color: '#ffffff', font: `800 ${f.kind === 'facade' ? 120 : 150}px Inter, Arial, sans-serif`, spacing: 18, bg: f.kind === 'facade' || f.kind === 'brandwall' ? '#0d0d0f' : 'rgba(0,0,0,0)' });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(lenF, hgt), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
      const off = f.kind === 'facade' ? -0.38 : 0.06;
      plane.position.copy(V(mid[0] - Math.sin(ang) * off, mid[1] + Math.cos(ang) * off, (f.z0 + f.z1) / 2));
      plane.rotation.y = ang + (f.kind === 'typography' ? Math.PI : 0) + (f.kind === 'brandwall' ? Math.PI : 0);
      plane.userData.emissiveFeature = true; if (f.kind !== 'wayfinding') brand.textMats.push(plane.material);
      (f.kind === 'facade' ? ctxG : featG).add(plane);
      if (f.kind === 'facade') { const fs = plane; fs.userData.proposedOnly = true; }
    }
  }
  }

  // ── PROPOSED: ceiling + acoustic baffles + linear LEDs + exposed ducts
  const ceiling = new THREE.Mesh(shapeGeo(PERIMETER), ceilingMat); ceiling.position.y = H - 0.012; ceiling.userData.isCeiling = true; groups.ceiling.add(ceiling);
  const baffleMat = new THREE.MeshStandardMaterial({ color: 0x222326, roughness: 1 });
  const ductMat = new THREE.MeshStandardMaterial({ color: 0x9a9da3, metalness: 0.9, roughness: 0.35 });
  const ductGeo = [];
  const duct = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const A = V(...pts[i], H - 0.32), B = V(...pts[i + 1], H - 0.32), len = A.distanceTo(B); const g = new THREE.CylinderGeometry(0.2, 0.2, len, 24); g.rotateZ(Math.PI / 2); g.rotateY(-Math.atan2(B.z - A.z, B.x - A.x)); g.translate((A.x + B.x) / 2, A.y, (A.z + B.z) / 2); ductGeo.push(g); } };
  duct([[2.4, 13.6], [2.4, 29.6], [26.5, 29.6]]); duct([[2.4, 13.6], [24.2, 13.6]]); duct([[13.3, 13.6], [13.3, 8.0]]);
  groups.ceilingFit.add(new THREE.Mesh(mergeGeometries(ductGeo), ductMat));

  // ── zone-dependent proposed items (per layout)
  const layoutData = {};
  const poolMat = new THREE.MeshBasicMaterial({ map: getTexture('pool'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.5 });
  // visible light sources: glowing lens + black trim ring on the ceiling, and a soft narrow beam down to the floor
  const downMat = new THREE.MeshBasicMaterial({ color: 0xd9ccb6, toneMapped: false }); // dimmed a touch so the bloom halo stays tight
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x111113, metalness: 0.6, roughness: 0.4 });
  const beamMat = new THREE.MeshBasicMaterial({ map: getTexture('beam'), color: 0xffe2bc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 0.22 });
  for (const lay of Object.values(LAYOUTS)) {
    const lg = new THREE.Group(); lg.name = 'layout-' + lay.id; lg.visible = false;
    const floors = new THREE.Group(), equip = new THREE.Group(), fit = new THREE.Group(), labels = new THREE.Group(), hi = new THREE.Group();
    lg.add(floors, equip, fit, labels, hi);
    const ledWhite = [], ledAmber = [], baffles = [], poolGeos = [], downGeos = [], trimGeos = [], beamGeos = [];
    for (const z of lay.zones) {
      const fin = z.floor || FLOOR_FINISH[z.cat] || 'polished';
      if (fin !== 'polished' && z.id !== 'storage') {
        const texName = fin === 'rubber-heavy' ? ['rubber', true] : [fin === 'rubber' ? 'rubber' : fin];
        const m = new THREE.Mesh(shapeGeo(z.poly), new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture(...texName), roughness: fin === 'terrazzo' ? 0.25 : fin.startsWith('rubber') ? 0.95 : 0.55 }));
        m.position.y = 0.012; floors.add(m);
      }
      // narrow-angle downlights: a regular grid of light pools on the floor (training / arrival / circulation zones)
      if (!['wet', 'staff'].includes(z.cat) && z.id !== 'storage' && z.id !== 'south-exit') {
        const bb = bbox(z.poly), sp = z.cat === 'circulation' ? 2.0 : 2.4;
        for (let x = bb.x0 + sp / 2; x < bb.x1; x += sp) for (let y = bb.y0 + sp / 2; y < bb.y1; y += sp) {
          if (!pointInPolygon([x, y], z.poly) || COLUMNS.some((c) => Math.hypot(c.c[0] - x, c.c[1] - y) < 0.7)) continue;
          const pg = new THREE.PlaneGeometry(0.95, 0.95); pg.rotateX(-Math.PI / 2); const q = V(x, y, 0); pg.translate(q.x, 0.022, q.z); poolGeos.push(pg);
          const dg = new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20); dg.translate(q.x, H - 0.04, q.z); downGeos.push(dg); // lens 4 mm below the trim
          const rg = new THREE.CylinderGeometry(0.135, 0.135, 0.016, 24); rg.translate(q.x, H - 0.028, q.z); trimGeos.push(rg); // trim clear of the ceiling plane
        }
      }
      const hm = new THREE.Mesh(shapeGeo(z.poly), new THREE.MeshBasicMaterial({ color: ZONE_COLORS[z.cat] || 0xffffff, transparent: true, opacity: 0.0, depthWrite: false }));
      hm.position.y = 0.03; hm.userData.zoneId = z.id; hi.add(hm);
      // lighting runs along the long axis of the zone bbox
      const bb = bbox(z.poly), horiz = bb.x1 - bb.x0 >= bb.y1 - bb.y0;
      const amber = ['arrival', 'recovery', 'mobility', 'studio'].includes(z.cat);
      const sp = z.cat === 'circulation' ? 99 : 1.8;
      if (z.id !== 'tunnel' && z.id !== 'storage') {
        for (let o = (horiz ? bb.y0 : bb.x0) + 0.9; o < (horiz ? bb.y1 : bb.x1) - 0.5; o += sp) {
          const s0 = (horiz ? bb.x0 : bb.y0) + 0.5, s1 = (horiz ? bb.x1 : bb.y1) - 0.5;
          // clip run to the polygon by sampling
          let start = null;
          for (let s = s0; s <= s1 + 1e-6; s += 0.25) {
            const p = horiz ? [s, o] : [o, s];
            const inside = pointInPolygon(p, z.poly);
            if (inside && start === null) start = s;
            if ((!inside || s + 0.25 > s1) && start !== null) {
              const e = inside ? s : s - 0.25;
              if (e - start > 0.8) {
                const g = new THREE.BoxGeometry(horiz ? e - start : 0.05, 0.035, horiz ? 0.05 : e - start);
                const c = horiz ? [(start + e) / 2, o] : [o, (start + e) / 2];
                g.translate(c[0] - CX, H - 0.36, -(c[1] - CY)); (amber ? ledAmber : ledWhite).push(g);
              }
              start = null;
            }
          }
        }
        // black linear slat ceiling (acoustic): 50 mm slats at 160 mm pitch, all running east–west, clipped to the zone
        if (!['wet', 'staff'].includes(z.cat)) {
          for (let y = bb.y0 + 0.08; y < bb.y1; y += 0.16) {
            let x0 = null;
            for (let x = bb.x0; x <= bb.x1 + 0.2; x += 0.2) {
              const inside = x <= bb.x1 && pointInPolygon([x, y], z.poly);
              if (inside && x0 === null) x0 = x;
              if (!inside && x0 !== null) { const len = x - 0.2 - x0; if (len > 0.3) { const g = new THREE.BoxGeometry(len, 0.12, 0.05); g.translate((x0 + x - 0.2) / 2 - CX, H - 0.085, -(y - CY)); baffles.push(g); } x0 = null; } // slat top 25 mm under the ceiling plane
            }
          }
        }
      }
      // label
      if (!['gallery', 'exit2-lobby', 'cleaning', 'south-exit'].includes(z.id)) {
        const c = z.id === 'tunnel' ? [2.6, 21] : centroid(z.poly);
        const lb = label(L(z.short || z.name, lang).split(/[(—]/)[0].trim()); lb.position.copy(V(c[0], c[1], 2.0)); lb.userData.zoneId = z.id; lb.element.dataset.zone = z.id; labels.add(lb);
      }
    }
    if (ledWhite.length) { const m = new THREE.Mesh(mergeGeometries(ledWhite), MAT.ledWhite); m.userData.ledRun = 'white'; fit.add(m); }
    if (ledAmber.length) { const m = new THREE.Mesh(mergeGeometries(ledAmber), MAT.led); m.userData.ledRun = 'amber'; fit.add(m); }
    if (baffles.length) fit.add(new THREE.Mesh(mergeGeometries(baffles), baffleMat));
    // black track lighting over the main aisles (routes): rail + adjustable spot heads every 1.5 m, aimed alternately
    { const rails = [], heads = [], lenses = [];
      for (const r of lay.routes) {
        const bb = bbox(r.poly), horiz = bb.x1 - bb.x0 >= bb.y1 - bb.y0, len = horiz ? bb.x1 - bb.x0 : bb.y1 - bb.y0;
        if (len < 3) continue;
        const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
        const g = new THREE.BoxGeometry(horiz ? len : 0.04, 0.035, horiz ? 0.04 : len); g.translate(cx - CX, H - 0.16, -(cy - CY)); rails.push(g);
        let k = 0;
        for (let s = 0.75; s < len - 0.4; s += 1.5, k++) {
          const x = horiz ? bb.x0 + s : cx, y = horiz ? cy : bb.y0 + s, side = k % 2 ? 1 : -1;
          const h = new THREE.CylinderGeometry(0.045, 0.055, 0.17, 14); h.rotateX(horiz ? side * 0.6 : 0); h.rotateZ(horiz ? 0 : side * 0.6); h.translate(x - CX, H - 0.28, -(y - CY)); heads.push(h);
          const l = new THREE.CircleGeometry(0.04, 14); l.rotateX(Math.PI / 2); l.rotateX(horiz ? side * 0.6 : 0); l.rotateZ(horiz ? 0 : side * 0.6);
          const off = new THREE.Vector3(0, -0.087, 0).applyEuler(new THREE.Euler(horiz ? side * 0.6 : 0, 0, horiz ? 0 : side * 0.6));
          l.translate(x - CX + off.x, H - 0.28 + off.y, -(y - CY) + off.z); lenses.push(l);
          const st = new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6); st.translate(x - CX, H - 0.21, -(y - CY)); heads.push(st);
        }
      }
      if (rails.length) { const m = new THREE.Mesh(mergeGeometries(rails), trimMat); m.userData.noBatch = true; lg.add(m); }
      if (heads.length) { const m = new THREE.Mesh(mergeGeometries(heads), trimMat); m.userData.noBatch = true; lg.add(m); }
      if (lenses.length) { const m = new THREE.Mesh(mergeGeometries(lenses), downMat); m.userData.noBatch = true; lg.add(m); }
    }
    if (poolGeos.length) { const m = new THREE.Mesh(mergeGeometries(poolGeos), poolMat); m.userData.noBatch = true; m.userData.lightPool = true; floors.add(m); }
    if (downGeos.length) { const m = new THREE.Mesh(mergeGeometries(downGeos), downMat); m.userData.emissiveFeature = true; m.userData.noBatch = true; lg.add(m); }
    if (trimGeos.length) { const m = new THREE.Mesh(mergeGeometries(trimGeos), trimMat); m.userData.noBatch = true; lg.add(m); }
    if (beamGeos.length) { const m = new THREE.Mesh(mergeGeometries(beamGeos), beamMat); m.userData.noBatch = true; m.userData.lightBeam = true; m.renderOrder = 5; lg.add(m); }
    // equipment
    const items = [];
    lay.items.forEach((it, idx) => {
      const s = spec(it.k);
      const g = new THREE.Group();
      const model = buildModel(s); g.add(model);
      if (s.cat !== 'floor') g.add(contactShadow(s.w, s.d));
      g.position.copy(V(it.x, it.y, s.on === 'platform' ? 0.05 : 0)); g.rotation.y = (it.r * Math.PI) / 180;
      const z = lay.zones.find((zz) => zz.id === it.z);
      g.userData = { item: it, idx, spec: s, zone: z, layout: lay.id, selectable: true };
      equip.add(g); items.push(g);
    });
    // demountable steel deck levelling the vehicle ramp (no structural work): equipment platform behind the street
    // window + exit lane whose deck ends in a short stair down the remaining ramp to C/ Santa Bárbara
    if (lay.rampDeck) {
      const rd = lay.rampDeck, zAt = (y) => ((-RAMP.rise + 0.12) * (rb.y1 - y)) / (rb.y1 - 1.13);
      const fascia = new THREE.MeshStandardMaterial({ color: 0x151517, metalness: 0.6, roughness: 0.45 });
      const top = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('rubber'), roughness: 0.95 });
      const slab = (x0, x1, y0, y1, zTop, mat = fascia) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, zTop + 0.85, y1 - y0), [mat, mat, top, mat, mat, mat]); m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, (zTop - 0.85) / 2)); lg.add(m); };
      const bd = bbox(rd.deck), [lx0, lx1] = rd.lane;
      slab(bd.x0, bd.x1, bd.y0, bd.y1, -0.003);
      slab(lx0, lx1, rd.stairTop, bd.y1, -0.003);
      const yb = rd.stairTop - rd.risers * 0.3, rh = -zAt(yb) / rd.risers;
      for (let k = 1; k < rd.risers; k++) {
        const y1 = rd.stairTop - (k - 1) * 0.3, y0 = rd.stairTop - k * 0.3; slab(lx0, lx1, y0, y1, -k * rh);
        const n = new THREE.Mesh(new THREE.BoxGeometry(lx1 - lx0 - 0.1, 0.012, 0.025), brand.neonMat); n.position.copy(V((lx0 + lx1) / 2, y0 + 0.02, -k * rh + 0.003)); lg.add(n); // lit nosing
      }
      { const n = new THREE.Mesh(new THREE.BoxGeometry(lx1 - lx0 - 0.1, 0.012, 0.025), brand.neonMat); n.position.copy(V((lx0 + lx1) / 2, rd.stairTop + 0.02, 0.003)); lg.add(n); }
      // frameless glass guard + steel handrail along the deck edge where it stands above the lane / stair
      lg.add(segBox([lx0, bd.y0 + 0.05], [lx0, rd.stairTop], 0.02, zAt(bd.y0) + 0.1, 1.1, MAT.glass));
      lg.add(segBox([lx0, bd.y0 + 0.05], [lx0, rd.stairTop], 0.05, 1.06, 1.1, fascia));
      lg.add(segBox([lx1 - 0.05, yb], [lx1 - 0.05, rd.stairTop + 0.3], 0.04, 0.85 + zAt(yb), 0.9, fascia)); // wall handrail
    }
    layoutData[lay.id] = { group: lg, items, floors, equip, fit, labels, hi };
    root.add(lg);
  }

  return { root, groups, layoutData, wallMeshes, colMeshes, reflectors, brand, upMat, matSwap: { walls: wallsMatSwap, floor: floorMatSwap, floorMesh: floor, colMat: concreteExposed, colFinish, upMat, poolMat, beamMat }, ceilingMat };
}
