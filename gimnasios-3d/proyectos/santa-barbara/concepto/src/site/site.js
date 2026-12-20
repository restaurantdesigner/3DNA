// Presentation website controller — MAXI X · SANTA BÁRBARA · 3DNA.ES
import { PERIMETER, COLUMNS, FACTS, GROSS_AREA, NET_AREA, BAYS, EXCLUDED } from '../data/site.js?v=mxkn20g1';
import { LAYOUTS, SELECTED, CRITERIA, SCORES, WEIGHTS, weightedScore } from '../data/layouts.js?v=mxkn20g1';
import { CATEGORY_META } from '../data/equipment.js?v=mxkn20g1';
import { MATERIALS } from '../data/materials.js?v=mxkn20g1';
import { spec } from '../data/spec.js?v=mxkn20g1';
import { area } from '../data/geom.js?v=mxkn20g1';
import { renderPlan, ZONE_COLORS } from '../plan/svgplan.js?v=mxkn20g1';
import { mountCalculator } from '../calc/calculator.js?v=mxkn20g1';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const qs = new URLSearchParams(location.search);
// the club always opens in Spanish; English is a switch (kept only for this visit, across the concept pages)
let lang = qs.get('lang') || sessionStorage.getItem('sbfc-lang') || 'es';
if (!['en', 'es'].includes(lang)) lang = 'es';
const L = (o) => (o && typeof o === 'object' ? o[lang] ?? o.en : o ?? '');
const fmt = (n, d = 0) => Number(n).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { maximumFractionDigits: d, minimumFractionDigits: d });

const ZCAT = {
  arrival: { en: 'Arrival & reception', es: 'Acceso y recepción' }, staff: { en: 'Staff & storage', es: 'Personal y almacén' }, wet: { en: 'Changing & WC', es: 'Vestuarios y aseos' },
  circulation: { en: 'Circulation', es: 'Circulación' }, cardio: { en: 'Cardio', es: 'Cardio' }, strength: { en: 'Strength machines', es: 'Máquinas de fuerza' },
  freeweights: { en: 'Free weights & powerlifting', es: 'Peso libre y powerlifting' }, functional: { en: 'Functional training', es: 'Entrenamiento funcional' },
  studio: { en: 'Studio', es: 'Estudio' }, recovery: { en: 'Recovery & lounge', es: 'Recuperación y lounge' }, mobility: { en: 'Mobility & PT', es: 'Movilidad y PT' },
};
const JOURNEY = [
  { en: ['Arrive', 'A glowing glass storefront on the Santa Bárbara corner replaces the garage door.'], es: ['Llegar', 'Un escaparate de vidrio iluminado en la esquina de Santa Bárbara sustituye a la puerta de garaje.'] },
  { en: ['Access', 'App / QR turnstiles beside a sculptural reception monolith, staff with full sight-lines.'], es: ['Acceder', 'Tornos con app / QR junto a un monolito de recepción escultórico, con control visual total.'] },
  { en: ['Change', 'Women’s and men’s changing rooms plus an accessible suite, straight off the reception.'], es: ['Cambiarse', 'Vestuarios femenino y masculino y aseo accesible, junto a la recepción.'] },
  { en: ['Warm up', 'Cardio wall facing the media wall; the amber-lit Performance Tunnel leads north.'], es: ['Calentar', 'Muro de cardio frente a la pantalla gigante; el Performance Tunnel ámbar conduce al norte.'] },
  { en: ['Train', 'Strength circuit, free weights, three lifting platforms and the functional arena with sled track.'], es: ['Entrenar', 'Circuito de fuerza, peso libre, tres plataformas y área funcional con pista de trineo.'] },
  { en: ['Recover', 'Recovery & mobility lounge with stretching, foam rolling and compression recliners.'], es: ['Recuperar', 'Lounge de recuperación y movilidad con estiramientos, foam roller y presoterapia.'] },
  { en: ['Stay', 'Premium lounge & smoothie bar behind the façade — the club’s social window to the street.'], es: ['Quedarse', 'Lounge premium y barra de smoothies tras la fachada — el escaparate social del club.'] },
];
const STAGES = [
  { w: [0, 6], en: ['Due diligence & surveys', 'Measured & laser survey, structural inspection (columns, slab capacity), MEP survey, community statutes, preliminary planning consultation with the Ayuntamiento.'], es: ['Due diligence y levantamientos', 'Levantamiento láser, inspección estructural (pilares, capacidad del forjado), instalaciones, estatutos de la comunidad, consulta urbanística previa con el Ayuntamiento.'] },
  { w: [4, 20], en: ['Design & licensing', 'Basic & execution project, activity licence / environmental qualification (GICA), acoustic study, fire-safety and accessibility justification.'], es: ['Proyecto y licencias', 'Proyecto básico y de ejecución, licencia de actividad / calificación ambiental (GICA), estudio acústico, justificación de incendios y accesibilidad.'] },
  { w: [16, 24], en: ['Procurement', 'Contractor tender, equipment orders (typical 8–12 week lead time), long-lead MEP plant.'], es: ['Contratación', 'Licitación de contratista, pedidos de equipamiento (8–12 semanas habituales), equipos de instalaciones de largo plazo.'] },
  { w: [22, 31], en: ['Strip-out & first fix', 'Parking strip-out, drainage & supply runs, HVAC ductwork, electrical distribution, acoustic isolation bases.'], es: ['Desmontaje y primeras instalaciones', 'Desmontaje del parking, saneamiento y acometidas, conductos de climatización, distribución eléctrica, bases de aislamiento acústico.'] },
  { w: [29, 39], en: ['Fit-out & finishes', 'Partitions, glazing, changing rooms, flooring systems, LED design, joinery, branding.'], es: ['Acabados', 'Tabiquería, vidrios, vestuarios, pavimentos, diseño LED, carpintería, branding.'] },
  { w: [38, 42], en: ['Equipment & commissioning', 'Equipment installation, AV & access control, commissioning, acoustic / ventilation testing, final inspections.'], es: ['Equipamiento y puesta en marcha', 'Instalación de equipamiento, audiovisual y accesos, puesta en marcha, pruebas acústicas / de ventilación, inspecciones finales.'] },
  { w: [41, 45], en: ['Pre-opening & launch', 'Staff training, pre-sale campaign, soft opening, public launch.'], es: ['Preapertura y lanzamiento', 'Formación de personal, campaña de preventa, apertura suave, lanzamiento.'] },
];

