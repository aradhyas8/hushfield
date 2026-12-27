import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { ART_Y, placeArt, sceneSlice } from "../data/scenes.mjs";
import { SOUND_ART } from "../data/sound-art.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderBreadcrumbs } from "../templates/components.mjs";
import { ICONS } from "../templates/icons.mjs";
import { renderAbout, renderActs, renderBed, renderBlend, renderPlay, renderScene, renderSpot } from "../templates/scene.mjs";
import { INTENT_USE_CASE, COMPLEMENTARY_SOUNDS } from "./shared.mjs";

// y is in desktop scene units, ym in phone units. The first id is the group's lead name.
const GROUPS = [
  { y: 330, ym: 330, side: "l", label: "Rain and storms", ids: ["rainy-window", "heavy-rain", "city-rain-night", "heavy-rain-on-roof", "distant-thunder", "city-traffic-rain", "city-rain", "forest-after-rain", "soft-rain"] },
  { y: 1150, ym: 1118, side: "r", className: "spot--under-moon", label: "Nature and night", ids: ["soft-wind", "subtle-crickets", "forest-at-night", "wind-through-trees"] },
  { y: 2030, ym: 2030, side: "r", label: "Fire and warmth", ids: ["fireplace-crackle"] },
  { y: 2560, ym: 2512, side: "l", label: "Indoor spaces", ids: ["coffee-shop-murmur", "quiet-library", "quiet-office-room", "crowd-murmur", "distant-night-city-hum"] },
  { y: 3230, ym: 3198, side: "r", label: "Mechanical and room", ids: ["night-train", "box-fan", "air-conditioner", "oscillating-fan"] },
  { y: 3790, ym: 3742, side: "l", label: "Water and coast", ids: ["close-ocean-waves", "forest-stream", "distant-ocean-surf", "distant-waterfall", "underwater-ambience"] },
  { y: 4540, ym: 4540, side: "c", label: "Ambient and tonal", ids: ["soft-synth-pad"] },
  { y: 5010, ym: 5010, side: "c", label: "Color noise", ids: ["soft-brown-noise", "white-noise", "pink-noise", "deep-brown-noise"] }
];
for (const g of GROUPS) for (const id of g.ids) if (!SOUNDS[id]) throw new Error(`Sounds index group references unknown sound ${id}`);
if (new Set(GROUPS.flatMap((g) => g.ids)).size !== Object.keys(SOUNDS).length) throw new Error("Sounds index groups must name every sound once");

const LINE = "M1154 140 C1158 220 1150 280 1160 400 S1170 760 1110 1000 S420 1200 400 1420 S640 1800 660 2100 S1090 2420 1110 2700 S520 3140 540 3400 S1010 3700 1010 3900 S1000 4100 1000 4262";
const LINE_M = "M534 300 C534 340 585 350 590 400 S600 700 588 880 C580 1120 90 1120 90 1420 S110 2000 100 2200 C100 2380 630 2320 630 2560 S640 2800 630 2940 C620 3140 90 3080 90 3300 S90 3480 100 3540 C110 3700 620 3580 630 3800 S505 4100 505 4262";

// The playing sound shows its pause circle before the name (sounds.css, sounds.js).
function soundItem(id, { side, lead = false }) {
  const { name } = SOUNDS[id];
  const button = `<button class="snd__btn" type="button" data-sound-play="${escapeHtml(id)}" data-name="${escapeHtml(name)}" data-art="${escapeHtml(SOUND_ART[id][0])}" aria-pressed="false" aria-label="Play ${escapeHtml(name)}"><span class="snd__pause" aria-hidden="true">${ICONS.pause}</span>${escapeHtml(name)}</button>`;
  const about = `<a class="snd__about" href="/sounds/${escapeHtml(id)}/" aria-label="About ${escapeHtml(name)}"><span class="snd__about-text">About</span><span class="snd__about-icon" aria-hidden="true">${ICONS.link}</span></a>`;
  return `<div class="snd${lead ? " snd--lead" : ""}">${side === "r" ? about + button : button + about}</div>`;
}

function groupSpot({ y, ym, side, className, label, ids: [leadId, ...rest] }) {
  const names = rest.map((id) => soundItem(id, { side })).join("");
  return renderSpot({
    y,
    ym,
    side,
    className,
    html: `<p class="label">${escapeHtml(label)}</p>${soundItem(leadId, { side, lead: true })}${names ? `<div class="snd-rest">${names}</div>` : ""}`
  });
}

const APP_NOTE = `<p>Optional Pro Access (3-day free trial on iOS Annual). Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>`;

// player-ui.js shows the dock only once a .hero element is off screen.
// Remove when it also handles pages without a .hero.
const dockMark = (modifier) => `<span class="hero dock-mark ${modifier}" aria-hidden="true"></span>`;

