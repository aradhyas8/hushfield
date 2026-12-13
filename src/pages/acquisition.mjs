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

function renderSoundCard(id, s, tag) {
  const label = tag === undefined ? s.category : tag;
  return `<li><a class="ed-row" href="/sounds/${id}/" data-sound-row data-category="${escapeHtml(s.category)}">
    <span class="ed-row__body">
      <span class="ed-row__name">${escapeHtml(s.name)}</span>
      <span class="ed-row__meta">${escapeHtml(s.short)}</span>
    </span>
    ${label ? `<span class="ed-row__tag">${escapeHtml(label)}</span>` : ""}
  </a></li>`;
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

function renderFilterScript(groupName, matchFnBody) {
  return `<script>
(() => {
  const row = document.querySelector('[data-filter-group="${groupName}"]');
  if (!row) return;
  // Grouped targets (sounds directory): filter rows anywhere under the
  // wrapper named by data-filter-target, and drop now-empty group sections.
  // Without it, the original single-grid behaviour below is unchanged.
  const targetSel = row.dataset.filterTarget;
  const grid = targetSel ? document.querySelector(targetSel) : row.nextElementSibling;
  if (!grid) return;
  const chips = Array.from(row.querySelectorAll('[data-filter]'));
  const cards = Array.from(grid.querySelectorAll(targetSel ? '[data-category]' : ':scope > .card'));
  const statusEl = document.querySelector('[data-filter-status="${groupName}"]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cs = getComputedStyle(document.documentElement);
  const duration = parseFloat(cs.getPropertyValue('--dur-short')) || 220;
  const easing = cs.getPropertyValue('--ease-out').trim() || 'cubic-bezier(0.16,1,0.3,1)';
  row.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    const val = btn.dataset.filter;
    chips.forEach((c) => {
      const active = c === btn;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (targetSel) {
      let visible = 0;
      cards.forEach((card) => {
        card.hidden = val !== 'all' && !(${matchFnBody});
        if (!card.hidden) visible += 1;
      });
      grid.querySelectorAll('[data-filter-group-section]').forEach((sec) => {
        sec.hidden = !sec.querySelector('[data-category]:not([hidden])');
      });
      if (statusEl) statusEl.textContent = visible === cards.length ? '' : visible + ' of ' + cards.length + ' sounds';
      return;
    }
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
  const cards = PLACES.map((p) => renderPlaceCard(p, "h2")).join("");
  const intentChips = INTENTS.map(
    (i) =>
      `<button class="chip" type="button" data-filter="${escapeHtml(i.id)}" aria-pressed="false">${escapeHtml(i.id === "mask" ? "Mask" : i.name)}</button>`
  ).join("");
  const content = `<main class="section page-with-backdrop">
    <div class="page-backdrop" style="--backdrop-art:url(/assets/places/corner-table-rain-outside.webp)" aria-hidden="true"><div class="page-backdrop__art"></div></div>
    <div class="section__inner">
      ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Places" }])}
      <div class="section__head">
        <span class="eyebrow">Web Preview Catalog</span>
        <h1>Ambient Soundscapes &amp; Virtual Rooms</h1>
        <p>Listen across 12 starter Places with 30 minutes of shared daily ad-free playback and no account. Install Hushfield on iOS and Android for screen-off playback, offline downloads, and a growing library.</p>
      </div>
      <div class="filter-row" role="group" aria-label="Filter places by intent" data-filter-group="places">
        <button class="chip is-active" type="button" data-filter="all" aria-pressed="true">All</button>
        ${intentChips}
      </div>
      <div class="card-grid">${cards}</div>
      ${renderFilterScript("places", "card.dataset.intent === val || (card.dataset.also || '').split(',').includes(val)")}
      <div style="margin-top:var(--space-xl)">
        <span class="eyebrow">Explore more</span>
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
    </div>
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
      content
    })
  };
}

