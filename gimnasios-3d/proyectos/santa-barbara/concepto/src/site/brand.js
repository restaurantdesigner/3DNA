// MAXI X brand-identity section of the presentation website: animated curved X, the four visual directions,
// palette + materials, architectural applications, day / night, full-screen presentation, live link to the 3D twin.
import { BRAND, CONCEPTS, DEFAULT_CONCEPT, X_APPLICATIONS, xPathD } from '../data/brand.js?v=mxje08s0';
import { ARCH } from '../data/architecture.js?v=mxje08s0';
import { COLUMNS } from '../data/site.js?v=mxje08s0';

const $ = (s, r = document) => r.querySelector(s);
const sec = $('#brand');
const bi = (o) => `<span lang="en">${o.en}</span><span lang="es">${o.es}</span>`;
const send = (msg) => dispatchEvent(new CustomEvent('sbfc-send', { detail: msg }));
let concept = new URLSearchParams(location.search).get('concept') || document.querySelector('#vcConcept button.on')?.dataset.v || DEFAULT_CONCEPT, night = true; // the twin's default style (markup) or a shared link
if (!CONCEPTS[concept]) concept = DEFAULT_CONCEPT;

function xSvg(cls, h = 260) {
  const d = xPathD(150, 150, h);
  return `<svg class="${cls}" viewBox="0 0 300 300" aria-hidden="true"><defs><filter id="xg-${cls}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="10"/></filter></defs>
    <path class="xglow" d="${d}" filter="url(#xg-${cls})"/><path class="xbody" d="${d}"/><path class="xcore" d="${d}"/></svg>`;
}

function render() {
  const k = CONCEPTS[concept];
  sec.style.setProperty('--xc', k.neon); sec.style.setProperty('--xa', k.accent);
  sec.classList.toggle('day', !night);
  $('#bxConcepts').innerHTML = Object.entries(CONCEPTS).map(([id, c]) => `<button class="bx-card${id === concept ? ' on' : ''}" data-v="${id}" style="--c:${c.neon}">
      <span class="no">${c.no}</span><b>${c.name}${c.recommended ? ' <i>★</i>' : ''}</b><span class="mood">${bi(c.mood)}</span>
      <span class="sw">${c.palette.map(([h]) => `<i style="background:${h}"></i>`).join('')}</span></button>`).join('');
  $('#bxPalette').innerHTML = k.palette.map(([h, n]) => `<div class="chip"><i style="background:${h}"></i><b>${n}</b><span>${h.toUpperCase()}</span></div>`).join('');
  $('#bxMaterials').innerHTML = k.materials.en.map((m, i) => `<li>${bi({ en: m, es: k.materials.es[i] })}</li>`).join('');
  $('#bxName').textContent = k.name;
  sec.querySelectorAll('.bx-card').forEach((b) => (b.onclick = () => { concept = b.dataset.v; replay(); render(); send({ type: 'sbfc:concept', value: concept, soft: true }); syncTwin(); }));
}
function syncTwin() { document.querySelectorAll('#vcConcept button').forEach((x) => x.classList.toggle('on', x.dataset.v === concept)); }
function replay() { const s = $('.bx-stage svg'); s.classList.remove('draw'); void s.getBoundingClientRect(); s.classList.add('draw'); }

if (sec) {
  $('#bxMark').innerHTML = xSvg('bx-x');
  $('#bxEvo').innerHTML = xSvg('bx-x-s', 240);
  $('#bxSlogan').innerHTML = `“${BRAND.slogan.es}”<small lang="en">${BRAND.slogan.en}</small>`;
  $('#bxApps').innerHTML = X_APPLICATIONS.map((a) => `<li>${bi(a)}</li>`).join('');
  $('#bxDay').onclick = () => { night = !night; render(); send({ type: 'sbfc:lighting', value: night ? 'evening' : 'day', soft: true }); };
  $('#bxFull').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : sec.requestFullscreen?.());
  $('#bxTwin').onclick = () => { send({ type: 'sbfc:concept', value: concept }); syncTwin(); $('#twin').scrollIntoView({ behavior: 'smooth' }); };
  document.querySelectorAll('#vcConcept button').forEach((b) => (b.onclick = () => { concept = b.dataset.v; render(); syncTwin(); send({ type: 'sbfc:concept', value: concept }); }));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && replay()), { threshold: 0.35 });
  io.observe($('.bx-stage'));
  render();
}

// ── the X on the hero (first screen), four ways
(function heroX() {
  const hero = $('#hero'); if (!hero) return;
  const gl = (d, cls = '') => `<path class="xglow ${cls}" d="${d}"/><path class="xbody ${cls}" d="${d}"/>`;
  // 1. the title's X is the curved brand X, outlined like the rest of the headline
  const em = $('#hero h1 em.xg');
  if (em) em.innerHTML = `<svg viewBox="-60 -60 120 120"><path d="${xPathD(0, 0, 100)}"/></svg>`;
  // 2. a huge, faint, breathing X behind the headline
  $('#heroMark').innerHTML = `<svg viewBox="-60 -60 120 120"><path d="${xPathD(0, 0, 100)}"/></svg>`;
  // 3. on the line drawing of the club: the X installations light up where they really are (layout B)
  const s = 100, X = (x) => (x + 1) * s, Y = (y) => (37.5 - y) * s;
  const marks = [];
  for (const f of ARCH.east.features) {
    if (!['xmonument', 'xportal', 'ceilx', 'floorx', 'neonx'].includes(f.kind)) continue;
    const c = f.c || [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2];
    const size = f.kind === 'xmonument' ? 2.4 : f.kind === 'ceilx' ? f.size : f.kind === 'floorx' ? 1.1 : f.kind === 'xportal' ? 0.9 : 1.5;
    marks.push([c, size]);
  }
  for (const id of ['C22', 'C21', 'C27', 'C09', 'C02']) { const col = COLUMNS.find((k) => k.id === id); if (col) marks.push([col.c, 0.7]); }
  $('#heroX').innerHTML = marks.map(([c, sz], i) => `<g class="pop" style="animation-delay:${3.3 + i * 0.12}s">${gl(xPathD(X(c[0]), Y(c[1]), sz * s))}</g>`).join('');
  // 4. a small pulsing X above "Scroll"
  const cue = $('.xcue'); if (cue) cue.innerHTML = `<svg viewBox="-60 -60 120 120"><path d="${xPathD(0, 0, 100)}"/></svg>`;
})();
