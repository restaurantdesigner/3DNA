// SKY MONKEY QUEST — "hidden function" reveal: camera sequence, HUD and WebM recording for the client video.
// Drives the viewer's camera by wrapping controls.update() (called by the viewer loop right before it renders, in
// orbit view), so every recorded frame is exactly the posed frame. The HUD is HTML on screen and is also painted into
// the recording canvas (a 2D canvas that copies the WebGL frame right after the viewer renders it).
import * as THREE from 'three';
import * as SQ from '../data/skyquest.js?v=mxj24ptr';
import { COLUMNS } from '../data/site.js?v=mxj24ptr';

export const TXT = {
  en: { title: 'SKY MONKEY QUEST', sub: 'MAXI X · hands-only ceiling route', c1: 'A black grid on the ceiling. Just design…?', c2: 'Look closer.', c3: (m) => `It is a route. ${m} m. Hands only.`, c4: 'Rolling rungs · leaps · cannonballs · chains · ropes', fin: 'FINISH · GOLD', est: 'est. athlete time', dist: 'distance', seg: 'segment', cp: 'CHECKPOINT', pacer: 'gold light = record pace', end: 'Sky Monkey Hour — when the club is yours.' },
  es: { title: 'SKY MONKEY QUEST', sub: 'MAXI X · recorrido por el techo, solo con las manos', c1: 'Una retícula negra en el techo. ¿Solo diseño…?', c2: 'Mira mejor.', c3: (m) => `Es un recorrido. ${m} m. Solo con las manos.`, c4: 'Barras giratorias · saltos · bolas · cadenas · lianas', fin: 'META · ORO', est: 'tiempo est. atleta', dist: 'distancia', seg: 'tramo', cp: 'CONTROL', pacer: 'luz dorada = ritmo récord', end: 'Sky Monkey Hour — cuando el club es tuyo.' },
};

const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const L = (o, lang) => (o && typeof o === 'object' ? o[lang] ?? o.en : o);