// ── plan helpers
const PLAN_CROP_W = (34.4 + 1.5) * 100; // drop title-block column for embedded plans
const crop = (svg) => svg.replace(/viewBox="0 0 ([\d.]+) ([\d.]+)"/, (m, w, h) => `viewBox="0 0 ${PLAN_CROP_W} ${h}"`);

// ── hero line drawing
function hero() {
  const svg = $('#heroSvg'); const s = 100, X = (x) => (x + 1) * s, Y = (y) => (37.5 - y) * s;
  svg.setAttribute('viewBox', '0 0 3300 3900');
  const d = 'M' + PERIMETER.map(([x, y]) => `${X(x).toFixed(0)},${Y(y).toFixed(0)}`).join('L') + 'Z';
  let html = `<path class="draw glow" d="${d}"/>`;
  COLUMNS.forEach((c, i) => { html += `<rect class="col" style="animation-delay:${1.6 + i * 0.04}s" x="${X(c.c[0] - c.w / 2)}" y="${Y(c.c[1] + c.d / 2)}" width="${c.w * s}" height="${c.d * s}"/>`; });
  for (const z of LAYOUTS[SELECTED].zones) if (!['circulation'].includes(z.cat)) html += `<path class="draw" style="stroke-width:4;opacity:.45;animation-delay:2.2s;animation-duration:2.6s" d="M${z.poly.map(([x, y]) => `${X(x).toFixed(0)},${Y(y).toFixed(0)}`).join('L')}Z"/>`;
  svg.innerHTML = html;
  $$('.draw', svg).forEach((p) => p.style.setProperty('--len', Math.ceil(p.getTotalLength())));
}

// ── existing
function existing() {
  $('#existingPlan').innerHTML = crop(renderPlan({ mode: 'existing', lang, idPrefix: 'ex', show: { titleblock: false } }));
  $('#factsV').innerHTML = FACTS.verified.map((f) => `<li>${L(f)}</li>`).join('');
  $('#factsA').innerHTML = FACTS.assumed.map((f) => `<li>${L(f)}</li>`).join('');
  $('#kGross').textContent = fmt(GROSS_AREA) + ' m²'; $('#kNet').textContent = fmt(NET_AREA) + ' m²';
  $('#kCols').textContent = COLUMNS.filter((c) => c.kind === 'column').length; $('#kBays').textContent = 22;
}

// ── before / after
function beforeAfter() {
  const opts = { titleblock: false, dims: false };
  $('#baBefore').innerHTML = crop(renderPlan({ mode: 'existing', lang, idPrefix: 'bb', show: { ...opts, labels: false } }));
  $('#baAfter').innerHTML = crop(renderPlan({ mode: 'proposed', layout: SELECTED, lang, idPrefix: 'ba', show: { ...opts, labels: true } }));
}
function initBA() {
  const ba = $('#ba'), set = (x) => { const r = ba.getBoundingClientRect(); ba.style.setProperty('--pos', `${Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100))}%`); };
  let drag = false;
  ba.addEventListener('pointerdown', (e) => { drag = true; ba.setPointerCapture(e.pointerId); set(e.clientX); });
  ba.addEventListener('pointermove', (e) => drag && set(e.clientX));
  ba.addEventListener('pointerup', () => { drag = false; });
  ba.addEventListener('keydown', (e) => { const cur = parseFloat(getComputedStyle(ba).getPropertyValue('--pos')) || 50; if (e.key === 'ArrowLeft') ba.style.setProperty('--pos', `${Math.max(0, cur - 5)}%`); if (e.key === 'ArrowRight') ba.style.setProperty('--pos', `${Math.min(100, cur + 5)}%`); });
}

