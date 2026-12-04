/*
 * Marketing projects: the portfolio grid on the digital marketing page ({{marketing.bodyHtml}}, section
 * "projects") and one presentation page per project (templates/marketing-project.html).
 *
 * Data:  assets/data/marketing-projects.json  (one entry per project; content per language)
 * Text:  assets/i18n/marketing-projects.json  (interface: gallery, status, services, labels)
 * Style: the About / marketing page system (.apage, ab-*) plus mpg-* (grid) and mpp-* (presentation).
 *
 * Only projects with published:true are shown or built. A project lists the languages its presentation
 * exists in (langs); in the other languages the card stays in the grid and opens the English (or first)
 * version with a note. Visuals flagged conceptual carry a visible "3DNA concept visual" label.
 */
const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const SHARE_SVG = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"5\" r=\"3\" fill=\"currentColor\"/><circle cx=\"6\" cy=\"12\" r=\"3\" fill=\"currentColor\"/><circle cx=\"18\" cy=\"19\" r=\"3\" fill=\"currentColor\"/><path d=\"M8.6 10.5l6.8-4M8.6 13.5l6.8 4\" stroke=\"currentColor\" stroke-width=\"2\" fill=\"none\"/></svg>";
// a script URL with the hash of its content, so a new deploy is never served from a stale cache
const jsSrc = (name) => `/assets/js/${name}?v=${require("crypto").createHash("sha1").update(require("fs").readFileSync(require("path").join(__dirname, "..", "assets", "js", name))).digest("hex").slice(0, 8)}`;
const ARROW = '<span aria-hidden="true">&rarr;</span>';

