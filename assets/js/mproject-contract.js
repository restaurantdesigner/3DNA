// Campaign proposals: online contracting form (#contratar).
// Validates in the browser, sends the acceptance to the backend (POST /api/contract)
// and shows only what the backend answers: nothing is presented as accepted unless
// the server has recorded it. Prices are display only; the backend computes its own.
(() => {
  const form = document.getElementById("mz-cform");
  if (!form) return;
  const msg = JSON.parse(document.getElementById("mz-cmsg").textContent);
  const status = form.querySelector(".mz-cform__status");
  const button = form.querySelector('button[type="submit"]');
  const done = form.parentElement.querySelector(".mz-accepted");
  const disabled = form.hasAttribute("data-disabled");
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const api = local ? "" : form.dataset.api;

  // amounts and modality label follow the selected modality
  const modality = () => (document.querySelector('input[name="modality"]:checked') || {}).value;
  const syncAmounts = () => {
    const m = modality();
    document.querySelectorAll("[data-amount]").forEach((el) => { if (el.dataset[m]) el.textContent = el.dataset[m]; });
  };
  document.querySelectorAll('input[name="modality"]').forEach((r) => r.addEventListener("change", syncAmounts));
  syncAmounts();

  // DNI / NIE / CIF with control character (same rule as the backend)
  const norm = (v) => String(v || "").toUpperCase().replace(/[\s.\-]/g, "").replace(/^ES(?=[0-9A-Z]{9}$)/, "");
  const taxOk = (v) => {
    const id = norm(v), L = "TRWAGMYFPDXBNJZSQVHLCKE";
    if (/^\d{8}[A-Z]$/.test(id)) return L[+id.slice(0, 8) % 23] === id[8];
    if (/^[XYZ]\d{7}[A-Z]$/.test(id)) return L[+("XYZ".indexOf(id[0]) + id.slice(1, 8)) % 23] === id[8];
    const m = id.match(/^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/);
    if (!m) return false;
    let sum = 0;
    m[2].split("").forEach((c, i) => { const n = +c; if (i % 2) sum += n; else { const d = n * 2; sum += Math.floor(d / 10) + (d % 10); } });
    const digit = (10 - (sum % 10)) % 10, letter = "JABCDEFGHI"[digit];
    if ("PQRSNW".includes(m[1])) return m[3] === letter;
    if ("ABEH".includes(m[1])) return m[3] === String(digit);
    return m[3] === String(digit) || m[3] === letter;
  };
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());

  const setError = (input, text) => {
    const label = input.closest(".mz-field");
    let e = label.querySelector(".mz-field__err");
    if (!text) { input.removeAttribute("aria-invalid"); if (e) e.remove(); return; }
    input.setAttribute("aria-invalid", "true");
    if (!e) { e = document.createElement("span"); e.className = "mz-field__err"; label.appendChild(e); }
    e.textContent = text;
  };
  const say = (text, kind) => { status.hidden = !text; status.textContent = text || ""; status.dataset.kind = kind || ""; };

  const check = () => {
    let first = null;
    form.querySelectorAll(".mz-field input").forEach((input) => {
      const v = input.value.trim();
      let err = v ? "" : msg.required;
      if (!err && input.name === "taxId" && !taxOk(v)) err = msg.taxId;
      if (!err && input.name === "email" && !emailOk(v)) err = msg.email;
      setError(input, err);
      if (err && !first) first = input;
    });
    const boxes = [...form.querySelectorAll('input[name="consent"]')];
    const allChecked = boxes.every((b) => b.checked);
    if (!first && !allChecked) first = boxes.find((b) => !b.checked);
    return { first, allChecked };
  };

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (disabled || button.disabled) return;
    const { first, allChecked } = check();
    if (first) { say(allChecked ? "" : msg.consents, "error"); first.focus(); return; }
    const v = (n) => form.elements[n].value.trim();
    const payload = {
      offerRef: form.dataset.ref,
      contractVersion: form.dataset.version,
      contractSha256: form.dataset.sha,
      modality: modality(),
      client: { legalName: v("legalName"), taxId: v("taxId"), fiscalAddress: v("fiscalAddress"), representative: v("representative"), email: v("email") },
      consents: Object.fromEntries([...form.querySelectorAll('input[name="consent"]')].map((b) => [b.value, b.checked === true])),
      company_website: form.elements.company_website.value
    };
    button.disabled = true;
    say(msg.sending, "wait");
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 90000);
    let res, data = {};
    try {
      res = await fetch(`${api}/api/contract`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: ctrl.signal });
      data = await res.json().catch(() => ({}));
    } catch (_e) {
      res = null;
    } finally { clearTimeout(timer); }

    if (!res || !res.ok || data.ok !== true || !data.recordId) {
      button.disabled = false;
      const code = data && data.error;
      if (code === "fields" && Array.isArray(data.fields)) {
        data.fields.forEach((n) => { const i = form.elements[n]; if (i) setError(i, n === "taxId" ? msg.taxId : n === "email" ? msg.email : msg.required); });
      }
      say(code === "version" ? msg.version : code === "rate" ? msg.rate : code === "consents" ? msg.consents : msg.failed, "error");
      return;
    }

    // recorded by the backend: show the record it returned
    const dl = done.querySelector("dl");
    const rows = [
      [msg.record, data.recordId],
      [msg.date, data.acceptedAtMadrid],
      [msg.client, payload.client.legalName],
      [msg.modality, document.querySelector('input[name="modality"]:checked').closest(".mz-mod").querySelector("b").textContent],
      [msg.total, data.total],
      [msg.payment, msg.paymentPending]
    ];
    dl.replaceChildren(...rows.map(([a, b]) => { const d = document.createElement("div"), t = document.createElement("dt"), x = document.createElement("dd"); t.textContent = a; x.textContent = b; d.append(t, x); return d; }));
    done.querySelector(".mz-accepted__mail").textContent = (data.clientEmail ? msg.mailOk : msg.mailFail).replace("{email}", payload.client.email);
    form.hidden = true;
    document.querySelectorAll('input[name="modality"]').forEach((r) => { r.disabled = true; });
    done.hidden = false;
    done.focus();
  });
})();
