import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { ART_Y, MASKS, placeArt } from "../data/scenes.mjs";
import { SOUND_ART } from "../data/sound-art.mjs";
import { renderAbout, renderActs, renderBed, renderLevel, renderPlay } from "../templates/scene.mjs";

const DEFAULT_PLACE = PLACES.find((p) => p.id === "corner-table-rain-outside");
const FALLBACK_ART = "corner-table-rain-outside";

function artForSound(soundId) {
  return SOUND_ART[soundId] || [FALLBACK_ART, 50];
}

// Up to four place pictures, deduped: a louder sound gets a wider share.
function blendItems(layers) {
  const byArt = new Map();
  for (const [soundId, vol] of layers) {
    const [art, x] = artForSound(soundId);
    const cur = byArt.get(art);
    if (!cur) byArt.set(art, { art, x, y: ART_Y[art] ?? 50, weight: 0.25 + vol, vol });
    else {
      cur.weight += 0.25 + vol;
      if (vol > cur.vol) { cur.x = x; cur.vol = vol; }
    }
  }
  return [...byArt.values()];
}

function blendMarkup(items, front) {
  const tiles = items
    .map((it, i) => `<figure class="blend__item mix-blend__item" style="--mask-x:url(${MASKS.x});--mask-y:url(${MASKS.y});flex-grow:${it.weight.toFixed(3)}">
      <picture><source media="(max-width: 700px)" srcset="${placeArt(it.art, true)}"><img src="${placeArt(it.art)}" alt="" loading="${i === 0 ? "eager" : "lazy"}" style="object-position:${it.x}% ${it.y}%"></picture>
    </figure>`)
    .join("");
  return `<div class="blend mix-blend${items.length < 2 ? " is-single" : ""}${front ? " is-front" : ""}" data-blend-layer>${tiles}</div>`;
}

function removeButton(soundId, name, count) {
  return `<button class="mix-remove" type="button" data-remove-level="${escapeHtml(soundId)}" aria-label="Remove ${escapeHtml(name)}"${count <= 1 ? " disabled" : ""}><span aria-hidden="true">−</span></button>`;
}

function levelMarkup(layers) {
  const n = layers.length;
  return layers
    .map(([soundId, vol], i) => {
      const name = SOUNDS[soundId]?.name || soundId;
      const v = Math.round(vol * 100);
      const left = n === 1 ? 18 : 6 + i * (88 / n);
      const top = 16 + v * 0.52;
      return renderLevel({ soundId, name, vol, thread: true })
        .replace('class="level level--thread"', 'class="level level--thread mix-level"')
        .replace(`style="--v:${v}"`, `style="--v:${v};--mx-x:${left.toFixed(1)}%;--my-y:${top.toFixed(1)}%"`)
        .replace("</label>", `</label>${removeButton(soundId, name, n)}`);
    })
    .join("");
}

