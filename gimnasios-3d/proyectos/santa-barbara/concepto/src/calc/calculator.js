// Editable investment calculator component (used by calculator.html and the presentation website).
import { SCENARIOS, LINES, compute, IVA } from './costs.js?v=mxji8k5q';
import { LAYOUTS, SELECTED } from '../data/layouts.js?v=mxji8k5q';

const T = {
  en: { scenario: 'Scenario', layout: 'Layout', iva: 'Show IVA (21%)', line: 'Budget line', basis: 'Basis', rate: 'Rate', amount: 'Amount (€)', works: 'Works & supply subtotal', net: 'Total excl. IVA', ivaL: 'IVA 21%', gross: 'Total incl. IVA', perm2: '€/m² gross (excl. IVA)', csv: 'Export CSV', reset: 'Reset edits', compare: 'Scenario comparison (excl. IVA)', eqUnits: 'equipment units',
    disclaimer: 'PRELIMINARY PLANNING ASSUMPTIONS — NOT A QUOTATION. Unit rates are order-of-magnitude allowances; equipment uses supplier list-price medians (excl. IVA). Every figure must be replaced by contractor and supplier quotations after survey, structural and regulatory verification.',
    m2g: '€/m² gross', m2n: '€/m² net', ls: 'lump sum', eq: '× list', pct: '% of', edited: 'edited', worksBase: 'works', worksFees: 'works + fees' },
  es: { scenario: 'Escenario', layout: 'Distribución', iva: 'Mostrar IVA (21%)', line: 'Partida', basis: 'Base', rate: 'Tarifa', amount: 'Importe (€)', works: 'Subtotal obras y suministros', net: 'Total sin IVA', ivaL: 'IVA 21%', gross: 'Total con IVA', perm2: '€/m² construido (sin IVA)', csv: 'Exportar CSV', reset: 'Deshacer cambios', compare: 'Comparativa de escenarios (sin IVA)', eqUnits: 'unidades de equipamiento',
    disclaimer: 'HIPÓTESIS PRELIMINARES DE PLANIFICACIÓN — NO ES UN PRESUPUESTO. Las tarifas unitarias son órdenes de magnitud; el equipamiento usa medianas de tarifa de proveedor (sin IVA). Todas las cifras deben sustituirse por presupuestos de contratistas y proveedores tras levantamiento, verificación estructural y normativa.',
    m2g: '€/m² constr.', m2n: '€/m² útil', ls: 'partida alzada', eq: '× tarifa', pct: '% de', edited: 'editado', worksBase: 'obras', worksFees: 'obras + honorarios' },
};
const KEY = 'sbfc-calc-v2'; // v2: budget recalibrated to ≈380 k€, main layout B

