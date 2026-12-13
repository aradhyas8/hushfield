import { PLACES, SOUNDS, INTENTS } from "../data/catalog.mjs";
import { USE_CASES, COMPARISONS } from "../data/acquisition.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import {
  renderBreadcrumbs,
  renderGetBand,
  renderLinkRow,
  renderMixerSheet,
  renderPlayDial,
  renderStoreButtons
} from "../templates/components.mjs";

const INTENT_USE_CASE = {
  sleep: { href: "/for/sleep/", label: "More for Sleep" },
  focus: { href: "/for/focus/", label: "More for Focus" },
  relax: { href: "/for/relax/", label: "More for Relaxation" },
  mask: { href: "/for/noise-masking/", label: "More for Noise Masking" }
};

const COMPLEMENTARY_SOUNDS = {
  "air-conditioner": ["deep-brown-noise", "soft-brown-noise", "rainy-window"],
  "fireplace-crackle": ["rainy-window", "forest-stream", "subtle-crickets"],
  "soft-synth-pad": ["soft-brown-noise", "rainy-window", "forest-at-night"]
};

function renderSoundCard(id, s) {
  const thumb = s.thumb || `/assets/sounds/${id}.webp`;
  return `<a class="card card--sound" href="/sounds/${id}/">
    <div class="card__body">
      <div class="card__row">
        <img class="card__thumb" src="${escapeHtml(thumb)}" alt="" width="56" height="56">
        <div>
          <span class="eyebrow">${escapeHtml(s.category)}</span>
          <h3>${escapeHtml(s.name)}</h3>
        </div>
      </div>
      <p>${escapeHtml(s.short)}</p>
    </div>
  </a>`;
}

function renderPlaceCard(p, headingTag = "h3") {
  return `<a class="card" href="/places/${p.id}/" data-intent="${escapeHtml(p.intent)}" data-also="${escapeHtml(p.also.join(","))}">
    <img class="card__img" src="/assets/places/${p.id}-sm.webp" alt="${escapeHtml(p.name)}" width="480" height="300">
    <div class="card__body">
      <span class="eyebrow">${escapeHtml(p.intent)} · ${escapeHtml(p.duration)}</span>
      <${headingTag}>${escapeHtml(p.name)}</${headingTag}>
      <p>${escapeHtml(p.short)}</p>
    </div>
  </a>`;
}

const INTENT_LABEL = Object.fromEntries(
  INTENTS.map((i) => [i.id, i.id === "mask" ? "Mask" : i.name])
);

// Editorial index row for place lists on /places/ and place pages.
// renderPlaceCard stays for the sound/use-case/comparison templates.
function renderPlaceRow(p, index, headingTag = "h3") {
  const lead = String(index + 1).padStart(2, "0");
  return `<li><a class="ed-row pl-row" href="/places/${p.id}/" data-intent="${escapeHtml(p.intent)}" data-also="${escapeHtml(p.also.join(","))}" data-pl-place="${p.id}" data-pl-name="${escapeHtml(p.name)}" data-pl-meta="${escapeHtml(`${INTENT_LABEL[p.intent] || p.intent} · ${p.duration}`)}">
    <span class="ed-row__lead num">${lead}</span>
    <span class="ed-row__body"><${headingTag} class="ed-row__name">${escapeHtml(p.name)}</${headingTag}><span class="ed-row__meta">${escapeHtml(p.short)} · ${escapeHtml(p.duration)}</span></span>
    <span class="ed-row__tag">${escapeHtml(INTENT_LABEL[p.intent] || p.intent)}</span>
  </a></li>`;
}

function renderPlaceFilterScript() {
  return `<script>
(() => {
  const root = document.querySelector("[data-pl-index]");
  if (!root) return;
  const rows = Array.from(root.querySelectorAll("[data-pl-place]"));
  const imgs = Array.from(root.querySelectorAll("[data-pl-art]"));
  const capName = root.querySelector("[data-pl-art-name]");
  const capMeta = root.querySelector("[data-pl-art-meta]");
  const status = root.querySelector("[data-pl-status]");
  const show = (id) => {
    const row = rows.find((r) => r.dataset.plPlace === id);
    if (!row) return;
    imgs.forEach((im) => im.classList.toggle("is-cur", im.dataset.plArt === id));
    rows.forEach((r) => r.classList.toggle("is-active", r === row));
    if (capName) capName.textContent = row.dataset.plName;
    if (capMeta) capMeta.textContent = row.dataset.plMeta;
  };
  rows.forEach((row) => {
    row.addEventListener("mouseenter", () => show(row.dataset.plPlace));
    row.addEventListener("focus", () => show(row.dataset.plPlace));
  });
  const btns = Array.from(root.querySelectorAll("[data-pl-filter]"));
  btns.forEach((btn) =>
    btn.addEventListener("click", () => {
      const val = btn.dataset.plFilter;
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      let visible = 0;
      let firstVisible = null;
      rows.forEach((row) => {
        const match =
          val === "all" ||
          row.dataset.intent === val ||
          (row.dataset.also || "").split(",").includes(val);
        const li = row.closest("li");
        if (li) li.hidden = !match;
        if (match) {
          visible += 1;
          if (!firstVisible) firstVisible = row;
        }
      });
      if (status) status.textContent = \`\${visible} place\${visible === 1 ? "" : "s"}\`;
      const current = rows.find((r) => r.classList.contains("is-active"));
      if (firstVisible && (!current || current.closest("li")?.hidden)) show(firstVisible.dataset.plPlace);
    })
  );
})();
</script>`;
}

