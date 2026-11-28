/*
 * 3DNA Digital Twin — "Inside the Process": what happens inside the main production equipment.
 *
 * The selected equipment turns translucent (engine reveal, full) and an animated internal view is placed exactly in
 * its body, sized from the item's own generator parameters: what enters, the transformation, what leaves, and the
 * utilities. Only simplified, meaningful internals are drawn (liquid level, agitator, trays, adsorbent beds, rotor,
 * bowl …). The animation illustrates the operating principle — it is not a certified process design.
 *
 * buildInside(type, bodies, opts) → { group, tick(t, dt), labels:[{ text, kind, at:Vector3 }] }
 * mountInside(ctx) → controller with open(id) / close(); the "Inside this equipment" panel and chips.
 */
import * as THREE from "three";

const COL = { mash: 0xd6a35c, beer: 0xa855f7, steam: 0xffffff, heat: 0xf97316, cool: 0x60a5fa, co2: 0xe5e7eb, eth: 0x22d3ee, water: 0x2dd4bf, grain: 0xf2c14e, meal: 0xf3d9a4, solids: 0x9a6b3c, thin: 0xfacc15, vap: 0xfdba74 };
const m4 = new THREE.Matrix4(), cTmp = new THREE.Color();
const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

function cloud(n, color, size, opacity = 0.95) {
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), n);
  im.frustumCulled = false; im.renderOrder = 6; return im;
}
const put = (im, i, x, y, z, s = 1) => { m4.makeScale(s, s, s).setPosition(x, y, z); im.setMatrixAt(i, m4); };
// a stream along a polyline: faint tube + moving particles (direction = flow)
function flow(group, pts, color, { n = 0, size = 0.16, speed = 2.2, tube = 0.06, opacity = 0.45 } = {}) {
  const P = pts.map((p) => new THREE.Vector3(...p)), path = new THREE.CurvePath();
  for (let i = 1; i < P.length; i++) path.add(new THREE.LineCurve3(P[i - 1], P[i]));
  const len = path.getLength(), cnt = n || Math.max(6, Math.round(len * 1.6));
  group.add(Object.assign(new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, P.length * 8), tube, 8, false), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })), { renderOrder: 5 }));
  const im = cloud(cnt, color, size); group.add(im);
  const v = new THREE.Vector3();
  return (t) => { for (let i = 0; i < cnt; i++) { const u = ((i / cnt) + (t * speed) / len) % 1; path.getPointAt(u, v); put(im, i, v.x, v.y, v.z); } im.instanceMatrix.needsUpdate = true; };
}
const at = (m, x, y, z) => (m.position.set(x, y, z), m);
const glassMat = (color, opacity) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, depthWrite: false, roughness: 0.25, metalness: 0, emissive: color, emissiveIntensity: 0.12 });

