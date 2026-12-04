// Builds the downloadable PDF of each contract version from its canonical text
// (scripts/contract-lib.js), so the PDF carries exactly the text the backend records.
// Every page shows the offer reference, the version and the SHA-256 of the text.
//
//   node scripts/build-contract-pdf.js [offer-ref]
//
// Needs Playwright with Microsoft Edge or Chrome. Set PLAYWRIGHT_MODULE to the path of
// the playwright package if it is not installed in this project.
const fs = require("fs");
const path = require("path");
const lib = require("./contract-lib.js");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function html(offer, text, hash) {
  const body = lib.blocks(text).map((b, i, all) => {
    if (b.t === "li") {
      const open = all[i - 1]?.t !== "li" ? "<ul>" : "", close = all[i + 1]?.t !== "li" ? "</ul>" : "";
      return `${open}<li>${esc(b.s)}</li>${close}`;
    }
    const tag = { h1: "h1", h2: "h2", h3: "h3", p: "p" }[b.t];
    return `<${tag}>${esc(b.s)}</${tag}>`;
  }).join("\n");
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(offer.title)}</title>
<style>
  @page { size: A4; margin: 22mm 20mm 24mm; }
  body { font: 10.5pt/1.55 "Segoe UI", Arial, sans-serif; color: #1d1f24; }
  h1 { font-size: 17pt; font-weight: 600; line-height: 1.25; margin: 0 0 10pt; padding-bottom: 8pt; border-bottom: 2px solid #f5a524; }
  h2 { font-size: 11.5pt; font-weight: 700; margin: 16pt 0 5pt; break-after: avoid; }
  h3 { font-size: 10.5pt; font-weight: 700; margin: 10pt 0 4pt; break-after: avoid; }
  p { margin: 0 0 6pt; } ul { margin: 0 0 6pt; padding-left: 16pt; } li { margin: 0 0 3pt; }
  .hash { margin-top: 18pt; padding-top: 8pt; border-top: 1px solid #ccc; font-size: 8.5pt; color: #555; word-break: break-all; }
</style></head><body>
${body}
<p class="hash">Texto contractual canónico: ${esc(offer.file.split("/").pop())} · SHA-256: ${hash}</p>
</body></html>`;
}

(async () => {
  const ref = process.argv[2] || Object.keys(lib.OFFERS)[0];
  const loaded = lib.loadOffer(ref);
  if (!loaded) throw new Error(`Unknown offer ${ref}`);
  if (!loaded.intact) throw new Error(`${loaded.offer.file} does not match its pinned SHA-256: publish a new version instead of editing this one`);
  const { offer, text, hash } = loaded;
  const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright");
  const browser = await pw.chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
  const page = await browser.newPage();
  await page.setContent(html(offer, text, hash), { waitUntil: "load" });
  const foot = `<div style="width:100%;font:7.5pt Arial,sans-serif;color:#666;padding:0 20mm;display:flex;justify-content:space-between">
    <span>${esc(offer.ref)} · Versión ${esc(offer.version)} (${esc(offer.versionDate)}) · SHA-256 ${hash.slice(0, 16)}…</span>
    <span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;
  const out = path.join(__dirname, "..", offer.pdf);
  await page.pdf({ path: out, format: "A4", displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: foot,
    margin: { top: "22mm", bottom: "24mm", left: "20mm", right: "20mm" } });
  await browser.close();
  console.log(`wrote ${offer.pdf} (${fs.statSync(out).size} bytes)`);
})().catch((e) => { console.error(e.message); process.exit(1); });
