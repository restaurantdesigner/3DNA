// Builds the downloadable PDF of each contract version from its canonical text
// (scripts/contract-lib.js), so the PDF carries exactly the text the backend records.
// The layout follows the 3DNA.ES brand (logo, Plus Jakarta Sans / DM Serif Text, the
// campaign-page palette); only the presentation is styled, the words are the canonical text.
// Every page shows the logo, the offer reference, the version and the SHA-256 of the text.
//
//   node scripts/build-contract-pdf.js [offer-ref]
//
// Needs Playwright with Microsoft Edge or Chrome. Set PLAYWRIGHT_MODULE to the path of
// the playwright package if it is not installed in this project.
const fs = require("fs");
const path = require("path");
const lib = require("./contract-lib.js");

const ROOT = path.join(__dirname, "..");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dataUri = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(ROOT, file)).toString("base64")}`;

// brand palette (assets/css/mproject-campaign.css): no pure black
const C = { ink: "#1d1f24", text: "#41454d", muted: "#7a7f88", rule: "#d8dbe1", paper: "#f6f7f9", accent: "#f5a524", blue: "#4a6ee0" };
const LOGO = dataUri("img/logo-3dna.png", "image/png");
const fonts = () => `
  @font-face { font-family: "PJS"; font-weight: 200 800; src: url(${dataUri("assets/fonts/plusjakartasans-latin-v12.woff2", "font/woff2")}) format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122, U+2212; }
  @font-face { font-family: "PJS"; font-weight: 200 800; src: url(${dataUri("assets/fonts/plusjakartasans-latin-ext-v12.woff2", "font/woff2")}) format("woff2"); unicode-range: U+0100-02FF, U+1E00-1EFF, U+20A0-20C4; }
  @font-face { font-family: "DMS"; font-weight: 400; src: url(${dataUri("assets/fonts/dmseriftext-latin-WyWfSFXQ.woff2", "font/woff2")}) format("woff2"); }`;

function body(text) {
  const all = lib.blocks(text);
  const out = [];
  let i = 0;
  // title and the "Etiqueta: valor" lines before the first clause become the cover card
  if (all[0]?.t === "h1") out.push(`<h1>${esc(all[i++].s)}</h1>`);
  const meta = [];
  while (all[i]?.t === "p" && /^[^:]{3,40}: \S/.test(all[i].s)) meta.push(all[i++].s);
  if (meta.length) {
    out.push(`<div class="meta">${meta.map((s) => {
      const k = s.indexOf(": ");
      return `<div><span>${esc(s.slice(0, k + 1))}</span> <b>${esc(s.slice(k + 2))}</b></div>`;
    }).join("")}</div>`);
  }
  for (; i < all.length; i++) {
    const b = all[i];
    if (b.t === "li") {
      const open = all[i - 1]?.t !== "li" ? "<ul>" : "", close = all[i + 1]?.t !== "li" ? "</ul>" : "";
      out.push(`${open}<li>${esc(b.s)}</li>${close}`);
    } else if (b.t === "h2" || b.t === "h3") {
      const m = b.s.match(/^(\d+(?:\.\d+)*\.?)\s+(.*)$/);
      out.push(m ? `<${b.t}><i>${esc(m[1])}</i> ${esc(m[2])}</${b.t}>` : `<${b.t}>${esc(b.s)}</${b.t}>`);
    } else {
      out.push(`<${b.t === "h1" ? "h1" : "p"}>${esc(b.s)}</${b.t === "h1" ? "h1" : "p"}>`);
    }
  }
  return out.join("\n");
}

function html(offer, text, hash) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(offer.title)}</title>
<style>${fonts()}
  @page { size: A4; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font: 400 9.8pt/1.6 "PJS", "Segoe UI", Arial, sans-serif; color: ${C.text}; }
  .brand { display: flex; align-items: flex-end; justify-content: space-between; padding-bottom: 9pt; margin-bottom: 16pt; border-bottom: 3px solid ${C.accent}; }
  .brand img { height: 9.5mm; display: block; }
  .brand div { text-align: right; font-size: 7.8pt; line-height: 1.45; color: ${C.muted}; letter-spacing: .02em; }
  .brand div b { display: block; color: ${C.ink}; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; font-size: 7.2pt; }
  h1 { font: 400 21pt/1.18 "DMS", Georgia, serif; color: ${C.ink}; margin: 0 0 12pt; }
  .meta { display: flex; gap: 0; margin: 0 0 18pt; background: ${C.paper}; border-left: 3px solid ${C.accent}; }
  .meta div { flex: 1; padding: 7pt 10pt; font-size: 8.4pt; line-height: 1.35; }
  .meta div + div { border-left: 1px solid ${C.rule}; }
  .meta span { display: block; color: ${C.muted}; font-size: 7.4pt; letter-spacing: .04em; }
  .meta b { color: ${C.ink}; font-weight: 700; font-size: 9.6pt; }
  h2 { font-size: 11pt; font-weight: 700; color: ${C.ink}; margin: 18pt 0 6pt; padding-bottom: 4pt; border-bottom: 1px solid ${C.rule}; break-after: avoid; }
  h2 i { font-style: normal; display: inline-block; min-width: 17pt; margin-right: 4pt; padding: 1pt 5pt; border-radius: 3pt; background: ${C.accent}; color: ${C.ink}; text-align: center; font-size: 9.5pt; }
  h3 { font-size: 9.9pt; font-weight: 700; color: ${C.ink}; margin: 11pt 0 4pt; break-after: avoid; }
  h3 i { font-style: normal; color: ${C.accent}; margin-right: 2pt; }
  p { margin: 0 0 6pt; orphans: 3; widows: 3; }
  ul { margin: 0 0 7pt; padding-left: 0; list-style: none; }
  li { position: relative; margin: 0 0 3pt; padding-left: 13pt; }
  li::before { content: ""; position: absolute; left: 2pt; top: .62em; width: 5pt; height: 5pt; border-radius: 50%; background: ${C.accent}; }
  .seal { margin-top: 22pt; padding: 10pt 12pt; background: ${C.paper}; border-left: 3px solid ${C.blue}; font-size: 8pt; line-height: 1.5; color: ${C.muted}; break-inside: avoid; }
  .seal b { display: block; color: ${C.ink}; font-weight: 700; font-size: 8.4pt; margin-bottom: 2pt; }
  .seal code { font: 7.8pt/1.4 Consolas, monospace; color: ${C.ink}; word-break: break-all; }
</style></head><body>
<div class="brand"><img src="${LOGO}" alt="3DNA.ES"><div><b>Producción audiovisual · Marketing digital</b>3dna.es · andrei@3dna.es · Salobreña, Granada</div></div>
${body(text)}
<div class="seal"><b>Integridad del documento</b>Texto contractual canónico: ${esc(offer.file.split("/").pop())}<br>SHA-256: <code>${hash}</code></div>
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
  await page.evaluate(() => document.fonts.ready);
  const tpl = "font-family:Arial,sans-serif;-webkit-print-color-adjust:exact;width:100%;margin:0 20mm;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between";
  const head = `<div style="${tpl};font-size:7pt;color:${C.muted};padding-bottom:3mm;border-bottom:0.6pt solid ${C.rule}">
    <img src="${LOGO}" style="height:3.6mm">
    <span>Contrato de producción audiovisual · ${esc(offer.ref)} · Versión ${esc(offer.version)}</span></div>`;
  const foot = `<div style="${tpl};font-size:6.8pt;color:${C.muted};padding-top:2.5mm;border-top:1.2pt solid ${C.accent}">
    <span><b style="color:${C.ink};letter-spacing:.08em">3DNA.ES</b> · ${esc(offer.ref)} · v${esc(offer.version)} (${esc(offer.versionDate)}) · SHA-256 ${hash.slice(0, 16)}…</span>
    <span>Página <b style="color:${C.ink}" class="pageNumber"></b> de <span class="totalPages"></span></span></div>`;
  const out = path.join(ROOT, offer.pdf);
  await page.pdf({ path: out, format: "A4", printBackground: true, displayHeaderFooter: true, headerTemplate: head, footerTemplate: foot,
    margin: { top: "24mm", bottom: "22mm", left: "20mm", right: "20mm" } });
  await browser.close();
  console.log(`wrote ${offer.pdf} (${fs.statSync(out).size} bytes)`);
})().catch((e) => { console.error(e.message); process.exit(1); });
