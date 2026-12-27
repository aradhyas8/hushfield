import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { ART_Y, MASKS, placeArt } from "../data/scenes.mjs";
import { SOUND_ART } from "../data/sound-art.mjs";
import { renderAbout, renderActs, renderBed, renderLevel, renderPlay } from "../templates/scene.mjs";

const DEFAULT_PLACE = PLACES.find((p) => p.id === "corner-table-rain-outside");
const SYNTH_ART = { "synth:white": "white-noise", "synth:pink": "pink-noise", "synth:brown": "soft-brown-noise" };

// Daylight pictures are toned down so names stay readable on them.
const TONE = { "corner-table-rain-outside": 0.88, "the-waters-edge": 0.52, "under-the-surface": 0.6, "below-the-falls": 0.55, "streamside-fire-at-dusk": 0.75 };

// Sound id to [place picture, x focus %, y focus %, brightness]. mix.js reads the same table from the page.
const ART = Object.fromEntries(
  [...Object.keys(SOUND_ART).map((id) => [id, id]), ...Object.entries(SYNTH_ART)].map(([id, from]) => {
    const [art, x] = SOUND_ART[from];
    return [id, [art, x, ART_Y[art], TONE[art] ?? 1]];
  })
);

// One tile per place picture. --share: width (phones: height). --rank: phones stack quiet to loud.
function blendMarkup(layers) {
  const pictures = new Map();
  for (const [soundId, vol] of layers) {
    const [art, x, y, tone] = ART[soundId];
    const seen = pictures.get(art);
    if (!seen) pictures.set(art, { x, y, tone, vol, share: 0.25 + vol });
    else {
      seen.share += 0.25 + vol;
      if (vol > seen.vol) Object.assign(seen, { x, vol });
    }
  }
  const quietFirst = [...pictures.values()].sort((a, b) => a.vol - b.vol);
  const tiles = [...pictures].map(([art, pic]) => `<figure class="blend__item" data-art="${art}" style="--share:${pic.share.toFixed(2)};--rank:${quietFirst.indexOf(pic)};--tone:${pic.tone}"><picture><source media="(max-width: 700px)" srcset="${placeArt(art, true)}"><img src="${placeArt(art)}" alt="" style="object-position:${pic.x}% ${pic.y}%"></picture></figure>`);
  return `<div class="mix-blends" data-blends style="--mask-x:url(${MASKS.x});--mask-y:url(${MASKS.y})" aria-hidden="true"><div class="blend mix-blend">${tiles.join("")}</div></div>`;
}

const removeButton = (soundId, name) =>
  `<button class="mix-remove" type="button" data-remove-level="${escapeHtml(soundId)}" aria-label="Remove ${escapeHtml(name)}"><span aria-hidden="true">×</span></button>`;

function mixLevel({ soundId, name, vol, style = "" }) {
  return renderLevel({ soundId, name, vol, thread: true })
    .replace('class="level ', 'class="level mix-level ')
    .replace(/style="(--v:\d+)"/, `style="$1${style}"`)
    .replace(/<\/div>$/, `${removeButton(soundId, name)}</div>`);
}

// Resting places without JavaScript; mix.js computes the real ones.
function startLevels(layers) {
  const loudFirst = [...layers].sort((a, b) => b[1] - a[1]);
  return layers
    .map(([soundId, vol], i) => {
      const rank = loudFirst.findIndex(([id]) => id === soundId);
      const style = `;--x:${7 + (i * 99) / layers.length}%;--y:${Math.round(13 + vol * 55)}svh;--xm:${6 + rank * 12}%;--ym:${54 - rank * 12}svh`;
      return mixLevel({ soundId, name: SOUNDS[soundId].name, vol, style });
    })
    .join("");
}

const choice = (attr, id, name, pressed, short = "") =>
  `<button class="mix-choice" type="button" ${attr}="${escapeHtml(id)}" aria-pressed="${pressed}"><span>${escapeHtml(name)}${short ? `<small>${escapeHtml(short)}</small>` : ""}</span></button>`;

function dialog({ id, heading, lede, full = "", body }) {
  return `<dialog class="mix-dialog" id="${id}" aria-labelledby="${id}-h">
    <div class="mix-dialog__head">
      <h2 class="bed__h" id="${id}-h">${heading}</h2>
      <form method="dialog"><button class="act" type="submit">Close</button></form>
      <p>${lede}</p>
      ${full}
    </div>
    ${body}
  </dialog>`;
}

