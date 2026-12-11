// Procedural equipment & furniture models. Local frame: X = width, Z = depth, user front at -Z, origin = footprint centre on floor.
// Built from catalogue dimensions so every model matches the planning footprint used by the validator.
// Detail level: rounded rectangular steel tubing with end caps, levelling feet, individual selector plates on chrome
// guide rods, cables and pulleys, upholstered pads with rounded edges, consoles with lit screens, rubber grips,
// lathe-turned plates, hex dumbbells and kettlebells. Every part is merged per material (mergeByMaterial / batchStatic),
// so extra detail adds triangles, not draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getTexture } from './textures.js?v=mxj08s3f';
import { DEFAULT_CEILING_HEIGHT as CEIL_H } from '../data/site.js?v=mxj08s3f';

export const MAT = {};
export function initMaterials() {
  const S = (o) => new THREE.MeshStandardMaterial(o);
  Object.assign(MAT, {
    frame: S({ color: 0x17181b, metalness: 0.6, roughness: 0.45 }),
    frameLight: S({ color: 0x3a3c41, metalness: 0.7, roughness: 0.4 }),
    steel: S({ color: 0xb9bcc2, metalness: 1, roughness: 0.28 }),
    chrome: S({ color: 0xdfe3e8, metalness: 1, roughness: 0.12 }),
    pad: S({ color: 0x1b1b1d, roughness: 0.75, map: getTexture('leather') }),
    padAccent: S({ color: 0x2b1a12, roughness: 0.7 }),
    accent: S({ color: 0xff7a1a, emissive: 0xff6a00, emissiveIntensity: 1.6, roughness: 0.4 }),
    accentPaint: S({ color: 0xe0601a, metalness: 0.4, roughness: 0.35 }),
    screen: S({ color: 0x0a0f18, emissive: 0x2a6fff, emissiveIntensity: 0.55, roughness: 0.2 }),
    rubber: S({ color: 0x101012, roughness: 0.9 }),
    plate: S({ color: 0x0e0e10, roughness: 0.6, metalness: 0.2 }),
    stackPlate: S({ color: 0x2c2d31, metalness: 0.8, roughness: 0.32 }),
    cable: S({ color: 0x0b0b0c, metalness: 0.4, roughness: 0.45 }),
    label: S({ color: 0xd9d6cf, emissive: 0x2a2826, emissiveIntensity: 0.4, roughness: 0.6 }),
    wood: S({ color: 0xffffff, map: getTexture('wood'), roughness: 0.55 }),
    woodDark: S({ color: 0x6b4a2e, map: getTexture('wood'), roughness: 0.5 }),
    stone: S({ color: 0x2a2826, roughness: 0.35, metalness: 0.1 }),
    fabric: S({ color: 0x3a3631, roughness: 0.95 }),
    fabricWarm: S({ color: 0x6b4a33, roughness: 0.9 }),
    white: S({ color: 0xe8e6e1, roughness: 0.4 }),
    ceramic: S({ color: 0xf2f2f0, roughness: 0.15 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xbfd8e6, metalness: 0, roughness: 0.05, transmission: 0.9, transparent: true, opacity: 0.25, thickness: 0.02, depthWrite: false }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x5fb6d9, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.7 }),
    turf: S({ color: 0xffffff, map: getTexture('turf'), roughness: 0.95 }),
    mat: S({ color: 0x25262a, roughness: 0.9 }),
    matAccent: S({ color: 0x5a2c12, roughness: 0.9 }),
    led: new THREE.MeshBasicMaterial({ color: 0xffb36b }),
    ledWhite: new THREE.MeshBasicMaterial({ color: 0xfff4e0 }),
  });
  MAT.grip = MAT.rubber;
  MAT.wood.map = MAT.wood.map.clone(); MAT.wood.map.repeat.set(1, 1); MAT.wood.map.needsUpdate = true;
  return MAT;
}