function renderFilterScript(groupName, matchFnBody) {
  return `<script>
(() => {
  const row = document.querySelector('[data-filter-group="${groupName}"]');
  const grid = row && row.nextElementSibling;
  if (!row || !grid) return;
  const chips = Array.from(row.querySelectorAll('.chip'));
  const cards = Array.from(grid.querySelectorAll(':scope > .card'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cs = getComputedStyle(document.documentElement);
  const duration = parseFloat(cs.getPropertyValue('--dur-short')) || 220;
  const easing = cs.getPropertyValue('--ease-out').trim() || 'cubic-bezier(0.16,1,0.3,1)';
  row.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip[data-filter]');
    if (!btn) return;
    const val = btn.dataset.filter;
    chips.forEach((c) => {
      const active = c === btn;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (reduce) {
      cards.forEach((card) => {
        card.hidden = val !== 'all' && !(${matchFnBody});
      });
      return;
    }
    // Bridge the grid's height and the survivors' old positions so filtering
    // settles instead of collapsing the page in one frame.
    const beforeHeight = grid.getBoundingClientRect().height;
    const before = cards.map((card) => card.getBoundingClientRect());
    cards.forEach((card) => {
      card.hidden = val !== 'all' && !(${matchFnBody});
    });
    const afterHeight = grid.getBoundingClientRect().height;
    // A 1400px collapse has no graceful 220ms form: large jumps stay instant.
    let travel = 0;
    cards.forEach((card, i) => {
      const prev = before[i];
      if (card.hidden || !prev.width) return;
      const now = card.getBoundingClientRect();
      travel = Math.max(travel, Math.abs(prev.left - now.left), Math.abs(prev.top - now.top));
    });
    if (Math.abs(beforeHeight - afterHeight) > 600 || travel > 400) return;
    if (Math.abs(beforeHeight - afterHeight) > 1) {
      grid.classList.add('is-flipping');
      clearTimeout(grid._flipTimer);
      grid._flipTimer = setTimeout(() => grid.classList.remove('is-flipping'), duration + 80);
      grid.animate(
        [{ height: beforeHeight + 'px' }, { height: afterHeight + 'px' }],
        { duration: duration, easing: easing }
      );
    }
    cards.forEach((card, i) => {
      if (card.hidden) return;
      const prev = before[i];
      if (!prev.width) return;
      const now = card.getBoundingClientRect();
      const dx = prev.left - now.left;
      const dy = prev.top - now.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      card.animate(
        [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        { duration: duration, easing: easing }
      );
    });
  });
})();
</script>`;
}