// ---------------------------------------------------------------- one builder per equipment type
const B = {
  // fermenter: mash in, agitator, CO₂ bubbles rising, beer through the external plate cooler, beer out at the cone
  ferm(g, [b], L) {
    const { x, z, y0, y1, r } = b, H = y1 - y0, yl = y0 + H * 0.8, ticks = [];
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, yl - y0, 40, 1, true), glassMat(0xb45309, 0.22)); liq.position.set(x, (y0 + yl) / 2, z); g.add(liq);
    const surf = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 40), glassMat(0xfbbf24, 0.35)); surf.rotation.x = -Math.PI / 2; surf.position.set(x, yl, z); g.add(surf);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.94, r * 0.65, 40, 1, true), glassMat(0xb45309, 0.22)); cone.rotation.x = Math.PI; cone.position.set(x, y0 - r * 0.32, z); g.add(cone);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, y1 - (y0 + H * 0.2), 8), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.3 })); shaft.position.set(x, (y1 + y0 + H * 0.2) / 2, z); g.add(shaft);
    const imp = new THREE.Group(); for (const yy of [y0 + H * 0.22, y0 + H * 0.52]) for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(r * 0.7, 0.06, 0.35), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 })); bl.position.set(Math.cos(k * 2.09) * r * 0.35, yy, Math.sin(k * 2.09) * r * 0.35); bl.rotation.y = -k * 2.09; imp.add(bl); }
    imp.position.set(x, 0, z); g.add(imp); ticks.push((t, dt) => { imp.rotation.y += dt * 1.6; });
    const nb = 160, bub = cloud(nb, COL.co2, 0.13, 0.85); g.add(bub);
    ticks.push((t) => { for (let i = 0; i < nb; i++) { const ph = rnd(i), sp = 0.12 + rnd(i, 2) * 0.12, u = (t * sp + ph) % 1, a = rnd(i, 3) * 6.283, rr = Math.sqrt(rnd(i, 4)) * r * 0.85, yy = y0 + 0.3 + u * (yl - y0 - 0.3), w = Math.sin(t * 3 + i) * 0.12; put(bub, i, x + Math.cos(a) * rr * (1 - u * 0.3) + w, yy, z + Math.sin(a) * rr * (1 - u * 0.3), 0.6 + u * 0.9); } bub.instanceMatrix.needsUpdate = true; });
    ticks.push(flow(g, [[x + r * 2.4, y1 + 1.2, z], [x + r * 0.55, y1 + 1.2, z], [x + r * 0.55, yl + 0.2, z]], COL.mash, { speed: 2.4 }));
    ticks.push(flow(g, [[x, y0 - r * 0.62, z], [x, y0 - r * 0.9, z], [x - r * 2.4, y0 - r * 0.9, z]], COL.beer, { speed: 1.8 }));
    ticks.push(flow(g, [[x + r * 0.96, y0 + H * 0.15, z + r * 0.3], [x + r * 2.2, y0 + H * 0.15, z + r * 0.3], [x + r * 2.2, y0 + H * 0.55, z + r * 0.3], [x + r * 0.96, y0 + H * 0.55, z + r * 0.3]], COL.cool, { speed: 2 }));
    ticks.push(flow(g, [[x, yl + 0.1, z], [x, y1 + 1.6, z], [x - r * 1.6, y1 + 2.4, z]], COL.co2, { speed: 1.4, size: 0.12 }));
    L.push([L.in, [x + r * 2.4, y1 + 1.2, z], "in"], [L.out, [x - r * 2.4, y0 - r * 0.9, z], "out"], [L.cool, [x + r * 2.2, y0 + H * 0.35, z + r * 0.3], "util"], [L.gas, [x - r * 1.6, y1 + 2.4, z], "out"]);
    return ticks;
  },
  // distillation column: feed, trays, vapour rising, liquid falling, reboiler heat at the bottom, overhead and bottoms
  column(g, [b], L, o) {
    const { x, z, y0, y1, r } = b, H = y1 - y0, nT = Math.max(6, Math.round(H / 1.4)), ticks = [];
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, H, 32, 1, true), glassMat(0x94a3b8, 0.1)), x, (y0 + y1) / 2, z));
    for (let k = 1; k <= nT; k++) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.05, 28), glassMat(0xe2e8f0, 0.28)); tr.position.set(x, y0 + (H * k) / (nT + 1), z); g.add(tr); }
    const nv = 170, vap = cloud(nv, 0xffffff, 0.12, 0.9); g.add(vap);
    const cA = new THREE.Color(o.rect ? 0xfdba74 : COL.heat), cB = new THREE.Color(COL.eth);
    ticks.push((t) => { for (let i = 0; i < nv; i++) { const u = (t * (0.06 + rnd(i) * 0.05) + rnd(i, 2)) % 1, a = rnd(i, 3) * 6.283 + u * 9, rr = r * (0.25 + rnd(i, 4) * 0.6); put(vap, i, x + Math.cos(a) * rr, y0 + 0.4 + u * (H - 0.6), z + Math.sin(a) * rr, 0.7 + 0.5 * Math.sin(u * 30 + i)); vap.setColorAt(i, cTmp.copy(cA).lerp(cB, u)); } vap.instanceMatrix.needsUpdate = true; if (vap.instanceColor) vap.instanceColor.needsUpdate = true; });
    const nd = 90, drop = cloud(nd, o.rect ? 0x93c5fd : 0xd6a35c, 0.09, 0.9); g.add(drop);
    ticks.push((t) => { for (let i = 0; i < nd; i++) { const u = (t * (0.09 + rnd(i, 5) * 0.06) + rnd(i, 6)) % 1, a = rnd(i, 7) * 6.283; put(drop, i, x + Math.cos(a) * r * 0.82, y1 - 0.4 - u * (H - 0.6), z + Math.sin(a) * r * 0.82); } drop.instanceMatrix.needsUpdate = true; });
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.9, 28), new THREE.MeshBasicMaterial({ color: COL.heat, transparent: true, opacity: 0.45, depthWrite: false })); glow.position.set(x, y0 + 0.5, z); g.add(glow);
    ticks.push((t) => { glow.material.opacity = 0.3 + 0.2 * Math.sin(t * 3); });
    const fy = o.rect ? y0 + 1.2 : y0 + H * 0.62;
    ticks.push(flow(g, [[x - r * 3.2, fy, z], [x - r * 0.9, fy, z]], o.rect ? COL.vap : COL.beer, { speed: 2 }));
    ticks.push(flow(g, [[x + r * 3, y0 + 0.4, z + r * 0.4], [x + r * 0.9, y0 + 0.4, z + r * 0.4]], COL.steam, { speed: 3, size: 0.12 }));
    ticks.push(flow(g, [[x, y1 + 0.2, z], [x, y1 + 1.6, z], [x + r * 3, y1 + 1.6, z]], COL.eth, { speed: 2.2 }));
    ticks.push(flow(g, [[x - r * 0.4, y0 + 0.1, z - r * 0.5], [x - r * 0.4, y0 - 0.6, z - r * 0.5], [x - r * 3, y0 - 0.6, z - r * 0.5]], o.rect ? COL.water : COL.solids, { speed: 1.4 }));
    L.push([L.in, [x - r * 3.2, fy, z], "in"], [L.heat, [x + r * 3, y0 + 0.4, z + r * 0.4], "util"], [L.out, [x + r * 3, y1 + 1.6, z], "out"], [L.bottoms, [x - r * 3, y0 - 0.6, z - r * 0.5], "out"]);
    return ticks;
  },
  // molecular sieve: two beds adsorb (vapour down, water held), two regenerate (water released); the pairs switch
  sieve(g, bodies, L) {
    const ticks = [], beds = [], CY = 9;
    const top = Math.max(...bodies.map((b) => b.y1)), bot = Math.min(...bodies.map((b) => b.y0)), cx = bodies.reduce((a, b) => a + b.x, 0) / bodies.length, cz = bodies.reduce((a, b) => a + b.z, 0) / bodies.length;
    for (const b of bodies) {
      const H = b.y1 - b.y0, bed = new THREE.Mesh(new THREE.CylinderGeometry(b.r * 0.9, b.r * 0.9, H * 0.72, 24), glassMat(0x0ea5e9, 0.22)); bed.position.set(b.x, b.y0 + H * 0.5, b.z); g.add(bed);
      const wet = new THREE.Mesh(new THREE.CylinderGeometry(b.r * 0.92, b.r * 0.92, 1, 24), glassMat(0xf59e0b, 0.42)); g.add(wet);
      const np = 40, pp = cloud(np, 0xffffff, 0.08, 0.9); g.add(pp);
      beds.push({ b, H, wet, pp, np });
    }
    ticks.push((t) => {
      const phase = Math.floor(t / CY) % 2, k = (t % CY) / CY;
      beds.forEach((d, i) => {
        const online = (i < 2) === (phase === 0), sat = online ? k : 1 - k, hb = d.H * 0.72, yb = d.b.y0 + d.H * 0.14;
        d.wet.scale.y = Math.max(0.02, hb * sat); d.wet.position.set(d.b.x, yb + hb - (hb * sat) / 2, d.b.z);
        for (let j = 0; j < d.np; j++) { const u = (t * 0.35 + rnd(j + i * 50)) % 1, a = rnd(j, 9) * 6.283, rr = d.b.r * 0.6 * rnd(j, 8); const y = online ? d.b.y1 - u * (d.H * 0.9) : d.b.y0 + u * (d.H * 0.9); put(d.pp, j, d.b.x + Math.cos(a) * rr, y, d.b.z + Math.sin(a) * rr); d.pp.setColorAt(j, cTmp.set(online ? (y > yb + hb - hb * sat ? 0xfdba74 : COL.eth) : 0xcbd5e1)); }
        d.pp.instanceMatrix.needsUpdate = true; if (d.pp.instanceColor) d.pp.instanceColor.needsUpdate = true;
      });
    });
    ticks.push(flow(g, [[cx - 8, top + 1.2, cz], [cx, top + 1.2, cz]], COL.vap, { speed: 2 }));
    ticks.push(flow(g, [[cx, bot - 0.2, cz], [cx + 8, bot - 0.2, cz]], COL.eth, { speed: 2 }));
    ticks.push(flow(g, [[cx, top + 2.2, cz + 2], [cx - 7, top + 3.2, cz + 2]], 0xcbd5e1, { speed: 1.2, size: 0.1 }));
    L.push([L.in, [cx - 8, top + 1.2, cz], "in"], [L.out, [cx + 8, bot - 0.2, cz], "out"], [L.regen, [cx - 7, top + 3.2, cz + 2], "util"]);
    return ticks;
  },
  // slurry tank: meal and water in, agitator swirl, slurry out to the jet cooker
  slurry(g, [b], L) {
    const { x, z, y0, y1, r } = b, H = y1 - y0, yl = y0 + H * 0.78, ticks = [];
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, yl - y0, 32, 1, true), glassMat(0xd6a35c, 0.25)), x, (y0 + yl) / 2, z));
    const n = 140, sw = cloud(n, COL.meal, 0.09, 0.9); g.add(sw);
    ticks.push((t) => { for (let i = 0; i < n; i++) { const a = rnd(i) * 6.283 + t * (0.8 + rnd(i, 2)), rr = r * (0.2 + 0.7 * rnd(i, 3)), u = (rnd(i, 4) + t * 0.05) % 1; put(sw, i, x + Math.cos(a) * rr, y0 + 0.2 + u * (yl - y0 - 0.3), z + Math.sin(a) * rr); } sw.instanceMatrix.needsUpdate = true; });
    const imp = new THREE.Mesh(new THREE.BoxGeometry(r * 1.2, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 })); imp.position.set(x, y0 + H * 0.25, z); g.add(imp); ticks.push((t, dt) => { imp.rotation.y += dt * 2.4; });
    ticks.push(flow(g, [[x, y1 + 2.4, z], [x, yl + 0.1, z]], COL.meal, { speed: 2.4, size: 0.12 }));
    ticks.push(flow(g, [[x + r * 2.6, y1 + 0.6, z + r * 0.4], [x + r * 0.6, y1 + 0.6, z + r * 0.4], [x + r * 0.6, yl, z + r * 0.4]], COL.water, { speed: 2.2 }));
    ticks.push(flow(g, [[x - r * 0.9, y0 + 0.3, z], [x - r * 2.8, y0 + 0.3, z]], COL.mash, { speed: 1.8 }));
    L.push([L.in, [x, y1 + 2.4, z], "in"], [L.water, [x + r * 2.6, y1 + 0.6, z + r * 0.4], "in"], [L.out, [x - r * 2.8, y0 + 0.3, z], "out"]);
    return ticks;
  },
  // jet cooker: slurry and live steam meet in the nozzle; the mash heats within seconds
  cooker(g, [b], L) {
    const { x, z, y0, y1, r } = b, ticks = [], H = y1 - y0;
    const n = 90, mp = cloud(n, COL.mash, 0.1, 0.95); g.add(mp);
    const c0 = new THREE.Color(COL.meal), c1 = new THREE.Color(0xf97316);
    ticks.push((t) => { for (let i = 0; i < n; i++) { const u = (t * 0.45 + rnd(i)) % 1, a = rnd(i, 2) * 6.283, rr = r * 0.6 * rnd(i, 3); put(mp, i, x + Math.cos(a) * rr, y0 + u * H, z + Math.sin(a) * rr); mp.setColorAt(i, cTmp.copy(c0).lerp(c1, Math.min(1, u * 1.6))); } mp.instanceMatrix.needsUpdate = true; if (mp.instanceColor) mp.instanceColor.needsUpdate = true; });
    ticks.push(flow(g, [[x - 3.2, y0 + 0.2, z], [x, y0 + 0.2, z]], COL.mash, { speed: 2 }));
    ticks.push(flow(g, [[x + 3.2, y0 - 0.4, z], [x, y0 - 0.4, z], [x, y0 + 0.4, z]], COL.steam, { speed: 4, size: 0.12 }));
    ticks.push(flow(g, [[x, y1, z], [x, y1 + 0.8, z], [x - 3, y1 + 0.8, z]], 0xf97316, { speed: 2 }));
    L.push([L.in, [x - 3.2, y0 + 0.2, z], "in"], [L.steam, [x + 3.2, y0 - 0.4, z], "util"], [L.out, [x - 3, y1 + 0.8, z], "out"]);
    return ticks;
  },
  // liquefaction tank: hot mash held at temperature by a steam coil while the enzyme acts; slow circulation
  liq(g, [b], L) {
    const { x, z, y0, y1, r } = b, H = y1 - y0, yl = y0 + H * 0.82, ticks = [];
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, yl - y0, 32, 1, true), glassMat(0xd97706, 0.22)), x, (y0 + yl) / 2, z));
    const pts = []; for (let k = 0; k <= 160; k++) { const a = k * 0.25; pts.push(new THREE.Vector3(x + Math.cos(a) * r * 0.78, y0 + 0.4 + (k / 160) * (yl - y0 - 1.2), z + Math.sin(a) * r * 0.78)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.06, 6), new THREE.MeshBasicMaterial({ color: COL.heat, transparent: true, opacity: 0.8 })); g.add(coil);
    ticks.push((t) => { coil.material.opacity = 0.55 + 0.3 * Math.sin(t * 2.5); });
    const n = 110, sw = cloud(n, 0xfcd34d, 0.09, 0.85); g.add(sw);
    ticks.push((t) => { for (let i = 0; i < n; i++) { const a = rnd(i) * 6.283 + t * 0.35, rr = r * 0.6 * rnd(i, 2), u = (rnd(i, 3) + t * 0.04 * (rnd(i, 5) > 0.5 ? 1 : -1) + 2) % 1; put(sw, i, x + Math.cos(a) * rr, y0 + 0.3 + u * (yl - y0 - 0.4), z + Math.sin(a) * rr); } sw.instanceMatrix.needsUpdate = true; });
    ticks.push(flow(g, [[x + r * 2.6, y1 + 0.8, z], [x, y1 + 0.8, z], [x, yl, z]], 0xf97316, { speed: 2 }));
    ticks.push(flow(g, [[x - r * 0.9, y0 + 0.3, z], [x - r * 2.8, y0 + 0.3, z]], 0xfcd34d, { speed: 1.6 }));
    ticks.push(flow(g, [[x + r * 0.2, y1 + 2.6, z + r * 1.8], [x + r * 0.2, y1 + 2.6, z + r * 0.4], [x + r * 0.2, yl - 0.2, z + r * 0.4]], COL.steam, { speed: 3, size: 0.12 }));
    L.push([L.in, [x + r * 2.6, y1 + 0.8, z], "in"], [L.steam, [x + r * 0.2, y1 + 2.6, z + r * 1.8], "util"], [L.out, [x - r * 2.8, y0 + 0.3, z], "out"]);
    return ticks;
  },
  // hammer mill: grain falls into the mill, hammers on a fast rotor shatter it, meal leaves through the screen
  mill(g, bodies, L) {
    const ticks = [];
    for (const b of bodies) {
      const { x, z, y0 } = b;
      const rot = new THREE.Group(); for (let k = 0; k < 6; k++) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8, roughness: 0.25, emissive: 0x334155 })); h.position.set(Math.cos(k * 1.047) * 0.45, 0, Math.sin(k * 1.047) * 0.45); h.rotation.y = -k * 1.047; rot.add(h); }
      rot.rotation.x = Math.PI / 2; rot.position.set(x, y0 + 1.2, z); g.add(rot); ticks.push((t, dt) => { rot.rotation.y += dt * 22; });
      ticks.push(flow(g, [[x, b.y1 + 1.5, z], [x, y0 + 2.4, z]], COL.grain, { speed: 3, size: 0.12 }));
      ticks.push(flow(g, [[x, y0 + 0.5, z], [x - 3.5, y0 + 0.5, z], [x - 3.5, y0 + 0.5, z + 4]], COL.meal, { speed: 2, size: 0.1 }));
      L.push([L.in, [x, b.y1 + 1.5, z], "in"], [L.out, [x - 3.5, y0 + 0.5, z + 4], "out"]);
    }
    return ticks;
  },
  // decanter centrifuge: the bowl spins; solids are thrown to the wall and scrolled to one end, liquid leaves the other
  centrifuge(g, bodies, L) {
    const ticks = [];
    for (const b of bodies) {
      const { x, z, y0, len, rot } = b, ux = Math.cos(rot), uz = -Math.sin(rot), P = (a, h, s = 0) => [x + ux * a - uz * s, y0 + h, z + uz * a + ux * s];
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.56, len, 24, 1, true), glassMat(0xcbd5e1, 0.18)); bowl.rotation.z = Math.PI / 2; const wrap = new THREE.Group(); wrap.add(bowl); wrap.position.set(...P(0, 1.3)); wrap.rotation.y = rot; g.add(wrap);
      const spin = new THREE.Group(); const scr = []; for (let k = 0; k <= 60; k++) { const a = k * 0.5; scr.push(new THREE.Vector3(-len / 2 + (k / 60) * len, Math.cos(a) * 0.5, Math.sin(a) * 0.5)); }
      spin.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scr), 200, 0.03, 5), new THREE.MeshBasicMaterial({ color: 0x94a3b8 }))); wrap.add(spin);
      ticks.push((t, dt) => { spin.rotation.x += dt * 10; });
      const ns = 70, sol = cloud(ns, COL.solids, 0.08), nl = 70, liq = cloud(nl, COL.thin, 0.07); g.add(sol, liq);
      ticks.push((t) => {
        for (let i = 0; i < ns; i++) { const u = (t * 0.18 + rnd(i)) % 1, a = rnd(i, 2) * 6.283 + t * 8; put(sol, i, ...P(u * len * 0.5, 1.3 + Math.cos(a) * 0.62, Math.sin(a) * 0.62)); }
        for (let i = 0; i < nl; i++) { const u = (t * 0.22 + rnd(i, 3)) % 1, a = rnd(i, 4) * 6.283 + t * 8; put(liq, i, ...P(-u * len * 0.5, 1.3 + Math.cos(a) * 0.3, Math.sin(a) * 0.3)); }
        sol.instanceMatrix.needsUpdate = true; liq.instanceMatrix.needsUpdate = true;
      });
      ticks.push(flow(g, [P(-len / 2 - 1.5, 2.6), P(0, 2.6), P(0, 1.4)], COL.beer, { speed: 2, size: 0.11 }));
      ticks.push(flow(g, [P(len / 2, 1.3), P(len / 2 + 1.8, 0.5)], COL.solids, { speed: 1.2, size: 0.12 }));
      ticks.push(flow(g, [P(-len / 2, 1.3), P(-len / 2 - 1.8, 0.4)], COL.thin, { speed: 1.6, size: 0.1 }));
      if (b === bodies[0]) L.push([L.in, P(-len / 2 - 1.5, 2.6), "in"], [L.out, P(len / 2 + 1.8, 0.5), "out"], [L.thin, P(-len / 2 - 1.8, 0.4), "out"]);
    }
    return ticks;
  }
};

