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

/* ---------- Editorial guides (/for/, /compare/): shared pieces ---------- */
const INTENT_LABEL = Object.fromEntries(INTENTS.map((i) => [i.id, i.name]));

function renderTuneRow(place) {
  return `<div class="gui-tunerow">
    <button class="ed-tune" type="button" data-toggle-play data-ed-tune aria-pressed="false" aria-label="Play ${escapeHtml(place.name)}">
      <svg class="ed-tune__play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
      <svg class="ed-tune__pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
    </button>
    <p class="ed-status" data-gui-status role="status">Sound starts quietly.</p>
  </div>
  <p class="gui-capline" data-gui-capline hidden>Today’s listening here has ended. <a href="#get">Keep listening in the app</a> — listening here returns tomorrow.</p>`;
}

function renderGuidePlaces(places) {
  const rows = places
    .map(
      (p, i) => `<li><a class="ed-row${i === 0 ? " is-active" : ""}" href="/places/${p.id}/" data-gui-row="${p.id}">
        <span class="ed-row__lead num">${String(i + 1).padStart(2, "0")}</span>
        <span><span class="ed-row__name">${escapeHtml(p.name)}</span><span class="ed-row__meta">${escapeHtml(p.short)}</span></span>
        <span class="ed-row__tag">${escapeHtml(INTENT_LABEL[p.intent] || p.intent)}</span>
      </a></li>`
    )
    .join("");
  const imgs = places
    .map(
      (p, i) =>
        `<img data-ed-swap data-gui-art="${p.id}" src="/assets/places/${p.id}.webp" alt="" loading="lazy" decoding="async"${i === 0 ? ` class="is-cur"` : ""}>`
    )
    .join("");
  const first = places[0];
  return `<div class="gui-places ed-split ed-split--top">
    <ol class="ed-index">${rows}</ol>
    <div class="gui-figurecol ed-rv">
      <figure class="ed-figure ed-sticky gui-figure" aria-hidden="true">
        <div class="ed-figure__frame">${imgs}</div>
        <figcaption><b data-gui-cap-name>${escapeHtml(first.name)}</b><span data-gui-cap-meta>${escapeHtml(`${INTENT_LABEL[first.intent] || first.intent} · ${first.duration}`)}</span></figcaption>
      </figure>
    </div>
  </div>`;
}

const HOW_TO_USE = {
  sleep: [
    ["Tune in", "Start with {place} above, or choose a room below. Browser listening uses your 30 minutes for today, then resets at midnight."],
    ["Settle the level", "Bring rain or airflow up until the room sits steady over the street, then leave it a little quieter than you think you need."],
    ["Take it to bed", "In the app, {place} plays screen-off with a fade-out sleep timer from fifteen minutes to two hours."]
  ],
  focus: [
    ["Tune in", "Start with {place} above, or pick a quieter room below. Nothing here has lyrics to follow."],
    ["Blend the room", "Move the layer sliders below, soften the café murmur, or add brown noise until the room holds still."],
    ["Work in blocks", "Pair any room with the Focus Timer, for five to thirty minutes at a time."]
  ],
  concentration: [
    ["Tune in", "Start with {place} above. Rain and café sound give the desk a foreground to settle into."],
    ["Dial in texture", "Adjust up to four layers until chatter and room tone sit at the same level — enough texture, nothing competing."],
    ["Study in blocks", "Pair the room with the Focus Timer for five to thirty minute sessions."]
  ],
  relax: [
    ["Tune in", "Start with {place} above, or choose a warmer or wilder room below."],
    ["Warm, or quiet", "Bring fire crackle or surf forward for reading, then ease it back and let rain and stream carry the room."],
    ["Take it offline", "In the app, Places download for screen-off listening, with no account and no ads."]
  ],
  "noise-masking": [
    ["Tune in", "Start with {place} above — the densest room here, made to sit over traffic and thin walls."],
    ["Match your room", "Raise deep brown noise and steady airflow until voices lose their edges. Keep the top end gentle."],
    ["Shape it further", "Shape color noise in Noise Lab, or save a four-layer mix on your device in the app."]
  ]
};

