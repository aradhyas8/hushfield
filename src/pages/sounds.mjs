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

import { INTENT_USE_CASE, COMPLEMENTARY_SOUNDS, renderSoundCard, renderPlaceCard, renderFilterScript } from "./shared.mjs";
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


export function buildSoundsPages() {
  return [buildSoundsIndex(), ...buildSoundPages()];
}
