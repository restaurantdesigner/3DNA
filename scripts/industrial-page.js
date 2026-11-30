/*
 * 3DNA Industrial (division) — build-time HTML for:
 *   the landing page  /es/industrial/, /en/industrial/          (templates/industrial.html)
 *   a plant dashboard /es/industrial/etanol/, /en/industrial/ethanol/ (templates/industrial-plant.html)
 * Text: assets/i18n/industrial.json (ES / EN). The 3D engine and the dashboard are client modules in
 * assets/js/industrial/ (loaded only on these pages, through the page's import map).
 */
const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsonForScript = (d) => JSON.stringify(d).replace(/</g, "\\u003c");

const FLAG = "<svg class=\"tw-flag\" viewBox=\"0 0 24 12\" width=\"22\" height=\"11\" role=\"img\" aria-label=\"Canada\"><rect width=\"24\" height=\"12\" fill=\"#fff\"/><rect width=\"6\" height=\"12\" fill=\"#d52b1e\"/><rect x=\"18\" width=\"6\" height=\"12\" fill=\"#d52b1e\"/><path d=\"M12 2.2l.75 1.45 .9-.4-.35 2.1 1.15-1.05.25.75 1.2-.2-.45 1.35.55.3-2.2 1.75.25.85-1.85-.25V10h-.5V8.85l-1.85.25.25-.85-2.2-1.75.55-.3-.45-1.35 1.2.2.25-.75 1.15 1.05-.35-2.1.9.4z\" fill=\"#d52b1e\"/></svg>";
function createIndustrialPage(i18n, { whatsappNumber, plantPath, landingPath, builderPath, configuratorPath, tourPath }) {
  const T = (lang) => i18n[lang] || i18n.en;
  const ARROW = '<span aria-hidden="true">&rarr;</span>';
  const SHARE_ICON = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"5\" r=\"3\" fill=\"currentColor\"/><circle cx=\"6\" cy=\"12\" r=\"3\" fill=\"currentColor\"/><circle cx=\"18\" cy=\"19\" r=\"3\" fill=\"currentColor\"/><path d=\"M8.6 10.5l6.8-4M8.6 13.5l6.8 4\" stroke=\"currentColor\" stroke-width=\"2\" fill=\"none\"/></svg>";
  // quick-share button: native share sheet on phones (with the tool's share card), share panel elsewhere
  const shareAny = ({ title, text, url, img, cls = "shr-btn", label, track, icon }) => `<button type="button" class="${cls}" data-share data-share-title="${esc(title)}" data-share-text="${esc(text)}" data-share-url="${url}" data-share-img="${img}" data-track="industrial_share_clicked" data-track-location="${track}" aria-label="${esc(label)}" title="${esc(label)}">${SHARE_ICON}</button>`;
  const shareBtn = (lang, id, cls = "shr-btn", label) => { const k = T(lang).tools, x = k.items.find((i) => i.id === id), lbl = label || `${k.shareLabel}: ${x.name}`; const url = { twin: plantPath(lang), builder: builderPath && builderPath(lang), configurator: configuratorPath && configuratorPath(lang) }[id];
    return `<button type="button" class="${cls}" data-share data-share-title="${esc(x.share.title)}" data-share-text="${esc(x.share.text)}" data-share-url="${url}" data-share-img="/images/industrial/share-${id}.jpg" data-track="industrial_share_clicked" data-track-location="${id}" aria-label="${esc(lbl)}" title="${esc(lbl)}">${SHARE_ICON}</button>`; };

  function heroHtml(lang) {
    const t = T(lang), h = t.hero;
    return `  <section class="sector-hero ind-hero" aria-labelledby="ind-title">
    <div class="ind-hero__stage" data-ind-hero data-lang="${lang}" aria-label="${esc(h.hint)}"><p class="ind-hero__loading" data-loading>${esc(h.loading)}</p></div>
    <div class="ind-hero__shade" aria-hidden="true"></div>
    <div class="ind-hero__copy">
      <p class="ind-hero__label">${esc(h.label)}</p>
      <h1 class="ind-hero__title" id="ind-title"><span>${esc(h.title[0])}</span> <em>${esc(h.title[1])}</em></h1>
      <p class="ind-hero__sub">${esc(h.sub)}</p>
      <p class="ind-hero__ctas"><a class="ind-btn ind-btn--light" href="${plantPath(lang)}" data-track="industrial_factory_clicked" data-track-location="hero">${esc(h.cta)} ${ARROW}</a><button type="button" class="ind-btn ind-btn--ghost open-panel" data-track="start_project_clicked" data-track-location="industrial_hero">${esc(h.cta2)}</button></p>
      ${builderPath ? `<p class="ind-hero__build"><a class="ind-btn ind-btn--build" href="${builderPath(lang)}" data-track="factory_builder_clicked" data-track-location="hero">${esc(h.cta3)} ${ARROW}</a>${configuratorPath ? `<a class="ind-btn ind-btn--ghost" href="${configuratorPath(lang)}" data-track="plant_configurator_clicked" data-track-location="hero">${esc(h.cta4)}</a>` : ""}</p>` : ""}
      <p class="ind-hero__hint">${esc(h.hint)}</p>
    </div>
  </section>`;
  }

  // Base Case pre-rendered at build time by the same model and view module the browser uses (never hardcoded)
  const fin = (o) => {
    const { execFileSync } = require("child_process");
    return JSON.parse(execFileSync(process.execPath, ["--no-warnings", require("path").join(__dirname, "industrial-finance.mjs"), JSON.stringify(o)], { encoding: "utf8" }));
  };
  function twinBand(lang, s) {
    const o = s.overview, r = fin(o);
    return `<section class="ind-twin" aria-label="${esc(o.title)}">
  <img class="ind-twin__bg" data-twin-poster src="/images/industrial/twin-backdrop-1920.webp" srcset="/images/industrial/twin-backdrop-960.webp 960w, /images/industrial/twin-backdrop-1920.webp 1920w" sizes="100vw" width="1920" height="1080" alt="${esc(o.backdropAlt)}" loading="lazy" decoding="async">
  <div class="ind-twin__shade" aria-hidden="true"></div>
  <div class="ind-twin__in">
    <ol class="ind-twin__cards">${s.items.map(([a, b], i) => `<li data-reveal><span class="ind-twin__n">0${i + 1}</span><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join("")}</ol>
    <div class="ind-twin__gap" aria-hidden="true"></div>
    <div class="ind-twin__wrap" data-ind-fin data-reveal>
      <script type="application/json" data-fin-i18n>${JSON.stringify(o).replace(/</g, "\\u003c")}</script>
      <div class="ind-twin__ctl" data-fin-ctl hidden></div>
      <div class="ind-twin__fin">
        <div class="ind-twin__panel">
          <p class="ind-twin__h"><b data-fin-name>${esc(r.scenario)}</b> · ${esc(o.title)}</p>
          <dl class="ind-twin__kpis" data-fin-kpis>${r.kpis}</dl>
        </div>
        <div class="ind-twin__panel">
          <p class="ind-twin__h"><b>${esc(o.chartTitle)}</b> (${esc(o.chartYears)})</p>
          <div data-fin-chart>${r.chart}</div>
        </div>
        <div class="ind-twin__panel ind-twin__pay" data-fin-pay>${r.pay}</div>
      </div>
    </div>
    <p class="ind-twin__foot"><span>${esc(o.note)}</span><a class="ind-btn ind-btn--light" href="${plantPath(lang)}" data-track="industrial_factory_clicked" data-track-location="investment_overview">${esc(o.cta)} ${ARROW}</a></p>
  </div>
</section>`;
  }

  // landing: the three interactive tools, each with a screenshot, what it is and what it shows
  function toolsHtml(lang) {
    const k = T(lang).tools;
    const href = { twin: plantPath(lang), builder: builderPath ? builderPath(lang) : "", configurator: configuratorPath ? configuratorPath(lang) : "" };
    return `<section class="ab-sec ind-tools" id="tools" aria-labelledby="ind-tools-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal><p class="ab-label">${esc(k.label)}</p><h2 class="ab-h2" id="ind-tools-t">${esc(k.title)}</h2><p class="ab-p">${esc(k.lead)}</p></div>
    <ul class="ind-tools__grid">${k.items.filter((x) => href[x.id]).map((x) => `<li class="ind-tool" data-reveal>
      <a class="ind-tool__img" href="${href[x.id]}" data-track="industrial_tool_clicked" data-track-location="${x.id}" tabindex="-1" aria-hidden="true"><video class="ind-tool__vid" muted loop playsinline preload="none" poster="/images/industrial/tool-${x.id}-960.webp" data-tool-video="/images/industrial/tool-${x.id}.mp4" width="960" height="540" aria-label="${esc(x.alt)}"></video><img src="/images/industrial/tool-${x.id}-960.webp" width="960" height="540" alt="${esc(x.alt)}" loading="lazy" decoding="async"></a>
      <p class="ind-tool__k">${esc(x.kicker)}</p>
      <h3 class="ind-tool__t"><a href="${href[x.id]}">${esc(x.name)}</a></h3>
      <p class="ind-tool__h">${esc(k.whatIs)}</p><p class="ind-tool__p">${esc(x.is)}</p>
      <p class="ind-tool__h">${esc(k.shows)}</p><ul class="ind-tool__l">${x.shows.map((y) => `<li>${esc(y)}</li>`).join("")}</ul>
      <div class="ind-tool__acts"><a class="ind-btn ind-btn--dark" href="${href[x.id]}" data-track="industrial_tool_clicked" data-track-location="${x.id}_cta">${esc(x.cta)} ${ARROW}</a>${shareBtn(lang, x.id)}</div>
    </li>`).join("")}</ul>
    <p class="ind-tools__note">${esc(k.note)}</p>
  </div>
</section>
${energyFilm(lang, k.energyFilm)}`;
  }

  // full-width energy film; a click opens the dashboard straight into the live Energy Flow presentation
  function energyFilm(lang, f) {
    if (!f) return "";
    const go = plantPath(lang) + "?energy=1";
    return `<section class="ind-energy" id="energy-film" aria-labelledby="ind-energy-t">
    ${shareAny({ title: f.title, text: f.share, url: `${landingPath(lang)}#energy-film`, img: "/images/industrial/share-energy.jpg", cls: "ind-film__share ind-energy__share", label: f.shareLabel, track: "energy_film", icon: true })}
    <a class="ind-energy__frame" href="${go}" data-track="industrial_energy_film_clicked" data-track-location="landing_film" aria-label="${esc(f.cta)}">
      <video class="ind-energy__vid" muted loop playsinline preload="none" poster="/images/industrial/energy-film-poster.webp" data-tool-video="/images/industrial/energy-film-720.mp4" width="1280" height="720" aria-hidden="true"></video>
      <span class="ind-energy__shade" aria-hidden="true"></span>
    </a>
    <div class="ind-energy__copy">
      <p class="ind-energy__k">${esc(f.label)}</p>
      <h2 class="ind-energy__t" id="ind-energy-t">${esc(f.title)}</h2>
      <p class="ind-energy__p">${esc(f.lead)}</p>
      <a class="ind-btn ind-btn--light" href="${go}" data-track="industrial_energy_film_clicked" data-track-location="landing_cta">${esc(f.cta)} ${ARROW}</a>
      <p class="ind-energy__n">${esc(f.note)}</p>
    </div>
  </section>`;
  }

  const UI = {
    en: { closePanel: "Close panel", togglePanel: "Show or hide the panel", eqDetails: "Equipment details", pricesNote: "These are 3DNA digital twin development prices — not factory construction costs.", compare: "Compare", fit: "Fit view", layout: "Facility layout", hint: "Drag to rotate · scroll or pinch to zoom · click equipment for details", disc: "Conceptual engineering estimate · quantities from the 3DNA FactoryBuilder engine" },
    es: { closePanel: "Cerrar panel", togglePanel: "Mostrar u ocultar el panel", eqDetails: "Detalles del equipo", pricesNote: "Son precios de desarrollo del gemelo digital 3DNA, no costes de construcción de la planta.", compare: "Comparar", fit: "Encuadrar", layout: "Distribución de la planta", hint: "Arrastre para girar · rueda o pellizco para acercar · haga clic en un equipo para ver detalles", disc: "Estimación de ingeniería conceptual · cantidades del motor 3DNA FactoryBuilder" },
    ru: { closePanel: "Закрыть панель", togglePanel: "Показать или скрыть панель", eqDetails: "Данные оборудования", pricesNote: "Это цены на разработку цифрового двойника 3DNA, а не стоимость строительства завода.", compare: "Сравнить", fit: "Показать всё", layout: "Компоновка завода", hint: "Перетащите для вращения · колесо или щипок для масштаба · нажмите на оборудование для подробностей", disc: "Концептуальная инженерная оценка · количество оборудования рассчитано движком 3DNA FactoryBuilder" },
    uk: { closePanel: "Закрити панель", togglePanel: "Показати або сховати панель", eqDetails: "Дані обладнання", pricesNote: "Це ціни на розробку цифрового двійника 3DNA, а не вартість будівництва заводу.", compare: "Порівняти", fit: "Показати все", layout: "Компонування заводу", hint: "Перетягніть для обертання · коліщатко або щипок для масштабу · натисніть на обладнання для подробиць", disc: "Концептуальна інженерна оцінка · кількість обладнання розраховано рушієм 3DNA FactoryBuilder" }
  };
  const ui = (lang) => UI[lang] || UI.en;
  // the process tour film (replaces the 48 s fly-through at #film): chapters, a science panel that follows
  // the film, a share icon and direct links to WhatsApp, Telegram and the other networks. Shared links point to
  // the film's own page (/<lang>/industrial/process-tour/) so messengers show its preview card.
  const TOUR_T = [0, 45, 53, 61, 69, 77, 83, 91, 99, 107, 115, 121, 129];
  const SITE = "https://3dna.es";
  const mmss = (x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`;
  function tourShareLinks(lang, v) {
    const url = SITE + tourPath(lang), u = encodeURIComponent(url), tx = encodeURIComponent(v.shareText + " " + url);
    const L = [["WhatsApp", `https://wa.me/?text=${tx}`], ["Telegram", `https://t.me/share/url?url=${u}&text=${encodeURIComponent(v.shareText)}`],
      ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`], ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
      ["X", `https://twitter.com/intent/tweet?text=${encodeURIComponent(v.shareText)}&url=${u}`], ["E-mail", `mailto:?subject=${encodeURIComponent(v.shareTitle)}&body=${tx}`]];
    return `<div class="ind-tour__share"><p class="ind-tour__sk">${esc(v.shareK)}</p><div class="ind-tour__sl">${L.map(([n, h]) => `<a class="ind-tour__sb${n === "WhatsApp" ? " ind-tour__sb--wa" : ""}" href="${esc(h)}" target="_blank" rel="noopener" data-track="industrial_share_clicked" data-track-location="tour_${n.toLowerCase()}">${n}</a>`).join("")}<button type="button" class="ind-tour__sb" data-tour-copy="${esc(url)}" data-copied="${esc(v.copied)}">${esc(v.copy)}</button></div></div>`;
  }
  function tourFilm(lang, page = false) {
    const v = T(lang).tour, steps = T(lang).process.steps; if (!v) return "";
    const names = [v.intro, ...steps];
    return `<figure class="ab-wrap ind-film ind-tour" id="film" ${page ? "" : "data-reveal "}data-tour>
    <div class="ind-film__frame">${shareAny({ title: v.shareTitle, text: v.shareText, url: tourPath(lang), img: `/images/industrial/share-process-tour-${lang}.jpg`, cls: "ind-film__share", label: v.shareLabel, track: "film", icon: true })}
      <video class="ind-film__v" controls playsinline preload="none" poster="/images/industrial/process-tour-poster.webp" width="1920" height="1080" aria-label="${esc(v.videoLabel)}" data-tour-v>
        <source src="/images/industrial/process-tour-1080.mp4" type="video/mp4" media="(min-width: 1000px)">
        <source src="/images/industrial/process-tour-720.mp4" type="video/mp4">
      </video>
    </div>
    <figcaption class="ind-film__cap"><span class="ind-tour__k">${esc(v.label)}</span><${page ? "h1" : "b"} class="ind-tour__t">${esc(v.titleParts[0])} <em>${esc(v.titleParts[1])}</em></${page ? "h1" : "b"}><span class="ind-tour__m">${esc(v.sub)} · ${esc(v.meta)}</span><br>${esc(v.lead)}</figcaption>
    <div class="ind-tour__body">
      <div class="ind-tour__chw"><p class="ind-tour__sk">${esc(v.chapters)}</p><ol class="ind-tour__ch">${names.map((n, i) => `<li><button type="button" data-tour-at="${TOUR_T[i]}" data-i="${i}"${i === 0 ? ' aria-current="true"' : ""}><span class="ind-tour__tm">${mmss(TOUR_T[i])}</span><span class="ind-tour__nm">${i ? `<i>${String(i).padStart(2, "0")}</i> ` : ""}${esc(n)}</span></button></li>`).join("")}</ol></div>
      <aside class="ind-tour__sci" aria-live="polite"><p class="ind-tour__sk">${esc(v.scienceK)}</p><p class="ind-tour__st" data-tour-st>${esc(names[0])}</p><p class="ind-tour__sp" data-tour-sp>${esc(v.science[0])}</p><p class="ind-tour__sn">${esc(v.scienceNote)}</p>
        <script type="application/json" data-tour-data>${jsonForScript({ names, science: v.science })}</script></aside>
    </div>
    ${tourShareLinks(lang, v)}
  </figure>`;
  }
  function tourPageHtml(lang) {
    const v = T(lang).tour;
    return `<section class="ab-sec ind-tourpage" aria-label="${esc(v.title)}">
  ${tourFilm(lang, true)}
  <div class="ab-wrap ind-tourpage__links"><a class="ind-btn" href="${plantPath(lang)}" data-track="industrial_tour_page_cta" data-track-location="twin">${esc(v.more)} ${ARROW}</a><a class="ind-tourpage__back" href="${landingPath(lang)}">← ${esc(v.back)}</a></div>
</section>`;
  }
  const PROCESS_FILMS = ["grain", "milling", "cooking", "fermentation", "distillation", "sieve", "storage", "coproducts", "utilities", "wastewater", "electrical", "control"];
  function bodyHtml(lang) {
    const t = T(lang), out = [toolsHtml(lang)];
    const head = (n, label, title, id) => `<p class="ab-label"><span class="ab-num">${n}</span> ${esc(label)}</p>\n      <h2 class="ab-h2" id="${id}">${esc(title)}</h2>`;
    const s = t.service;
    out.push(`<section class="ab-sec ind-service" aria-labelledby="ind-service-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>${head("02", s.label, s.title, "ind-service-t")}<p class="ab-p ab-p--strong">${esc(s.lead)}</p></div>
  </div>
</section>
${twinBand(lang, s)}`);
    const p = t.process;
    out.push(`<section class="ab-sec ind-process" aria-labelledby="ind-process-t">
  <div class="ab-wrap ab-grid">
    <div class="ab-side ab-sticky" data-reveal>${head("03", p.label, p.title, "ind-process-t")}<p class="ab-p">${esc(p.lead)}</p></div>
    <div class="ind-pv">
      <ol class="ind-pv__grid">${p.steps.map((x, i) => { const n = String(i + 1).padStart(2, "0"), k = PROCESS_FILMS[i]; return `<li class="ind-pv__card" data-reveal>
        <div class="ind-pv__media"><video class="ind-pv__v" muted loop playsinline preload="none" poster="/images/industrial/process/${n}-${k}.webp" data-pv-webm="/images/industrial/process/${n}-${k}.webm" data-pv-mp4="/images/industrial/process/${n}-${k}.mp4" width="960" height="540" aria-label="${esc(x)} — animation"></video>
          <button type="button" class="ind-pv__zoom" data-pv-zoom aria-label="${esc(p.enlarge)}: ${esc(x)}" title="${esc(p.enlarge)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>
        <p class="ind-pv__t"><span class="ind-pv__n">${n}</span>${esc(x)}</p>
        <p class="ind-pv__d">${esc((p.desc || [])[i] || "")}</p>
      </li>`; }).join("")}</ol>
      <p class="ind-pv__note">${esc(p.cardsNote || "")}</p>
    </div>
  </div>
  ${tourFilm(lang)}
</section>`);
    const e = t.equipment, f = t.finance;
    out.push(`<section class="ab-sec ind-duo" aria-labelledby="ind-equipment-t">
  <div class="ab-wrap ind-duo__grid">
    <div data-reveal>${head("04", e.label, e.title, "ind-equipment-t")}<p class="ab-p">${esc(e.lead)}</p></div>
    <div data-reveal>${head("05", f.label, f.title, "ind-finance-t")}<p class="ab-p">${esc(f.lead)}</p></div>
  </div>
</section>`);
    const a = t.audiences;
    out.push(`<section class="ab-sec ind-aud" aria-labelledby="ind-aud-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>${head("06", a.label, a.title, "ind-aud-t")}</div>
    <ul class="ind-aud__grid">${a.items.map(([x, y]) => `<li data-reveal><h3>${esc(x)}</h3><p>${esc(y)}</p></li>`).join("")}</ul>
  </div>
</section>`);
    const sh = t.showcase;
    out.push(`<section class="ind-showfs" id="demo" aria-labelledby="ind-show-t">
  <img class="ind-showfs__img" src="/images/industrial/case-render-1672.webp" srcset="/images/industrial/case-render-900.webp 900w, /images/industrial/case-render-1672.webp 1672w" sizes="100vw" width="1672" height="941" alt="${esc(sh.imageAlt)}" loading="lazy" decoding="async">
  <div class="ind-showfs__shade" aria-hidden="true"></div>
  <div class="ind-showfs__in">
    <p class="ind-showfs__label" data-reveal><span class="ab-num">07</span> ${esc(sh.label)}</p>
    <div class="ind-showfs__copy" data-reveal>
      <p class="ind-showfs__loc">${FLAG}<span>${esc(sh.location)}</span></p>
      <h2 class="ind-showfs__title" id="ind-show-t">${esc(sh.title)}</h2>
      <p class="ind-showfs__text">${esc(sh.text)}</p>
      <ul class="ind-showfs__facts">${sh.facts.map(([n, l]) => `<li><b>${esc(n === "{capex}" ? fin(t.service.overview).capex : n)}</b><span>${esc(l)}</span></li>`).join("")}</ul>
      <p class="ind-showfs__ctas"><a class="ind-btn ind-btn--light" href="${plantPath(lang)}" data-track="industrial_factory_clicked" data-track-location="showcase">${esc(sh.cta)} ${ARROW}</a>${shareBtn(lang, "twin", "shr-btn ind-showfs__share")}</p>
      <p class="ind-showfs__disc">${esc(sh.disclosure)}</p>
    </div>
  </div>
</section>`);
    const c = t.cta;
    const wa = `https://wa.me/${whatsappNumber(lang)}?text=${encodeURIComponent(c.whatsappText)}`;
    out.push(`<section class="ab-sec ab-personal ind-cta" aria-labelledby="ind-cta-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>${head("08", c.label, c.title, "ind-cta-t")}<p class="ab-p">${esc(c.text)}</p>
      <div class="ab-cta"><button type="button" class="ab-cta__btn open-panel" data-track="start_project_clicked" data-track-location="industrial_cta">${esc(c.button)} ${ARROW}</button><a class="ab-cta__wa" href="${esc(wa)}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_clicked" data-track-location="industrial_cta">${esc(c.whatsapp)}</a></div>
    </div>
  </div>
</section>`);
    return out.join("\n\n");
  }

  // the plant dashboard (full-screen app; the factory module and its UI text are read by assets/js/industrial/dashboard.js)
  function plantHtml(lang, factoryId, nameText) {
    const t = T(lang).twin;
    return `<div class="tw left-open right-open" data-twin data-factory="${factoryId}" data-lang="${lang}">
  <header class="tw__top">
    <a class="tw__brand" href="${landingPath(lang)}"><img class="x-logo" src="/img/logo-3dna.webp" alt="3DNA.ES" width="960" height="147" decoding="async"> Industrial <span>Digital Twin</span></a>
    <div class="tw__title"><h1>${esc(nameText)}</h1><span class="tw__loc">${FLAG}${esc(t.location)}</span><span class="tw__badge">${esc(t.badge)}</span></div>
    <div class="tw__views" role="group" aria-label="${esc(t.viewsLabel)}">
      <button type="button" data-view="realistic" aria-pressed="true">${esc(t.views.realistic)}</button>
      <button type="button" data-view="process" aria-pressed="false">${esc(t.views.process)}</button>
      <button type="button" data-view="xray" aria-pressed="false">${esc(t.views.xray)}</button>
      <button type="button" data-view="thermal" aria-pressed="false">${esc(t.views.thermal)}</button>
      <button type="button" data-view="blueprint" aria-pressed="false">${esc(t.views.blueprint)}</button>
      <button type="button" data-view="night" aria-pressed="false">${esc(t.views.night)}</button>
    </div>
    <div class="tw__tools">
      <button type="button" class="tw__icon" data-theme-toggle aria-pressed="false" title="${esc(t.themeLight)}" aria-label="${esc(t.themeLight)}"><svg class="tw__sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><svg class="tw__moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
      <button type="button" class="tw__icon" data-home title="${esc(t.homeView)}" aria-label="${esc(t.homeView)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
      <button type="button" class="tw__icon" data-fullscreen aria-pressed="false" title="${esc(t.fullscreen)}" aria-label="${esc(t.fullscreen)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    </div>
  </header>
  <div class="tw__body">
    <aside class="tw__panel tw__left" aria-label="${esc(t.panels.left)}">
      <div data-tabs>
        <div class="tw__tabs" role="tablist"><button type="button" role="tab" data-tab="project" aria-selected="true">${esc(t.tabs.project)}</button><button type="button" role="tab" data-tab="equipment" aria-selected="false">${esc(t.tabs.equipment)}</button><button type="button" role="tab" data-tab="process" aria-selected="false">${esc(t.tabs.process)}</button></div>
        <div class="tw__pane tw-proj" data-pane="project" data-project></div>
        <div class="tw__pane" data-pane="equipment" hidden><input type="search" class="tw-search" data-search placeholder="${esc(t.search)}" aria-label="${esc(t.search)}"><div data-equipment></div></div>
        <div class="tw__pane" data-pane="process" hidden><ol class="tw-steps" data-steps></ol><p class="tw-k">${esc(t.streams)}</p><p class="tw-hint">${esc(t.streamsHint)}</p><div class="tw-streams" data-streams></div></div>
      </div>
    </aside>
    <button type="button" class="tw__toggle tw__toggle--left" data-toggle="left" aria-label="${esc(t.panels.left)}"><span>${esc(t.panels.left)}</span></button>
    <div class="tw__stage" data-stage>
      <p class="tw__loading" data-loading>${esc(t.loading)}</p>
      <div class="tw-nets" data-networks></div>
      <div class="tw__strip" data-strip></div>
    </div>
    <button type="button" class="tw__toggle tw__toggle--right" data-toggle="right" aria-label="${esc(t.panels.right)}"><span>${esc(t.panels.right)}</span></button>
    <aside class="tw__panel tw__right" aria-label="${esc(t.panels.right)}">
      <div data-tabs>
        <div class="tw__tabs" role="tablist"><button type="button" role="tab" data-tab="detail" aria-selected="true">${esc(t.tabs.detail)}</button><button type="button" role="tab" data-tab="invest" aria-selected="false">${esc(t.tabs.invest)}</button><button type="button" role="tab" data-tab="prod" aria-selected="false">${esc(t.tabs.prod)}</button><button type="button" role="tab" data-tab="sources" aria-selected="false">${esc(t.tabs.sources)}</button></div>
        <div class="tw__pane" data-pane="detail"><div data-detail></div></div>
        <div class="tw__pane" data-pane="invest" hidden><div class="tw-kpis" data-kpis></div><div class="tw-inputs" data-inputs></div><p class="tw-k">${esc(t.capexTitle)}</p><ul class="tw-bars" data-capex></ul><p class="tw-k">${esc(t.opexTitle)}</p><div class="tw-opex" data-opex></div><p class="tw-note">${esc(t.financeNote)}</p></div>
        <div class="tw__pane" data-pane="prod" hidden><div class="tw-kpis" data-prod></div><p class="tw-k">${esc(t.monthlyTitle)}</p><ul class="tw-months" data-monthly></ul><p class="tw-note">${esc(t.financeNote)}</p></div>
        <div class="tw__pane" data-pane="sources" hidden><div data-sources></div></div>
      </div>
    </aside>
  </div>
  <div class="tw-modal" data-pricing-modal data-wa="${esc(whatsappNumber(lang))}" hidden>
    <div class="tw-modal__backdrop" data-pricing-close></div>
    <div class="tw-modal__box" role="dialog" aria-modal="true" aria-labelledby="tw-pricing-t">
      <button type="button" class="tw-modal__x" data-pricing-close aria-label="${esc(t.pricing.close)}">×</button>
      <h2 class="tw-modal__t" id="tw-pricing-t">${esc(t.pricing.title)}</h2>
      <p class="tw-modal__intro">${esc(t.pricing.intro)}</p>
      <div class="tw-pkgs" role="radiogroup" aria-labelledby="tw-pricing-t">
        ${t.pricing.packages.map((k) => `<label class="tw-pkg${k.recommended ? " is-rec is-on" : ""}"><input type="radio" name="tw-package" value="${k.id}"${k.recommended ? " checked" : ""} data-name="${esc(k.name)}" data-range="${esc(k.range)}">
          <span class="tw-pkg__top"><span class="tw-pkg__name">${esc(k.name)}</span>${k.recommended ? `<span class="tw-pkg__rec">${esc(t.pricing.recommended)}</span>` : ""}<span class="tw-pkg__check" aria-hidden="true"></span></span>
          <span class="tw-pkg__range">${esc(k.range)}</span>
          <span class="tw-pkg__text">${esc(k.text)}</span></label>`).join("")}
      </div>
      <a class="tw-modal__cta" data-pricing-cta href="https://wa.me/${esc(whatsappNumber(lang))}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_clicked" data-track-location="industrial_pricing">${esc(t.pricing.cta)}</a>
      <p class="tw-modal__note">${esc(t.pricing.disclaimer)}</p>
    </div>
  </div>
  <script type="application/json" data-twin-ui>${jsonForScript(t)}</script>
</div>`;
  }

  // 3DNA FactoryBuilder (/en/industrial/factory-builder/): app shell; the module builds everything else in the browser
  function builderHtml(lang) {
    const b = T(lang).builder, p = T(lang).twin.pricing;
    return `<div class="fb side-open" data-fb data-wa="${esc(whatsappNumber(lang))}">
  <header class="fb__top">
    <a class="fb__brand" href="${landingPath(lang)}" title="${esc(b.back)}"><img class="x-logo" src="/img/logo-3dna.webp" alt="3DNA.ES" width="960" height="147" decoding="async"> FactoryBuilder</a>
    <nav class="fb__nav" data-nav aria-label="FactoryBuilder"></nav>
    <div class="fb__ctas">${shareBtn(lang, "builder", "fb-btn fb-share")}<button type="button" class="fb-btn fb-btn--ghost" data-cta-twin>${esc(b.ctaTwin)}</button></div>
  </header>
  <div class="fb__body">
    <aside class="fb__side" data-side aria-label="FactoryBuilder panel"><button type="button" class="fb-x fb__sidex" data-side-close aria-label="${esc(ui(lang).closePanel)}">×</button><div data-panel></div></aside>
    <section class="fb__stage" aria-label="Generated factory in 3D">
      <div class="fb__canvas" data-canvas></div>
      <div class="fb__hero" data-hero><p class="fb__tag">${esc(b.tagline)}</p><h1>${esc(b.name)}</h1><p class="fb__head">${esc(b.headline)}</p><p class="fb__sub">${esc(b.sub)}</p></div>
      <button type="button" class="fb__toggle" data-side-toggle aria-label="${esc(ui(lang).togglePanel)}"><span></span></button>
      <div class="fb__strip" data-strip></div>
      <div class="fb__prog" data-progress hidden aria-live="polite"></div>
      <noscript><p class="fb__noscript">${esc(b.noscript)}</p></noscript>
    </section>
    <aside class="fb__detail" data-detail aria-label="${esc(ui(lang).eqDetails)}"></aside>
  </div>
  <div class="fb-modal" data-pricing-modal hidden><div class="fb-modal__bg" data-pricing-close></div><div class="fb-modal__box" role="dialog" aria-modal="true" aria-labelledby="fb-pricing-t">
    <button type="button" class="fb-x" data-pricing-close aria-label="${esc(p.close)}">×</button>
    <h2 id="fb-pricing-t">${esc(b.ctaTwin)}</h2><p>${esc(p.intro)} ${esc(ui(lang).pricesNote)}</p>
    <div class="fb-pkgs" data-pkgs></div><p class="fb-small">${esc(p.disclaimer)}</p>
    <button type="button" class="fb-btn fb-btn--main" data-pricing-send>${esc(p.cta)} · WhatsApp</button></div></div>
  <script type="application/json" data-fb-ui>${jsonForScript({ pricing: p })}</script>
</div>`;
  }
  // 3DNA Plant Configurator (/en/industrial/plant-configurator/): simplified scale view; the module draws the plant
  function configuratorHtml(lang) {
    const c = T(lang).configurator;
    return `<div class="pc" data-pc>
  <header class="pc__head">
    <p class="pc__brand"><a href="${landingPath(lang)}"><img class="x-logo" src="/img/logo-3dna.webp" alt="3DNA.ES" width="960" height="147" decoding="async"> Industrial</a><span>${esc(c.brand)}</span></p>
    <h1 class="pc__q">${esc(c.question)}</h1>
    <div class="pc__tools">${shareBtn(lang, "configurator", "pc-share")}<button type="button" data-pc-compare aria-pressed="false">${esc(ui(lang).compare)}</button><button type="button" data-pc-fit>${esc(ui(lang).fit)}</button></div>
    <div class="pc__ctl">
      <div class="pc__row"><span class="pc__tagab">A</span><label class="pc__val"><span data-pc-value></span><small>per year</small></label><div class="pc__track"><input class="pc__slider" type="range" min="0" max="1000" step="1" data-pc-slider aria-label="Annual ethanol production (plant A)"><div class="pc__presets" data-pc-presets></div></div></div>
      <div class="pc__lay"><p class="pc__layk">${esc(ui(lang).layout)} <small data-pc-layout-hint></small></p><div class="pc__layouts" data-pc-layouts role="group" aria-label="${esc(ui(lang).layout)}"></div></div>
      <div class="pc__row pc__row--b" data-pc-row-b><span class="pc__tagab">B</span><label class="pc__val"><span data-pc-value-b></span><small>per year</small></label><div class="pc__track"><input class="pc__slider" type="range" min="0" max="1000" step="1" data-pc-slider-b aria-label="Annual ethanol production (plant B)"><div class="pc__presets" data-pc-presets-b></div></div></div>
    </div>
  </header>
  <section class="pc__stage" data-pc-stage aria-label="Configured plant in 3D">
    <div class="pc__labels" data-pc-labels></div>
    <p class="pc__hint">${esc(ui(lang).hint)}</p>
    <div class="pc__summary" data-pc-summary></div>
    <p class="pc__disc">${esc(ui(lang).disc)}<span data-pc-disc hidden></span></p>
    <aside class="pc__info" data-pc-info aria-live="polite"></aside>
    <noscript><p>The Plant Configurator needs JavaScript and WebGL.</p></noscript>
  </section>
</div>
<section class="pc-about" aria-labelledby="pc-about-t"><div class="pc-about__in"><h2 id="pc-about-t">${esc(c.about.title)}</h2>${c.about.text.map((p) => `<p>${esc(p)}</p>`).join("")}<p class="pc-about__links"><a href="${plantPath(lang)}">${esc(T(lang).tools.items[0].name)} →</a> <a href="${builderPath(lang)}">${esc(T(lang).tools.items[1].name)} →</a></p></div></section>`;
  }
  return { tourPageHtml, tourMeta: (lang) => ({ title: T(lang).tour.page.metaTitle, description: T(lang).tour.page.metaDescription, ogTitle: T(lang).tour.page.ogTitle, ogImageAlt: T(lang).tour.page.ogImageAlt }), heroHtml, bodyHtml, plantHtml, builderHtml, configuratorHtml, configuratorMeta: (lang) => ({ title: T(lang).configurator.metaTitle, description: T(lang).configurator.metaDescription, ogTitle: T(lang).configurator.ogTitle, ogImageAlt: T(lang).configurator.ogImageAlt }), builderMeta: (lang) => ({ title: T(lang).builder.metaTitle, description: T(lang).builder.metaDescription, ogTitle: T(lang).builder.ogTitle, ogImageAlt: T(lang).builder.ogImageAlt }), meta: (lang) => T(lang).meta, twinMeta: (lang) => ({ title: T(lang).twin.metaTitle, description: T(lang).twin.metaDescription, ogTitle: T(lang).twin.ogTitle, ogImageAlt: T(lang).twin.ogImageAlt }), nav: (lang) => T(lang).nav };
}

module.exports = { createIndustrialPage };
