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


export function buildPlacesPages() {
  return [buildPlacesIndex(), ...buildPlacePages()];
}