function buildPlacesIndex() {
  const rows = PLACES.map((p, i) => renderPlaceRow(p, i, "h2")).join("");
  const first = PLACES[0];
  const artImgs = PLACES.map(
    (p, i) =>
      `<img data-pl-art="${p.id}"${i === 0 ? ' class="is-cur"' : ""} src="/assets/places/${p.id}.webp" alt="" width="960" height="1200" loading="lazy" decoding="async">`
  ).join("");
  const intentBtns = INTENTS.map(
    (i) =>
      `<button class="ed-textbtn" type="button" data-pl-filter="${escapeHtml(i.id)}" aria-pressed="false">${escapeHtml(INTENT_LABEL[i.id] || i.name)}</button>`
  ).join("");
  const content = `<main class="pl" data-pl-index>
    <section class="ed-hero ed-hero--short" aria-labelledby="places-h">
      <div class="ed-hero__art" style="background-image:url(/assets/places/corner-table-rain-outside.webp)"></div>
      <div class="ed-hero__inner">
        <div class="ed-crumbs">${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Places" }])}</div>
        <p class="ed-eyebrow">Web Preview Catalog</p>
        <h1 class="ed-hero__title" id="places-h">Ambient Soundscapes &amp; Virtual Rooms</h1>
        <p class="ed-hero__lede">Listen across 12 starter Places with 30 minutes of shared daily ad-free playback and no account. Install Hushfield on iOS and Android for screen-off playback, offline downloads, and a growing library.</p>
      </div>
    </section>

    <section class="ed-section" aria-labelledby="places-list-h">
      <div class="ed-head ed-rv">
        <h2 id="places-list-h">All twelve places</h2>
        <p>Choose a place to step inside, or filter by what you need tonight. Each one opens with its layers ready to preview here.</p>
      </div>
      <div class="pl-filters ed-rv" role="group" aria-label="Filter places by intent">
        <button class="ed-textbtn" type="button" data-pl-filter="all" aria-pressed="true">All</button>
        ${intentBtns}
      </div>
      <p class="ed-status pl-count num" data-pl-status role="status">${PLACES.length} places</p>
      <div class="pl-schedule">
        <ol class="ed-index pl-list ed-rv">${rows}</ol>
        <figure class="ed-figure pl-art ed-sticky ed-rv" aria-hidden="true">
          <div class="pl-art__frame">${artImgs}</div>
          <figcaption><b data-pl-art-name>${escapeHtml(first.name)}</b><span class="num" data-pl-art-meta>${escapeHtml(`${INTENT_LABEL[first.intent] || first.intent} · ${first.duration}`)}</span></figcaption>
        </figure>
      </div>
      ${renderPlaceFilterScript()}
      <div class="ed-quiet pl-quiet ed-rv">
        <p class="ed-eyebrow">Explore more</p>
        ${renderLinkRow(
          [
            { href: "/sounds/", label: `Browse ${Object.keys(SOUNDS).length} Sound Layers` },
            { href: "/mix/", label: "Custom Sound Mixer" },
            { href: "/focus-timer/", label: "Focus Timer" },
            { href: "/noise-generator/", label: "Noise Lab" },
            { href: "/for/sleep/", label: "For Sleep" },
            { href: "/for/focus/", label: "For Focus" },
            { href: "/for/concentration/", label: "For Studying" },
            { href: "/for/relax/", label: "For Relaxation" },
            { href: "/for/noise-masking/", label: "Noise Masking" }
          ],
          "Explore sounds, tools, and use cases"
        )}
      </div>
    </section>
  </main>${renderGetBand({ placement: "places_index" })}`;

  const description =
    "Preview 12 ad-free ambient soundscapes and virtual rooms in your browser with no account. Download Hushfield on iOS and Android for screen-off play.";
  const jsonLd = graphSchema(
    {
      "@type": "CollectionPage",
      name: "Ambient Soundscapes & Virtual Rooms",
      description,
      url: `${SITE.domain}/places/`
    },
    breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Places", path: "/places/" }
    ])
  );

  return {
    path: "/places/",
    html: renderLayout({
      title: "Ambient Soundscapes & Virtual Rooms",
      description,
      path: "/places/",
      jsonLd,
      extraStyles: ["/styles/places.css"],
      content
    })
  };
}

