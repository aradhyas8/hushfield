import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import {
  renderBreadcrumbs,
  renderGetBand,
  renderMixerSheet,
  renderPlayDial,
  renderStoreButtons
} from "../templates/components.mjs";

function buildNoiseGeneratorPage() {
  const content = `<main data-noise-lab>
    <section class="hero hero--compact" aria-labelledby="nl-h">
      <div class="hero__art" style="background-image:url(/assets/places/below-the-falls.webp)"></div>
      <div class="hero__inner">
        <div>
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Noise Lab" }])}
          <h1 id="nl-h">Brown, Pink &amp; White Noise Demo</h1>
          <p class="hero__lede">An interactive 2:30 browser preview of color noise for sleep, focus, and masking background noise. Blend with rain or airflow stems below—and take Hushfield to bed on iOS and Android.</p>
          <div class="hero__ctas">${renderStoreButtons("noise_lab")}</div>
        </div>
        ${renderPlayDial("Synthesized Brown Noise", "Preview Brown Noise")}
      </div>
    </section>

    <section class="section" aria-labelledby="nl-pick-h">
      <div class="section__inner tool-panel">
        <div class="section__head">
          <h2 id="nl-pick-h">Choose a noise profile to preview</h2>
        </div>
        <div class="noise-cards">
          <button class="noise-card is-active" type="button" data-noise-color="synth:brown">
            <b>Brown Noise</b>
            <p style="font-size:var(--text-sm);color:var(--color-ink-2);margin-top:.35rem">Deep, low-frequency rumble. Ideal for softening traffic and neighbor thuds.</p>
          </button>
          <button class="noise-card" type="button" data-noise-color="synth:pink">
            <b>Pink Noise</b>
            <p style="font-size:var(--text-sm);color:var(--color-ink-2);margin-top:.35rem">Balanced natural spectrum—warmer than white noise, lighter than brown.</p>
          </button>
          <button class="noise-card" type="button" data-noise-color="synth:white">
            <b>White Noise</b>
            <p style="font-size:var(--text-sm);color:var(--color-ink-2);margin-top:.35rem">Even full-spectrum masking for sharp voices or sudden household sounds.</p>
          </button>
        </div>

        <div class="ui sheet">
          <div class="mixer__head">
            <div>
              <p class="ui__title">Tone &amp; Preview</p>
              <p class="ui__sub">2:30 interactive browser preview · <a href="#get" style="color:var(--color-link)">15m–2h sleep timer in app →</a></p>
            </div>
          </div>
          <div class="layer" style="grid-template-columns:1fr;margin-top:1rem">
            <div class="layer__top"><b>Warmth (Low-pass filter)</b><span data-tone-val>Open</span></div>
            <input type="range" min="350" max="18000" value="18000" step="50" style="--v:100%" data-tone-slider aria-label="Tone warmth filter">
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="nl-mix-h">
      <div class="section__inner">
        <div class="section__head">
          <h2 id="nl-mix-h">Preview real recordings on top</h2>
          <p>Blend up to three Hushfield stems—like Rain on the Window or Air Conditioner—in this interactive demo, then save mixes on-device in the mobile app.</p>
        </div>
        ${renderMixerSheet("Noise Lab", 1, true)}
      </div>
    </section>

    ${renderGetBand({
      heading: "Mask noise all night, screen off.",
      lede: "Browser previews stop at 2:30 or when your phone locks. Keep brown noise and layered rain running offline until morning in Hushfield.",
      placement: "noise_lab_bottom"
    })}
  </main>`;

  return {
    path: "/noise-generator/",
    html: renderLayout({
      title: "Noise Lab Interactive Preview · Brown, Pink & White Noise",
      description:
        "Try Hushfield's interactive browser demo for brown, pink, and white noise with a warmth filter and ambient layering. Get the full app on iOS and Android.",
      path: "/noise-generator/",
      hasPlayer: true,
      extraScripts: ["/scripts/tools.js"],
      content
    })
  };
}

