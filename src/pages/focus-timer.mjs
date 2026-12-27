import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { ART_Y, placeArt } from "../data/scenes.mjs";
import { ICONS } from "../templates/icons.mjs";
import {
  renderAbout,
  renderAct,
  renderActs,
  renderBed,
  renderLevel,
  renderPlay
} from "../templates/scene.mjs";

const DEFAULT_PLACE = "empty-office-rain-outside";
const DEFAULT_PLACE_OBJ = PLACES.find((p) => p.id === DEFAULT_PLACE);
// Synthesized layers a shared mix link can carry (names from the audio engine).
const SYNTHS = {
  "synth:brown": { name: "Synthesized Brown Noise" },
  "synth:pink": { name: "Synthesized Pink Noise" },
  "synth:white": { name: "Synthesized White Noise" }
};
// The addable layers the sound panel has always offered (player-ui's list).
const ADDABLE = [
  "fireplace-crackle",
  "rainy-window",
  "soft-wind",
  "subtle-crickets",
  "forest-stream",
  "city-rain-night",
  "coffee-shop-murmur",
  "soft-brown-noise",
  "close-ocean-waves",
  "distant-thunder"
];

// The falling drop: line, minute scale, ripples and its range input.
// --drop-p (0 at the top = 30 min, 1 on the floor = 0) is set by the script.
function dropColHtml() {
  const ticks = Array.from({ length: 26 }, (_, i) => i + 5)
    .map((m) => {
      const num = m === 5 || m === 30 ? `<span class="ft-tick__num">${m}</span>` : "";
      return `<span class="ft-tick${m % 5 === 0 ? " ft-tick--major" : ""}" style="--m:${m}">${num}</span>`;
    })
    .join("");
  const ripples = [[40, 0.95], [110, 0.7], [210, 0.42], [340, 0.2]]
    .map(([r, o], i) => `<span class="ft-ripple ft-ripple--landed" style="--r:${r};--o:${o};--i:${i}"></span>`)
    .join("");
  return `<div class="ft-dropcol" data-ft-dropcol>
    <span class="ft-line ft-line--solid" aria-hidden="true"></span>
    <span class="ft-line ft-line--dotted" aria-hidden="true"></span>
    <span class="ft-ticks" aria-hidden="true">${ticks}</span>
    <span class="ft-ripple ft-ripple--floor" style="--r:30;--o:.35" aria-hidden="true"></span>
    <span aria-hidden="true">${ripples}</span>
    <input class="ft-slider" type="range" min="5" max="30" step="1" value="25" data-ft-duration aria-label="Focus session duration" aria-valuetext="25 minutes" aria-orientation="vertical">
    <span class="ft-drop" aria-hidden="true"></span>
  </div>`;
}

// Daylight pictures are turned down to dusk so the words on them stay readable.
const ART_DIM = {
  "below-the-falls": 0.42,
  "the-waters-edge": 0.42,
  "under-the-surface": 0.55,
  "corner-table-rain-outside": 0.8,
  "dunes-after-dark": 0.75
};
const artStyle = (placeId) => `object-position:50% ${ART_Y[placeId]}%;--dim:${ART_DIM[placeId] ?? 1}`;
const artStylesJson = () =>
  `<script type="application/json" data-ft-art-styles>${JSON.stringify(Object.fromEntries(PLACES.map((p) => [p.id, artStyle(p.id)])))}</script>`;

function artHtml() {
  return `<div class="ft-art" aria-hidden="true">
      <img class="ft-art-img is-on" data-ft-art-a src="${placeArt(DEFAULT_PLACE)}" alt="" fetchpriority="high" style="${artStyle(DEFAULT_PLACE)}">
      <img class="ft-art-img" data-ft-art-b alt="">
    </div>
    <div class="ft-shade" aria-hidden="true"></div>`;
}

// renderPlay with the timer's own contract (data-toggle-play would also fire
// the engine toggle and race the session logic).
function timerPlay(attrs, labelAttr) {
  return renderPlay({ label: "Start", attrs })
    .replace(" data-toggle-play", "")
    .replace('class="play__label"', `class="play__label" ${labelAttr}`);
}

