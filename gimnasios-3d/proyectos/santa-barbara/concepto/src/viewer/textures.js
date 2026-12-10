// Procedural canvas textures — no external image assets (no licensing dependencies).
import * as THREE from 'three';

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
  x.fillText(kind === 'cardio' ? 'RUN THE CITY  ·  GRANADA 5K  ·  ZONE 3  ·  148 BPM' : 'SANTA BÁRBARA URBAN FITNESS CLUB', 40, 80);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
