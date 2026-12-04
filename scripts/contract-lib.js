// Online contracting: the single source for the offers that can be accepted on the site.
// Used by the page builder (scripts/marketing-projects.js), the PDF builder
// (scripts/build-contract-pdf.js) and the backend (server.js, POST /api/contract).
//
// Each offer version is pinned by the SHA-256 of its canonical text (UTF-8, LF line
// endings, no BOM). A published version is never edited: if the file no longer matches
// the pinned hash, the page build fails and the backend refuses acceptances. A change
// to the contract is a new file, a new version and a new pinned hash.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");

const OFFERS = {
  "3DNA-TR-2026-12": {
    ref: "3DNA-TR-2026-12",
    version: "1.1",
    versionDate: "04/12/2026",
    title: "Contrato de producción audiovisual · Campaña de vídeo TodoRenting",
    page: "https://3dna.es/es/marketing-digital/todorenting/",
    file: "legal/todorenting/contrato-todorenting-v1.1.txt",
    pdf: "legal/todorenting/contrato-todorenting-v1.1.pdf",
    sha256: "5eafabac96c2014495088ccc18c9cd63167226e0016ec15b4a5b503ee70f614c",
    // earlier versions stay published and pinned, so records accepted under them can be verified;
    // only the current version above can be accepted
    // fixed copies of the documents the contract incorporates (clause 3), pinned like the contract
    snapshots: [
      { id: "propuesta", label: "Propuesta de campaña (copia fija)", file: "legal/todorenting/snapshots/propuesta-todorenting-v1.1.txt", sha256: "c2a2d4006ac25a14d031db36583d20c6e23582a9595d40f82aa31df5369fd0f3" },
      { id: "condiciones", label: "Condiciones generales (copia fija)", file: "legal/todorenting/snapshots/condiciones-generales-v1.0.txt", sha256: "9b3e9af4c5d56ca96886179d71eeb13523e74dc956aedc9943935f32db379fea" }
    ],
    archived: [
      { version: "1.0", versionDate: "04/12/2026", file: "legal/todorenting/contrato-todorenting-v1.0.txt", pdf: "legal/todorenting/contrato-todorenting-v1.0.pdf", sha256: "efd2ff025582cf0aed381ad6a4599598020ffbecdde889700bb6881ab67f8093" }
    ],
    videos: 12,
    weeks: 4,
    vatRate: 21,
    advance: "100 % por adelantado",
    revisions: "Una única ronda de modificaciones por vídeo (observaciones escritas y consolidadas)",
    modalities: {
      licencia: { label: "Licencia de uso comercial no exclusiva", short: "Licencia de uso comercial", perVideo: 99, clause: "13.1" },
      exclusiva: { label: "Cesión exclusiva de derechos de explotación", short: "Cesión exclusiva de derechos", perVideo: 129, clause: "13.2" }
    },
    // the five mandatory acceptance checkboxes (unchecked by default); the backend records these exact texts
    consents: [
      { id: "contrato", text: "He leído y acepto el contrato de producción audiovisual (versión 1.1), incluidas la propuesta de campaña y las Condiciones generales de 3DNA.ES en las copias fijas indicadas en su cláusula 3." },
      { id: "precio", text: "Acepto la modalidad y el precio seleccionados y el pago del 100 % por adelantado; la producción empieza tras la recepción del pago." },
      { id: "alcance", text: "Entiendo que cada vídeo incluye una única ronda de modificaciones con observaciones escritas y consolidadas, sin cambios de concepto ni regeneración completa del vídeo, y que no se entregan archivos editables ni materiales internos de producción." },
      { id: "demostracion", text: "Entiendo que los vídeos de demostración preliminares son exclusivamente para evaluación interna y no pueden publicarse sin autorización de 3DNA.ES." },
      { id: "representacion", text: "Confirmo por escrito que actúo en nombre de la empresa indicada y que dispongo de facultades suficientes para obligarla, y he leído la Política de privacidad sobre el tratamiento de estos datos." }
    ]
  }
};

const canonicalText = (offer) =>
  fs.readFileSync(path.join(ROOT, offer.file), "utf8").replace(/^﻿/, "").replace(/\r\n?/g, "\n");
const sha256 = (s) => crypto.createHash("sha256").update(s, "utf8").digest("hex");

// the offer with its exact text and its fixed copies; `intact` is false when any of them was edited after publication
function loadOffer(ref) {
  const offer = OFFERS[ref];
  if (!offer) return null;
  const text = canonicalText(offer);
  const hash = sha256(text);
  const snapshots = (offer.snapshots || []).map((x) => {
    const t = canonicalText(x), h = sha256(t);
    return { ...x, text: t, hash: h, intact: h === x.sha256 };
  });
  return { offer, text, hash, snapshots, intact: hash === offer.sha256 && snapshots.every((x) => x.intact) };
}

// amounts in cents (no floating point): 12 × 99 € = 1.188,00 €, IVA 21 % = 249,48 €, total 1.437,48 €
function amounts(offer, modalityKey) {
  const m = offer.modalities[modalityKey];
  if (!m) return null;
  const base = m.perVideo * 100 * offer.videos;
  const vat = Math.round((base * offer.vatRate) / 100);
  return { perVideo: m.perVideo * 100, base, vat, total: base + vat };
}

// 143748 → "1.437,48 €"
function eur(cents) {
  const [i, d] = (cents / 100).toFixed(2).split(".");
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + d + " €";
}

// canonical text → blocks: { t: "h1" | "h2" | "h3" | "p" | "li", s }
function blocks(text) {
  const out = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (!line) continue;
    if (line.startsWith("### ")) out.push({ t: "h3", s: line.slice(4) });
    else if (line.startsWith("## ")) out.push({ t: "h2", s: line.slice(3) });
    else if (line.startsWith("# ")) out.push({ t: "h1", s: line.slice(2) });
    else if (line.startsWith("- ")) out.push({ t: "li", s: line.slice(2) });
    else out.push({ t: "p", s: line });
  }
  return out;
}

module.exports = { OFFERS, loadOffer, amounts, eur, blocks, sha256, canonicalText };