function soundDialog(inMix) {
  const categories = [...new Set(Object.values(SOUNDS).map((s) => s.category))];
  const groups = categories.map((category) => {
    const choices = Object.entries(SOUNDS)
      .filter(([, s]) => s.category === category)
      .map(([id, s]) => choice("data-sound-choice", id, s.name, inMix.has(id)));
    return `<section class="mix-group"><h3 class="label">${escapeHtml(category)}</h3>${choices.join("")}</section>`;
  });
  return dialog({
    id: "mix-sound-dialog",
    heading: "Sounds",
    lede: "Choose a sound to add it, or take it out.",
    full: '<p class="label" role="status"><span data-full hidden>Four sounds fill a room. Take one out to add another.</span></p>',
    body: `<div class="mix-groups">${groups.join("")}</div>`
  });
}

function placeDialog() {
  return dialog({
    id: "mix-place-dialog",
    heading: "Places",
    lede: "Start from a place, then make it yours.",
    body: `<div class="names__grid">${PLACES.map((p) => choice("data-place-choice", p.id, p.name, p.id === DEFAULT_PLACE.id, p.short)).join("")}</div>`
  });
}

function shareDialog() {
  return dialog({
    id: "mix-share-dialog",
    heading: "Share",
    lede: "Send this room, keep a picture of it, or put it on a page.",
    body: `<div class="mix-share">
      <div><button class="mix-choice" type="button" data-copy-mix>Copy link</button><p>Opens this room with these sounds.</p></div>
      <div><button class="mix-choice" type="button" data-export-card>Download room card</button><p>A picture of this room with its sounds.</p></div>
      <div><button class="mix-choice" type="button" data-copy-embed>Copy embed code</button><p>Paste into Notion (<code>/embed</code>), Obsidian, or any HTML page.</p>
        <textarea class="mix-code" data-embed-code aria-label="Embed code" readonly rows="4"></textarea></div>
    </div>`
  });
}

const EMBED_BAR = `<div class="mix-bar" data-mix-top>
      <span data-embed-status>Tap to preview · Hushfield</span>
      <a href="${SITE.domain}/#get" target="_blank" rel="noopener">Get Hushfield ↗</a>
    </div>`;

function sceneMarkup({ embed = false } = {}) {
  const { layers } = DEFAULT_PLACE;
  const h1 = `<h1 class="${embed ? "sr" : "mix-h1"}" id="tune-h"${embed ? "" : " data-mix-top"}>Sound Mixer</h1>`;
  const openDialog = (name) => `data-open-dialog="mix-${name}-dialog" aria-haspopup="dialog"`;
  return `<section class="mix-scene" data-mix-scene aria-labelledby="tune-h">
    ${blendMarkup(layers)}
    ${h1}
    ${embed ? EMBED_BAR : ""}
    <div class="mix-levels" data-levels>${startLevels(layers)}</div>
    <div class="mix-controls" data-mix-controls>
      <div class="mix-play">${renderPlay({ label: "Pull a drop closer" })}${embed ? "" : '<p class="mix-left" data-dial-label></p>'}</div>
      ${renderActs([
        { icon: "plus", label: "Sound", attrs: openDialog("sound") },
        { icon: "drop", label: "Place", attrs: openDialog("place") },
        { icon: "link", label: "Share", attrs: openDialog("share") },
        { icon: "reset", label: "Reset", attrs: "data-reset" }
      ])}
    </div>
  </section>
  <template id="mix-level-tpl">${mixLevel({ soundId: "sound", name: "Sound", vol: 0.5 })}</template>
  <script type="application/json" id="mix-art">${JSON.stringify(ART)}</script>
  ${soundDialog(new Set(layers.map(([id]) => id)))}
  ${placeDialog()}
  ${shareDialog()}`;
}

