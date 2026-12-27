import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { ART_Y, placeArt, sceneSlice } from "../data/scenes.mjs";
import { SOUND_ART } from "../data/sound-art.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { ICONS } from "../templates/icons.mjs";
import { renderAbout, renderActs, renderBed, renderBlend, renderPlay, renderScene, renderSpot } from "../templates/scene.mjs";
import { INTENT_USE_CASE, COMPLEMENTARY_SOUNDS } from "./shared.mjs";

// y is in desktop scene units, ym in phone units. The first id is the group's lead name.
const GROUPS = [
  { y: 330, ym: 430, side: "l", className: "snd-first", label: "Rain and storms", ids: ["rainy-window", "heavy-rain", "city-rain-night", "heavy-rain-on-roof", "distant-thunder", "city-traffic-rain", "city-rain", "forest-after-rain", "soft-rain"] },
  { y: 1180, ym: 1450, side: "r", className: "spot--under-moon", label: "Nature and night", ids: ["soft-wind", "subtle-crickets", "forest-at-night", "wind-through-trees"] },
  { y: 2030, ym: 2030, side: "r", label: "Fire and warmth", ids: ["fireplace-crackle"] },
  { y: 2560, ym: 2512, side: "l", label: "Indoor spaces", ids: ["coffee-shop-murmur", "quiet-library", "quiet-office-room", "crowd-murmur", "distant-night-city-hum"] },
  { y: 3230, ym: 3198, side: "r", label: "Mechanical and room", ids: ["night-train", "box-fan", "air-conditioner", "oscillating-fan"] },
  { y: 3790, ym: 3742, side: "l", label: "Water and coast", ids: ["close-ocean-waves", "forest-stream", "distant-ocean-surf", "distant-waterfall", "underwater-ambience"] },
  { y: 4540, ym: 4540, side: "c", label: "Ambient and tonal", ids: ["soft-synth-pad"] },
  { y: 5010, ym: 4860, side: "c", label: "Color noise", ids: ["soft-brown-noise", "white-noise", "pink-noise", "deep-brown-noise"] }
];
for (const g of GROUPS) for (const id of g.ids) if (!SOUNDS[id]) throw new Error(`Sounds index group references unknown sound ${id}`);
if (new Set(GROUPS.flatMap((g) => g.ids)).size !== Object.keys(SOUNDS).length) throw new Error("Sounds index groups must name every sound once");

const LINE = "M1154 140 C1158 220 1150 280 1160 400 S1170 760 1110 1000 S420 1200 400 1420 S640 1800 660 2100 S1090 2420 1110 2700 S520 3140 540 3400 S1010 3700 1010 3900 S1000 4100 1000 4262";
const LINE_M = "M534 300 C534 340 585 350 590 400 S600 700 588 880 C580 1120 90 1120 90 1420 S110 2000 100 2200 C100 2380 630 2320 630 2560 S640 2800 630 2940 C620 3140 90 3080 90 3300 S90 3480 100 3540 C110 3700 620 3580 630 3800 S505 4100 505 4262";

// Each name has a fixed slot for its play triangle or pause circle, so playing never moves it.
function soundItem(id, { side, lead = false }) {
  const { name } = SOUNDS[id];
  const button = `<button class="snd__btn" type="button" data-sound-play="${escapeHtml(id)}" data-name="${escapeHtml(name)}" data-art="${escapeHtml(SOUND_ART[id][0])}" aria-pressed="false" aria-label="Play ${escapeHtml(name)}"><span class="snd__glyph" aria-hidden="true"><span class="snd__play">${ICONS.play}</span><span class="snd__pause">${ICONS.pause}</span></span><span class="snd__name">${escapeHtml(name)}</span></button>`;
  const about = `<a class="snd__about" href="/sounds/${escapeHtml(id)}/" aria-label="About ${escapeHtml(name)}"><span class="snd__about-long" aria-hidden="true">About</span><span class="snd__about-short" aria-hidden="true">i</span></a>`;
  return `<div class="snd${lead ? " snd--lead" : ""}">${side === "r" ? about + button : button + about}</div>`;
}

function groupSpot({ y, ym, side, className = "", label, ids: [leadId, ...rest] }) {
  const names = rest.map((id) => soundItem(id, { side })).join("");
  return renderSpot({
    y,
    ym,
    side,
    className,
    html: `<p class="label">${escapeHtml(label)}</p><div class="snd-group">${soundItem(leadId, { side, lead: true })}${names ? `<div class="snd-rest">${names}</div>` : ""}</div>`
  });
}

// player-ui.js shows the dock only once a .hero element is off screen.
// Remove when it also handles pages without a .hero.
const dockMark = (modifier) => `<span class="hero dock-mark ${modifier}" aria-hidden="true"></span>`;

function buildSoundsIndex() {
  const entries = Object.entries(SOUNDS);
  const soundCount = entries.length;
  const spots = [
    renderSpot({ y: 150, side: "l", className: "sounds-title", html: `<h1 class="sound-title">Every sound, on its own.</h1><p class="sounds-hint">Tap a name to hear it.</p>` }),
    ...GROUPS.map(groupSpot),
    renderSpot({
      y: 5440,
      ym: 5440,
      side: "c",
      html: `<h2 class="bed__h" id="tune-h">Put four together.</h2>${renderActs([{ icon: "mix", label: "Open Sound Mixer", href: "/mix/" }])}`
    })
  ].join("");

  const content = `<main>${dockMark("dock-mark--off")}${renderScene({ id: "sounds", line: LINE, lineM: LINE_M, ripples: true, children: spots })}
  ${renderBed({ placement: "sounds_index" })}
  ${renderAbout({
    heading: "Ambient Sound Layers & Noise Stems",
    html: `<p>Every Hushfield Place is built from real, loop-trimmed recordings alongside synthesized color noise. Preview all ${soundCount} sounds ad-free in your browser, or install the app for screen-off mixes.</p>
    <p class="about__links"><a href="/places/">Places</a><a href="/mix/">Sound Mixer</a><a href="/noise-generator/">Noise Lab</a><a href="/focus-timer/">Focus Timer</a><a href="/for/sleep/">For Sleep</a></p>`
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
      <div class="first-view__actions">
        ${renderPlay({ label: "Listen here" })}
        ${renderActs([{ icon: "mix", label: "Open in Sound Mixer", href: `/mix/?p=sound-${id}` }])}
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

    const fallbackPlaces = featuredIn.length
      ? []
      : PLACES.filter((p) => p.intent === atmosphere || p.also.includes(atmosphere)).slice(0, 3);
    const heardPlaces = featuredIn.length ? featuredIn : fallbackPlaces;
    const blend = renderBlend({
      items: heardPlaces.map((p) => ({ art: p.id, href: `/places/${p.id}/`, name: p.name, short: p.short }))
    });

    const content = `<main>
      ${firstView(id, s)}
      <div class="sound-rest">
        ${relatedSounds ? `<section aria-labelledby="pairs-h"><h2 class="label" id="pairs-h">Pairs well with</h2><div class="sound-pairs">${relatedSounds}</div></section>` : ""}
        <section aria-labelledby="heard-h"><h2 class="label" id="heard-h">${featuredIn.length ? "Heard in" : "Layer it anywhere"}</h2>${blend}</section>
      </div>
      ${renderBed({ heading: `Keep ${s.name} playing, screen off.`, placement: `sound_bottom_${id}` })}
      ${renderAbout({
        heading: `About ${s.name}`,
        html: `<p>${escapeHtml(s.character)}</p>
        <p class="about__links"><a href="${soundUseCase.href}">${soundUseCase.label}</a></p>`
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
