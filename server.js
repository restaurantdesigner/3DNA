const express = require('express');
const cors = require('cors');
const { Resend } = require('resend');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const rootDir = __dirname;
// Technical log of form submissions (anti-spam / security): IP, time and form
// version only, never the name, the contact or the message. It lives OUTSIDE the
// project folder, because that folder is served as static files, and entries
// older than LOG_RETENTION_DAYS are dropped on every write.
const logDir = process.env.LOG_DIR || path.join(os.tmpdir(), '3dna-logs');
const logFile = path.join(logDir, 'submissions.log');
const LOG_RETENTION_DAYS = 30;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const rateLimitStore = new Map();
const RESEND_TO = 'andrei@3dna.es';
const corsOptions = {
  origin: ['https://3dna.es', 'https://www.3dna.es'],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());

// Root picks a locale and redirects to /en/, /es/, /ru/ or /uk/.
// Locale pages are plain static files and never redirect, so there is no loop.
const i18nDetect = require('./assets/js/i18n-detect.js');

function readCookie(req, name) {
  const match = (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

// Country only from headers set by a CDN/host in front of the app (if any).
function readCountry(req) {
  return req.headers['cf-ipcountry'] || req.headers['x-vercel-ip-country'] || req.headers['x-country-code'] || null;
}

app.get(['/', '/index.html'], (req, res) => {
  const lang = i18nDetect.detect({
    saved: readCookie(req, i18nDetect.STORAGE_KEY) || readCookie(req, i18nDetect.LEGACY_STORAGE_KEY),
    languages: i18nDetect.parseAcceptLanguage(req.headers['accept-language']),
    country: readCountry(req)
  });
  const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
  res.set('Vary', 'Accept-Language, Cookie');
  res.set('Cache-Control', 'no-store');
  res.redirect(302, `/${lang}/${query}`);
});

// Only the public site is served. Everything else that sits in the project folder
// (server code, build scripts and templates, dependencies, old backups, notes,
// logs) answers 404. Dot-files and dot-folders (.env, .git, .vscode) are never
// served by express.static.
const PRIVATE_PATHS = [
  /^\/(logs|node_modules|scripts|templates|backup-[^/]*)(\/|$)/i,
  /^\/prototipos\/[^/]+\/tests(\/|$)/i,
  /^\/(server\.js|package(-lock)?\.json|render\.yaml)$/i,
  /^\/index\.(before-[^/]*|recovered|mojibake\.bak)\.html$/i,
  /\.(bak|log|md|py|sh|ps1|env)$/i,
  // root .txt files are notes, except the public ones: robots.txt, llms.txt and the IndexNow key
  /^\/(?!(robots|llms|[0-9a-f]{32})\.txt$)[^/]*\.txt$/i
];
app.use((req, res, next) => {
  let pathname = req.path;
  try { pathname = decodeURIComponent(req.path); } catch (_e) { return res.status(400).end(); }
  // judge the path the file server will really open: "/assets/..%2fserver.js" is "/server.js"
  pathname = path.posix.normalize(pathname.replace(/\\/g, '/'));
  const hasDotSegment = pathname.split('/').some((part) => part.startsWith('.'));
  if (hasDotSegment || PRIVATE_PATHS.some((re) => re.test(pathname))) return res.status(404).end();
  next();
});

app.use(express.static(rootDir, { dotfiles: 'ignore' }));

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function toLine(key, value) {
  if (Array.isArray(value)) {
    return `- ${key}: ${value.length ? value.join(', ') : '-'}`;
  }
  return `- ${key}: ${value ? String(value) : '-'}`;
}

const FORM_ANSWER_ORDER = [
  ['construir', 'Que quieres construir'],
  ['negocio', 'Tu negocio es'],
  ['presencia', 'Presencia digital hoy'],
  ['objetivo', 'Objetivo'],
  ['necesitas', 'Que necesitas exactamente'],
  ['pago', 'Como quieres recibir pagos'],
  ['crecer', 'Donde quieres crecer'],
  ['inversion', 'Inversion prevista'],
  ['cuando', 'Cuando empezamos'],
  ['situacion', 'Tu situacion'],
  ['detalles', 'Detalles adicionales'],
  ['consentimiento', 'Consentimiento (checkbox)']
];

function formatAnswerValue(value) {
  if (Array.isArray(value)) {
    return value.length ? value.join(', ') : '-';
  }
  const normalized = String(value || '').trim();
  return normalized || '-';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateLimitStore.get(ip) || [];
  const recent = entry.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX) {
    const retryAfterMs = RATE_LIMIT_WINDOW_MS - (now - recent[0]);
    rateLimitStore.set(ip, recent);
    return {
      limited: true,
      retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000))
    };
  }

  recent.push(now);
  rateLimitStore.set(ip, recent);
  return { limited: false, retryAfterSec: 0 };
}

