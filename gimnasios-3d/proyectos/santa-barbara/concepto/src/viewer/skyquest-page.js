// quest.html glue: waits for the viewer (window.__sbfc), adds the SKY MONKEY QUEST overlay, the side panel and the reveal.
import { addSkyQuest } from './skyquest.js?v=mxj2hu9n';
import { createReveal } from './skyquest-reveal.js?v=mxj2hu9n';
import * as SQ from '../data/skyquest.js?v=mxj2hu9n';
import { CATALOGUE } from '../data/equipment.js?v=mxj2hu9n';
import { EXTRA_CATALOGUE } from '../data/layouts.js?v=mxj2hu9n';
import { COLUMNS, OPENINGS } from '../data/site.js?v=mxj2hu9n';
import { FEATURES_EAST } from '../data/architecture.js?v=mxj2hu9n';
import { renderSkyQuestPlan } from '../plan/skyquest-plan.js?v=mxj2hu9n';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const UI = {
  en: { on: 'Sky Monkey Quest: on', sub: 'MAXI X · hands-only ceiling route · layout B', len: 'one-way', ta: 'athlete', tm: 'member', play: '▶ Reveal', rec: '● Record WebM', recOn: '● Recording…', show: 'Show the route highlight', fig: 'Demo climber (loops the route)', clash: 'Clash check', block: 'block', clashS: 'clash', advisory: 'advisory', loop: 'Turf Loop lap', levels: 'Levels', laps: 'laps', coord: 'Ceiling coordination (applied)', session: 'Session mode: club closed, crash mats laid', planBtn: '▦ Plan sheet', hour: 'Sky Monkey Hour — a session of its own', formats: 'Formats', extras: 'Extras', planTitle: 'General plan · variant B · route, session set-up and explanation' },
  es: { on: 'Sky Monkey Quest: activado', sub: 'MAXI X · recorrido por el techo solo con las manos · distribución B', len: 'ida', ta: 'atleta', tm: 'socio', play: '▶ Revelar', rec: '● Grabar WebM', recOn: '● Grabando…', show: 'Mostrar el recorrido', fig: 'Escalador de demostración', clash: 'Control de interferencias', block: 'bloqueo', clashS: 'interferencia', advisory: 'aviso', loop: 'Vuelta al bucle', levels: 'Niveles', laps: 'vueltas', coord: 'Coordinación del techo (aplicada)', session: 'Modo sesión: club cerrado, colchonetas puestas', planBtn: '▦ Plano', hour: 'Sky Monkey Hour — una sesión propia', formats: 'Formatos', extras: 'Extras', planTitle: 'Plano general · variante B · recorrido, montaje de sesión y explicación' },
};
const L = (o, lang) => (o && typeof o === 'object' ? o[lang] ?? o.en : o);

function waitFor(test, ms = 30000) {
  return new Promise((res, rej) => { const t0 = performance.now(); (function poll() { const v = test(); if (v) return res(v); if (performance.now() - t0 > ms) return rej(new Error('viewer not ready')); setTimeout(poll, 50); })(); });
}

const sbfc = await waitFor(() => window.__sbfc);
const sq = addSkyQuest(sbfc, { lang: ['en', 'es'].includes(params.get('qlang')) ? params.get('qlang') : sbfc.state.lang });
let lang = ['en', 'es'].includes(params.get('qlang')) ? params.get('qlang') : (sbfc.state.lang === 'es' ? 'es' : 'en');
let demo = { on: params.has('demo'), s: 0, last: 0 };

const reveal = createReveal(sbfc, sq, {
  hud: $('#sqHud'), caption: $('#sqCaption'), lang,
  keepFigure: () => demo.on,
  keepRoute: () => document.querySelector('#sqShow')?.checked,
  onEnd: () => { sq.setSession($('#sqSession').checked); document.body.classList.remove('sq-rec'); },
  download: params.get('download') !== '0',
  onRecorded: (blob) => { window.__sqLastRecording = blob; },
});
window.__sq = { sq, reveal, data: SQ };

// start on layout B, proposed, route fully shown
sbfc.state.mode = 'proposed'; sbfc.state.layout = 'B'; sbfc.applyState();
sq.setReveal(0); sq.setDecor(1);

