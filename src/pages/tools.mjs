import { PLACES } from "../data/catalog.mjs";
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
      <div class="hero__inner">
        <div>
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Noise Lab" }])}
          <span class="pill">0 KB synthesized · No ads · No account</span>
          <h1 id="nl-h">Brown, Pink &amp; White Noise Generator</h1>
          <p class="hero__lede">Real-time Web Audio color noise shaped for sleep, focus, and masking background noise. Blend with rain, fireplace, or ventilation stems below.</p>
          <div class="hero__ctas">${renderStoreButtons("noise_lab")}</div>
        </div>
        ${renderPlayDial("Synthesized Brown Noise", "Play Brown Noise")}
      </div>
    </section>

    <section class="section" aria-labelledby="nl-pick-h">
      <div class="section__inner tool-panel">
        <div class="section__head">
          <span class="eyebrow">Step 1 · Color spectrum</span>
          <h2 id="nl-pick-h">Choose your noise profile</h2>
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
              <p class="ui__title">Tone &amp; Timer</p>
              <p class="ui__sub" data-timer-status>Continuous playback.</p>
            </div>
          </div>
          <div style="margin-top:1rem">
            <div class="layer__top"><b>Warmth (Low-pass filter)</b><span data-tone-val>Open</span></div>
            <input type="range" min="350" max="18000" value="18000" step="50" style="width:100%;accent-color:var(--color-accent)" data-tone-slider aria-label="Tone warmth filter">
          </div>
          <p class="ui__label">Web sleep timer</p>
          <div class="add">
            <button class="chip is-active" type="button" data-sleep-min="0">Continuous</button>
            <button class="chip" type="button" data-sleep-min="15">15 min</button>
            <button class="chip" type="button" data-sleep-min="30">30 min</button>
            <button class="chip" type="button" data-sleep-min="60">60 min</button>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="nl-mix-h">
      <div class="section__inner">
        <div class="section__head">
          <span class="eyebrow">Step 2 · Blend</span>
          <h2 id="nl-mix-h">Layer real recordings on top</h2>
          <p>Add up to three Hushfield stems—like Rain on the Window or Air Conditioner—and share your mix.</p>
        </div>
        ${renderMixerSheet("Noise Lab", 1, true)}
      </div>
    </section>

    ${renderGetBand({ placement: "noise_lab_bottom" })}
  </main>`;

  return {
    path: "/noise-generator/",
    html: renderLayout({
      title: "Free Brown, Pink & White Noise Generator Online",
      description:
        "Synthesize pure brown, pink, and white noise in your browser with zero ads, a tone filter, sleep timer, and real rain/ambient layering.",
      path: "/noise-generator/",
      hasPlayer: true,
      extraScripts: ["/scripts/tools.js"],
      content
    })
  };
}

function buildFocusTimerPage() {
  const options = PLACES.map(
    (p) => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.intent)})</option>`
  ).join("");

  const content = `<main data-focus-timer>
    <section class="hero hero--compact" aria-labelledby="ft-h">
      <div class="hero__inner">
        <div>
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Focus Timer" }])}
          <span class="pill">Pomodoro + Ambient Sound</span>
          <h1 id="ft-h">Focus Timer with Ambient Places</h1>
          <p class="hero__lede">Pair structured deep-work blocks with a steady Hushfield room. Audio starts with your focus block and pauses gently at break time.</p>
        </div>
        <div class="ui sheet" style="text-align:center">
          <p class="eyebrow" data-timer-mode>Focus block</p>
          <div class="timer-display" data-timer-display style="margin:.5rem 0">25:00</div>
          <p class="ui__sub" data-timer-sessions>0 completed</p>
          <div class="add" style="justify-content:center;margin-top:1rem">
            <button class="chip is-active" type="button" data-preset="25/5">25 / 5</button>
            <button class="chip" type="button" data-preset="50/10">50 / 10</button>
            <button class="chip" type="button" data-preset="90/15">90 / 15</button>
          </div>
          <div style="display:flex;justify-content:center;gap:.5rem;margin-top:1rem">
            <button class="btn btn--accent" type="button" data-timer-start>Start focus block</button>
            <button class="btn" type="button" data-timer-reset>Reset</button>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="ft-room-h">
      <div class="section__inner tool-panel">
        <div class="section__head">
          <span class="eyebrow">Workspace soundscape</span>
          <h2 id="ft-room-h">Choose and tune your focus room</h2>
        </div>
        <label style="display:grid;gap:.35rem;max-width:24rem">
          <span class="ui__label" style="margin:0">Active Place</span>
          <select data-focus-place style="padding:.65rem .85rem;border-radius:10px;background:var(--color-paper-2);color:var(--color-ink);border:1px solid var(--color-rule)">${options}</select>
        </label>
        ${renderMixerSheet("Empty Office, Rain Outside", 2, true)}
      </div>
    </section>

    ${renderGetBand({ placement: "focus_timer_bottom" })}
  </main>`;

  return {
    path: "/focus-timer/",
    html: renderLayout({
      title: "Focus Timer with Ambient Rain & Brown Noise",
      description:
        "Free Pomodoro and deep-work focus timer paired with Hushfield's ambient Places and 4-layer sound mixer. No account or ads.",
      path: "/focus-timer/",
      hasPlayer: true,
      defaultPlace: "empty-office-rain-outside",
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
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Shared Room" }])}
          <span class="pill">Shareable Room · Stateless URL</span>
          <h1 id="mix-page-h" data-mix-place>Corner Table, Rain Outside</h1>
          <p class="hero__lede">Listen to this custom 4-layer ambient room, tweak the levels, copy a shareable link, or embed it in Notion and blogs.</p>
          <div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-top:1.25rem">
            <button class="btn btn--accent" type="button" data-copy-mix>Copy room link</button>
            <button class="btn" type="button" data-export-card>Download room card</button>
          </div>
        </div>
        ${renderPlayDial("Corner Table, Rain Outside", "Play custom room")}
      </div>
    </section>

    <section class="section" aria-labelledby="mix-ctrl-h">
      <div class="section__inner tool-panel">
        <h2 id="mix-ctrl-h" class="sr">Customize layers</h2>
        ${renderMixerSheet("Corner Table, Rain Outside", 3, false)}

        <div class="ui sheet">
          <p class="ui__title">Embed this room</p>
          <p class="ui__sub">Paste into Notion (<code>/embed</code>), Obsidian, or any HTML page.</p>
          <textarea data-embed-code readonly rows="3" style="width:100%;margin-top:.75rem;padding:.75rem;border-radius:10px;background:var(--color-paper);color:var(--color-ink-2);border:1px solid var(--color-rule);font-family:monospace;font-size:.82rem"></textarea>
          <div style="margin-top:.75rem">
            <button class="btn" type="button" data-copy-embed>Copy embed code</button>
          </div>
        </div>
      </div>
    </section>

    ${renderGetBand({ placement: "mix_bottom" })}
  </main>`;

  return {
    path: "/mix/",
    html: renderLayout({
      title: "Custom Ambient Room · Shareable Mix",
      description:
        "Listen to and customize a shareable 4-layer Hushfield ambient sound room, or embed it in Notion and websites.",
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
  <title>Hushfield Embed Player</title>
  <meta name="robots" content="noindex">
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
          <b data-mix-place style="display:block;font-family:var(--font-display);font-size:1.25rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Corner Table, Rain Outside</b>
          <span class="eyebrow" data-dial-label style="text-transform:none;letter-spacing:0">Tap to listen · Hushfield</span>
        </div>
      </div>
      <a class="btn" href="${SITE.domain}/mix/" target="_blank" rel="noopener" style="flex-shrink:0">Open in Hushfield ↗</a>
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
