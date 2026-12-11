// SKY MONKEY QUEST — ceiling coordination overlay (runtime only; building.js is not modified).
// While the Quest is shown (proposed · layout B), the as-built ducts, LED runs and track rails of layout B are hidden
// and redrawn with the coordination package from src/data/skyquest.js → coordinateCeiling():
//   · flat-oval 600 × 200 duct sections raised over the rig (bottom 2.50 m) with 0.3 m transitions
//   · suspended LED runs stopped 0.30 m short of the rig
//   · track rails (+ spot heads) cut back to 0.35 m from the rig
// When the Quest is hidden again, the originals come back.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as SQ from '../data/skyquest.js?v=mxjd8yy2';

const CX = 15, CY = 18.5;

export function addCeilingCoordination(sbfc) {
  const { scene, LAYOUTS } = sbfc, H = sbfc.state.H || SQ.H;
  const V = (X, Y, h = 0) => new THREE.Vector3(X - CX, h, -(Y - CY));
  const C = SQ.coordinateCeiling(LAYOUTS.B);
  const lg = scene.getObjectByName('layout-B');
  if (!lg) return null;

  // ── find the as-built objects
  let ductMesh = null;
  scene.traverse((o) => {
    if (ductMesh || !o.isMesh || !o.material || !o.material.color) return;
    if (o.material.color.getHex() === 0x9a9da3 && o.material.metalness > 0.8) ductMesh = o;
  });
  const ledSrc = []; lg.traverse((o) => { if (o.isMesh && o.userData.ledRun) ledSrc.push(o); });
  const fit = ledSrc[0] ? ledSrc[0].parent : null;
  const ledMats = new Set(ledSrc.map((o) => o.material));
  const ledBatched = []; if (fit) fit.traverse((o) => { if (o.isMesh && o.userData.batched && ledMats.has(o.material)) ledBatched.push(o); });
  const trackSrc = [];
  for (const o of lg.children) { // rails / heads / lenses: noBatch meshes hanging between H−0.45 and H−0.10
    if (!o.isMesh || !o.userData.noBatch || o.userData.ledRun) continue;
    o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox;
    if (b.max.y < H - 0.1 && b.min.y > H - 0.45) trackSrc.push(o);
  }
  const trimMat = trackSrc[0] ? trackSrc[0].material : new THREE.MeshStandardMaterial({ color: 0x111113, metalness: 0.6, roughness: 0.4 });
  const lensMat = (trackSrc.find((o) => o.material !== trimMat) || {}).material || new THREE.MeshBasicMaterial({ color: 0xd9ccb6, toneMapped: false });

  // ── coordinated ducts
  const ductGeo = [], r = SQ.CEILING.ducts.r, zRound = H - 0.32, zFlat = SQ.DUCT_RAISE.bottom + SQ.DUCT_RAISE.h / 2;
  const tube = (A, B, z0, z1, rx0, ry0, rx1, ry1) => { // elliptical piece from A (plan) to B, section and height lerped
    const n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.02)), slices = (z0 === z1 && rx0 === rx1) ? 1 : n;
    for (let i = 0; i < slices; i++) {
      const t0 = i / slices, t1 = (i + 1) / slices, tm = (t0 + t1) / 2;
      const p0 = [A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0], p1 = [A[0] + (B[0] - A[0]) * t1, A[1] + (B[1] - A[1]) * t1];
      const a = V(...p0, 0), b = V(...p1, 0), len = a.distanceTo(b) + 0.002;
      const g = new THREE.CylinderGeometry(1, 1, len, 28); g.scale(rx0 + (rx1 - rx0) * tm, 1, ry0 + (ry1 - ry0) * tm); // x = width, z = height before turning
      g.rotateX(Math.PI / 2); // axis along z, ellipse: x = width, y = height
      g.rotateY(Math.atan2(b.x - a.x, b.z - a.z));
      g.translate((a.x + b.x) / 2, z0 + (z1 - z0) * tm, (a.z + b.z) / 2); ductGeo.push(g);
    }
  };
  for (const { a, b, raised } of C.ducts) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (s) => [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L];
    const W = SQ.DUCT_RAISE.w / 2, Hh = SQ.DUCT_RAISE.h / 2, tp = SQ.DUCT_RAISE.taper;
    let s = 0;
    for (const [s0, s1] of [...raised].sort((x, y) => x[0] - y[0])) {
      const t0 = Math.max(s, s0 - tp), t1 = Math.min(L, s1 + tp);
      if (t0 > s + 0.01) tube(P(s), P(t0), zRound, zRound, r, r, r, r);
      if (s0 > t0) tube(P(t0), P(s0), zRound, zFlat, r, r, W, Hh);
      tube(P(s0), P(s1), zFlat, zFlat, W, Hh, W, Hh);
      if (t1 > s1) tube(P(s1), P(t1), zFlat, zRound, W, Hh, r, r);
      s = t1;
    }
    if (s < L - 0.01) tube(P(s), P(L), zRound, zRound, r, r, r, r);
  }
  const ducts = new THREE.Mesh(mergeGeometries(ductGeo), ductMesh ? ductMesh.material : new THREE.MeshStandardMaterial({ color: 0x9a9da3, metalness: 0.9, roughness: 0.35 }));
  ducts.name = 'sq-coord-ducts'; ducts.visible = false;
  (ductMesh ? ductMesh.parent : scene).add(ducts);

  // ── trimmed LED runs (same section as building.js: 50 × 35 mm at H − 0.36)
  const ledByMat = new Map();
  for (const run of C.ledRuns) {
    const z = LAYOUTS.B.zones.find((q) => q.id === run.zone), amber = z && ['arrival', 'recovery', 'mobility', 'studio'].includes(z.cat);
    const mat = (ledSrc.find((o) => o.userData.ledRun === (amber ? 'amber' : 'white')) || ledSrc[0] || {}).material; if (!mat) continue;
    const horiz = Math.abs(run.b[0] - run.a[0]) >= Math.abs(run.b[1] - run.a[1]), len = Math.hypot(run.b[0] - run.a[0], run.b[1] - run.a[1]);
    const g = new THREE.BoxGeometry(horiz ? len : 0.05, 0.035, horiz ? 0.05 : len), c = V((run.a[0] + run.b[0]) / 2, (run.a[1] + run.b[1]) / 2, H - 0.36);
    g.translate(c.x, c.y, c.z); if (!ledByMat.has(mat)) ledByMat.set(mat, []); ledByMat.get(mat).push(g);
  }
  const leds = new THREE.Group(); leds.name = 'sq-coord-leds'; leds.visible = false;
  for (const [mat, geos] of ledByMat) leds.add(new THREE.Mesh(mergeGeometries(geos), mat));
  (fit || lg).add(leds);

  // ── trimmed track rails + spot heads (as building.js: rail at H − 0.16, heads every 1.5 m aimed alternately)
  const rails = [], heads = [], lenses = [];
  for (const t of C.trackRails) {
    const horiz = t.horiz, len = t.len, c = [(t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2];
    const g = new THREE.BoxGeometry(horiz ? len : 0.04, 0.035, horiz ? 0.04 : len); const q = V(c[0], c[1], H - 0.16); g.translate(q.x, q.y, q.z); rails.push(g);
    const s0 = horiz ? Math.min(t.a[0], t.b[0]) : Math.min(t.a[1], t.b[1]);
    let k = 0;
    for (let s = 0.4; s < len - 0.3; s += 1.5, k++) {
      const x = horiz ? s0 + s : c[0], y = horiz ? c[1] : s0 + s, side = k % 2 ? 1 : -1, p = V(x, y, 0);
      const h = new THREE.CylinderGeometry(0.045, 0.055, 0.17, 14); h.rotateX(horiz ? side * 0.6 : 0); h.rotateZ(horiz ? 0 : side * 0.6); h.translate(p.x, H - 0.28, p.z); heads.push(h);
      const l = new THREE.CircleGeometry(0.04, 14); l.rotateX(Math.PI / 2); l.rotateX(horiz ? side * 0.6 : 0); l.rotateZ(horiz ? 0 : side * 0.6);
      const off = new THREE.Vector3(0, -0.087, 0).applyEuler(new THREE.Euler(horiz ? side * 0.6 : 0, 0, horiz ? 0 : side * 0.6));
      l.translate(p.x + off.x, H - 0.28 + off.y, p.z + off.z); lenses.push(l);
      const st = new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6); st.translate(p.x, H - 0.21, p.z); heads.push(st);
    }
  }
  const track = new THREE.Group(); track.name = 'sq-coord-track'; track.visible = false;
  if (rails.length) track.add(new THREE.Mesh(mergeGeometries(rails), trimMat));
  if (heads.length) track.add(new THREE.Mesh(mergeGeometries(heads), trimMat));
  if (lenses.length) track.add(new THREE.Mesh(mergeGeometries(lenses), lensMat));
  lg.add(track);

  // ── swap as-built ↔ coordinated
  const originals = [ductMesh, ...ledSrc.filter((o) => o.visible), ...ledBatched, ...trackSrc].filter(Boolean);
  const wasVisible = new Map(originals.map((o) => [o, o.visible]));
  let on = null;
  function setActive(v) {
    if (v === on) return; on = v;
    for (const o of originals) o.visible = v ? false : wasVisible.get(o);
    ducts.visible = leds.visible = track.visible = v;
  }
  return { setActive, changes: C.changes, coordinated: C, found: { duct: !!ductMesh, leds: ledSrc.length, ledBatched: ledBatched.length, track: trackSrc.length } };
}
