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

// The falling drop: line, minute scale, ripples and its range slider.
// --drop-p (0 at the top = 30 min, 1 at the floor = 0) is set by JS.
function dropColHtml({ value = 25, sliderAttrs = "" } = {}) {
  const ticks = Array.from({ length: 26 }, (_, i) => i + 5)
    .map((m) => {
      const major = m % 5 === 0;
      const at = ((1 - m / 30) * 100).toFixed(2);
      const num = m === 5 || m === 30 ? `<span class="ft-tick__num">${m}</span>` : "";
      return `<span class="ft-tick${major ? " ft-tick--major" : ""}" style="--tp:${at}%" aria-hidden="true">${num}</span>`;
    })
    .join("");
  const ripples = [1, 2, 3, 4]
    .map((i) => `<span class="ft-ripple-big__r" style="--i:${i}"></span>`)
    .join("");
  return `<div class="ft-dropcol" data-ft-dropcol>
    <span class="ft-line ft-line--solid" aria-hidden="true"></span>
    <span class="ft-line ft-line--dotted" aria-hidden="true"></span>
    <span class="ft-ticks" aria-hidden="true">${ticks}</span>
    <span class="ft-ripple-one" aria-hidden="true"></span>
    <span class="ft-ripple-big" aria-hidden="true">${ripples}</span>
    <span class="ft-drop" data-ft-drop aria-hidden="true"></span>
    <input class="ft-slider" type="range" min="5" max="30" step="1" value="${value}" data-ft-duration aria-label="Focus session duration" aria-valuetext="${value} minutes" ${sliderAttrs}>
  </div>`;
}

function artHtml(placeId) {
  const y = ART_Y[placeId] ?? 50;
  const src = placeArt(placeId);
  return `<img class="ft-art-img is-on" data-ft-art-a src="${src}" alt="" fetchpriority="high" style="object-position:50% ${y}%">
    <img class="ft-art-img" data-ft-art-b src="${src}" alt="" loading="lazy" style="object-position:50% ${y}%">`;
}

// renderPlay with the timer's own contract (data-toggle-play would also fire
// the engine toggle and race the session logic).
function timerPlay(label, attrs) {
  return renderPlay({ label, attrs })
    .replace(" data-toggle-play", "")
    .replace('class="play__label"', 'class="play__label" data-timer-start-label');
}