// ---------------------------------------------------------------- bodies of the items, from their generator parameters
export function bodyOf(it) {
  const p = it.params || {}, [x, z] = it.pos, rot = it.rot || 0;
  if (it.type === "tank") { const base = p.base ?? 0.4, legs = p.legs || 0, r = p.r ?? 6, h = p.h ?? 12, y0 = legs ? base + legs + 0.7 * r : base; return { x, z, y0, y1: y0 + h, r }; }
  if (it.type === "vessel") { const legs = p.legs ?? 1.6, r = p.r ?? 1.5, h = p.h ?? 8, y0 = legs + 0.5 * r; return { x, z, y0, y1: y0 + h, r }; }
  if (it.type === "column") { const r = p.r ?? 1.4, h = p.h ?? 30; return { x, z, y0: 3, y1: 3 + h, r }; }
  if (it.type === "centrifuge") { const n = p.n ?? 3; return Array.from({ length: n }, (_, i) => { const lz = (i - (n - 1) / 2) * 3, c = Math.cos(rot), s = Math.sin(rot); return { x: x + lz * s, z: z + lz * c, y0: 0, len: 4.2, rot }; }); }
  if (it.type === "building") { const w = p.w ?? 12, d = p.d ?? 10, h = p.h ?? 10, n = w > 11 ? 2 : 1, c = Math.cos(rot), s = Math.sin(rot); return Array.from({ length: n }, (_, i) => { const lx = -w / 2 + (w / (n + 1)) * (i + 1); return { x: x + lx * c, z: z - lx * s, y0: 0.4, y1: 0.4 + h, r: 1 }; }); }
  return null;
}
export const TYPE_OF = { mill: "mill", slurry: "slurry", cooker: "cooker", liq: "liq", fermenter: "ferm", beercol: "column", rectifier: "rect", sieve: "sieve", centrifuge: "centrifuge" };
export function buildInside(type, bodies, labels) {
  const g = new THREE.Group(), L = [];
  Object.assign(L, labels || {});
  const ticks = (type === "rect" ? B.column(g, bodies, L, { rect: true }) : type === "column" ? B.column(g, bodies, L, {}) : B[type](g, bodies, L)) || [];
  return { group: g, tick: (t, dt) => ticks.forEach((f) => f(t, dt)), labels: L.filter((x) => Array.isArray(x)).map(([text, at, kind]) => ({ text, at: new THREE.Vector3(...at), kind })) };
}