function buildPlacePages() {
  return PLACES.map((p) => {
    const layerLinks = p.layers
      .map(([soundId, vol], i) => {
        const s = SOUNDS[soundId];
        const pct = Math.round(vol * 100);
        return `<li><a class="ed-row pl-layer-row" href="/sounds/${soundId}/">
          <span class="ed-row__lead num">${String(i + 1).padStart(2, "0")}</span>
          <span class="ed-row__body"><h3 class="ed-row__name">${escapeHtml(s.name)}</h3><span class="ed-row__meta">${escapeHtml(s.short)}</span></span>
          <span class="ed-row__tag num">${pct}% default</span>
        </a></li>`;
      })
      .join("");

    const placeIntents = [...new Set([p.intent, ...p.also])];
    const placeLinks = [
      { href: `/mix/?p=${p.id}`, label: "Customize in Sound Mixer" },
      ...(placeIntents.includes("focus") || placeIntents.includes("mask")
        ? [{ href: "/focus-timer/", label: "Pair with Focus Timer" }]
        : []),
      ...placeIntents.map((intent) => INTENT_USE_CASE[intent]).filter(Boolean),
      ...(placeIntents.includes("mask") ? [{ href: "/noise-generator/", label: "Noise Lab" }] : [])
    ];

    const primaryRelated = PLACES.filter(
      (other) => other.id !== p.id && (other.intent === p.intent || other.also.includes(p.intent))
    );
    const secondaryRelated = PLACES.filter(
      (other) =>
        other.id !== p.id &&
        !primaryRelated.includes(other) &&
        p.also.some((a) => other.intent === a || other.also.includes(a))
    );
    const relatedList = [...primaryRelated, ...secondaryRelated].slice(0, 3);
    const related = relatedList.map((other, i) => renderPlaceRow(other, i)).join("");

    const jsonLd = graphSchema(
      {
        "@type": "AudioObject",
        name: `${p.name} · Hushfield`,
        description: p.desc,
        url: `${SITE.domain}/places/${p.id}/`,
        thumbnailUrl: `${SITE.domain}/assets/places/${p.id}.webp`,
        encodingFormat: "audio/mp4"
      },
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Places", path: "/places/" },
        { name: p.name, path: `/places/${p.id}/` }
      ])
    );

    const content = `<main class="pl">
      <section class="hero ed-hero pl-hero" aria-labelledby="place-h">
        <div class="ed-hero__art hero__art" style="background-image:url(/assets/places/${p.id}.webp)"></div>
        <div class="ed-hero__inner">
          <div class="ed-crumbs">${renderBreadcrumbs([
            { label: "Home", href: "/" },
            { label: "Places", href: "/places/" },
            { label: p.name }
          ])}</div>
          <p class="ed-eyebrow">${escapeHtml(INTENT_LABEL[p.intent] || p.intent)} · ${escapeHtml(p.duration)}</p>
          <h1 class="ed-hero__title" id="place-h">${escapeHtml(p.name)}</h1>
          <p class="ed-hero__lede">${escapeHtml(p.desc)}</p>
          <div class="pl-tunerow" id="tune-h">
            <button class="ed-tune" type="button" data-toggle-play aria-pressed="false" aria-label="Play ${escapeHtml(p.name)}">
              <svg class="ed-tune__play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
              <svg class="ed-tune__pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
            </button>
            <p class="ed-status pl-status" data-dial-label role="status"><b>${escapeHtml(p.name)}</b>Tap to preview</p>
          </div>
          <div class="pl-hero__stores">${renderStoreButtons(`place_${p.id}`)}</div>
        </div>
      </section>

      <section class="ed-section" aria-labelledby="mix-h">
        <div class="ed-head ed-rv">
          <h2 id="mix-h">Preview ${escapeHtml(p.name)}</h2>
          <p>Adjust any layer below or blend up to four sounds. Install Hushfield on iOS and Android to save custom mixes on-device.</p>
        </div>
        <div class="pl-mix ed-rv">
          ${renderMixerSheet(p.name, p.layers.length, true, { wide: true })}
        </div>
        <div class="ed-quiet pl-quiet ed-rv">
          ${renderLinkRow(placeLinks, "Tools and related use cases")}
        </div>
      </section>

      <section class="ed-section" aria-labelledby="layers-h">
        <div class="ed-head ed-rv">
          <h2 id="layers-h">Sound layers in this room</h2>
          <p>Each layer opens its own place in the library — what it is, where else it appears, and how to build with it.</p>
        </div>
        <ol class="ed-index ed-rv">${layerLinks}</ol>
      </section>

      ${
        related.length
          ? `<section class="ed-section" aria-labelledby="related-h">
        <div class="ed-head ed-rv">
          <h2 id="related-h">Related Places</h2>
          <p>Similar atmospheres, for the same kind of night or work.</p>
        </div>
        <ol class="ed-index ed-rv">${related}</ol>
      </section>`
          : ""
      }

      ${renderGetBand({
        mode: p.intent === "focus" ? "focus" : "sleep",
        heading: p.intent === "focus" ? `Work inside ${p.name}.` : `Take ${p.name} to bed.`,
        lede: `Keep ${p.name} playing ad-free with your phone screen off, download it for offline travel, or set a 15m to 2h fade-out timer in Hushfield.`,
        placement: `place_bottom_${p.id}`
      })}
    </main>`;

    return {
      path: `/places/${p.id}/`,
      html: renderLayout({
        title: p.seoTitle || `${p.name} · Ambient Soundscape`,
        description: p.metaDesc || `${p.short}. ${p.desc}`,
        path: `/places/${p.id}/`,
        ogImage: `${SITE.domain}/assets/places/${p.id}.webp`,
        overlayHeader: true,
        hasPlayer: true,
        defaultPlace: p.id,
        bodyAttrs: `data-atmosphere="${escapeHtml(p.intent)}"`,
        jsonLd,
        extraStyles: ["/styles/places.css"],
        content
      })
    };
  });
}