function renderGuideScript() {
  return `<script>
  (() => {
    const init = () => {
      const H = window.Hush;
      if (H) {
        const btn = document.querySelector("[data-ed-tune]");
        const status = document.querySelector("[data-gui-status]");
        const cap = document.querySelector("[data-gui-capline]");
        if (btn) {
          const fmt = (sec) => {
            const s = Math.max(0, Math.ceil(sec));
            return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
          };
          const sync = () => {
            const st = H.state;
            btn.classList.toggle("is-playing", Boolean(st.playing));
            if (cap) cap.hidden = !st.capped;
            if (!status) return;
            status.textContent = st.capped
              ? "Today's listening here has ended."
              : st.loading
                ? "Opening the room…"
                : st.playing
                  ? st.place.name + " is playing. " + fmt(st.limit - st.used) + " left today."
                  : st.hasPlayed
                    ? st.place.name + " is paused. " + fmt(st.limit - st.used) + " left today."
                    : "Sound starts quietly.";
          };
          document.addEventListener("hush:change", sync);
          document.addEventListener("hush:tick", sync);
          document.addEventListener("hush:capped", sync);
          sync();
        }
      }
      const rows = [...document.querySelectorAll("[data-gui-row]")];
      const imgs = [...document.querySelectorAll("[data-gui-art]")];
      if (!rows.length || !imgs.length) return;
      const capName = document.querySelector("[data-gui-cap-name]");
      const capMeta = document.querySelector("[data-gui-cap-meta]");
      const places = Object.fromEntries((H ? H.catalog.places : []).map((p) => [p.id, p]));
      let cur = rows[0].dataset.guiRow;
      const show = (id) => {
        if (!id || !places[id]) return;
        cur = id;
        rows.forEach((r) => r.classList.toggle("is-active", r.dataset.guiRow === id));
        imgs.forEach((im) => im.classList.toggle("is-cur", im.dataset.guiArt === id));
        if (capName) capName.textContent = places[id].name;
        if (capMeta) capMeta.textContent = places[id].duration;
      };
      rows.forEach((r) => {
        r.addEventListener("mouseenter", () => show(r.dataset.guiRow));
        r.addEventListener("focus", () => show(r.dataset.guiRow));
      });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  })();
  </script>`;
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
        (o) => `<li><a class="ed-row" href="/for/${o.slug}/">
          <span><span class="ed-row__name">${escapeHtml(o.title)}</span><span class="ed-row__meta">${escapeHtml(o.cardSummary || o.metaDesc)}</span></span>
        </a></li>`
      )
      .join("");

    const steps = (HOW_TO_USE[uc.id] || [])
      .map(
        ([what, note], i) => `<li class="ed-rv">
          <span class="ed-step__lead num">${String(i + 1).padStart(2, "0")}</span>
          <p class="ed-step__what">${escapeHtml(what)}</p>
          <p class="ed-step__note">${escapeHtml(note.replaceAll("{place}", defaultP.name))}</p>
        </li>`
      )
      .join("");

    const content = `<main class="gui">
      <section class="hero ed-hero ed-hero--short" aria-labelledby="uc-h">
        <div class="ed-hero__art" style="background-image:url(/assets/places/${defaultP.id}.webp)"></div>
        <div class="ed-hero__inner">
          <div class="ed-crumbs">${renderBreadcrumbs([
            { label: "Home", href: "/" },
            { label: uc.title }
          ])}</div>
          <h1 id="uc-h" class="ed-hero__title">${escapeHtml(uc.h1)}</h1>
          <p class="ed-hero__lede">${escapeHtml(uc.intro)}</p>
          ${renderTuneRow(defaultP)}
          <div class="gui-hero__stores">${renderStoreButtons(`for_${uc.slug}`)}</div>
        </div>
      </section>

      <section class="ed-section" aria-labelledby="uc-places-h">
        <div class="ed-head ed-rv">
          <div>
            <p class="ed-eyebrow">Recommended rooms</p>
            <h2 id="uc-places-h">${escapeHtml(uc.placesHeading)}</h2>
          </div>
          <p>${uc.highlights.map(escapeHtml).join(" · ")}</p>
        </div>
        ${renderGuidePlaces(matchedPlaces)}
      </section>

      <section class="ed-section" aria-labelledby="uc-how-h">
        <div class="ed-head ed-rv">
          <h2 id="uc-how-h">How to use it</h2>
        </div>
        <ol class="ed-steps" style="--ed-cols:3">${steps}</ol>
      </section>

      <section class="ed-section" aria-labelledby="uc-mix-h">
        <div class="ed-head ed-rv">
          <div>
            <p class="ed-eyebrow">Interactive preview</p>
            <h2 id="uc-mix-h">${escapeHtml(uc.mixerHeading)}</h2>
          </div>
          <p>${escapeHtml(defaultP.name)} — adjust any layer, or blend up to four sounds.</p>
        </div>
        <div class="ed-rv">
          ${renderMixerSheet(defaultP.name, defaultP.layers.length, true, { wide: true })}
          <div class="ed-quiet">${renderLinkRow(
            [
              { href: `/mix/?p=${defaultP.id}`, label: "Customize in Sound Mixer" },
              ...(uc.slug === "focus" || uc.slug === "concentration"
                ? [{ href: "/focus-timer/", label: "Open 5 to 30m Focus Timer" }]
                : [{ href: "/noise-generator/", label: "Open Noise Lab" }]),
              { href: "/places/", label: "Browse all Places" },
              { href: "/sounds/", label: "Browse all Sounds" }
            ],
            "Interactive tools and catalogs"
          )}</div>
        </div>
      </section>

      <section class="ed-section" aria-labelledby="uc-faq-h">
        <div class="ed-head ed-rv">
          <h2 id="uc-faq-h">Common questions</h2>
        </div>
        <div class="gui-faqs ed-prose">${faqs}</div>
      </section>

      <section class="ed-section" aria-labelledby="uc-more-h">
        <div class="ed-head ed-rv">
          <h2 id="uc-more-h">Explore other moments</h2>
        </div>
        <ol class="ed-index ed-index--plain">${otherUses}</ol>
      </section>

      ${renderGuideScript()}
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
        extraStyles: ["/styles/guides.css"],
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
        (o) => `<li><a class="ed-row" href="/compare/${o.slug}/">
          <span><span class="ed-row__name">Hushfield vs ${escapeHtml(o.competitor)}</span><span class="ed-row__meta">${escapeHtml(o.cardSummary || o.metaDesc)}</span></span>
        </a></li>`
      )
      .join("");

    const featuredPlaces = [
      "apartment-after-midnight",
      "empty-office-rain-outside",
      "corner-table-rain-outside"
    ]
      .map((pid) => PLACES.find((p) => p.id === pid))
      .filter(Boolean);

    const content = `<main class="gui">
      <section class="hero ed-hero ed-hero--short" aria-labelledby="comp-h">
        <div class="ed-hero__art" style="background-image:url(/assets/places/${defaultP.id}.webp)"></div>
        <div class="ed-hero__inner">
          <div class="ed-crumbs">${renderBreadcrumbs([
            { label: "Home", href: "/" },
            { label: `vs ${c.competitor}` }
          ])}</div>
          <h1 id="comp-h" class="ed-hero__title">${escapeHtml(c.h1)}</h1>
          <p class="ed-hero__lede">${escapeHtml(c.summary)}</p>
          ${renderTuneRow(defaultP)}
          <div class="gui-hero__stores">${renderStoreButtons(`compare_${c.slug}`)}</div>
        </div>
      </section>

      <section class="ed-section" aria-labelledby="table-h">
        <div class="ed-head ed-rv">
          <div>
            <p class="ed-eyebrow">Side by side</p>
            <h2 id="table-h">Hushfield vs ${escapeHtml(c.competitor)}</h2>
          </div>
          <p>What each one is built for, in plain terms.</p>
        </div>
        <div class="ed-rv">
          <table class="compare-table">
            <thead>
              <tr><th scope="col">Feature</th><th scope="col">${escapeHtml(c.competitor)}</th><th scope="col">Hushfield</th></tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
          <div class="ed-prose" style="margin-top:var(--space-xl)">
            <p>How to read this table: Hushfield’s column describes the browser preview above and the app for iPhone and Android. ${escapeHtml(c.competitor)}’s column describes its main experience. Apps change their plans and features, so check ${escapeHtml(c.competitor)}’s own pages for its current detail — this table is about what each one is built for.</p>
          </div>
        </div>
      </section>

      <section class="ed-section" aria-labelledby="comp-try-h">
        <div class="ed-head ed-rv">
          <div>
            <p class="ed-eyebrow">Interactive preview</p>
            <h2 id="comp-try-h">Preview the 4-layer mixer right here</h2>
          </div>
          <p>${escapeHtml(defaultP.name)} — adjust any layer, or blend up to four sounds.</p>
        </div>
        <div class="ed-rv">
          ${renderMixerSheet(defaultP.name, defaultP.layers.length, true, { wide: true })}
          <div class="ed-quiet">${renderLinkRow(
            [
              { href: `/mix/?p=${defaultP.id}`, label: "Customize in Sound Mixer" },
              { href: "/noise-generator/", label: "Noise Lab" },
              { href: "/focus-timer/", label: "Focus Timer" },
              { href: "/places/", label: "Browse Places" },
              { href: "/sounds/", label: "Browse Sounds" },
              { href: "/for/sleep/", label: "For Sleep" },
              { href: "/for/focus/", label: "For Focus" }
            ],
            "Explore Hushfield tools and rooms"
          )}</div>
        </div>
      </section>

      <section class="ed-section" aria-labelledby="comp-places-h">
        <div class="ed-head ed-rv">
          <div>
            <p class="ed-eyebrow">Listen before you install</p>
            <h2 id="comp-places-h">Featured Places to preview</h2>
          </div>
          <p>Three rooms, straight from the catalogue.</p>
        </div>
        ${renderGuidePlaces(featuredPlaces)}
      </section>

      <section class="ed-section" aria-labelledby="comp-more-h">
        <div class="ed-head ed-rv">
          <h2 id="comp-more-h">More comparisons</h2>
        </div>
        <ol class="ed-index ed-index--plain">${otherComps}</ol>
      </section>

      ${renderGuideScript()}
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
        extraStyles: ["/styles/guides.css"],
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