// ── interactive plan
const planState = { layout: SELECTED, mode: 'proposed', show: { zones: true, equipment: true, labels: true, dims: true, routes: false, clearances: false, columns: true } };
function plan() {
  $('#mainPlan').innerHTML = renderPlan({ mode: planState.mode, layout: planState.layout, lang, idPrefix: 'mp', show: planState.show });
  $$('#planLayout button').forEach((b) => b.classList.toggle('on', b.dataset.v === planState.layout));
  $$('#planMode button').forEach((b) => b.classList.toggle('on', b.dataset.v === planState.mode));
  $('#planLayout').style.opacity = planState.mode === 'existing' ? 0.4 : 1;
}
function initPlan() {
  $$('#planLayout button').forEach((b) => (b.onclick = () => { planState.layout = b.dataset.v; planState.mode = 'proposed'; plan(); }));
  $$('#planMode button').forEach((b) => (b.onclick = () => { planState.mode = b.dataset.v; plan(); }));
  $$('#planLayers input').forEach((inp) => { inp.checked = planState.show[inp.value]; inp.onchange = () => { planState.show[inp.value] = inp.checked; plan(); }; });
  const tip = $('#planTip'), host = $('#mainPlan');
  host.addEventListener('mousemove', (e) => {
    const it = e.target.closest('.item'), z = e.target.closest('.zone');
    if (!it && !z) { tip.style.display = 'none'; return; }
    const lay = LAYOUTS[planState.layout];
    if (it) { const s = spec(it.dataset.key); tip.innerHTML = `<b>${L(s.name)}</b>${s.w.toFixed(2)} × ${s.d.toFixed(2)} × ${s.h.toFixed(2)} m${s.price ? `<br>≈ ${fmt(s.price)} € ${lang === 'es' ? 'sin IVA' : 'excl. IVA'}` : ''}<br><span class="muted">${lang === 'es' ? 'Clic: ver en 3D' : 'Click: view in 3D'}</span>`; }
    else { const zz = lay.zones.find((q) => q.id === z.dataset.zone); if (!zz) return; tip.innerHTML = `<b>${L(zz.name)}</b>${fmt(area(zz.poly), 1)} m²`; }
    tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - 270, e.clientX + 14) + 'px'; tip.style.top = e.clientY + 14 + 'px';
  });
  host.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
  host.addEventListener('click', (e) => { const it = e.target.closest('.item'); if (it && planState.mode === 'proposed') { send({ type: 'sbfc:layout', value: planState.layout }); focus3D(it.dataset.key); } });
}

// ── 3D viewer embed (lazy)
let frame = null, ready = false; const queue = [];
addEventListener('message', (e) => { if (frame && e.source === frame.contentWindow && e.data?.type === 'sbfc:ready') { ready = true; while (queue.length) frame.contentWindow.postMessage(queue.shift(), '*'); } });
function loadViewer() {
  if (frame) return; const wrap = $('#viewerFrame');
  frame = document.createElement('iframe'); frame.title = 'MAXI X Santa Bárbara — 3D digital twin';
  frame.allow = 'fullscreen; xr-spatial-tracking'; frame.src = new URL(`../../viewer.html?embed=1&lang=${lang}&${new URLSearchParams(twinState())}`, import.meta.url).href; // module-relative: works on the project page (../) and in concepto/
  wrap.appendChild(frame); $('.poster', wrap)?.remove();
}
addEventListener('sbfc-send', (e) => { if (e.detail.soft && !frame) return; const { soft, ...m } = e.detail; send(m); }); // from the brand section (src/site/brand.js)
function send(msg) { if (!frame) loadViewer(); if (!ready) { queue.push(msg); return; } frame.contentWindow.postMessage(msg, '*'); }
// «Explorar instalaciones técnicas» → open the viewer straight into MODO TÉCNICO (all systems)
$('#btnInfra')?.addEventListener('click', () => { toStage(); send({ type: 'sbfc:tech', value: 'all' }); });
// the twin fills one screen under the site header (.twin-stage): every jump to it lands there
// (images and reveals above it can still change height while scrolling: land again, exactly, once it settles)
function toStage(smooth = true) {
  const el = $('.twin-stage') || $('#twin'); el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  const fix = () => { const off = el.getBoundingClientRect().top - 68; if (Math.abs(off) > 3) scrollTo({ top: scrollY + off, behavior: 'instant' }); };
  setTimeout(fix, smooth ? 1100 : 250); setTimeout(fix, 2200);
}
function focus3D(key) { toStage(); send({ type: 'sbfc:focusItem', key }); }
// animated plan of the main layout behind the "open the 3D twin" button: zones light up one by one, the X
// installations glow, a scan line sweeps across and the camera drifts slowly over the drawing
function posterPlan() {
  const po = $('#viewerFrame .poster'); if (!po || $('.poster-plan', po)) return;
  const div = document.createElement('div'); div.className = 'poster-plan'; div.setAttribute('aria-hidden', 'true');
  div.innerHTML = crop(renderPlan({ mode: 'proposed', layout: SELECTED, lang, idPrefix: 'pp', show: { titleblock: false, dims: false, labels: true, routes: false, clearances: false } }));
  po.prepend(div);
  const svg = $('svg', div); if (!svg) return;
  svg.removeAttribute('width'); svg.removeAttribute('height'); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  [...svg.querySelectorAll('polygon, path, rect')].filter((el) => el.getAttribute('fill') && !/none|transparent/.test(el.getAttribute('fill'))).slice(0, 400)
    .forEach((el, i) => { el.classList.add('pp-in'); el.style.animationDelay = `${(i % 60) * 0.06}s`; });
  const scan = document.createElement('div'); scan.className = 'poster-scan'; po.prepend(scan);
}
// current twin setting, read from the control buttons (defaults in the markup: proposed · B · orbit · performance · X PERFORMANCE)
const TWIN_KEYS = { mode: '#vcMode', layout: '#vcLayout', view: '#vcView', lighting: '#vcLight', concept: '#vcConcept' };
function twinState() { const s = {}; for (const [k, sel] of Object.entries(TWIN_KEYS)) { const b = $(sel + ' button.on'); if (b) s[k] = b.dataset.v; } return s; }
// a shared link (?layout=…&view=…#twin) opens the twin with that setting
function twinFromUrl() {
  let any = false;
  for (const [k, sel] of Object.entries(TWIN_KEYS)) { const v = qs.get(k); const btn = v && $(sel + ` button[data-v="${v}"]`); if (btn) { any = true; $$(sel + ' button').forEach((x) => x.classList.toggle('on', x === btn)); } }
  if (any && location.hash === '#twin') setTimeout(loadViewer, 600);
}