function buildFocusTimerPage() {
  const placeOpts = PLACES.map(
    (p) => `<option value="place:${p.id}"${p.id === "empty-office-rain-outside" ? " selected" : ""}>${escapeHtml(p.name)} (${escapeHtml(p.intent)})</option>`
  ).join("");
  const soundOpts = Object.entries(SOUNDS)
    .map(([id, s]) => `<option value="sound:${id}">${escapeHtml(s.name)}</option>`)
    .join("");
  const wheelOpts = [5, 10, 15, 20, 25, 30]
    .map(
      (m) =>
        `<div class="wheel-option" role="option" id="dur-opt-${m}" data-value="${m}" aria-selected="${m === 25 ? "true" : "false"}">${m} min</div>`
    )
    .join("");

  const content = `<main data-focus-timer>
    <section class="hero hero--compact" aria-labelledby="ft-h">
      <div class="hero__art" style="background-image:url(/assets/places/empty-office-rain-outside.webp)"></div>
      <div class="hero__inner">
        <div>
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Focus Timer" }])}
          <h1 id="ft-h">Focus Timer</h1>
          <p class="hero__lede">Run focused 5 to 30 minute work blocks paired with any Hushfield Place or sound. Audio stops gently when your session ends—start another anytime, or get Hushfield on iOS and Android for screen-off sessions.</p>
          <div class="hero__ctas">${renderStoreButtons("focus_timer_hero")}</div>
        </div>
        <div class="ui sheet" style="text-align:center">
          <p class="eyebrow" data-timer-mode>Select duration</p>
          <div class="wheel-group" data-wheel-group role="group" aria-label="Focus session duration">
            <div class="wheel-frame">
              <div class="wheel-highlight" aria-hidden="true"></div>
              <div class="wheel-listbox" data-wheel-listbox role="listbox" aria-label="Duration in minutes" tabindex="0" aria-activedescendant="dur-opt-25">
                ${wheelOpts}
              </div>
            </div>
          </div>
          <div class="timer-display" data-timer-display hidden style="margin:.75rem 0">25:00</div>
          <div style="display:flex;justify-content:center;gap:.5rem;margin-top:1.25rem">
            <button class="btn btn--accent" type="button" data-timer-start>Start 25m session</button>
            <button class="btn" type="button" data-timer-end hidden>End session</button>
          </div>
          <div data-focus-demo-done hidden style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--color-rule)">
            <p class="ui__sub" style="color:var(--color-ink);margin-bottom:.75rem">Focus session complete. Start another block above, or take Hushfield offline on your phone.</p>
            ${renderStoreButtons("focus_timer_demo_end")}
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="ft-room-h">
      <div class="section__inner tool-panel">
        <div class="section__head">
          <h2 id="ft-room-h">Choose a focus room or sound</h2>
        </div>
        <label style="display:grid;gap:.35rem;max-width:var(--col)">
          <span class="ui__label" style="margin:0">Active Place or Sound</span>
          <span class="select-wrap">
            <select class="select" data-focus-place>
              <optgroup label="Places">${placeOpts}</optgroup>
              <optgroup label="Individual Sounds">${soundOpts}</optgroup>
            </select>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </span>
        </label>
        ${renderMixerSheet("Empty Office, Rain Outside", 2, true)}
      </div>
    </section>

    ${renderGetBand({
      mode: "focus",
      heading: "Carry this focus room into full sessions.",
      placement: "focus_timer_bottom"
    })}
  </main>`;

  return {
    path: "/focus-timer/",
    html: renderLayout({
      title: "Focus Timer · Ambient Rain & Brown Noise (5–30 min)",
      description:
        "Run 5 to 30 minute focus sessions with any Hushfield Place or ambient sound. Audio stops gently when your block ends.",
      path: "/focus-timer/",
      hasPlayer: true,
      defaultPlace: "empty-office-rain-outside",
      bodyAttrs: 'data-focus-session-only="true"',
      extraScripts: ["/scripts/tools.js"],
      content
    })
  };
}