// ── primitives (geometries are cached + shared)
const gcache = new Map();
const G = (k, f) => { if (!gcache.has(k)) gcache.set(k, f()); return gcache.get(k); };
const f3 = (v) => v.toFixed(3);
const Y = new THREE.Vector3(0, 1, 0);
function box(g, w, h, d, m, x = 0, y = 0, z = 0, ry = 0) {
  const mesh = new THREE.Mesh(G(`b${f3(w)},${f3(h)},${f3(d)}`, () => new THREE.BoxGeometry(w, h, d)), m);
  mesh.position.set(x, y, z); mesh.rotation.y = ry; g.add(mesh); return mesh;
}
/** Rounded box: r = edge radius (clamped), seg = rounding segments (1 = chamfer-like, 2 = soft). */
function rbox(g, w, h, d, m, x = 0, y = 0, z = 0, r = 0.012, seg = 1) {
  const rr = Math.max(0.001, Math.min(r, Math.min(w, h, d) * 0.49));
  const mesh = new THREE.Mesh(G(`r${f3(w)},${f3(h)},${f3(d)},${rr.toFixed(4)},${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, rr)), m);
  mesh.position.set(x, y, z); g.add(mesh); return mesh;
}
function cyl(g, r, h, m, x = 0, y = 0, z = 0, axis = 'y', seg = 20, r2 = r) {
  const mesh = new THREE.Mesh(G(`c${r},${r2},${h},${seg}`, () => new THREE.CylinderGeometry(r, r2, h, seg)), m);
  mesh.position.set(x, y, z);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2; if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  g.add(mesh); return mesh;
}
function sph(g, r, m, x = 0, y = 0, z = 0, ws = 16, hs = 12) {
  const mesh = new THREE.Mesh(G(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs)), m);
  mesh.position.set(x, y, z); g.add(mesh); return mesh;
}
/** Torus; axis = the ring's axis of symmetry. */
function tor(g, R, r, m, x = 0, y = 0, z = 0, axis = 'z', seg = 32, arc = Math.PI * 2) {
  const mesh = new THREE.Mesh(G(`o${R},${r},${seg},${arc.toFixed(3)}`, () => new THREE.TorusGeometry(R, r, 8, seg, arc)), m);
  mesh.position.set(x, y, z);
  if (axis === 'x') mesh.rotation.y = Math.PI / 2; if (axis === 'y') mesh.rotation.x = Math.PI / 2;
  g.add(mesh); return mesh;
}
/** Child group with its own transform (parts built in it inherit position + rotation). */
function grp(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }
function orient(mesh, a, b) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  mesh.position.copy(A).add(B).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(Y, B.sub(A).normalize());
  return mesh;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function tube(g, a, b, r, m, seg = 12) {
  const len = dist(a, b);
  const mesh = new THREE.Mesh(G(`t${r},${f3(len)},${seg}`, () => new THREE.CylinderGeometry(r, r, len, seg)), m);
  g.add(orient(mesh, a, b)); return mesh;
}
/** Round bar with rubber end caps. */
function rod(g, a, b, r, m, caps = true) {
  const mesh = tube(g, a, b, r, m, 14); const len = dist(a, b);
  if (caps) for (const s of [-1, 1]) cyl(mesh, r * 1.12, 0.012, MAT.rubber, 0, s * (len / 2 + 0.004), 0, 'y', 14);
  return mesh;
}
/** Rubber hand grip on a bar segment with chrome ferrules. */
function grip(g, a, b, r = 0.019) {
  const mesh = tube(g, a, b, r, MAT.grip, 14); const len = dist(a, b);
  for (const s of [-1, 1]) cyl(mesh, r * 0.92, 0.012, MAT.chrome, 0, s * (len / 2 + 0.006), 0, 'y', 14);
  for (let i = 1; i < 5; i++) cyl(mesh, r * 1.04, 0.006, MAT.rubber, 0, -len / 2 + (i * len) / 5, 0, 'y', 14);
  return mesh;
}
/** Rectangular steel tube A→B (w × h section) with plastic end caps. */
function beam(g, a, b, w, h, m = MAT.frame, caps = true) {
  const len = dist(a, b);
  const mesh = rbox(g, w, len, h, m, 0, 0, 0, Math.min(w, h) * 0.18, 1); orient(mesh, a, b);
  if (caps) for (const s of [-1, 1]) box(mesh, w * 1.02, 0.01, h * 1.02, MAT.rubber, 0, s * (len / 2 + 0.004), 0);
  return mesh;
}
/** Levelling foot: rubber pad + threaded steel stem. */
function feet(g, pts) { for (const [x, z] of pts) { cyl(g, 0.03, 0.018, MAT.rubber, x, 0.009, z, 'y', 12); cyl(g, 0.009, 0.03, MAT.steel, x, 0.03, z, 'y', 8); } }
/** Bolted base plate. */
function basePlate(g, w, d, x, z) { rbox(g, w, 0.012, d, MAT.frame, x, 0.006, z, 0.004); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.011, 0.01, MAT.steel, x + sx * (w / 2 - 0.03), 0.016, z + sz * (d / 2 - 0.03), 'y', 6); }
/** Upholstered pad: soft rounded cushion on a steel backing board, piping line in accent. Built along local axes. */
function pad(g, w, h, d, x, y, z, rx = 0, ry = 0, m = MAT.pad) {
  const p = grp(g, x, y, z, rx, ry);
  rbox(p, w, h, d, m, 0, 0, 0, Math.min(0.035, Math.min(w, h, d) * 0.45), 2);
  // backing board on the thinnest side
  if (h <= d && h <= w) rbox(p, w * 0.92, 0.018, d * 0.92, MAT.frameLight, 0, -h / 2 - 0.009, 0, 0.005);
  else if (d <= w) rbox(p, w * 0.92, h * 0.92, 0.018, MAT.frameLight, 0, 0, d / 2 + 0.009, 0.005);
  return p;
}
/** Console: bezel, lit screen, button row, accent edge, optional cup holders. Screen faces +Z (the user). */
function consoleUnit(g, x, y, z, w, h, tilt, { cups = false, keypad = true } = {}) {
  const c = grp(g, x, y, z, tilt);
  rbox(c, w, h, 0.06, MAT.frame, 0, 0, 0, 0.025, 2);
  box(c, w * 0.68, h * 0.66, 0.004, MAT.rubber, 0, h * 0.08, 0.031);
  box(c, w * 0.62, h * 0.58, 0.004, MAT.screen, 0, h * 0.08, 0.034);
  if (keypad) for (let i = 0; i < 6; i++) cyl(c, Math.min(0.012, w * 0.025), 0.008, i === 5 ? MAT.accent : MAT.steel, -w * 0.25 + i * w * 0.1, -h * 0.34, 0.032, 'z', 10);
  box(c, w * 0.9, 0.006, 0.008, MAT.accent, 0, h / 2 - 0.004, 0.026);
  if (cups) for (const s of [-1, 1]) { cyl(c, 0.042, 0.07, MAT.rubber, s * (w / 2 - 0.02), -h * 0.28, 0.07, 'y', 16); cyl(c, 0.034, 0.072, MAT.frame, s * (w / 2 - 0.02), -h * 0.27, 0.07, 'y', 16); }
  return c;
}
/** Pulley wheel in a side-plate housing; axis = wheel axle. */
function pulley(g, x, y, z, axis = 'x', r = 0.045) {
  cyl(g, r, 0.022, MAT.steel, x, y, z, axis, 20); cyl(g, r * 0.35, 0.03, MAT.chrome, x, y, z, axis, 10);
  const hw = axis === 'x' ? [0.008, r * 2.3, r * 2.3] : [r * 2.3, r * 2.3, 0.008];
  for (const s of [-1, 1]) box(g, hw[0], hw[1], hw[2], MAT.frame, x + (axis === 'x' ? s * 0.016 : 0), y, z + (axis === 'z' ? s * 0.016 : 0));
}
const cableLine = (g, a, b) => tube(g, a, b, 0.0035, MAT.cable, 6);

// lathe-turned weight plate (raised rim, recessed face, hub); axis like cylinders
function plateGeo(r) {
  return G(`pl${r}`, () => {
    const t = 0.018 + r * 0.12, hub = 0.026;
    const P = [[hub, -t * 0.55], [0.062, -t * 0.55], [0.072, -t * 0.28], [r - 0.032, -t * 0.28], [r - 0.016, -t * 0.5], [r, -t * 0.42], [r, t * 0.42], [r - 0.016, t * 0.5], [r - 0.032, t * 0.28], [0.072, t * 0.28], [0.062, t * 0.55], [hub, t * 0.55], [hub, -t * 0.55]];
    return new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a, b)), 28);
  });
}
const plateT = (r) => 0.018 + r * 0.12;
function plateDisc(g, r, x, y, z, axis = 'x', m = MAT.plate) {
  const mesh = new THREE.Mesh(plateGeo(r), m); mesh.position.set(x, y, z);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2; if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  g.add(mesh); cyl(g, 0.03, plateT(r) * 1.12, MAT.chrome, x, y, z, axis, 14); return mesh;
}
/** Plates loaded on a horn/sleeve, largest first, outward along +axis (dir = ±1). */
function plateStack(g, x, y, z, n = 4, axis = 'x', dir = 1) {
  let off = 0;
  for (let i = 0; i < n; i++) { const r = Math.max(0.1, 0.225 - i * 0.03), t = plateT(r); off += t / 2; plateDisc(g, r, x + (axis === 'x' ? dir * off : 0), y + (axis === 'y' ? dir * off : 0), z + (axis === 'z' ? dir * off : 0), axis); off += t / 2 + 0.003; }
  return off;
}
/** Plate horn (sleeve) with stop collar, pointing along axis × dir from (x,y,z). */
function horn(g, x, y, z, len, axis = 'x', dir = 1) {
  const e = [x + (axis === 'x' ? dir * len : 0), y + (axis === 'y' ? dir * len : 0), z + (axis === 'z' ? dir * len : 0)];
  rod(g, [x, y, z], e, 0.025, MAT.chrome, false); cyl(g, 0.026, 0.01, MAT.rubber, ...e, axis, 12);
  cyl(g, 0.045, 0.02, MAT.steel, x + (axis === 'x' ? dir * 0.01 : 0), y + (axis === 'y' ? dir * 0.01 : 0), z + (axis === 'z' ? dir * 0.01 : 0), axis, 16);
}
/** Olympic barbell along X centred at (x,y,z): knurled shaft, collars, sleeves. Returns sleeve start offset. */
function barbell(g, x, y, z, len = 2.2) {
  rod(g, [x - len * 0.3, y, z], [x + len * 0.3, y, z], 0.014, MAT.steel, false);
  for (const s of [-1, 1]) { cyl(g, 0.016, 0.12, MAT.chrome, x + s * 0.07, y, z, 'x', 12); cyl(g, 0.035, 0.03, MAT.chrome, x + s * len * 0.3, y, z, 'x', 18); rod(g, [x + s * (len * 0.3 + 0.015), y, z], [x + s * len / 2, y, z], 0.025, MAT.chrome, false); }
  return len * 0.3 + 0.03;
}
/** Hex dumbbell along X: rubber hex heads, chrome collars, knurled handle. r = head radius. */
function dumbbell(g, x, y, z, r) {
  const hw = 0.03 + r * 0.9;
  for (const s of [-1, 1]) {
    cyl(g, r, hw, MAT.rubber, x + s * (0.07 + hw / 2), y, z, 'x', 6);
    cyl(g, r * 0.72, 0.008, MAT.steel, x + s * (0.07 + hw + 0.002), y, z, 'x', 6);
    cyl(g, 0.024, 0.014, MAT.chrome, x + s * 0.066, y, z, 'x', 12);
  }
  cyl(g, 0.016, 0.13, MAT.steel, x, y, z, 'x', 12); cyl(g, 0.0165, 0.08, MAT.chrome, x, y, z, 'x', 12);
  return 0.07 + hw;
}
/** Kettlebell sitting on (x,y,z): body, flat base, handle, colour band. s = body radius. */
function kettlebell(g, x, y, z, s, band = MAT.accentPaint) {
  sph(g, s, MAT.plate, x, y + s * 0.95, z, 18, 12).scale.set(1, 0.94, 1);
  cyl(g, s * 0.62, 0.01, MAT.plate, x, y + 0.005, z, 'y', 16);
  cyl(g, s * 1.005, s * 0.12, band, x, y + s * 1.05, z, 'y', 24);
  tor(g, s * 0.52, s * 0.11, MAT.plate, x, y + s * 1.75, z, 'z', 18, Math.PI);
  for (const sx of [-1, 1]) tube(g, [x + sx * s * 0.52, y + s * 1.75, z], [x + sx * s * 0.6, y + s * 1.45, z], s * 0.11, MAT.plate, 10);
}
/** Selectorised weight stack: rubber bumpers, n plates on 2 chrome guide rods, head plate, pin, cable, side shrouds, top pulley.
 *  (x, z) = stack centre; h = machine height; width scales with sw. Returns { top, pulleyY }. */
function weightStack(g, x, z, h, sw = 0.3) {
  const pw = sw, pd = 0.12, pt = 0.026, gap = 0.003, n = Math.max(10, Math.round((h * 0.42) / (pt + gap)));
  const rodY0 = 0.08, rodY1 = h * 0.86, base = 0.11;
  for (const s of [-1, 1]) { cyl(g, 0.03, 0.05, MAT.rubber, x + s * pw * 0.28, 0.085, z, 'y', 12); rod(g, [x + s * pw * 0.36, rodY0, z], [x + s * pw * 0.36, rodY1, z], 0.0125, MAT.chrome, false); }
  for (let i = 0; i < n; i++) rbox(g, pw, pt, pd, MAT.stackPlate, x, base + i * (pt + gap) + pt / 2, z, 0.004);
  const top = base + n * (pt + gap);
  rbox(g, pw * 1.04, 0.05, pd * 1.1, MAT.chrome, x, top + 0.03, z, 0.008);
  cyl(g, 0.012, top - base, MAT.chrome, x, base + (top - base) / 2, z - pd / 2 - 0.004, 'y', 8);
  const pinY = base + Math.round(n * 0.45) * (pt + gap) + pt / 2;
  cyl(g, 0.006, 0.09, MAT.chrome, x, pinY, z - pd / 2 - 0.03, 'z', 8); sph(g, 0.018, MAT.accent, x, pinY, z - pd / 2 - 0.08, 12, 8);
  // shrouds + top cap + label
  for (const s of [-1, 1]) { rbox(g, 0.014, rodY1 - 0.05, pd + 0.1, MAT.frameLight, x + s * (pw / 2 + 0.035), (rodY1 + 0.05) / 2, z, 0.006); box(g, 0.004, rodY1 * 0.6, 0.012, MAT.accent, x + s * (pw / 2 + 0.043), rodY1 * 0.5, z - pd / 2 - 0.035); }
  rbox(g, pw + 0.1, 0.04, pd + 0.1, MAT.frame, x, rodY1 + 0.02, z, 0.01);
  box(g, 0.004, 0.22, 0.12, MAT.label, x + (pw / 2 + 0.044), rodY1 * 0.72, z);
  const pulleyY = Math.min(h - 0.08, rodY1 + 0.12);
  cableLine(g, [x, top + 0.06, z], [x, pulleyY, z]); pulley(g, x, pulleyY, z, 'z', 0.05);
  return { top, pulleyY };
}

// shared sub-assemblies
/** Two stabiliser feet (bikes): rounded bar, end caps, levellers, transport wheels at the front. */
function stabilisers(g, w, zs, { wheels = true } = {}) {
  zs.forEach((z, i) => {
    rbox(g, w, 0.055, 0.09, MAT.frame, 0, 0.045, z, 0.025, 2);
    for (const s of [-1, 1]) { box(g, 0.012, 0.05, 0.085, MAT.rubber, s * (w / 2 + 0.004), 0.045, z); }
    feet(g, [[-w / 2 + 0.05, z], [w / 2 - 0.05, z]]);
    if (wheels && i === 0) for (const s of [-1, 1]) cyl(g, 0.035, 0.03, MAT.rubber, s * (w / 2 - 0.12), 0.035, z - 0.04, 'x', 16);
  });
}
/** Crank arms + pedals around (0, y, z), half-width hw. */
function cranks(g, y, z, hw = 0.1, len = 0.17, strap = true) {
  cyl(g, 0.03, hw * 2, MAT.steel, 0, y, z, 'x', 14);
  for (const s of [-1, 1]) {
    const py = y - s * len * 0.6, pz = z + s * len * 0.8;
    beam(g, [s * hw, y, z], [s * hw, py, pz], 0.03, 0.018, MAT.steel, false);
    cyl(g, 0.008, 0.05, MAT.chrome, s * (hw + 0.025), py, pz, 'x', 8);
    rbox(g, 0.1, 0.025, 0.11, MAT.rubber, s * (hw + 0.075), py, pz, 0.008);
    if (strap) rbox(g, 0.09, 0.012, 0.04, MAT.accentPaint, s * (hw + 0.075), py + 0.035, pz + 0.02, 0.005);
  }
}
/** Saddle on a seat post with adjustment knob. */
function saddle(g, x, y, z, postFrom) {
  beam(g, postFrom, [x, y - 0.04, z], 0.035, 0.035, MAT.steel, false);
  cyl(g, 0.022, 0.05, MAT.accent, x, postFrom[1] + 0.02, postFrom[2] + 0.04, 'z', 12);
  const sg = grp(g, x, y, z);
  rbox(sg, 0.2, 0.06, 0.2, MAT.pad, 0, 0, 0.04, 0.028, 2); rbox(sg, 0.1, 0.05, 0.16, MAT.pad, 0, 0.002, -0.12, 0.022, 2);
  rbox(sg, 0.14, 0.02, 0.24, MAT.frame, 0, -0.035, -0.02, 0.006);
}
/** Selectorised base frame + stack + rear upright. Returns layout numbers. */
function selectorFrame(g, s, { stackSide = -1 } = {}) {
  const W = s.w, D = s.d, H = s.h;
  const sw = Math.min(0.3, W * 0.22), stx = stackSide * (W / 2 - sw / 2 - 0.12), stz = D * 0.3, sx0 = -stackSide * W * 0.12;
  for (const z of [-D * 0.44, D * 0.44]) rbox(g, W * 0.94, 0.06, 0.08, MAT.frame, 0, 0.045, z, 0.012);
  for (const x of [-W * 0.47 + 0.04, W * 0.47 - 0.04]) rbox(g, 0.08, 0.06, D * 0.8, MAT.frame, x, 0.045, 0, 0.012);
  feet(g, [[-W * 0.45, -D * 0.44], [W * 0.45, -D * 0.44], [-W * 0.45, D * 0.44], [W * 0.45, D * 0.44]]);
  box(g, W * 0.94, 0.012, 0.012, MAT.accent, 0, 0.08, -D * 0.44 - 0.035);
  const st = weightStack(g, stx, stz, H, sw);
  beam(g, [stx, 0.075, D * 0.44], [stx, H - 0.04, D * 0.44], 0.09, 0.09);
  basePlate(g, 0.16, 0.16, stx, D * 0.44 - 0.02);
  beam(g, [stx, H - 0.06, D * 0.44], [stx, H - 0.06, stz], 0.08, 0.08, MAT.frame);
  return { W, D, H, sw, stx, stz, sx0, ...st };
}

// ── builders keyed by catalogue "model"
const B = {
  treadmill(g, s) {
    const W = s.w, D = s.d;
    for (const sx of [-1, 1]) {
      rbox(g, 0.09, 0.13, D * 0.9, MAT.frameLight, sx * (W / 2 - 0.05), 0.105, 0.04, 0.025, 2);
      rbox(g, 0.1, 0.018, D * 0.74, MAT.steel, sx * (W / 2 - 0.12), 0.177, 0.14, 0.006);
      box(g, 0.07, 0.004, D * 0.72, MAT.rubber, sx * (W / 2 - 0.12), 0.188, 0.14);
      box(g, 0.006, 0.01, D * 0.84, MAT.accent, sx * (W / 2 - 0.003), 0.06, 0.04);
      beam(g, [sx * W * 0.4, 0.17, -D * 0.33], [sx * W * 0.385, 1.15, -D * 0.43], 0.06, 0.09, MAT.frame, false);
      rod(g, [sx * W * 0.41, 1.06, -D * 0.43], [sx * W * 0.41, 1.0, -D * 0.15], 0.018, MAT.steel);
      grip(g, [sx * W * 0.41, 1.045, -D * 0.36], [sx * W * 0.41, 1.006, -D * 0.18], 0.023);
    }
    box(g, W * 0.6, 0.03, D * 0.76, MAT.frame, 0, 0.165, 0.14); box(g, W * 0.58, 0.006, D * 0.76, MAT.rubber, 0, 0.183, 0.14);
    for (let i = 0; i < 14; i++) box(g, W * 0.58, 0.0015, 0.006, MAT.frame, 0, 0.1865, -D * 0.22 + i * D * 0.054);
    for (const z of [-D * 0.24, D / 2 - 0.13]) cyl(g, 0.045, W * 0.6, MAT.steel, 0, 0.16, z, 'x', 16);
    rbox(g, W * 0.92, 0.11, 0.07, MAT.frame, 0, 0.095, D / 2 - 0.045, 0.03, 2);
    rbox(g, W * 0.9, 0.2, 0.42, MAT.frame, 0, 0.14, -D / 2 + 0.25, 0.06, 2);
    for (let i = 0; i < 5; i++) box(g, W * 0.5, 0.004, 0.018, MAT.rubber, 0, 0.242, -D / 2 + 0.12 + i * 0.05);
    box(g, W * 0.9, 0.012, 0.012, MAT.accent, 0, 0.2, -D / 2 + 0.46);
    rod(g, [-W * 0.3, 1.08, -D * 0.385], [W * 0.3, 1.08, -D * 0.385], 0.017, MAT.steel);
    for (const sx of [-1, 1]) box(g, 0.1, 0.032, 0.04, MAT.chrome, sx * W * 0.2, 1.08, -D * 0.385);
    consoleUnit(g, 0, 1.31, -D * 0.445, W * 0.84, 0.42, -0.35, { cups: true });
    feet(g, [[-W / 2 + 0.06, -D / 2 + 0.1], [W / 2 - 0.06, -D / 2 + 0.1], [-W / 2 + 0.06, D / 2 - 0.08], [W / 2 - 0.06, D / 2 - 0.08]]);
  },
  elliptical(g, s) {
    const D = s.d, W = s.w;
    rbox(g, 0.16, 0.1, D * 0.86, MAT.frame, 0, 0.07, 0, 0.03, 2);
    for (const z of [-D * 0.42, D * 0.42]) { rbox(g, W * 0.85, 0.07, 0.11, MAT.frame, 0, 0.05, z, 0.03, 2); feet(g, [[-W * 0.38, z], [W * 0.38, z]]); }
    for (const sx of [-1, 1]) cyl(g, 0.035, 0.03, MAT.rubber, sx * W * 0.3, 0.035, -D * 0.47, 'x', 16);
    // rear drive: shroud, side discs with accent rings, crank arms
    rbox(g, 0.32, 0.5, 0.52, MAT.frame, 0, 0.33, D * 0.3, 0.08, 2);
    for (const sx of [-1, 1]) { cyl(g, 0.24, 0.02, MAT.frameLight, sx * 0.17, 0.36, D * 0.3, 'x', 36); tor(g, 0.24, 0.005, MAT.accentPaint, sx * 0.181, 0.36, D * 0.3, 'x', 40); cyl(g, 0.05, 0.03, MAT.chrome, sx * 0.19, 0.36, D * 0.3, 'x', 16); }
    for (const sx of [-1, 1]) {
      beam(g, [sx * 0.21, 0.36, D * 0.3], [sx * 0.21, 0.27, D * 0.2], 0.04, 0.025, MAT.steel, false);
      beam(g, [sx * 0.18, 0.28, D * 0.2], [sx * 0.15, 0.43, -D * 0.2], 0.05, 0.04, MAT.frameLight);
      const pg = grp(g, sx * 0.14, 0.47, -0.02, 0.06);
      rbox(pg, 0.17, 0.03, 0.4, MAT.frame, 0, -0.02, 0, 0.012); rbox(pg, 0.15, 0.03, 0.36, MAT.rubber, 0, 0.01, 0, 0.012); box(pg, 0.15, 0.04, 0.012, MAT.accent, 0, 0.02, -0.18);
      // moving arm
      beam(g, [sx * 0.15, 0.45, -D * 0.2], [sx * 0.2, 1.04, -D * 0.4], 0.04, 0.04, MAT.steel);
      rod(g, [sx * 0.2, 1.05, -D * 0.4], [sx * 0.29, 1.6, -D * 0.31], 0.02, MAT.steel);
      grip(g, [sx * 0.26, 1.33, -D * 0.355], [sx * 0.29, 1.6, -D * 0.31], 0.024);
    }
    beam(g, [0, 0.1, -D * 0.41], [0, 1.25, -D * 0.44], 0.09, 0.12, MAT.frame);
    cyl(g, 0.045, 0.44, MAT.frameLight, 0, 1.05, -D * 0.41, 'x', 16);
    rod(g, [-0.15, 1.2, -D * 0.39], [0.15, 1.2, -D * 0.39], 0.017, MAT.steel);
    for (const sx of [-1, 1]) box(g, 0.08, 0.03, 0.035, MAT.chrome, sx * 0.1, 1.2, -D * 0.39);
    consoleUnit(g, 0, 1.38, -D * 0.44, 0.46, 0.3, -0.4, { cups: true });
  },
  stair(g, s) {
    const W = s.w, D = s.d;
    rbox(g, W, 0.12, D * 0.95, MAT.frame, 0, 0.06, 0, 0.03, 2);
    feet(g, [[-W / 2 + 0.06, -D / 2 + 0.08], [W / 2 - 0.06, -D / 2 + 0.08], [-W / 2 + 0.06, D / 2 - 0.08], [W / 2 - 0.06, D / 2 - 0.08]]);
    const a = [0, 0.18, D * 0.4], b = [0, 1.45, -D * 0.3];
    for (const sx of [-1, 1]) {
      beam(g, [sx * W * 0.37, a[1], a[2]], [sx * W * 0.37, b[1], b[2]], 0.06, 0.32, MAT.frameLight);
      beam(g, [sx * W * 0.405, a[1] + 0.1, a[2]], [sx * W * 0.405, b[1] + 0.1, b[2]], 0.008, 0.02, MAT.accent, false);
      rod(g, [sx * W * 0.45, 0.12, D * 0.42], [sx * W * 0.45, 1.0, D * 0.33], 0.02, MAT.steel);
      rod(g, [sx * W * 0.45, 1.0, D * 0.33], [sx * W * 0.45, 1.56, -D * 0.33], 0.02, MAT.steel);
      grip(g, [sx * W * 0.45, 1.08, D * 0.24], [sx * W * 0.45, 1.45, -D * 0.2], 0.024);
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6, y = 0.24 + t * 1.12, z = D * 0.33 - t * D * 0.58;
      rbox(g, W * 0.6, 0.04, 0.25, MAT.frame, 0, y, z, 0.01); box(g, W * 0.56, 0.006, 0.22, MAT.rubber, 0, y + 0.023, z - 0.01);
      box(g, W * 0.6, 0.012, 0.014, MAT.accent, 0, y + 0.012, z + 0.125);
      rbox(g, W * 0.56, 0.18, 0.02, MAT.frameLight, 0, y - 0.1, z - 0.11, 0.006);
    }
    rbox(g, W * 0.75, 1.7, 0.2, MAT.frame, 0, 0.97, -D * 0.42, 0.05, 2);
    for (const sx of [-1, 1]) box(g, 0.01, 1.5, 0.012, MAT.accent, sx * W * 0.37, 0.95, -D * 0.42 + 0.1);
    consoleUnit(g, 0, 1.76, -D * 0.35, 0.5, 0.32, -0.4, { cups: true });
  },
  bike(g, s) {
    const W = s.w, D = s.d;
    stabilisers(g, W * 0.9, [-D * 0.38, D * 0.38]);
    beam(g, [0, 0.07, D * 0.38], [0, 0.4, D * 0.04], 0.07, 0.05);
    beam(g, [0, 0.4, D * 0.04], [0, 0.8, D * 0.13], 0.065, 0.065);
    beam(g, [0, 0.07, -D * 0.38], [0, 1.0, -D * 0.29], 0.08, 0.1);
    beam(g, [0, 0.4, D * 0.04], [0, 0.62, -D * 0.33], 0.06, 0.06);
    // flywheel housing
    cyl(g, 0.23, 0.13, MAT.frameLight, 0, 0.42, -D * 0.1, 'x', 36);
    for (const sx of [-1, 1]) { tor(g, 0.23, 0.005, MAT.accentPaint, sx * 0.066, 0.42, -D * 0.1, 'x', 40); cyl(g, 0.07, 0.01, MAT.frame, sx * 0.068, 0.42, -D * 0.1, 'x', 20); }
    cranks(g, 0.36, D * 0.03, 0.09);
    saddle(g, 0, 0.98, D * 0.16, [0, 0.78, D * 0.125]);
    rod(g, [-0.22, 1.05, -D * 0.3], [0.22, 1.05, -D * 0.3], 0.018, MAT.steel, false);
    for (const sx of [-1, 1]) { rod(g, [sx * 0.22, 1.05, -D * 0.3], [sx * 0.2, 1.13, -D * 0.17], 0.018, MAT.steel); grip(g, [sx * 0.215, 1.07, -D * 0.265], [sx * 0.2, 1.13, -D * 0.17]); }
    box(g, 0.1, 0.03, 0.035, MAT.chrome, 0, 1.05, -D * 0.3);
    consoleUnit(g, 0, 1.16, -D * 0.36, 0.3, 0.2, -0.5, { keypad: false });
  },
  spin(g, s) {
    const W = s.w, D = s.d;
    stabilisers(g, W * 0.95, [-D * 0.4, D * 0.38]);
    beam(g, [0, 0.07, D * 0.38], [0, 0.42, 0], 0.07, 0.05);
    beam(g, [0, 0.42, 0], [0, 0.82, D * 0.12], 0.065, 0.065);
    beam(g, [0, 0.42, 0], [0, 0.92, -D * 0.27], 0.07, 0.07);
    beam(g, [0, 0.07, -D * 0.4], [0, 0.45, -D * 0.2], 0.06, 0.05);
    // exposed chrome flywheel with guard and fork
    cyl(g, 0.22, 0.045, MAT.chrome, 0, 0.36, -D * 0.25, 'x', 48); cyl(g, 0.17, 0.05, MAT.frameLight, 0, 0.36, -D * 0.25, 'x', 36); cyl(g, 0.03, 0.12, MAT.steel, 0, 0.36, -D * 0.25, 'x', 12);
    for (const sx of [-1, 1]) beam(g, [sx * 0.045, 0.36, -D * 0.25], [sx * 0.045, 0.7, -D * 0.2], 0.02, 0.04, MAT.frame, false);
    tor(g, 0.235, 0.02, MAT.frame, 0, 0.36, -D * 0.25, 'x', 32, Math.PI * 0.75).rotation.x = Math.PI * 0.1;
    cyl(g, 0.03, 0.08, MAT.accent, 0, 0.98, -D * 0.22, 'y', 14);
    cranks(g, 0.38, D * 0.03, 0.085);
    saddle(g, 0, 0.92, D * 0.15, [0, 0.8, D * 0.12]);
    // bull-horn handlebar
    beam(g, [0, 0.92, -D * 0.27], [0, 1.06, -D * 0.3], 0.04, 0.04, MAT.steel, false);
    rod(g, [-0.22, 1.08, -D * 0.3], [0.22, 1.08, -D * 0.3], 0.017, MAT.steel, false);
    for (const sx of [-1, 1]) { rod(g, [sx * 0.22, 1.08, -D * 0.3], [sx * 0.12, 1.12, -D * 0.45], 0.017, MAT.steel); grip(g, [sx * 0.19, 1.09, -D * 0.35], [sx * 0.12, 1.12, -D * 0.45]); grip(g, [sx * 0.1, 1.08, -D * 0.3], [sx * 0.2, 1.08, -D * 0.3]); }
    consoleUnit(g, 0, 1.13, -D * 0.31, 0.13, 0.09, -0.6, { keypad: false });
  },
  recumbent(g, s) {
    const W = s.w, D = s.d;
    rbox(g, 0.14, 0.1, D * 0.84, MAT.frame, 0, 0.08, 0, 0.03, 2);
    stabilisers(g, W * 0.85, [-D * 0.43, D * 0.43]);
    rbox(g, 0.3, 0.46, 0.4, MAT.frame, 0, 0.36, -D * 0.34, 0.08, 2);
    for (const sx of [-1, 1]) tor(g, 0.17, 0.005, MAT.accentPaint, sx * 0.151, 0.4, -D * 0.34, 'x', 36);
    cranks(g, 0.42, -D * 0.34, 0.16, 0.16);
    rbox(g, 0.12, 0.28, 0.36, MAT.frameLight, 0, 0.26, D * 0.12, 0.03);
    pad(g, W * 0.62, 0.1, 0.48, 0, 0.47, D * 0.12);
    const bk = grp(g, 0, 0.84, D * 0.34, 0.35);
    rbox(bk, W * 0.64, 0.66, 0.05, MAT.frameLight, 0, 0, 0.06, 0.03, 2); pad(bk, W * 0.6, 0.6, 0.08, 0, 0.01, 0);
    for (const sx of [-1, 1]) { rod(g, [sx * W * 0.36, 0.5, D * 0.0], [sx * W * 0.36, 0.5, D * 0.26], 0.018, MAT.steel); grip(g, [sx * W * 0.36, 0.5, D * 0.02], [sx * W * 0.36, 0.5, D * 0.2]); rod(g, [sx * W * 0.36, 0.5, D * 0.0], [sx * W * 0.1, 0.38, D * 0.0], 0.018, MAT.steel, false); }
    beam(g, [0, 0.12, -D * 0.43], [0, 0.95, -D * 0.44], 0.08, 0.1);
    rod(g, [-0.2, 0.92, -D * 0.43], [0.2, 0.92, -D * 0.43], 0.017, MAT.steel);
    for (const sx of [-1, 1]) grip(g, [sx * 0.08, 0.92, -D * 0.43], [sx * 0.19, 0.92, -D * 0.43]);
    consoleUnit(g, 0, 1.03, -D * 0.44, 0.32, 0.2, -0.5);
  },
  airbike(g, s) {
    const W = s.w, D = s.d;
    stabilisers(g, W * 0.9, [-D * 0.4, D * 0.38]);
    beam(g, [0, 0.07, D * 0.38], [0, 0.42, D * 0.06], 0.07, 0.05);
    beam(g, [0, 0.42, D * 0.06], [0, 0.8, D * 0.15], 0.065, 0.065);
    beam(g, [0, 0.07, -D * 0.4], [0, 0.45, -D * 0.24], 0.07, 0.06);
    beam(g, [0, 0.42, D * 0.06], [0, 0.45, -D * 0.24], 0.06, 0.06);
    // fan wheel: cage rings, hub, blades
    const fz = -D * 0.235, fy = 0.46, R = 0.31;
    for (const sx of [-1, 1]) { tor(g, R, 0.014, MAT.frame, sx * 0.08, fy, fz, 'x', 40); tor(g, R * 0.6, 0.006, MAT.frame, sx * 0.09, fy, fz, 'x', 28); tor(g, R * 0.3, 0.006, MAT.frame, sx * 0.09, fy, fz, 'x', 20); cyl(g, 0.06, 0.02, MAT.accentPaint, sx * 0.09, fy, fz, 'x', 18); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; tube(g, [-0.08, fy + Math.cos(a) * R, fz + Math.sin(a) * R], [0.08, fy + Math.cos(a) * R, fz + Math.sin(a) * R], 0.006, MAT.frame, 6); }
    const fan = grp(g, 0, fy, fz);
    for (let i = 0; i < 10; i++) { const bl = grp(fan, 0, 0, 0, (i / 10) * Math.PI * 2); const b = box(bl, 0.13, R * 0.72, 0.012, MAT.accentPaint, 0, R * 0.5, 0); b.rotation.y = 0.5; }
    cyl(g, 0.035, 0.2, MAT.chrome, 0, fy, fz, 'x', 14);
    cranks(g, 0.36, D * 0.03, 0.1);
    for (const sx of [-1, 1]) { rbox(g, 0.12, 0.025, 0.06, MAT.rubber, sx * 0.2, 0.62, -D * 0.12, 0.008); rod(g, [sx * 0.12, 0.62, -D * 0.12], [sx * 0.2, 0.62, -D * 0.12], 0.012, MAT.steel, false); }
    saddle(g, 0, 0.98, D * 0.18, [0, 0.78, D * 0.145]);
    // moving arms
    for (const sx of [-1, 1]) {
      cyl(g, 0.025, 0.05, MAT.chrome, sx * 0.17, 0.72, -D * 0.12, 'x', 12);
      beam(g, [sx * 0.17, 0.36, -D * 0.06], [sx * 0.2, 0.72, -D * 0.12], 0.04, 0.03, MAT.steel, false);
      rod(g, [sx * 0.2, 0.72, -D * 0.12], [sx * 0.26, 1.25, D * 0.0], 0.019, MAT.steel);
      grip(g, [sx * 0.24, 1.0, -D * 0.06], [sx * 0.26, 1.25, D * 0.0], 0.024);
    }
    beam(g, [0, 0.62, -D * 0.2], [0, 0.95, -D * 0.16], 0.05, 0.05);
    consoleUnit(g, 0, 1.0, -D * 0.16, 0.2, 0.14, -0.5, { keypad: false });
  },
  rower(g, s) {
    const W = s.w, D = s.d;
    rbox(g, W * 0.85, 0.05, 0.12, MAT.frame, 0, 0.035, -D * 0.4, 0.02, 2);
    rbox(g, W * 0.6, 0.05, 0.1, MAT.frame, 0, 0.035, D * 0.45, 0.02, 2);
    feet(g, [[-W * 0.38, -D * 0.4], [W * 0.38, -D * 0.4], [-W * 0.26, D * 0.45], [W * 0.26, D * 0.45]]);
    for (const sx of [-1, 1]) cyl(g, 0.04, 0.03, MAT.rubber, sx * W * 0.3, 0.05, -D * 0.46, 'x', 16);
    beam(g, [0, 0.06, D * 0.45], [0, 0.31, D * 0.45], 0.08, 0.08);
    beam(g, [0, 0.06, -D * 0.4], [0, 0.3, -D * 0.3], 0.08, 0.08);
    rbox(g, 0.1, 0.055, D * 0.74, MAT.steel, 0, 0.33, D * 0.09, 0.012);
    box(g, 0.06, 0.004, D * 0.72, MAT.frameLight, 0, 0.36, D * 0.09);
    // fan housing with vent rings
    const fz = -D * 0.39;
    cyl(g, 0.26, 0.3, MAT.frame, 0, 0.33, fz, 'x', 40);
    for (const sx of [-1, 1]) { tor(g, 0.2, 0.012, MAT.frameLight, sx * 0.152, 0.33, fz, 'x', 36); tor(g, 0.13, 0.012, MAT.frameLight, sx * 0.152, 0.33, fz, 'x', 28); cyl(g, 0.06, 0.02, MAT.accentPaint, sx * 0.155, 0.33, fz, 'x', 18); }
    tor(g, 0.26, 0.005, MAT.accentPaint, 0, 0.33, fz, 'x', 40);
    // footrests with heel cups and straps
    for (const sx of [-1, 1]) {
      const fg = grp(g, sx * 0.13, 0.27, -D * 0.22, -0.75);
      rbox(fg, 0.13, 0.02, 0.3, MAT.frame, 0, 0, 0, 0.008); rbox(fg, 0.11, 0.008, 0.26, MAT.rubber, 0, 0.012, 0, 0.003);
      rbox(fg, 0.12, 0.05, 0.012, MAT.rubber, 0, 0.03, 0.14, 0.004); rbox(fg, 0.12, 0.012, 0.05, MAT.accentPaint, 0, 0.04, -0.03, 0.004);
    }
    // carriage + seat
    rbox(g, 0.26, 0.04, 0.3, MAT.frameLight, 0, 0.385, D * 0.04, 0.01);
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) cyl(g, 0.02, 0.02, MAT.rubber, sx * 0.065, 0.37, D * 0.04 + sz * 0.1, 'x', 12);
    pad(g, 0.3, 0.06, 0.32, 0, 0.44, D * 0.04);
    // handle + strap
    rod(g, [-0.24, 0.45, -D * 0.28], [0.24, 0.45, -D * 0.28], 0.012, MAT.steel, false);
    for (const sx of [-1, 1]) grip(g, [sx * 0.08, 0.45, -D * 0.28], [sx * 0.23, 0.45, -D * 0.28], 0.018);
    box(g, 0.03, 0.006, 0.12, MAT.cable, 0, 0.42, -D * 0.31);
    // monitor arm
    beam(g, [0, 0.42, -D * 0.38], [0, 0.74, -D * 0.33], 0.035, 0.035, MAT.frame, false);
    consoleUnit(g, 0, 0.8, -D * 0.33, 0.22, 0.17, -0.6, { keypad: false });
  },
  skierg(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W, 0.04, D, MAT.rubber, 0, 0.02, 0, 0.015, 2); for (const sx of [-1, 1]) box(g, 0.01, 0.002, D * 0.9, MAT.accent, sx * (W / 2 - 0.03), 0.041, 0);
    rbox(g, W * 0.5, 0.02, 0.4, MAT.frame, 0, 0.05, -D * 0.33, 0.006);
    rbox(g, 0.2, H * 0.88, 0.16, MAT.frame, 0, H * 0.44 + 0.05, -D * 0.38, 0.04, 2);
    box(g, 0.01, H * 0.8, 0.012, MAT.accent, 0, H * 0.45, -D * 0.38 + 0.082);
    cyl(g, 0.18, 0.13, MAT.frameLight, 0, H * 0.84, -D * 0.3, 'x', 36);
    for (const sx of [-1, 1]) { tor(g, 0.18, 0.005, MAT.accentPaint, sx * 0.066, H * 0.84, -D * 0.3, 'x', 36); tor(g, 0.11, 0.008, MAT.frame, sx * 0.067, H * 0.84, -D * 0.3, 'x', 28); }
    for (const sx of [-1, 1]) {
      pulley(g, sx * 0.14, H * 0.9, -D * 0.25, 'x', 0.035);
      cableLine(g, [sx * 0.14, H * 0.9 - 0.035, -D * 0.25], [sx * 0.16, 1.35, -D * 0.18]);
      grip(g, [sx * 0.16, 1.35, -D * 0.18], [sx * 0.16, 1.2, -D * 0.17], 0.02);
      sph(g, 0.024, MAT.rubber, sx * 0.16, 1.19, -D * 0.17, 12, 8);
      rbox(g, 0.05, 0.08, 0.03, MAT.frameLight, sx * 0.13, 1.25, -D * 0.31, 0.008);
    }
    consoleUnit(g, 0, H * 0.62, -D * 0.29, 0.22, 0.15, -0.2, { keypad: false });
  },
  selector(g, s) {
    const f = selectorFrame(g, s);
    const { W, D, H, sx0, stx } = f;
    const armOff = Math.min(0.3, W * 0.26);
    // seat column + seat with pop-pin adjuster
    beam(g, [sx0, 0.075, D * 0.05], [sx0, 0.42, -0.04], 0.08, 0.08);
    rbox(g, 0.1, 0.16, 0.1, MAT.frameLight, sx0, 0.36, -0.03, 0.015);
    cyl(g, 0.01, 0.08, MAT.chrome, sx0 + 0.07, 0.34, -0.03, 'x', 8); sph(g, 0.022, MAT.accent, sx0 + 0.115, 0.34, -0.03, 12, 8);
    pad(g, 0.46, 0.1, 0.44, sx0, 0.49, -0.05);
    // backrest column + back pad
    beam(g, [sx0, 0.075, D * 0.4], [sx0, 1.25, D * 0.24], 0.08, 0.08);
    pad(g, 0.44, 0.62, 0.09, sx0, 0.95, D * 0.17, -0.12);
    // press/pull arms on a pivot tube
    cyl(g, 0.04, armOff * 2 + 0.1, MAT.frameLight, sx0, 1.25, D * 0.24, 'x', 16);
    for (const sd of [-1, 1]) {
      const ax = sx0 + sd * armOff;
      cyl(g, 0.05, 0.06, MAT.chrome, ax, 1.25, D * 0.24, 'x', 16);
      beam(g, [ax, 1.25, D * 0.24], [ax, 1.16, -0.27], 0.05, 0.06, MAT.frameLight);
      grip(g, [ax, 1.05, -0.3], [ax, 1.26, -0.3], 0.02);
      rod(g, [ax, 1.16, -0.28], [ax, 1.16, -0.31], 0.02, MAT.steel, false);
      grip(g, [ax - sd * 0.02, 1.16, -0.33], [ax + sd * 0.07, 1.16, -0.33], 0.019);
    }
    // cable route: stack pulley → idler at the top beam → cam on the pivot
    pulley(g, stx, H - 0.1, D * 0.24, 'z', 0.045);
    cableLine(g, [stx, f.pulleyY + 0.05, f.stz], [stx, H - 0.06, D * 0.26]);
    cableLine(g, [stx, H - 0.14, D * 0.24], [sx0 - 0.06, 1.25, D * 0.24]);
    cyl(g, 0.08, 0.03, MAT.steel, sx0, 1.25, D * 0.24 + 0.06, 'x', 24);
    rbox(g, 0.003 + 0.18, 0.24, 0.004, MAT.label, sx0, 0.7, D * 0.24 + 0.05, 0.002);
  },
  pulldown(g, s) {
    const f = selectorFrame(g, s);
    const { W, D, H, sx0, stx } = f;
    beam(g, [sx0, 0.075, D * 0.12], [sx0, 0.42, -0.02], 0.08, 0.08);
    pad(g, 0.44, 0.1, 0.4, sx0, 0.49, -0.02);
    // thigh hold-down rollers
    beam(g, [sx0, 0.075, -D * 0.3], [sx0, 0.7, -0.24], 0.07, 0.07);
    rod(g, [sx0 - 0.24, 0.72, -0.24], [sx0 + 0.24, 0.72, -0.24], 0.016, MAT.steel, false);
    for (const sd of [-1, 1]) cyl(g, 0.065, 0.2, MAT.pad, sx0 + sd * 0.13, 0.75, -0.24, 'x', 20);
    // top boom over the user with front pulley
    beam(g, [stx, H - 0.06, f.stz], [sx0, H - 0.06, -0.12], 0.08, 0.08);
    beam(g, [sx0, H - 0.06, -0.12], [sx0, 0.075, -D * 0.3], 0.07, 0.07);
    pulley(g, sx0, H - 0.15, -0.12, 'x', 0.05);
    cableLine(g, [stx, f.pulleyY + 0.05, f.stz], [stx, H - 0.06, f.stz]);
    cableLine(g, [sx0, H - 0.2, -0.12], [sx0, H * 0.79, -0.12]);
    // lat bar with angled grips
    const half = Math.min(0.55, W / 2 - Math.abs(sx0) - 0.04);
    rod(g, [sx0 - half * 0.6, H * 0.78, -0.12], [sx0 + half * 0.6, H * 0.78, -0.12], 0.016, MAT.steel, false);
    for (const sd of [-1, 1]) { rod(g, [sx0 + sd * half * 0.6, H * 0.78, -0.12], [sx0 + sd * half, H * 0.74, -0.12], 0.016, MAT.steel); grip(g, [sx0 + sd * half * 0.62, H * 0.778, -0.12], [sx0 + sd * half * 0.98, H * 0.742, -0.12], 0.02); }
    cyl(g, 0.025, 0.05, MAT.chrome, sx0, H * 0.79, -0.12, 'y', 12);
    rbox(g, 0.18, 0.24, 0.004, MAT.label, stx, 1.0, f.stz - 0.15, 0.002);
  },
  legpress(g, s) {
    const W = s.w, D = s.d;
    rbox(g, W * 0.8, 0.1, D * 0.95, MAT.frame, 0, 0.06, 0, 0.03, 2);
    feet(g, [[-W * 0.38, -D * 0.45], [W * 0.38, -D * 0.45], [-W * 0.38, D * 0.45], [W * 0.38, D * 0.45]]);
    box(g, W * 0.8, 0.014, 0.014, MAT.accent, 0, 0.11, -D * 0.475);
    // 45° rails + sled
    for (const sx of [-1, 1]) { beam(g, [sx * 0.35, 0.18, D * 0.1], [sx * 0.35, 1.35, -D * 0.42], 0.08, 0.08, MAT.steel); beam(g, [sx * 0.35, 0.11, -D * 0.42], [sx * 0.35, 1.3, -D * 0.42], 0.09, 0.09); }
    const sled = grp(g, 0, 1.0, -D * 0.27, 0.72);
    rbox(sled, 0.8, 0.6, 0.06, MAT.frame, 0, 0, 0, 0.02, 2); rbox(sled, 0.7, 0.5, 0.012, MAT.rubber, 0, 0, -0.035, 0.004);
    for (let i = 0; i < 8; i++) box(sled, 0.7, 0.006, 0.004, MAT.frameLight, 0, -0.22 + i * 0.062, -0.042);
    for (const sx of [-1, 1]) { horn(sled, sx * 0.4, 0, 0.05, 0.3, 'x', sx); plateStack(sled, sx * 0.47, 0, 0.05, 3, 'x', sx); grip(sled, [sx * 0.33, -0.25, 0.1], [sx * 0.33, -0.25, 0.25]); }
    // seat + back
    beam(g, [0, 0.1, D * 0.25], [0, 0.4, D * 0.25], 0.1, 0.1);
    pad(g, 0.6, 0.12, 0.55, 0, 0.47, D * 0.25);
    pad(g, 0.6, 0.66, 0.12, 0, 0.78, D * 0.42, -0.6);
    for (const sx of [-1, 1]) { rod(g, [sx * 0.36, 0.48, D * 0.12], [sx * 0.36, 0.48, D * 0.36], 0.018, MAT.steel); grip(g, [sx * 0.36, 0.48, D * 0.14], [sx * 0.36, 0.48, D * 0.3]); }
    for (const sx of [-1, 1]) { horn(g, sx * 0.3, 0.3, D * 0.36, 0.16, 'x', sx); plateStack(g, sx * 0.34, 0.3, D * 0.36, 2, 'x', sx); }
  },
  hack(g, s) {
    const W = s.w, D = s.d;
    rbox(g, W * 0.8, 0.1, D * 0.95, MAT.frame, 0, 0.06, 0, 0.03, 2);
    feet(g, [[-W * 0.38, -D * 0.45], [W * 0.38, -D * 0.45], [-W * 0.38, D * 0.45], [W * 0.38, D * 0.45]]);
    const fp = grp(g, 0, 0.22, -D * 0.25, 0.15); rbox(fp, 0.72, 0.04, 0.55, MAT.frame, 0, 0, 0, 0.01); rbox(fp, 0.66, 0.01, 0.5, MAT.rubber, 0, 0.025, 0, 0.004);
    for (const sx of [-1, 1]) {
      beam(g, [sx * 0.35, 0.12, -D * 0.05], [sx * 0.35, 1.7, D * 0.4], 0.08, 0.08, MAT.steel);
      beam(g, [sx * 0.45, 0.12, D * 0.42], [sx * 0.45, 1.6, D * 0.42], 0.09, 0.09);
      horn(g, sx * 0.4, 1.05, D * 0.2, 0.25, 'x', sx); plateStack(g, sx * 0.46, 1.05, D * 0.2, 3, 'x', sx);
      grip(g, [sx * 0.33, 1.42, D * 0.12], [sx * 0.33, 1.42, -D * 0.02]);
    }
    const carriage = grp(g, 0, 1.0, D * 0.2, -0.45);
    pad(carriage, 0.5, 0.9, 0.1, 0, 0, 0.02);
    for (const sx of [-1, 1]) pad(carriage, 0.14, 0.1, 0.2, sx * 0.17, 0.45, -0.08);
    rbox(carriage, 0.62, 0.95, 0.04, MAT.frameLight, 0, 0, 0.1, 0.01);
  },
  smith(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W, 0.05, D, MAT.frame, 0, 0.025, 0, 0.012);
    feet(g, [[-W / 2 + 0.06, -D / 2 + 0.06], [W / 2 - 0.06, -D / 2 + 0.06], [-W / 2 + 0.06, D / 2 - 0.06], [W / 2 - 0.06, D / 2 - 0.06]]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (W / 2 - 0.1), z = sz * (D / 2 - 0.15); beam(g, [x, 0.05, z], [x, H - 0.04, z], 0.08, 0.08); for (let i = 0; i < 18; i++) box(g, 0.018, 0.03, 0.004, MAT.frame, x, 0.4 + i * 0.09, z + 0.042 * sz); }
    for (const sx of [-1, 1]) { beam(g, [sx * (W / 2 - 0.1), H - 0.04, -D / 2 + 0.15], [sx * (W / 2 - 0.1), H - 0.04, D / 2 - 0.15], 0.08, 0.08); cyl(g, 0.025, H - 0.12, MAT.chrome, sx * (W / 2 - 0.25), H / 2, 0, 'y', 14); rbox(g, 0.12, 0.08, 0.1, MAT.frameLight, sx * (W / 2 - 0.25), 1.35, 0, 0.015); }
    beam(g, [-W / 2 + 0.1, H - 0.04, -D / 2 + 0.15], [W / 2 - 0.1, H - 0.04, -D / 2 + 0.15], 0.08, 0.08);
    rod(g, [-0.55, H - 0.18, -D / 2 + 0.2], [0.55, H - 0.18, -D / 2 + 0.2], 0.016, MAT.chrome); for (const sx of [-1, 1]) grip(g, [sx * 0.3, H - 0.18, -D / 2 + 0.2], [sx * 0.5, H - 0.18, -D / 2 + 0.2]);
    const so = barbell(g, 0, 1.35, 0, W - 0.08);
    for (const sx of [-1, 1]) { plateStack(g, sx * (so + 0.02), 1.35, 0, 2, 'x', sx); rbox(g, 0.05, 0.04, 0.14, MAT.steel, sx * (W / 2 - 0.3), 0.55, 0, 0.01); }
    // storage horns on the rear uprights
    beam(g, [-W / 2 + 0.1, 0.5, D / 2 - 0.15], [W / 2 - 0.1, 0.5, D / 2 - 0.15], 0.06, 0.06);
    for (const sx of [-1, 1]) { horn(g, sx * 0.75, 0.5, D / 2 - 0.12, 0.13, 'z', 1); plateStack(g, sx * 0.75, 0.5, D / 2 - 0.11, 2, 'z', 1); }
    box(g, W, 0.02, 0.02, MAT.accent, 0, H - 0.09, -D / 2 + 0.15);
    pad(g, 0.3, 0.07, 1.15, 0, 0.45, 0.05); beam(g, [0, 0.05, -0.45], [0, 0.41, -0.45], 0.06, 0.06); beam(g, [0, 0.05, 0.55], [0, 0.41, 0.55], 0.06, 0.06);
  },
  cable(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W, 0.06, D, MAT.frame, 0, 0.03, 0, 0.015);
    feet(g, [[-W / 2 + 0.06, -D / 2 + 0.06], [W / 2 - 0.06, -D / 2 + 0.06], [-W / 2 + 0.06, D / 2 - 0.06], [W / 2 - 0.06, D / 2 - 0.06]]);
    for (const sx of [-1, 1]) {
      const tx = sx * (W / 2 - 0.22);
      const st = weightStack(g, tx, 0.18, H, 0.28);
      // adjustable pulley column with carriage + pop pin
      const cx = sx * (W / 2 - 0.05);
      beam(g, [cx, 0.06, -0.1], [cx, H - 0.04, -0.1], 0.09, 0.09);
      for (let i = 0; i < 20; i++) box(g, 0.05, 0.012, 0.004, MAT.label, cx, 0.3 + i * 0.085, -0.147);
      rbox(g, 0.14, 0.16, 0.14, MAT.accentPaint, cx, H * 0.55, -0.12, 0.02, 2);
      cyl(g, 0.01, 0.06, MAT.chrome, cx - sx * 0.09, H * 0.55, -0.12, 'x', 8); sph(g, 0.02, MAT.accent, cx - sx * 0.13, H * 0.55, -0.12, 12, 8);
      pulley(g, cx, H * 0.55 - 0.12, -0.2, 'x', 0.045);
      cableLine(g, [tx, st.top + 0.06, 0.18], [tx, H - 0.08, 0.18]); cableLine(g, [tx, H - 0.08, 0.18], [cx, H - 0.08, -0.1]); cableLine(g, [cx, H - 0.08, -0.1], [cx, H * 0.55 - 0.12, -0.2]);
      // D-handle hanging from the carriage
      cableLine(g, [cx, H * 0.55 - 0.17, -0.2], [cx, H * 0.55 - 0.32, -0.22]);
      tor(g, 0.06, 0.008, MAT.chrome, cx, H * 0.55 - 0.38, -0.22, 'x', 16); grip(g, [cx, H * 0.55 - 0.42, -0.25], [cx, H * 0.55 - 0.42, -0.19], 0.016);
    }
    beam(g, [-W / 2, H - 0.04, -0.1], [W / 2, H - 0.04, -0.1], 0.09, 0.09);
    beam(g, [-W / 2 + 0.25, H - 0.04, 0.18], [W / 2 - 0.25, H - 0.04, 0.18], 0.06, 0.06);
    rod(g, [-0.55, H - 0.16, -0.3], [0.55, H - 0.16, -0.3], 0.016, MAT.chrome);
    for (const sx of [-1, 1]) { beam(g, [sx * 0.55, H - 0.04, -0.1], [sx * 0.55, H - 0.16, -0.3], 0.05, 0.05, MAT.frame, false); grip(g, [sx * 0.2, H - 0.16, -0.3], [sx * 0.45, H - 0.16, -0.3]); }
    box(g, W, 0.02, 0.02, MAT.accent, 0, H - 0.1, -0.15);
    // accessory hooks with straps
    for (let i = 0; i < 4; i++) { cyl(g, 0.01, 0.08, MAT.chrome, -0.3 + i * 0.2, 1.2, D / 2 - 0.05, 'z', 8); box(g, 0.05, 0.3, 0.01, MAT.accentPaint, -0.3 + i * 0.2, 1.05, D / 2 - 0.09); }
  },
  crossover(g, s) { B.cable(g, s); },
  rack(g, s) {
    const W = s.w, D = s.d, H = s.h;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (W / 2 - 0.04), z = sz * (D / 2 - 0.04);
      beam(g, [x, 0.02, z], [x, H - 0.04, z], 0.075, 0.075);
      for (let i = 0; i < 34; i++) box(g, 0.02, 0.02, 0.004, MAT.rubber, x, 0.25 + i * 0.055, z + sz * 0.039);
      for (let i = 0; i < 34; i += 3) box(g, 0.004, 0.012, 0.03, MAT.label, x - sx * 0.039, 0.25 + i * 0.055, z);
    }
    for (const sx of [-1, 1]) { basePlate(g, 0.12, D, sx * (W / 2 - 0.06), 0); beam(g, [sx * (W / 2 - 0.04), H - 0.04, -D / 2 + 0.04], [sx * (W / 2 - 0.04), H - 0.04, D / 2 - 0.04], 0.07, 0.07); }
    for (const z of [-D / 2 + 0.04, D / 2 - 0.04]) beam(g, [-W / 2 + 0.04, H - 0.04, z], [W / 2 - 0.04, H - 0.04, z], 0.07, 0.07);
    beam(g, [-W / 2 + 0.04, 0.06, D / 2 - 0.04], [W / 2 - 0.04, 0.06, D / 2 - 0.04], 0.07, 0.07);
    // pull-up bar, J-hooks, safety spotter arms
    rod(g, [-W / 2 + 0.04, H - 0.12, -D / 2 - 0.0], [W / 2 - 0.04, H - 0.12, -D / 2], 0.016, MAT.chrome);
    for (const sx of [-1, 1]) {
      const x = sx * (W / 2 - 0.04);
      rbox(g, 0.09, 0.09, 0.06, MAT.frame, x, 1.37, -D / 2 + 0.11, 0.01); rbox(g, 0.06, 0.07, 0.025, MAT.rubber, x, 1.4, -D / 2 + 0.16, 0.008);
      rbox(g, 0.06, 0.06, D * 0.8, MAT.steel, x, 0.65, 0, 0.012); box(g, 0.065, 0.012, D * 0.8, MAT.rubber, x, 0.685, 0);
    }
    box(g, W, 0.03, 0.03, MAT.accent, 0, H - 0.03, -D / 2 + 0.04);
    const so = barbell(g, 0, 1.43, -D / 2 + 0.15, 2.2);
    for (const sx of [-1, 1]) { plateStack(g, sx * (so + 0.02), 1.43, -D / 2 + 0.15, 3, 'x', sx); cyl(g, 0.04, 0.04, MAT.accentPaint, sx * (so + 0.15), 1.43, -D / 2 + 0.15, 'x', 16); }
    beam(g, [-W / 2 + 0.04, 0.5, D / 2 - 0.04], [W / 2 - 0.04, 0.5, D / 2 - 0.04], 0.06, 0.06);
    for (const sx of [-1, 1]) { horn(g, sx * 0.45, 0.5, D / 2 - 0.07, 0.2, 'z', -1); plateStack(g, sx * 0.45, 0.5, D / 2 - 0.09, 3, 'z', -1); }
    // flat bench inside
    pad(g, 0.3, 0.07, 1.15, 0, 0.45, 0.15); beam(g, [0, 0.05, -0.35], [0, 0.41, -0.35], 0.06, 0.06); beam(g, [0, 0.05, 0.65], [0, 0.41, 0.65], 0.06, 0.06);
    for (const z of [-0.35, 0.65]) rbox(g, 0.36, 0.05, 0.07, MAT.frame, 0, 0.035, z, 0.015);
  },
  platform(g, s) {
    const W = s.w, D = s.d;
    rbox(g, W, 0.05, D, MAT.rubber, 0, 0.025, 0, 0.012);
    box(g, W * 0.4, 0.056, D * 0.98, MAT.wood, 0, 0.028, 0);
    for (const x of [-W * 0.2, W * 0.2]) box(g, 0.012, 0.054, D * 0.98, MAT.frame, x, 0.027, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.08, 0.055, 0.08, MAT.steel, sx * (W / 2 - 0.04), 0.0275, sz * (D / 2 - 0.04));
    box(g, W, 0.006, 0.03, MAT.accent, 0, 0.054, D / 2 - 0.015); box(g, W * 0.3, 0.054, 0.012, MAT.label, 0, 0.028, 0);
  },
  bench(g, s) {
    const W = s.w, D = s.d;
    // rear base with handle, front base with transport wheels
    rbox(g, W * 0.75, 0.06, 0.07, MAT.frame, 0, 0.035, -D * 0.42, 0.02, 2); rbox(g, W * 0.75, 0.06, 0.07, MAT.frame, 0, 0.035, D * 0.42, 0.02, 2);
    for (const sx of [-1, 1]) { cyl(g, 0.035, 0.03, MAT.rubber, sx * W * 0.32, 0.035, -D * 0.47, 'x', 16); box(g, 0.05, 0.012, 0.05, MAT.rubber, sx * W * 0.34, 0.006, D * 0.42); }
    rod(g, [-0.12, 0.12, D * 0.46], [0.12, 0.12, D * 0.46], 0.015, MAT.steel); grip(g, [-0.1, 0.12, D * 0.46], [0.1, 0.12, D * 0.46]);
    beam(g, [0, 0.06, -D * 0.42], [0, 0.28, -D * 0.2], 0.08, 0.06); beam(g, [0, 0.06, D * 0.42], [0, 0.28, D * 0.2], 0.08, 0.06);
    beam(g, [0, 0.29, -D * 0.38], [0, 0.29, D * 0.38], 0.08, 0.06);
    // ladder adjuster
    for (let i = 0; i < 5; i++) cyl(g, 0.008, 0.1, MAT.chrome, 0, 0.32 + i * 0.012, -D * 0.12 - i * 0.05, 'x', 8);
    pad(g, 0.3, 0.07, D * 0.33, 0, 0.44, D * 0.25);
    pad(g, 0.3, 0.07, D * 0.5, 0, 0.6, -D * 0.18, 0.45);
    box(g, 0.3, 0.006, 0.006, MAT.accent, 0, 0.47, D * 0.415);
  },
  dbrack(g, s) {
    const W = s.w, D = s.d;
    const posts = Math.max(2, Math.round(W / 1.2) + 1);
    for (let i = 0; i < posts; i++) {
      const x = -W / 2 + 0.05 + (i * (W - 0.1)) / (posts - 1);
      beam(g, [x, 0.02, -D * 0.3], [x, 0.92, -D * 0.05], 0.06, 0.06); beam(g, [x, 0.02, D * 0.38], [x, 0.6, D * 0.32], 0.06, 0.06);
      rbox(g, 0.06, 0.04, D * 0.9, MAT.frame, x, 0.03, 0, 0.012); feet(g, [[x, -D * 0.42], [x, D * 0.42]]);
    }
    // two tilted trays with saddles; pairs of hex dumbbells growing in size
    const tiers = [[0.86, -D * 0.12, 0.3], [0.52, D * 0.15, 0.16]];
    let k = W > 2 ? 0 : 14;
    for (const [y, z, tilt] of tiers) {
      const t = grp(g, 0, y, z, tilt);
      rbox(t, W - 0.04, 0.035, 0.32, MAT.frame, 0, 0, 0, 0.01); box(t, W - 0.04, 0.012, 0.012, MAT.accentPaint, 0, 0.0, -0.166);
      box(t, W - 0.08, 0.008, 0.26, MAT.rubber, 0, 0.021, 0);
      let x = -W / 2 + 0.07;
      for (;;) {
        const r = Math.min(0.078, 0.04 + Math.floor(k / 2) * 0.0035);
        if (x + 2 * r > W / 2 - 0.05) break;
        dumbbell(grp(t, x + r, 0.026 + r, 0, 0, Math.PI / 2), 0, 0, 0, r);
        if (k % 2 === 0) box(t, 0.03, 0.008, 0.02, MAT.label, x + r + 0.012, 0.02, -0.165);
        x += 2 * r + 0.012 + (k % 2 ? 0.03 : 0); k++;
      }
    }
  },
  platetree(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W * 0.8, 0.04, D * 0.8, MAT.frame, 0, 0.02, 0, 0.012); feet(g, [[-W * 0.36, -D * 0.36], [W * 0.36, -D * 0.36], [-W * 0.36, D * 0.36], [W * 0.36, D * 0.36]]);
    beam(g, [0, 0.04, 0], [0, H, 0], 0.08, 0.08);
    for (const [y, n] of [[0.42, 4], [0.85, 2]]) for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const hg = grp(g, 0, y, 0, 0, a);
      horn(hg, 0, 0, 0.04, 0.2, 'z', 1); plateStack(hg, 0, 0, 0.06, n, 'z', 1);
    }
    for (const sx of [-1, 1]) { cyl(g, 0.03, 0.08, MAT.rubber, sx * 0.08, H - 0.1, 0, 'y', 12); }
    box(g, 0.082, 0.02, 0.082, MAT.accent, 0, H - 0.25, 0);
  },
  rig(g, s) {
    const W = s.w, D = s.d, H = s.h;
    const bays = Math.round(W / 1.15);
    for (let i = 0; i <= bays; i++) {
      const x = -W / 2 + 0.04 + (i * (W - 0.08)) / bays;
      for (const z of [-D / 2 + 0.04, D / 2 - 0.04]) { beam(g, [x, 0.02, z], [x, H - 0.04, z], 0.075, 0.075); basePlate(g, 0.2, 0.2, x, z); for (let j = 0; j < 30; j++) box(g, 0.02, 0.02, 0.004, MAT.rubber, x, 0.3 + j * 0.065, z + (z < 0 ? -0.039 : 0.039)); }
      beam(g, [x, H - 0.04, -D / 2 + 0.04], [x, H - 0.04, D / 2 - 0.04], 0.07, 0.07);
    }
    for (const z of [-D / 2 + 0.04, D / 2 - 0.04]) { beam(g, [-W / 2 + 0.04, H - 0.04, z], [W / 2 - 0.04, H - 0.04, z], 0.07, 0.07); box(g, W, 0.025, 0.03, MAT.accent, 0, H - 0.1, z); }
    for (let i = 0; i < bays; i++) {
      const cx = -W / 2 + 0.04 + ((i + 0.5) * (W - 0.08)) / bays;
      rod(g, [cx - 0.4, H - 0.16, -D / 2 + 0.04], [cx + 0.4, H - 0.16, -D / 2 + 0.04], 0.016, MAT.chrome);
      for (const sx of [-1, 1]) { grip(g, [cx + sx * 0.12, H - 0.16, -D / 2 + 0.04], [cx + sx * 0.35, H - 0.16, -D / 2 + 0.04]); beam(g, [cx + sx * 0.4, H - 0.04, -D / 2 + 0.04], [cx + sx * 0.4, H - 0.16, -D / 2 + 0.04], 0.05, 0.05, MAT.frame, false); }
      if (i % 2 === 0) for (const dx of [-0.2, 0.2]) { box(g, 0.035, 0.9, 0.006, MAT.cable, cx + dx, H - 0.5, 0); tor(g, 0.1, 0.014, MAT.woodDark, cx + dx, H - 1.0, 0, 'x', 24); }
      else { tube(g, [cx, H - 0.1, 0], [cx, 0.3, 0], 0.019, MAT.fabricWarm, 10); cyl(g, 0.03, 0.06, MAT.rubber, cx, 0.3, 0, 'y', 10); }
      // J-hooks + band pegs
      rbox(g, 0.08, 0.08, 0.06, MAT.frame, cx - (W - 0.08) / bays / 2, 1.4, -D / 2 + 0.11, 0.01);
    }
    // battle rope anchored to the end post, laid out on the floor
    cyl(g, 0.05, 0.05, MAT.steel, W / 2 - 0.04, 0.1, D / 2 + 0.0, 'y', 12);
    tube(g, [W / 2 - 0.2, 0.05, D / 2 + 0.02], [W / 2 - 1.6, 0.05, D / 2 + 0.06], 0.025, MAT.rubber);
    tube(g, [W / 2 - 0.2, 0.05, D / 2 - 0.08], [W / 2 - 1.6, 0.05, D / 2 - 0.12], 0.025, MAT.rubber);
  },
  turf(g, s) {
    const m = box(g, s.w, 0.015, s.d, MAT.turf, 0, 0.0075, 0); m.material = MAT.turf.clone(); m.material.map = MAT.turf.map.clone(); m.material.map.repeat.set(s.w / 2, 1); m.material.map.needsUpdate = true;
    for (const z of [-s.d / 2 + 0.03, s.d / 2 - 0.03]) box(g, s.w, 0.02, 0.04, MAT.label, 0, 0.01, z);
    for (let i = 1; i < 6; i++) box(g, 0.04, 0.02, s.d - 0.1, MAT.label, -s.w / 2 + (i * s.w) / 6, 0.01, 0);
  },
  sled(g, s) {
    const W = s.w, D = s.d;
    for (const sx of [-1, 1]) { rbox(g, 0.08, 0.04, D * 0.9, MAT.steel, sx * W * 0.38, 0.02, 0, 0.012); box(g, 0.08, 0.012, 0.12, MAT.steel, sx * W * 0.38, 0.05, D * 0.47); }
    rbox(g, W * 0.82, 0.04, D * 0.5, MAT.frame, 0, 0.07, 0, 0.01);
    for (const sx of [-1, 1]) { beam(g, [sx * 0.3, 0.08, D * 0.1], [sx * 0.3, 0.9, D * 0.35], 0.05, 0.05); grip(g, [sx * 0.3, 0.6, D * 0.26], [sx * 0.3, 0.88, D * 0.345]); }
    horn(g, 0, 0.09, 0, 0.4, 'y', 1); plateStack(g, 0, 0.11, 0, 3, 'y', 1);
    cyl(g, 0.03, 0.04, MAT.chrome, 0, 0.12, -D * 0.4, 'z', 10); tor(g, 0.05, 0.01, MAT.chrome, 0, 0.12, -D * 0.45, 'x', 16);
  },
  kbrack(g, s) {
    const W = s.w, D = s.d, H = s.h;
    for (const sx of [-1, 1]) { beam(g, [sx * (W / 2 - 0.03), 0.02, 0], [sx * (W / 2 - 0.03), H, 0], 0.05, D * 0.9); feet(g, [[sx * (W / 2 - 0.03), -D * 0.4], [sx * (W / 2 - 0.03), D * 0.4]]); }
    const bands = [MAT.accentPaint, MAT.label, MAT.steel, MAT.frameLight];
    let k = 0;
    for (const y of [0.18, 0.56]) {
      rbox(g, W - 0.06, 0.03, D, MAT.frame, 0, y, 0, 0.01); box(g, W - 0.06, 0.01, D * 0.9, MAT.rubber, 0, y + 0.02, 0); box(g, W - 0.06, 0.01, 0.01, MAT.accentPaint, 0, y, -D / 2 - 0.004);
      for (let i = 0; i < 5; i++) { const sr = 0.07 + (y > 0.3 ? 0 : 0.025) + i * 0.006; kettlebell(g, -W / 2 + 0.17 + i * 0.29, y + 0.025, 0, sr, bands[(k++) % bands.length]); }
    }
  },
  storage(g, s) {
    const W = s.w, D = s.d, H = s.h;
    for (const sx of [-1, 0, 1]) beam(g, [sx * (W / 2 - 0.03), 0.02, 0], [sx * (W / 2 - 0.03), H, 0], 0.05, D * 0.95);
    for (const y of [0.4, 0.9, 1.4, 1.9]) { rbox(g, W, 0.03, D, MAT.frame, 0, y, 0, 0.008); box(g, W, 0.008, 0.008, MAT.accentPaint, 0, y, -D / 2 - 0.004); }
    feet(g, [[-W / 2 + 0.03, -D * 0.4], [W / 2 - 0.03, -D * 0.4], [-W / 2 + 0.03, D * 0.4], [W / 2 - 0.03, D * 0.4]]);
    // level 1: slam balls + medicine balls
    for (let i = 0; i < 6; i++) { sph(g, 0.12, i % 2 ? MAT.rubber : MAT.matAccent, -0.75 + i * 0.3, 0.535, 0, 16, 12); }
    for (let i = 0; i < 4; i++) { sph(g, 0.1, MAT.plate, -0.6 + i * 0.4, 0.13, 0.05, 14, 10); }
    // level 2: rolled yoga mats
    for (let i = 0; i < 6; i++) { cyl(g, 0.065, 0.55, i % 2 ? MAT.matAccent : MAT.mat, -0.75 + i * 0.3, 0.98, 0, 'z', 16); tor(g, 0.067, 0.006, MAT.accentPaint, -0.75 + i * 0.3, 0.98, 0.15, 'z', 16); }
    // level 3: bumper plates on edge + bands on hooks
    for (let i = 0; i < 5; i++) plateDisc(g, 0.2, -0.8 + i * 0.07, 1.62, 0, 'x');
    for (let i = 0; i < 6; i++) { cyl(g, 0.008, 0.08, MAT.chrome, 0.2 + i * 0.12, 1.75, -D / 2 + 0.03, 'z', 8); tor(g, 0.07, 0.008, [MAT.accentPaint, MAT.label, MAT.frameLight][i % 3], 0.2 + i * 0.12, 1.66, -D / 2 + 0.02, 'z', 16); }
    // level 4: boxes
    for (let i = 0; i < 3; i++) rbox(g, W * 0.28, 0.24, D * 0.8, MAT.matAccent, -W * 0.32 + i * W * 0.32, 2.03 - 0.0, 0, 0.02, 2);
  },
  plyo(g, s) {
    const soft = (x, y, z, w, h, d, m) => { rbox(g, w, h, d, m, x, y, z, 0.05, 2); box(g, w * 1.002, 0.01, d * 1.002, MAT.frame, x, y + h * 0.18, z); };
    soft(-0.2, 0.3, 0, 0.75, 0.6, 0.6, MAT.accentPaint); soft(0.28, 0.225, 0.05, 0.6, 0.45, 0.5, MAT.frameLight); soft(-0.2, 0.675, 0, 0.5, 0.15, 0.4, MAT.pad);
    box(g, 0.2, 0.06, 0.002, MAT.label, -0.2, 0.35, -0.301);
  },
  bagstand(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W * 0.9, 0.05, D * 0.9, MAT.frame, 0, 0.025, 0, 0.015);
    for (const sx of [-1, 1]) { horn(g, sx * 0.2, 0.08, -D * 0.38, 0.15, 'y', 1); plateStack(g, sx * 0.2, 0.06, -D * 0.38, 2, 'y', 1); }
    beam(g, [0, 0.05, -D * 0.42], [0, H, -D * 0.42], 0.08, 0.08);
    beam(g, [0, H - 0.04, -D * 0.42], [0, H - 0.04, 0], 0.07, 0.07);
    beam(g, [0, 1.4, -D * 0.42], [0, H - 0.04, -D * 0.2], 0.05, 0.05, MAT.frame, false);
    cyl(g, 0.02, 0.06, MAT.chrome, 0, H - 0.1, 0, 'y', 10);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; tube(g, [0, H - 0.13, 0], [Math.cos(a) * 0.14, H - 0.38, Math.sin(a) * 0.14], 0.005, MAT.chrome, 6); }
    // heavy bag: rounded body, top cap, straps, seam lines
    const by = H - 1.0;
    cyl(g, 0.18, 1.1, MAT.pad, 0, by, 0, 'y', 28); sph(g, 0.18, MAT.pad, 0, by - 0.55, 0, 28, 10).scale.y = 0.35;
    cyl(g, 0.15, 0.04, MAT.frame, 0, by + 0.57, 0, 'y', 24);
    for (const dy of [-0.3, 0.32]) cyl(g, 0.183, 0.05, MAT.accentPaint, 0, by + dy, 0, 'y', 28);
    // floor mat beneath
    rbox(g, W * 0.6, 0.02, D * 0.5, MAT.mat, 0, 0.06, D * 0.15, 0.008);
  },
  mat(g, s) {
    rbox(g, s.w, 0.015, s.d, MAT.mat, 0, 0.0075, 0, 0.006, 2);
    box(g, s.w, 0.019, 0.04, MAT.matAccent, 0, 0.0095, -s.d / 2 + 0.05);
    for (let i = 0; i < 6; i++) box(g, s.w * 0.8, 0.019, 0.004, MAT.frameLight, 0, 0.0095, -s.d / 2 + 0.25 + i * 0.25);
  },
  stretch(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W, 0.08, D * 0.7, MAT.frame, 0, 0.04, 0.2, 0.02, 2);
    feet(g, [[-W * 0.45, -D * 0.12], [W * 0.45, -D * 0.12], [-W * 0.45, D * 0.5], [W * 0.45, D * 0.5]]);
    pad(g, W * 0.8, 0.08, D * 0.55, 0, 0.42, 0.25);
    for (const sx of [-1, 1]) beam(g, [sx * W * 0.3, 0.08, 0.25], [sx * W * 0.3, 0.37, 0.25], 0.06, 0.06);
    for (const sx of [-1, 1]) { beam(g, [sx * (W / 2 - 0.05), 0.02, -D / 2 + 0.1], [sx * (W / 2 - 0.05), H, -D / 2 + 0.1], 0.07, 0.07); basePlate(g, 0.16, 0.16, sx * (W / 2 - 0.05), -D / 2 + 0.1); }
    for (let i = 0; i < 6; i++) { rod(g, [-W / 2 + 0.05, 0.5 + i * 0.28, -D / 2 + 0.1], [W / 2 - 0.05, 0.5 + i * 0.28, -D / 2 + 0.1], 0.016, MAT.chrome, false); }
    grip(g, [-0.3, 1.34, -D / 2 + 0.1], [0.3, 1.34, -D / 2 + 0.1]);
    pad(g, W * 0.5, 0.25, 0.06, 0, 0.75, -D / 2 + 0.16);
    rbox(g, 0.2, 0.28, 0.004, MAT.label, 0, 1.75, -D / 2 + 0.145, 0.002);
  },
  foamrack(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W, H, 0.05, MAT.woodDark, 0, H / 2, D / 2 - 0.03, 0.01);
    for (let i = 0; i < 6; i++) { cyl(g, 0.075, 0.35, i % 2 ? MAT.matAccent : MAT.mat, -0.45 + i * 0.18, 0.4, 0, 'z', 18); for (let j = 0; j < 4; j++) tor(g, 0.075, 0.006, MAT.frame, -0.45 + i * 0.18, 0.4, -0.12 + j * 0.08, 'z', 14); }
    rbox(g, W * 0.95, 0.02, D * 0.8, MAT.frame, 0, 0.31, 0, 0.006);
    for (let i = 0; i < 5; i++) { cyl(g, 0.01, 0.1, MAT.chrome, -0.4 + i * 0.2, 1.05, D / 2 - 0.1, 'z', 8); box(g, 0.05, 0.4, 0.015, MAT.accentPaint, -0.4 + i * 0.2, 0.9, D / 2 - 0.14); }
    for (let i = 0; i < 4; i++) sph(g, 0.05, i % 2 ? MAT.accentPaint : MAT.rubber, -0.3 + i * 0.2, 0.68, 0, 12, 8);
    rbox(g, W * 0.95, 0.02, D * 0.6, MAT.frame, 0, 0.62, 0.04, 0.006);
  },
  recliner(g, s) {
    const W = s.w, D = s.d;
    rbox(g, W, 0.1, D * 0.9, MAT.frame, 0, 0.06, 0, 0.03, 2);
    pad(g, W * 0.85, 0.18, D * 0.48, 0, 0.36, 0.05, 0, 0, MAT.fabricWarm);
    pad(g, W * 0.85, 0.72, 0.18, 0, 0.62, D * 0.38, -0.5, 0, MAT.fabricWarm);
    rbox(g, W * 0.5, 0.15, 0.12, MAT.fabricWarm, 0, 0.98, D * 0.45, 0.05, 2);
    pad(g, W * 0.85, 0.12, 0.45, 0, 0.3, -D * 0.33, 0.4, 0, MAT.fabricWarm);
    for (const sx of [-1, 1]) { rbox(g, 0.09, 0.26, D * 0.42, MAT.frame, sx * W * 0.465, 0.5, 0.05, 0.03, 2); box(g, 0.004, 0.012, D * 0.4, MAT.accent, sx * W * 0.512, 0.6, 0.05); }
    // compression boots on the leg rest
    for (const sx of [-1, 1]) { cyl(g, 0.09, 0.62, MAT.white, sx * 0.15, 0.48, -D * 0.32, 'z', 16); for (let j = 0; j < 4; j++) tor(g, 0.091, 0.008, MAT.frameLight, sx * 0.15, 0.48, -D * 0.32 - 0.24 + j * 0.16, 'z', 16); }
    rbox(g, 0.2, 0.12, 0.25, MAT.white, W * 0.3, 0.12, D * 0.32, 0.02, 2); box(g, 0.1, 0.05, 0.004, MAT.screen, W * 0.3, 0.15, D * 0.32 - 0.126);
  },
  hydrobed(g, s) {
    const W = s.w, D = s.d;
    rbox(g, W, 0.45, D, MAT.white, 0, 0.225, 0, 0.04, 2);
    rbox(g, W * 0.92, 0.25, D * 0.95, MAT.pad, 0, 0.56, 0, 0.1, 2);
    box(g, W * 1.002, 0.02, D * 1.002, MAT.accent, 0, 0.44, 0);
    rbox(g, 0.4, 0.26, 0.05, MAT.white, W * 0.3, 0.9, -D / 2 + 0.05, 0.02, 2); box(g, 0.34, 0.2, 0.004, MAT.screen, W * 0.3, 0.9, -D / 2 + 0.077);
    beam(g, [W * 0.3, 0.45, -D / 2 + 0.05], [W * 0.3, 0.78, -D / 2 + 0.05], 0.04, 0.04, MAT.white, false);
    pad(g, 0.3, 0.06, 0.2, 0, 0.71, D / 2 - 0.2, 0.1);
  },
  sauna(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W, H, D, MAT.woodDark, 0, H / 2, 0, 0.02);
    for (let i = 2; i < 12; i += 2) box(g, 0.004, H * 0.98, D * 1.002, MAT.frame, -W / 2 + (i * W) / 12, H / 2, 0);
    box(g, W * 0.5, H * 0.85, 0.02, MAT.glass, 0, H * 0.45, -D / 2 - 0.011);
    rbox(g, W * 0.52, H * 0.87, 0.03, MAT.frame, 0, H * 0.45, -D / 2 - 0.004, 0.006).scale.set(1, 1, 0.3);
    rod(g, [W * 0.21, H * 0.35, -D / 2 - 0.05], [W * 0.21, H * 0.6, -D / 2 - 0.05], 0.015, MAT.woodDark);
    box(g, W * 0.9, 0.04, 0.02, MAT.accent, 0, H - 0.15, -D / 2 - 0.012);
    rbox(g, 0.22, 0.12, 0.003, MAT.label, -W * 0.38, H * 0.6, -D / 2 - 0.012, 0.002);
  },
  plunge(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W, H * 0.9, D, MAT.stone, 0, H * 0.45, 0, 0.05, 2);
    box(g, W - 0.12, 0.02, D - 0.12, MAT.water, 0, H * 0.82, 0);
    rbox(g, W + 0.02, 0.04, 0.08, MAT.woodDark, 0, H * 0.9, -D / 2 + 0.04, 0.012); rbox(g, W + 0.02, 0.04, 0.08, MAT.woodDark, 0, H * 0.9, D / 2 - 0.04, 0.012);
    box(g, W, 0.03, 0.03, MAT.accent, 0, H * 0.9, -D / 2 - 0.005);
    for (const sx of [-1, 1]) { rod(g, [sx * 0.15 - W * 0.3, H * 0.92, -D / 2 + 0.02], [sx * 0.15 - W * 0.3, H * 1.25, -D / 2 + 0.02], 0.015, MAT.chrome); }
    tube(g, [-W * 0.45, H * 1.25, -D / 2 + 0.02], [-W * 0.15, H * 1.25, -D / 2 + 0.02], 0.015, MAT.chrome);
    rbox(g, 0.3, 0.12, 0.004, MAT.screen, W * 0.3, H * 0.6, -D / 2 - 0.003, 0.002);
  },
  reformer(g, s) {
    const W = s.w, D = s.d;
    rbox(g, W, 0.12, D, MAT.woodDark, 0, 0.2, 0, 0.03, 2);
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) cyl(g, 0.035, 0.14, MAT.steel, sx * (W / 2 - 0.06), 0.07, sz * (D / 2 - 0.08), 'y', 12);
    for (const sx of [-1, 1]) rbox(g, 0.05, 0.03, D * 0.86, MAT.steel, sx * (W / 2 - 0.1), 0.275, 0.02, 0.008);
    pad(g, W * 0.72, 0.08, 0.7, 0, 0.33, 0.3);
    for (const sx of [-1, 1]) { pad(g, 0.1, 0.18, 0.1, sx * 0.13, 0.44, 0.0); }
    pad(g, 0.3, 0.12, 0.08, 0, 0.42, 0.62);
    for (let i = 0; i < 5; i++) { tube(g, [-0.2 + i * 0.1, 0.24, -0.05], [-0.2 + i * 0.1, 0.24, -0.55], 0.012, i % 2 ? MAT.accentPaint : MAT.chrome, 8); }
    // foot bar + ropes + pulleys
    rod(g, [-W / 2 + 0.05, 0.62, -D / 2 + 0.25], [W / 2 - 0.05, 0.62, -D / 2 + 0.25], 0.016, MAT.chrome);
    for (const sx of [-1, 1]) { rod(g, [sx * (W / 2 - 0.05), 0.26, -D / 2 + 0.15], [sx * (W / 2 - 0.05), 0.62, -D / 2 + 0.25], 0.016, MAT.chrome, false); beam(g, [sx * (W / 2 - 0.06), 0.25, D / 2 - 0.06], [sx * (W / 2 - 0.06), 0.65, D / 2 - 0.06], 0.04, 0.04); pulley(g, sx * (W / 2 - 0.06), 0.62, D / 2 - 0.08, 'x', 0.025); cableLine(g, [sx * (W / 2 - 0.06), 0.62, D / 2 - 0.08], [sx * 0.18, 0.4, 0.4]); }
    box(g, W * 0.9, 0.012, 0.012, MAT.accent, 0, 0.14, -D / 2 - 0.002);
  },
  inbody(g, s) {
    const W = s.w, D = s.d, H = s.h;
    rbox(g, W, 0.08, D * 0.6, MAT.white, 0, 0.04, D * 0.12, 0.03, 2);
    for (const sx of [-1, 1]) { rbox(g, 0.14, 0.006, 0.24, MAT.steel, sx * 0.12, 0.083, D * 0.14, 0.003); rbox(g, 0.1, 0.006, 0.06, MAT.steel, sx * 0.12, 0.083, D * 0.33, 0.003); }
    beam(g, [0, 0.05, -D * 0.25], [0, H - 0.05, -D * 0.3], 0.09, 0.07, MAT.white);
    for (const sx of [-1, 1]) { cableLine(g, [sx * 0.06, H - 0.15, -D * 0.29], [sx * 0.22, 0.95, -D * 0.2]); rbox(g, 0.04, 0.12, 0.04, MAT.steel, sx * 0.24, 0.92, -D * 0.2, 0.015); }
    const c = grp(g, 0, H, -D * 0.3, -0.4); rbox(c, 0.42, 0.3, 0.05, MAT.white, 0, 0, 0, 0.02, 2); box(c, 0.36, 0.24, 0.004, MAT.screen, 0, 0, 0.026);
  },
  desk(g, s) {
    // sculptural reception desk: stone top, fluted concrete body, amber light reveal
    box(g, s.w * 0.85, s.h - 0.08, s.d * 0.98, MAT.frameLight, 0.06, (s.h - 0.08) / 2, 0);
    for (let i = 0; i < 16; i++) rbox(g, 0.06, s.h - 0.12, 0.16, MAT.stone, -s.w * 0.42, (s.h - 0.12) / 2 + 0.04, -s.d / 2 + 0.12 + i * (s.d - 0.2) / 15, 0.025, 2);
    rbox(g, s.w, 0.05, s.d, MAT.stone, 0, s.h - 0.025, 0, 0.015, 2); box(g, 0.02, 0.03, s.d * 0.95, MAT.accent, -s.w * 0.45, 0.05, 0);
    rbox(g, 0.3, 0.025, s.d * 0.9, MAT.stone, s.w * 0.25, 0.76, 0, 0.008);
    const mon = grp(g, 0.2, s.h + 0.18, -0.5, 0, Math.PI / 2); rbox(mon, 0.52, 0.34, 0.03, MAT.frame, 0, 0, 0, 0.01); box(mon, 0.48, 0.3, 0.004, MAT.screen, 0, 0, 0.016); beam(mon, [0, -0.17, -0.02], [0, -0.26, -0.02], 0.04, 0.02, MAT.frame, false);
    rbox(g, 0.18, 0.02, 0.1, MAT.frame, 0.2, s.h + 0.01, 0.2, 0.005); rbox(g, 0.08, 0.1, 0.08, MAT.frame, 0.25, s.h + 0.05, -1.0, 0.01); box(g, 0.06, 0.06, 0.004, MAT.screen, 0.25, s.h + 0.06, -1.04).rotation.y = Math.PI / 2;
  },
  gates(g, s) {
    // posts at the lane boundaries: equal lanes by default, or s.lanes = clear widths (m).
    // With s.lanes the two outer posts are slim glass-edge posts fixed to the partition and only the centre post is a full
    // reader cabinet, so a 2-lane line reads as exactly two passages (standard + wide accessible lane).
    const xs = s.lanes ? s.lanes.reduce((a, l) => [...a, a[a.length - 1] + 0.2 + l], [-s.w / 2 + 0.1]) : [0, 1, 2, 3].map((i) => -s.w / 2 + 0.12 + i * ((s.w - 0.24) / 3));
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i], slim = s.lanes && (i === 0 || i === xs.length - 1), pw = slim ? 0.06 : 0.2, px = slim ? x + (i === 0 ? -0.07 : 0.07) : x;
      rbox(g, pw, 1.0, s.d, MAT.frame, px, 0.5, 0, slim ? 0.02 : 0.04, 2); rbox(g, pw + 0.005, 0.02, s.d * 0.98, MAT.stone, px, 1.0, 0, 0.008);
      box(g, pw + 0.01, 0.012, s.d * 0.9, MAT.accent, px, 0.985, 0);
      if (!slim) {
        for (const sz of [-1, 1]) rbox(g, 0.12, 0.1, 0.004, MAT.screen, x, 0.9, sz * (s.d / 2 + 0.002), 0.002);
        rbox(g, 0.12, 0.02, 0.12, MAT.screen, x, 1.012, -s.d / 2 + 0.15, 0.005);
        for (const sx of [-1, 1]) box(g, 0.004, 0.012, s.d * 0.8, MAT.ledWhite, x + sx * 0.102, 0.2, 0);
      }
    }
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i] + (s.lanes && i === 0 ? -0.04 : 0.1), x1 = xs[i + 1] - (s.lanes && i + 1 === xs.length - 1 ? -0.04 : 0.1), x = (x0 + x1) / 2, half = (x1 - x0) / 2;
      for (const sx of [-1, 1]) rbox(g, half - 0.02, 0.7, 0.012, MAT.glass, x + sx * (half / 2), 0.8, 0, 0.004);
      // floor graphics: lane light strip + entry chevron on both approaches (green = open lane)
      for (const sz of [-1, 1]) for (const k of [0, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(0.42, half * 1.3), 0.05), MAT.ledGreen || (MAT.ledGreen = new THREE.MeshBasicMaterial({ color: 0x3ddc84, toneMapped: false }))); c.rotation.x = -Math.PI / 2; c.position.set(x, 0.021, sz * (s.d / 2 + 0.25 + k * 0.14)); g.add(c); }
      if (s.lanes && s.lanes[i] >= 0.85) { const t = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), MAT.ledWhite); t.rotation.x = -Math.PI / 2; t.position.set(x, 0.021, s.d / 2 + 0.75); g.add(t); } // accessible-lane roundel
    }
  },
  sofa(g, s) {
    rbox(g, s.w, 0.3, s.d, MAT.fabric, 0, 0.18, 0, 0.05, 2);
    const n = Math.max(2, Math.round(s.w / 0.8));
    for (let i = 0; i < n; i++) { const cw = (s.w - 0.4) / n; rbox(g, cw - 0.02, 0.14, s.d * 0.7, MAT.fabricWarm, -s.w / 2 + 0.2 + cw * (i + 0.5), 0.4, -0.05, 0.05, 2); rbox(g, cw - 0.02, 0.4, 0.16, MAT.fabric, -s.w / 2 + 0.2 + cw * (i + 0.5), 0.6, s.d / 2 - 0.16, 0.06, 2); }
    rbox(g, s.w, 0.45, 0.14, MAT.fabric, 0, 0.53, s.d / 2 - 0.07, 0.04, 2);
    for (const sx of [-1, 1]) rbox(g, 0.18, 0.28, s.d, MAT.fabric, sx * (s.w / 2 - 0.09), 0.47, 0, 0.06, 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.02, 0.04, MAT.steel, sx * (s.w / 2 - 0.08), 0.02, sz * (s.d / 2 - 0.08), 'y', 8);
  },
  cafetable(g, s) {
    cyl(g, s.w / 2, 0.035, MAT.stone, 0, s.h - 0.017, 0, 'y', 32); cyl(g, 0.035, s.h - 0.04, MAT.frame, 0, (s.h - 0.04) / 2, 0, 'y', 12); cyl(g, 0.22, 0.03, MAT.frame, 0, 0.015, 0, 'y', 24);
    cyl(g, 0.04, 0.12, MAT.ceramic, 0.12, s.h + 0.06, 0.05, 'y', 12); cyl(g, 0.035, 0.09, MAT.woodDark, -0.1, s.h + 0.045, -0.08, 'y', 12); // cup + small vase
  },
  cafechair(g, s) {
    // rounded bouclé tub chair on a light oak frame
    const bou = MAT.boucle || (MAT.boucle = new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 1 }));
    const oak = MAT.oak || (MAT.oak = new THREE.MeshStandardMaterial({ color: 0xc89a64, roughness: 0.6 }));
    rbox(g, s.w * 0.86, 0.14, s.d * 0.8, bou, 0, 0.42, 0.02, 0.06, 3);
    tor(g, s.w * 0.36, 0.09, bou, 0, 0.6, 0.02, 'y', 28, Math.PI * 1.25); g.children[g.children.length - 1].rotation.y = Math.PI * 0.875;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const m = cyl(g, 0.02, 0.36, oak, sx * s.w * 0.33, 0.18, sz * s.d * 0.3, 'y', 8); }
    rbox(g, s.w * 0.75, 0.04, s.d * 0.7, oak, 0, 0.36, 0.02, 0.01);
  },
  planter(g, s) {
    // ribbed terracotta-black pot, trunk and a layered canopy of leaf clusters
    cyl(g, s.w / 2, 0.55, MAT.frame, 0, 0.275, 0, 'y', 24, s.w * 0.4); cyl(g, s.w / 2 - 0.03, 0.02, MAT.woodDark, 0, 0.54, 0, 'y', 24);
    cyl(g, 0.03, s.h - 0.9, MAT.woodDark, 0, 0.55 + (s.h - 0.9) / 2, 0, 'y', 8);
    const lf = MAT.leaf || (MAT.leaf = new THREE.MeshStandardMaterial({ color: 0x3f6b35, roughness: 0.8, flatShading: true }));
    const lf2 = MAT.leaf2 || (MAT.leaf2 = new THREE.MeshStandardMaterial({ color: 0x5c8a45, roughness: 0.8, flatShading: true }));
    let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 22; k++) {
      const a = rnd() * Math.PI * 2, rad = 0.05 + rnd() * s.w * 0.45, y = s.h - 0.75 + rnd() * 0.65;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09 + rnd() * 0.08, 0), k % 3 ? lf : lf2); m.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); m.castShadow = true; g.add(m);
    }
  },
  armchair(g, s) {
    rbox(g, s.w, 0.3, s.d, MAT.fabricWarm, 0, 0.19, 0, 0.06, 2); rbox(g, s.w * 0.7, 0.12, s.d * 0.7, MAT.fabricWarm, 0, 0.4, -0.04, 0.05, 2);
    rbox(g, s.w, 0.42, 0.16, MAT.fabricWarm, 0, 0.53, s.d / 2 - 0.08, 0.06, 2);
    for (const sx of [-1, 1]) { rbox(g, 0.14, 0.24, s.d, MAT.fabricWarm, sx * (s.w / 2 - 0.07), 0.44, 0, 0.06, 2); for (const sz of [-1, 1]) cyl(g, 0.018, 0.04, MAT.steel, sx * (s.w / 2 - 0.07), 0.02, sz * (s.d / 2 - 0.07), 'y', 8); }
  },
  table(g, s) { rbox(g, s.w, 0.04, s.d, MAT.stone, 0, s.h, 0, 0.015, 2); rbox(g, s.w * 0.5, s.h, s.d * 0.4, MAT.frame, 0, s.h / 2, 0, 0.03, 2); box(g, 0.2, 0.03, 0.14, MAT.woodDark, 0.2, s.h + 0.035, 0); },
  staffchair(g, s) {
    rbox(g, 0.42, 0.06, 0.42, MAT.fabric, 0, 0.72, 0, 0.02, 2); rbox(g, 0.4, 0.22, 0.04, MAT.fabric, 0, 0.9, 0.19, 0.02, 2);
    cyl(g, 0.025, 0.66, MAT.steel, 0, 0.36, 0, 'y', 10); cyl(g, 0.2, 0.015, MAT.steel, 0, 0.008, 0, 'y', 20); tor(g, 0.17, 0.008, MAT.steel, 0, 0.3, 0, 'y', 24);
  },
  retail(g, s) {
    // dark back panel, walnut shelves with LED edge, product boxes in brand colours
    rbox(g, s.w, s.h, 0.04, MAT.frame, 0, s.h / 2, -s.d / 2 + 0.02, 0.005);
    const cols = [MAT.accent, MAT.woodDark, MAT.ledWhite, MAT.frame];
    for (let i = 0; i < 5; i++) {
      const y = 0.15 + i * 0.4; box(g, s.w - 0.04, 0.025, s.d - 0.05, MAT.woodDark, 0, y, 0.01); box(g, s.w - 0.06, 0.006, 0.01, MAT.ledWhite, 0, y - 0.016, s.d / 2 - 0.03);
      if (i < 4) for (let k = 0; k < 5; k++) rbox(g, 0.14, 0.2 + ((k + i) % 3) * 0.04, 0.16, cols[(k + i) % 4], -s.w / 2 + 0.16 + k * 0.22, y + 0.13 + ((k + i) % 3) * 0.02, 0.02, 0.01);
    }
  },
  merchtable(g, s) {
    rbox(g, s.w, 0.05, s.d, MAT.woodDark, 0, s.h - 0.025, 0, 0.01); rbox(g, s.w - 0.2, s.h - 0.05, s.d - 0.2, MAT.frame, 0, (s.h - 0.05) / 2, 0, 0.01);
    for (let k = 0; k < 4; k++) rbox(g, 0.22, 0.05, 0.3, k % 2 ? MAT.accent : MAT.frame, -0.45 + k * 0.3, s.h + 0.025, 0, 0.005); // folded tees
  },
  shelving(g, s) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.035, s.h, 0.035, MAT.steel, sx * (s.w / 2 - 0.02), s.h / 2, sz * (s.d / 2 - 0.02));
    for (let i = 0; i < 5; i++) box(g, s.w, 0.02, s.d, MAT.steel, 0, 0.12 + i * ((s.h - 0.2) / 4), 0);
    const boxes = [[-0.35, 0, 0.3], [0.05, 0, 0.25], [0.4, 1, 0.22], [-0.3, 2, 0.28], [0.2, 2, 0.3], [-0.1, 3, 0.2]];
    for (const [x, lvl, h] of boxes) rbox(g, 0.32, h, s.d * 0.8, lvl % 2 ? MAT.frame : MAT.woodDark, x, 0.13 + lvl * ((s.h - 0.2) / 4) + h / 2, 0, 0.01);
  },
  cleansink(g, s) {
    rbox(g, s.w, 0.4, s.d, MAT.ceramic, 0, s.h - 0.2, 0, 0.04, 2); box(g, s.w * 0.8, 0.02, s.d * 0.7, MAT.frame, 0, s.h - 0.01, -0.02);
    for (const sx of [-1, 1]) box(g, 0.04, s.h - 0.4, 0.04, MAT.steel, sx * (s.w / 2 - 0.05), (s.h - 0.4) / 2, s.d / 2 - 0.06);
    tube(g, [0, s.h + 0.05, s.d / 2 - 0.04], [0, s.h + 0.25, s.d / 2 - 0.04], 0.015, MAT.chrome, 8); tube(g, [0, s.h + 0.25, s.d / 2 - 0.04], [0, s.h + 0.25, s.d / 2 - 0.2], 0.015, MAT.chrome, 8);
    // mop bucket trolley beside it
    rbox(g, 0.4, 0.3, 0.3, MAT.accentPaint, s.w / 2 + 0.3, 0.2, -0.05, 0.03, 2); rod(g, [s.w / 2 + 0.3, 0.35, 0.05], [s.w / 2 + 0.3, 1.2, 0.12], 0.012, MAT.steel);
  },
  hvac(g, s) {
    rbox(g, s.w, s.h - 0.1, s.d, MAT.steel, 0, s.h / 2 + 0.05, 0, 0.02);
    for (const sx of [-1, 1]) box(g, 0.05, 0.1, s.d - 0.1, MAT.frame, sx * (s.w / 2 - 0.1), 0.05, 0);
    for (let i = 0; i < 6; i++) box(g, s.w * 0.4, 0.015, 0.006, MAT.frame, -s.w * 0.22, 0.5 + i * 0.12, -s.d / 2 - 0.003);
    rbox(g, 0.36, 0.2, 0.01, MAT.screen, s.w * 0.25, 1.3, -s.d / 2 - 0.006, 0.005);
    for (const x of [-0.45, 0.45]) box(g, 0.4, (2.8 - s.h), 0.4, MAT.steel, x, s.h + (2.8 - s.h) / 2, 0.1);
  },
  elec(g, s) {
    for (const x of [-s.w / 4, s.w / 4]) { rbox(g, s.w / 2 - 0.02, s.h, s.d, MAT.frame, x, s.h / 2, 0, 0.01); box(g, 0.02, 0.18, 0.02, MAT.steel, x + s.w / 4 - 0.08, 1.1, -s.d / 2 - 0.01); }
    for (let i = 0; i < 8; i++) box(g, 0.012, 0.012, 0.006, i % 3 ? MAT.accent : MAT.led, s.w / 4 - 0.18 + (i % 4) * 0.04, 1.6 + Math.floor(i / 4) * 0.05, -s.d / 2 - 0.004);
  },
  water(g, s) {
    rbox(g, s.w, s.h, s.d, MAT.steel, 0, s.h / 2, 0, 0.03, 2); rbox(g, s.w * 0.8, 0.5, 0.02, MAT.frame, 0, s.h - 0.3, -s.d / 2 - 0.005, 0.01);
    rbox(g, s.w * 0.7, 0.03, 0.18, MAT.steel, 0, 0.55, -s.d / 2 - 0.08, 0.01); cyl(g, 0.02, 0.06, MAT.chrome, 0, 0.92, -s.d / 2 - 0.05, 'y', 10);
    box(g, s.w * 0.5, 0.012, 0.006, MAT.accent, 0, s.h - 0.06, -s.d / 2 - 0.004);
  },
  sidetable(g, s) { cyl(g, s.w / 2, 0.03, MAT.stone, 0, s.h, 0, 'y', 28); cyl(g, 0.025, s.h, MAT.frame, 0, s.h / 2, 0, 'y', 10); cyl(g, 0.17, 0.02, MAT.frame, 0, 0.01, 0, 'y', 20); },
  bistro(g, s) {
    // round café table (Ø 0.7 m) with a chair on each side, facing it
    cyl(g, 0.35, 0.03, MAT.stone, 0, 0.74, 0, 'y', 32); cyl(g, 0.03, 0.72, MAT.frame, 0, 0.37, 0, 'y', 10); cyl(g, 0.24, 0.025, MAT.frame, 0, 0.012, 0, 'y', 24);
    for (const sx of [-1, 1]) {
      const c = grp(g, sx * 0.62, 0, 0); c.rotation.y = sx * Math.PI / 2;
      rbox(c, 0.42, 0.05, 0.42, MAT.fabricWarm, 0, 0.46, 0, 0.02, 2); rbox(c, 0.42, 0.36, 0.04, MAT.fabricWarm, 0, 0.7, 0.2, 0.02, 2);
      for (const lx of [-1, 1]) for (const lz of [-1, 1]) cyl(c, 0.014, 0.44, MAT.frame, lx * 0.18, 0.22, lz * 0.18, 'y', 8);
    }
  },
  bar(g, s) {
    rbox(g, s.w, s.h - 0.05, s.d, MAT.woodDark, 0, (s.h - 0.05) / 2, 0, 0.02);
    for (let i = 0; i < Math.round(s.w / 0.1); i++) box(g, 0.006, s.h - 0.15, 0.004, MAT.frame, -s.w / 2 + 0.05 + i * 0.1, (s.h - 0.05) / 2, -s.d / 2 - 0.001);
    rbox(g, s.w + 0.1, 0.05, s.d + 0.1, MAT.stone, 0, s.h - 0.025, 0, 0.015, 2); box(g, s.w, 0.02, 0.02, MAT.accent, 0, 0.1, -s.d / 2 - 0.01);
    for (let i = 0; i < 4; i++) { const x = -s.w / 2 + 0.4 + i * 0.8; rbox(g, 0.36, 0.05, 0.36, MAT.pad, x, 0.76, -s.d / 2 - 0.4, 0.02, 2); cyl(g, 0.025, 0.73, MAT.steel, x, 0.37, -s.d / 2 - 0.4, 'y', 12); cyl(g, 0.18, 0.015, MAT.steel, x, 0.008, -s.d / 2 - 0.4, 'y', 24); tor(g, 0.15, 0.008, MAT.steel, x, 0.3, -s.d / 2 - 0.4, 'y', 24); }
    // espresso machine, blender, cups
    rbox(g, 0.5, 0.4, 0.4, MAT.steel, s.w * 0.3, s.h + 0.2, 0.05, 0.03, 2); box(g, 0.4, 0.04, 0.004, MAT.accent, s.w * 0.3, s.h + 0.34, -0.153);
    for (let i = 0; i < 2; i++) { cyl(g, 0.07, 0.12, MAT.frame, -s.w * 0.2 + i * 0.3, s.h + 0.06, 0.1, 'y', 14); cyl(g, 0.06, 0.2, MAT.glass, -s.w * 0.2 + i * 0.3, s.h + 0.22, 0.1, 'y', 14); }
    for (let i = 0; i < 6; i++) cyl(g, 0.035, 0.09, MAT.ceramic, -s.w * 0.42 + i * 0.09, s.h + 0.045, 0.2, 'y', 12);
  },
  creatordesk(g, s) {
    // walnut slab on a dark plinth; the camera side (local -z, the side the user faces) gets an amber LED line
    rbox(g, s.w, 0.05, s.d, MAT.woodDark, 0, s.h - 0.025, 0, 0.012, 2);
    rbox(g, s.w - 0.3, s.h - 0.05, 0.05, MAT.frame, 0, (s.h - 0.05) / 2, -s.d / 2 + 0.12, 0.01);
    for (const sx of [-1, 1]) rbox(g, 0.08, s.h - 0.05, s.d - 0.2, MAT.frame, sx * (s.w / 2 - 0.2), (s.h - 0.05) / 2, 0, 0.01);
    box(g, s.w - 0.34, 0.015, 0.01, MAT.accent, 0, 0.12, -s.d / 2 + 0.09);
    // two podcast microphones on arms, a laptop and a phone stand
    for (const sx of [-1, 1]) {
      cyl(g, 0.05, 0.02, MAT.frame, sx * 0.5, s.h + 0.01, 0.15, 'y', 16);
      rod(g, [sx * 0.5, s.h + 0.02, 0.15], [sx * 0.5, s.h + 0.3, 0.05], 0.01, MAT.steel);
      rod(g, [sx * 0.5, s.h + 0.3, 0.05], [sx * 0.5, s.h + 0.34, -0.12], 0.01, MAT.steel);
      cyl(g, 0.03, 0.14, MAT.frame, sx * 0.5, s.h + 0.34, -0.17, 'z', 14);
    }
    const lap = grp(g, 0, s.h + 0.01, 0.1); rbox(lap, 0.34, 0.012, 0.24, MAT.steel, 0, 0.006, 0, 0.004); const scr = grp(lap, 0, 0.012, 0.12, -0.35); rbox(scr, 0.34, 0.22, 0.01, MAT.steel, 0, 0.11, 0, 0.004); box(scr, 0.31, 0.19, 0.003, MAT.screen, 0, 0.11, -0.006);
    rbox(g, 0.08, 0.15, 0.01, MAT.frame, 0.85, s.h + 0.08, -0.25, 0.004);
  },
  // content-studio lighting is ceiling-hung (keeps the floor clear for filming): a black ceiling track,
  // a spring pantograph dropping to the head, head tilted down towards the backdrop
  camrig(g, s) {
    const C = CEIL_H;
    rbox(g, 0.06, 0.04, 1.2, MAT.frame, 0, C - 0.02, 0, 0.01); // ceiling track
    for (const [y0, y1, x] of [[C - 0.04, C - 0.4, -0.06], [C - 0.4, C - 0.8, 0.06]]) { rod(g, [x, y0, 0], [-x, y1, 0], 0.01, MAT.steel); rod(g, [-x, y0, 0], [x, y1, 0], 0.01, MAT.steel); }
    rod(g, [0, C - 0.8, 0], [0, 1.75, 0], 0.016, MAT.frame);
    const h = grp(g, 0, 1.68, 0, 0.12);
    rbox(h, 0.14, 0.09, 0.08, MAT.frame, 0, 0, 0, 0.01); cyl(h, 0.035, 0.09, MAT.frame, 0, 0, -0.08, 'z', 16);
    tor(h, 0.2, 0.018, MAT.ledWhite, 0, 0, -0.13, 'z', 40);
    rbox(h, 0.07, 0.14, 0.01, MAT.screen, 0.12, 0.03, 0.02, 0.004);
  },
  softbox(g, s) {
    const C = CEIL_H;
    rbox(g, 0.06, 0.04, 1.2, MAT.frame, 0, C - 0.02, 0, 0.01); // ceiling track
    for (const [y0, y1, x] of [[C - 0.04, C - 0.35, -0.07], [C - 0.35, C - 0.62, 0.07]]) { rod(g, [x, y0, 0], [-x, y1, 0], 0.01, MAT.steel); rod(g, [-x, y0, 0], [x, y1, 0], 0.01, MAT.steel); }
    rod(g, [0, C - 0.62, 0], [0, 2.18, 0], 0.014, MAT.frame);
    const h = grp(g, 0, 2.05, 0, -0.55); rbox(h, 0.6, 0.6, 0.24, MAT.frame, 0, 0, 0.05, 0.02); box(h, 0.56, 0.56, 0.01, MAT.ledWhite, 0, 0, -0.075);
  },
  officedesk(g, s) {
    rbox(g, s.w, 0.03, s.d, MAT.wood, 0, 0.74, 0, 0.008);
    for (const sx of [-1, 1]) { beam(g, [sx * (s.w / 2 - 0.05), 0.02, 0], [sx * (s.w / 2 - 0.05), 0.725, 0], 0.05, 0.05); rbox(g, 0.06, 0.03, s.d * 0.85, MAT.frame, sx * (s.w / 2 - 0.05), 0.015, 0, 0.01); }
    const m = grp(g, 0, 0.98, 0.15); rbox(m, 0.58, 0.34, 0.03, MAT.frame, 0, 0, 0, 0.01); box(m, 0.55, 0.31, 0.004, MAT.screen, 0, 0, -0.016); beam(m, [0, -0.17, 0.02], [0, -0.23, 0.02], 0.04, 0.02, MAT.frame, false);
    rbox(g, 0.42, 0.015, 0.14, MAT.frame, 0, 0.76, -0.15, 0.004);
    pad(g, 0.48, 0.08, 0.46, 0, 0.47, -0.55, 0, 0, MAT.fabric); pad(g, 0.46, 0.5, 0.06, 0, 0.8, -0.78, 0.1, 0, MAT.fabric); cyl(g, 0.025, 0.4, MAT.steel, 0, 0.22, -0.55, 'y', 10);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; tube(g, [0, 0.05, -0.55], [Math.cos(a) * 0.25, 0.04, -0.55 + Math.sin(a) * 0.25], 0.015, MAT.frame, 6); }
  },
  lockers(g, s) {
    box(g, s.w, s.h, s.d, MAT.woodDark, 0, s.h / 2, 0);
    rbox(g, s.w + 0.02, 0.1, s.d + 0.02, MAT.frame, 0, 0.05, 0, 0.01);
    const cols = Math.floor(s.d / 0.33);
    for (let i = 0; i <= cols; i++) box(g, s.w + 0.01, s.h, 0.012, MAT.frame, 0, s.h / 2, -s.d / 2 + (i * s.d) / cols);
    for (const y of [s.h / 3, (2 * s.h) / 3]) box(g, s.w + 0.01, 0.012, s.d, MAT.frame, 0, y, 0);
    for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) {
      const z = -s.d / 2 + (i + 0.5) * (s.d / cols), y0 = j * (s.h / 3);
      rbox(g, 0.012, 0.07, 0.05, MAT.frame, s.w / 2 + 0.006, y0 + s.h / 6, z + s.d / cols * 0.3, 0.004);
      box(g, 0.004, 0.02, 0.03, MAT.accent, s.w / 2 + 0.013, y0 + s.h / 6 + 0.02, z + s.d / cols * 0.3);
      for (let v = 0; v < 3; v++) box(g, 0.004, 0.006, s.d / cols * 0.5, MAT.frame, s.w / 2 + 0.002, y0 + s.h / 3 - 0.08 - v * 0.02, z);
      box(g, 0.003, 0.03, 0.05, MAT.label, s.w / 2 + 0.002, y0 + s.h / 3 - 0.16, z - s.d / cols * 0.2);
    }
  },
  cbench(g, s) {
    for (let i = 0; i < 5; i++) rbox(g, s.w / 5 - 0.01, 0.04, s.d, MAT.wood, -s.w / 2 + (i + 0.5) * (s.w / 5), s.h - 0.02, 0, 0.008);
    rbox(g, s.w * 0.5, s.h - 0.04, s.d * 0.9, MAT.frame, 0, (s.h - 0.04) / 2, 0, 0.02, 2);
    box(g, 0.01, 0.01, s.d * 0.88, MAT.led, 0, 0.03, -0.0).position.x = -s.w * 0.25 - 0.006;
  },
  shower(g, s) {
    // an enclosed bay: tiled back wall, solid HPL side panels, a glass door at the front
    box(g, s.w, 0.05, s.d, MAT.stone, 0, 0.025, 0); box(g, s.w * 0.15, 0.052, 0.04, MAT.steel, 0, 0.026, 0);
    box(g, s.w, s.h, 0.04, MAT.stone, 0, s.h / 2, s.d / 2);
    for (const sx of [-1, 1]) box(g, 0.03, s.h, s.d, MAT.frame, sx * (s.w / 2 - 0.02), s.h / 2, 0);
    box(g, s.w - 0.08, s.h - 0.15, 0.012, MAT.glass, 0, (s.h - 0.15) / 2 + 0.06, -s.d / 2 + 0.02);
    box(g, s.w - 0.06, 0.025, 0.04, MAT.steel, 0, s.h - 0.08, -s.d / 2 + 0.02);
    rod(g, [s.w / 2 - 0.15, 0.95, -s.d / 2 - 0.01], [s.w / 2 - 0.15, 1.25, -s.d / 2 - 0.01], 0.012, MAT.chrome);
    cyl(g, 0.12, 0.02, MAT.chrome, 0, s.h - 0.15, s.d / 2 - 0.2); tube(g, [0, s.h - 0.14, s.d / 2 - 0.2], [0, s.h - 0.14, s.d / 2 - 0.02], 0.012, MAT.chrome, 8);
    rbox(g, 0.1, 0.16, 0.04, MAT.chrome, 0.15, 1.1, s.d / 2 - 0.04, 0.01); rbox(g, 0.3, 0.12, 0.08, MAT.stone, -0.2, 1.3, s.d / 2 - 0.06, 0.01);
  },
  wc(g, s) {
    // an enclosed cubicle: HPL side and back panels (raised 0.12 m), the door at the front, left ajar
    for (const sx of [-1, 1]) box(g, 0.03, s.h - 0.12, s.d, MAT.woodDark, sx * (s.w / 2 - 0.015), (s.h + 0.12) / 2, 0);
    box(g, s.w, s.h - 0.12, 0.03, MAT.woodDark, 0, (s.h + 0.12) / 2, s.d / 2 - 0.015);
    for (const sx of [-1, 1]) cyl(g, 0.012, 0.12, MAT.steel, sx * (s.w / 2 - 0.015), 0.06, 0, 'y', 8);
    const door = grp(g, -s.w / 2 + 0.04, 0, -s.d / 2 + 0.015); door.rotation.y = 0.45;
    box(door, s.w - 0.1, s.h - 0.12, 0.03, MAT.woodDark, (s.w - 0.1) / 2, (s.h + 0.12) / 2, 0);
    rbox(door, 0.05, 0.12, 0.02, MAT.steel, s.w - 0.2, 1.0, -0.03, 0.006); box(door, 0.04, 0.02, 0.006, MAT.accent, s.w - 0.2, 1.08, -0.02);
    rbox(g, 0.36, 0.38, 0.5, MAT.ceramic, 0, 0.2, s.d / 2 - 0.33, 0.12, 2); rbox(g, 0.38, 0.03, 0.46, MAT.ceramic, 0, 0.41, s.d / 2 - 0.33, 0.012, 2);
    rbox(g, 0.45, 0.12, 0.12, MAT.ceramic, 0, 0.9, s.d / 2 - 0.06, 0.02, 2); rbox(g, 0.12, 0.08, 0.008, MAT.chrome, 0, 1.0, s.d / 2 - 0.125, 0.003);
  },
  vanity(g, s) {
    rbox(g, s.w, 0.15, s.d, MAT.stone, 0, s.h, 0, 0.012, 2);
    for (const x of [-0.35, 0.35]) { cyl(g, 0.17, 0.08, MAT.ceramic, x, s.h + 0.1, 0, 'y', 28); cyl(g, 0.15, 0.02, MAT.frame, x, s.h + 0.135, 0, 'y', 24); tube(g, [x, s.h + 0.075, s.d / 2 - 0.06], [x, s.h + 0.3, s.d / 2 - 0.06], 0.012, MAT.chrome, 10); tube(g, [x, s.h + 0.3, s.d / 2 - 0.06], [x, s.h + 0.3, s.d / 2 - 0.16], 0.012, MAT.chrome, 10); }
    box(g, s.w, 0.8, 0.02, MAT.chrome, 0, s.h + 0.7, s.d / 2 - 0.01); box(g, s.w, 0.01, 0.01, MAT.ledWhite, 0, s.h + 1.11, s.d / 2 - 0.02);
    box(g, s.w, 0.02, 0.02, MAT.accent, 0, s.h - 0.08, -s.d / 2);
  },
  acc(g, s) {
    rbox(g, 0.38, 0.4, 0.65, MAT.ceramic, -s.w / 2 + 0.5, 0.2, s.d / 2 - 0.45, 0.1, 2); rbox(g, 0.6, 0.1, 0.45, MAT.ceramic, s.w / 2 - 0.4, 0.8, s.d / 2 - 0.3, 0.03, 2);
    for (const x of [-s.w / 2 + 0.2, -s.w / 2 + 0.8]) rod(g, [x, 0.75, s.d / 2 - 0.1], [x, 0.75, s.d / 2 - 0.8], 0.02, MAT.chrome);
    rbox(g, 0.45, 0.05, 0.4, MAT.white, s.w / 2 - 0.35, 0.48, -s.d / 2 + 0.4, 0.015, 2);
    cyl(g, 0.12, 0.02, MAT.chrome, s.w / 2 - 0.35, 1.95, -s.d / 2 + 0.25); rod(g, [s.w / 2 - 0.05, 0.9, -s.d / 2 + 0.2], [s.w / 2 - 0.05, 0.9, -s.d / 2 + 0.8], 0.02, MAT.chrome);
  },
};

/** Merge all meshes sharing a material into a single mesh — large draw-call reduction for complex procedural models. */
function mergeByMaterial(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((o) => { if (o.isMesh) { const k = o.material.uuid; if (!buckets.has(k)) buckets.set(k, { m: o.material, geos: [] }); const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); if (g.index) buckets.get(k).geos.push(g.toNonIndexed()); else buckets.get(k).geos.push(g); } });
  const out = new THREE.Group();
  for (const { m, geos } of buckets.values()) { const merged = mergeGeometries(geos, false); if (merged) { const mesh = new THREE.Mesh(merged, m); mesh.castShadow = mesh.receiveShadow = false; out.add(mesh); } }
  return out;
}

const modelCache = new Map();
/** Build (or clone from cache) the model for a spec. Returns a Group sitting on y=0, front facing -Z. */
export function buildModel(s) {
  const key = `${s.model}|${s.w}|${s.d}|${s.h}`;
  if (!modelCache.has(key)) {
    const g = new THREE.Group();
    (B[s.model] || ((gg) => box(gg, s.w, s.h, s.d, MAT.frameLight, 0, s.h / 2, 0)))(g, s);
    modelCache.set(key, mergeByMaterial(g));
  }
  return modelCache.get(key).clone();
}

/** Contact shadow decal shared texture. */
let shadowTex;
let shadowMat;
export function contactShadow(w, d) {
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); shadowTex = new THREE.CanvasTexture(c);
    shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  }
  const m = new THREE.Mesh(G('plane1', () => new THREE.PlaneGeometry(1, 1)), shadowMat);
  m.rotation.x = -Math.PI / 2; m.scale.set(w * 1.35, d * 1.35, 1); m.position.y = 0.016; m.renderOrder = 1; // 4 mm above the zone floor finish (0.012) — no z-fighting
  return m;
}

/** Simple procedural car for the existing-condition model. */
export function buildCar(len, wid, color) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b0f14, metalness: 0.9, roughness: 0.1 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(len, 0.62, wid), paint); body.position.y = 0.55; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(len * 0.5, 0.48, wid * 0.86), glass); cab.position.set(-len * 0.05, 1.08, 0); g.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(len * 0.42, 0.05, wid * 0.84), paint); roof.position.set(-len * 0.05, 1.33, 0); g.add(roof);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 18), MAT.rubber); wh.rotation.x = Math.PI / 2; wh.position.set(sx * len * 0.32, 0.33, sz * (wid / 2 - 0.08)); g.add(wh); }
  return mergeByMaterial(g);
}

/**
 * Render-batching: merge every mesh under `root` sharing a material (and attribute layout) into one mesh,
 * expressed in `root`'s local space. Originals are kept but hidden so they still serve as raycast / bounding-box proxies.
 */
export function batchStatic(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), rel = new THREE.Matrix4();
  const sources = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.noBatch || !o.visible) return;
    let p = o.parent, hidden = false; while (p && p !== root) { if (!p.visible) hidden = true; p = p.parent; }
    if (hidden) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    rel.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(rel);
    const k = o.material.uuid + '|' + Object.keys(g.attributes).sort().join(',');
    if (!buckets.has(k)) buckets.set(k, { m: o.material, geos: [] });
    buckets.get(k).geos.push(g); sources.push(o);
  });
  const out = new THREE.Group(); out.name = 'batched';
  for (const { m, geos } of buckets.values()) { const merged = mergeGeometries(geos, false); if (merged) { const mesh = new THREE.Mesh(merged, m); mesh.raycast = () => {}; mesh.userData.batched = true; out.add(mesh); } }
  for (const o of sources) o.visible = false;
  root.add(out);
  return out;
}
