// SKY MONKEY QUEST — animated presentation on the website: the plan of the main layout appears, the ceiling route
// drops onto it section by section, then a climber travels along it with the distance and the race clock running.
import { renderPlan } from '../plan/svgplan.js?v=mxj48hp1';
import { SELECTED } from '../data/layouts.js?v=mxj48hp1';
import * as SQ from '../data/skyquest.js?v=mxj48hp1';

const $ = (s, r = document) => r.querySelector(s);
const sec = $('#skymonkey');
const bi = (o) => `<span lang="en">${o.en}</span><span lang="es">${o.es}</span>`;
// plan transform — must match svgplan.js
const VB = { x0: -1.5, y0: -2.2, x1: 46, y1: 38.2 }, S = 100;
const tx = (X) => +((X - VB.x0) * S).toFixed(1), ty = (Y) => +((VB.y1 - Y) * S).toFixed(1);
const pl = (pts) => pts.map(([x, y]) => `${tx(x)},${ty(y)}`).join(' ');
const COL = { bars: '#f3c98b', ladder: '#f3c98b', rings: '#ff8a1f', spin: '#ffd166', peg: '#4bb8ff', rope: '#c9a46a', lache: '#ff5d5d', rest: '#7bd88f', balls: '#e6a0ff', chain: '#9ad1d4' };

if (sec) {
  const segLen = SQ.SEGMENTS.map((g) => SQ.polyLength(g.pts));
  const TOTAL = SQ.TOTAL_LENGTH;
  let profile = 'athlete', raf = 0, t0 = 0, phase = 'idle';

  // static parts: KPIs, levels, section list
  $('#smTotal').textContent = `${TOTAL.toFixed(0)} m`;
  $('#smSections').textContent = SQ.SEGMENTS.length;
  $('#smBest').textContent = SQ.fmtTime(SQ.estimate('athlete').total);
  $('#smLevels').innerHTML = SQ.LEVELS.map((l) => `<li><i style="background:${l.color}"></i><b>${bi(l.name)}</b><small>${bi(l.note)}</small></li>`).join('');
  let acc = 0;
  $('#smList').innerHTML = SQ.SEGMENTS.map((g, i) => { acc += segLen[i]; return `<li data-i="${i}"><i style="background:${COL[g.type]}"></i><b>${g.id}</b> ${bi(g.name)}<span>${acc.toFixed(1)} m</span></li>`; }).join('');

  // plan + route overlay (cropped to the part of the club the route crosses)
  const base = renderPlan({ mode: 'proposed', layout: SELECTED, lang: 'es', idPrefix: 'sm', show: { titleblock: false, dims: false, labels: false, routes: false, clearances: false, streets: false } });
  const inner = base.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const x0 = tx(0), x1 = tx(31.5), y0 = ty(33.5), y1 = ty(9.5);
  const route = SQ.SEGMENTS.map((g, i) => `<polyline class="sm-r" data-i="${i}" points="${pl(g.pts)}" stroke="${COL[g.type]}" style="--len:${(segLen[i] * S).toFixed(0)}"/>`).join('');
  const loop = `<polyline class="sm-r sm-loop" points="${pl(SQ.LOOP_CLOSE.pts)}" stroke="${COL.bars}" style="--len:${(SQ.polyLength(SQ.LOOP_CLOSE.pts) * S).toFixed(0)}"/>`;
  const stations = SQ.STATIONS.map((s) => {
    const x = tx(s.at[0]), y = ty(s.at[1]);
    const lab = s.type === 'start' ? 'START' : s.type === 'finish' ? 'FINISH' : s.id.replace('cp', 'CP');
    return `<g class="sm-st ${s.type}"><circle cx="${x}" cy="${y}" r="34"/><text x="${x}" y="${y - 52}">${lab}</text></g>`;
  }).join('');
  $('#smPlan').innerHTML = `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" preserveAspectRatio="xMidYMid meet">
    <g class="sm-base">${inner}</g><g class="sm-route">${loop}${route}</g><g class="sm-stations">${stations}</g>
    <g class="sm-man" id="smMan"><circle r="40" class="halo"/><circle r="20" class="dot"/></g></svg>`;
  const man = $('#smMan'), lines = [...sec.querySelectorAll('.sm-r[data-i]')], items = [...sec.querySelectorAll('#smList li')];

  const setSeg = (i) => {
    items.forEach((li, k) => { li.classList.toggle('on', k === i); li.classList.toggle('done', k < i); });
    lines.forEach((l, k) => l.classList.toggle('done', k < i));
    $('#smSeg').innerHTML = i >= 0 ? `${SQ.SEGMENTS[i].id} · ${bi(SQ.SEGMENTS[i].name)}` : '—';
  };
  const reset = () => {
    cancelAnimationFrame(raf); sec.classList.remove('dropped', 'running', 'finished'); phase = 'idle';
    $('#smDist').textContent = '0.0 m'; $('#smTime').textContent = '0:00'; setSeg(-1); man.style.opacity = 0;
    lines.forEach((l) => l.style.removeProperty('animation-delay'));
  };
  const play = () => {
    reset(); void sec.offsetWidth;
    // 1. the route drops onto the plan, section by section
    lines.forEach((l, k) => (l.style.animationDelay = `${0.6 + k * 0.22}s`));
    sec.classList.add('dropped');
    const dropEnd = 0.6 + lines.length * 0.22 + 0.8;
    // 2. the climber runs it: the whole route in ~22 s, the clock shows the real race time of the profile
    const RUN = 22, total = SQ.estimate(profile).total;
    t0 = performance.now() + dropEnd * 1000; phase = 'run';
    const tick = (now) => {
      const e = (now - t0) / 1000;
      if (e < 0) { raf = requestAnimationFrame(tick); return; }
      sec.classList.add('running'); man.style.opacity = 1;
      // the climber moves at the profile's pace: map elapsed show-time → race time → distance
      const raceT = Math.min(total, (e / RUN) * total);
      let lo = 0, hi = TOTAL; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (SQ.clockAt(m, profile) < raceT) lo = m; else hi = m; }
      const d = lo, smp = SQ.sampleRoute(d);
      man.setAttribute('transform', `translate(${tx(smp.p[0])} ${ty(smp.p[1])})`);
      $('#smDist').textContent = `${d.toFixed(1)} m`; $('#smTime').textContent = SQ.fmtTime(raceT);
      setSeg(smp.segIdx);
      if (raceT < total) raf = requestAnimationFrame(tick);
      else { sec.classList.add('finished'); setSeg(SQ.SEGMENTS.length); $('#smDist').textContent = `${TOTAL.toFixed(1)} m`; phase = 'done'; }
    };
    raf = requestAnimationFrame(tick);
  };

  sec.querySelectorAll('#smProfile button').forEach((b) => (b.onclick = () => {
    profile = b.dataset.v; sec.querySelectorAll('#smProfile button').forEach((x) => x.classList.toggle('on', x === b)); play();
  }));
  $('#smReplay').onclick = play;
  new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && phase === 'idle') play(); }), { threshold: 0.35 }).observe($('#smStage'));
  reset();
}
