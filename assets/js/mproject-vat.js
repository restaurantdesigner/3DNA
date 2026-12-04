// Campaign proposals: "sin IVA / con IVA" switch and, when the proposal has an online offer, the rights switch
// "Licencia / Exclusiva". Amounts carry their net licence value in data-eur and, when they depend on the
// per-video price, their net value under the exclusive assignment in data-eur-x. Every switch on the page stays
// in sync, and the rights switch follows (and sets) the modality chosen in the contracting section.
(() => {
  const sw = document.querySelector(".mz-vat");
  if (!sw) return;
  const rate = +sw.dataset.rate || 0, labels = JSON.parse(sw.dataset.labels || "[]");
  const lic = document.querySelector(".mz-lic"), notes = lic ? JSON.parse(lic.dataset.notes || "[]") : [];
  const state = { vat: false, ex: false };
  // 1.188 € / 119,79 €: dot for thousands, comma for decimals only when there are cents
  const money = (n) => {
    const [i, d] = (Math.round(n * 100) / 100).toFixed(2).split(".");
    return i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (d === "00" ? "" : "," + d);
  };
  const render = () => {
    const { vat, ex } = state;
    document.documentElement.classList.toggle("mz-vat-on", vat);
    document.documentElement.classList.toggle("mz-x-on", ex);
    document.querySelectorAll("[data-eur]").forEach((el) => {
      const net = ex && el.dataset.eurX ? +el.dataset.eurX : +el.dataset.eur;
      const v = money(net * (vat ? 1 + rate : 1));
      el.textContent = el.hasAttribute("data-bare") ? v : v + " €";
    });
    document.querySelectorAll("[data-vat]").forEach((el) => { el.textContent = labels[vat ? 1 : 0] || ""; });
    document.querySelectorAll("[data-lic-note]").forEach((el) => { el.textContent = notes[ex ? 1 : 0] || ""; });
    document.querySelectorAll(".mz-vat button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.on === "1") === vat)));
    document.querySelectorAll(".mz-lic__sw button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.x === "1") === ex)));
  };
  const radio = (key) => document.querySelector(`input[name="modality"][value="${key}"]`);
  document.addEventListener("click", (e) => {
    const v = e.target.closest(".mz-vat button");
    if (v) { state.vat = v.dataset.on === "1"; render(); return; }
    const x = e.target.closest(".mz-lic__sw button");
    if (x) {
      state.ex = x.dataset.x === "1";
      render();
      // the same choice in the contracting form (unless the offer was already accepted and the form is locked)
      const r = radio(state.ex ? "exclusiva" : "licencia");
      if (r && !r.disabled && !r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.name === "modality" && lic) { state.ex = e.target.value === "exclusiva"; render(); }
  });
})();