// Simple "Start a project" form (name · contact · message)
function buildContactEmailText(payload, audit) {
  return [
    'Nuevo mensaje desde "Empezar un proyecto" (3DNA)',
    '',
    `Nombre: ${payload.nombre || '-'}`,
    `Contacto: ${payload.contacto || '-'}`,
    `Idioma de la web: ${payload.idioma || '-'}`,
    `Pagina: ${payload.pagina || '-'}`,
    '',
    'Mensaje:',
    String(payload.mensaje || '-'),
    '',
    `Fecha (Europe/Madrid): ${payload.fecha_envio_local || '-'}`,
    `Fecha (ISO): ${payload.fecha_envio_iso || audit.timestamp}`,
    `Version del formulario: ${audit.formVersion}`
  ].join('\n');
}

function buildEmailText(payload, audit) {
  if (payload.mensaje !== undefined) return buildContactEmailText(payload, audit);
  const lines = [
    'Nueva solicitud desde el formulario 3DNA',
    '',
    `Nombre: ${payload.nombre || '-'}`,
    `Email: ${payload.email || '-'}`,
    `WhatsApp: ${payload.whatsapp || '-'}`,
    `Consentimiento: ${payload.acepto_politica_privacidad || 'No'}`,
    `Fecha: ${payload.fecha_envio_local || payload.fecha_envio_iso || audit.timestamp}`,
    '',
    `Acepto la politica de privacidad: ${payload.acepto_politica_privacidad || 'No'}`,
    `Fecha y hora (Europe/Madrid): ${payload.fecha_envio_local || '-'}`,
    `Fecha y hora (ISO): ${payload.fecha_envio_iso || audit.timestamp}`,
    `Version del formulario: ${audit.formVersion}`,
    '',
    'Log tecnico:',
    `- timestamp: ${audit.timestamp}`,
    `- version_form: ${audit.formVersion}`,
    '',
    'Respuestas del formulario (ordenadas):'
  ];

  FORM_ANSWER_ORDER.forEach(([key, label], index) => {
    let value = formatAnswerValue(payload[key]);

    // "Negocio (otro)" is an extension of the same question, not a separate answer.
    if (key === 'negocio') {
      const negocioExtra = String(payload.negocio_otro || '').trim();
      const negocioBase = String(payload.negocio || '').trim();

      if (negocioExtra) {
        if (negocioBase && negocioBase !== 'otro') {
          value = `${negocioBase} (${negocioExtra})`;
        } else {
          value = `otro (${negocioExtra})`;
        }
      }
    }

    // "Enlace" is an extension of presencia, not a separate answer.
    if (key === 'presencia') {
      const enlaceExtra = String(payload.enlace_negocio || '').trim();
      const presenciaBase = String(payload.presencia || '').trim();

      if (enlaceExtra) {
        value = `${presenciaBase} (${enlaceExtra})`;
      }
    }

    lines.push(`${index + 1}. ${label}: ${value}`);
  });

  return lines.join('\n');
}

// Keeps only entries from the last LOG_RETENTION_DAYS days (lines without a
// readable timestamp are dropped too), then adds the new one. The file is
// rewritten through a temporary file so a crash cannot leave it half-written.
function pruneLogLines(text, now) {
  const limit = now - LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return text.split('\n').filter((line) => {
    if (!line.trim()) return false;
    try {
      const ts = Date.parse(JSON.parse(line).timestamp);
      return Number.isFinite(ts) && ts >= limit;
    } catch (_e) {
      return false;
    }
  });
}