// ── share (⋯): the phone's own share sheet (WhatsApp, Instagram, Facebook, Telegram…), otherwise a small menu
const SHARE_TXT = {
  page: { es: 'MAXI X Granada: de parking a club de fitness urbano, en 3D', en: 'MAXI X Granada: from car park to urban fitness club, in 3D' },
  twin: { es: 'Recorre MAXI X Granada en 3D', en: 'Walk through MAXI X Granada in 3D' },
  skymonkey: { es: 'Sky Monkey Quest: el recorrido por el techo de MAXI X Granada', en: 'Sky Monkey Quest: the ceiling route of MAXI X Granada' },
};
function shareUrl(what) {
  const u = new URL(location.href.split('#')[0].split('?')[0]);
  if (what === 'twin') { for (const [k, v] of Object.entries(twinState())) u.searchParams.set(k, v); u.hash = 'twin'; }
  else if (what === 'skymonkey') u.hash = 'skymonkey';
  return u.href;
}
function shareMenu(btn, url, text) {
  $('.shr-menu')?.remove();
  const e = encodeURIComponent, links = [
    ['WhatsApp', `https://wa.me/?text=${e(text + ' ' + url)}`], ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`],
    ['X', `https://twitter.com/intent/tweet?text=${e(text)}&url=${e(url)}`], ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}`],
    ['Telegram', `https://t.me/share/url?url=${e(url)}&text=${e(text)}`], ['Email', `mailto:?subject=${e(text)}&body=${e(url)}`]];
  const m = document.createElement('div'); m.className = 'shr-menu'; m.setAttribute('role', 'menu');
  m.innerHTML = links.map(([n, href]) => `<a role="menuitem" href="${href}" target="_blank" rel="noopener" data-m="${n}">${n}</a>`).join('') +
    `<button type="button" role="menuitem" data-m="copy">${lang === 'es' ? 'Copiar enlace (Instagram…)' : 'Copy link (Instagram…)'}</button>`;
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), w = m.offsetWidth;
  m.style.top = `${r.bottom + scrollY + 6}px`; m.style.left = `${Math.max(8, Math.min(r.right + scrollX - w, scrollX + innerWidth - w - 8))}px`;
  m.onclick = async (ev) => {
    const it = ev.target.closest('[data-m]'); if (!it) return;
    window.track?.('share', { method: it.dataset.m.toLowerCase(), content_type: btn.dataset.share });
    if (it.dataset.m === 'copy') { try { await navigator.clipboard.writeText(url); it.textContent = lang === 'es' ? 'Enlace copiado ✓' : 'Link copied ✓'; } catch (_) { prompt('', url); } setTimeout(() => m.remove(), 900); return; }
    m.remove();
  };
  setTimeout(() => addEventListener('click', function off(ev) { if (!m.contains(ev.target)) { m.remove(); removeEventListener('click', off); } }), 0);
}
$$('.shr').forEach((btn) => (btn.onclick = async () => {
  const what = btn.dataset.share, url = shareUrl(what), text = L(SHARE_TXT[what]) || document.title;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: document.title, text, url }); window.track?.('share', { method: 'native', content_type: what }); } catch (_) {}
    return;
  }
  shareMenu(btn, url, text);
}));