function buildFocusTimerPage() {
  const defaultPlaceObj = PLACES.find((p) => p.id === DEFAULT_PLACE) || PLACES[0];

  const placeChoices = PLACES.map((p) => {
    const active = p.id === DEFAULT_PLACE;
    return `<button class="ft-choice${active ? " is-active" : ""}" type="button" data-ft-place-choice="place:${p.id}" aria-pressed="${active}" aria-label="${escapeHtml(p.name)}: ${escapeHtml(p.short)}"><span>${escapeHtml(p.name)}</span><small>${escapeHtml(p.short)}</small></button>`;
  }).join("");

  const soundChoices = Object.entries(SOUNDS)
    .map(([id, s]) => `<button class="ft-choice" type="button" data-ft-place-choice="sound:${id}" aria-pressed="false" aria-label="${escapeHtml(s.name)}: ${escapeHtml(s.short)}"><span>${escapeHtml(s.name)}</span><small>${escapeHtml(s.short)}</small></button>`)
    .join("");

  const initialLevels = defaultPlaceObj.layers
    .map(([id, vol]) => {
      const name = SOUNDS[id]?.name || id;
      const remove = `<button class="act ft-remove" type="button" data-ft-remove="${escapeHtml(id)}" aria-label="Remove ${escapeHtml(name)}"><span>Remove</span></button>`;
      return `<div class="ft-levelrow">${renderLevel({ soundId: id, name, vol })}${remove}</div>`;
    })
    .join("");

  const addChoices = ADDABLE.filter((id) => SOUNDS[id])
    .map((id) => `<button class="act" type="button" data-ft-add-sound="${escapeHtml(id)}" aria-label="Add ${escapeHtml(SOUNDS[id].name)}"><span class="act__icon">+</span><span>${escapeHtml(SOUNDS[id].name)}</span></button>`)
    .join("");

  const fullViewAct = renderAct({ icon: "expand", label: "Full view", attrs: "data-focus-mode-toggle aria-pressed=\"false\"" })
    .replace("<span>Full view</span>", "<span data-focus-mode-label>Full view</span>");

  const content = `<main class="ft-main" data-focus-timer data-focus-state="idle">
    <section class="ft-stage" id="ft-stage" aria-labelledby="ft-h">
      <div class="ft-art" aria-hidden="true">${artHtml(DEFAULT_PLACE)}</div>
      <div class="ft-shade" aria-hidden="true"></div>

      <div class="ft-maincol">
        <h1 id="ft-h" class="ft-h1">Ambient Focus Timer</h1>
        <div class="ft-timewrap">
          <div class="timer-display ft-countdown" data-timer-display aria-live="off">25:00</div>
          <div class="ft-done-big" aria-hidden="true">Done.</div>
        </div>
        <p class="ft-statewrap">
          <span class="ft-state" data-timer-mode>Ready · 25 min</span>
          <span class="ft-sub" data-timer-sub>Audio fades gently at 0:00</span>
        </p>
        <div class="ft-controls">
          ${timerPlay("Start", "data-timer-start")}
          <div class="ft-mode-switch" role="group" aria-label="Timer mode" data-mode-switch>
            <button class="ft-mode-btn is-active" type="button" data-timer-mode-btn="single" aria-pressed="true">Single</button>
            <button class="ft-mode-btn" type="button" data-timer-mode-btn="pomodoro" aria-pressed="false">Pomodoro 25/5</button>
          </div>
        </div>
        <p class="ft-session-meta" data-session-meta hidden>
          <span data-session-block>25 min block</span>
          <span aria-hidden="true">·</span>
          <span data-session-room>${escapeHtml(defaultPlaceObj.name)}</span>
        </p>
        <div class="ft-more-acts">
          <button class="act ft-skip" type="button" data-timer-skip-break hidden><span>Skip break</span></button>
          <button class="act ft-end" type="button" data-timer-end hidden><span class="act__icon">${ICONS.reset}</span><span>Reset</span></button>
        </div>
        <div class="ft-done" data-focus-demo-done hidden>
          <div class="ft-done__acts">
            <button class="act" type="button" data-ft-restart><span class="act__icon">${ICONS.reset}</span><span>Go again</span></button>
            <button class="act" type="button" data-ft-stay><span class="act__icon">${ICONS.drop}</span><span>Stay</span></button>
          </div>
          <p class="ft-done__lead" data-ft-done-lead>Session complete. Take a breath before your next block.</p>
          <p class="ft-done__links">
            <a class="ft-done__link" data-ft-next-room href="/places/fireside-rain-on-the-glass/">Wind down in Fireside, Rain on the Glass →</a>
            <a class="ft-done__link" href="#get">Take this room screen-off on your phone →</a>
          </p>
        </div>
      </div>

      ${dropColHtml({ value: 25 })}

      <div class="ft-bottom">
        <button class="act ft-place-btn" type="button" data-ft-place-open aria-haspopup="dialog" aria-label="Choose a place, currently ${escapeHtml(defaultPlaceObj.name)}"><span class="act__icon">${placeIcon()}</span><span class="ft-place-name" data-ft-room>${escapeHtml(defaultPlaceObj.name)}</span></button>
        <div class="acts ft-bottom-acts">
          ${renderAct({ icon: "mix", label: "Sounds", attrs: "data-ft-sounds-open aria-haspopup=\"dialog\"" })}
          ${fullViewAct}
        </div>
      </div>
    </section>

    <dialog class="ft-dialog" data-ft-place-dialog aria-labelledby="ft-place-h">
      <img class="ft-dialog__art" data-ft-dialog-art src="${placeArt(DEFAULT_PLACE)}" alt="" style="object-position:50% ${ART_Y[DEFAULT_PLACE] ?? 50}%">
      <div class="ft-dialog__scrim" aria-hidden="true"></div>
      <div class="ft-dialog__inner">
        <div class="ft-dialog__bar">
          <h2 id="ft-place-h" class="ft-dialog__h">Choose a place</h2>
          <form method="dialog"><button class="ft-dialog__close" type="submit">Close</button></form>
        </div>
        <p class="label">Places</p>
        <div class="ft-choice-grid" role="group" aria-label="Places">${placeChoices}</div>
        <p class="label">Sounds</p>
        <div class="ft-choice-grid" role="group" aria-label="Individual sounds">${soundChoices}</div>
      </div>
    </dialog>

    <dialog class="ft-dialog" data-ft-sounds-dialog aria-labelledby="ft-sounds-h">
      <img class="ft-dialog__art" data-ft-dialog-art src="${placeArt(DEFAULT_PLACE)}" alt="" style="object-position:50% ${ART_Y[DEFAULT_PLACE] ?? 50}%">
      <div class="ft-dialog__scrim" aria-hidden="true"></div>
      <div class="ft-dialog__inner">
        <div class="ft-dialog__bar">
          <h2 id="ft-sounds-h" class="ft-dialog__h">Sounds</h2>
          <form method="dialog"><button class="ft-dialog__close" type="submit">Close</button></form>
        </div>
        <p class="ft-dialog__place"><span data-mix-place>${escapeHtml(defaultPlaceObj.name)}</span> <span class="ft-dialog__desc" data-ft-room-desc>${escapeHtml(defaultPlaceObj.short)}</span></p>
        <p class="ft-dialog__count" data-count>${defaultPlaceObj.layers.length} of 4 layers</p>
        <div class="ft-levels" data-ft-levels>${initialLevels}</div>
        <p class="label">Add a sound</p>
        <div class="ft-add-list" data-ft-add>${addChoices}</div>
        <p class="ft-dialog__full" data-full hidden>Four layers maximum. Remove one to add another.</p>
        <div class="acts ft-dialog__actions">
          <button class="act" type="button" data-copy-mix><span>Copy link</span></button>
          <button class="act" type="button" data-reset><span>Reset</span></button>
        </div>
      </div>
    </dialog>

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
        <p><button class="act" type="button" data-copy-ft-embed><span>Copy embed code</span></button></p>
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
    <script type="application/json" data-ft-art-y>${JSON.stringify(ART_Y)}</script>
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

function placeIcon() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5c3.6 4.3 5.8 7.4 5.8 10.6a5.8 5.8 0 0 1-11.6 0c0-3.2 2.2-6.3 5.8-10.6z"/></svg>`;
}