function buildSoundsIndex() {
  const entries = Object.entries(SOUNDS);
  const categories = [...new Set(entries.map(([, s]) => s.category))];
  const categoryChips = categories
    .map(
      (cat) =>
        `<button class="chip" type="button" data-filter="${escapeHtml(cat)}" aria-pressed="false">${escapeHtml(cat)}</button>`
    )
    .join("");
  const cards = entries
    .map(
      ([id, s]) => {
        const thumb = s.thumb || `/assets/sounds/${id}.webp`;
        return `<a class="card card--sound" href="/sounds/${id}/" data-category="${escapeHtml(s.category)}">
      <div class="card__body">
        <div class="card__row">
          <img class="card__thumb" src="${escapeHtml(thumb)}" alt="" width="56" height="56">
          <div>
            <span class="eyebrow">${escapeHtml(s.category)}</span>
            <h2>${escapeHtml(s.name)}</h2>
          </div>
        </div>
        <p>${escapeHtml(s.short)}</p>
      </div>
    </a>`;
      }
    )
    .join("");

  const soundCount = entries.length;
  const content = `<main class="section page-with-backdrop">
    <div class="page-backdrop" style="--backdrop-art:url(/assets/places/top-floor-in-the-rain.webp)" aria-hidden="true"><div class="page-backdrop__art"></div></div>
    <div class="section__inner">
      ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Sounds" }])}
      <div class="section__head">
        <span class="eyebrow">Sound Layers</span>
        <h1>Ambient Sound Layers &amp; Noise Stems</h1>
        <p>Every Hushfield Place is built from real, loop-trimmed recordings alongside synthesized color noise. Preview all ${soundCount} sounds ad-free in your browser, or install the app for screen-off mixes.</p>
      </div>
      <div class="filter-row" role="group" aria-label="Filter sounds by category" data-filter-group="sounds">
        <button class="chip is-active" type="button" data-filter="all" aria-pressed="true">All</button>
        ${categoryChips}
      </div>
      <div class="card-grid card-grid--sounds">${cards}</div>
      ${renderFilterScript("sounds", "card.dataset.category === val")}
      <div style="margin-top:var(--space-xl)">
        <span class="eyebrow">Explore more</span>
        ${renderLinkRow(
          [
            { href: "/places/", label: "Browse Ambient Places" },
            { href: "/mix/", label: "Custom Sound Mixer" },
            { href: "/noise-generator/", label: "Noise Lab" },
            { href: "/focus-timer/", label: "Focus Timer" },
            { href: "/for/sleep/", label: "For Sleep" },
            { href: "/for/focus/", label: "For Focus" },
            { href: "/for/noise-masking/", label: "Noise Masking" },
            { href: "/for/relax/", label: "For Relaxation" }
          ],
          "Explore places, tools, and use cases"
        )}
      </div>
    </div>
  </main>${renderGetBand({ placement: "sounds_index" })}`;

  const description =
    `Preview ${soundCount} ambient sound layers and synthesized color noise profiles (rain, pink, white & brown noise, firelight, and ocean surf) in your browser, or mix screen-off in Hushfield.`;
  const jsonLd = graphSchema(
    {
      "@type": "CollectionPage",
      name: "Ambient Sound Layers & Noise Stems",
      description,
      url: `${SITE.domain}/sounds/`
    },
    breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Sounds", path: "/sounds/" }
    ])
  );

  return {
    path: "/sounds/",
    html: renderLayout({
      title: "Ambient Sound Layers & Noise Stems",
      description,
      path: "/sounds/",
      bodyAttrs: 'data-atmosphere="sleep"',
      jsonLd,
      content
    })
  };
}