export function createReveal(sbfc, sq, ui = {}) {
  const { camera, controls, state } = sbfc;
  const total = SQ.TOTAL_LENGTH, totalTxt = total.toFixed(0);
  const RUN = { t0: 15, t1: 45 }; // the figure crosses the whole route in 30 s of video
  const DURATION = 52;
  const seq = { active: false, t: 0, last: 0, saved: null, lang: ui.lang || 'en', rec: null, camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), hud: null };
  const V = sq.V;

  // ── shot list: returns { pos, look, fov, ceiling, reveal, decor, figure: s | null, caption, hud }
  function shot(t) {
    const T = TXT[seq.lang];
    if (t < 7) { // 1 · wide, low, the ceiling grid reads as a decorative black lattice
      const k = smooth(t / 7);
      return { pos: V(18.7 - 1.2 * k, 11.45, 1.3 + 0.1 * k), look: V(9.5, 13.0, 2.75 - 0.05 * k), fov: 64, ceiling: true, reveal: 0, decor: 0.15, caption: T.c1 };
    }
    if (t < 10.5) { // 2 · look up under the bars
      const k = smooth((t - 7) / 3.5);
      return { pos: V(15.9 - 0.6 * k, 12.2, 1.25), look: V(14.0 - 0.8 * k, 12.85, 2.45), fov: 58, ceiling: true, reveal: 0, decor: 0.15 + 0.85 * k, caption: T.c2 };
    }
    if (t < RUN.t0) { // 3 · the reveal: rise to an overview, the route line sweeps through the club
      const k = smooth((t - 10.5) / 4.5);
      const a = V(27 - 3 * k, 2 - 2 * k, 24 + 8 * k), b = V(12.5, 21.5, 0.5);
      return { pos: a, look: b, fov: 50, ceiling: false, reveal: clamp01((t - 10.8) / 3.6), wide: 1, decor: 1, caption: k < 0.45 ? T.c3(totalTxt) : T.c4 };
    }
    if (t < RUN.t1) { // 4 · ride along at hand height with the figure
      const s = ((t - RUN.t0) / (RUN.t1 - RUN.t0)) * total;
      return { follow: s, fov: 64, ceiling: true, reveal: 1, decor: 1, figure: s, hud: true, focus: true };
    }
    // 5 · finish: bell, then pull back to the full route
    const k = smooth(clamp01((t - RUN.t1 - 2.5) / 4));
    const fin = SQ.STATIONS.find((s) => s.id === 'finish').at;
    const near = { pos: V(fin[0] - 2.3, fin[1] - 1.5, 1.35), look: V(fin[0], fin[1], 2.1) };
    const far = { pos: V(24, 0, 32), look: V(12.5, 21.5, 0.5) };
    return { pos: near.pos.clone().lerp(far.pos, k), look: near.look.clone().lerp(far.look, k), fov: 58 - 12 * k, ceiling: k < 0.3, reveal: 1, decor: 1, figure: total, hud: true, finish: true, wide: k, caption: t > RUN.t1 + 4.5 ? T.end : '' };
  }

  // ── camera driver (wraps OrbitControls.update while the sequence runs)
  const origUpdate = controls.update.bind(controls);
  controls.update = (...a) => { if (seq.active) { step(); return false; } return origUpdate(...a); };

  function step() {
    const now = performance.now() / 1000, dt = Math.min(0.1, seq.last ? now - seq.last : 0); seq.last = now;
    if (seq.seekTo != null) { seq.t = seq.seekTo; seq.seekTo = null; seq.snap = true; }
    else if (seq.rec?.fixedDt) seq.t += 1 / 30; else seq.t += dt;
    const t = seq.t;
    if (t >= DURATION) { stop(); return; }
    const S = shot(t);
    if (state.ceiling !== S.ceiling) { state.ceiling = S.ceiling; sbfc.applyState(); }
    sq.setReveal(S.reveal, S.focus ? SQ.sampleRoute(S.follow).seg.id : null, S.wide || 0); sq.setDecor(S.decor);
    let figInfo = null;
    if (S.figure != null) { sq.figure.visible = true; figInfo = sq.poseFigure(S.figure, t); } else sq.figure.visible = false;
    if (S.finish && !seq.lbDone && t > RUN.t1 + 1) { sq.setLeaderboard(seq.lang, 1); seq.lbDone = true; }
    if (S.finish) sq.ringBell(Math.max(0, t - RUN.t1)); else sq.ringBell(0);
    // ghost pacer: record run ≈6 % faster than the climber, shown during the ride-along
    sq.setSession(t >= 10.5); // Sky Monkey Hour: the club is closed, mats go down for the run
    sq.setPacer(S.follow != null ? Math.min(total, S.follow * 1.06 + 0.8) : null);
    sq.setCheckpoints(S.figure != null ? S.figure : null);
    let pos, look;
    if (S.follow != null) { // chase cam: behind and to the side of the figure, at hand height, damped
      const ahead = SQ.sampleRoute(Math.min(total, S.follow + 1.2)), here = figInfo.r;
            // trail along the route (always over circulation, never through a wall), slightly to the side
      const back = SQ.sampleRoute(Math.max(0, S.follow - 2.3)), bd = [back.dir[0], back.dir[1]], bn = [-bd[1], bd[0]];
      const bp = S.follow < 2.3 ? [here.p[0] - here.dir[0] * (2.3 - S.follow), here.p[1] - here.dir[1] * (2.3 - S.follow)] : back.p;
      // pick the side offset with the most clearance from columns (corners pass close to C27, C06 …)
      const clear = (q) => Math.min(...COLUMNS.map((c) => Math.hypot(q[0] - c.c[0], q[1] - c.c[1]) - Math.max(c.w, c.d) / 2));
      const cands = [0.4, -0.4, 0].map((o) => [bp[0] + bn[0] * o, bp[1] + bn[1] * o]);
      const best = cands.reduce((a, b) => (clear(b) > clear(a) + 0.15 ? b : a));
      pos = V(best[0], best[1], 1.7);
      look = V(ahead.p[0], ahead.p[1], 1.95);
      const k = t - RUN.t0 < 0.05 || seq.snap ? 1 : 1 - Math.pow(0.02, dt || 1 / 30); // exponential damping (snap on the first frame / after a seek)
      seq.camPos.lerp(pos, k); seq.camLook.lerp(look, k);
    } else { seq.camPos.copy(S.pos); seq.camLook.copy(S.look); }
    seq.snap = false;
    camera.position.copy(seq.camPos); camera.lookAt(seq.camLook); controls.target.copy(seq.camLook);
    if (camera.fov !== S.fov) { camera.fov = S.fov; camera.updateProjectionMatrix(); }
    // HUD state
    const sNow = S.figure != null ? S.figure : 0;
    const segNow = SQ.sampleRoute(sNow).seg;
    seq.hud = { show: !!S.hud, caption: S.caption || '', seg: segNow, d: sNow, clock: SQ.clockAt(sNow, 'athlete'), finish: !!S.finish, cp: checkpointAt(sNow), t };
    renderHud(seq.hud);
    if (seq.rec) queueMicrotask(composite); // runs after the viewer has rendered this frame
  }
  // route distance of each checkpoint (first sample within 0.2 m)
  const CPS = SQ.STATIONS.filter((st) => st.type === 'checkpoint').map((st) => { for (let x = 0; x <= total; x += 0.05) { const p = SQ.sampleRoute(x).p; if (Math.hypot(p[0] - st.at[0], p[1] - st.at[1]) < 0.2) return { st, s: x }; } return { st, s: -99 }; });
  const checkpointAt = (s) => CPS.find((c) => s >= c.s && s < c.s + 2.5)?.st || null;

  // ── HTML HUD
  const el = ui.hud, cap = ui.caption;
  function renderHud(h) {
    const T = TXT[seq.lang];
    if (cap) { cap.textContent = h.caption; cap.classList.toggle('on', !!h.caption); }
    if (!el) return;
    el.classList.toggle('on', h.show);
    if (!h.show) return;
    el.querySelector('[data-k=seg]').textContent = h.finish ? T.fin : `${h.seg.id} · ${L(h.seg.name, seq.lang)}`;
    el.querySelector('[data-k=type]').textContent = h.finish ? `${totalTxt} m` : `${L(SQ.TYPE_NAMES[h.seg.type], seq.lang)}  ·  ${T.pacer}`;
    el.querySelector('[data-k=dist]').textContent = `${h.d.toFixed(1)} / ${total.toFixed(1)} m`;
    el.querySelector('[data-k=clock]').textContent = SQ.fmtTime(h.clock);
    el.querySelector('[data-k=bar]').style.width = `${(h.d / total) * 100}%`;
    const cpEl = el.querySelector('[data-k=cp]'); cpEl.textContent = h.cp ? `✓ ${T.cp} · ${L(h.cp.name, seq.lang).split('—')[1]?.trim() || ''}` : ''; cpEl.classList.toggle('on', !!h.cp);
  }

  // ── recording: 1920×1080 2D canvas = WebGL frame (cover-fit) + HUD painted on top
  const rc = document.createElement('canvas'); rc.width = 1920; rc.height = 1080; const cx = rc.getContext('2d');
  function composite() {
    const src = sbfc.renderer.domElement, sw = src.width, sh = src.height, s = Math.max(rc.width / sw, rc.height / sh);
    const w = sw * s, h = sh * s;
    cx.fillStyle = '#000'; cx.fillRect(0, 0, rc.width, rc.height);
    cx.drawImage(src, (rc.width - w) / 2, (rc.height - h) / 2, w, h);
    paintHud(cx, rc.width, rc.height, seq.hud);
  }
  function paintHud(c, W, Hh, h) {
    if (!h) return; const T = TXT[seq.lang], gold = '#f3c98b';
    c.save(); c.textBaseline = 'alphabetic';
    // brand corner
    c.fillStyle = gold; c.font = '800 34px Inter, Arial, sans-serif'; c.fillText('SKY MONKEY QUEST', 64, 86);
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.font = '500 20px Inter, Arial, sans-serif'; c.fillText(T.sub, 64, 116);
    if (h.caption) {
      c.font = '700 54px Inter, Arial, sans-serif'; c.textAlign = 'center';
      c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 24; c.fillStyle = '#fff'; c.fillText(h.caption, W / 2, Hh - (h.show ? 230 : 120)); c.shadowBlur = 0; c.textAlign = 'left';
    }
    if (h.show) {
      const x = 64, y = Hh - 150, w = W - 128;
      c.fillStyle = 'rgba(8,8,9,0.62)'; c.fillRect(x - 24, y - 56, w + 48, 150);
      c.fillStyle = gold; c.font = '700 34px Inter, Arial, sans-serif'; c.fillText(h.finish ? T.fin : `${h.seg.id} · ${L(h.seg.name, seq.lang)}`, x, y);
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = '500 22px Inter, Arial, sans-serif'; c.fillText(h.finish ? `${totalTxt} m` : `${L(SQ.TYPE_NAMES[h.seg.type], seq.lang)}  ·  ${T.pacer}`, x, y + 34);
      c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = '800 64px Inter, Arial, sans-serif'; c.fillText(SQ.fmtTime(h.clock), x + w, y + 18);
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.font = '500 18px Inter, Arial, sans-serif'; c.fillText(`${T.est} · ${T.dist} ${h.d.toFixed(1)} / ${total.toFixed(1)} m`, x + w, y + 48);
      c.textAlign = 'left';
      c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x, y + 66, w, 6); c.fillStyle = gold; c.fillRect(x, y + 66, w * (h.d / total), 6);
      if (h.cp) { c.fillStyle = gold; c.font = '800 28px Inter, Arial, sans-serif'; c.fillText(`✓ ${T.cp}`, x, y - 80); }
    }
    c.restore();
  }

  function start() {
    if (seq.active) return;
    sq.setLeaderboard(seq.lang, -1); seq.lbDone = false;
    seq.saved = { labels: state.labels, ceiling: state.ceiling, fov: camera.fov, pos: camera.position.clone(), target: controls.target.clone(), enabled: controls.enabled };
    if (state.view !== 'orbit') sbfc.setView('orbit');
    state.mode = 'proposed'; state.layout = 'B'; state.labels = false; sbfc.applyState();
    controls.enabled = false; seq.t = 0; seq.last = 0; seq.active = true;
    document.body.classList.add('sq-playing');
  }
  function stop() {
    if (!seq.active) return;
    seq.active = false; document.body.classList.remove('sq-playing');
    const s = seq.saved; Object.assign(state, { labels: s.labels, ceiling: false }); sbfc.applyState();
    camera.fov = s.fov; camera.updateProjectionMatrix(); camera.position.set(-6, 26, 30); controls.target.set(-3, 0, -3); controls.enabled = true;
    sq.setReveal(ui.keepRoute?.() ? 1 : 0); sq.setDecor(1); sq.setPacer(null); sq.setCheckpoints(null); sq.figure.visible = ui.keepFigure?.() ?? false;
    renderHud({ show: false, caption: '' });
    if (seq.rec) { const r = seq.rec; seq.rec = null; setTimeout(() => r.recorder.state !== 'inactive' && r.recorder.stop(), 120); }
    ui.onEnd?.();
  }
  function record() {
    if (!window.MediaRecorder || !rc.captureStream) { alert('Recording needs MediaRecorder + canvas.captureStream (Chrome / Edge / Firefox).'); return false; }
    const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
    const stream = rc.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 14_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' }); seq.lastBlob = blob;
      if (ui.download === false) { ui.onRecorded?.(blob); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `MAXI-X-SKY-QUEST-${seq.lang}.webm`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      ui.onRecorded?.(blob);
    };
    if (seq.active) stop();
    start(); seq.rec = { recorder, fixedDt: false }; recorder.start(500);
    return true;
  }
  /** Jump to t seconds (starts the sequence if needed); the next rendered frame shows that moment. */
  function seek(t) { if (!seq.active) start(); seq.seekTo = Math.max(0, Math.min(DURATION - 0.01, t)); }
  return { start, stop, record, seek, get playing() { return seq.active; }, get recording() { return !!seq.rec; }, get t() { return seq.t; }, DURATION, setLang(l) { seq.lang = TXT[l] ? l : 'en'; sq.setLeaderboard(seq.lang, -1); }, seq, paintHud, composite, canvas: rc };
}