function buildEmbedFocusTimerPage() {
  const defaultPlaceObj = PLACES.find((p) => p.id === DEFAULT_PLACE) || PLACES[0];
  const startPlay = timerPlay("Start", "data-embed-ft-start").replace(
    'data-timer-start-label',
    "data-embed-ft-start-label"
  );
  const muteAct = renderAct({ icon: "mix", label: "Audio on", attrs: "data-embed-ft-mute aria-pressed=\"false\" aria-label=\"Mute ambient audio\"" })
    .replace("<span>Audio on</span>", "<span data-embed-ft-mute-label>Audio on</span>");
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>Hushfield Focus Timer Embed</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="/favicon.svg">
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
<body class="embed-body ft-embed-body" data-focus-session-only="true" data-default-place="${DEFAULT_PLACE}">
  <div class="ft-stage ft-stage--embed" data-embed-focus-timer data-focus-state="idle" aria-label="Hushfield focus timer">
    <div class="ft-art" aria-hidden="true">${artHtml(DEFAULT_PLACE)}</div>
    <div class="ft-shade" aria-hidden="true"></div>
    <div class="ft-maincol">
      <div class="ft-timewrap">
        <div class="timer-display ft-countdown" data-embed-ft-display aria-live="off">25:00</div>
        <div class="ft-done-big" aria-hidden="true">Done.</div>
      </div>
      <p class="ft-statewrap"><span class="ft-state" data-embed-ft-status>Ready · 25m</span></p>
      <div class="ft-controls">
        ${startPlay}
        <button class="act ft-embed-reset" type="button" data-embed-ft-reset hidden><span>Reset</span></button>
      </div>
    </div>
    ${dropColHtml({ value: 25 })}
    <div class="ft-bottom">
      <span class="act ft-place-name-static"><span class="act__icon">${placeIcon()}</span><span data-mix-place>${escapeHtml(defaultPlaceObj.name)}</span></span>
      <div class="acts ft-bottom-acts">
        ${muteAct}
        <a class="act" href="${SITE.domain}/focus-timer/" target="_blank" rel="noopener"><span>Hushfield</span></a>
      </div>
    </div>
  </div>
  <script type="application/json" data-ft-art-y>${JSON.stringify(ART_Y)}</script>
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
