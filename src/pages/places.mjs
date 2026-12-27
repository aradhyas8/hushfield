import { PLACES, SOUNDS, INTENTS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { SCENES } from "../data/scenes.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderBreadcrumbs } from "../templates/components.mjs";
import {
  renderScene,
  renderSpot,
  renderPlay,
  renderAct,
  renderActs,
  renderLevel,
  renderBlend,
  renderBed,
  renderAbout
} from "../templates/scene.mjs";
import { INTENT_USE_CASE } from "./shared.mjs";

const HERO_RIGHT = new Set([
  "storm-on-the-roof",
  "room-above-a-wet-street",
  "fireside-rain-on-the-glass",
  "the-waters-edge"
]);

// Phone hero text sits on the dark pool; tweaked per place after screenshot checks.
const HERO_YM = {};

// One gentle curve from under the header down to near the bottom of the scene.
function gentleLine(endY, width) {
  const cx = width / 2;
  const pts = [];
  for (let y = 0; y < endY; y += 220) {
    pts.push([Math.round(cx + Math.sin(y / 540) * width * 0.02), y]);
  }
  pts.push([Math.round(cx + Math.sin(endY / 540) * width * 0.02), endY]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [Math.round(p1[0] + (p2[0] - p0[0]) / 6), Math.round(p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [Math.round(p2[0] - (p3[0] - p1[0]) / 6), Math.round(p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function relatedPlaces(p) {
  const primary = PLACES.filter(
    (other) => other.id !== p.id && (other.intent === p.intent || other.also.includes(p.intent))
  );
  const secondary = PLACES.filter(
    (other) =>
      other.id !== p.id &&
      !primary.includes(other) &&
      p.also.some((a) => other.intent === a || other.also.includes(a))
  );
  return [...primary, ...secondary].slice(0, 3);
}

const PERKS_SLEEP = [
  ["A sleep timer that fades", "Pick 15 minutes to 2 hours and the sound eases out on its own."],
  ["Screen-off & offline", "Keep your room playing all night with your phone locked or in airplane mode."],
  ["Mixes you keep", "Save custom 4-layer rooms on-device and return to them any night."],
  ["Places that live & grow", "Some Places subtly evolve as you listen, with new rooms arriving over time."]
];
const PERKS_FOCUS = [
  ["Full-length sessions, screen off", "Keep your workspace room playing without browser tab limits or screen lock cutoffs."],
  ["Offline work & travel", "Download Places for flights, trains, and quiet study anywhere."],
  ["Mixes you keep", "Save custom 4-layer focus rooms on-device and return to them anytime."],
  ["Places that live & grow", "Some Places subtly evolve as you listen, with new rooms arriving over time."]
];
const perksHtml = (perks) =>
  `<ul>${perks.map(([b, s]) => `<li><b>${escapeHtml(b)}</b><span> ${escapeHtml(s)}</span></li>`).join("")}</ul>`;

function placeAboutHtml(p) {
  const placeIntents = [...new Set([p.intent, ...p.also])];
  const intentName = INTENTS.find((i) => i.id === p.intent)?.name || p.intent;
  const guideLinks = [
    ...placeIntents.map((intent) => INTENT_USE_CASE[intent]).filter(Boolean),
    ...(placeIntents.includes("mask") ? [{ href: "/noise-generator/", label: "Noise Lab" }] : [])
  ]
    .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
    .join(" · ");
  const layerLine = p.layers
    .map(([soundId, vol]) => {
      const s = SOUNDS[soundId];
      return `<a href="/sounds/${soundId}/">${escapeHtml(s.name)}</a> (${Math.round(vol * 100)}% default level)`;
    })
    .join(", ");
  const isFocus = p.intent === "focus";
  return `
    ${renderBreadcrumbs([
      { label: "Home", href: "/" },
      { label: "Places", href: "/places/" },
      { label: p.name }
    ])}
    <p>${escapeHtml(p.desc)}</p>
    <p>${escapeHtml(intentName)} · ${escapeHtml(p.duration)}</p>
    <p>Adjust any layer below or blend up to four sounds. Install Hushfield on iOS and Android to save custom mixes on-device. Changes stay in this preview. <a href="#get">Save custom mixes on-device in the app →</a></p>
    <p>Inside this Place — Sound layers in this room: ${layerLine}.</p>
    <p>${guideLinks}</p>
    <p>Keep ${escapeHtml(p.name)} playing ad-free with your phone screen off, download it for offline travel, or set a 15m to 2h fade-out timer in Hushfield.</p>
    ${perksHtml(isFocus ? PERKS_FOCUS : PERKS_SLEEP)}
    ${renderActs([
      { icon: "apple", label: "Get it for iPhone", href: SITE.links.appStore, attrs: `data-link="appStore" data-placement="place_${p.id}" target="_blank" rel="noopener"` },
      { icon: "googlePlay", label: "Get it for Android", href: SITE.links.googlePlay, attrs: `data-link="googlePlay" data-placement="place_${p.id}" target="_blank" rel="noopener"` }
    ])}
    <p>Free to download · No account · No third-party ads · Optional Pro Access (3-day free trial on iOS Annual)</p>
    <p>Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>`;
}

function buildPlacePage(p) {
  const heroSide = HERO_RIGHT.has(p.id) ? "r" : "l";
  const opposite = (s) => (s === "l" ? "r" : "l");
  const layerSide = (k) => (k % 2 === 0 ? heroSide : opposite(heroSide));

  const spots = [
    renderSpot({
      y: 600,
      ym: HERO_YM[p.id] ?? 520,
      side: heroSide,
      className: "place-hero",
      html: `<h1 class="lead place-hero__name" id="place-h">${escapeHtml(p.name)}</h1><p class="quiet">${escapeHtml(p.short)}</p>${renderPlay({ label: "Listen here" })}`
    }),
    ...p.layers.map(([soundId, vol], k) => {
      const s = SOUNDS[soundId];
      return renderSpot({
        y: 1490 + 880 * k,
        ym: 880 * (k + 1) + 620,
        side: layerSide(k),
        className: "place-layer",
        html: `${renderLevel({ soundId, name: s.name, vol, short: s.short })}<div class="place-layer__about">${renderAct({
          icon: "expand",
          label: "About this sound",
          href: `/sounds/${soundId}/`
        })}</div>`
      });
    })
  ];

  const lastK = p.layers.length - 1;
  const placeIntents = [...new Set([p.intent, ...p.also])];
  spots.push(
    renderSpot({
      y: 1490 + 880 * lastK + 280,
      ym: 880 * (lastK + 1) + 620 + 330,
      side: layerSide(lastK),
      className: "place-acts",
      html: renderActs([
        { icon: "mix", label: "Open in Sound Mixer", href: `/mix/?p=${p.id}` },
        ...(placeIntents.includes("focus") || placeIntents.includes("mask")
          ? [{ icon: "clock", label: "Use with Focus Timer", href: "/focus-timer/" }]
          : []),
        { icon: "reset", label: "Reset", attrs: "data-reset" },
        { label: "Copy preview link", attrs: "data-copy-mix" }
      ])
    })
  );

  const endY = SCENES[p.id].h - 140;
  const related = relatedPlaces(p);

  const content = `<main class="places-page place-page">
    ${renderScene({
      id: p.id,
      line: gentleLine(endY, 1440),
      lineM: gentleLine(endY, 720),
      children: spots.join("")
    })}
    <section class="place-nearby" aria-labelledby="nearby-h">
      <h2 class="place-nearby__h" id="nearby-h">Nearby</h2>
      ${renderBlend({
        className: "place-nearby__blend",
        items: related.map((other) => ({
          art: other.id,
          href: `/places/${other.id}/`,
          name: other.name,
          short: other.short
        }))
      })}
    </section>
    ${renderBed({
      heading: p.intent === "focus" ? `Work inside ${p.name}.` : `Take ${p.name} to bed.`,
      placement: `place_bottom_${p.id}`
    })}
    ${renderAbout({ heading: `About ${p.name}`, html: placeAboutHtml(p) })}
  </main>`;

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
      extraStyles: ["/styles/pages/places.css"],
      jsonLd,
      content
    })
  };
}

const ROW_ASPECTS = ["4 / 5", "3 / 4", "5 / 6", "4 / 5"];
const ROW_SHIFTS = [0, 15, -5, 10];

function buildPlacesIndex() {
  const rows = [];
  for (let i = 0; i < PLACES.length; i += 3) rows.push(PLACES.slice(i, i + 3));

  const blendRows = rows
    .map((row, r) => {
      const intents = row.map((p) => [p.intent, ...p.also].join(",")).join(";");
      return `<div class="places-row" style="--shift:${ROW_SHIFTS[r % ROW_SHIFTS.length]};--row-ar:${ROW_ASPECTS[r % ROW_ASPECTS.length]};--rz:${rows.length - r}" data-intents="${escapeHtml(intents)}">${renderBlend({
        items: row.map((p) => ({ art: p.id, href: `/places/${p.id}/`, name: p.name, short: p.short }))
      })}</div>`;
    })
    .join("");

  const filters = [
    { id: "all", label: "All" },
    ...INTENTS.map((i) => ({ id: i.id, label: i.id === "mask" ? "Mask" : i.name }))
  ]
    .map(
      (f) =>
        `<button class="places-filter${f.id === "all" ? " is-active" : ""}" type="button" data-filter="${escapeHtml(f.id)}" aria-pressed="${f.id === "all" ? "true" : "false"}">${escapeHtml(f.label)}</button>`
    )
    .join("");

  const exploreActs = [
    { icon: "drop", label: `Browse ${Object.keys(SOUNDS).length} Sound Layers`, href: "/sounds/" },
    { icon: "mix", label: "Custom Sound Mixer", href: "/mix/" },
    { icon: "clock", label: "Focus Timer", href: "/focus-timer/" },
    { icon: "shield", label: "Noise Lab", href: "/noise-generator/" },
    { icon: "moon", label: "For Sleep", href: "/for/sleep/" },
    { icon: "compass", label: "For Focus", href: "/for/focus/" },
    { icon: "expand", label: "For Studying", href: "/for/concentration/" },
    { icon: "leaf", label: "For Relaxation", href: "/for/relax/" },
    { icon: "shield", label: "Noise Masking", href: "/for/noise-masking/" }
  ];

  const aboutHtml = `
    ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Places" }])}
    <p>Web Preview Catalog</p>
    <p>Listen across 12 starter Places with 30 minutes of shared daily ad-free playback and no account. Install Hushfield on iOS and Android for screen-off playback, offline downloads, and a growing library.</p>
    <p>Keep listening ad-free on iPhone or Android with your screen off, offline downloads, and a sleep timer that fades out gently.</p>
    ${perksHtml(PERKS_SLEEP)}
    <p>Free to download · No account · No third-party ads · Optional Pro Access (3-day free trial on iOS Annual)</p>
    <p>Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>`;

  const content = `<main class="places-page places-index">
    <div class="places-head">
      <h1 class="places-head__h">Choose a place.</h1>
      <div class="places-filters" role="group" aria-label="Filter places by intent" data-filter-group="places">${filters}</div>
    </div>
    ${blendRows}
    <section class="places-explore" aria-labelledby="explore-h">
      <h2 class="label" id="explore-h">Explore more</h2>
      ${renderActs(exploreActs)}
    </section>
    ${renderBed({ heading: "Take it to bed.", placement: "places_index" })}
    ${renderAbout({ heading: "Ambient Soundscapes & Virtual Rooms", html: aboutHtml })}
  </main>`;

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
      overlayHeader: true,
      extraStyles: ["/styles/pages/places.css"],
      extraScripts: ["/scripts/places.js"],
      jsonLd,
      content
    })
  };
}

export function buildPlacesPages() {
  return [buildPlacesIndex(), ...PLACES.map(buildPlacePage)];
}
