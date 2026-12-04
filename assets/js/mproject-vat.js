// Campaign proposals: "sin IVA / con IVA" switch. Amounts carry their net value in data-eur; every switch on the page stays in sync.
(() => {
  const sw = document.querySelector(".mz-vat");
  if (!sw) return;
  const rate = +sw.dataset.rate || 0, labels = JSON.parse(sw.dataset.labels || "[]");
  // 1.188 € / 119,79 €: dot for thousands, comma for decimals only when there are cents
  const money = (n) => {
    const [i, d] = (Math.round(n * 100) / 100).toFixed(2).split(".");
    return i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (d === "00" ? "" : "," + d);
  };
  const set = (on) => {
    document.documentElement.classList.toggle("mz-vat-on", on);
    document.querySelectorAll("[data-eur]").forEach((el) => {
      const v = money(+el.dataset.eur * (on ? 1 + rate : 1));
      el.textContent = el.hasAttribute("data-bare") ? v : v + "\u00a0€";
    });
    document.querySelectorAll("[data-vat]").forEach((el) => { el.textContent = labels[on ? 1 : 0] || ""; });
    document.querySelectorAll(".mz-vat button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.on === "1") === on)));
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".mz-vat button");
    if (b) set(b.dataset.on === "1");
  });
})();
