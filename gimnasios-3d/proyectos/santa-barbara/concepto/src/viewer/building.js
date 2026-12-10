// Builds the architectural model (existing + proposed) from the shared data modules.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PERIMETER, EXCLUDED, STORAGE, COLUMNS, OPENINGS, BAYS, STALL_LINES, STREETS } from '../data/site.js';
import { LAYOUTS } from '../data/layouts.js';
import { PARTITIONS, FEATURES, FLOOR_FINISH } from '../data/architecture.js';
import { spec } from '../data/spec.js';
import { pt, area, centroid, bbox, pointInPolygon, polygonArea } from '../data/geom.js';
import { offsetPolygon, ZONE_COLORS } from '../plan/svgplan.js';
import { getTexture, textTexture, mediaTexture } from './textures.js';
import { MAT, buildModel, contactShadow, buildCar } from './models.js';

export const CX = 15, CY = 18.5;
export const V = (X, Y, h = 0) => new THREE.Vector3(X - CX, h, -(Y - CY));
const L = (o, lang) => (o && typeof o === 'object' ? o[lang] ?? o.en : o);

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
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.95, side: THREE.DoubleSide });
  const ceilingExisting = new THREE.MeshStandardMaterial({ color: 0xb5b2ab, map: getTexture('concrete', false), roughness: 0.9, side: THREE.DoubleSide });
  const wallsMatSwap = { proposed: concreteDark, existing: paintExisting };

  // ── street context
  for (const s of STREETS) {
    const m = new THREE.Mesh(shapeGeo(s.poly), new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('asphalt'), roughness: 0.95 }));
    m.position.y = -0.02; groups.context.add(m);
  }
  const sidewalk = [[-2, 1.13], [31, 1.13], [31, -0.6], [-2, -0.6]];
  const sw = new THREE.Mesh(shapeGeo(sidewalk), new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('paving'), roughness: 0.85 }));
  sw.position.y = 0.0; groups.context.add(sw);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.04; groups.context.add(ground);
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
  const floor = new THREE.Mesh(shapeGeo(PERIMETER), floorProposed); groups.floorBase.add(floor);
  const floorMatSwap = { proposed: floorProposed, existing: floorExisting };

  // ── perimeter walls with openings (mitred prisms)
  const n = PERIMETER.length, facadeEdges = [];
  const wallMeshes = [];
  for (let i = 0; i < n; i++) {
    const a = PERIMETER[i], b = PERIMETER[(i + 1) % n], a2 = outer[i], b2 = outer[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const cuts = OPENINGS.map((o) => {
      const t0 = ((o.a[0] - a[0]) * ux + (o.a[1] - a[1]) * uy) / len, t1 = ((o.b[0] - a[0]) * ux + (o.b[1] - a[1]) * uy) / len;
      const d = Math.abs((o.a[0] - a[0]) * uy - (o.a[1] - a[1]) * ux);
      return d < 0.45 && t0 > -0.05 && t1 < 1.05 ? { o, t0: Math.max(0, Math.min(t0, t1)), t1: Math.min(1, Math.max(t0, t1)) } : null;
    }).filter(Boolean).sort((p, q) => p.t0 - q.t0);
    let t = 0;
    const piece = (s0, s1, y0, y1) => {
      const q = [lerp2(a, b, s0), lerp2(a, b, s1), lerp2(a2, b2, s1), lerp2(a2, b2, s0)];
      const m = new THREE.Mesh(prism(q, y0, y1), concreteDark); groups.walls.add(m); wallMeshes.push(m);
    };
    for (const c of cuts) { if (c.t0 > t) piece(t, c.t0, 0, H); piece(c.t0, c.t1, c.o.h, H); t = c.t1; c.o._edge = { a, b, a2, b2, t0: c.t0, t1: c.t1 }; }
    if (t < 1) piece(t, 1, 0, H);
    // façade detection: outward side touches a street
    const mid = lerp2(a2, b2, 0.5);
    const nrm = [mid[0] - (a[0] + b[0]) / 2, mid[1] - (a[1] + b[1]) / 2];
    const probe = [mid[0] + nrm[0] * 2, mid[1] + nrm[1] * 2];
    if (STREETS.some((s) => pointInPolygon(probe, s.poly)) || (probe[1] < 1.1 && probe[0] > 5)) facadeEdges.push({ a2, b2, i, cuts });
  }
  // façade cladding: stone plinth + render, above-street parapet up to slab
  for (const e of facadeEdges) {
    const off = 0.03;
    const segs = []; let t = 0;
    for (const c of e.cuts) { if (c.t0 > t) segs.push([t, c.t0, 0]); segs.push([c.t0, c.t1, c.o.h]); t = c.t1; }
    if (t < 1) segs.push([t, 1, 0]);
    for (const [s0, s1, yb] of segs) {
      const A = lerp2(e.a2, e.b2, s0), Bp = lerp2(e.a2, e.b2, s1);
      if (yb === 0) groups.context.add(segBox(A, Bp, 0.05, 0, 0.9, facadeStone, ccw ? -off : off));
      groups.context.add(segBox(A, Bp, 0.05, Math.max(yb, 0.9), H + 0.35, facadeRender, ccw ? -off : off));
    }
  }

  // ── openings: entrance storefront (proposed) / garage door (existing), exit doors
  const entrance = OPENINGS.find((o) => o.id === 'vehicle');
  const garageMat = new THREE.MeshStandardMaterial({ color: 0xe8e4da, metalness: 0.3, roughness: 0.5 });
  const garage = segBox(entrance.a, entrance.b, 0.06, 0, entrance.h, garageMat, ccw ? 0.15 : -0.15); groups.existing.add(garage);
  for (let k = 1; k < 5; k++) groups.existing.add(segBox(entrance.a, entrance.b, 0.07, k * 0.48 - 0.01, k * 0.48 + 0.01, frameMat, ccw ? 0.15 : -0.15));
  const store = new THREE.Group(); store.name = 'storefront';
  store.add(segBox(entrance.a, entrance.b, 0.03, 0.02, entrance.h - 0.05, MAT.glass, ccw ? 0.15 : -0.15));
  for (let k = 0; k <= 4; k++) { const p = lerp2(entrance.a, entrance.b, k / 4); store.add(segBox([p[0] - 0.03, p[1]], [p[0] + 0.03, p[1]], 0.12, 0, entrance.h, frameMat, ccw ? 0.15 : -0.15)); }
  store.add(segBox(entrance.a, entrance.b, 0.14, entrance.h - 0.08, entrance.h, frameMat, ccw ? 0.15 : -0.15));
  store.add(segBox(entrance.a, entrance.b, 0.05, 0.0, 0.025, MAT.accent, ccw ? -0.2 : 0.2));
  groups.partitions.add(store);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.4 });
  for (const o of OPENINGS.filter((x) => x.type === 'exit')) {
    groups.walls.add(segBox(o.a, o.b, 0.06, 0, o.h, doorMat, ccw ? 0.15 : -0.15));
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.02), new THREE.MeshBasicMaterial({ color: 0x19c25a }));
    const mid = lerp2(o.a, o.b, 0.5); sign.position.copy(V(mid[0], mid[1], o.h + 0.2)); groups.walls.add(sign);
  }

  // ── columns (protected)
  const colMeshes = [];
  for (const c of COLUMNS) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(c.w, H, c.d), concreteExposed);
    m.position.copy(V(c.c[0], c.c[1], H / 2)); m.userData.column = c; groups.columns.add(m); colMeshes.push(m);
  }

  // ── excluded areas (residential core, portal, NE room) — solid neutral volumes; vado as paved floor
  for (const e of EXCLUDED) {
    if (e.id === 'vado') {
      const m = new THREE.Mesh(shapeGeo(e.poly), new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture('paving'), roughness: 0.9 }));
      m.position.y = 0.01; groups.excluded.add(m);
      continue;
    }
    const m = new THREE.Mesh(prism(e.poly, 0, H), exclMat); m.userData.excluded = e; groups.excluded.add(m);
    const lb = label(L(e.name, lang), 'xlabel'); const c = centroid(e.poly); lb.position.copy(V(c[0], c[1], H + 0.1)); lb.userData.always = true; groups.labels.add(lb);
  }
  // existing storage room walls (north + west), door on west
  const st = STORAGE.poly;
  groups.walls.add(segBox(st[0], st[1], 0.15, 0, H, concreteDark, 0));
  groups.walls.add(segBox(st[3], [st[3][0], 21.9], 0.15, 0, H, concreteDark, 0));
  groups.walls.add(segBox([st[0][0], 22.9], st[0], 0.15, 0, H, concreteDark, 0));
  groups.walls.add(segBox([st[0][0], 21.9], [st[0][0], 22.9], 0.15, 2.1, H, concreteDark, 0));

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

  // ── PROPOSED: partitions
  const partMat = { solid: solidWall, wet: wetWall, acoustic: solidWall };
  for (const p of PARTITIONS) {
    for (let i = 0; i < p.pts.length - 1; i++) {
      const a = p.pts[i], b = p.pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
      const cuts = p.doors.map((d) => [((d.a[0] - a[0]) * ux + (d.a[1] - a[1]) * uy), ((d.b[0] - a[0]) * ux + (d.b[1] - a[1]) * uy), d]).filter(([s, e]) => s >= -0.01 && e <= len + 0.01).sort((m, q) => m[0] - q[0]);
      let t0 = 0;
      const P = (s) => [a[0] + ux * s, a[1] + uy * s];
      const seg = (s, e, y0, y1) => {
        if (e - s < 0.01) return;
        if (p.type === 'glass') {
          groups.partitions.add(segBox(P(s), P(e), 0.02, y0, y1, MAT.glass));
          groups.partitions.add(segBox(P(s), P(e), 0.06, y0, y0 + 0.05, frameMat));
          groups.partitions.add(segBox(P(s), P(e), 0.06, y1 - 0.05, y1, frameMat));
        } else groups.partitions.add(segBox(P(s), P(e), p.type === 'wet' ? 0.15 : 0.12, y0, y1, partMat[p.type]));
      };
      for (const [s, e, d] of cuts) {
        seg(t0, s, 0, H); seg(s, e, 2.15, H);
        if (p.type === 'glass') groups.partitions.add(segBox(P(s + 0.02), P(e - 0.02), 0.03, 0.05, 2.1, MAT.glass));
        else {
          // hinged door leaf, left a little open so the opening reads as a door; frame on both jambs
          const wd = e - s - 0.06, hinge = P(s + 0.03), ang = Math.atan2(uy, ux), open = 0.35;
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(wd, 2.1, 0.045), leafMat);
          leaf.geometry.translate(wd / 2, 1.05, 0);
          leaf.position.copy(V(hinge[0], hinge[1], 0)); leaf.rotation.y = ang + open; groups.partitions.add(leaf);
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.12), frameMat);
          handle.geometry.translate(wd - 0.1, 1.02, 0); handle.position.copy(leaf.position); handle.rotation.y = leaf.rotation.y; groups.partitions.add(handle);
          for (const q of [s, e]) groups.partitions.add(segBox(P(q - 0.03), P(q + 0.03), (p.type === 'wet' ? 0.15 : 0.12) + 0.02, 0, 2.15, frameMat));
        }
        t0 = e;
      }
      seg(t0, len, 0, H);
    }
  }

  // ── PROPOSED: feature surfaces
  for (const f of FEATURES) {
    const lenF = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
    const mid = lerp2(f.a, f.b, 0.5), ang = Math.atan2(f.b[1] - f.a[1], f.b[0] - f.a[0]);
    const hgt = f.z1 - f.z0;
    if (f.kind === 'mirror') groups.features.add(segBox(f.a, f.b, 0.02, f.z0, f.z1, mirrorMat));
    else if (f.kind === 'screen') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(lenF, hgt, 0.04), new THREE.MeshBasicMaterial({ map: mediaTexture(f.id === 'media-wall' ? 'cardio' : 'brand'), toneMapped: false }));
      m.position.copy(V(mid[0], mid[1], (f.z0 + f.z1) / 2)); m.rotation.y = ang; m.userData.emissiveFeature = true; groups.features.add(m);
    } else if (f.kind === 'ledwall') {
      const geos = [];
      for (let s = 0.3; s < lenF; s += 0.55) { const p = lerp2(f.a, f.b, s / lenF); const g = new THREE.BoxGeometry(0.06, hgt, 0.05); g.translate(p[0] - CX + 0.08, (f.z0 + f.z1) / 2, -(p[1] - CY)); geos.push(g); }
      const m = new THREE.Mesh(mergeGeometries(geos), MAT.led); m.userData.accentLed = true; groups.features.add(m);
    } else if (['typography', 'brandwall', 'facade', 'wayfinding'].includes(f.kind)) {
      const t = textTexture(f.text, { w: 2048, h: 256, color: f.kind === 'wayfinding' ? '#ffffff' : '#ffb000', font: `800 ${f.kind === 'facade' ? 120 : 150}px Inter, Arial, sans-serif`, spacing: 18, bg: f.kind === 'facade' || f.kind === 'brandwall' ? '#0d0d0f' : 'rgba(0,0,0,0)' });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(lenF, hgt), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
      const off = f.kind === 'facade' ? -0.38 : 0.06;
      plane.position.copy(V(mid[0] - Math.sin(ang) * off, mid[1] + Math.cos(ang) * off, (f.z0 + f.z1) / 2));
      plane.rotation.y = ang + (f.kind === 'typography' ? Math.PI : 0) + (f.kind === 'brandwall' ? Math.PI : 0);
      plane.userData.emissiveFeature = true;
      (f.kind === 'facade' ? groups.context : groups.features).add(plane);
      if (f.kind === 'facade') { const fs = plane; fs.userData.proposedOnly = true; }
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
  for (const lay of Object.values(LAYOUTS)) {
    const lg = new THREE.Group(); lg.name = 'layout-' + lay.id; lg.visible = false;
    const floors = new THREE.Group(), equip = new THREE.Group(), fit = new THREE.Group(), labels = new THREE.Group(), hi = new THREE.Group();
    lg.add(floors, equip, fit, labels, hi);
    const ledWhite = [], ledAmber = [], baffles = [];
    for (const z of lay.zones) {
      const fin = FLOOR_FINISH[z.cat] || 'polished';
      if (fin !== 'polished' && z.id !== 'storage') {
        const texName = fin === 'rubber-heavy' ? ['rubber', true] : [fin === 'rubber' ? 'rubber' : fin];
        const m = new THREE.Mesh(shapeGeo(z.poly), new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTexture(...texName), roughness: fin === 'terrazzo' ? 0.25 : fin.startsWith('rubber') ? 0.95 : 0.55 }));
        m.position.y = 0.012; floors.add(m);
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
        // acoustic baffles over training zones
        if (['cardio', 'strength', 'freeweights', 'functional', 'studio'].includes(z.cat)) {
          for (let s = (horiz ? bb.x0 : bb.y0) + 0.3; s < (horiz ? bb.x1 : bb.y1) - 0.2; s += 0.6) {
            const c = horiz ? [s, (bb.y0 + bb.y1) / 2] : [(bb.x0 + bb.x1) / 2, s];
            const span = (horiz ? bb.y1 - bb.y0 : bb.x1 - bb.x0) * 0.8;
            if (!pointInPolygon(c, z.poly)) continue;
            const g = new THREE.BoxGeometry(horiz ? 0.04 : span, 0.28, horiz ? span : 0.04); g.translate(c[0] - CX, H - 0.15, -(c[1] - CY)); baffles.push(g);
          }
        }
      }
      // label
      if (!['gallery', 'exit2-lobby', 'cleaning'].includes(z.id)) {
        const c = z.id === 'tunnel' ? [2.6, 21] : centroid(z.poly);
        const lb = label(L(z.short || z.name, lang).split(/[(—]/)[0].trim()); lb.position.copy(V(c[0], c[1], 2.0)); lb.userData.zoneId = z.id; lb.element.dataset.zone = z.id; labels.add(lb);
      }
    }
    if (ledWhite.length) { const m = new THREE.Mesh(mergeGeometries(ledWhite), MAT.ledWhite); m.userData.ledRun = 'white'; fit.add(m); }
    if (ledAmber.length) { const m = new THREE.Mesh(mergeGeometries(ledAmber), MAT.led); m.userData.ledRun = 'amber'; fit.add(m); }
    if (baffles.length) fit.add(new THREE.Mesh(mergeGeometries(baffles), baffleMat));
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
    layoutData[lay.id] = { group: lg, items, floors, equip, fit, labels, hi };
    root.add(lg);
  }

  return { root, groups, layoutData, wallMeshes, colMeshes, matSwap: { walls: wallsMatSwap, floor: floorMatSwap, floorMesh: floor }, ceilingMat };
}
