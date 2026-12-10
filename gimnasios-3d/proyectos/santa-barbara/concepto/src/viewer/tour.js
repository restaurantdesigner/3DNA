// CINEMATIC TOUR — 60 s, six shots matching the brief. Keyframes in site metres: p = camera [X, Y, h], t = look-at [X, Y, h].
// Within a shot the camera follows Catmull-Rom splines with eased timing; between shots it cuts (classic architectural film grammar).
import * as THREE from 'three';
import { V } from './building.js';

const K = (time, p, t, fov = 55) => ({ time, p, t, fov });
export const SHOTS = [
  { from: 0, to: 10, ceiling: true, above: true, lighting: 'evening',
    caption: { en: '00–05 · Exterior approach — the illuminated corner on Calle Santa Bárbara', es: '00–05 · Aproximación exterior — la esquina iluminada de la Calle Santa Bárbara' },
    caption2: { en: '05–10 · Premium reception & digital check-in', es: '05–10 · Recepción premium y check-in digital' },
    keys: [K(0, [6.5, -11, 2.4], [13.4, 2, 2.0], 50), K(2.6, [10.5, -6.5, 1.8], [13.4, 2.5, 1.7], 50), K(5, [13.4, -0.6, 1.65], [14.5, 5.5, 1.4], 58),
      K(7.2, [13.1, 2.6, 1.6], [16.0, 4.2, 1.1], 60), K(10, [13.3, 4.3, 1.65], [13.6, 10, 1.4], 60)] },
  { from: 10, to: 20, ceiling: true, above: false,
    caption: { en: '10–20 · Strength training — selectorised circuit and plate-loaded machines', es: '10–20 · Entrenamiento de fuerza — circuito guiado y máquinas de discos' },
    keys: [K(10, [14.2, 8.4, 1.75], [19.5, 8.9, 1.0]), K(13, [16.0, 8.85, 1.3], [23.0, 9.6, 1.2]), K(15, [23.6, 8.8, 1.9], [16, 9.4, 0.8]),
      K(15.01, [15.8, 30.0, 1.9], [20.0, 26.8, 0.9]), K(17.5, [17.5, 29.6, 1.5], [22.0, 26.5, 1.1]), K(20, [23.6, 29.4, 2.1], [17.0, 26.6, 0.9])] },
  { from: 20, to: 30, ceiling: true, above: false,
    caption: { en: '20–30 · Free weights & performance platforms', es: '20–30 · Peso libre y plataformas de rendimiento' },
    keys: [K(20, [11.6, 29.6, 1.7], [13.6, 25.8, 1.0]), K(23, [14.6, 29.2, 1.4], [12.4, 26.0, 0.9]), K(25.5, [13.0, 29.9, 1.25], [16.7, 33.0, 1.4]),
      K(28, [18.4, 30.0, 1.6], [16.7, 33.2, 1.1]), K(30, [21.6, 30.1, 2.0], [14.0, 32.6, 1.0])] },
  { from: 30, to: 40, ceiling: true, above: false,
    caption: { en: '30–40 · Functional training arena — rig, turf track, kettlebells', es: '30–40 · Arena funcional — rig, pista de césped, kettlebells' },
    keys: [K(30, [11.5, 29.4, 2.0], [6.5, 30.2, 1.1]), K(33, [9.8, 28.2, 1.0], [5.0, 26.6, 0.4], 62), K(36, [6.2, 28.9, 0.75], [9.0, 32.0, 1.7], 64),
      K(38.5, [4.8, 30.0, 1.4], [10.0, 27.0, 0.8]), K(40, [3.6, 27.2, 1.9], [10.5, 30.5, 1.0])] },
  { from: 40, to: 50, ceiling: true, above: false,
    caption: { en: '40–50 · Cardio wall, mobility and recovery', es: '40–50 · Muro de cardio, movilidad y recuperación' },
    keys: [K(40, [24.0, 13.4, 1.9], [14.0, 16.2, 1.3]), K(43, [18.0, 13.2, 1.6], [12.6, 16.4, 1.2]),
      K(43.01, [24.6, 9.1, 1.7], [28.6, 11.8, 1.0]), K(46, [25.0, 13.8, 1.8], [28.0, 9.6, 1.0]),
      K(46.01, [11.0, 12.5, 1.7], [7.0, 15.8, 0.7]), K(50, [6.4, 12.4, 1.6], [9.6, 16.5, 0.8])] },
  { from: 50, to: 60, ceiling: false, above: false, overview: true, branding: true,
    caption: { en: '50–60 · Architectural overview — Santa Bárbara Urban Fitness Club · 3DNA.ES', es: '50–60 · Vista arquitectónica — Santa Bárbara Urban Fitness Club · 3DNA.ES' },
    keys: [K(50, [15, -12, 20], [15, 17, 0], 45), K(54, [38, 4, 24], [15, 18, 0], 45), K(57, [36, 34, 30], [15, 18, 0], 45), K(60, [15, 18.1, 46], [15, 18, 0], 45)] },
];
export const DURATION = 60;

const ease = (x) => x * x * (3 - 2 * x);

/** Split a shot's keys into continuous segments (cuts where two keys are <0.05 s apart). */
function segments(shot) {
  const segs = [[]];
  shot.keys.forEach((k, i) => { if (i && k.time - shot.keys[i - 1].time < 0.05) segs.push([]); segs[segs.length - 1].push(k); });
  return segs.map((keys) => ({
    keys, from: keys[0].time, to: keys[keys.length - 1].time,
    pc: keys.length > 1 ? new THREE.CatmullRomCurve3(keys.map((k) => V(...k.p)), false, 'centripetal') : null,
    tc: keys.length > 1 ? new THREE.CatmullRomCurve3(keys.map((k) => V(...k.t)), false, 'centripetal') : null,
  }));
}
const SEGS = SHOTS.map((s) => ({ shot: s, segs: segments(s) }));

/** Camera pose at absolute time t (seconds). */
export function poseAt(t) {
  t = Math.max(0, Math.min(DURATION - 1e-3, t));
  const S = SEGS.find((s) => t >= s.shot.from && t < s.shot.to) || SEGS[SEGS.length - 1];
  const seg = [...S.segs].reverse().find((g) => t >= g.from) || S.segs[0];
  const ks = seg.keys;
  if (!seg.pc) return { pos: V(...ks[0].p), target: V(...ks[0].t), fov: ks[0].fov, shot: S.shot };
  // piecewise time → curve parameter (uniform knots), eased per span
  let i = ks.findIndex((k, j) => j < ks.length - 1 && t >= k.time && t <= ks[j + 1].time);
  if (i < 0) i = t < ks[0].time ? 0 : ks.length - 2;
  const span = ks[i + 1].time - ks[i].time || 1;
  const local = ease(Math.min(1, Math.max(0, (t - ks[i].time) / span)));
  const u = (i + local) / (ks.length - 1);
  const fov = ks[i].fov + (ks[i + 1].fov - ks[i].fov) * local;
  return { pos: seg.pc.getPoint(u), target: seg.tc.getPoint(u), fov, shot: S.shot, sub: t >= 5 && S.shot.caption2 };
}