function buildPlacePages() {
  return PLACES.map((p) => {
    const layerLinks = p.layers
      .map(([soundId, vol]) => {
        const s = SOUNDS[soundId];
        return `<a class="card card--sound" href="/sounds/${soundId}/">
          <div class="card__body">
            <div class="card__row">
              <img class="card__thumb" src="/assets/sounds/${soundId}.webp" alt="" width="56" height="56">
              <div>
                <span class="eyebrow">${Math.round(vol * 100)}% default level</span>
                <h3>${escapeHtml(s.name)}</h3>
              </div>
            </div>
            <p>${escapeHtml(s.short)}</p>
          </div>
        </a>`;
      })
      .join("");

    const placeIntents = [...new Set([p.intent, ...p.also])];
    const placeLinks = [
      { href: `/mix/?p=${p.id}`, label: "Customize in Sound Mixer", btn: true },
      ...(placeIntents.includes("focus") || placeIntents.includes("mask")
        ? [{ href: "/focus-timer/", label: "Pair with Focus Timer", btn: true }]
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
    const related = [...primaryRelated, ...secondaryRelated]
      .slice(0, 3)
      .map((other) => renderPlaceCard(other))
      .join("");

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

    const content = `<main>
      <section class="hero hero--compact" aria-labelledby="place-h">
        <div class="hero__art" style="background-image:url(/assets/places/${p.id}.webp)"></div>
        <div class="hero__inner">
          <div>
            ${renderBreadcrumbs([
              { label: "Home", href: "/" },
              { label: "Places", href: "/places/" },
              { label: p.name }
            ])}
            <span class="pill">${escapeHtml(p.intent)} · ${escapeHtml(p.duration)}</span>
            <h1 id="place-h">${escapeHtml(p.name)}</h1>
            <p class="hero__lede">${escapeHtml(p.desc)}</p>
            <div class="hero__ctas">${renderStoreButtons(`place_${p.id}`)}</div>
          </div>
          ${renderPlayDial(p.name, `Play ${p.name}`)}
        </div>
      </section>

      <section class="section" aria-labelledby="mix-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Interactive Preview</span>
            <h2 id="mix-h">Preview ${escapeHtml(p.name)}</h2>
            <p>Adjust any layer below or blend up to four sounds. Install Hushfield on iOS and Android to save custom mixes on-device.</p>
          </div>
          ${renderMixerSheet(p.name, p.layers.length, true, { wide: true })}
          ${renderLinkRow(placeLinks, "Tools and related use cases")}
        </div>
      </section>

      <section class="section" aria-labelledby="layers-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Inside this Place</span>
            <h2 id="layers-h">Sound layers in this room</h2>
          </div>
          <div class="card-grid card-grid--curated">${layerLinks}</div>
        </div>
      </section>

      <section class="section" aria-labelledby="related-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Similar atmospheres</span>
            <h2 id="related-h">Related Places</h2>
          </div>
          <div class="card-grid card-grid--curated">${related.length ? related : ""}</div>
        </div>
      </section>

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
        `<button class="ed-textbtn snd-filter" type="button" data-filter="${escapeHtml(cat)}" aria-pressed="false">${escapeHtml(cat)}</button>`
    )
    .join("");
  const featuredCount = (id) => PLACES.filter((p) => p.layers.some(([lid]) => lid === id)).length;
  const groups = categories
    .map((cat) => {
      const slug = cat.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const rows = entries
        .filter(([, s]) => s.category === cat)
        .map(([id, s]) => {
          const n = featuredCount(id);
          return renderSoundCard(id, s, n ? `${n} Place${n === 1 ? "" : "s"}` : "");
        })
        .join("");
      return `<section class="snd-group" data-filter-group-section aria-labelledby="snd-cat-${slug}">
        <h2 id="snd-cat-${slug}" class="snd-group__h ed-rv">${escapeHtml(cat)}</h2>
        <ol class="ed-index ed-index--plain">${rows}</ol>
      </section>`;
    })
    .join("");

  const soundCount = entries.length;
  const content = `<main class="page snd">
    <section class="ed-hero ed-hero--short" aria-labelledby="sounds-h">
      <div class="ed-hero__art" style="background-image:url(/assets/places/top-floor-in-the-rain.webp)"></div>
      <div class="ed-hero__inner">
        <div class="ed-crumbs">${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Sounds" }])}</div>
        <h1 id="sounds-h" class="ed-hero__title">Ambient Sound Layers &amp; Noise Stems</h1>
        <p class="ed-hero__lede">Every Hushfield Place is built from real, loop-trimmed recordings alongside synthesized color noise. Preview all ${soundCount} sounds ad-free in your browser, or install the app for screen-off mixes.</p>
      </div>
    </section>

    <section class="ed-section" aria-labelledby="sounds-index-h">
      <div class="ed-head ed-rv">
        <h2 id="sounds-index-h">Every layer, by kind</h2>
        <p>Filter by category, then choose a sound. Each one opens with its own preview, the Places it plays in, and the rooms it pairs with.</p>
      </div>
      <div class="snd-filters" role="group" aria-label="Filter sounds by category" data-filter-group="sounds" data-filter-target="#sounds-index">
        <button class="ed-textbtn snd-filter is-active" type="button" data-filter="all" aria-pressed="true">All</button>
        ${categoryChips}
      </div>
      <p class="ed-status snd-filter-status" data-filter-status="sounds" role="status"></p>
      <div id="sounds-index">${groups}</div>
      ${renderFilterScript("sounds", "card.dataset.category === val")}
    </section>

    <section class="ed-section" aria-labelledby="sounds-more-h">
      <div class="ed-head ed-rv">
        <h2 id="sounds-more-h">Explore more</h2>
        <p>Places built from these layers, and the tools for shaping them.</p>
      </div>
      <div class="ed-quiet ed-rv">${renderLinkRow(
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
      )}</div>
    </section>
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
      overlayHeader: true,
      extraStyles: ["/styles/sounds.css"],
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
    const intentName = (pid) => INTENTS.find((i) => i.id === pid)?.name || pid;
    const placesForIndex = featuredIn.length ? featuredIn : fallbackPlaces;
    const placesHeading = featuredIn.length ? `Places with ${s.name}` : `Where to use ${s.name}`;
    const placeRows = placesForIndex
      .map((p) => {
        const layer = p.layers.find(([lid]) => lid === id);
        const pct = layer ? Math.round(layer[1] * 100) : null;
        return `<li><a class="ed-row" href="/places/${p.id}/">
          <span class="ed-row__body">
            <span class="ed-row__name">${escapeHtml(p.name)}</span>
            <span class="ed-row__meta">${escapeHtml(p.short)}${pct ? ` · ${pct}% in the mix` : ""}</span>
          </span>
          <span class="ed-row__tag">${escapeHtml(intentName(p.intent))}</span>
        </a></li>`;
      })
      .join("");
    const placeLinksSentence = featuredIn
      .map((p) => `<a class="snd-inlink" href="/places/${p.id}/">${escapeHtml(p.name)}</a>`)
      .join(", ");
    const relatedLinksSentence = relatedSoundIds
      .filter((oid) => SOUNDS[oid])
      .map((oid) => `<a class="snd-inlink" href="/sounds/${oid}/">${escapeHtml(SOUNDS[oid].name)}</a>`)
      .join(", ");

    const content = `<main class="page snd">
      <section class="hero ed-hero ed-hero--short" aria-labelledby="sound-h">
        <div class="hero__art ed-hero__art snd-hero__art" style="background-image:url(/assets/places/${defaultPlace}.webp)"></div>
        <div class="ed-hero__inner">
          <div class="ed-crumbs">${renderBreadcrumbs([
            { label: "Home", href: "/" },
            { label: "Sounds", href: "/sounds/" },
            { label: s.name }
          ])}</div>
          <p class="ed-eyebrow">${escapeHtml(s.category)}</p>
          <h1 id="sound-h" class="ed-hero__title">${escapeHtml(s.name)}</h1>
          <p class="ed-hero__lede">${escapeHtml(s.character)}</p>
          <div class="snd-tunerow">
            <button class="ed-tune snd-tune" type="button" data-toggle-play aria-pressed="false" aria-label="Play ${escapeHtml(s.name)}">
              <svg class="ed-tune__play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
              <svg class="ed-tune__pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
            </button>
            <p class="ed-status snd-status" data-dial-label><b>${escapeHtml(s.name)}</b>Tap to preview</p>
          </div>
          <div class="snd-hero__stores">${renderStoreButtons(`sound_${id}`)}</div>
        </div>
      </section>

      <section class="ed-section" aria-labelledby="mix-sound-h">
        <div class="ed-head ed-rv">
          <h2 id="mix-sound-h">Preview ${escapeHtml(s.name)} with other sounds</h2>
          <p>Adjust any layer below or blend up to four sounds. Install Hushfield on iOS and Android to save custom mixes on-device.</p>
        </div>
        <div class="ed-rv">
          ${renderMixerSheet(s.name, 1, true, { title: "Build your mix", wide: true })}
          <div class="ed-quiet snd-quiet">${renderLinkRow(soundLinks, "Tools and use cases for this sound")}</div>
        </div>
      </section>

      <section class="ed-section" aria-labelledby="places-in-h">
        <div class="ed-head ed-rv">
          <h2 id="places-in-h">${escapeHtml(placesHeading)}</h2>
          <p>${
            featuredIn.length
              ? `${escapeHtml(s.name)} is already mixed into these rooms at Hushfield's chosen levels.`
              : `${escapeHtml(s.name)} is a standalone ${s.synth ? "synthesized Web Audio profile" : "layer"} included in your 30-minute daily ad-free browser allowance. Blend it into any room in the <a class="snd-inlink" href="/mix/?p=sound-${id}">Sound Mixer</a>${s.category === "Color Noise" ? ` or shape it with the warmth filter in <a class="snd-inlink" href="/noise-generator/">Noise Lab</a>` : ""}, or layer it over these Places.`
          }</p>
        </div>
        <ol class="ed-index ed-index--plain ed-rv">${placeRows}</ol>
      </section>

      ${
        sameCategory
          ? `<section class="ed-section" aria-labelledby="rel-sound-h">
              <div class="ed-head ed-rv">
                <h2 id="rel-sound-h">Related Sounds</h2>
                <p>${escapeHtml(relatedSoundsHeading)} — each opens with its own preview and Places.</p>
              </div>
              <ol class="ed-index ed-index--plain ed-rv">${sameCategory}</ol>
            </section>`
          : ""
      }

      <section class="ed-section" aria-labelledby="about-sound-h">
        <div class="ed-head ed-rv">
          <h2 id="about-sound-h">${escapeHtml(s.name)}, in brief</h2>
          <p>What this layer is, where it plays, and how to hear it here — no account needed.</p>
        </div>
        <div class="ed-prose ed-rv">
          <h3>What it is</h3>
          <p>${escapeHtml(s.character)}</p>
          <p>${escapeHtml(s.short)}. In the Hushfield library it sits in ${escapeHtml(s.category)}. Every Place is built by blending layers like this one, at levels chosen for the room.</p>
          <h3>Where it is used</h3>
          ${
            featuredIn.length
              ? `<p>It plays in ${placeLinksSentence}. Open any of those Places to hear it in context, or start from the preview above and blend it with other sounds instead.</p>`
              : `<p>It is not mixed into a starter Place yet. Blend it into any room in the <a class="snd-inlink" href="/mix/?p=sound-${id}">Sound Mixer</a>${s.category === "Color Noise" ? `, shape it with the warmth filter in <a class="snd-inlink" href="/noise-generator/">Noise Lab</a>,` : ","} or layer it over the Places listed above.</p>`
          }
          <h3>Hearing it here</h3>
          <p>The preview above draws on the same 30-minute daily browser allowance as every Place, with no account and no ads. When today's listening ends, the player says so plainly and points to the app — listening here returns at midnight. In Hushfield on iOS and Android, this layer plays screen-off, offline, and as one of up to four saved layers.</p>
          <h3>Pairing it</h3>
          <p>${relatedLinksSentence ? `Nearby in the library: ${relatedLinksSentence}. ` : ""}For the moment this sound suits best, see <a class="snd-inlink" href="${escapeHtml(soundUseCase.href)}">${escapeHtml(soundUseCase.label.replace(/^More ?/, ""))}</a>, and browse every layer in the <a class="snd-inlink" href="/sounds/">Sounds index</a>.</p>
        </div>
      </section>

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
        extraStyles: ["/styles/sounds.css"],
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