// entry = null only prunes. One operation at a time (logQueue).
let logQueue = Promise.resolve();
function appendAuditLog(entry) {
  logQueue = logQueue.then(async () => {
    await fs.mkdir(logDir, { recursive: true });
    let existing = '';
    try { existing = await fs.readFile(logFile, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (!entry && !existing) return;
    const lines = pruneLogLines(existing, Date.now());
    if (entry) lines.push(JSON.stringify(entry));
    if (!lines.length) { await fs.rm(logFile, { force: true }); return; }
    const tmp = `${logFile}.tmp`;
    await fs.writeFile(tmp, `${lines.join('\n')}\n`, 'utf8');
    await fs.rename(tmp, logFile);
  }).catch((error) => {
    // the log is a technical aid: a failure must not turn a delivered inquiry into an error
    console.error('Audit log write failed:', error && error.code ? error.code : 'error');
  });
  return logQueue;
}

// Retention does not depend on new submissions: old entries are also removed when
// the server starts and then once a day while it is running.
const pruneAuditLog = () => appendAuditLog(null);
pruneAuditLog();
setInterval(pruneAuditLog, 24 * 60 * 60 * 1000).unref();

function createResendClient() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is required');
  }

  return new Resend(process.env.RESEND_API_KEY);
}

function isValidEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const blockedDomains = new Set([
    'gmai.com',
    'ail.com',
    'gmil.com',
    'gnail.com',
    'hotnail.com',
    'outlok.com',
    'yaho.com'
  ]);
  if (!emailPattern.test(email)) return false;
  if (email.includes('xn--')) return false;
  const domain = email.split('@')[1] || '';
  if (blockedDomains.has(domain)) return false;
  return true;
}

function isValidPhone(value) {
  const cleaned = String(value || '').replace(/\s|-/g, '');
  const e164Pattern = /^\+[1-9]\d{7,14}$/;
  if (!e164Pattern.test(cleaned)) return false;
  if (cleaned.startsWith('+34')) {
    return /^\+34\d{9}$/.test(cleaned);
  }
  return true;
}

app.post('/api/lead', async (req, res) => {
  try {
    const payload = req.body?.payload;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ ok: false });
    }

    const ip = getClientIp(req);
    const limitState = checkRateLimit(ip);
    if (limitState.limited) {
      return res.status(429).json({
        ok: false,
        retryAfterSec: limitState.retryAfterSec
      });
    }

    const honeypot = String(payload.company_website || '').trim();
    if (honeypot) {
      await appendAuditLog({
        ip,
        timestamp: new Date().toISOString(),
        formVersion: payload.version_formulario || 'unknown',
        spamTrap: true
      });
      return res.json({ ok: true });
    }

    const isContactForm = payload.mensaje !== undefined;
    if (isContactForm) {
      // name + one way to reply (email or phone) + message
      const contacto = String(payload.contacto || '').trim();
      const contactOk = isValidEmail(contacto) || contacto.replace(/\D/g, '').length >= 7;
      if (!String(payload.nombre || '').trim() || !String(payload.mensaje || '').trim() || !contactOk) {
        return res.status(400).json({ ok: false });
      }
    } else if (!isValidEmail(payload.email) || !isValidPhone(payload.whatsapp)) {
      return res.status(400).json({ ok: false });
    }

    const nowIso = new Date().toISOString();
    const audit = {
      ip,
      timestamp: nowIso,
      formVersion: payload.version_formulario || 'unknown'
    };

    const resend = createResendClient();
    const to = RESEND_TO;
    const from = process.env.MAIL_FROM || '3DNA Leads <onboarding@resend.dev>';
    const subject = `Nueva solicitud 3DNA - ${payload.nombre || 'Sin nombre'}`;
    const text = buildEmailText(payload, audit);

    const sendResult = await resend.emails.send({
      from,
      to,
      reply_to: payload.email || undefined,
      subject,
      text
    });

    if (sendResult?.error) {
      throw new Error(sendResult.error.message || 'Resend send failed');
    }

    await appendAuditLog({ ...audit, sent: true });

    return res.json({ ok: true });
  } catch (error) {
    console.error('POST /api/lead failed:', error && error.name ? error.name : 'Error');
    return res.status(500).json({ ok: false });
  }
});

