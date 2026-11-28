// tool cards: short muted loops play while the card is on screen (still picture with reduced motion)
{
  const vids = document.querySelectorAll("[data-tool-video]");
  if (vids.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver((es) => { for (const e of es) { const v = e.target; if (e.isIntersecting) { if (!v.src) { v.src = v.dataset.toolVideo; v.closest(".ind-tool__img")?.classList.add("has-video"); } v.play().catch(() => {}); } else v.pause(); } }, { rootMargin: "150px" });
    vids.forEach((v) => io.observe(v));
  }
}
// process animations (section 03): fetched only when a card comes near the screen, playing only while visible,
// H.264 MP4 (WebM VP9 where MP4 is not supported); reduced motion keeps the poster until the visitor enlarges a card
{
  const vids = document.querySelectorAll(".ind-pv__v");
  const mp4 = !!document.createElement("video").canPlayType('video/mp4; codecs="avc1.640028"');   // H.264 first (universal), VP9 WebM as fallback
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const src = (v) => (mp4 ? v.dataset.pvMp4 : v.dataset.pvWebm);
  if (vids.length && "IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((es) => { for (const e of es) { const v = e.target; if (e.isIntersecting) { if (!v.src) v.src = src(v); v.play().catch(() => {}); } else if (!v.paused) v.pause(); } }, { rootMargin: "150px 0px", threshold: 0.2 });
    vids.forEach((v) => io.observe(v));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pv-zoom]"); if (!b) return;
    const v = b.parentElement.querySelector("video"); if (!v.src) v.src = src(v);
    v.play().catch(() => {});
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {}); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  });
}
/*
 * 3DNA Industrial landing — interactive investment overview ([data-ind-fin]).
 * The page ships the Base Case pre-rendered (works without JavaScript). Here the visitor can switch the
 * scenario (the factory's presets), move the ethanol and feed wheat prices, and read any year on the chart.
 * Every figure comes from the same model as the dashboard: factories/ethanol.js → finance.compute().
 */
import { kpisHtml, chartHtml, payHtml, scale, CH, M, esc } from "./overview-view.js?v=ov2";

// background: a slow camera orbit around the plant (loops seamlessly), loaded when the band comes near;
// with reduced motion the still render stays
const poster = document.querySelector("[data-twin-poster]");
if (poster && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const go = () => {
    const vid = document.createElement("video");
    vid.className = "ind-twin__bg ind-twin__vid";
    vid.muted = true; vid.loop = true; vid.playsInline = true; vid.autoplay = true;
    vid.setAttribute("muted", ""); vid.setAttribute("playsinline", ""); vid.setAttribute("aria-hidden", "true");
    vid.poster = poster.currentSrc || poster.src;
    vid.src = "/images/industrial/twin-orbit-720.mp4";
    vid.addEventListener("playing", () => vid.classList.add("is-on"), { once: true });
    poster.after(vid);
    vid.play().catch(() => {});
    // pause while off screen
    new IntersectionObserver((e) => { for (const x of e) x.isIntersecting ? vid.play().catch(() => {}) : vid.pause(); }).observe(vid);
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "300px" });
    io.observe(poster);
  }
}