function initViewerCtrl() {
  twinFromUrl();
  $('#vcFull')?.addEventListener('click', (ev) => { ev.currentTarget.href = new URL('../../viewer.html?' + new URLSearchParams({ lang, ...twinState() }), import.meta.url).href; });
  posterPlan();
  $('#viewerFrame .poster').onclick = loadViewer;
  $$('#vcLayout button').forEach((b) => (b.onclick = () => { send({ type: 'sbfc:layout', value: b.dataset.v }); $$('#vcLayout button').forEach((x) => x.classList.toggle('on', x === b)); }));
  $$('#vcMode button').forEach((b) => (b.onclick = () => { send({ type: 'sbfc:mode', value: b.dataset.v }); $$('#vcMode button').forEach((x) => x.classList.toggle('on', x === b)); }));
  $$('#vcView button').forEach((b) => (b.onclick = () => { send({ type: 'sbfc:view', value: b.dataset.v }); $$('#vcView button').forEach((x) => x.classList.toggle('on', x === b)); }));
  $$('#vcLight button').forEach((b) => (b.onclick = () => setLight(b.dataset.v)));
  $$('.light-card').forEach((c) => (c.onclick = () => { setLight(c.dataset.v); toStage(); }));
  // «Explorar el gemelo digital 3D» (hero) and #twin links: scroll to the full-screen twin and start it
  $$('a[href="#twin"]').forEach((a) => (a.onclick = (ev) => { ev.preventDefault(); history.replaceState(null, '', '#twin'); toStage(); loadViewer(); }));
  if (location.hash === '#twin') setTimeout(() => toStage(false), 300);
}
function setLight(v) { send({ type: 'sbfc:lighting', value: v }); $$('#vcLight button').forEach((x) => x.classList.toggle('on', x.dataset.v === v)); }

// ── zoning
function zoning() {
  const lay = LAYOUTS[SELECTED], by = {};
  for (const z of lay.zones) by[z.cat] = (by[z.cat] || 0) + area(z.poly);
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]), max = rows[0][1], tot = rows.reduce((s, r) => s + r[1], 0);
  $('#zbars').innerHTML = rows.map(([c, a]) => `<div class="row"><span>${L(ZCAT[c])}</span><div class="bar" style="width:${(a / max) * 100}%;background:${ZONE_COLORS[c]}"></div><span>${fmt(a)} m² · ${fmt((a / tot) * 100)}%</span></div>`).join('');
  const train = ['cardio', 'strength', 'freeweights', 'functional', 'studio', 'recovery', 'mobility'].reduce((s, c) => s + (by[c] || 0), 0);
  $('#zTrain').textContent = fmt(train) + ' m²'; $('#zTrainPct').textContent = fmt((train / tot) * 100) + '%';
  $('#zZones').textContent = lay.zones.length;
}

