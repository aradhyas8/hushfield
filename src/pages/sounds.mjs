import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { ART_Y, placeArt } from "../data/scenes.mjs";
import { SOUND_ART } from "../data/sound-art.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderBreadcrumbs } from "../templates/components.mjs";
import { ICONS } from "../templates/icons.mjs";
import { renderAbout, renderActs, renderBed, renderBlend, renderPlay, renderScene, renderSpot } from "../templates/scene.mjs";
import { INTENT_USE_CASE, COMPLEMENTARY_SOUNDS } from "./shared.mjs";

// Mockup order/position (pages/gen.py "sounds"): y, phone ym, side, gold label, sound ids.
const GROUPS = [
  { y: 330, ym: 434, side: "l", label: "Rain and storms", ids: ["rainy-window", "heavy-rain", "city-rain-night", "heavy-rain-on-roof", "distant-thunder", "city-traffic-rain", "city-rain", "forest-after-rain", "soft-rain"] },
  { y: 1150, ym: 1532, side: "r", label: "Nature and night", ids: ["soft-wind", "subtle-crickets", "forest-at-night", "wind-through-trees"] },
  { y: 2030, ym: 2142, side: "r", label: "Fire and warmth", ids: ["fireplace-crackle"] },
  { y: 2560, ym: 2455, side: "l", label: "Indoor spaces", ids: ["coffee-shop-murmur", "quiet-library", "quiet-office-room", "crowd-murmur", "distant-night-city-hum"] },
  { y: 3230, ym: 3157, side: "r", label: "Mechanical and room", ids: ["night-train", "box-fan", "air-conditioner", "oscillating-fan"] },
  { y: 3790, ym: 3766, side: "l", label: "Water and coast", ids: ["close-ocean-waves", "forest-stream", "distant-ocean-surf", "distant-waterfall", "underwater-ambience"] },
  { y: 4540, ym: 4468, side: "c", label: "Ambient and tonal", ids: ["soft-synth-pad"] },
  { y: 5010, ym: 4782, side: "c", label: "Color noise", ids: ["soft-brown-noise", "white-noise", "pink-noise", "deep-brown-noise"] }
];
for (const g of GROUPS) for (const id of g.ids) if (!SOUNDS[id]) throw new Error(`Sounds index group references unknown sound ${id}`);
if (new Set(GROUPS.flatMap((g) => g.ids)).size !== Object.keys(SOUNDS).length) throw new Error("Sounds index groups must name every sound once");

const LINE = "M1090 0 C1094 120 1086 240 1100 400 S1130 760 1090 1000 S420 1200 400 1420 S640 1800 660 2100 S1090 2420 1110 2700 S520 3140 540 3400 S1010 3700 1010 3900 S1000 4100 1000 4262";
const LINE_M = "M545 0 C547 124 543 248 550 413 S565 784 545 1032 S210 1238 200 1465 S320 1858 330 2167 S545 2497 555 2786 S260 3240 270 3509 S505 3818 505 4025 S500 4231 500 4398";

function soundItem(id, lead) {
  const s = SOUNDS[id];
  const art = SOUND_ART[id]?.[0] || "corner-table-rain-outside";
  return `<div class="snd${lead ? " snd--lead" : ""}" data-snd="${escapeHtml(id)}">
    <span class="snd__pause" aria-hidden="true">${ICONS.pause}</span>
    <button class="snd__btn" type="button" data-sound-play="${escapeHtml(id)}" data-name="${escapeHtml(s.name)}" data-art="${escapeHtml(art)}" aria-pressed="false" aria-label="Play ${escapeHtml(s.name)}">${escapeHtml(s.name)}</button>
    <a class="snd__about" href="/sounds/${escapeHtml(id)}/" aria-label="About ${escapeHtml(s.name)}"><span class="snd__about-text">About</span><span class="snd__about-icon" aria-hidden="true">${ICONS.link}</span></a>
  </div>`;
}