// ---------------------------------------------------------------------------
// Online contracting (POST /api/contract)
// The offer, its exact contractual text (pinned by SHA-256), the prices and the
// consent texts come from scripts/contract-lib.js; nothing the browser sends about
// the contract or the price is trusted. The acceptance record is kept by e-mail:
// the full record (client, version, exact text, SHA-256, date, reference, consents,
// price, payment status) goes to 3DNA first; if that e-mail is not sent, the
// acceptance is NOT recorded and the client is told so. Then the client receives
// the confirmation with the accepted offer and the contract.
// ---------------------------------------------------------------------------
const contractLib = require('./scripts/contract-lib.js');

// DNI / NIE / CIF with their control character; an "ES" prefix, spaces, dots and dashes are ignored
function normalizeTaxId(value) {
  return String(value || '').toUpperCase().replace(/[\s.\-]/g, '').replace(/^ES(?=[0-9A-Z]{9}$)/, '');
}
function isValidTaxId(value) {
  const id = normalizeTaxId(value);
  const letters = 'TRWAGMYFPDXBNJZSQVHLCKE';
  if (/^\d{8}[A-Z]$/.test(id)) return letters[Number(id.slice(0, 8)) % 23] === id[8];
  if (/^[XYZ]\d{7}[A-Z]$/.test(id)) return letters[Number('XYZ'.indexOf(id[0]) + id.slice(1, 8)) % 23] === id[8];
  const m = id.match(/^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/);
  if (!m) return false;
  let sum = 0;
  m[2].split('').forEach((ch, i) => {
    const n = Number(ch);
    if (i % 2 === 1) sum += n;
    else { const d = n * 2; sum += Math.floor(d / 10) + (d % 10); }
  });
  const digit = (10 - (sum % 10)) % 10;
  const letter = 'JABCDEFGHI'[digit];
  if ('PQRSNW'.includes(m[1])) return m[3] === letter;
  if ('ABEH'.includes(m[1])) return m[3] === String(digit);
  return m[3] === String(digit) || m[3] === letter;
}

function cleanText(value, min, max) {
  const s = String(value || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length >= min && s.length <= max ? s : null;
}

function madridTime(date) {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid', dateStyle: 'long', timeStyle: 'medium'
  }).format(date) + ' (hora de Madrid)';
}

// "3DNA Leads <hola@3dna.es>" → "3DNA <hola@3dna.es>": same verified sender, neutral name
function contractSender() {
  const from = process.env.MAIL_FROM || '';
  const m = from.match(/<([^>]+)>/);
  const address = m ? m[1] : from.trim();
  if (!address) throw new Error('MAIL_FROM is required');
  return `3DNA <${address}>`;
}

function contractSummaryLines(record) {
  const p = record.price;
  return [
    `Referencia de la oferta: ${record.offerRef}`,
    `Número de registro: ${record.recordId}`,
    `Contrato: ${record.contractTitle}, versión ${record.contractVersion}`,
    `Fecha y hora de aceptación: ${record.acceptedAtMadrid} · ${record.acceptedAt} (UTC)`,
    `SHA-256 del contrato: ${record.contractSha256}`,
    ...record.snapshots.map((x) => `${x.label}: ${x.file.split('/').pop()} · SHA-256 ${x.sha256}`),
    '',
    `Cliente: ${record.client.legalName}`,
    `NIF/CIF: ${record.client.taxId}`,
    `Domicilio fiscal: ${record.client.fiscalAddress}`,
    `Representante autorizado: ${record.client.representative}`,
    `Correo electrónico: ${record.client.email}`,
    '',
    `Modalidad: ${record.modality.label} (cláusula ${record.modality.clause})`,
    `Vídeos: ${p.videos} en ${record.weeks} semanas`,
    `Precio por vídeo: ${p.perVideo} sin IVA`,
    `Base imponible: ${p.base}`,
    `IVA (${p.vatRate} %): ${p.vat}`,
    `Total: ${p.total}`,
    `Pago: ${record.paymentTerms}`,
    `Estado del pago: ${record.paymentStatus}`,
    `Modificaciones: ${record.revisions}`
  ];
}