// ── equipment catalogue: a spreadsheet (sortable columns, category filter, totals row)
let eqFilter = 'all', eqSort = { key: 'cat', dir: 1 };
// phones: the same data as a two-level list; categories first, then one line per machine, its data on tap
function equipmentMobile(all, cats, COLS, es) {
  const sum = (l) => l.reduce((t, a) => t + (a.s.price || 0) * a.n, 0), units = (l) => l.reduce((t, a) => t + a.n, 0), eur = (v) => (v ? fmt(v) + ' €' : '—');
  const spc = (a) => COLS.filter((c) => ['clr', 'price', 'src'].includes(c.key)).map((c) => `<div><dt>${c.label}</dt><dd>${c.txt(a)}${c.unit && c.txt(a) !== '—' ? ' ' + c.unit : ''}</dd></div>`).join('');
  const item = (a) => `<details class="eqm-it" name="eqm-it"><summary><b>${L(a.s.name)}</b><span class="q">×${a.n}</span><span class="p">${eur((a.s.price || 0) * a.n)}</span></summary>
    <dl><div><dt>${es ? 'Ancho × fondo × alto' : 'Width × depth × height'}</dt><dd>${[a.s.w, a.s.d, a.s.h].map((v) => v.toFixed(2)).join(' × ')} m</dd></div>${spc(a)}</dl>
    <button type="button" class="eqm-3d" data-k="${a.k}">${es ? 'Ver en 3D' : 'View in 3D'} →</button></details>`;
  const group = (c) => {
    const l = all.filter((a) => a.s.cat === c).sort((a, b) => L(a.s.name).localeCompare(L(b.s.name), lang));
    return `<details class="eqm-cat" name="eqm-cat"><summary><i style="background:${CATEGORY_META[c].color}"></i><b>${L(CATEGORY_META[c])}</b><span class="q">${units(l)} ${es ? 'uds.' : 'pcs'}</span><span class="p">${eur(sum(l))}</span></summary>${l.map(item).join('')}</details>`;
  };
  return `<div class="eqm">${cats.map(group).join('')}<div class="eqm-tot"><b>Total</b><span class="q">${units(all)} ${es ? 'uds.' : 'pcs'}</span><span class="p">${eur(sum(all))}</span></div></div>`;
}
function equipment() {
  const es = lang === 'es', lay = LAYOUTS[SELECTED], agg = new Map();
  for (const it of lay.items) { const s = spec(it.k); if (!agg.has(it.k)) agg.set(it.k, { k: it.k, s, n: 0 }); agg.get(it.k).n++; }
  const all = [...agg.values()];
  const cats = [...new Set(all.map((a) => a.s.cat))].sort((a, b) => (a === 'fixture') - (b === 'fixture')); // furniture & services (reception, café, changing rooms, studio, office, plant) last
  $('#eqFilters').innerHTML = `<button data-f="all" class="${eqFilter === 'all' ? 'on' : ''}">${es ? 'Todo' : 'All'} (${all.reduce((t, a) => t + a.n, 0)})</button>` +
    cats.map((c) => `<button data-f="${c}" class="${eqFilter === c ? 'on' : ''}"><i style="background:${CATEGORY_META[c].color}"></i>${L(CATEGORY_META[c])}</button>`).join('');
  $$('#eqFilters button').forEach((b) => (b.onclick = () => { eqFilter = b.dataset.f; equipment(); }));
  const COLS = [
    { key: 'name', label: es ? 'Equipo' : 'Item', v: (a) => L(a.s.name) },
    { key: 'cat', label: es ? 'Categoría' : 'Category', v: (a) => cats.indexOf(a.s.cat), txt: (a) => L(CATEGORY_META[a.s.cat]) },
    { key: 'w', label: es ? 'Ancho' : 'Width', num: 1, unit: 'm', v: (a) => a.s.w },
    { key: 'd', label: es ? 'Fondo' : 'Depth', num: 1, unit: 'm', v: (a) => a.s.d },
    { key: 'h', label: es ? 'Alto' : 'Height', num: 1, unit: 'm', v: (a) => a.s.h },
    { key: 'clr', label: es ? 'Libre del. / tras. / lat.' : 'Clear front / back / side', num: 1, unit: 'm', v: (a) => (a.s.clr ? a.s.clr.f + a.s.clr.b + a.s.clr.s : -1), txt: (a) => (a.s.clr ? `${a.s.clr.f} / ${a.s.clr.b} / ${a.s.clr.s}` : '—') },
    { key: 'n', label: es ? 'Uds.' : 'Qty', num: 1, v: (a) => a.n },
    { key: 'price', label: es ? 'Precio ud.' : 'Unit price', num: 1, unit: '€', v: (a) => a.s.price || 0, txt: (a) => (a.s.price ? fmt(a.s.price) : '—') },
    { key: 'total', label: 'Total', num: 1, unit: '€', v: (a) => (a.s.price || 0) * a.n, txt: (a) => (a.s.price ? fmt(a.s.price * a.n) : '—') },
    { key: 'src', label: es ? 'Fuente' : 'Source', v: (a) => a.s.src || '', txt: (a) => (a.s.src === 'list' ? (es ? 'tarifa' : 'list') : (es ? 'supuesto' : 'assumed')) }
  ];
  const col = COLS.find((c) => c.key === eqSort.key) || COLS[1];
  const rows = all.filter((a) => eqFilter === 'all' || a.s.cat === eqFilter).sort((a, b) => {
    const x = col.v(a), y = col.v(b);
    const r = typeof x === 'string' ? x.localeCompare(y, lang) : x - y;
    return (r * eqSort.dir) || L(a.s.name).localeCompare(L(b.s.name), lang);
  });
  const total = rows.reduce((t, a) => t + (a.s.price || 0) * a.n, 0), units = rows.reduce((t, a) => t + a.n, 0);
  const cell = (c, a) => {
    if (c.key === 'name') return `<td class="nm"><i style="background:${CATEGORY_META[a.s.cat].color}"></i>${L(a.s.name)}</td>`;
    const t = c.txt ? c.txt(a) : (c.unit === 'm' ? c.v(a).toFixed(2) : c.v(a));
    return `<td class="${c.num ? 'num' : ''}${c.key === 'src' || c.key === 'cat' ? ' sub' : ''}${c.key === 'total' ? ' tot' : ''}" data-l="${c.label}${c.unit ? ' (' + c.unit + ')' : ''}">${t}</td>`;
  };
  const arrow = (k) => (eqSort.key === k ? (eqSort.dir > 0 ? '▲' : '▼') : '↕');
  $('#eqGrid').innerHTML = `<div class="sheet"><table>
    <thead><tr><th class="rn">#</th>${COLS.map((c) => `<th class="${c.num ? 'num' : ''}${eqSort.key === c.key ? ' sorted' : ''}" data-key="${c.key}" aria-sort="${eqSort.key === c.key ? (eqSort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button">${c.label}${c.unit ? ` <small>${c.unit}</small>` : ''}<span class="ar">${arrow(c.key)}</span></button></th>`).join('')}<th class="act"></th></tr></thead>
    <tbody>${rows.map((a, i) => `<tr><td class="rn">${i + 1}</td>${COLS.map((c) => cell(c, a)).join('')}<td class="act"><button data-k="${a.k}" title="${es ? 'Ver en 3D' : 'View in 3D'}">3D →</button></td></tr>`).join('')}</tbody>
    <tfoot><tr><td class="rn"></td><td colspan="6">${es ? 'Total de la selección' : 'Selection total'}</td><td class="num">${units}</td><td></td><td class="num tot">${fmt(total)}</td><td colspan="2"></td></tr></tfoot>
  </table></div>` + equipmentMobile(all, cats, COLS, es);
  $$('#eqGrid .eqm-3d').forEach((b) => (b.onclick = () => focus3D(b.dataset.k)));
  $$('#eqGrid th[data-key] button').forEach((b) => (b.onclick = () => { const k = b.parentElement.dataset.key; const c = COLS.find((x) => x.key === k); eqSort = { key: k, dir: eqSort.key === k ? -eqSort.dir : (c.num ? -1 : 1) }; equipment(); }));
  $$('#eqGrid td.act button').forEach((b) => (b.onclick = () => focus3D(b.dataset.k)));
  $('#eqTotal').innerHTML = `${es ? 'Importes en euros sin IVA (medianas de tarifa de proveedor; no es un presupuesto).<span class="eq-sort"> Pulsa un encabezado para ordenar.</span>' : 'Amounts in euros excl. IVA (supplier list-price medians; not a quotation).<span class="eq-sort"> Click a header to sort.</span>'}${eqFilter === 'all' || eqFilter === 'fixture' ? (es ? ' «Mobiliario e instalaciones» (recepción, café, vestuarios, estudio, oficina e instalaciones) no lleva precio unitario: se presupuesta en la calculadora de inversión como partidas de obra y mobiliario.' : ' “Fixtures & furniture” (reception, café, changing rooms, studio, office and services) has no unit price: it is costed in the investment calculator as fit-out and furniture lines.') : ''} <a href="docs/equipment_schedule_${SELECTED}.csv" download>${es ? 'Descargar CSV' : 'Download CSV'}</a>`;
}