function groupSpot(g) {
  const [leadId, ...rest] = g.ids;
  const restHtml = rest.length
    ? `<div class="snd__rest${g.side === "c" ? " snd__rest--row" : ""}">${rest.map((id) => soundItem(id, false)).join("")}</div>`
    : "";
  return renderSpot({
    y: g.y,
    ym: g.ym,
    side: g.side === "c" ? "c" : g.side,
    className: `snd-spot snd-spot--${g.side}`,
    html: `<div class="snd-group"><p class="label">${escapeHtml(g.label)}</p>${soundItem(leadId, true)}${restHtml}</div>`
  });
}

function buildSoundsIndex() {
  const entries = Object.entries(SOUNDS);
  const soundCount = entries.length;
  const spots = [
    renderSpot({ y: 150, ym: 185, side: "l", html: `<h1 class="sounds-h1">Every sound, on its own.</h1>` }),
    ...GROUPS.map(groupSpot),
    renderSpot({
      y: 5440,
      ym: 5390,
      side: "c",
      html: `<h2 class="sounds-end-h">Put four together.</h2>${renderActs([{ icon: "mix", label: "Open Sound Mixer", href: "/mix/" }])}`
    })
  ].join("");

  const aboutGroups = GROUPS.map((g) => {
    const lines = g.ids
      .map((id) => `<a href="/sounds/${escapeHtml(id)}/">${escapeHtml(SOUNDS[id].name)}</a>: ${escapeHtml(SOUNDS[id].short)}.`)
      .join(" ");
    return `<p><span class="label">${escapeHtml(g.label)}</span> ${lines}</p>`;
  }).join("");

  const content = `<main>${renderScene({ id: "sounds", line: LINE, lineM: LINE_M, ripples: true, children: spots })}
  ${renderBed({ placement: "sounds_index" })}
  ${renderAbout({
    heading: "Ambient Sound Layers & Noise Stems",
    html: `${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Sounds" }])}
    <p>Every Hushfield Place is built from real, loop-trimmed recordings alongside synthesized color noise. Preview all ${soundCount} sounds ad-free in your browser, or install the app for screen-off mixes.</p>
    ${aboutGroups}
    <p>Explore more</p>
    ${renderActs([
      { label: "Browse Ambient Places", href: "/places/" },
      { label: "Custom Sound Mixer", href: "/mix/" },
      { label: "Noise Lab", href: "/noise-generator/" },
      { label: "Focus Timer", href: "/focus-timer/" },
      { label: "For Sleep", href: "/for/sleep/" },
      { label: "For Focus", href: "/for/focus/" },
      { label: "Noise Masking", href: "/for/noise-masking/" },
      { label: "For Relaxation", href: "/for/relax/" }
    ])}`
  })}</main>`;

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
      hasPlayer: true,
      bodyAttrs: 'data-atmosphere="sleep"',
      extraStyles: ["/styles/pages/sounds.css"],
      extraScripts: ["/scripts/sounds.js"],
      jsonLd,
      content
    })
  };
}

// Color noise first views use the painted noise scene; x = white (left) to deep brown (right).
const NOISE_X = { "white-noise": 0, "pink-noise": 33, "soft-brown-noise": 66, "deep-brown-noise": 100 };

