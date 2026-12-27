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

const STEP = 880;
const layerSide = (p, heroSide, k) => {
  if (p.id === "fireside-rain-on-the-glass") return "r"; // the flames fill the left side
  return k % 2 === 0 ? heroSide : heroSide === "l" ? "r" : "l";
};

// Estimated x just past a name, so the line passes beside it instead of through it.
function besideName(side, widthUnits) {
  const x = Math.max(720, Math.min(1290, 146 + widthUnits));
  return side === "l" ? x : 1440 - x;
}

function desktopLinePoints(p, heroSide, sceneHeight) {
  return [
    [740, 140],
    [besideName(heroSide, 610), 690],
    ...p.layers.map(([soundId, vol], k) => [
      besideName(layerSide(p, heroSide, k), SOUNDS[soundId].name.length * vol * 72 + 60),
      1550 + STEP * k
    ]),
    [720, sceneHeight - 185]
  ];
}

// Phone text is left aligned, so the line keeps to the right and swings in between names.
function phoneLinePoints(p, sceneHeight) {
  return [
    [648, 230],
    [648, 600],
    ...p.layers.flatMap((_, k) => [
      [560, 1130 + STEP * k],
      [648, 1540 + STEP * k]
    ]),
    [640, sceneHeight - 150]
  ];
}

// One smooth curve through the points, always moving down.
function curve(points) {
  let d = `M${points[0].join(" ")}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const mid = Math.round((y0 + y1) / 2);
    d += ` C${Math.round(x0)} ${mid} ${Math.round(x1)} ${mid} ${Math.round(x1)} ${y1}`;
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

function placeAboutHtml(p) {
  const guideLinks = [...new Set([p.intent, ...p.also])]
    .map((intent) => INTENT_USE_CASE[intent])
    .filter(Boolean)
    .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
    .join("");
  return `
    ${renderBreadcrumbs([
      { label: "Home", href: "/" },
      { label: "Places", href: "/places/" },
      { label: p.name }
    ])}
    <p>${escapeHtml(p.desc)}</p>
    <p class="about__links">${guideLinks}</p>`;
}

function placeActs(p) {
  const pairsWithTimer = [p.intent, ...p.also].some((intent) => intent === "focus" || intent === "mask");
  return renderActs([
    { icon: "mix", label: "Open in Sound Mixer", href: `/mix/?p=${p.id}` },
    ...(pairsWithTimer ? [{ icon: "clock", label: "Use with Focus Timer", href: "/focus-timer/" }] : []),
    { icon: "reset", label: "Reset", attrs: "data-reset" },
    { label: "Copy preview link", attrs: "data-copy-mix" }
  ]);
}

function layerSpot(p, heroSide, k) {
  const [soundId, vol] = p.layers[k];
  const { name, short } = SOUNDS[soundId];
  const about = renderAct({ label: "About this sound", href: `/sounds/${soundId}/`, attrs: `aria-label="About this sound: ${escapeHtml(name)}"` });
  const isLast = k === p.layers.length - 1;
  const flipM =
    (p.id === "fireside-rain-on-the-glass" || p.id === "top-floor-in-the-rain") && k === 1
      ? " place-layer--right-sm"
      : "";
  return renderSpot({
    y: 1490 + STEP * k,
    ym: 1460 + STEP * k,
    side: layerSide(p, heroSide, k),
    className: `place-layer${flipM}`,
    html: `${renderLevel({ soundId, name, vol, short })}${about}${isLast ? placeActs(p) : ""}`
  });
}

function buildPlacePage(p) {
  const heroSide = HERO_RIGHT.has(p.id) ? "r" : "l";
  const spots = [
    renderSpot({
      y: 600,
      ym: 480,
      side: heroSide,
      className: "place-hero",
      html: `<h1 class="lead place-hero__name" id="place-h">${escapeHtml(p.name)}</h1><p class="quiet">${escapeHtml(p.short)}</p>${renderPlay({ label: "Listen here" })}`
    }),
    ...p.layers.map((_, k) => layerSpot(p, heroSide, k))
  ];
  const sceneHeight = SCENES[p.id].h;
  const related = relatedPlaces(p);

  const content = `<main class="places-page place-page">
    ${renderScene({
      id: p.id,
      line: curve(desktopLinePoints(p, heroSide, sceneHeight)),
      lineM: curve(phoneLinePoints(p, sceneHeight)),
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

const ROW_ASPECTS = ["4 / 5", "1 / 1", "5 / 6", "9 / 10"];
const ROW_SHIFTS = [0, 45, -30, 25];

function buildPlacesIndex() {
  const rows = [];
  for (let i = 0; i < PLACES.length; i += 3) rows.push(PLACES.slice(i, i + 3));

  const blendRows = rows
    .map((row, r) => {
      const intents = row.map((p) => [p.intent, ...p.also].join(",")).join(";");
      return `<div class="places-row" style="--shift:${ROW_SHIFTS[r % ROW_SHIFTS.length]};--row-ar:${ROW_ASPECTS[r % ROW_ASPECTS.length]};--row-z:${rows.length - r}" data-intents="${escapeHtml(intents)}">${renderBlend({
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

  const aboutHtml = `
    ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Places" }])}
    <p>Each Place is a room of layered sound you can reshape as you listen. Keep listening ad-free on iPhone or Android with your screen off, offline downloads, and a fade-out sleep timer.</p>
    <p class="about__links">${[
      { href: "/sounds/", label: "Sounds" },
      { href: "/mix/", label: "Sound Mixer" },
      { href: "/focus-timer/", label: "Focus Timer" },
      { href: "/noise-generator/", label: "Noise Lab" },
      { href: "/for/sleep/", label: "For Sleep" }
    ]
      .map((l) => `<a href="${l.href}">${l.label}</a>`)
      .join("")}</p>`;

  const content = `<main class="places-page places-index">
    <div class="places-head">
      <h1 class="places-head__h">Choose a place.</h1>
      <div class="places-filters" role="group" aria-label="Filter places by intent" data-filter-group="places">${filters}</div>
    </div>
    ${blendRows}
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