app.post('/api/contract', async (req, res) => {
  const fail = (status, error) => res.status(status).json({ ok: false, error });
  try {
    const body = req.body || {};
    const ip = getClientIp(req);
    // own counter, so the lead form and the contract form do not use up each other's attempts
    const limitState = checkRateLimit(`contract:${ip}`);
    if (limitState.limited) return res.status(429).json({ ok: false, error: 'rate', retryAfterSec: limitState.retryAfterSec });
    if (String(body.company_website || '').trim()) return fail(400, 'invalid');

    // 1. the offer and the exact version the client saw
    const loaded = contractLib.loadOffer(String(body.offerRef || ''));
    if (!loaded) return fail(400, 'offer');
    const { offer, text, hash, snapshots } = loaded;
    if (!loaded.intact) {
      console.error('POST /api/contract refused: contract text does not match its pinned SHA-256', offer.ref);
      return fail(503, 'contract-integrity');
    }
    if (body.contractVersion !== offer.version || body.contractSha256 !== hash) return fail(409, 'version');

    // 2. modality and price (computed here, never taken from the browser)
    const modalityKey = String(body.modality || '');
    const modality = offer.modalities[modalityKey];
    if (!modality) return fail(400, 'modality');
    const a = contractLib.amounts(offer, modalityKey);

    // 3. client identification
    const c = body.client || {};
    const client = {
      legalName: cleanText(c.legalName, 2, 200),
      taxId: isValidTaxId(c.taxId) ? normalizeTaxId(c.taxId) : null,
      fiscalAddress: cleanText(c.fiscalAddress, 8, 300),
      representative: cleanText(c.representative, 3, 150),
      email: isValidEmail(c.email) ? String(c.email).trim().toLowerCase() : null
    };
    const badFields = Object.keys(client).filter((k) => !client[k]);
    if (badFields.length) return res.status(400).json({ ok: false, error: 'fields', fields: badFields });

    // 4. explicit consent: every mandatory checkbox, each one exactly true
    const consents = body.consents || {};
    const missing = offer.consents.filter((x) => consents[x.id] !== true).map((x) => x.id);
    if (missing.length) return res.status(400).json({ ok: false, error: 'consents', missing });

    // 5. the record
    const now = new Date();
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
    const record = {
      recordId: `${offer.ref}-${stamp}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      offerRef: offer.ref,
      contractTitle: offer.title,
      contractVersion: offer.version,
      contractVersionDate: offer.versionDate,
      contractFile: offer.file,
      contractSha256: hash,
      // fixed copies of the proposal and the general conditions incorporated by the contract (clause 3)
      snapshots: snapshots.map((x) => ({ id: x.id, label: x.label, file: x.file, sha256: x.hash, text: x.text })),
      acceptedAt: now.toISOString(),
      acceptedAtMadrid: madridTime(now),
      acceptanceChannel: `${offer.page}#contratar`,
      client,
      modality: { key: modalityKey, label: modality.label, clause: modality.clause },
      weeks: offer.weeks,
      price: {
        currency: 'EUR',
        videos: offer.videos,
        perVideo: contractLib.eur(a.perVideo),
        base: contractLib.eur(a.base),
        vatRate: offer.vatRate,
        vat: contractLib.eur(a.vat),
        total: contractLib.eur(a.total),
        cents: { perVideo: a.perVideo, base: a.base, vat: a.vat, total: a.total }
      },
      paymentTerms: offer.advance,
      paymentStatus: 'pendiente',
      revisions: offer.revisions,
      consents: offer.consents.map((x) => ({ id: x.id, text: x.text, accepted: true })),
      explicitConsent: true,
      contractText: text
    };
    const recordJson = JSON.stringify(record, null, 2);
    const recordSha256 = contractLib.sha256(recordJson);
    const isTest = /^PRUEBA\b/i.test(client.legalName);

    const resend = createResendClient();
    const from = contractSender();
    const pdf = await fs.readFile(path.join(rootDir, offer.pdf));
    const txtName = offer.file.split('/').pop();
    const pdfName = offer.pdf.split('/').pop();
    const summary = contractSummaryLines(record);
    const snapshotFiles = snapshots.map((x) => ({ filename: x.file.split('/').pop(), content: Buffer.from(x.text, 'utf8').toString('base64') }));

    // 6. the record e-mail to 3DNA: without it nothing is accepted
    const internal = await resend.emails.send({
      from,
      to: RESEND_TO,
      reply_to: client.email,
      subject: `${isTest ? '[PRUEBA] ' : ''}Contrato aceptado ${offer.ref} · ${client.legalName} · ${record.price.total}`,
      text: [
        'Registro de aceptación de contrato (conservar este correo).',
        '',
        ...summary,
        '',
        'Consentimientos marcados:',
        ...record.consents.map((x) => `[x] ${x.text}`),
        '',
        `SHA-256 del texto contractual: ${hash}`,
        `SHA-256 del registro (adjunto ${record.recordId}.json): ${recordSha256}`,
        '',
        'Estado del pago: pendiente. Emitir la factura del 100 % por adelantado.'
      ].join('\n'),
      attachments: [
        { filename: `${record.recordId}.json`, content: Buffer.from(recordJson, 'utf8').toString('base64') },
        { filename: pdfName, content: pdf.toString('base64') },
        { filename: txtName, content: Buffer.from(text, 'utf8').toString('base64') },
        ...snapshotFiles
      ]
    });
    if (internal?.error) throw new Error(internal.error.message || 'Resend send failed (record)');

    // 7. the client's confirmation with the accepted offer and the contract
    let clientEmail = true;
    try {
      const sent = await resend.emails.send({
        from,
        to: client.email,
        reply_to: RESEND_TO,
        subject: `${isTest ? '[PRUEBA] ' : ''}Confirmación de contratación · ${offer.title} · ${record.recordId}`,
        text: [
          `Hola, ${client.representative}:`,
          '',
          `Hemos registrado la aceptación de la oferta ${offer.ref} en nombre de ${client.legalName}. Estos son los datos de la contratación:`,
          '',
          ...summary,
          '',
          'El pago es del 100 % por adelantado: te enviaremos la factura con las instrucciones de pago. La producción empieza tras la recepción del pago.',
          '',
          'Los vídeos de demostración preliminares son exclusivamente para evaluación interna y no pueden publicarse sin autorización de 3DNA.ES.',
          '',
          `Adjuntamos el contrato aceptado en PDF (${pdfName}), su texto canónico (${txtName}; SHA-256 ${hash}) y las copias fijas de la propuesta de campaña y de las Condiciones generales que forman parte del contrato.`,
          '',
          '---------------------------------------------',
          'CONDICIONES CONTRACTUALES ACEPTADAS',
          '---------------------------------------------',
          '',
          text,
          '',
          'Un saludo,',
          '3DNA.ES · andrei@3dna.es'
        ].join('\n'),
        attachments: [
          { filename: pdfName, content: pdf.toString('base64') },
          { filename: txtName, content: Buffer.from(text, 'utf8').toString('base64') },
          ...snapshotFiles
        ]
      });
      if (sent?.error) throw new Error(sent.error.message || 'Resend send failed (client)');
    } catch (mailError) {
      clientEmail = false;
      console.error('POST /api/contract: client confirmation not sent', record.recordId, mailError && mailError.message);
    }

    await appendAuditLog({ ip, timestamp: record.acceptedAt, formVersion: `contract ${offer.ref} v${offer.version}`, sent: true });
    return res.json({
      ok: true,
      recordId: record.recordId,
      acceptedAt: record.acceptedAt,
      acceptedAtMadrid: record.acceptedAtMadrid,
      total: record.price.total,
      paymentStatus: record.paymentStatus,
      clientEmail
    });
  } catch (error) {
    console.error('POST /api/contract failed:', error && error.message ? error.message : 'Error');
    return fail(502, 'record');
  }
});

// lets the page check that the backend serves exactly the published version
app.get('/api/contract/:ref', (req, res) => {
  const loaded = contractLib.loadOffer(req.params.ref);
  if (!loaded) return res.status(404).json({ ok: false });
  res.set('Cache-Control', 'no-store');
  return res.json({ ok: loaded.intact, ref: loaded.offer.ref, version: loaded.offer.version, sha256: loaded.hash });
});

// unknown paths: the site's 404 page (noindex), with a real 404 status
app.use((req, res) => { res.status(404).sendFile(path.join(rootDir, '404.html')); });

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`3DNA server running on port ${PORT}`);
});