function firstView(id, s) {
  const isNoise = s.category === "Color Noise";
  const [artId, artX] = SOUND_ART[id] || ["corner-table-rain-outside", 50];
  const src = isNoise ? "/assets/scenes/noise-0.webp" : placeArt(artId);
  const srcM = isNoise ? "/assets/scenes/noise-0-m.webp" : placeArt(artId, true);
  const x = isNoise ? NOISE_X[id] ?? 50 : artX;
  const y = isNoise ? 50 : ART_Y[artId] ?? 50;
  return `<section class="first-view" aria-labelledby="sound-h">
    <div class="first-view__pic" aria-hidden="true"><picture><source media="(max-width: 700px)" srcset="${escapeHtml(srcM)}"><img src="${escapeHtml(src)}" alt="" fetchpriority="high" style="object-position:${x}% ${y}%"></picture></div>
    <div class="first-view__inner">
      <p class="label first-view__label">${escapeHtml(s.category)}</p>
      <h1 class="first-view__h" id="sound-h">${escapeHtml(s.name)}</h1>
      <p class="first-view__short">${escapeHtml(s.short)}</p>
      <div class="first-view__row">
        <span class="first-view__play"><span class="first-view__line" aria-hidden="true"></span>${renderPlay({ label: "Listen here" })}</span>
        ${renderActs([{ icon: "mix", label: "Open in Sound Mixer", href: `/mix/?p=sound-${escapeHtml(id)}` }])}
      </div>
    </div>
  </section>`;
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
    const relatedSounds = relatedSoundIds
      .filter((oid) => SOUNDS[oid])
      .map((oid) => `<a class="names__name" href="/sounds/${escapeHtml(oid)}/">${escapeHtml(SOUNDS[oid].name)}<small>${escapeHtml(SOUNDS[oid].short)}</small></a>`)
      .join("");

    const soundUseCase = INTENT_USE_CASE[atmosphere] || INTENT_USE_CASE.sleep;
    const soundLinks = [
      ...(atmosphere === "mask" || s.category === "Color Noise"
        ? [{ href: "/noise-generator/", label: "Noise Lab" }]
        : []),
      ...(atmosphere === "focus" ? [{ href: "/focus-timer/", label: "Focus Timer" }] : []),
      soundUseCase,
      ...(atmosphere !== "sleep" ? [INTENT_USE_CASE.sleep] : [INTENT_USE_CASE.mask]),
      ...(s.synth ? [INTENT_USE_CASE.focus] : [])
    ];

    const fallbackPlaces = featuredIn.length
      ? []
      : PLACES.filter((p) => p.intent === atmosphere || p.also.includes(atmosphere)).slice(0, 3);
    const heardPlaces = featuredIn.length ? featuredIn : fallbackPlaces;
    const artX = SOUND_ART[id]?.[1] ?? 50;
    const blend = renderBlend({
      items: heardPlaces.map((p) => ({ art: p.id, x: artX, href: `/places/${escapeHtml(p.id)}/`, name: p.name, short: p.short }))
    });

    const fallbackCopy = featuredIn.length
      ? `<p>You can hear ${escapeHtml(s.name)} in ${featuredIn.map((p) => `<a href="/places/${escapeHtml(p.id)}/">${escapeHtml(p.name)}</a>`).join(", ")}.</p>`
      : `<p>${escapeHtml(s.name)} is a standalone ${s.synth ? "synthesized Web Audio profile" : "layer"} included in your 30-minute daily ad-free browser allowance. Blend it into any room in the <a href="/mix/?p=sound-${escapeHtml(id)}">Sound Mixer</a>${s.category === "Color Noise" ? ` or shape it with the warmth filter in <a href="/noise-generator/">Noise Lab</a>` : ""}, or layer over these Places.</p>`;

    const content = `<main>
      ${firstView(id, s)}
      <div class="sound-rest">
        <div class="sound-rest__inner">
          ${relatedSounds ? `<section aria-labelledby="pairs-h"><h2 class="label" id="pairs-h">Pairs well with</h2><div class="sound-pairs">${relatedSounds}</div></section>` : ""}
          <section aria-labelledby="heard-h"><h2 class="label" id="heard-h">Heard in</h2>${blend}</section>
        </div>
      </div>
      ${renderBed({ heading: `Keep ${s.name} playing, screen off.`, placement: `sound_bottom_${id}` })}
      ${renderAbout({
        heading: `About ${s.name}`,
        html: `${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Sounds", href: "/sounds/" }, { label: s.name }])}
        <p>${escapeHtml(s.short)}. ${escapeHtml(s.character)}</p>
        ${fallbackCopy}
        <p>Preview ${escapeHtml(s.name)} ad-free in your browser, or download it for offline playback, 4-layer saving, and a 15m to 2h fade-out timer in Hushfield.</p>
        ${renderActs(soundLinks)}`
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
        extraStyles: ["/styles/pages/sounds.css"],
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