const root = document.querySelector("[data-ind-fin]");
if (root) {
  const o = JSON.parse(root.querySelector("[data-fin-i18n]").textContent);
  const { default: factory } = await import("./factories/ethanol.js?v=ind21");
  const F = factory.finance;
  const defs = Object.fromEntries(F.inputs.map((i) => [i.id, i.def]));
  const inp = (id) => F.inputs.find((i) => i.id === id);
  const SL = ["ethanolPrice", "wheatPrice"];
  let preset = "base", v = {}, touched = false;

  const ctl = root.querySelector("[data-fin-ctl]");
  const presetName = (p) => (o.scenarios && o.scenarios[p.id]) || p.name;
  ctl.innerHTML = `<div class="ind-twin__seg" role="group" aria-label="${esc(o.scenarioLabel)}">${F.presets.map((p) => `<button type="button" data-preset="${p.id}" aria-pressed="${p.id === preset}">${esc(presetName(p))}</button>`).join("")}</div>
    ${SL.map((id) => { const d = inp(id); return `<label class="ind-twin__sl"><span>${esc(o.sliders[id])} <output data-out="${id}"></output></span><input type="range" data-sl="${id}" min="${d.min}" max="${d.max}" step="${d.step}"></label>`; }).join("")}
    <button type="button" class="ind-twin__reset" data-reset hidden>${esc(o.reset)}</button>`;
  ctl.hidden = false;

  const fmtIn = (id, x) => (id === "ethanolPrice" ? "C$" + x.toFixed(2) + "/L" : "C$" + Math.round(x) + "/t");
  const $ = (s) => root.querySelector(s);
  let r;
  function render() {
    const p = F.presets.find((x) => x.id === preset) || { v: {} };
    const vals = { ...defs, ...p.v, ...v };
    r = F.compute(vals);
    $("[data-fin-kpis]").innerHTML = kpisHtml(r, o);
    $("[data-fin-chart]").innerHTML = chartHtml(r, o);
    $("[data-fin-pay]").innerHTML = payHtml(r, o);
    $("[data-fin-name]").textContent = presetName(p) + (touched ? " · " + o.adjusted : "");
    for (const b of ctl.querySelectorAll("[data-preset]")) b.setAttribute("aria-pressed", String(b.dataset.preset === preset));
    for (const id of SL) { const el = ctl.querySelector(`[data-sl="${id}"]`); el.value = vals[id]; ctl.querySelector(`[data-out="${id}"]`).textContent = fmtIn(id, vals[id]); }
    ctl.querySelector("[data-reset]").hidden = !touched && preset === "base";
    hookChart();
  }

  ctl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-preset]");
    if (b) { preset = b.dataset.preset; v = {}; touched = false; render(); return; }
    if (e.target.closest("[data-reset]")) { preset = "base"; v = {}; touched = false; render(); }
  });
  ctl.addEventListener("input", (e) => {
    const s = e.target.closest("[data-sl]"); if (!s) return;
    v[s.dataset.sl] = +s.value; touched = true; render();
  });

  // chart read-out: the year under the pointer (mouse or touch)
  function hookChart() {
    const svg = $(".ind-twin__chart"), hov = svg.querySelector(".hov"), sc = scale(r), c = r.cumulative;
    const show = (ev) => {
      const b = svg.getBoundingClientRect(), x = ((ev.clientX - b.left) / b.width) * CH.W;
      const i = Math.max(0, Math.min(sc.n, Math.round(((x - CH.L) / (CH.W - CH.L - CH.R)) * sc.n)));
      const X = sc.X(i), Y = sc.Y(c[i]);
      hov.removeAttribute("hidden");
      hov.querySelector(".hov__l").setAttribute("x1", X); hov.querySelector(".hov__l").setAttribute("x2", X);
      const d = hov.querySelector(".hov__d"); d.setAttribute("cx", X); d.setAttribute("cy", Y); d.setAttribute("class", "hov__d" + (c[i] < 0 ? " neg" : ""));
      const tx = Math.min(Math.max(X, CH.L + 56), CH.W - CH.R - 56), ty = Math.max(Y, 46);
      hov.querySelector(".hov__t").setAttribute("transform", `translate(${tx},${ty})`);
      hov.querySelector(".hov__y").textContent = `${o.year} ${i}`;
      hov.querySelector(".hov__v").textContent = M(c[i]);
      svg.classList.add("is-hover");
    };
    const hide = () => { hov.setAttribute("hidden", ""); svg.classList.remove("is-hover"); };
    svg.addEventListener("pointermove", show);
    svg.addEventListener("pointerdown", show);
    // mouse: hide when the pointer leaves; touch: the read-out stays until the next tap elsewhere
    svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
    hideChart = (e) => { if (!svg.contains(e.target)) hide(); };
  }
  let hideChart = () => {};
  document.addEventListener("pointerdown", (e) => hideChart(e));
  render();
}