// ── panel
const catalogue = { ...CATALOGUE };
for (const [k, v] of Object.entries(EXTRA_CATALOGUE)) catalogue[k] = { ...CATALOGUE[v.base], ...v };
const clashes = SQ.checkSkyQuest({ layout: sbfc.LAYOUTS.B, columns: COLUMNS, openings: OPENINGS, catalogue, xSpots: FEATURES_EAST.filter((f) => f.kind === 'ceilx').map((f) => ({ id: f.id, at: f.c, size: f.size })), signs: FEATURES_EAST.filter((f) => f.kind === 'hangsign' && !f.wall) });
const est = { athlete: SQ.estimate('athlete'), member: SQ.estimate('member') };

function renderPanel() {
  const T = UI[lang];
  document.querySelectorAll('[data-sq]').forEach((e) => { const k = e.dataset.sq; if (T[k]) e.textContent = T[k]; });
  $('#sqLen').textContent = `${SQ.TOTAL_LENGTH.toFixed(1)} m`;
  $('#sqTa').textContent = SQ.fmtTime(est.athlete.total); $('#sqTm').textContent = SQ.fmtTime(est.member.total);
  $('#sqPlay').textContent = T.play;
  const rows = SQ.SEGMENTS.map((s, i) => `<tr data-i="${i}"><td>${s.id}</td><td>${L(s.name, lang)}<br><span style="color:var(--sub)">${L(SQ.TYPE_NAMES[s.type], lang)}</span></td><td class="n">${SQ.polyLength(s.pts).toFixed(1)} m</td><td class="n">${SQ.fmtTime(est.athlete.splits[i].t)}</td></tr>`).join('');
  $('#sqSegs').innerHTML = rows + `<tr><td></td><td>${T.loop}</td><td class="n">+${SQ.LOOP_LENGTH.toFixed(1)} m</td><td></td></tr>`;
  $('#sqSegs').querySelectorAll('tr[data-i]').forEach((tr) => (tr.onclick = () => focusSeg(+tr.dataset.i)));
  const count = (sev) => clashes.filter((c) => c.sev === sev).length;
  $('#sqClashes summary').textContent = `${T.clash}: ${count('block')} ${T.block} · ${count('clash')} ${T.clashS} · ${count('advisory')} ${T.advisory}`;
  const H = SQ.SESSION;
  $('#sqHourBody').innerHTML = `<p><b>${L(H.tagline, lang)}</b></p><p>${L(H.when, lang)}</p><p>${L(H.capacity, lang)}</p>`
    + `<ol>${H.plan.map((x) => `<li><span>${x.min}′</span> ${L(x, lang)}</li>`).join('')}</ol>`
    + `<p><b>${T.formats}</b></p><ul>${H.formats.map((f) => `<li><i>${f[lang]}</i> — ${L(f.note, lang)}</li>`).join('')}</ul>`
    + `<p><b>${T.extras}</b></p><ul>${H.extras.map((x) => `<li>${L(x, lang)}</li>`).join('')}</ul>`;
  if ($('#sqPlanModal').classList.contains('on')) showPlan();
  const coordList = sq.coord ? sq.coord.changes : [];
  $('#sqCoord summary').textContent = `${T.coord} (${coordList.length})`;
  $('#sqCoord ul').innerHTML = coordList.map((c) => `<li>${L(c, lang)}</li>`).join('');
  $('#sqClashes ul').innerHTML = clashes.map((c) => `<li><span class="sev ${c.sev}">${c.sev === 'clash' ? T.clashS : T[c.sev]}</span> <i>${c.seg}</i> — ${L(c.what, lang)} → ${L(c.fix, lang)}</li>`).join('');
  $('#sqLevels').innerHTML = `<div class="lvh">${T.levels}</div>` + SQ.LEVELS.map((lv) => {
    const d = SQ.stationDistance(lv.to) + (lv.laps || 0) * SQ.LOOP_LENGTH;
    const tA = SQ.clockAt(SQ.stationDistance(lv.to), 'athlete') + (lv.laps || 0) * SQ.LOOP_LENGTH / SQ.PACE.athlete.bars;
    return `<div class="lv"><b style="color:${lv.color}">${L(lv.name, lang)}</b><span>${d.toFixed(0)} m · ${SQ.fmtTime(tA)}</span><small>${L(lv.note, lang)}</small></div>`;
  }).join('');
}
renderPanel();
// the Quest follows the viewer language switch (ES by default)
setInterval(() => { const l = sbfc.state.lang === 'en' ? 'en' : 'es'; if (l !== lang) { lang = l; reveal.setLang(lang); renderPanel(); } }, 300);
// master switch: Sky Monkey Quest on / off (off = the plain layout B, original ceiling services)
$('#sqOn').onchange = (e) => { sbfc.state.skyquest = e.target.checked; document.body.classList.toggle('sq-off', !e.target.checked); if (!e.target.checked) { reveal.stop(); demo.on = false; $('#sqFig').checked = false; sq.figure.visible = false; } };
reveal.setLang(lang);
$('#sqPlay').onclick = () => reveal.start();
$('#sqStop').onclick = () => reveal.stop();
$('#sqShow').onchange = (e) => sq.setReveal(e.target.checked ? 1 : 0);
$('#sqShow').checked = false;
$('#sqFig').checked = demo.on;
$('#sqFig').onchange = (e) => { demo.on = e.target.checked; sq.figure.visible = demo.on; };

