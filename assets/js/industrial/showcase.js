/*
 * 3DNA Industrial landing: the plant behind the hero ([data-ind-hero]).
 * A silent, seamless loop mixing the realistic golden-hour flight (process film), technical-drawing x-ray
 * shots of the process networks and the original night fly-through of the 3D model,
 * 1600×900 on larger screens and 960×540 on phones. It loads only when the hero is on screen.
 * With reduced motion the still poster stays and the video is not downloaded.
 * The live 3D model is in the Interactive Factory (/<lang>/industrial/ethanol/).
 */
const el = document.querySelector("[data-ind-hero]");
if (el) {
  const small = matchMedia("(max-width: 900px)").matches;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = () => {
    const v = document.createElement("video");
    v.className = "ind-hero__video";
    v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = !still;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.poster = "/images/industrial/hero-prairie-poster.webp";
    v.preload = still ? "none" : "auto";
    if (!still) v.src = small ? "/images/industrial/hero-mix-540.mp4" : "/images/industrial/hero-mix-900.mp4";
    el.prepend(v);
    el.querySelector("[data-loading]")?.remove();
    el.classList.add("is-ready");
    if (!still) v.play().catch(() => {});
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "200px" });
    io.observe(el);
  } else start();
}