const act = (icon, label, attrs, labelAttr = "") =>
  renderAct({ icon, label, attrs }).replace(`<span>${label}</span>`, `<span ${labelAttr}>${label}</span>`);

function choiceHtml(value, { name, short }) {
  const current = value === `place:${DEFAULT_PLACE}`;
  return `<button class="ft-choice" type="button" data-ft-place-choice="${value}" aria-pressed="${current}">${escapeHtml(name)}<small>${escapeHtml(short)}</small></button>`;
}

function layerRowHtml(id, name) {
  const layer = DEFAULT_PLACE_OBJ.layers.find(([layerId]) => layerId === id);
  return `<div class="ft-layer" data-ft-layer="${id}"${layer ? "" : " hidden"}>${renderLevel({ soundId: id, name, vol: layer?.[1] ?? 0.4 })}<button class="act ft-quiet-act" type="button" data-ft-remove="${id}" aria-label="Remove ${escapeHtml(name)}">Remove</button></div>`;
}

function dialogHtml({ id, title, attr, body }) {
  return `<dialog class="ft-dialog" ${attr} aria-labelledby="${id}">
      <img class="ft-dialog__art" data-ft-dialog-art src="${placeArt(DEFAULT_PLACE)}" alt="" loading="lazy" style="${artStyle(DEFAULT_PLACE)}">
      <div class="ft-dialog__inner">
        <div class="ft-dialog__bar">
          <h2 id="${id}" class="ft-dialog__h">${title}</h2>
          <form method="dialog"><button class="act" type="submit">Close</button></form>
        </div>
        ${body}
      </div>
    </dialog>`;
}