function aboutHtml() {
  const presets = PLACES.map((p) => `<a href="/mix/?p=${escapeHtml(p.id)}">${escapeHtml(p.name)}</a>`).join(" · ");
  const store = (kind, label) =>
    `<a href="${SITE.links[kind]}" data-link="${kind}" data-placement="mix_hero" target="_blank" rel="noopener">${label}</a>`;
  return `
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span aria-current="page">Room Preview</span></nav>
    <p>Preview this custom 4-layer ambient sound room in your browser, adjust the levels, or download Hushfield on ${store("appStore", "iOS")} and ${store("googlePlay", "Android")} for ad-free, screen-off playback.</p>
    <p>Pull a sound down to bring it closer and louder, or up to set it back. Switch the starting Place before customizing layers: ${presets}.</p>
    <p>Save this custom mix on your device. This browser preview resets when you leave. Save up to four custom sound layers on-device and play them ad-free and screen-off in Hushfield. <a href="#get">Save custom mixes on-device in the app</a></p>
    <ul class="mix-perks">
      <li><b>A sleep timer that fades.</b> Pick 15 minutes to 2 hours and the sound eases out on its own.</li>
      <li><b>Screen-off &amp; offline.</b> Keep your room playing all night with your phone locked or in airplane mode.</li>
      <li><b>Mixes you keep.</b> Save custom 4-layer rooms on-device and return to them any night.</li>
      <li><b>Places that live &amp; grow.</b> Some Places subtly evolve as you listen, with new rooms arriving over time.</li>
    </ul>
    <div class="faq-list">
      <details><summary>How many sounds can a room hold?</summary><p>Four layers maximum. Remove one to add another. Changes stay in this preview.</p></details>
      <details><summary>How long can I listen in the browser?</summary><p>30 minutes of daily ad-free web listening. Your free browser allowance resets at midnight. Keep listening without daily limits in the Hushfield app for iPhone and Android.</p></details>
      <details><summary>Can I embed this preview?</summary><p>Yes. Paste the code under Share into Notion (<code>/embed</code>), Obsidian, or any HTML page.</p></details>
    </div>
    <p>Optional Pro Access (3-day free trial on iOS Annual). Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>
    <nav aria-label="Explore more rooms and tools"><a href="/focus-timer/">Focus Timer</a> · <a href="/noise-generator/">Noise Lab</a> · <a href="/places/">Browse Places</a> · <a href="/sounds/">Browse Sounds</a> · <a href="/for/sleep/">For Sleep</a> · <a href="/for/focus/">For Focus</a></nav>`;
}

function buildMixPage() {
  const content = `<main>
    ${sceneMarkup()}
    <div class="mix-bed">${renderBed({ heading: "Keep this room.", placement: "mix_bottom" })}</div>
    ${renderAbout({ heading: "Custom Ambient Sound Mixer", html: aboutHtml() })}
  </main>`;

  const title = "Custom Ambient Sound Mixer (4 Layers)";
  const description =
    "Mix up to 4 ambient sound layers (rain, fire, wind, and brown noise) with 30 minutes of daily ad-free web listening. Save custom mixes on-device in Hushfield.";
  const jsonLd = graphSchema(
    {
      "@type": "WebApplication",
      name: "Custom Ambient Sound Mixer",
      url: `${SITE.domain}/mix/`,
      description,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and Web Audio API",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
    },
    breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Sound Mixer", path: "/mix/" }
    ])
  );

  return {
    path: "/mix/",
    html: renderLayout({
      title,
      description,
      path: "/mix/",
      overlayHeader: true,
      hasPlayer: true,
      bodyAttrs: 'data-preview-key="hushfield.noise_lab" data-preview-limit="1800"',
      extraStyles: ["/styles/pages/mixer.css"],
      extraScripts: ["/scripts/mix.js"],
      jsonLd,
      content
    })
  };
}

function buildEmbedPage() {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>Hushfield Interactive Preview Embed</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="/favicon.svg">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/newsreader.woff2" crossorigin>
  <link rel="stylesheet" href="/styles/tokens.css">
  <link rel="stylesheet" href="/styles/base.css">
  <link rel="stylesheet" href="/styles/components.css">
  <link rel="stylesheet" href="/styles/scene.css">
  <link rel="stylesheet" href="/styles/pages/mixer.css">
  <script src="/assets/places/catalog.js" defer></script>
  <script src="/scripts/hush-engine.js" data-assets="/assets/" defer></script>
  <script src="/scripts/player-ui.js" data-assets="/assets/" defer></script>
  <script src="/scripts/mix.js" defer></script>
  <script src="/scripts/analytics.js" defer></script>
</head>
<body class="embed-body mix-embed">
  <main>${sceneMarkup({ embed: true })}</main>
</body>
</html>`;

  return { path: "/embed/", sitemap: false, html };
}

export function buildMixPages() {
  return [buildMixPage(), buildEmbedPage()];
}