// ── materials
function materials() {
  $('#matGrid').innerHTML = MATERIALS.map((m) => `<div class="mat rv in"><div class="sw" style="background:${m.swatch}"></div><div class="body"><span class="tag">${L(m.zone)}</span><h4 style="margin-top:8px">${L(m.name)}</h4><p>${L(m.spec)}</p><small>${L(m.perf)}</small></div></div>`).join('');
}

// ── journey & stages
function journey() { $('#journeySteps').innerHTML = JOURNEY.map((j, i) => `<div class="st"><div class="dot">${i + 1}</div><div><h4>${L(j)[0]}</h4><p>${L(j)[1]}</p></div></div>`).join(''); }
function stages() {
  $('#stageList').innerHTML = STAGES.map((s, i) => `<div class="stage"><div class="num">${String(i + 1).padStart(2, '0')}</div><h4>${L(s)[0]}</h4><p>${L(s)[1]}</p><div class="dur">${lang === 'es' ? 'Semanas' : 'Weeks'} ${s.w[0]}–${s.w[1]}</div></div>`).join('');
  const T = 46;
  $('#gantt').innerHTML = STAGES.map((s) => `<div class="g"><span>${L(s)[0]}</span><div class="track"><i style="left:${(s.w[0] / T) * 100}%;width:${((s.w[1] - s.w[0]) / T) * 100}%"></i></div></div>`).join('') +
    `<div class="axis"><div></div><div style="position:relative;height:16px">${[0, 8, 16, 24, 32, 40, 46].map((w) => `<span style="position:absolute;left:${(w / T) * 100}%;transform:translateX(${w === T ? '-100%' : w ? '-50%' : '0'})">${w}</span>`).join('')}</div></div>`;
}

