// SKY MONKEY QUEST — 3D overlay for the digital twin (layout B). Builds the ceiling rig, stations, the route highlight and an
// animated figure into one group added to window.__sbfc.scene. No edits to the core viewer: everything is driven from
// here and from quest.html. Coordinates: plan metres (X east, Y north) → three.js via V().
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as SQ from '../data/skyquest.js?v=mxj2hu9n';
import { addCeilingCoordination } from './skyquest-ceiling.js?v=mxj2hu9n';
import { CATALOGUE } from '../data/equipment.js?v=mxj2hu9n';
import { EXTRA_CATALOGUE } from '../data/layouts.js?v=mxj2hu9n';
import { COLUMNS } from '../data/site.js?v=mxj2hu9n';

const CX = 15, CY = 18.5;
const V = (X, Y, h = 0) => new THREE.Vector3(X - CX, h, -(Y - CY));
const GOLD = 0xf3c98b, GOLD_DEEP = 0xd6a35c;

/** Box between two plan points at height z, cross-section w (horizontal) × h (vertical). */
function beam(a, b, z, w, h) {
  const A = V(a[0], a[1], z), B = V(b[0], b[1], z), len = A.distanceTo(B);
  const g = new THREE.BoxGeometry(len, h, w);
  g.rotateY(-Math.atan2(B.z - A.z, B.x - A.x)); g.translate((A.x + B.x) / 2, z, (A.z + B.z) / 2);
  return g;
}
/** Cylinder between two 3D points. */
function rod(A, B, r, seg = 8) {
  const len = A.distanceTo(B), g = new THREE.CylinderGeometry(r, r, len, seg);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyQuaternion(q); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
}
/** Walk a plan polyline at a fixed pitch, calling fn(point, dir, normal, k, sAlong). */
function along(pts, pitch, fn, start = pitch / 2) {
  const L = SQ.polyLength(pts); let k = 0;
  for (let s = start; s <= L - pitch / 2 + 1e-6; s += pitch, k++) {
    let r = s;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (r <= l + 1e-9) { const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; fn([a[0] + d[0] * r, a[1] + d[1] * r], d, [-d[1], d[0]], k, s); break; }
      r -= l;
    }
  }
}
function textTexture(text, { w = 512, h = 128, color = '#f3c98b', bg = '#0b0b0c', font = '800 72px Inter, Arial, sans-serif' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = color; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12);
  x.fillStyle = color; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function addSkyQuest(sbfc, opts = {}) {
  const H = sbfc.state?.H || SQ.H;
  const group = new THREE.Group(); group.name = 'skyquest';
  const M = {
    steel: new THREE.MeshStandardMaterial({ color: 0x0d0d0f, metalness: 0.75, roughness: 0.38 }),
    grip: new THREE.MeshStandardMaterial({ color: 0xcfae78, metalness: 0.9, roughness: 0.28 }),
    strap: new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.9 }),
    rope: new THREE.MeshStandardMaterial({ color: 0xb9a37c, roughness: 0.95 }),
    pad: new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.85 }),
    led: new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false, transparent: true, opacity: 0.35 }), // rig LED line (dim = "design")
    glow: new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false, transparent: true, opacity: 0.0, depthWrite: false }),
    floor: new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }),
    tile: new THREE.MeshStandardMaterial({ color: 0x202023, roughness: 0.95 }),
    screen: new THREE.MeshBasicMaterial({ color: 0x0b0b0c, toneMapped: false }),
  };
  const G = { steel: [], grip: [], strap: [], rope: [], pad: [], led: [] };

  const all = [...SQ.SEGMENTS, SQ.LOOP_CLOSE];
  const twinRail = (t) => ['bars', 'ladder', 'rest', 'spin', 'lache'].includes(t);
  for (const seg of all) {
    const P = seg.pts, half = SQ.RIG.width / 2, top = SQ.RIG.top;
    // structure: two side rails (bars / ladder / rest) or one central spine (rings / rope / peg)
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]];
      const ext = 0.03, a2 = [a[0] - d[0] * ext, a[1] - d[1] * ext], b2 = [b[0] + d[0] * ext, b[1] + d[1] * ext];
      if (twinRail(seg.type)) {
        const z = seg.type === 'ladder' ? SQ.GRIP.ladder + 0.025 : top - 0.03;
        for (const s of [-1, 1]) {
          const o = (p) => [p[0] + n[0] * half * s, p[1] + n[1] * half * s];
          G.steel.push(beam(o(a2), o(b2), z, 0.05, 0.06));
          G.led.push(beam(o(a2), o(b2), z - 0.032, 0.018, 0.004)); // LED line in the rail soffit
        }
      } else {
        G.steel.push(beam(a2, b2, top - 0.02, 0.14, 0.08));
        G.led.push(beam(a2, b2, top - 0.062, 0.03, 0.004));
      }
    }
    // hangers to the slab: pairs on twin rails, single on the spine; base plate at the soffit
    along(P, SQ.RIG.hangerPitch, (p, d, n) => {
      const offs = twinRail(seg.type) ? [-half, half] : [0];
      for (const o of offs) {
        const q = [p[0] + n[0] * o, p[1] + n[1] * o];
        G.steel.push(rod(V(q[0], q[1], top - 0.03), V(q[0], q[1], H - 0.012), 0.016, 6));
        const plate = new THREE.BoxGeometry(0.16, 0.012, 0.16); plate.translate(...V(q[0], q[1], H - 0.018).toArray()); G.steel.push(plate);
      }
    }, 0.35);
    // grip elements
    if (seg.type === 'bars' || seg.type === 'ladder') {
      const z = SQ.GRIP[seg.type];
      along(P, SQ.PITCH[seg.type], (p, d, n) => G.grip.push(rod(V(p[0] + n[0] * half, p[1] + n[1] * half, z), V(p[0] - n[0] * half, p[1] - n[1] * half, z), 0.017, 10)));
      if (seg.type === 'bars') along(P, SQ.PITCH.bars, (p, d, n) => { for (const s of [-1, 1]) G.steel.push(rod(V(p[0] + n[0] * half * s, p[1] + n[1] * half * s, z), V(p[0] + n[0] * half * s, p[1] + n[1] * half * s, top - 0.06), 0.012, 6)); });
    } else if (seg.type === 'rings') {
      along(P, SQ.PITCH.rings, (p, d, n, k) => {
        const o = (k % 2 ? 1 : -1) * 0.1, c = [p[0] + n[0] * o, p[1] + n[1] * o], R = 0.095, zc = SQ.GRIP.rings + R;
        const ring = new THREE.TorusGeometry(R, 0.014, 8, 28); ring.rotateY(-Math.atan2(-d[1], d[0])); ring.translate(...V(c[0], c[1], zc).toArray()); G.grip.push(ring);
        G.strap.push(rod(V(c[0], c[1], zc + R), V(p[0], p[1], top - 0.06), 0.012, 6));
      });
    } else if (seg.type === 'peg') {
      for (let i = 0; i < P.length - 1; i++) G.pad.push(beam(P[i], P[i + 1], top - 0.1, 0.3, 0.05));
      along(P, SQ.PITCH.peg, (p, d, n, k) => { const o = (k % 2 ? 1 : -1) * 0.08; G.grip.push(rod(V(p[0] + n[0] * o, p[1] + n[1] * o, top - 0.125), V(p[0] + n[0] * o, p[1] + n[1] * o, SQ.GRIP.peg - 0.04), 0.017, 10)); });
    } else if (seg.type === 'rope') {
      along(P, SQ.PITCH.rope, (p) => {
        G.rope.push(rod(V(p[0], p[1], SQ.GRIP.rope - 0.08), V(p[0], p[1], top - 0.06), 0.02, 8));
        const knot = new THREE.SphereGeometry(0.04, 12, 8); knot.translate(...V(p[0], p[1], SQ.GRIP.rope - 0.08).toArray()); G.rope.push(knot);
      });
    } else if (seg.type === 'spin' || seg.type === 'lache') {
      // rolling rungs: fat gold sleeves on bearing hubs (they spin in the hand) · lache: single bars 0.85 m apart
      const z = SQ.GRIP[seg.type];
      along(P, SQ.PITCH[seg.type], (p, d, n) => {
        const A = V(p[0] + n[0] * half, p[1] + n[1] * half, z), B = V(p[0] - n[0] * half, p[1] - n[1] * half, z);
        if (seg.type === 'spin') {
          const iA = A.clone().lerp(B, 0.1), iB = B.clone().lerp(A, 0.1);
          G.grip.push(rod(iA, iB, 0.026, 14));
          for (const [h, h2] of [[A, iA], [B, iB]]) G.steel.push(rod(h, h2, 0.04, 14));
        } else {
          G.grip.push(rod(A, B, 0.02, 12));
          for (const sd of [-1, 1]) { const q = [p[0] + n[0] * half * sd, p[1] + n[1] * half * sd]; G.led.push(rod(V(q[0], q[1], top - 0.05), V(q[0], q[1], z + 0.03), 0.012, 6)); } // lit drop rods mark each catch bar
        }
        for (const sd of [-1, 1]) { const q = [p[0] + n[0] * half * sd, p[1] + n[1] * half * sd]; G.steel.push(rod(V(q[0], q[1], z), V(q[0], q[1], top - 0.06), 0.012, 6)); }
      });
    } else if (seg.type === 'balls') {
      along(P, SQ.PITCH.balls, (p, d, n, k) => {
        const o = (k % 2 ? 1 : -1) * 0.07, c = [p[0] + n[0] * o, p[1] + n[1] * o], R = 0.075;
        const ball = new THREE.SphereGeometry(R, 20, 14); ball.translate(...V(c[0], c[1], SQ.GRIP.balls + R).toArray()); G.grip.push(ball);
        G.steel.push(rod(V(c[0], c[1], SQ.GRIP.balls + 2 * R - 0.01), V(p[0], p[1], top - 0.06), 0.014, 6));
      });
    } else if (seg.type === 'chain') {
      along(P, SQ.PITCH.chain, (p, d, n, k) => {
        const zc = SQ.GRIP.chain, hl = 0.09, a = [p[0] + n[0] * hl, p[1] + n[1] * hl], b = [p[0] - n[0] * hl, p[1] - n[1] * hl];
        G.grip.push(rod(V(a[0], a[1], zc), V(b[0], b[1], zc), 0.019, 10)); // T-handle across the route
        for (let z = zc + 0.03; z < top - 0.07; z += 0.045) { const l = new THREE.TorusGeometry(0.014, 0.0045, 5, 10); if ((Math.round(z / 0.045)) % 2) l.rotateY(Math.PI / 2); l.translate(...V(p[0], p[1], z).toArray()); G.strap.push(l); } // chain links
      });
    } else if (seg.type === 'rest') {
      // elbow slings: two padded U-straps under the rails + a chalk pot on the spine
      const L = SQ.polyLength(P), a = P[0], b = P[P.length - 1], d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]];
      for (const t of [0.3, 0.7]) {
        const c = [a[0] + d[0] * L * t, a[1] + d[1] * L * t];
        const u = new THREE.TorusGeometry(0.17, 0.03, 8, 20, Math.PI); u.rotateZ(Math.PI); u.rotateY(-Math.atan2(-n[1], n[0])); u.translate(...V(c[0], c[1], top - 0.04).toArray()); G.pad.push(u);
      }
      const pot = new THREE.CylinderGeometry(0.07, 0.06, 0.12, 14); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; pot.translate(...V(m[0] + n[0] * 0.18, m[1] + n[1] * 0.18, top - 0.13).toArray()); G.pad.push(pot);
    }
  }
  const meshes = {};
  for (const [k, list] of Object.entries(G)) if (list.length) { const m = new THREE.Mesh(mergeGeometries(list), M[k]); m.name = 'sq-' + k; group.add(m); meshes[k] = m; }

  // ── stations
  const stationG = new THREE.Group(); group.add(stationG);
  const bellPivot = new THREE.Group();
  const cpPads = [];
  for (const st of SQ.STATIONS) {
    const [x, y] = st.at;
    if (st.mat) { // flush impact tiles with a gold edge
      const [x0, y0, x1, y1] = st.mat, w = x1 - x0, d = y1 - y0;
      const tile = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), M.tile); tile.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, 0.016)); stationG.add(tile);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.006, d + 0.04), M.floor); edge.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, 0.012)); edge.userData.floorGlow = true; stationG.add(edge);
    }
    if (st.type === 'start' || st.type === 'finish') {
      const label = st.type === 'start' ? 'START · SALIDA' : 'FINISH · META';
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.25, 0.12), M.steel);
      const px = st.type === 'start' ? [x + 0.3, y - 0.6] : [x - 0.3, y - 0.55]; post.position.copy(V(px[0], px[1], 0.625)); stationG.add(post);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.14), new THREE.MeshBasicMaterial({ map: textTexture(label, { w: 512, h: 200, font: '800 54px Inter, Arial, sans-serif' }), toneMapped: false }));
      scr.position.copy(V(px[0], px[1], 1.12)); scr.position.z += 0.062; stationG.add(scr);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.22), new THREE.MeshBasicMaterial({ map: textTexture(label, { w: 960, h: 176 }), toneMapped: false, side: THREE.DoubleSide }));
      const seg = st.type === 'start' ? SQ.SEGMENTS[0] : SQ.SEGMENTS[SQ.SEGMENTS.length - 1];
      const p0 = st.type === 'start' ? seg.pts[0] : seg.pts[seg.pts.length - 1];
      const dir = st.type === 'start' ? [seg.pts[1][0] - p0[0], seg.pts[1][1] - p0[1]] : [p0[0] - seg.pts[seg.pts.length - 2][0], p0[1] - seg.pts[seg.pts.length - 2][1]];
      sign.position.copy(V(p0[0], p0[1], 2.62)); sign.rotation.y = Math.atan2(dir[0], -dir[1]) + Math.PI / 2; stationG.add(sign);
      if (st.type === 'finish') { // the bell at the end of the summit ladder
        bellPivot.position.copy(V(p0[0] + 0.12, p0[1], 2.43));
        const bell = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.05, 0.005], [0.07, -0.05], [0.09, -0.13], [0.1, -0.15], [0, -0.15]].map(([r, h]) => new THREE.Vector2(r, h)), 24), M.grip);
        bell.position.y = -0.02; bellPivot.add(bell); stationG.add(bellPivot);
      }
    } else if (st.type === 'checkpoint') { // tap pad on the rig + floor number
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 24), new THREE.MeshBasicMaterial({ color: 0x3a3a3c, toneMapped: false }));
      pad.position.copy(V(x, y, SQ.RIG.top - 0.07)); stationG.add(pad);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.5, 40), new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      halo.rotation.x = -Math.PI / 2; halo.position.copy(V(x, y, 0.035)); stationG.add(halo);
      cpPads.push({ st, pad, halo, s: SQ.stationDistance(st.id) });
    }
  }

  // ── route highlight: per-segment glowing tube under the rig + dashed floor projection (both revealed progressively)
  const hl = [];
  const wideMat = new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
  let s0 = 0;
  for (const seg of SQ.SEGMENTS) {
    const path = new THREE.CurvePath();
    for (let i = 0; i < seg.pts.length - 1; i++) path.add(new THREE.LineCurve3(V(seg.pts[i][0], seg.pts[i][1], SQ.RIG.top - 0.1), V(seg.pts[i + 1][0], seg.pts[i + 1][1], SQ.RIG.top - 0.1)));
    const L = SQ.polyLength(seg.pts), tubeSeg = Math.max(4, Math.round(L * 10));
    const geo = new THREE.TubeGeometry(path, tubeSeg, 0.055, 8, false);
    const mat = M.glow.clone(); const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 6; group.add(mesh);
    // wide version for the overview shots (reads at 30 m)
    const wide = new THREE.Mesh(new THREE.TubeGeometry(path, tubeSeg, 0.14, 8, false), wideMat); wide.renderOrder = 7; group.add(wide);
    hl.push({ seg, mesh, mat, wide, s0, L, idx: geo.index.count });
    s0 += L;
  }
  const loopTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V(...SQ.LOOP_CLOSE.pts[0], SQ.RIG.top - 0.1), V(...SQ.LOOP_CLOSE.pts[1], SQ.RIG.top - 0.1)), 20, 0.035, 6), M.glow.clone()); group.add(loopTube);
  // floor dashes (instanced, ordered by distance so mesh.count reveals them)
  const dashes = [];
  let acc = 0;
  for (const seg of SQ.SEGMENTS) { along(seg.pts, 0.5, (p, d, n, k, s) => dashes.push({ p, d, s: acc + s }), 0.25); acc += SQ.polyLength(seg.pts); }
  const dashMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.004, 0.13), M.floor, dashes.length);
  const mtx = new THREE.Matrix4(), qq = new THREE.Quaternion();
  dashes.forEach((ds, i) => { qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(ds.d[1], ds.d[0])); mtx.compose(V(ds.p[0], ds.p[1], 0.03), qq, new THREE.Vector3(1, 1, 1)); dashMesh.setMatrixAt(i, mtx); });
  dashMesh.count = 0; dashMesh.renderOrder = 4; // floor projection removed: it doubled the route on the floor and confused the plan

  // ── figure (simple mannequin): pivot at the hands' midpoint; arms re-aimed every frame
  // monochrome mannequin: frosted white, semi-transparent body + black gloves, shoes and joints
  const skin = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.3, metalness: 0, transparent: true, opacity: 0.62, emissive: 0x222222 });
  const kit = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, transparent: true, opacity: 0.5, emissive: 0x111111 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.5 });
  const fig = new THREE.Group(); fig.name = 'sq-figure'; fig.visible = false; group.add(fig);
  const pivot = new THREE.Group(); pivot.rotation.order = 'YXZ'; fig.add(pivot);
  const part = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; pivot.add(m); return m; };
  part(new THREE.CapsuleGeometry(0.15, 0.34, 6, 14), kit, 0, -0.78, 0); // torso
  part(new THREE.BoxGeometry(0.31, 0.03, 0.22), accent, 0, -0.62, 0); // black chest band
  part(new THREE.SphereGeometry(0.105, 18, 14), skin, 0, -0.42, 0.04); // head (between the arms)
  for (const s of [-1, 1]) {
    part(new THREE.CapsuleGeometry(0.07, 0.36, 4, 10), kit, 0.1 * s, -1.25, 0.1, -0.45); // thighs (knees tucked forward)
    part(new THREE.CapsuleGeometry(0.055, 0.34, 4, 10), skin, 0.1 * s, -1.53, 0.05, 0.5); // shins
    part(new THREE.BoxGeometry(0.09, 0.06, 0.22), accent, 0.1 * s, -1.72, -0.06); // shoes
    part(new THREE.SphereGeometry(0.06, 10, 8), accent, 0.1 * s, -1.39, 0.2); // knees
  }
  const arms = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1, 10), skin); fig.add(m); return m; });
  const hands = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), accent); fig.add(m); return m; });

  const sample = SQ.sampleRoute;
  const handPoint = (s, lat) => { const r = sample(s); const n = [-r.dir[1], r.dir[0]]; return { r, p: [r.p[0] + n[0] * lat, r.p[1] + n[1] * lat] }; };
  /** Pose the figure at route distance s. Hands alternate grips at the segment pitch (classic brachiation). */
  function poseFigure(s, time = 0) {
    s = Math.max(0, Math.min(SQ.TOTAL_LENGTH, s));
    const r = sample(s), seg = r.seg, pitch = SQ.PITCH[seg.type] || 0.4, gz = SQ.GRIP[seg.type] || 2.38;
    let hA, hB, f = 0, lead = 0;
    if (seg.type === 'rest') { hA = handPoint(s, 0.17); hB = handPoint(s, -0.17); f = 0.5; }
    else {
      const base = (r.sInSeg - pitch / 2) / pitch, i = Math.floor(base); f = base - i;
      const at = (k) => r.s0 + Math.max(0, Math.min(r.segLen, pitch / 2 + k * pitch));
      lead = i % 2 ? 1 : 0;
      const lat = seg.type === 'rings' ? 0 : 0.11, ringLat = (k) => (seg.type === 'rings' ? (k % 2 ? 1 : -1) * 0.1 : 0);
      const e = f * f * (3 - 2 * f);
      const fixed = at(i), mFrom = at(i - 1), mTo = at(i + 1);
      const moving = mFrom + (mTo - mFrom) * e;
      const fixedP = handPoint(fixed, (lead ? lat : -lat) + ringLat(i)), movP = handPoint(moving, (lead ? -lat : lat) + ringLat(i + 1));
      hA = fixedP; hB = movP; hB.drop = Math.sin(Math.PI * e) * 0.07;
    }
    const zA = gz, zB = gz - (hB.drop || 0);
    const A3 = V(hA.p[0], hA.p[1], zA), B3 = V(hB.p[0], hB.p[1], zB);
    hands[0].position.copy(A3); hands[1].position.copy(B3);
    const mid = A3.clone().add(B3).multiplyScalar(0.5); mid.y = gz;
    const d3 = new THREE.Vector3(r.dir[0], 0, -r.dir[1]);
    // pendulum swing (forward / back) + a little side roll
    const swing = seg.type === 'rest' ? Math.sin(time * 1.6) * 0.04 : Math.sin(f * Math.PI * 2 - Math.PI / 2) * 0.28;
    pivot.position.copy(mid); pivot.rotation.y = Math.atan2(d3.x, d3.z); pivot.rotation.x = -swing; pivot.rotation.z = Math.sin(f * Math.PI) * 0.05 * (lead ? 1 : -1);
    pivot.updateMatrixWorld(true);
    const lx = [A3, B3].map((h) => pivot.worldToLocal(h.clone()).x), sideOf = (k) => (lx[k] > lx[1 - k] || (lx[k] === lx[1 - k] && k === 1) ? 0.2 : -0.2);
    [A3, B3].forEach((h, k) => {
      const sh = new THREE.Vector3(sideOf(k), -0.55, 0).applyMatrix4(pivot.matrixWorld);
      const hl3 = h.clone(); const L = sh.distanceTo(hl3);
      arms[k].position.copy(sh).add(hl3).multiplyScalar(0.5);
      arms[k].quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hl3.clone().sub(sh).normalize());
      arms[k].scale.set(1, L, 1);
    });
    return { r, mid, dir: d3 };
  }

  // ── public controls
  let reveal = 0;
  function setReveal(k, focusSeg = null, wide = 0) { // k = 0..1 of the route length revealed; wide = overview line 0..1
    reveal = Math.max(0, Math.min(1, k));
    const sMax = reveal * SQ.TOTAL_LENGTH;
    for (const h of hl) {
      const part = Math.max(0, Math.min(1, (sMax - h.s0) / h.L));
      h.mesh.geometry.setDrawRange(0, Math.floor(part * h.idx / 3) * 3); h.wide.geometry.setDrawRange(0, Math.floor(part * h.idx / 3) * 3);
      h.mat.opacity = part <= 0 ? 0 : focusSeg ? (h.seg.id === focusSeg ? 1 : 0.4) : 0.95;
    }
    loopTube.material.opacity = sMax >= hl.find((h) => h.seg.id === 'I').s0 + 2 ? 0.55 : 0;
    
    M.floor.opacity = reveal > 0 ? 0.55 : 0;
    wideMat.opacity = 0.85 * wide; for (const h of hl) h.wide.visible = wide > 0;
  }
  function setDecor(k) { M.led.opacity = 0.2 + 0.8 * k; } // rig LED: dim "design" → bright "route"
  function ringBell(t) { bellPivot.rotation.z = Math.sin(t * 14) * Math.exp(-t * 1.6) * 0.5; }
  // ── ghost pacer: a bright light pulse racing along the rig at the record pace
  const pacer = new THREE.Group(); pacer.visible = false; group.add(pacer);
  const pacerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const trail = [];
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 * (1 - i * 0.07), 12, 8), pacerMat.clone()); m.material.opacity = 1 - i * 0.095; m.material.color.set(i ? GOLD : 0xffffff); pacer.add(m); trail.push(m); }
  function setPacer(s) {
    pacer.visible = s != null; if (s == null) return;
    trail.forEach((m, i) => { const r = SQ.sampleRoute(Math.max(0, Math.min(SQ.TOTAL_LENGTH, s - i * 0.12))); m.position.copy(V(r.p[0], r.p[1], SQ.RIG.top - 0.065)); });
  }
  // ── checkpoint pads light up (pad + floor halo) once the climber passes them
  function setCheckpoints(s, t = 0) {
    for (const c of cpPads) {
      const on = s != null && s >= c.s, since = s != null ? s - c.s : -1;
      c.pad.material.color.set(on ? GOLD : 0x3a3a3c);
      c.halo.material.opacity = on ? Math.max(0.12, 0.85 * Math.exp(-Math.max(0, since) * 0.6)) : 0;
      c.halo.scale.setScalar(on ? 1 + Math.min(1.5, Math.max(0, since) * 0.5) : 1);
    }
  }
  // ── leaderboard screen on the west face of column C06, beside the finish
  const lbCanvas = document.createElement('canvas'); lbCanvas.width = 512; lbCanvas.height = 720;
  const lbTex = new THREE.CanvasTexture(lbCanvas); lbTex.colorSpace = THREE.SRGBColorSpace;
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.65), new THREE.MeshBasicMaterial({ map: lbTex, toneMapped: false }));
  lb.position.copy(V(23.73, 28.31, 1.45)); lb.rotation.y = -Math.PI / 2; group.add(lb);
  const lbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.69, 0.5), M.steel); lbFrame.position.copy(V(23.75, 28.31, 1.45)); group.add(lbFrame);
  function setLeaderboard(lang = 'en', highlight = -1) {
    const x = lbCanvas.getContext('2d'), W = 512, Hh = 720, es = lang === 'es';
    x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#f3c98b'; x.lineWidth = 6; x.strokeRect(8, 8, W - 16, Hh - 16);
    x.fillStyle = '#f3c98b'; x.font = '800 38px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.fillText('SKY MONKEY QUEST', W / 2, 78);
    x.fillStyle = '#ffffff'; x.font = '600 24px Inter, Arial, sans-serif'; x.fillText(es ? 'CLASIFICACIÓN · ESTA SEMANA' : 'LEADERBOARD · THIS WEEK', W / 2, 116);
    const rows = [['GOLD', '2:41'], ['GOLD', '2:56'], ['SILVER', '1:12'], ['SILVER', '1:19'], ['BRONZE', '0:31'], ['BRONZE', '0:38']];
    const lvl = { GOLD: es ? 'ORO' : 'GOLD', SILVER: es ? 'PLATA' : 'SILVER', BRONZE: es ? 'BRONCE' : 'BRONZE' }, col = { GOLD: '#f3c98b', SILVER: '#cfd3d8', BRONZE: '#c98a55' };
    rows.forEach(([l, t], i) => {
      const y = 190 + i * 78;
      if (i === highlight) { x.fillStyle = 'rgba(243,201,139,0.18)'; x.fillRect(24, y - 46, W - 48, 66); }
      x.textAlign = 'left'; x.fillStyle = '#888'; x.font = '700 30px Inter, Arial, sans-serif'; x.fillText(String(i + 1), 40, y);
      x.fillStyle = col[l]; x.font = '800 28px Inter, Arial, sans-serif'; x.fillText(lvl[l], 90, y);
      x.fillStyle = '#ddd'; x.font = '500 24px Inter, Arial, sans-serif'; x.fillText(i === highlight ? (es ? 'TÚ' : 'YOU') : '— · —', 250, y);
      x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '800 34px Inter, Arial, sans-serif'; x.fillText(t, W - 40, y);
    });
    x.textAlign = 'center'; x.fillStyle = '#777'; x.font = '500 18px Inter, Arial, sans-serif'; x.fillText(es ? 'Datos de muestra · renderizado de diseño' : 'Sample data · design rendering', W / 2, Hh - 30);
    lbTex.needsUpdate = true;
  }
  setLeaderboard(opts.lang || 'en');

  // ── Sky Monkey Hour session set-up: folding crash mats along the whole route (club closed to everyone else)
  const catalogue = { ...CATALOGUE }; for (const [k, v] of Object.entries(EXTRA_CATALOGUE || {})) catalogue[k] = { ...CATALOGUE[v.base], ...v };
  const setup = SQ.sessionSetup(sbfc.LAYOUTS.B, catalogue, COLUMNS);
  const matGeo = [], seamGeo = [];
  for (const m of setup.mats) {
    const along = m.dir[0] ? 'x' : 'y', w = along === 'x' ? 0.98 : 1.2, d = along === 'x' ? 1.2 : 0.98, c = V(m.c[0], m.c[1], 0.06);
    const g = new THREE.BoxGeometry(w, 0.1, d); g.translate(c.x, c.y, c.z); matGeo.push(g);
    const sg = new THREE.BoxGeometry(along === 'x' ? 0.012 : 1.21, 0.004, along === 'x' ? 1.21 : 0.012); sg.translate(c.x, 0.112, c.z); seamGeo.push(sg); // fold seam
  }
  const session = new THREE.Group(); session.name = 'sq-session'; session.visible = false; group.add(session);
  if (matGeo.length) {
    session.add(new THREE.Mesh(mergeGeometries(matGeo), new THREE.MeshStandardMaterial({ color: 0x1f3b48, roughness: 0.85 })));
    session.add(new THREE.Mesh(mergeGeometries(seamGeo), new THREE.MeshBasicMaterial({ color: 0x0c1418 })));
  }
  function setSession(on) { session.visible = !!on; }

  setReveal(0); setDecor(0.15); setCheckpoints(null);

  sbfc.scene.add(group);
  // ceiling coordination (raised duct sections, trimmed LED runs and track rails) — swapped in with the Quest
  const coord = addCeilingCoordination(sbfc);
  // show only on the proposed layout B
  const sync = () => { const v = sbfc.state.skyquest !== false && sbfc.state.mode === 'proposed' && sbfc.state.layout === 'B'; group.visible = v; if (coord) coord.setActive(v); };
  const tick = () => { sync(); requestAnimationFrame(tick); };
  tick(); setInterval(sync, 250); // rAF does not run in hidden tabs
  return { group, coord, setSession, sessionSetup: setup, figure: fig, poseFigure, setReveal, setDecor, ringBell, setPacer, setCheckpoints, setLeaderboard, highlights: hl, materials: M, V, totalLength: SQ.TOTAL_LENGTH, data: SQ };
}
