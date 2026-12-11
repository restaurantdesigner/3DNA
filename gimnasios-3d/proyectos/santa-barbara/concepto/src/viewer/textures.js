// Procedural canvas textures — no external image assets (no licensing dependencies).
import * as THREE from 'three';
import { X_STROKES, X_STROKE } from '../data/brand.js?v=mxjd8yy2';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const cache = new Map();

function canvas(size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d')];
}
function tex(c, repeatMeters = 2, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / repeatMeters, 1 / repeatMeters);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function noise(ctx, size, n, colors, rMin, rMax, alpha = 0.15) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * rnd();
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const r = rMin + rnd() * (rMax - rMin);
    ctx.beginPath(); ctx.arc(rnd() * size, rnd() * size, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const makers = {
  concrete(dark = false) {
    const [c, x] = canvas(512); seed = 11;
    x.fillStyle = dark ? '#4a4a4a' : '#9a9893'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 2600, dark ? ['#3b3b3b', '#585856', '#2f2f2f'] : ['#8a8884', '#a9a7a2', '#7d7b77'], 2, 30, 0.25);
    noise(x, 512, 9000, ['#000', '#fff'], 0.3, 1.2, 0.18);
    // formwork board joints + tie holes (exposed architectural concrete)
    x.strokeStyle = dark ? 'rgba(0,0,0,.35)' : 'rgba(60,60,60,.25)'; x.lineWidth = 1.5;
    for (let y = 0; y < 512; y += 128) { x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); }
    x.fillStyle = dark ? 'rgba(0,0,0,.55)' : 'rgba(40,40,40,.45)';
    for (let i = 64; i < 512; i += 128) for (let j = 64; j < 512; j += 256) { x.beginPath(); x.arc(j, i, 5, 0, 7); x.fill(); }
    return tex(c, 2.4);
  },
  parking() {
    const [c, x] = canvas(512); seed = 3;
    x.fillStyle = '#8f8e8a'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 3000, ['#7f7e7a', '#a19f9a', '#6f6e6a'], 2, 26, 0.3);
    noise(x, 512, 40, ['#3a3836', '#2b2a28'], 15, 60, 0.25); // oil stains
    noise(x, 512, 12000, ['#000', '#fff'], 0.3, 1.1, 0.2);
    return tex(c, 3);
  },
  rubber(heavy = false) {
    const [c, x] = canvas(512); seed = heavy ? 21 : 19;
    x.fillStyle = heavy ? '#141416' : '#1c1d20'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 26000, ['#3d3f44', '#55575c', '#2a2b2e'], 0.6, 1.8, 0.75);
    noise(x, 512, 900, ['#ff7a1a', '#c4561a'], 0.6, 1.6, 0.8);
    x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2;
    if (heavy) for (let i = 0; i <= 512; i += 256) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    return tex(c, heavy ? 2 : 1.6);
  },
  turf() {
    const [c, x] = canvas(512); seed = 5;
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#22341f' : '#1d2d1b'; x.fillRect(0, i * 64, 512, 64); }
    noise(x, 512, 20000, ['#2f4a2b', '#142112', '#3d5a36'], 0.5, 1.4, 0.7);
    x.fillStyle = 'rgba(240,240,230,.85)'; x.fillRect(0, 0, 512, 6); x.fillRect(0, 506, 512, 6);
    return tex(c, 2);
  },
  wood() {
    const [c, x] = canvas(512); seed = 9;
    for (let i = 0; i < 16; i++) {
      const g = 120 + Math.floor(rnd() * 30);
      x.fillStyle = `rgb(${g + 40},${g - 5},${g - 55})`; x.fillRect(0, i * 32, 512, 32);
      x.strokeStyle = 'rgba(40,20,5,.45)'; x.beginPath(); x.moveTo(0, i * 32); x.lineTo(512, i * 32); x.stroke();
      for (let k = 0; k < 30; k++) { x.strokeStyle = `rgba(60,30,10,${0.05 + rnd() * 0.1})`; x.beginPath(); const y = i * 32 + rnd() * 32; x.moveTo(0, y); x.bezierCurveTo(170, y + rnd() * 4 - 2, 340, y + rnd() * 4 - 2, 512, y); x.stroke(); }
      const off = rnd() * 512; x.strokeStyle = 'rgba(30,15,5,.5)'; x.beginPath(); x.moveTo(off, i * 32); x.lineTo(off, i * 32 + 32); x.stroke();
    }
    return tex(c, 2.4);
  },
  woodLight() { // blond / light oak (layout C light interior)
    const [c, x] = canvas(512); seed = 11;
    for (let i = 0; i < 16; i++) {
      const g = 205 + Math.floor(rnd() * 18);
      x.fillStyle = `rgb(${g + 22},${g + 2},${g - 34})`; x.fillRect(0, i * 32, 512, 32);
      x.strokeStyle = 'rgba(120,85,45,.22)'; x.beginPath(); x.moveTo(0, i * 32); x.lineTo(512, i * 32); x.stroke();
      for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(150,105,55,${0.04 + rnd() * 0.08})`; x.beginPath(); const y = i * 32 + rnd() * 32; x.moveTo(0, y); x.bezierCurveTo(170, y + rnd() * 4 - 2, 340, y + rnd() * 4 - 2, 512, y + rnd() * 3 - 1.5); x.stroke(); }
      const off = rnd() * 512; x.strokeStyle = 'rgba(110,75,40,.25)'; x.beginPath(); x.moveTo(off, i * 32); x.lineTo(off, i * 32 + 32); x.stroke();
    }
    return tex(c, 2.4);
  },
  rubberLight(heavy = false) { // light-grey speckled sports rubber (layout C light interior)
    const [c, x] = canvas(512); seed = heavy ? 23 : 17;
    x.fillStyle = heavy ? '#b9b5ae' : '#cfcbc4'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 24000, ['#e2ded8', '#aeaaa3', '#c3bfb8'], 0.6, 1.8, 0.75);
    noise(x, 512, 700, ['#6e6a64', '#d8b48a'], 0.6, 1.6, 0.6);
    x.strokeStyle = 'rgba(80,76,70,.35)'; x.lineWidth = 2;
    if (heavy) for (let i = 0; i <= 512; i += 256) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    return tex(c, heavy ? 2 : 1.6);
  },
  lightOf(name, arg) { // light version of a dark texture (layout C light interior): same pattern, re-levelled around a warm light tone
    const src = getTexture(name, ...(arg === undefined ? [] : [arg])), img = src.image, n = img.width;
    const [c, x] = canvas(n); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, n, n), p = d.data; let sum = 0;
    for (let i = 0; i < p.length; i += 4) sum += 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
    const avg = sum / (p.length / 4), base = [232, 227, 218];
    for (let i = 0; i < p.length; i += 4) {
      const v = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2], k = 1 + (v - avg) / 255 * 0.9;
      for (let ch = 0; ch < 3; ch++) p[i + ch] = Math.max(0, Math.min(255, base[ch] * k + (p[i + ch] - v) * 0.25));
    }
    x.putImageData(d, 0, 0);
    const t = tex(c, 1); t.repeat.copy(src.repeat); t.colorSpace = src.colorSpace; return t;
  },
  terrazzo() {
    const [c, x] = canvas(512); seed = 13;
    x.fillStyle = '#2b2a28'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 2500, ['#6d6a65', '#8c8780', '#45433f', '#c9b08a', '#d48a3a'], 1, 5, 0.9);
    noise(x, 512, 6000, ['#000', '#fff'], 0.3, 1, 0.12);
    return tex(c, 1.5);
  },
  tile() {
    const [c, x] = canvas(512); seed = 15;
    x.fillStyle = '#3a3936'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 1500, ['#45443f', '#34332f'], 3, 30, 0.3);
    x.strokeStyle = '#1f1e1c'; x.lineWidth = 3;
    for (let i = 0; i <= 512; i += 256) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    return tex(c, 1.2);
  },
  polished() {
    const [c, x] = canvas(512); seed = 17;
    x.fillStyle = '#4b4b4a'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 2400, ['#555553', '#424241', '#5e5d5a'], 4, 40, 0.25);
    noise(x, 512, 8000, ['#7a7975', '#2a2a29'], 0.4, 1.3, 0.35);
    return tex(c, 3);
  },
  vinyl() {
    const [c, x] = canvas(256); seed = 23;
    x.fillStyle = '#3d3c3a'; x.fillRect(0, 0, 256, 256);
    noise(x, 256, 3000, ['#46453f', '#353431'], 0.5, 2, 0.5);
    return tex(c, 1);
  },
  asphalt() {
    const [c, x] = canvas(512); seed = 29;
    x.fillStyle = '#2a2b2d'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 30000, ['#3c3d40', '#1d1e20', '#47484b'], 0.5, 1.5, 0.6);
    return tex(c, 3);
  },
  paving() {
    const [c, x] = canvas(512); seed = 31;
    x.fillStyle = '#8a7a6a'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
      const g = 110 + Math.floor(rnd() * 40); x.fillStyle = `rgb(${g + 30},${g + 10},${g - 5})`;
      x.fillRect(j * 128 + (i % 2) * 64 + 2, i * 64 + 2, 124, 60);
    }
    noise(x, 512, 6000, ['#000', '#fff'], 0.3, 1, 0.15);
    return tex(c, 2);
  },
  stone() {
    const [c, x] = canvas(512); seed = 37;
    x.fillStyle = '#b8ab95'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      const g = 160 + Math.floor(rnd() * 40); x.fillStyle = `rgb(${g},${g - 10},${g - 30})`;
      x.fillRect(j * 180 + (i % 2) * 90 - 40, i * 86 + 3, 174, 80);
    }
    noise(x, 512, 5000, ['#000', '#fff'], 0.3, 1.5, 0.15);
    return tex(c, 1.6);
  },
  render() {
    const [c, x] = canvas(256); seed = 41;
    x.fillStyle = '#e9e4da'; x.fillRect(0, 0, 256, 256);
    noise(x, 256, 4000, ['#d8d2c5', '#f4f0e8'], 0.5, 3, 0.4);
    return tex(c, 2);
  },
  // chevron-grooved ramp concrete (site photos): V grooves pointing up the ramp
  herringbone() {
    const [c, x] = canvas(512); seed = 47;
    x.fillStyle = '#5d5e60'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 6000, ['#6e6f71', '#47484a'], 0.6, 2, 0.5);
    x.strokeStyle = '#2a2b2d'; x.lineWidth = 14; x.lineCap = 'square';
    for (let y = -512; y < 1024; y += 64) { x.beginPath(); x.moveTo(-10, y + 256); x.lineTo(256, y); x.lineTo(522, y + 256); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 3;
    for (let y = -512; y < 1024; y += 64) { x.beginPath(); x.moveTo(-10, y + 264); x.lineTo(256, y + 8); x.lineTo(522, y + 264); x.stroke(); }
    return tex(c, 1);
  },
  // grey perforated roller shutter: horizontal slats + a band of holes at the top (site photos)
  shutter() {
    const [c, x] = canvas(256); seed = 53;
    x.fillStyle = '#9a9c9e'; x.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 6) { x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, y, 256, 1.5); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, y + 2, 256, 1); }
    x.fillStyle = '#1a1b1c'; for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.beginPath(); x.arc(8 + i * 16 + j * 8, 10 + j * 8, 2.2, 0, Math.PI * 2); x.fill(); }
    return tex(c, 1);
  },
  grille() {
    const [c, x] = canvas(128);
    x.fillStyle = '#111'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#3b3d40';
    for (let i = 0; i < 128; i += 10) { x.fillRect(i, 0, 3, 128); x.fillRect(0, i, 128, 3); }
    return tex(c, 1);
  },
  // narrow-beam LED uplight grazing a column face: tight hot spot at the foot, beam widening and fading upwards
  scallop() {
    const W = 128, Hh = 512, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'), img = x.createImageData(W, Hh);
    for (let j = 0; j < Hh; j++) { const t = 1 - j / Hh; // t = 0 at the bottom
      for (let i = 0; i < W; i++) { const u = (i / W - 0.5), wdt = 0.07 + 0.22 * Math.pow(t, 0.8);
        let v = Math.exp(-(u * u) / (wdt * wdt)) * Math.pow(Math.max(0, 1 - t), 1.6) * Math.min(1, t * 9);
        v += 0.6 * Math.exp(-((u * u) / 0.004 + ((t - 0.06) * (t - 0.06)) / 0.002)); v = Math.min(1, v);
        const k = (j * W + i) * 4; img.data[k] = 255; img.data[k + 1] = 222; img.data[k + 2] = 190; img.data[k + 3] = Math.round(v * 255); } }
    x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  // beam of a narrow downlight seen in the air: bright under the fitting, fading towards the floor (v=1 top)
  beam() {
    const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 8, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  // light pool of a narrow-angle downlight on the floor: bright core, crisp soft edge
  pool() {
    const S2 = 256, c = document.createElement('canvas'); c.width = c.height = S2; const x = c.getContext('2d');
    const g = x.createRadialGradient(S2 / 2, S2 / 2, 0, S2 / 2, S2 / 2, S2 / 2);
    g.addColorStop(0, 'rgba(255,236,210,1)'); g.addColorStop(0.35, 'rgba(255,226,190,0.75)'); g.addColorStop(0.75, 'rgba(255,214,170,0.25)'); g.addColorStop(1, 'rgba(255,210,160,0)');
    x.fillStyle = g; x.fillRect(0, 0, S2, S2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  /** the curved brand X, white with a soft glow, on transparent — tinted per brand concept via material.color */
  xmark() {
    const S2 = 512, c = document.createElement('canvas'); c.width = c.height = S2; const x = c.getContext('2d');
    const h = S2 * 0.78;
    for (const [lw, a] of [[0.22, 0.08], [0.13, 0.16], [0.075, 0.35]]) { x.globalAlpha = a; drawX(x, S2 / 2, S2 / 2, h, h * lw, '#ffffff'); }
    x.globalAlpha = 1; drawX(x, S2 / 2, S2 / 2, h, h * X_STROKE, '#ffffff');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  },
  leather() {
    const [c, x] = canvas(256); seed = 43;
    x.fillStyle = '#1b1b1d'; x.fillRect(0, 0, 256, 256);
    noise(x, 256, 5000, ['#2a2a2c', '#121213'], 0.5, 2, 0.6);
    return tex(c, 0.5);
  },
};

export function getTexture(name, ...args) {
  const k = name + args.join(',');
  if (!cache.has(k)) cache.set(k, makers[name](...args));
  return cache.get(k);
}

/** Draws the curved brand X (see src/data/brand.js) centred at (cx, cy), height h, line width lw. */
export function drawX(x, cx, cy, h, lw, color) {
  x.save(); x.strokeStyle = color; x.lineWidth = lw; x.lineCap = 'round';
  const P = ([px, py]) => [cx + px * h, cy - py * h];
  for (const [s1, s2] of X_STROKES) {
    x.beginPath(); x.moveTo(...P(s1[0])); x.bezierCurveTo(...P(s1[1]), ...P(s1[2]), ...P(s1[3])); x.bezierCurveTo(...P(s2[1]), ...P(s2[2]), ...P(s2[3])); x.stroke();
  }
  x.restore();
}

/** Brand band texture: the text in white with every standalone "X" drawn as the curved brand X.
 *  White so the material colour can tint it to the active brand concept. */
export function brandTexture(text, { w = 2048, h = 256, bg = '#0d0d0f', px = 150, spacing = 18 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.font = `600 ${px}px Inter, Arial, sans-serif`; x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`;
  const toks = text.split(' '), gap = px * 0.45, xh = px * 0.82, xw = xh * 0.94;
  const wOf = (t) => (t === 'X' ? xw : x.measureText(t).width);
  let total = toks.reduce((sum, t) => sum + wOf(t), 0) + gap * (toks.length - 1);
  let k = Math.min(1, (w * 0.92) / total); x.setTransform(k, 0, 0, k, (w - total * k) / 2, h / 2 * (1 - k));
  x.shadowColor = '#ffffff'; x.shadowBlur = 24; let cx = 0;
  for (const t of toks) {
    if (t === 'X') drawX(x, cx + xw / 2, h / 2, xh, xh * X_STROKE * 1.6, '#ffffff');
    else { x.fillStyle = '#ffffff'; x.fillText(t, cx, h / 2); }
    cx += wOf(t) + gap;
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}

/** Halo-lit (back-lit) cut-metal lettering: `face` = solid letter shapes (alpha), `glow` = the soft light spilling
 *  onto the wall from behind the letters. Both white, tinted by material colour. Curved X used for "X" tokens. */
export function haloTextTextures(text, { w = 4096, h = 256, px = 150, spacing = 30 } = {}) {
  const mk = (blur) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.font = `700 ${px}px Inter, Arial, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'center';
    if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`;
    const draw = () => x.fillText(text, w / 2, h / 2);
    if (blur) { x.fillStyle = '#ffffff'; for (const [b, a] of [[60, 0.5], [30, 0.7], [12, 0.9]]) { x.filter = `blur(${b}px)`; x.globalAlpha = a; draw(); } }
    else { x.fillStyle = '#ffffff'; draw(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  return { face: mk(false), glow: mk(true) };
}

/** Canvas texture with text (typography / signage / screens). */
export function textTexture(text, { w = 1024, h = 256, bg = 'rgba(0,0,0,0)', color = '#ffb000', font = '800 150px Inter, Arial, sans-serif', glow = true, sub = '', subColor = '#ffffff', align = 'center', spacing = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.font = font; x.textAlign = align; x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`;
  if (glow) { x.shadowColor = color; x.shadowBlur = 30; }
  x.fillStyle = color;
  const ax = align === 'center' ? w / 2 : 40;
  x.fillText(text, ax, sub ? h * 0.4 : h / 2);
  if (sub) { x.shadowBlur = 0; x.font = font.replace(/\d+px/, (m) => Math.round(parseInt(m) * 0.32) + 'px').replace('800', '400'); x.fillStyle = subColor; x.fillText(sub, ax, h * 0.8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Animated-looking media wall content (static frame with data viz graphics). */
export function mediaTexture(kind = 'cardio') {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 2048, 0);
  g.addColorStop(0, '#120804'); g.addColorStop(0.5, '#2a1206'); g.addColorStop(1, '#120804');
  x.fillStyle = g; x.fillRect(0, 0, 2048, 256);
  seed = 51;
  for (let i = 0; i < 2048; i += 12) { const hgt = 30 + rnd() * 150; x.fillStyle = `rgba(255,${100 + Math.floor(rnd() * 80)},20,${0.25 + rnd() * 0.4})`; x.fillRect(i, 236 - hgt, 7, hgt); }
  x.font = '800 92px Inter, Arial'; x.fillStyle = '#ffffff'; x.textBaseline = 'middle';
  x.shadowColor = '#ff7a1a'; x.shadowBlur = 25;
  x.fillText(kind === 'cardio' ? 'RUN THE CITY  ·  GRANADA 5K  ·  ZONE 3  ·  148 BPM' : 'MAXI X  ·  SANTA BÁRBARA  ·  GRANADA', 40, 80);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