function createMarketingProjects(data, ui, { marketingSlug, whatsappNumber, email }) {
  const projects = data.projects.filter((p) => p.published);
  const byId = (id) => {
    const p = projects.find((x) => x.id === id);
    if (!p) throw new Error(`unknown marketing project "${id}"`);
    return p;
  };
  const U = (lang) => ui[lang] || ui.en;
  const langOf = (p, lang) => (p.langs.includes(lang) ? lang : p.langs.includes("en") ? "en" : p.langs[0]);
  const C = (p, lang) => p.content[langOf(p, lang)];
  const subPath = (lang, id) => `${marketingSlug(lang)}/${byId(id).slug}/`;
  const href = (lang, p) => `/${langOf(p, lang)}/${subPath(langOf(p, lang), p.id)}`;
  const ogImageOf = (p, lang) => { const o = p.og; return typeof o === "string" ? o : (o[langOf(p, lang)] || o.en || Object.values(o)[0]); };
  const nn = (i) => String(i + 1).padStart(2, "0");
  // 1.500 € (es) / 1,500 € (en): grouping always, also for four digits
  const eur = (n, lang) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : ".") + " €";

  // ------------------------------------------------------------------ gallery (marketing page)
  function galleryHtml(lang, num) {
    if (!projects.length) return "";
    const u = U(lang);
    const cards = projects.map((p) => {
      // cardText: the card summary in languages the presentation does not exist in; langNote: per-project note
      const c = { ...C(p, lang), card: { ...C(p, lang).card, ...((p.cardText || {})[lang] || {}) } };
      const noteText = (p.langNote && p.langNote[lang]) || u.gallery.langNote;
      const note = langOf(p, lang) !== lang && noteText ? `<span class="mpg__lang">${esc(noteText)}</span>` : "";
      // featured: the wide card across the grid (dark panel with badge, client logo, name, summary,
      // button; the feature image on the right; a feature video instead covers the whole card)
      if (p.featured && p.feature) {
        const im = p.feature.image, lg = p.feature.logo;
        return `      <li class="mpg__item mpg__item--feature">
        <a class="mpg__feature${im.video ? " mpg__feature--cover" : ""}" href="${href(lang, p)}" data-track="marketing_project_clicked" data-track-location="${esc(p.id)}"${langOf(p, lang) !== lang ? ` hreflang="${langOf(p, lang)}"` : ""}>
          <span class="mpg__fpanel">
            <span class="mpg__fbadge">${esc(u.type[p.type])}</span>
            ${lg ? `<img class="mpg__flogo" src="${lg.src}" width="${lg.width}" height="${lg.height}" loading="lazy" decoding="async" alt="">` : ""}
            <h3 class="mpg__fname">${esc(p.client)}</h3>
            <span class="mpg__fsummary">${esc(c.card.summary)}</span>
            ${note}
            <span class="mpg__fbtn">${esc(u.gallery.viewProposal)} <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          </span>
          <span class="mpg__fmedia">
            <img src="${im.src}" width="${im.width}" height="${im.height}" loading="lazy" decoding="async" alt="${esc(c.card.featureAlt || c.card.alt)}">${im.video ? "\n            " + (im.videoWide ? mvideo(im.videoWide, im.video, im.posterWide || im.src) : mvideo(im.video, null, im.src)) : ""}
            ${im.conceptual ? `<span class="mpg__concept">${esc(u.conceptual)}</span>` : ""}
          </span>
        </a>
      </li>`;
      }
      return `      <li class="mpg__item">
        <a class="mpg__card" href="${href(lang, p)}" data-track="marketing_project_clicked" data-track-location="${esc(p.id)}"${langOf(p, lang) !== lang ? ` hreflang="${langOf(p, lang)}"` : ""}>
          <span class="mpg__media">
            <img src="${p.cover.small}" srcset="${p.cover.small} 800w, ${p.cover.src} 1600w" sizes="(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 420px" width="${p.cover.width}" height="${p.cover.height}" loading="lazy" decoding="async" alt="${esc(c.card.alt)}">
            <span class="mpg__status">${esc(u.status[p.status])}</span>
            ${p.cover.conceptual ? `<span class="mpg__concept">${esc(u.conceptual)}</span>` : ""}
          </span>
          <span class="mpg__body">
            <span class="mpg__meta">${esc(u.industry[p.industry])} · ${esc(u.type[p.type])}</span>
            <h3 class="mpg__name">${esc(p.client)}</h3>
            <span class="mpg__summary">${esc(c.card.summary)}</span>
            <span class="mpg__services" aria-label="${esc(u.gallery.services)}">${p.services.map((s) => `<span>${esc(u.services[s])}</span>`).join("")}</span>
            ${note}
            <span class="mpg__cta">${esc(u.gallery.view)} ${ARROW}</span>
          </span>
        </a>
      </li>`;
    });
    // featured projects: full-screen chapters, edge to edge (outside the centred column);
    // the others: the 3 / 2 / 1-column grid
    const isFeature = (p) => !!(p.featured && p.feature);
    const anyVideo = projects.some((p) => isFeature(p) && p.feature.image.video);
    const features = projects.map((p, i) => (isFeature(p) ? cards[i] : null)).filter(Boolean);
    const grid = projects.map((p, i) => (isFeature(p) ? null : cards[i])).filter(Boolean);
    return `<section class="ab-sec mpg" id="projects" aria-labelledby="mpg-title">
  <div class="ab-wrap">
    <div class="mpg__head" data-reveal>
      <p class="ab-label mpg__label"><span class="ab-num">${num}</span> / ${esc(u.gallery.label)} <i aria-hidden="true"></i></p>
      <h2 class="ab-h2 mpg__title" id="mpg-title">${u.gallery.titleParts ? `${esc(u.gallery.titleParts[0])} <em>${esc(u.gallery.titleParts[1])}</em>` : esc(u.gallery.title)}</h2>
      <p class="ab-p ab-p--strong">${esc(u.gallery.subtitle)}</p>
    </div>
  </div>
${features.length ? `  <ul class="mpg__features">
${features.join("\n")}
  </ul>` : ""}
${grid.length ? `  <div class="ab-wrap">
    <ul class="mpg__grid">
${grid.join("\n")}
    </ul>
  </div>` : ""}
${anyVideo ? MVIDEO_JS : ""}</section>`;
  }

  // silent looping video over its poster image (card media, hero): assets/js/mproject-video.js loads it
  // when it comes near the screen, pauses it off screen and keeps the poster with reduced motion
  function mvideo(src, small, poster, phone) {
    return `<video class="mvideo" data-mvideo="${src}"${small ? ` data-mvideo-small="${small}"` : ""}${phone ? ` data-mvideo-phone="${phone}"` : ""} poster="${poster}" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;"></video>`;
  }
  const MVIDEO_JS = `<script src="${jsSrc("mproject-video.js")}" defer></script>\n`;

  // in-page navigation of the marketing page
  function localNavHtml(lang) {
    const n = U(lang).localNav;
    const ids = (projects.length ? ["projects"] : []).concat(["goals", "strategies", "channels", "method"]);
    return `<nav class="mk-localnav" aria-label="${esc(n.label)}"><div class="ab-wrap">${ids.map((id) => `<a href="#${id}">${esc(n.items[id])}</a>`).join("")}</div></nav>`;
  }

  // ------------------------------------------------------------------ presentation page
  const label = (num, text, id, title) => `<p class="ab-label"><span class="ab-num">${num}</span> ${esc(text)}</p>
      <h2 class="ab-h2" id="${id}">${esc(title)}</h2>`;
  const conceptTag = (u) => `<span class="mpp-concept">${esc(u.conceptual)}</span>`;

  function heroHtml(lang, id) {
    const p = byId(id), c = C(p, lang), u = U(lang), h = c.hero;
    return `  <section class="sector-hero ahero mpphero${p.hero.mobileFull ? " mpphero--full" : ""}" aria-labelledby="mpp-title">
    <picture class="ahero__media">
      <img src="${p.hero.small}" srcset="${p.hero.small} ${p.hero.smallWidth || 960}w, ${p.hero.src} ${p.hero.width}w" sizes="100vw" width="${p.hero.width}" height="${p.hero.height}" fetchpriority="high" decoding="async" alt="${esc(c.hero.alt || c.card.alt)}">${p.hero.video ? "\n      " + mvideo(p.hero.video, p.hero.videoSmall, p.hero.src, p.hero.mobileFull && p.hero.videoPhone) : ""}
    </picture>${p.hero.video ? "\n    " + MVIDEO_JS.trim() : ""}
    <div class="ahero__shade" aria-hidden="true"></div>
    ${p.hero.conceptual ? `<span class="mpp-concept mpp-concept--hero">${esc(u.conceptual)}</span>` : ""}
    <div class="ahero__copy">
      <p class="ahero__label">${esc(h.label)}</p>
      <h1 class="ahero__title" id="mpp-title"><span>${esc(h.title)}</span> <em>${esc(h.subtitle)}</em></h1>
      <p class="ahero__sub">${esc(h.lead)}</p>
      ${h.note ? `<p class="mpp-hero__note">${esc(h.note)}</p>` : ""}
      <p class="mpp-hero__ctas"><a class="mpp-btn mpp-btn--light" href="#${p.layout === "campaign" ? "coste" : "inversion"}">${esc(h.cta)} ${ARROW}</a>${c.share
        // share button (assets/js/industrial/share.js): native share sheet on phones, a panel with WhatsApp & co. elsewhere
        ? `<button type="button" class="mpp-btn mpp-btn--ghost" data-share data-share-title="${esc(c.share.title)}" data-share-text="${esc(c.share.text)}" data-share-url="${href(lang, p)}" data-share-img="${ogImageOf(p, lang)}" data-track="mproject_share_clicked" data-track-location="${esc(p.id)}_hero">${SHARE_SVG} ${esc(c.share.button)}</button>`
        : `<a class="mpp-btn mpp-btn--ghost" href="#contacto">${esc(h.cta2)}</a>`}</p>${c.share ? `
    <script type="module" src="/assets/js/industrial/share.js"></script>` : ""}
    </div>
  </section>`;
  }

  function bodyHtml(lang, id) {
    const p = byId(id), c = C(p, lang), u = U(lang), L = langOf(p, lang);
    const out = [];

    // project facts strip + back link
    out.push(stripHtml(p, u, L));
    if (p.layout === "campaign") return out.concat(campaignHtml(p, c, L)).join("\n\n");
    return bodyFullHtml(p, c, u, L, out);
  }

  function stripHtml(p, u, L) {
    return `<section class="mpp-strip" aria-label="${esc(u.page.by)}">
  <div class="ab-wrap mpp-strip__in">
    <a class="mpp-back" href="/${L}/${marketingSlug(L)}/#projects">&larr; ${esc(u.page.back)}</a>
    <dl class="mpp-strip__dl">
      <div><dt>${esc(u.page.client)}</dt><dd>${esc(p.client)}</dd></div>
      <div><dt>${esc(u.page.industry)}</dt><dd>${esc(u.industry[p.industry])}</dd></div>
      <div><dt>${esc(u.page.status)}</dt><dd>${esc(u.status[p.status])}</dd></div>
      <div><dt>${esc(u.page.website)}</dt><dd><a href="${esc(p.website)}" target="_blank" rel="noopener nofollow">${esc(p.website.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</a></dd></div>
    </dl>
    <div class="mpp-strip__svc">
      <p class="mpp-strip__k" id="mpp-svc-l">${esc(u.page.services)}</p>
      <ul class="mpp-strip__services" aria-labelledby="mpp-svc-l">${p.services.map((s, i) => `<li><span>${String(i + 1).padStart(2, "0")}</span>${esc(u.services[s])}</li>`).join("")}</ul>
    </div>
  </div>
</section>`;
  }

  function bodyFullHtml(p, c, u, L, out) {
    // 02 · the company and its product families (a family visual is a path, or { src, small, width, height })
    const co = c.company, fam = p.visuals.families;
    const famImg = (v) => typeof v === "string"
      ? `<img src="${v}" width="800" height="600" loading="lazy" decoding="async" alt="">`
      : `<img src="${v.small}" srcset="${v.small} 800w, ${v.src} ${v.width}w" sizes="(max-width: 600px) 92vw, (max-width: 1100px) 46vw, 420px" width="${v.width}" height="${v.height}" loading="lazy" decoding="async" alt="">`;
    out.push(`<section class="ab-sec mpp-company" aria-labelledby="mpp-company-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>
      ${label("02", co.label, "mpp-company-t", co.title)}
      <p class="ab-p ab-p--strong">${esc(co.lead)}</p>
    </div>
    <ul class="mpp-facts" data-reveal>${co.facts.map((f) => `<li><span class="mpp-facts__k">${esc(f.k)}</span><span class="mpp-facts__t">${esc(f.t)}</span></li>`).join("")}</ul>
    <h3 class="mpp-h3" data-reveal>${esc(co.familiesTitle)}</h3>
    <ul class="mpp-fams">
${co.families.map((f) => `      <li class="mpp-fam" data-reveal>
        <span class="mpp-fam__media">${famImg(fam[f.id])}${conceptTag(u)}</span>
        <h4 class="mpp-fam__name">${esc(f.name)}</h4>
        <p class="mpp-fam__text">${esc(f.text)}</p>
      </li>`).join("\n")}
    </ul>
    <p class="mpp-small" data-reveal>${esc(co.visualNote)}</p>
    <div class="ab-grid mpp-opp" data-reveal>
      <div class="ab-side"><h3 class="mpp-h3">${esc(co.oppTitle)}</h3></div>
      <ol class="ab-list">${co.opportunities.map((x, i) => `<li><span class="ab-list__n">${nn(i)}</span><span>${esc(x)}</span></li>`).join("")}</ol>
    </div>
  </div>
</section>`);

    // 03 · website redesign: current vs proposed, desktop and mobile
    const w = c.web, v = p.visuals;
    out.push(`<section class="ab-sec mpp-web" aria-labelledby="mpp-web-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>
      ${label("03", w.label, "mpp-web-t", w.title)}
      <p class="ab-p ab-p--strong">${esc(w.lead)}</p>
    </div>
    <div class="mpp-compare">
      <figure class="mpp-shot" data-reveal>
        <figcaption><b>${esc(w.current)}</b><span>${esc(w.currentNote)}</span></figcaption>
        <div class="mpp-browser mpp-browser--muted"><div class="mpp-browser__bar"><i></i><i></i><i></i><span>${esc(p.website.replace(/^https?:\/\//, ""))}</span></div>
          <div class="mpp-browser__view mpp-browser__view--static"><img src="${v.current.src}" width="${v.current.width}" height="${v.current.height}" loading="lazy" decoding="async" alt="${esc(w.current)}"></div></div>
      </figure>
      <figure class="mpp-shot mpp-shot--new" data-reveal>
        <figcaption><b>${esc(w.proposed)}</b><span>${esc(w.proposedNote)}</span></figcaption>
        <div class="mpp-browser"><div class="mpp-browser__bar"><i></i><i></i><i></i><span>${esc(p.website.replace(/^https?:\/\//, ""))}</span></div>
          <div class="mpp-browser__view" tabindex="0" aria-label="${esc(w.proposedNote)}"><img src="${v.desktop.src}" width="${v.desktop.width}" height="${v.desktop.height}" loading="lazy" decoding="async" alt="${esc(w.proposed)} — ${esc(p.client)}"></div></div>
      </figure>
    </div>
    <div class="mpp-webgrid">
      ${v.mobileShowcase
        // a finished phone mockup (device frame included in the image): shown as is
        ? `<figure class="mpp-phonefig mpp-phonefig--shot" data-reveal>
        <img class="mpp-phoneshot" src="${v.mobileShowcase.small}" srcset="${v.mobileShowcase.small} 600w, ${v.mobileShowcase.src} ${v.mobileShowcase.width}w" sizes="(max-width: 900px) 78vw, 340px" width="${v.mobileShowcase.width}" height="${v.mobileShowcase.height}" loading="lazy" decoding="async" alt="${esc(w.proposed)} — ${esc(w.mobileNote)}">
        <figcaption>${esc(w.mobileNote)}</figcaption>
      </figure>`
        : `<figure class="mpp-phonefig" data-reveal>
        <div class="mpp-phone"><div class="mpp-phone__screen" tabindex="0" aria-label="${esc(w.mobileNote)}"><img src="${v.mobile.es.src}" width="780" loading="lazy" decoding="async" alt="${esc(w.proposed)} — ${esc(w.mobileNote)}"></div></div>
        <figcaption>${esc(w.mobileNote)}</figcaption>
      </figure>`}
      <div data-reveal>
        <h3 class="mpp-h3">${esc(w.pointsTitle)}</h3>
        <ul class="mpp-points">${w.points.map((x) => `<li><b>${esc(x.k)}</b><span>${esc(x.t)}</span></li>`).join("")}</ul>
      </div>
    </div>
  </div>
</section>`);

    // 04 · multilingual website
    const lg = c.languages;
    out.push(`<section class="ab-sec mpp-langs" aria-labelledby="mpp-langs-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>
      ${label("04", lg.label, "mpp-langs-t", lg.title)}
      <p class="ab-p ab-p--strong">${esc(lg.lead)}</p>
    </div>
    <div class="mpp-trio" data-reveal>${["es", "en", "de"].map((k) => `<figure class="mpp-phonefig mpp-phonefig--sm">
        <span class="mpp-langtag">${k.toUpperCase()}</span>
        <div class="mpp-phone"><div class="mpp-phone__screen mpp-phone__screen--static"><img src="${v.mobile[k].src}" width="780" loading="lazy" decoding="async" alt="${esc(lg.mockNote)} (${k.toUpperCase()})"></div></div>
      </figure>`).join("")}</div>
    <p class="mpp-small mpp-small--center" data-reveal>${esc(lg.mockNote)}</p>
    <ul class="mpp-three" data-reveal>${lg.points.map((x) => `<li><span class="ab-triad__k">${esc(x.k)}</span><p>${esc(x.t)}</p></li>`).join("")}</ul>
  </div>
</section>`);

    // 05 · video marketing: six Reel concepts (a player only when a real video file exists)
    const vd = c.video;
    out.push(`<section class="ab-sec mpp-video" aria-labelledby="mpp-video-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>
      ${label("05", vd.label, "mpp-video-t", vd.title)}
      <p class="ab-p ab-p--strong">${esc(vd.lead)}</p>
    </div>
    ${p.reelExample && vd.example ? `<figure class="mpp-reelx" id="reel-ejemplo" data-reveal>
      <div class="mpp-reelx__phone"><video controls playsinline webkit-playsinline preload="metadata" poster="${p.reelExample.poster}" width="${p.reelExample.width}" height="${p.reelExample.height}" aria-label="${esc(vd.example.title)}"><source src="${p.reelExample.src}" type="video/mp4"></video></div>
      <figcaption>
        <p class="mpp-reelx__label">${esc(vd.example.label)}</p>
        <h3 class="mpp-reelx__title">${esc(vd.example.title)}</h3>
        <p class="mpp-reelx__text">${esc(vd.example.text)}</p>
        ${p.reelExample.link ? `<a class="mpp-btn mpp-btn--line" href="${p.reelExample.link}">${esc(vd.example.link)} ${ARROW}</a>` : ""}
      </figcaption>
    </figure>` : ""}
    <ol class="mpp-reels">
${vd.reels.map((r, i) => {
      const file = (p.videos || [])[i];
      const cover = typeof v.reels[i] === "string" ? { src: v.reels[i] } : v.reels[i];
      const media = file
        ? `<video controls playsinline preload="none" poster="${cover.src}" width="540" height="960"><source src="${file}" type="video/mp4"></video>`
        : `<img src="${cover.src}" width="540" height="960" loading="lazy" decoding="async" alt="">`;
      return `      <li class="mpp-reel" data-reveal>
        <span class="mpp-reel__media">${media}${file || cover.labelled ? "" : conceptTag(u)}</span>
        <span class="mpp-reel__n">${nn(i)}</span>
        <h3 class="mpp-reel__title">${esc(r.title)}</h3>
        <p class="mpp-reel__text">${esc(r.text)}</p>
      </li>`;
    }).join("\n")}
    </ol>
    <p class="mpp-small" data-reveal>${esc(vd.note)}</p>
  </div>
</section>`);

    // 06 · marketing and sales funnel
    const fu = c.funnel;
    out.push(`<section class="ab-sec mpp-funnel-sec" aria-labelledby="mpp-funnel-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>
      ${label("06", fu.label, "mpp-funnel-t", fu.title)}
      <p class="ab-p ab-p--strong">${esc(fu.lead)}</p>
    </div>
    <ol class="mpp-funnel" data-reveal>${fu.steps.map((s, i) => `<li style="--i:${i}"><span class="mpp-funnel__bar"><span class="mpp-funnel__n">${nn(i)}</span><b>${esc(s.k)}</b></span><span class="mpp-funnel__t">${esc(s.t)}</span></li>`).join("")}</ol>
  </div>
</section>`);

    // 07 · commercial investment
    const pr = c.pricing;
    out.push(`<section class="ab-sec mpp-pricing" id="inversion" aria-labelledby="mpp-pricing-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>
      ${label("07", pr.label, "mpp-pricing-t", pr.title)}
      <p class="ab-p ab-p--strong">${esc(pr.lead)}</p>
    </div>
    <ul class="mpp-packs">
${p.packages.map((k) => {
      const pk = pr.packages[k.id];
      const wa = `https://wa.me/${whatsappNumber(L)}?text=${encodeURIComponent(`${c.contact.whatsappText} (${pk.name}, ${eur(k.price, L)} ${pr.vat})`)}`;
      return `      <li class="mpp-pack${k.featured ? " mpp-pack--featured" : ""}" data-reveal>
        ${k.featured ? `<span class="mpp-pack__flag">${esc(pr.featured)}</span>` : ""}
        <h3 class="mpp-pack__name">${esc(pk.name)}</h3>
        <p class="mpp-pack__price"><span>${esc(eur(k.price, L))}</span> <small>${esc(pr.vat)}</small></p>
        <p class="mpp-pack__sum">${esc(pk.summary)}</p>
        ${k.reels ? `<p class="mpp-pack__reels"><b>${k.reels}</b> <span>${esc(pr.reelsLabel || "Reels")}</span>${k.id === p.packages[p.packages.length - 1].id && pr.reelsTotal ? ` <small>${esc(pr.reelsTotal)}</small>` : ""}</p>` : ""}
        <ul class="mpp-pack__list">${pk.includes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <a class="mpp-btn${k.featured ? " mpp-btn--dark" : " mpp-btn--line"}" href="${esc(wa)}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_clicked" data-track-location="mproject_${esc(p.id)}_${k.id}">${esc(pr.choose)} ${ARROW}</a>
      </li>`;
    }).join("\n")}
    </ul>
    ${pr.reelSpecs ? `<div class="mpp-reelspec" data-reveal>
      <h3 class="mpp-h3">${esc(pr.reelSpecTitle)}</h3>
      <ul>${pr.reelSpecs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      ${pr.reelNote ? `<p class="mpp-small">${esc(pr.reelNote)}</p>` : ""}
    </div>` : ""}
    <div class="mpp-excl" data-reveal>
      <h3 class="mpp-h3">${esc(pr.excludesTitle)}</h3>
      <ul>${pr.excludes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    </div>
  </div>
</section>`);

    // 08 · contact and next steps (verified 3DNA contact details only)
    const ct = c.contact;
    const wa = `https://wa.me/${whatsappNumber(L)}?text=${encodeURIComponent(ct.whatsappText)}`;
    out.push(`<section class="ab-sec mpp-contact" id="contacto" aria-labelledby="mpp-contact-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>
      ${label("08", ct.label, "mpp-contact-t", ct.title)}
      <p class="ab-p">${esc(ct.text)}</p>
      <div class="ab-cta">
        <a class="ab-cta__btn" href="${esc(wa)}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_clicked" data-track-location="mproject_${esc(p.id)}_contact">${esc(ct.whatsapp)} ${ARROW}</a>
        <button type="button" class="ab-cta__wa mpp-linkbtn open-panel" data-track="start_project_clicked" data-track-location="mproject_${esc(p.id)}">${esc(ct.form)}</button>
        <p class="ab-cta__lead">${esc(ct.email)} <a class="ab-link" href="mailto:${esc(email)}">${esc(email)}</a></p>
      </div>
    </div>
  </div>
</section>`);

    // 09 · the interactive website prototype (same-origin page under /demos/, shown in a desktop or
    // mobile viewport by assets/js/mproject-preview.js; full screen opens the same page)
    if (p.preview && c.preview) {
      const pv = c.preview, src = `${p.preview.src}#/${L}/`;
      out.push(`<section class="ab-sec mpp-preview" id="experiencia-digital" aria-labelledby="mpp-preview-t">
  <div class="ab-wrap">
    <div class="ab-narrow" data-reveal>
      ${label("09", pv.label, "mpp-preview-t", pv.title)}
      <p class="ab-p ab-p--strong">${esc(pv.text)}</p>
      <p class="mpp-small">${esc(pv.sub)}</p>
    </div>
    <div class="pvw" data-pvw>
      <div class="pvw__bar">
        <div class="pvw__modes" role="group" aria-label="${esc(pv.modes)}">
          <button type="button" data-pvw-mode="desktop" aria-pressed="true">${esc(pv.desktop)}</button>
          <button type="button" data-pvw-mode="mobile" aria-pressed="false">${esc(pv.mobile)}</button>
        </div>
        <a class="pvw__full" href="${src}">${esc(pv.full)} <span aria-hidden="true">&#8599;</span></a>
      </div>
      <div class="pvw__stage">
        <div class="pvw__screen pvw__screen--desktop">
          <div class="pvw__chrome" aria-hidden="true"><i></i><i></i><i></i><span>letrerosprogramables.com · ${esc(pv.concept)}</span></div>
          <div class="pvw__vp"><iframe src="${src}" title="${esc(pv.frameTitle)}" loading="lazy"></iframe></div>
        </div>
      </div>
      <p class="mpp-small mpp-small--center">${esc(pv.note)}</p>
    </div>
    <script src="${jsSrc("mproject-preview.js")}" defer></script>
  </div>
</section>`);
    }
    return out.join("\n\n");
  }

  // ------------------------------------------------------------------ campaign layout (layout:"campaign")
  // A video-campaign proposal laid out like a magazine (assets/css/mproject-campaign.css): editorial intro
  // with the campaign sheet, the two formats with their first videos, the price per video, the 12-week
  // plan, the story series, the presenter series, the process. Light pages, hairline rules, large light
  // headlines (Plus Jakarta Sans) and serif italic pull quotes (DM Serif Text).
  // Prices come from p.budget (perVideo × videos) so one change updates every figure.
  function campaignHtml(p, c, L) {
    const k = c.campaign, b = p.budget, num = (i) => String(i).padStart(2, "0");
    // 1.188 € / 99 € / 14,85 €: dot for thousands, comma for decimals (only when there are cents)
    const money = (n) => {
      const r = Math.round(n * 100) / 100, [i, d] = r.toFixed(2).split(".");
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (d === "00" ? "" : "," + d) + " €";
    };
    // VAT switch (b.vatRate): amounts carry their net value in data-eur, labels in data-vat; mproject-vat.js recalculates them
    const rate = b.vatRate || 0;
    // rights switch: with an online offer that has both modalities, amounts tied to the per-video price also carry
    // their value under the exclusive assignment (data-eur-x); the per-video prices come from the offer (contract-lib)
    const offer = p.contract && require("./contract-lib.js").OFFERS[p.contract.ref], rt = k.cost.rights;
    const perX = offer && rt && offer.modalities.exclusiva ? offer.modalities.exclusiva.perVideo : null;
    const xr = perX ? perX / b.perVideo : null;
    const eur = (n, bare, x) => rate ? `<span data-eur="${Math.round(n * 100) / 100}"${x && xr ? ` data-eur-x="${Math.round(n * xr * 100) / 100}"` : ""}${bare ? " data-bare" : ""}>${bare ? money(n).replace(" €", "") : money(n)}</span>` : (bare ? money(n).replace(" €", "") : money(n));
    const vatL = () => rate ? `<span data-vat>${esc(b.vat)}</span>` : esc(b.vat);
    // text with {pack} / {per} / {vat} placeholders
    const fill = (s) => esc(s).replace("{pack}", eur(b.perVideo * b.videos, false, true)).replace("{per}", eur(b.perVideo, false, true)).replace(/\{vat\}/g, vatL());
    const vatSwitch = () => rate ? `<div class="mz-vat" role="group" aria-label="${esc(k.cost.vatSwitch || "IVA")}" data-rate="${rate}" data-labels="${esc(JSON.stringify([b.vat, b.vatOn]))}">
        <button type="button" data-on="0" aria-pressed="true">${esc(b.vat)}</button><button type="button" data-on="1" aria-pressed="false">${esc(b.vatOn)}</button>
      </div>` : "";
    // "Licencia / Exclusiva": the same choice as the modality in the contracting section (they stay in sync)
    const licSwitch = () => xr ? `<div class="mz-lic" data-notes="${esc(JSON.stringify(rt.notes))}">
        <div class="mz-lic__sw" role="group" aria-label="${esc(rt.switch)}"><button type="button" data-x="0" aria-pressed="true">${esc(rt.labels[0])}</button><button type="button" data-x="1" aria-pressed="false">${esc(rt.labels[1])}</button></div>
        <p class="mz-lic__note" data-lic-note>${esc(rt.notes[0])}</p>
      </div>` : "";
    const head = (n, lb, id, title, lead, raw) => `<header class="mz-head" data-reveal>
      <p class="mz-kicker"><span>${num(n)}</span>${esc(lb)}</p>
      <h2 class="mz-h2" id="${id}">${esc(title)}</h2>
      ${lead ? `<p class="mz-dek">${raw ? lead : esc(lead)}</p>` : ""}
    </header>`;
    const sec = (id, inner, cls = "") => `<section class="mz-sec ${cls}" id="${id}" aria-labelledby="${id}-t"><div class="mz-wrap">${inner}</div></section>`;
    // a ledger: hairline rows, label left, values right (tabular figures)
    const ledger = (cols, rows, cls = "") => `<div class="mz-ledger-wrap" data-reveal><table class="mz-ledger ${cls}">
      ${cols ? `<thead><tr>${cols.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead>` : ""}
      <tbody>${rows.map((r) => `<tr>${r.map((x, i) => i === 0 ? `<th scope="row">${x}</th>` : `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
    const out = [];

    // 02 · editorial intro: the lead as a standfirst with a drop cap, the campaign sheet beside it
    const sm = k.summary, hero = c.hero;
    out.push(sec("resumen", `<div class="mz-intro">
      ${k.letter
        // a personal letter to the person the proposal is addressed to
        ? `<div class="mz-intro__text mz-letter" data-reveal>
        <p class="mz-kicker"><span>02</span>${esc(k.letter.label)}</p>
        ${k.letter.greeting ? `<p class="mz-letter__hi">${esc(k.letter.greeting)}</p>` : ""}
        ${k.letter.paragraphs.map((x, i) => `<p class="${i ? "mz-letter__p" : "mz-standfirst"}">${esc(x)}</p>`).join("")}
        ${k.letter.sign ? `<p class="mz-letter__sign">${esc(k.letter.signoff)}<br><b>${esc(k.letter.sign)}</b></p>` : ""}
      </div>`
        : `<div class="mz-intro__text" data-reveal>
        <p class="mz-kicker"><span>02</span>${esc(sm.label)}</p>
        <p class="mz-standfirst">${esc(hero.lead)}</p>
        <p class="mz-body mz-cols">${esc(k.formats.lead)} ${esc(k.plan.lead)} ${esc(k.stories.lead)}</p>
      </div>`}
      <aside class="mz-sheet" data-reveal aria-labelledby="resumen-t">
        <h2 class="mz-sheet__t" id="resumen-t">${esc(sm.title)}</h2>
        <dl>${sm.rows.map(([a, v]) => `<div><dt>${esc(a)}</dt><dd>${fill(v)}</dd></div>`).join("")}</dl>
        ${vatSwitch()}
        ${licSwitch()}
      </aside>
    </div>`));

    // 03 · the two formats, a two-column spread with the produced videos
    const f = k.formats, fr = f.rows;
    out.push(sec("formatos", head(3, f.label, "formatos-t", f.title) + `
      <div class="mz-spread">${p.formats.map((v, i) => `<article class="mz-format" data-reveal>
        <div class="mz-phone"><video controls playsinline preload="none" poster="${v.poster}" width="720" height="1280" aria-label="${esc(f.videos[i])}"><source src="${v.video}" type="video/mp4"></video></div>
        <div class="mz-format__text">
          <p class="mz-eyebrow">${esc(f.cols[i + 1])}</p>
          <h3 class="mz-h3">${esc(fr.find((r) => r[0] === "Imagen")[i + 1])}</h3>
          <p class="mz-pull">${esc(fr.find((r) => r[0] === "Función")[i + 1])}</p>
          <dl class="mz-facts">${fr.filter((r) => !["Imagen", "Función"].includes(r[0])).map((r) => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[i + 1])}</dd></div>`).join("")}</dl>
          ${f.includes ? `<h4 class="mz-format__inc">${esc(f.includesTitle)}</h4>
          <ul class="mz-pack__list">${f.includes[i].map((li) => `<li>${esc(li)}</li>`).join("")}</ul>` : ""}
          <p class="mz-caption">${esc(f.videos[i])}</p>
        </div>
      </article>`).join("")}</div>`));

    // 04 · in the feed: the produced videos inside simulated Instagram Reels / TikTok screens
    const so = k.social, ICON = {
      heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.4 0 5.6 3.1 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>',
      comment: '<svg viewBox="0 0 24 24"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 20.5 11.5z"/></svg>',
      send: '<svg viewBox="0 0 24 24"><path d="M21.5 3.5 10.6 13.4M21.5 3.5l-6.9 17-4-7.1-7.1-4z"/></svg>',
      save: '<svg viewBox="0 0 24 24"><path d="M6 3.5h12v17l-6-4.5-6 4.5z"/></svg>',
      share: '<svg viewBox="0 0 24 24"><path d="M14 4.5l7 7-7 7v-4c-5 0-8.5 1.5-11 5 1-5 4-9.5 11-10z"/></svg>',
      music: '<svg viewBox="0 0 24 24"><path d="M9 18.5V5.5l11-2v13M9 18.5a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z"/></svg>'
    };
    const ui = (pf, it) => pf === "tiktok"
      ? `<div class="mz-ui mz-ui--tt" aria-hidden="true">
          <p class="mz-ui__top"><span>Siguiendo</span><b>Para ti</b></p>
          <div class="mz-ui__rail"><span class="mz-ui__av">TR<i>+</i></span><span>${ICON.heart}</span><span>${ICON.comment}</span><span>${ICON.save}</span><span>${ICON.share}</span><span class="mz-ui__disc"></span></div>
          <div class="mz-ui__foot"><b>@${esc(so.account)}</b><p>${esc(it.caption)}</p><p class="mz-ui__audio">${ICON.music}${esc(so.audio)} · ${esc(so.account)}</p></div>
          <span class="mz-ui__bar"></span>
        </div>`
      : `<div class="mz-ui mz-ui--ig" aria-hidden="true">
          <p class="mz-ui__top"><b>Reels</b></p>
          <div class="mz-ui__rail"><span>${ICON.heart}</span><span>${ICON.comment}</span><span>${ICON.send}</span><span class="mz-ui__dots">•••</span><span class="mz-ui__sq"></span></div>
          <div class="mz-ui__foot"><p class="mz-ui__acc"><span class="mz-ui__av">TR</span><b>${esc(so.account)}</b><em>${esc(so.follow)}</em></p><p>${esc(it.caption)}</p><p class="mz-ui__audio">${ICON.music}${esc(so.account)} · ${esc(so.audio)}</p></div>
        </div>`;
    out.push(sec("redes", head(4, so.label, "redes-t", so.title, so.lead) + `
      <div class="mz-feed">${p.social.map((v, i) => `<figure class="mz-feed__item" data-reveal>
        <div class="mz-device"><div class="mz-device__screen">
          <img src="${v.poster}" width="720" height="1280" loading="lazy" decoding="async" alt="">
          ${mvideo(v.video, null, v.poster)}
          ${ui(v.platform, so.items[i])}
        </div></div>
        <figcaption>${esc(so.items[i].label)}</figcaption>
      </figure>`).join("")}</div>
      <p class="mz-foot" data-reveal>${esc(so.note)}</p>
      ${MVIDEO_JS}`, "mz-sec--paper"));

    // 05 · technical specifications
    const sp = k.specs;
    out.push(sec("especificaciones", head(5, sp.label, "especificaciones-t", sp.title) + `
      <dl class="mz-specs" data-reveal>${sp.rows.map(([a, v]) => `<div><dt>${esc(a)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`));

    // 06 · price and packs (minimum order: b.minVideos)
    const co = k.cost, per = b.perVideo, pk = co.packs;
    out.push(sec("coste", head(6, co.label, "coste-t", co.title, fill(co.lead), true) + `
      <div class="mz-packs mz-packs--${b.packs.length}">
        <div class="mz-price__fig" data-reveal>
          <p class="mz-price__v"><b class="mz-price__n">${eur(per, true, true)}</b><span>€</span></p>
          <p class="mz-price__k">${esc(co.perVideo)} · ${vatL()}</p>
          ${vatSwitch()}
          ${licSwitch()}
        </div>
        ${b.packs.map((x) => { const t = pk.items[String(x.videos)]; return `<article class="mz-pack${x.featured || b.packs.length === 1 ? " mz-pack--on" : ""}" data-reveal>
          <p class="mz-eyebrow">${esc(x.featured ? `${pk.featured} · ${t.when}` : t.when)}</p>
          <h3 class="mz-pack__name">${esc(pk.name.replace("{n}", x.videos))}</h3>
          <p class="mz-pack__price">${eur(per * x.videos, false, true)} <small>${vatL()}</small></p>
          <p class="mz-pack__eq">${x.videos} × ${eur(per, false, true)}</p>
          <p class="mz-body">${esc(t.sum)}</p>
          <ul class="mz-pack__list">${t.list.map((li) => `<li>${esc(li)}</li>`).join("")}</ul>
        </article>`; }).join("")}
      </div>
      ${pk.min ? `<p class="mz-min" data-reveal>${esc(pk.min)}</p>` : ""}
      ${co.conditions ? `<div class="mz-cond" data-reveal><h3 class="mz-h4">${esc(co.conditions.title)}</h3>
        <ol>${co.conditions.items.map((x, i) => `<li><span>${num(i + 1)}</span>${esc(x)}</li>`).join("")}</ol>
        ${co.conditions.terms ? `<p class="mz-cond__terms">${esc(co.conditions.terms.text)} <a href="${co.conditions.terms.href}">${esc(co.conditions.terms.link)}</a>.</p>` : ""}</div>` : ""}
      <h3 class="mz-h4" data-reveal>${esc(co.splitTitle)}</h3>
      ${ledger(co.splitCols, co.split.map(([t, pc]) => [esc(t), `<span class="mz-bar" style="--w:${pc * 3}%"></span>${pc}&nbsp;%`, eur(per * pc / 100), eur(per * b.videos * pc / 100)])
        // the exclusive-assignment supplement: a row shown only when "Exclusiva" is selected
        .concat(xr ? [[`<span class="mz-x-row">${esc(rt.supplement)}</span>`, "", eur(perX - per), eur((perX - per) * b.videos)]] : [])
        .concat([[esc(co.total), `<span class="mz-x-hide">100&nbsp;%</span>`, eur(per, false, true), eur(per * b.videos, false, true)]]), "mz-ledger--num mz-ledger--total")}
      <p class="mz-foot" data-reveal>${esc(co.note)}</p>
      ${rate ? `<script src="${jsSrc("mproject-vat.js")}" defer></script>` : ""}`, "mz-sec--paper"));

    // 07 · plan: one month, three videos a week (Mon / Wed / Fri), stories and episodes alternated
    const pl = k.plan, st = k.stories.items, ep = k.presenter.episodes, perWeek = pl.days.length;
    const items = Array.from({ length: b.videos }, (_, i) => {
      const story = i % 2 === 0, it = story ? st[i / 2] : ep[(i - 1) / 2];
      const done = story ? it[7] : it[5];
      return `<li class="mz-week${story ? "" : " mz-week--b"}">
        <span class="mz-week__n">${num(i + 1)}</span>
        <span class="mz-week__f">${esc(story ? pl.story : pl.influencer)} · ${esc(pl.days[i % perWeek])}</span>
        <span class="mz-week__t">${esc(it[0])}</span>
        <span class="mz-week__s">${esc(story ? it[5] : it[4])}</span>
        ${done ? `<span class="mz-week__done">${esc(pl.done)}</span>` : ""}
      </li>`;
    });
    const weeks = Array.from({ length: Math.ceil(b.videos / perWeek) }, (_, w) => `<div class="mz-month__w">
        <p class="mz-month__k">${esc(pl.weekLabel)} ${w + 1}</p>
        <ol class="mz-weeks" start="${w * perWeek + 1}">${items.slice(w * perWeek, (w + 1) * perWeek).join("")}</ol>
      </div>`);
    out.push(sec("calendario", head(7, pl.label, "calendario-t", pl.title, pl.lead) + `
      <div class="mz-month" data-reveal>${weeks.join("")}</div>
      <div class="mz-split${pl.kpis ? "" : " mz-split--one"}">
        <div data-reveal><h3 class="mz-h4">${esc(pl.funnelTitle)}</h3>
          <ol class="mz-steps">${pl.funnel.map(([a, t, x]) => `<li><span class="mz-steps__k">${esc(a)}</span><b>${esc(t)}</b><span>${esc(x)}</span></li>`).join("")}</ol></div>
        ${pl.kpis ? `<div><h3 class="mz-h4" data-reveal>${esc(pl.kpiTitle)}</h3>${ledger(pl.kpiCols, pl.kpis.map((r) => r.map(esc)))}</div>` : ""}
      </div>`));

    // 08 · stories: six short articles, each with its pull quote
    const s = k.stories, beat = s.cols;
    // the story stills as Instagram Reels / TikTok screens: the client logo, the on-screen hook, the platform UI and the post text
    const shots = s.shots && p.storyShots ? `<h3 class="mz-h4" data-reveal>${esc(s.shots.title)}</h3>
      <div class="mz-feed mz-feed--six">${p.storyShots.map((v, i) => { const it = s.shots.items[i]; return `<figure class="mz-feed__item" data-reveal>
        <div class="mz-device"><div class="mz-device__screen">
          <img src="${v.image}" width="640" height="1138" loading="lazy" decoding="async" alt="${esc(it.alt)}">
          <div class="mz-shot" aria-hidden="true">${p.storyLogo ? `<img class="mz-shot__logo" src="${p.storyLogo}" alt="">` : ""}<p class="mz-shot__hook"><span>${esc(it.hook)}</span></p></div>
          ${ui(v.platform, it)}
        </div></div>
        <figcaption>${esc(it.label)}</figcaption>
      </figure>`; }).join("")}</div>
      <p class="mz-foot" data-reveal>${esc(s.shots.note)}</p>` : "";
    out.push(sec("historias", head(8, s.label, "historias-t", s.title, s.lead) + `
      ${shots}
      <div class="mz-stories">${st.map((r, i) => `<article class="mz-story" data-reveal>
        <p class="mz-story__n">${num(i + 1)}</p>
        <div class="mz-story__head">
          <h3 class="mz-h3">${esc(r[0])}</h3>
          <p class="mz-byline">${esc(r[1])}${r[7] ? ` · <span class="mz-done">${esc(pl.done)}</span>` : ""}</p>
        </div>
        <dl class="mz-beats">
          <div><dt>${esc(beat[2])}</dt><dd>${esc(r[2])}</dd></div>
          <div><dt>${esc(beat[3])}</dt><dd>${esc(r[3])}</dd></div>
          <div><dt>${esc(beat[4])}</dt><dd>${esc(r[4])}</dd></div>
        </dl>
        <blockquote class="mz-quote"><p>«${esc(r[6].replace(/^«|»$/g, ""))}»</p><cite>${esc(r[5])}</cite></blockquote>
      </article>`).join("")}</div>`, "mz-sec--paper"));

    // 09 · presenter: two profiles side by side, the episode anatomy, the six episodes
    const pr = k.presenter, cr = pr.charRows;
    const quoteRow = cr.find((r) => r[0] === "Frase propia");
    const profile = (i) => {
      const [name, role] = pr.charCols[i + 1].split(" · ");
      return `<article class="mz-profile" data-reveal>
        <p class="mz-eyebrow">${esc(role)}</p>
        <h3 class="mz-name">${esc(name)}</h3>
        <p class="mz-pull mz-pull--big">${esc(quoteRow[i + 1])}</p>
        <dl class="mz-facts">${cr.filter((r) => r !== quoteRow).map((r) => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[i + 1])}</dd></div>`).join("")}</dl>
      </article>`;
    };
    const secs = (t) => { const m = t.match(/(\d+)–(\d+)/); return m ? +m[2] - +m[1] : 1; };
    out.push(sec("presentador", head(9, pr.label, "presentador-t", pr.title, pr.lead) + `
      <div class="mz-spread mz-spread--profiles">${profile(0)}${profile(1)}</div>
      <h3 class="mz-h4" data-reveal>${esc(pr.timeTitle)}</h3>
      <ol class="mz-anatomy" data-reveal>${pr.time.map(([t, x]) => `<li style="flex-grow:${secs(t)}"><span class="mz-anatomy__t">${esc(t)}</span><span>${esc(x)}</span></li>`).join("")}</ol>
      <div class="mz-episodes">${ep.map((r, i) => `<article class="mz-ep" data-reveal>
        <p class="mz-story__n">${num(i + 1)}</p>
        <div>
          <h3 class="mz-h3">${esc(r[0])}</h3>
          <p class="mz-byline">${esc(r[1])} · ${esc(r[4])}${r[5] ? ` · <span class="mz-done">${esc(pl.done)}</span>` : ""}</p>
          <p class="mz-pull">${esc(r[2])}</p>
          <p class="mz-body">${esc(r[3])}</p>
        </div>
      </article>`).join("")}</div>`));

    // 10 · process and conditions (footnotes)
    const pc = k.process;
    out.push(sec("proceso", head(10, pc.label, "proceso-t", pc.title) + `
      <ol class="mz-process" data-reveal>${pc.rows.map(([a, x, who]) => { const [n, t] = a.split(" · "); return `<li><span class="mz-process__n">${esc(n)}</span><b>${esc(t)}</b><span>${esc(x)}</span><em>${esc(who)}</em></li>`; }).join("")}</ol>
      <h3 class="mz-h4" data-reveal>${esc(pc.notesTitle)}</h3>
      <ol class="mz-notes" data-reveal>${pc.notes.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`, "mz-sec--paper"));

    // 11 · contact (verified 3DNA contact details only)
    const ct = k.contact, wa = `https://wa.me/${whatsappNumber(L)}?text=${encodeURIComponent(ct.whatsappText)}`;
    out.push(sec("contacto", `<div class="mz-end" data-reveal>
      <p class="mz-kicker"><span>11</span>${esc(ct.label)}</p>
      <h2 class="mz-h2" id="contacto-t">${esc(ct.title)}</h2>
      <p class="mz-dek">${esc(ct.text)}</p>
      <p class="mz-cta"><a class="mz-btn" href="${esc(wa)}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_clicked" data-track-location="mproject_${esc(p.id)}_contact">${esc(ct.whatsapp)} ${ARROW}</a>
        <span>${esc(ct.email)} <a href="mailto:${esc(email)}">${esc(email)}</a></span></p>
    </div>`));
    // 12 · online contracting: offer summary, modality, full contract (canonical text, pinned SHA-256),
    // PDF, client identification, five mandatory consents, acceptance recorded by the backend (server.js)
    if (p.contract && k.contract) out.push(contractHtml(p, k.contract, sec, head, money));
    return out;
  }

  function contractHtml(p, t, sec, head, money) {
    const lib = require("./contract-lib.js");
    const loaded = lib.loadOffer(p.contract.ref);
    if (!loaded) throw new Error(`marketing-projects: unknown contract offer ${p.contract.ref}`);
    if (!loaded.intact) throw new Error(`marketing-projects: ${loaded.offer.file} does not match its pinned SHA-256 (publish a new version instead of editing a published one)`);
    const { offer, text, hash, snapshots } = loaded, keys = Object.keys(offer.modalities), first = keys[0];
    const am = Object.fromEntries(keys.map((x) => [x, lib.amounts(offer, x)]));
    const e2 = (cents) => lib.eur(cents);
    // amounts of every modality on the element; mproject-contract.js swaps them when the modality changes
    const val = (field) => `<span data-amount="${field}" ${keys.map((x) => `data-${x}="${e2(am[x][field])}"`).join(" ")}>${e2(am[first][field])}</span>`;
    const rows = [
      [t.rows.videos, `${offer.videos}`],
      [t.rows.weeks, `${offer.weeks} ${esc(t.rows.weeksUnit)}`],
      [t.rows.modality, `<span data-amount="label" ${keys.map((x) => `data-${x}="${esc(offer.modalities[x].short)}"`).join(" ")}>${esc(offer.modalities[first].short)}</span>`],
      [t.rows.perVideo, `${val("perVideo")} <small>${esc(t.rows.noVat)}</small>`],
      [t.rows.base, val("base")],
      [`${t.rows.vat} (${offer.vatRate}&nbsp;%)`, val("vat")],
      [t.rows.total, `<b>${val("total")}</b>`],
      [t.rows.payment, esc(offer.advance)],
      [t.rows.revisions, esc(offer.revisions)],
      [t.rows.ref, `${esc(offer.ref)} · ${esc(t.rows.version)} ${esc(offer.version)}`]
    ];
    const bl = lib.blocks(text);
    const terms = bl.map((b, i) => {
      if (b.t === "li") return `${bl[i - 1]?.t !== "li" ? "<ul>" : ""}<li>${esc(b.s)}</li>${bl[i + 1]?.t !== "li" ? "</ul>" : ""}`;
      const tag = { h1: "h3", h2: "h4", h3: "h5", p: "p" }[b.t];
      const n = (b.t === "h2" || b.t === "h3") && b.s.match(/^(\d+(?:\.\d+)*\.?)\s+(.*)$/);
      return n ? `<${tag}><i>${esc(n[1])}</i> ${esc(n[2])}</${tag}>` : `<${tag}>${esc(b.s)}</${tag}>`;
    }).join("\n");
    const field = (name, label, attrs) => `<label class="mz-field"><span>${esc(label)}</span><input name="${name}" ${attrs} required></label>`;
    const enabled = p.contract.enabled === true;
    return sec("contratar", head(12, t.label, "contratar-t", t.title, t.lead) + `
      <div class="mz-legal">
        <div class="mz-legal__offer" data-reveal>
          <h3 class="mz-h4">${esc(t.summaryTitle)}</h3>
          <dl class="mz-legal__sum">${rows.map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join("")}</dl>
        </div>
        <div class="mz-legal__side" data-reveal>
          <h3 class="mz-h4">${esc(t.modalityTitle)}</h3>
          <div class="mz-mods" role="radiogroup" aria-label="${esc(t.modalityTitle)}">${keys.map((x) => { const m = offer.modalities[x]; return `
            <label class="mz-mod"><input type="radio" name="modality" value="${x}" form="mz-cform"${x === first ? " checked" : ""}>
              <span class="mz-mod__b"><b>${esc(m.label)}</b><span class="mz-mod__p">${e2(m.perVideo * 100)} <small>${esc(t.perVideoVat)}</small></span>
              <span class="mz-mod__t">${esc(t.modalities[x])}</span><span class="mz-mod__c">${esc(t.clause)} ${m.clause} · ${esc(t.pack)}: ${e2(am[x].total)} ${esc(t.vatIncl)}</span></span>
            </label>`; }).join("")}
          </div>
          <p class="mz-body">${esc(t.common)}</p>
          <p class="mz-legal__notice" role="note">${esc(t.notice)}</p>
        </div>
      </div>
      <details class="mz-terms" data-reveal>
        <summary>${esc(t.termsSummary.replace("{v}", offer.version).replace("{d}", offer.versionDate))}</summary>
        <div class="mz-terms__body" lang="es"><div class="mz-terms__brand" aria-hidden="true"><img src="/img/logo-3dna.webp" alt="" width="132" height="20"><span>Producción audiovisual · Marketing digital</span></div>${terms}</div>
      </details>
      <p class="mz-pdf" data-reveal><a class="mz-btn" href="/${offer.pdf}" download>${esc(t.pdf)} ${ARROW}</a>
        <span>${esc(t.hashLabel)}: <code>${hash}</code></span></p>
      ${snapshots.length ? `<ul class="mz-snaps" data-reveal>${snapshots.map((x) => `<li><a href="/${x.file}">${esc(x.label)}</a> <code>SHA-256 ${x.hash}</code></li>`).join("")}</ul>` : ""}
      <form class="mz-cform" id="mz-cform" novalidate data-reveal data-api="${esc(p.contract.api)}" data-ref="${esc(offer.ref)}" data-version="${esc(offer.version)}" data-sha="${hash}"${enabled ? "" : " data-disabled"}>
        <h3 class="mz-h4">${esc(t.formTitle)}</h3>
        <div class="mz-cform__grid">
          ${field("legalName", t.fields.legalName, 'autocomplete="organization" maxlength="200"')}
          ${field("taxId", t.fields.taxId, 'autocomplete="off" maxlength="16" spellcheck="false"')}
          ${field("fiscalAddress", t.fields.fiscalAddress, 'autocomplete="street-address" maxlength="300"')}
          ${field("representative", t.fields.representative, 'autocomplete="name" maxlength="150"')}
          ${field("email", t.fields.email, 'type="email" autocomplete="email" maxlength="200"')}
        </div>
        <p class="mz-hp" aria-hidden="true"><label>Web <input name="company_website" tabindex="-1" autocomplete="off"></label></p>
        <fieldset class="mz-consents"><legend class="mz-h4">${esc(t.consentsTitle)}</legend>
          ${offer.consents.map((x) => `<label class="mz-check"><input type="checkbox" name="consent" value="${x.id}" required><span>${esc(x.text)}</span></label>`).join("\n          ")}
        </fieldset>
        <p class="mz-cform__total">${esc(t.totalLabel)}: <b>${val("total")}</b> ${esc(t.vatIncl)} · ${esc(offer.advance)}</p>
        <button class="mz-btn mz-btn--accept" type="submit"${enabled ? "" : " disabled"}>${esc(t.button)}</button>
        ${enabled ? "" : `<p class="mz-cform__off">${esc(t.disabledNote)}</p>`}
        <p class="mz-cform__privacy">${esc(t.privacy)} <a href="/politica-privacidad.html">${esc(t.privacyLink)}</a>.</p>
        <p class="mz-cform__status" role="status" aria-live="polite" hidden></p>
      </form>
      <div class="mz-accepted" hidden tabindex="-1">
        <h3 class="mz-h3">${esc(t.done.title)}</h3>
        <dl class="mz-legal__sum"></dl>
        <p class="mz-body mz-accepted__mail"></p>
      </div>
      <script type="application/json" id="mz-cmsg">${JSON.stringify(t.msg).replace(/</g, "\u003c")}</script>
      <script src="${jsSrc("mproject-contract.js")}" defer></script>`, "mz-sec--legal");
  }


  return {
    layout: (id) => byId(id).layout || "full",
    list: () => projects.map((p) => p.id),
    langs: (id) => byId(id).langs,
    indexable: (id) => byId(id).index !== false,
    subPath,
    meta: (lang, id) => C(byId(id), lang).meta,
    // link-preview card: one path, or one per language { es, en }
    ogImage: (id, lang) => { const o = byId(id).og; return typeof o === "string" ? o : (o[langOf(byId(id), lang)] || o.en || Object.values(o)[0]); },
    galleryHtml,
    localNavHtml,
    heroHtml,
    heroPreload: (id) => { const h = byId(id).hero; return `  <link rel="preload" as="image" fetchpriority="high" imagesrcset="${h.small} ${h.smallWidth || 960}w, ${h.src} ${h.width}w" imagesizes="100vw">`; },
    bodyHtml,
  };
}

module.exports = { createMarketingProjects };