function buildFocusTimerPage() {
  const placeChoices = PLACES.map((p) => choiceHtml(`place:${p.id}`, p)).join("");
  const soundChoices = Object.entries(SOUNDS).map(([id, s]) => choiceHtml(`sound:${id}`, s)).join("");
  const layerRows = Object.entries({ ...SOUNDS, ...SYNTHS }).map(([id, s]) => layerRowHtml(id, s.name)).join("");
  const addActs = ADDABLE.map((id) =>
    renderAct({ icon: "plus", label: SOUNDS[id].name, attrs: `data-ft-add-sound="${id}" aria-label="Add ${escapeHtml(SOUNDS[id].name)}"` })
  ).join("");

  const placeDialog = dialogHtml({
    id: "ft-place-h",
    title: "Choose a place",
    attr: "data-ft-place-dialog",
    body: `<div class="ft-choices" role="group" aria-label="Places">${placeChoices}</div>
        <h3 class="label">Or one sound on its own</h3>
        <div class="ft-choices" role="group" aria-label="Individual sounds">${soundChoices}</div>`
  });
  const soundsDialog = dialogHtml({
    id: "ft-sounds-h",
    title: "Sounds",
    attr: "data-ft-sounds-dialog",
    body: `<div>
          <p class="label" data-mix-place>${escapeHtml(DEFAULT_PLACE_OBJ.name)}</p>
          <p class="ft-dialog__quiet"><span data-ft-room-desc>${escapeHtml(DEFAULT_PLACE_OBJ.short)}</span> · <span data-count>${DEFAULT_PLACE_OBJ.layers.length} of 4 layers</span></p>
        </div>
        <div class="ft-layers" data-ft-levels>${layerRows}</div>
        <h3 class="label">Add a sound</h3>
        <div class="acts">${addActs}</div>
        <p class="ft-dialog__quiet" data-full hidden>Four layers maximum. Remove one to add another.</p>
        <div class="acts ft-dialog__end">
          ${renderAct({ icon: "link", label: "Copy link", attrs: "data-copy-mix" })}
          ${renderAct({ icon: "reset", label: "Reset", attrs: 'data-reset aria-label="Reset sounds"' })}
        </div>`
  });

  const content = `<main class="ft-main" data-focus-timer data-focus-state="idle">
    <section class="ft-stage" id="ft-stage" aria-labelledby="ft-h">
      ${artHtml()}
      <div class="ft-maincol">
        <h1 id="ft-h" class="ft-h1">Ambient Focus Timer</h1>
        <div class="timer-display ft-countdown" data-timer-display aria-live="off">25:00</div>
        <div class="ft-countdown ft-done-big" aria-hidden="true">Done.</div>
        <div class="ft-controls">
          ${timerPlay("data-timer-start", "data-timer-start-label")}
          <div class="ft-modes" role="group" aria-label="Timer mode" data-mode-switch>
            <button class="ft-mode is-active" type="button" data-timer-mode-btn="single" aria-pressed="true">Single</button>
            <button class="ft-mode" type="button" data-timer-mode-btn="pomodoro" aria-pressed="false">Pomodoro 25/5</button>
          </div>
          <button class="act ft-quiet-act" type="button" data-timer-skip-break hidden>Skip break</button>
          <button class="act ft-quiet-act" type="button" data-timer-end hidden>Reset</button>
        </div>
        <p class="ft-status"><span data-timer-mode>Ready · 25 min</span> <span data-timer-sub>Audio fades gently at 0:00</span></p>
        <div class="ft-done" data-focus-demo-done hidden>
          <div class="acts">
            ${renderAct({ icon: "reset", label: "Go again", attrs: "data-ft-restart" })}
            ${renderAct({ icon: "drop", label: "Stay", attrs: "data-ft-stay" })}
          </div>
          <p data-ft-done-lead>Session complete. Take a breath before your next block.</p>
          <a data-ft-next-room href="/places/fireside-rain-on-the-glass/">Wind down in Fireside, Rain on the Glass →</a>
          <a href="#get">Take this room screen-off on your phone →</a>
        </div>
      </div>
      ${dropColHtml()}
      <div class="ft-bottom">
        ${act("drop", DEFAULT_PLACE_OBJ.name, `data-ft-place-open aria-haspopup="dialog" aria-label="Choose a place, currently ${escapeHtml(DEFAULT_PLACE_OBJ.name)}"`, "data-ft-room")}
        <div class="acts">
          ${renderAct({ icon: "mix", label: "Sounds", attrs: 'data-ft-sounds-open aria-haspopup="dialog"' })}
          ${act("expand", "Full view", 'data-focus-mode-toggle aria-pressed="false"', "data-focus-mode-label")}
        </div>
      </div>
    </section>

    ${placeDialog}
    ${soundsDialog}

    ${renderBed({ heading: "Keep your focus room running screen-off.", placement: "focus_timer_bottom" })}

    ${renderAbout({
      heading: "Ambient Focus Timer, without an account",
      html: `<p>Browser sessions run 5 to 30 minutes with no ads or account. Take every Place offline with saved custom mixes on iOS and Android.</p>
      <p>Pull the drop up for longer, down for shorter. When the countdown reaches 0:00 the audio fades gently, and the drop lands. In Pomodoro mode each 25 minute focus block is followed by a 5 minute break, for four cycles.</p>
      ${renderActs([
        { label: "Noise Lab", href: "/noise-generator/" },
        { label: "Sound Mixer", href: "/mix/" },
        { label: "All Places", href: "/places/" },
        { label: "For Studying", href: "/for/concentration/" }
      ])}
      <p>Free to download · No account · No third-party ads · Optional Pro Access · <a href="/privacy/">Privacy</a></p>
      <p>Keyboard: <kbd>Space</kbd> Start / Pause, <kbd>R</kbd> Reset, <kbd>F</kbd> Full view.</p>
      <details data-ft-embed-drawer>
        <summary>Embed this timer</summary>
        <p>Add this focus room and countdown to Notion, Obsidian, or your site.</p>
        <textarea class="ft-embed-code" data-ft-embed-code readonly rows="3" aria-label="Focus timer embed code"></textarea>
        <button class="act" type="button" data-copy-ft-embed>Copy embed code</button>
      </details>
      <details>
        <summary>How long can a browser session be?</summary>
        <p>Browser sessions run 5 to 30 minutes. Pull the drop up for longer, down for shorter, one minute at a time.</p>
      </details>
      <details>
        <summary>What happens at 0:00?</summary>
        <p>Audio fades gently at 0:00. The drop lands, and you can go again or stay in the room.</p>
      </details>
      <details>
        <summary>How does Pomodoro mode work?</summary>
        <p>Pomodoro 25/5 runs a 25 minute focus block, then a 5 minute break, for four cycles. The current cycle and phase stay on screen while the session runs.</p>
      </details>
      <details>
        <summary>Can I keep the room running screen-off?</summary>
        <p>Take this room screen-off on your phone: every Place plays offline with saved custom mixes in Hushfield for iOS and Android.</p>
      </details>`
    })}
    ${artStylesJson()}
  </main>`;

  const title = "Ambient Focus Timer (5 to 30 min) · Rain & Noise";
  const description =
    "Free 5 to 30 minute ambient focus timer with rain, café murmur, and brown noise. No account or ads. Audio fades gently when your study block ends.";
  const jsonLd = graphSchema(
    {
      "@type": "WebApplication",
      name: "Ambient Focus Timer",
      url: `${SITE.domain}/focus-timer/`,
      description,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and Web Audio API",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD"
      }
    },
    breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Focus Timer", path: "/focus-timer/" }
    ])
  );

  return {
    path: "/focus-timer/",
    html: renderLayout({
      title,
      description,
      path: "/focus-timer/",
      overlayHeader: true,
      hasPlayer: true,
      defaultPlace: DEFAULT_PLACE,
      bodyAttrs: 'data-focus-session-only="true"',
      extraStyles: ["/styles/pages/focus-timer.css"],
      extraScripts: ["/scripts/focus-timer.js"],
      jsonLd,
      content
    })
  };
}