function buildSoundPages() {
  const entries = Object.entries(SOUNDS);
  return entries.map(([id, s]) => {
    const featuredIn = PLACES.filter((p) => p.layers.some(([lid]) => lid === id));
    const defaultPlace =
      featuredIn[0]?.id || (s.category === "Color Noise" ? "below-the-falls" : "corner-table-rain-outside");
    const atmosphere =
      featuredIn[0]?.intent ||
      (s.category === "Fire & Warmth"
        ? "relax"
        : s.category === "Indoor Spaces"
          ? "focus"
          : s.category === "Color Noise" || s.category === "Mechanical & Room"
            ? "mask"
            : "sleep");
    const sameCategoryIds = entries
      .filter(([oid, os]) => oid !== id && os.category === s.category)
      .slice(0, 3)
      .map(([oid]) => oid);
    const relatedSoundIds = sameCategoryIds.length ? sameCategoryIds : COMPLEMENTARY_SOUNDS[id] || [];
    const relatedSoundsHeading = sameCategoryIds.length ? `More in ${s.category}` : "Pairs well with";
    const sameCategory = relatedSoundIds
      .filter((oid) => SOUNDS[oid])
      .map((oid) => renderSoundCard(oid, SOUNDS[oid]))
      .join("");

    const soundUseCase = INTENT_USE_CASE[atmosphere] || INTENT_USE_CASE.sleep;
    const soundLinks = [
      { href: `/mix/?p=sound-${id}`, label: "Open in Sound Mixer", btn: true },
      ...(atmosphere === "mask" || s.category === "Color Noise"
        ? [{ href: "/noise-generator/", label: "Noise Lab", btn: true }]
        : []),
      ...(atmosphere === "focus" ? [{ href: "/focus-timer/", label: "Focus Timer", btn: true }] : []),
      soundUseCase,
      ...(atmosphere !== "sleep" ? [INTENT_USE_CASE.sleep] : [INTENT_USE_CASE.mask]),
      ...(s.synth ? [INTENT_USE_CASE.focus] : [])
    ];

    const fallbackPlaces = featuredIn.length
      ? []
      : PLACES.filter((p) => p.intent === atmosphere || p.also.includes(atmosphere)).slice(0, 3);

    const content = `<main>
      <section class="hero hero--compact" aria-labelledby="sound-h">
        <div class="hero__art" style="background-image:url(/assets/places/${defaultPlace}.webp)"></div>
        <div class="hero__inner">
          <div>
            ${renderBreadcrumbs([
              { label: "Home", href: "/" },
              { label: "Sounds", href: "/sounds/" },
              { label: s.name }
            ])}
            <span class="pill">${escapeHtml(s.category)}</span>
            <h1 id="sound-h">${escapeHtml(s.name)}</h1>
            <p class="hero__lede">${escapeHtml(s.character)}</p>
            <div class="hero__ctas">${renderStoreButtons(`sound_${id}`)}</div>
          </div>
          ${renderPlayDial(s.name, `Play ${s.name}`)}
        </div>
      </section>

      <section class="section" aria-labelledby="mix-sound-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Interactive preview</span>
            <h2 id="mix-sound-h">Preview ${escapeHtml(s.name)} with other sounds</h2>
          </div>
          ${renderMixerSheet(s.name, 1, true, { title: "Build your mix", wide: true })}
          ${renderLinkRow(soundLinks, "Tools and use cases for this sound")}
        </div>
      </section>

      ${
        featuredIn.length
          ? `<section class="section" aria-labelledby="places-in-h">
              <div class="section__inner">
                <div class="section__head">
                  <span class="eyebrow">Featured in</span>
                  <h2 id="places-in-h">Places using ${escapeHtml(s.name)}</h2>
                </div>
                <div class="card-grid card-grid--curated">${featuredIn.map((p) => renderPlaceCard(p)).join("")}</div>
              </div>
            </section>`
          : `<section class="section" aria-labelledby="places-in-h">
              <div class="section__inner">
                <div class="section__head">
                  <span class="eyebrow">Layer it anywhere</span>
                  <h2 id="places-in-h">Where to use ${escapeHtml(s.name)}</h2>
                  <p>${escapeHtml(s.name)} is a standalone ${s.synth ? "synthesized Web Audio profile" : "layer"} included in your 30-minute daily ad-free browser allowance. Blend it into any room in the <a href="/mix/?p=sound-${id}" style="color:var(--color-link)">Sound Mixer</a>${s.category === "Color Noise" ? ` or shape it with the warmth filter in <a href="/noise-generator/" style="color:var(--color-link)">Noise Lab</a>` : ""}, or layer over these Places.</p>
                </div>
                <div class="card-grid card-grid--curated">${fallbackPlaces.map((p) => renderPlaceCard(p)).join("")}</div>
              </div>
            </section>`
      }

      ${
        sameCategory
          ? `<section class="section" aria-labelledby="rel-sound-h">
              <div class="section__inner">
                <div class="section__head">
                  <span class="eyebrow">${escapeHtml(relatedSoundsHeading)}</span>
                  <h2 id="rel-sound-h">Related Sounds</h2>
                </div>
                <div class="card-grid card-grid--curated">${sameCategory}</div>
              </div>
            </section>`
          : ""
      }

      ${renderGetBand({
        heading: `Keep ${s.name} playing, screen off.`,
        lede: `Preview ${s.name} ad-free in your browser, or download it for offline playback, 4-layer saving, and a 15m to 2h fade-out timer in Hushfield.`,
        placement: `sound_bottom_${id}`
      })}
    </main>`;

    const thumbPath = s.thumb || `/assets/sounds/${id}.webp`;
    const audioNode = {
      "@type": "AudioObject",
      name: `${s.name} · Hushfield`,
      description: `${s.short}. ${s.character}`,
      url: `${SITE.domain}/sounds/${id}/`,
      thumbnailUrl: `${SITE.domain}${thumbPath}`
    };
    if (!s.synth) {
      audioNode.contentUrl = `${SITE.domain}/assets/sounds/${id}.m4a`;
      audioNode.encodingFormat = "audio/mp4";
    }
    const jsonLd = graphSchema(
      audioNode,
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Sounds", path: "/sounds/" },
        { name: s.name, path: `/sounds/${id}/` }
      ])
    );

    // Preload this single sound via inline script hydration once Hush loads
    return {
      path: `/sounds/${id}/`,
      html: renderLayout({
        title: s.seoTitle || `${s.name} · Ambient Sound Layer`,
        description: s.metaDesc || `${s.short}. ${s.character}`,
        path: `/sounds/${id}/`,
        overlayHeader: true,
        hasPlayer: true,
        defaultPlace,
        bodyAttrs: `data-default-sound="${escapeHtml(id)}" data-atmosphere="${escapeHtml(atmosphere)}"`,
        extraScripts: ["/scripts/sound-init.js"],
        jsonLd,
        content
      })
    };
  });
}