function sceneMarkup({ embed = false } = {}) {
  const layers = DEFAULT_PLACE.layers;
  const items = blendItems(layers);
  const inMix = new Set(layers.map(([id]) => id));

  const categories = [...new Set(Object.values(SOUNDS).map((s) => s.category))];
  const soundGroups = categories
    .map((cat) => {
      const btns = Object.entries(SOUNDS)
        .filter(([, s]) => s.category === cat)
        .map(([id, s]) => `<button class="mix-choice" type="button" data-sound-choice="${escapeHtml(id)}" aria-pressed="${inMix.has(id)}"><span class="mix-choice__dot" aria-hidden="true"></span><span>${escapeHtml(s.name)}</span></button>`)
        .join("");
      return `<section class="mix-dialog__group"><h3 class="label">${escapeHtml(cat)}</h3><div class="mix-choice-list">${btns}</div></section>`;
    })
    .join("");

  const placeBtns = PLACES.map(
    (p) => `<button class="mix-choice mix-choice--place" type="button" data-place-choice="${escapeHtml(p.id)}" aria-pressed="${p.id === DEFAULT_PLACE.id}"><span class="mix-choice__dot" aria-hidden="true"></span><span>${escapeHtml(p.name)}</span><small>${escapeHtml(p.short)}</small></button>`
  ).join("");

  return `<section class="mix-scene" data-mix-scene aria-label="Sound mixer">
    <div class="mix-blend-wrap" data-blend-wrap aria-hidden="true">
      ${blendMarkup(items, true)}
      <div class="blend mix-blend" data-blend-layer></div>
    </div>
    <div class="mix-levels" data-levels>
      ${levelMarkup(layers)}
    </div>
    <h1 class="mix-h1${embed ? " sr" : ""}" id="mix-page-h">Sound Mixer</h1>
    <span class="sr" data-mix-place>${escapeHtml(DEFAULT_PLACE.name)}</span>
    <span class="sr" data-embed-status>Tap to preview · Hushfield</span>
    <div class="mix-controls">
      ${renderPlay({ label: "Pull a drop closer" })}
      ${renderActs([
        { icon: "plus", label: "Sound", attrs: 'data-open-dialog="mix-sound-dialog" aria-haspopup="dialog"' },
        { icon: "drop", label: "Place", attrs: 'data-open-dialog="mix-place-dialog" aria-haspopup="dialog"' },
        { icon: "link", label: "Share", attrs: 'data-open-dialog="mix-share-dialog" aria-haspopup="dialog"' },
        { icon: "reset", label: "Reset", attrs: "data-reset" }
      ])}
    </div>
  </section>

  <template id="mix-level-tpl">${renderLevel({ soundId: "__SOUND__", name: "__NAME__", vol: 50, thread: true })}</template>

  <dialog class="mix-dialog" id="mix-sound-dialog" aria-labelledby="mix-sound-h">
    <div class="mix-dialog__inner">
      <div class="mix-dialog__bar">
        <h2 id="mix-sound-h">Sounds</h2>
        <form method="dialog"><button class="mix-dialog__close" type="submit">Close</button></form>
      </div>
      <p class="mix-dialog__sub">Choose a sound to add it, or take it out.</p>
      <p class="mix-dialog__full" data-full hidden>Four sounds fill a room. Take one out to add another.</p>
      ${soundGroups}
    </div>
  </dialog>

  <dialog class="mix-dialog" id="mix-place-dialog" aria-labelledby="mix-place-h">
    <div class="mix-dialog__inner">
      <div class="mix-dialog__bar">
        <h2 id="mix-place-h">Places</h2>
        <form method="dialog"><button class="mix-dialog__close" type="submit">Close</button></form>
      </div>
      <p class="mix-dialog__sub">Start from a place, then make it yours.</p>
      <div class="mix-choice-list mix-choice-list--place">${placeBtns}</div>
    </div>
  </dialog>

  <dialog class="mix-dialog" id="mix-share-dialog" aria-labelledby="mix-share-h">
    <div class="mix-dialog__inner">
      <div class="mix-dialog__bar">
        <h2 id="mix-share-h">Share</h2>
        <form method="dialog"><button class="mix-dialog__close" type="submit">Close</button></form>
      </div>
      <div class="mix-share-list">
        <div class="mix-share-item">
          <h3>Copy link</h3>
          <p>Send this room to someone. It opens with these sounds at these levels.</p>
          <button class="mix-share-btn" type="button" data-copy-mix>Copy link</button>
        </div>
        <div class="mix-share-item">
          <h3>Room card</h3>
          <p>A picture of this room, to keep or send.</p>
          <button class="mix-share-btn" type="button" data-export-card>Download room card</button>
        </div>
        <div class="mix-share-item">
          <h3>Embed</h3>
          <p>Paste into Notion (<code>/embed</code>), Obsidian, or any HTML page.</p>
          <textarea class="mix-embed-code" data-embed-code aria-label="Embed code" readonly rows="3"></textarea>
          <button class="mix-share-btn" type="button" data-copy-embed>Copy embed code</button>
        </div>
      </div>
    </div>
  </dialog>`;
}

function buildMixPage() {
  const presetLinks = PLACES.map((p) => `<a href="/mix/?p=${escapeHtml(p.id)}">${escapeHtml(p.name)}</a>`).join(", ");
  const aboutHtml = `
    <nav aria-label="Breadcrumb"><p><a href="/">Home</a> / <span aria-current="page">Room Preview</span></p></nav>
    <p>Preview this custom 4-layer ambient sound room in your browser, adjust the levels, or download Hushfield on iOS and Android for ad-free, screen-off playback.</p>
    <p>Pull a sound's name down to bring it closer and louder, or up to set it back. Add up to four sounds, take one out with its remove control, and start again from any place: ${presetLinks}.</p>
    <p>Share the room with a link, download a room card, or paste it into Notion (<code>/embed</code>), Obsidian, or any HTML page with the embed code under Share.</p>
    <p><a href="/focus-timer/">Focus Timer</a> · <a href="/noise-generator/">Noise Lab</a> · <a href="/places/">Browse Places</a> · <a href="/sounds/">Browse Sounds</a> · <a href="/for/sleep/">For Sleep</a> · <a href="/for/focus/">For Focus</a></p>
    <details><summary>How many sounds can a room hold?</summary><p>Four. When a room is full, take a sound out to add another. Changes stay in this preview; save custom mixes on-device in the app.</p></details>
    <details><summary>Does a shared link keep my levels?</summary><p>Yes. Copy link under Share sends the place and each sound's level, so the room opens the way you left it.</p></details>
    <details><summary>How long can I listen in the browser?</summary><p>Browser previews share a daily allowance that resets at midnight. The app keeps playing screen-off, with no daily limit.</p></details>
    <details><summary>Can I put this room on my own page?</summary><p>Yes, under Share choose Embed and paste the code into Notion, Obsidian, or any HTML page.</p></details>`;

  const content = `<main>
    ${sceneMarkup()}
    <div class="mix-after">
      ${renderBed({ heading: "Keep this room.", placement: "mix_bottom" })}
    </div>
    ${renderAbout({ heading: "Custom Ambient Sound Mixer", html: aboutHtml })}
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
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,300..500&family=Geist:wght@400;500;600&display=swap" rel="stylesheet">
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