function buildEmbedFocusTimerPage() {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>Hushfield Focus Timer Embed</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="/favicon.svg">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/newsreader.woff2" crossorigin>
  <link rel="stylesheet" href="/styles/tokens.css">
  <link rel="stylesheet" href="/styles/base.css">
  <link rel="stylesheet" href="/styles/components.css">
  <link rel="stylesheet" href="/styles/scene.css">
  <link rel="stylesheet" href="/styles/pages/focus-timer.css">
  <script src="/assets/places/catalog.js" defer></script>
  <script src="/scripts/hush-engine.js" data-assets="/assets/" data-default-place="${DEFAULT_PLACE}" defer></script>
  <script src="/scripts/player-ui.js" data-assets="/assets/" defer></script>
  <script src="/scripts/focus-timer.js" defer></script>
  <script src="/scripts/analytics.js" defer></script>
</head>
<body class="ft-embed-body" data-focus-session-only="true" data-default-place="${DEFAULT_PLACE}">
  <div class="ft-stage ft-stage--embed" data-embed-focus-timer data-focus-state="idle" role="group" aria-label="Hushfield focus timer">
    ${artHtml()}
    <div class="ft-maincol">
      <div class="timer-display ft-countdown" data-embed-ft-display aria-live="off">25:00</div>
      <div class="ft-countdown ft-done-big" aria-hidden="true">Done.</div>
      <div class="ft-controls">
        ${timerPlay("data-embed-ft-start", "data-embed-ft-start-label")}
        <button class="act ft-quiet-act" type="button" data-embed-ft-reset hidden>Reset</button>
      </div>
      <p class="ft-status"><span data-embed-ft-status>Ready · 25m</span></p>
    </div>
    ${dropColHtml()}
    <div class="ft-bottom">
      <p class="ft-place">${ICONS.drop}<span data-mix-place>${escapeHtml(DEFAULT_PLACE_OBJ.name)}</span></p>
      <div class="acts">
        ${act("mix", "Audio on", 'data-embed-ft-mute aria-pressed="false" aria-label="Mute ambient audio"', "data-embed-ft-mute-label")}
        <a class="act" href="${SITE.domain}/focus-timer/" target="_blank" rel="noopener">Hushfield</a>
      </div>
    </div>
  </div>
  ${artStylesJson()}
</body>
</html>`;

  return {
    path: "/embed/focus-timer/",
    sitemap: false,
    html
  };
}

export function buildFocusTimerPages() {
  return [buildFocusTimerPage(), buildEmbedFocusTimerPage()];
}