function focusSeg(i) {
  const s = SQ.SEGMENTS[i];
  let acc = 0; for (let k = 0; k < i; k++) acc += SQ.polyLength(SQ.SEGMENTS[k].pts);
  const c = SQ.sampleRoute(acc + SQ.polyLength(s.pts) / 2).p;
  if (sbfc.state.view !== 'orbit') sbfc.setView('orbit');
  sbfc.controls.target.copy(sq.V(c[0], c[1], 2.0)); sbfc.camera.position.copy(sq.V(c[0] + 4.5, c[1] - 5.5, 6.5));
  demo.s = acc;
  sq.setReveal(1, s.id);
  document.querySelectorAll('#sqSegs tr').forEach((tr) => tr.classList.toggle('cur', tr.dataset.i === String(i)));
}

// ── demo climber (outside the reveal): loops the route at an easy 1.2 m/s
(function demoLoop(now) {
  if (demo.on && !reveal.playing) {
    const dt = demo.last ? Math.min(0.1, (now - demo.last) / 1000) : 0;
    demo.s = (demo.s + dt * 1.2) % SQ.TOTAL_LENGTH; sq.figure.visible = true; sq.poseFigure(demo.s, now / 1000);
  }
  demo.last = now; requestAnimationFrame(demoLoop);
})(performance.now());

if (params.has('reveal')) reveal.start();

// ── session mode (club closed, mats along the route)
// session mode also switches the viewer to the dark "Performance" light scene (the Quest light scene) and back
let lightBefore = null;
function setSessionMode(on) {
  sq.setSession(on);
  if (on && lightBefore === null) { lightBefore = sbfc.state.lighting; sbfc.state.lighting = 'performance'; sbfc.applyState(); }
  if (!on && lightBefore !== null) { sbfc.state.lighting = lightBefore; lightBefore = null; sbfc.applyState(); }
}
$('#sqSession').checked = params.has('session');
setSessionMode($('#sqSession').checked);
$('#sqSession').onchange = (e) => setSessionMode(e.target.checked);

// ── plan sheet (general plan + route + explanation), rendered live from the same data
let planTheme = 'light', planUrl = null;
function showPlan() {
  const svg = renderSkyQuestPlan({ lang, theme: planTheme });
  $('#sqPlanBody').innerHTML = svg;
  $('#sqPlanTitle').textContent = UI[lang].planTitle;
  if (planUrl) URL.revokeObjectURL(planUrl);
  planUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  $('#sqPlanDl').href = planUrl; $('#sqPlanDl').download = `SKY_MONKEY_QUEST_plan_D_${lang}_${planTheme}.svg`;
  $('#sqPlanModal').classList.add('on');
}
$('#sqPlanBtn').onclick = showPlan;
$('#sqPlanClose').onclick = () => $('#sqPlanModal').classList.remove('on');
$('#sqPlanTheme').onclick = () => { planTheme = planTheme === 'light' ? 'dark' : 'light'; showPlan(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#sqPlanModal').classList.remove('on'); });
if (params.has('plan')) showPlan();