function buildUseCasePages() {
  return USE_CASES.map((uc) => {
    const matchedPlaces = PLACES.filter(
      (p) => uc.intents.includes(p.intent) || p.also.some((a) => uc.intents.includes(a))
    ).sort((a, b) => {
      const aPrimary = uc.intents.includes(a.intent) ? 0 : 1;
      const bPrimary = uc.intents.includes(b.intent) ? 0 : 1;
      return aPrimary - bPrimary;
    });
    const defaultP = PLACES.find((p) => p.id === uc.defaultPlace) || matchedPlaces[0] || PLACES[0];

    const faqs = uc.faqs
      .map(
        (f) => `<details class="faq-item">
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>`
      )
      .join("");

    const otherUses = USE_CASES.filter((o) => o.id !== uc.id)
      .map(
        (o) => `<article class="card">
        <div class="card__body">
          <span class="eyebrow">Use case</span>
          <h3><a class="card__link" href="/for/${o.slug}/">${escapeHtml(o.title)}</a></h3>
          <p>${escapeHtml(o.cardSummary || o.metaDesc)}</p>
        </div>
      </article>`
      )
      .join("");

    const content = `<main>
      <section class="hero hero--compact" aria-labelledby="uc-h">
        <div class="hero__art" style="background-image:url(/assets/places/${defaultP.id}.webp)"></div>
        <div class="hero__inner">
          <div>
            ${renderBreadcrumbs([
              { label: "Home", href: "/" },
              { label: uc.title }
            ])}
            <h1 id="uc-h">${escapeHtml(uc.h1)}</h1>
            <p class="hero__lede">${escapeHtml(uc.intro)}</p>
            <div class="hero__ctas">${renderStoreButtons(`for_${uc.slug}`)}</div>
          </div>
          ${renderPlayDial(defaultP.name, `Play ${defaultP.name}`)}
        </div>
      </section>

      <section class="section" aria-labelledby="uc-places-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Recommended rooms</span>
            <h2 id="uc-places-h">${escapeHtml(uc.placesHeading)}</h2>
            <p>${uc.highlights.map(escapeHtml).join(" · ")}</p>
          </div>
          <div class="card-grid card-grid--curated">${matchedPlaces.map((p) => renderPlaceCard(p)).join("")}</div>
        </div>
      </section>

      <section class="section" aria-labelledby="uc-mix-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Interactive preview</span>
            <h2 id="uc-mix-h">${escapeHtml(uc.mixerHeading)}</h2>
          </div>
          ${renderMixerSheet(defaultP.name, defaultP.layers.length, true, { wide: true })}
          ${renderLinkRow(
            [
              { href: `/mix/?p=${defaultP.id}`, label: "Customize in Sound Mixer", btn: true },
              ...(uc.slug === "focus" || uc.slug === "concentration"
                ? [{ href: "/focus-timer/", label: "Open 5 to 30m Focus Timer", btn: true }]
                : [{ href: "/noise-generator/", label: "Open Noise Lab", btn: true }]),
              { href: "/places/", label: "Browse all Places" },
              { href: "/sounds/", label: "Browse all Sounds" }
            ],
            "Interactive tools and catalogs"
          )}
        </div>
      </section>

      <section class="section" aria-labelledby="uc-faq-h">
        <div class="section__inner">
          <div class="section__head"><h2 id="uc-faq-h">Common questions</h2></div>
          <div class="faq-list">${faqs}</div>
        </div>
      </section>

      <section class="section" aria-labelledby="uc-more-h">
        <div class="section__inner">
          <div class="section__head"><h2 id="uc-more-h">Explore other moments</h2></div>
          <div class="card-grid">${otherUses}</div>
        </div>
      </section>

      ${renderGetBand({ mode: uc.mode || "sleep", placement: `for_bottom_${uc.slug}` })}
    </main>`;

    const jsonLd = graphSchema(
      {
        "@type": "WebPage",
        name: uc.title,
        description: uc.metaDesc,
        url: `${SITE.domain}/for/${uc.slug}/`
      },
      {
        "@type": "FAQPage",
        mainEntity: uc.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a
          }
        }))
      },
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: uc.title, path: `/for/${uc.slug}/` }
      ])
    );

    return {
      path: `/for/${uc.slug}/`,
      html: renderLayout({
        title: uc.title,
        description: uc.metaDesc,
        path: `/for/${uc.slug}/`,
        ogImage: `${SITE.domain}/assets/places/${defaultP.id}.webp`,
        overlayHeader: true,
        hasPlayer: true,
        defaultPlace: defaultP.id,
        bodyAttrs: `data-atmosphere="${escapeHtml(uc.intents[0] || "sleep")}"`,
        jsonLd,
        content
      })
    };
  });
}