// ── alternatives
function alternatives() {
  $('#altCards').innerHTML = Object.values(LAYOUTS).map((lay) => {
    const eq = lay.items.filter((i) => spec(i.k).cat !== 'fixture').length;
    return `<div class="alt-card ${lay.selected ? 'sel' : ''}"><div class="plan">${crop(renderPlan({ mode: 'proposed', layout: lay.id, lang, idPrefix: 'alt' + lay.id, show: { titleblock: false, labels: false, dims: false, streets: false } }))}</div>
      <div class="body">${lay.selected ? `<span class="tag acc">★ ${lang === 'es' ? 'Opción principal' : 'Main option'}</span>` : `<span class="tag">${lang === 'es' ? 'Alternativa' : 'Alternative'}</span>`}
      <h3 style="margin-top:10px">${L(lay.name)}</h3><p class="muted" style="font-size:14px">${L(lay.summary)}</p>
      <div style="display:flex;justify-content:space-between;align-items:end"><div><div class="score">${weightedScore(lay.id)}</div><small class="muted">/100 ${lang === 'es' ? 'puntuación ponderada' : 'weighted score'}</small></div><small class="muted">${eq} ${lang === 'es' ? 'equipos' : 'units'}</small></div></div></div>`;
  }).join('');
  const ids = Object.keys(LAYOUTS);
  $('#scoreTable').innerHTML = `<thead><tr><th>${lang === 'es' ? 'Criterio (peso)' : 'Criterion (weight)'}</th>${ids.map((i) => `<th>${i}</th>`).join('')}</tr></thead><tbody>` +
    CRITERIA.map((c, ci) => `<tr><td>${L(c)} <span class="muted">×${WEIGHTS[c.id]}</span></td>${ids.map((i) => `<td class="dots">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= SCORES[i][c.id] ? 'f' : ''}"></i>`).join('')}</td>`).join('')}</tr>`).join('') +
    `<tr class="total"><td>${lang === 'es' ? 'Total ponderado' : 'Weighted total'}</td>${ids.map((i) => `<td style="color:${LAYOUTS[i].selected ? 'var(--acc)' : 'inherit'}">${weightedScore(i)}</td>`).join('')}</tr></tbody>`;
}

// ── i18n & boot
let calc;
function renderAll() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-page-lang]').forEach((a) => { if (a.dataset.pageLang === lang) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = lang === 'es' ? 'MAXI X Santa Bárbara — Transformación de parking · 3DNA.ES' : 'MAXI X Santa Bárbara — Parking transformation · 3DNA.ES';
  existing(); beforeAfter(); plan(); zoning(); equipment(); materials(); journey(); stages(); alternatives();
  if (calc) calc.setLang(lang);
}
// the 3dna.es header's EN / ES links switch this presentation in place (RU / UK go to the site's fitness pages)
document.querySelectorAll('[data-page-lang]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault(); lang = a.dataset.pageLang; sessionStorage.setItem('sbfc-lang', lang); renderAll(); if (frame) send({ type: 'sbfc:lang', value: lang });
  document.body.classList.contains('mobile-open') && document.getElementById('mobileClose')?.click();
}));
hero(); renderAll(); initBA(); initPlan(); initViewerCtrl();
calc = mountCalculator($('#calc'), { lang });
// reveal & zoning animation
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
$$('.rv, .zbars').forEach((el) => io.observe(el));
addEventListener('scroll', () => { const h = document.documentElement; $('#progress').style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 + '%'; }, { passive: true });
window.__site = { LAYOUTS, BAYS, EXCLUDED };
// concept sketches gallery: a full-width slider (swipe, arrows, dots, keys); a click opens the picture full screen
(function gallery() {
  const car = $('#glCar'); if (!car) return;
  const track = car.querySelector('.gl-track'), items = [...track.querySelectorAll('.gl-it')], dots = car.querySelector('.gl-dots'), count = car.querySelector('.gl-count');
  const prev = car.querySelector('.gl-nav--prev'), next = car.querySelector('.gl-nav--next');
  let cur = 0;
  const go = (n) => { n = Math.max(0, Math.min(items.length - 1, n)); track.scrollTo({ left: items[n].offsetLeft, behavior: 'smooth' }); };
  items.forEach((_, n) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${n + 1} / ${items.length}`); b.onclick = () => go(n); dots.append(b); });
  const mark = () => { cur = Math.round(track.scrollLeft / track.clientWidth); count.textContent = `${cur + 1} / ${items.length}`; [...dots.children].forEach((d, n) => d.setAttribute('aria-current', n === cur)); prev.disabled = cur === 0; next.disabled = cur === items.length - 1; };
  track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true }); addEventListener('resize', () => { track.scrollLeft = items[cur].offsetLeft; }); mark();
  prev.onclick = () => go(cur - 1); next.onclick = () => go(cur + 1);
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } });
  const box = $('#glBox'); if (!box || !box.showModal) return;
  let i = 0, x0 = null;
  const show = (n) => { i = (n + items.length) % items.length; const a = items[i]; box.querySelector('img').src = a.href; box.querySelector('img').alt = a.querySelector('img').alt; box.querySelector('p').textContent = a.querySelector(`[lang="${lang}"]`)?.textContent || ''; };
  items.forEach((a, n) => a.addEventListener('click', (e) => { e.preventDefault(); show(n); box.showModal(); }));
  box.addEventListener('close', () => { if (i !== cur) { track.style.scrollBehavior = 'auto'; track.scrollLeft = items[i].offsetLeft; track.style.scrollBehavior = ''; } });
  box.querySelector('.gl-x').onclick = () => box.close();
  box.querySelector('.gl-prev').onclick = () => show(i - 1);
  box.querySelector('.gl-next').onclick = () => show(i + 1);
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) show(i + (d < 0 ? 1 : -1)); x0 = null; });
})();