// ---------------------------------------------------------------- the mode: chips, "Inside this equipment" panel, labels
export function mountInside({ root, stage, twin, F, esc, tag, nameOf, onOpen, onClose }) {
  const D = F.inside || {};
  const order = ["mill", "slurry", "cooker", "liq", "ferm", "column", "rect", "sieve", "centrifuge", "evap"];
  const firstOf = (type) => F.equipment.find((e) => TYPE_OF[e.kind] === type && !e.scenario);
  const avail = order.filter((k) => D[k] && (k === "evap" || firstOf(k)));
  const bar = document.createElement("div"); bar.className = "tw-in__bar"; bar.hidden = true;
  const panel = document.createElement("aside"); panel.className = "tw-in__panel"; panel.hidden = true; panel.setAttribute("aria-live", "polite");
  const lab = document.createElement("div"); lab.className = "tw-in__labels";
  stage.append(bar, panel, lab);
  let cur = null, ov = null, isOpen = false;
  const drawBar = () => { bar.innerHTML = `<span class="tw-in__ttl">Inside the Process</span><div class="tw-in__chips">${avail.map((k) => `<button type="button" data-in="${k}" aria-pressed="${cur === k}"${k === "evap" && !firstOf("evap") ? ' class="is-na"' : ""}>${esc(D[k].short || D[k].name)}</button>`).join("")}</div><button type="button" class="tw-in__x" data-in-close aria-label="Close Inside the Process">×</button>`; };
  const row = ([k, v, t]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b>${tag(t)}</li>`;
  function drawPanel(k, id) {
    const d = D[k], it = id ? F.equipment.find((e) => e.id === id) : null;
    panel.innerHTML = `<p class="tw-in__k">Inside this equipment</p><h3>${esc(d.name)}</h3>${it ? `<p class="tw-in__id">${esc(it.id)} · ${esc(nameOf(it))}</p>` : ""}
      <p class="tw-in__p">${esc(d.fn)}</p>
      ${d.na ? "" : `<div class="tw-in__io"><div><em class="in">In</em>${d.in.map((x) => `<span>${esc(x)}</span>`).join("")}</div><div class="tw-in__tr"><em>Inside</em><span>${esc(d.transform)}</span></div><div><em class="out">Out</em>${d.out.map((x) => `<span>${esc(x)}</span>`).join("")}</div></div>
      ${d.util && d.util.length ? `<p class="tw-in__k">Utilities</p><ul class="tw-in__kv">${d.util.map(row).join("")}</ul>` : ""}
      ${d.kpi && d.kpi.length ? `<p class="tw-in__k">Key indicators</p><ul class="tw-in__kv">${d.kpi.map(row).join("")}</ul>` : ""}`}
      <p class="tw-in__note">Simplified animation of the operating principle in the conceptual model — not a certified process design.</p>`;
  }
  function clearOverlay() { if (ov) { twin.removeOverlay(ov.group); ov = null; } lab.innerHTML = ""; }
  function show(k) {
    cur = k; drawBar(); const d = D[k];
    clearOverlay();
    if (k === "evap" && !firstOf("evap")) { twin.reveal([], true); twin.setTraceLinks([]); twin.home(); drawPanel(k); return; }
    const it = firstOf(k), ids = k === "sieve" ? F.equipment.filter((e) => e.kind === "sieve" && !e.scenario).map((e) => e.id) : [it.id];
    const items = ids.map((i) => F.equipment.find((e) => e.id === i));
    const bodies = items.flatMap((x) => { const b = bodyOf(x); return Array.isArray(b) ? b : b ? [b] : []; });
    twin.reveal(ids, true, { full: true });
    twin.setNetworks([]); twin.setTraceLinks(twin.links.filter((l) => ids.includes(l.from) || ids.includes(l.to)).filter((l) => !["control", "fire"].includes(l.net)).map((l) => l.id));
    twin.focusItems(ids, { tight: true, pad: { column: 0.95, rect: 0.95, cooker: 3.4, centrifuge: 1.35, sieve: 1.5, mill: 1.15, ferm: 1.35, slurry: 1.9, liq: 1.7 }[k] || 1.4, lift: matchMedia("(max-width: 900px)").matches ? 0.45 : 0.08 });
    ov = buildInside(k, bodies, d.labels || {});
    const els = ov.labels.map((l) => { const e = document.createElement("span"); e.className = `tw-in__l tw-in__l--${l.kind}`; e.textContent = l.text; lab.appendChild(e); return e; });
    const v = new THREE.Vector3();
    twin.addOverlay(ov.group, (t, dt) => {
      ov.tick(t, dt);
      const w = twin.container.clientWidth, h = twin.container.clientHeight;
      ov.labels.forEach((l, i) => { v.copy(l.at).project(twin.camera); const off = v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1; els[i].style.visibility = off ? "hidden" : "visible"; els[i].style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px)`; });
    });
    drawPanel(k, it.id);
  }
  bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.matches("[data-in-close]")) { close(); return; } if (b.dataset.in) show(b.dataset.in); });
  function open(idOrType) {
    if (!avail.length) return false;
    const it = F.equipment.find((e) => e.id === idOrType), k = it ? TYPE_OF[it.kind] : D[idOrType] ? idOrType : avail.find((x) => x !== "evap") || avail[0];
    if (!k || !D[k]) return false;
    isOpen = true; bar.hidden = panel.hidden = false; root.classList.add("is-inside"); onOpen && onOpen();
    show(k); return true;
  }
  function close() { if (!isOpen) return; isOpen = false; clearOverlay(); bar.hidden = panel.hidden = true; root.classList.remove("is-inside"); twin.reveal([], true); twin.setTraceLinks([]); twin.home(); onClose && onClose(); }
  return { open, close, get isOpen() { return isOpen; }, supports: (it) => !!(it && TYPE_OF[it.kind] && D[TYPE_OF[it.kind]]), types: avail };
}