function buildComparisonPages() {
  return COMPARISONS.map((c) => {
    const defaultP = PLACES.find((p) => p.id === c.defaultPlace) || PLACES[0];
    const tableRows = c.rows
      .map(
        ([feat, them, us]) => `<tr>
          <td><b>${escapeHtml(feat)}</b></td>
          <td>${escapeHtml(them)}</td>
          <td>${escapeHtml(us)}</td>
        </tr>`
      )
      .join("");

    const otherComps = COMPARISONS.filter((o) => o.slug !== c.slug)
      .map(
        (o) => `<article class="card">
        <div class="card__body">
          <span class="eyebrow">Comparison</span>
          <h3><a class="card__link" href="/compare/${o.slug}/">Hushfield vs ${escapeHtml(o.competitor)}</a></h3>
          <p>${escapeHtml(o.cardSummary || o.metaDesc)}</p>
        </div>
      </article>`
      )
      .join("");

    const featuredPlaces = [
      "apartment-after-midnight",
      "empty-office-rain-outside",
      "corner-table-rain-outside"
    ]
      .map((pid) => PLACES.find((p) => p.id === pid))
      .filter(Boolean)
      .map((p) => renderPlaceCard(p))
      .join("");

    const content = `<main>
      <section class="hero hero--compact" aria-labelledby="comp-h">
        <div class="hero__art" style="background-image:url(/assets/places/${defaultP.id}.webp)"></div>
        <div class="hero__inner">
          <div>
            ${renderBreadcrumbs([
              { label: "Home", href: "/" },
              { label: `vs ${c.competitor}` }
            ])}
            <h1 id="comp-h">${escapeHtml(c.h1)}</h1>
            <p class="hero__lede">${escapeHtml(c.summary)}</p>
            <div class="hero__ctas">${renderStoreButtons(`compare_${c.slug}`)}</div>
          </div>
          ${renderPlayDial(defaultP.name, `Try ${defaultP.name}`)}
        </div>
      </section>

      <section class="section" aria-labelledby="table-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Side by side</span>
            <h2 id="table-h">Hushfield vs ${escapeHtml(c.competitor)}</h2>
          </div>
          <div class="compare-wrap">
            <table class="compare-table">
              <thead>
                <tr><th>Feature</th><th>${escapeHtml(c.competitor)}</th><th>Hushfield</th></tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="section" aria-labelledby="comp-try-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Interactive preview</span>
            <h2 id="comp-try-h">Preview the 4-layer mixer right here</h2>
          </div>
          ${renderMixerSheet(defaultP.name, defaultP.layers.length, true, { wide: true })}
          ${renderLinkRow(
            [
              { href: `/mix/?p=${defaultP.id}`, label: "Customize in Sound Mixer", btn: true },
              { href: "/noise-generator/", label: "Noise Lab" },
              { href: "/focus-timer/", label: "Focus Timer" },
              { href: "/places/", label: "Browse Places" },
              { href: "/sounds/", label: "Browse Sounds" },
              { href: "/for/sleep/", label: "For Sleep" },
              { href: "/for/focus/", label: "For Focus" }
            ],
            "Explore Hushfield tools and rooms"
          )}
        </div>
      </section>

      <section class="section" aria-labelledby="comp-places-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Listen before you install</span>
            <h2 id="comp-places-h">Featured Places to preview</h2>
          </div>
          <div class="card-grid card-grid--curated">${featuredPlaces}</div>
        </div>
      </section>

      <section class="section" aria-labelledby="comp-more-h">
        <div class="section__inner">
          <div class="section__head"><h2 id="comp-more-h">More comparisons</h2></div>
          <div class="card-grid card-grid--curated">${otherComps}</div>
        </div>
      </section>

      ${renderGetBand({ mode: c.mode || "sleep", placement: `compare_bottom_${c.slug}` })}
    </main>`;

    const jsonLd = graphSchema(
      {
        "@type": "WebPage",
        name: c.title,
        description: c.metaDesc,
        url: `${SITE.domain}/compare/${c.slug}/`
      },
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: `vs ${c.competitor}`, path: `/compare/${c.slug}/` }
      ])
    );

    return {
      path: `/compare/${c.slug}/`,
      html: renderLayout({
        title: c.title,
        description: c.metaDesc,
        path: `/compare/${c.slug}/`,
        ogImage: `${SITE.domain}/assets/places/${defaultP.id}.webp`,
        overlayHeader: true,
        hasPlayer: true,
        defaultPlace: defaultP.id,
        bodyAttrs: `data-atmosphere="${escapeHtml(c.slug === "noisli-alternative" ? "focus" : defaultP.intent)}"`,
        jsonLd,
        content
      })
    };
  });
}

export function buildAcquisitionPages() {
  return [
    buildPlacesIndex(),
    ...buildPlacePages(),
    buildSoundsIndex(),
    ...buildSoundPages(),
    ...buildUseCasePages(),
    ...buildComparisonPages()
  ];
}