function buildMixPage() {
  const content = `<main>
    <section class="hero hero--compact" aria-labelledby="mix-page-h">
      <div class="hero__art" style="background-image:url(/assets/places/corner-table-rain-outside.webp)"></div>
      <div class="hero__inner">
        <div>
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Room Preview" }])}
          <h1 id="mix-page-h" data-mix-place>Corner Table, Rain Outside</h1>
          <p class="hero__lede">Preview this custom 4-layer Hushfield room in your browser, adjust the levels, or download Hushfield on iOS and Android to save mixes on-device.</p>
          <div class="hero__ctas">${renderStoreButtons("mix_hero")}</div>
          <div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-top:1rem">
            <button class="btn" type="button" data-copy-mix>Copy preview link</button>
            <button class="btn" type="button" data-export-card>Download room card</button>
          </div>
        </div>
        ${renderPlayDial("Corner Table, Rain Outside", "Preview custom room")}
      </div>
    </section>

    <section class="section" aria-labelledby="mix-ctrl-h">
      <div class="section__inner tool-panel">
        <h2 id="mix-ctrl-h" class="sr">Customize layers</h2>
        ${renderMixerSheet("Corner Table, Rain Outside", 3, false)}

        <div class="ui sheet">
          <p class="ui__title">Embed this preview</p>
          <p class="ui__sub">Paste into Notion (<code>/embed</code>), Obsidian, or any HTML page.</p>
          <textarea data-embed-code aria-label="Embed code" readonly rows="3" style="width:100%;margin-top:.75rem;padding:.75rem;border-radius:10px;background:var(--color-paper);color:var(--color-ink-2);border:1px solid var(--color-rule);font-family:monospace;font-size:.82rem"></textarea>
          <div style="margin-top:.75rem">
            <button class="btn" type="button" data-copy-embed>Copy embed code</button>
          </div>
        </div>
      </div>
    </section>

    ${renderGetBand({ mode: "mix", placement: "mix_bottom" })}
  </main>`;

  return {
    path: "/mix/",
    html: renderLayout({
      title: "Interactive Room Preview · Hushfield",
      description:
        "Preview and adjust a 4-layer Hushfield ambient room in your browser. Download Hushfield on iOS and Android for all-night offline playback.",
      path: "/mix/",
      hasPlayer: true,
      extraScripts: ["/scripts/tools.js"],
      content
    })
  };
}

function buildEmbedPage() {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Hushfield Interactive Preview Embed</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/hushfield-serif.woff2" crossorigin>
  <link rel="stylesheet" href="/styles/tokens.css">
  <link rel="stylesheet" href="/styles/base.css">
  <link rel="stylesheet" href="/styles/components.css">
  <script src="/assets/places/catalog.js" defer></script>
  <script src="/scripts/hush-engine.js" data-assets="/assets/" defer></script>
  <script src="/scripts/player-ui.js" data-assets="/assets/" defer></script>
  <script src="/scripts/analytics.js" defer></script>
</head>
<body class="embed-body">
  <div class="embed-card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:.75rem">
      <div style="display:flex;align-items:center;gap:.75rem;min-width:0">
        <button class="mini__btn" type="button" data-toggle-play aria-pressed="false" aria-label="Play or pause">
          <svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
          <svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
        </button>
        <div style="min-width:0">
          <b data-mix-place style="display:block;line-height:1.2">Corner Table, Rain Outside</b>
          <span class="eyebrow" data-embed-status style="text-transform:none;letter-spacing:0;margin-top:.2rem">Tap to preview · Hushfield</span>
        </div>
      </div>
      <a class="btn" href="${SITE.domain}/#get" target="_blank" rel="noopener" style="flex-shrink:0">Get Hushfield ↗</a>
    </div>
  </div>
</body>
</html>`;

  return {
    path: "/embed/",
    sitemap: false,
    html
  };
}

export function buildToolPages() {
  return [
    buildNoiseGeneratorPage(),
    buildFocusTimerPage(),
    buildMixPage(),
    buildEmbedPage()
  ];
}