export function mountCalculator(el, { lang = 'en', compact = false } = {}) {
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* ignore */ }
  const st = { lang, scenario: saved.scenario || 'premium', layout: LAYOUTS[saved.layout] ? saved.layout : SELECTED, iva: !!saved.iva, overrides: saved.overrides || { economy: {}, premium: {}, flagship: {} } };
  const fmt = (n) => Math.round(n).toLocaleString(st.lang === 'es' ? 'es-ES' : 'en-GB');
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ scenario: st.scenario, layout: st.layout, iva: st.iva, overrides: st.overrides })); } catch { /* ignore */ } };
  el.classList.add('calc');

  function render() {
    const t = T[st.lang], L = (o) => o[st.lang] ?? o.en;
    const r = compute(st.scenario, { layout: st.layout, overrides: st.overrides[st.scenario], withIva: st.iva });
    const all = Object.keys(SCENARIOS).map((s) => compute(s, { layout: st.layout, overrides: st.overrides[s] }));
    const max = Math.max(...all.map((a) => a.net));
    const basis = (row) => row.unit === 'pct' ? `${(row.rateUsed * 100).toFixed(1)} ${t.pct} ${row.id === 'fees' ? t.worksBase : t.worksFees}` : row.unit === 'ls' ? t.ls : row.unit === 'eq' ? `${t.eq} (${fmt(row.qty)} €)` : `${fmt(row.qty)} m² · ${t[row.unit]}`;
    el.innerHTML = `
      <div class="calc-disclaimer">⚠ ${t.disclaimer}</div>
      <div class="calc-controls">
        <div><label>${t.scenario}</label><div class="seg">${Object.entries(SCENARIOS).map(([k, s]) => `<button data-sc="${k}" class="${k === st.scenario ? 'on' : ''}">${L(s)}</button>`).join('')}</div></div>
        <div><label>${t.layout}</label><div class="seg">${Object.keys(LAYOUTS).map((k) => `<button data-ly="${k}" class="${k === st.layout ? 'on' : ''}">${k}</button>`).join('')}</div></div>
        <label class="chk"><input type="checkbox" id="calcIva" ${st.iva ? 'checked' : ''}> ${t.iva}</label>
        <div class="calc-actions"><button class="btn ghost" id="calcReset">${t.reset}</button><button class="btn" id="calcCsv">${t.csv}</button></div>
      </div>
      <p class="calc-desc">${L(SCENARIOS[st.scenario].desc)} · ${r.equipment.units} ${t.eqUnits}</p>
      <div class="calc-grid">
        <div class="calc-table-wrap"><table class="calc-table">
          <thead><tr><th>${t.line}</th><th>${t.basis}</th><th class="num">${t.rate}</th><th class="num">${t.amount}</th></tr></thead>
          <tbody>${r.rows.map((row) => `<tr class="${row.overridden ? 'edited' : ''}" title="${L(row.note).replace(/"/g, '&quot;')}">
            <td><b>${L(row)}</b><small>${L(row.note)}</small></td><td class="basis" data-l="${t.basis}">${basis(row)}</td>
            <td class="num" data-l="${t.rate}"><input type="number" step="any" data-rate="${row.id}" value="${row.unit === 'pct' ? +(row.rateUsed * 100).toFixed(2) : row.rateUsed}" aria-label="${L(row)} ${t.rate}">${row.unit === 'pct' ? '%' : ''}</td>
            <td class="num" data-l="${t.amount}"><input type="number" step="100" data-amt="${row.id}" value="${row.amount}" aria-label="${L(row)} ${t.amount}"></td></tr>`).join('')}</tbody>
          <tfoot>
            <tr><td colspan="3">${t.works}</td><td class="num">${fmt(r.works)} €</td></tr>
            <tr class="tot"><td colspan="3">${t.net}</td><td class="num">${fmt(r.net)} €</td></tr>
            ${st.iva ? `<tr><td colspan="3">${t.ivaL}</td><td class="num">${fmt(r.iva)} €</td></tr><tr class="tot"><td colspan="3">${t.gross}</td><td class="num">${fmt(r.net + r.iva)} €</td></tr>` : ''}
            <tr><td colspan="3">${t.perm2}</td><td class="num">${fmt(r.perM2)} €/m²</td></tr>
          </tfoot></table></div>
        <div class="calc-side">
          <div class="calc-big"><span>${st.iva ? t.gross : t.net}</span><b>${fmt(st.iva ? r.net + r.iva : r.net)} €</b><small>${fmt(r.perM2)} €/m² · ${L(SCENARIOS[st.scenario])}</small></div>
          <h4>${t.compare}</h4>
          ${all.map((a) => `<div class="cmp ${a.scenario === st.scenario ? 'on' : ''}"><span>${L(SCENARIOS[a.scenario])}</span><i style="width:${(a.net / max) * 100}%"></i><b>${fmt(a.net / 1000)} k€</b></div>`).join('')}
          <h4>${st.lang === 'es' ? 'Reparto' : 'Breakdown'}</h4>
          <div class="stack">${r.rows.map((row, i) => `<i title="${L(row)}: ${fmt(row.amount)} €" style="width:${(row.amount / r.net) * 100}%;background:hsl(${22 + i * 9},${70 - i * 2}%,${32 + (i % 4) * 9}%)"></i>`).join('')}</div>
          <ul class="legend">${r.rows.slice().sort((a, b) => b.amount - a.amount).slice(0, 6).map((row) => `<li><span>${L(row)}</span><b>${((row.amount / r.net) * 100).toFixed(1)}%</b></li>`).join('')}</ul>
        </div>
      </div>`;
    el.querySelectorAll('[data-sc]').forEach((b) => (b.onclick = () => { st.scenario = b.dataset.sc; persist(); render(); }));
    el.querySelectorAll('[data-ly]').forEach((b) => (b.onclick = () => { st.layout = b.dataset.ly; persist(); render(); }));
    el.querySelector('#calcIva').onchange = (e) => { st.iva = e.target.checked; persist(); render(); };
    el.querySelector('#calcReset').onclick = () => { st.overrides[st.scenario] = {}; persist(); render(); };
    el.querySelector('#calcCsv').onclick = () => exportCsv(r);
    el.querySelectorAll('[data-rate]').forEach((inp) => (inp.onchange = () => {
      const id = inp.dataset.rate, line = LINES.find((l) => l.id === id); let v = parseFloat(inp.value); if (!isFinite(v)) return;
      if (line.unit === 'pct') v /= 100;
      st.overrides[st.scenario][id] = { rate: v }; persist(); render();
    }));
    el.querySelectorAll('[data-amt]').forEach((inp) => (inp.onchange = () => {
      const v = parseFloat(inp.value); if (!isFinite(v)) return;
      st.overrides[st.scenario][inp.dataset.amt] = { amount: v }; persist(); render();
    }));
  }
  function exportCsv(r) {
    const t = T[st.lang], L = (o) => o[st.lang] ?? o.en;
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [[t.line, t.basis, t.rate, t.amount, 'Note'].map(q).join(',')];
    for (const row of r.rows) lines.push([L(row), row.unit, row.rateUsed, row.amount, L(row.note)].map(q).join(','));
    lines.push([t.net, '', '', r.net, ''].map(q).join(','));
    lines.push([t.ivaL, '', IVA, r.iva, ''].map(q).join(','));
    lines.push([t.gross, '', '', r.net + r.iva, ''].map(q).join(','));
    lines.push([q(t.disclaimer)].join(','));
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `SBFC_investment_${st.scenario}_layout${st.layout}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  render();
  return { setLang(l) { st.lang = l; render(); }, state: st };
}