function buildSoundsIndex() {
  const entries = Object.entries(SOUNDS);
  const soundCount = entries.length;
  const spots = [
    renderSpot({ y: 150, ym: 134, side: "l", html: `<h1 class="sound-title">Every sound, on its own.</h1>` }),
    ...GROUPS.map(groupSpot),
    renderSpot({
      y: 5440,
      ym: 5440,
      side: "c",
      html: `<h2 class="bed__h" id="tune-h">Put four together.</h2>${renderActs([{ icon: "mix", label: "Open Sound Mixer", href: "/mix/" }])}`
    })
  ].join("");

  const aboutGroups = GROUPS.map((g) => {
    const lines = g.ids
      .map((id) => `<a href="/sounds/${escapeHtml(id)}/">${escapeHtml(SOUNDS[id].name)}</a>: ${escapeHtml(SOUNDS[id].short)}.`)
      .join(" ");
    return `<p><span class="label">${escapeHtml(g.label)}</span> ${lines}</p>`;
  }).join("");

  const content = `<main>${dockMark("dock-mark--off")}${renderScene({ id: "sounds", line: LINE, lineM: LINE_M, ripples: true, children: spots })}
  ${renderBed({ placement: "sounds_index" })}
  ${renderAbout({
    heading: "Ambient Sound Layers & Noise Stems",
    html: `${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Sounds" }])}
    <p>Every Hushfield Place is built from real, loop-trimmed recordings alongside synthesized color noise. Preview all ${soundCount} sounds ad-free in your browser, or install the app for screen-off mixes.</p>
    ${aboutGroups}
    ${APP_NOTE}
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
  const isNoise = id in NOISE_X;
  const [artId, artX] = SOUND_ART[id];
  const src = isNoise ? sceneSlice("noise", 0) : placeArt(artId);
  const srcM = isNoise ? sceneSlice("noise", 0, true) : placeArt(artId, true);
  const focus = isNoise ? `transform-origin:${NOISE_X[id]}% 50%` : `object-position:${artX}% ${ART_Y[artId]}%`;
  return `<section class="first-view" id="tune-h" aria-labelledby="sound-h">
    ${dockMark("dock-mark--view")}
    <picture class="first-view__pic${isNoise ? " first-view__pic--noise" : ""}" aria-hidden="true"><source media="(max-width: 700px)" srcset="${srcM}"><img src="${src}" alt="" fetchpriority="high" style="${focus}"></picture>
    <div class="first-view__text">
      <p class="label">${escapeHtml(s.category)}</p>
      <h1 class="sound-title" id="sound-h">${escapeHtml(s.name)}</h1>
      <p class="first-view__short">${escapeHtml(s.short)}</p>
      ${renderActs([{ icon: "mix", label: "Open in Sound Mixer", href: `/mix/?p=sound-${id}` }])}
    </div>
    <div class="first-view__side"><span class="first-view__line" aria-hidden="true"></span>${renderPlay({ label: "Listen here" })}</div>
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
    const blend = renderBlend({
      items: heardPlaces.map((p) => ({ art: p.id, href: `/places/${p.id}/`, name: p.name, short: p.short }))
    });

    const fallbackCopy = featuredIn.length
      ? `<p>You can hear ${escapeHtml(s.name)} in ${featuredIn.map((p) => `<a href="/places/${escapeHtml(p.id)}/">${escapeHtml(p.name)}</a>`).join(", ")}.</p>`
      : `<p>${escapeHtml(s.name)} is a standalone ${s.synth ? "synthesized Web Audio profile" : "layer"} included in your 30-minute daily ad-free browser allowance. Blend it into any room in the <a href="/mix/?p=sound-${escapeHtml(id)}">Sound Mixer</a>${s.category === "Color Noise" ? ` or shape it with the warmth filter in <a href="/noise-generator/">Noise Lab</a>` : ""}, or layer over these Places.</p>`;

    const content = `<main>
      ${firstView(id, s)}
      <div class="sound-rest">
        ${relatedSounds ? `<section aria-labelledby="pairs-h"><h2 class="label" id="pairs-h">Pairs well with</h2><div class="sound-pairs">${relatedSounds}</div></section>` : ""}
        <section aria-labelledby="heard-h"><h2 class="label" id="heard-h">${featuredIn.length ? "Heard in" : "Layer it anywhere"}</h2>${blend}</section>
      </div>
      ${renderBed({ heading: `Keep ${s.name} playing, screen off.`, placement: `sound_bottom_${id}` })}
      ${renderAbout({
        heading: `About ${s.name}`,
        html: `${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Sounds", href: "/sounds/" }, { label: s.name }])}
        <p>${escapeHtml(s.short)}. ${escapeHtml(s.character)}</p>
        ${fallbackCopy}
        <p>Preview ${escapeHtml(s.name)} ad-free in your browser, or download it for offline playback, 4-layer saving, and a 15m to 2h fade-out timer in Hushfield. <a href="#get">Save custom mixes on-device in the app</a>.</p>
        ${APP_NOTE}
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
