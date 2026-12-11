// Interior finish themes. Layout C ("variante clara") shares B's plan and equipment but is finished in light tones with
// light oak instead of B's dark industrial palette. The swap is done on the built world's interior materials at
// runtime, so one model serves both: equipment (and any material it uses) is never touched, and the original
// colour / map of every changed material is kept in userData.themeOrig to restore the dark look.
import { getTexture } from './textures.js?v=mxjdit6s';

const LIGHT = {
  ceiling: 0xf1ede6, // warm white ceiling
  wall: 0xf2eee7, // warm white plaster over the concrete texture
  dark: 0xe7e2da, // other dark matt surfaces → light warm grey
  oakPlain: 0xe0c9a4, // untextured wood-coloured parts → light oak
  floor: 0xf3f0ea, // polished base floor
};

function ruleFor(m, o, ctx) {
  const T = getTexture;
  if (m === ctx.ceilingMat) return { color: LIGHT.ceiling, map: null };
  if (m === ctx.colMat) return { color: 0xffffff, map: T('woodLight') };
  if (o.map === T('wood')) return { color: 0xffffff, map: T('woodLight') };
  if (o.map === T('rubber')) return { color: 0xffffff, map: T('rubberLight') };
  if (o.map === T('rubber', true)) return { color: 0xffffff, map: T('rubberLight', true) };
  if (o.map === T('polished')) return { color: 0xffffff, map: T('lightOf', 'polished') };
  if (o.map === T('concrete') || o.map === T('concrete', true)) return { color: 0xffffff, map: T('lightOf', 'concrete') }; // warm white plaster
  for (const [n, a] of [['tile'], ['terrazzo'], ['vinyl'], ['herringbone', false], ['herringbone', true]]) {
    if (o.map === T(n, ...(a === undefined ? [] : [a]))) return { color: 0xffffff, map: T('lightOf', n, a) };
  }
  if (o.map || o.metalness >= 0.5) return null; // other textures (turf, tile, terrazzo…) and metals keep their look
  const r = ((o.color >> 16) & 255) / 255, g = ((o.color >> 8) & 255) / 255, b = (o.color & 255) / 255; // sRGB
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (g > r + 0.04 && g > b) return null; // plants and moss stay green
  if (r > g && g >= b && r - b > 0.08 && l < 0.6) return { color: LIGHT.oakPlain }; // brown → light oak
  if (l < 0.3) return { color: ctx.inFit ? LIGHT.oakPlain : LIGHT.dark }; // dark matt: ceiling slats become light oak
  return null;
}

/** Apply 'light' or 'dark' (original) interior finishes. world = buildWorld() result. */
export function applyInteriorTheme(world, theme) {
  if (!world) return;
  const col = world.matSwap.colMat;
  if (world._theme === theme) { // only the column colour is reset by applyState on every call
    if (theme === 'light') { col.color.setHex(0xffffff); }
    return;
  }
  world._theme = theme;
  const skip = new Set();
  for (const d of Object.values(world.layoutData)) d.equip.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => skip.add(m)); });
  const seen = new Set();
  const handle = (m, inFit) => {
    if (!m || !m.isMeshStandardMaterial || skip.has(m) || seen.has(m)) return;
    seen.add(m);
    const isCol = m === world.matSwap.colMat;
    if (!m.userData.themeOrig) m.userData.themeOrig = { color: m.color.getHex(), map: m.map };
    const o2 = m.userData.themeOrig;
    if (theme === 'light') {
      const r = ruleFor(m, o2, { ceilingMat: world.ceilingMat, colMat: world.matSwap.colMat, inFit });
      if (!r) return;
      m.color.setHex(r.color);
      if ('map' in r && m.map !== r.map) { m.map = r.map; m.needsUpdate = true; }
    } else {
      if (!isCol) m.color.setHex(o2.color); // the column colour is set per mode by applyState
      if (m.map !== o2.map) { m.map = o2.map; m.needsUpdate = true; }
    }
  };
  const visit = (root, inFit) => root.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => handle(m, inFit)); });
  // proposal materials that may be swapped out of the scene in "existing" mode
  [world.matSwap.walls.proposed, world.matSwap.floor.proposed, world.ceilingMat, world.matSwap.colMat].forEach((m) => handle(m, false));
  const G = world.groups;
  for (const k of ['walls', 'partitions', 'features', 'columns', 'ceiling', 'floorBase']) if (G[k]) visit(G[k], false);
  if (G.ceilingFit) visit(G.ceilingFit, true);
  for (const d of Object.values(world.layoutData)) { visit(d.floors, false); visit(d.fit, true); }
}
