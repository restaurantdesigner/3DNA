// Fixed copies ("snapshots") of the documents a contract version incorporates: the campaign
// proposal page (without its contracting section) and the general conditions page, as plain
// text. Run once when a new contract version is prepared, after the pages have their final
// content; the script writes the snapshot files and fills the {{SNAP_*}} placeholders of the
// new contract text with each file's address and SHA-256. Published snapshots are never rewritten.
//
//   node scripts/build-contract-snapshots.js <contract.txt> [base-url]
//
// Needs the local site running (default http://localhost:3000) and Playwright (PLAYWRIGHT_MODULE).
const fs = require("fs");
const path = require("path");
const lib = require("./contract-lib.js");

const ROOT = path.join(__dirname, "..");
const [contractFile, base = "http://localhost:3000"] = process.argv.slice(2);
const SNAPS = [
  { key: "SNAP_PROPUESTA", file: "legal/todorenting/snapshots/propuesta-todorenting-v1.1.txt", url: "/es/marketing-digital/todorenting/", title: "Propuesta de campaña de vídeo · TodoRenting", hide: "#contratar" },
  { key: "SNAP_CONDICIONES", file: "legal/todorenting/snapshots/condiciones-generales-v1.0.txt", url: "/oferta-publica.html", title: "Condiciones generales de 3DNA.ES (oferta pública, versión 1.0)" }
];
const normalize = (s) => s.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/[ \t ]+/g, " ").trim())
  .join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";

(async () => {
  if (!contractFile) throw new Error("usage: build-contract-snapshots.js <contract.txt> [base-url]");
  let contract = fs.readFileSync(path.join(ROOT, contractFile), "utf8").replace(/\r\n?/g, "\n");
  const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright");
  const browser = await pw.chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  for (const s of SNAPS) {
    const out = path.join(ROOT, s.file);
    let text;
    if (fs.existsSync(out)) {
      text = fs.readFileSync(out, "utf8").replace(/\r\n?/g, "\n"); // published: never rewritten
    } else {
      await page.goto(base + s.url, { waitUntil: "networkidle" });
      const body = await page.evaluate((hide) => {
        if (hide) document.querySelectorAll(hide).forEach((e) => { e.style.display = "none"; });
        document.querySelectorAll("video, script, style, [aria-hidden='true'], .mz-vat, .mz-lic").forEach((e) => { e.style.display = "none"; });
        return (document.querySelector("main") || document.body).innerText;
      }, s.hide || null);
      text = normalize(`${s.title}\nCopia fija tomada de https://3dna.es${s.url} el 04/12/2026.\n\n${body}`);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, text);
    }
    const hash = lib.sha256(text);
    contract = contract.replace(`{{${s.key}}}`, `https://3dna.es/${s.file} · SHA-256 ${hash}`);
    console.log(`${s.file}  ${hash}  (${text.length} chars)`);
  }
  await browser.close();
  fs.writeFileSync(path.join(ROOT, contractFile), contract);
  if (/\{\{SNAP_/.test(contract)) throw new Error("placeholders left in the contract");
})().catch((e) => { console.error(e.message); process.exit(1); });
