import { INTENTS, PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import {
  renderBreadcrumbs,
  renderGetBand,
  renderLinkRow,
  renderMixerSheet,
  renderPlayDial,
  renderQrHandoff,
  renderStoreButtons
} from "../templates/components.mjs";

function buildNoiseGeneratorPage() {
  const content = `<main data-noise-lab>
    <section class="hero hero--compact hero--tool" aria-labelledby="nl-h">
      <div class="hero__art" style="background-image:url(/assets/places/below-the-falls.webp)"></div>
      <div class="hero__inner">
        <div>
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Noise Lab" }])}
          <p class="eyebrow">Noise Lab</p>
          <h1 id="nl-h">Brown, Pink &amp; White Noise Generator</h1>
          <p class="hero__lede">An interactive 30-minute daily ad-free browser generator for brown, pink, and white noise for sleep, focus, and masking background noise. Blend with rain, wind, or firelight stems below, and play screen-off on iOS and Android.</p>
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
            <p style="font-size:var(--text-sm);color:var(--color-ink-2);margin-top:.35rem">Balanced natural spectrum, warmer than white noise, lighter than brown.</p>
          </button>
          <button class="noise-card" type="button" data-noise-color="synth:white">
            <b>White Noise</b>
            <p style="font-size:var(--text-sm);color:var(--color-ink-2);margin-top:.35rem">Even full-spectrum masking for sharp voices or sudden household sounds.</p>
          </button>
        </div>

        <div class="ui sheet ui--wide">
          <div class="mixer__head">
            <div>
              <p class="ui__title">Tone &amp; Preview</p>
              <p class="ui__sub">30-minute daily browser allowance · <a href="#get" style="color:var(--color-link)">15m to 2h sleep timer in app →</a></p>
            </div>
            <div class="mixer__actions" style="align-items:center">
              <span class="eyebrow" data-lab-status style="margin:0;letter-spacing:.04em">Ready · 30 min today</span>
              <button class="btn btn--accent" type="button" data-toggle-play data-lab-play aria-pressed="false" style="padding:0 1.1rem">Play</button>
            </div>
          </div>
          <div class="layer" style="grid-template-columns:1fr;margin-top:1rem">
            <div class="layer__top"><b>Warmth (Low-pass filter)</b><span data-tone-val>Open</span></div>
            <input type="range" min="0" max="100" value="100" step="1" style="--v:100%" data-tone-slider aria-label="Tone warmth filter">
          </div>
        </div>
        ${renderLinkRow(
          [
            { href: "/sounds/pink-noise/", label: "Pink Noise" },
            { href: "/sounds/white-noise/", label: "White Noise" },
            { href: "/sounds/deep-brown-noise/", label: "Deep Brown Noise" },
            { href: "/for/sleep/", label: "For Sleep" },
            { href: "/for/focus/", label: "For Focus" },
            { href: "/for/noise-masking/", label: "For Noise Masking" },
            { href: "/for/concentration/", label: "For Studying" }
          ],
          "Explore color noise & mood"
        )}
      </div>
    </section>

    <section class="section" aria-labelledby="nl-mix-h">
      <div class="section__inner tool-panel">
        <div class="section__head">
          <h2 id="nl-mix-h">Preview real recordings on top</h2>
          <p>Blend up to three Hushfield stems, like Rain on the Window or Soft Wind, in this interactive demo, then save mixes on-device in the mobile app.</p>
        </div>
        ${renderMixerSheet("Noise Lab", 1, true).replace('class="ui sheet"', 'class="ui sheet ui--wide"')}
        ${renderLinkRow(
          [
            { href: "/focus-timer/", label: "Focus Timer" },
            { href: "/mix/", label: "Custom Sound Mixer" },
            { href: "/places/", label: "Browse Places" },
            { href: "/sounds/", label: "Browse Sounds" }
          ],
          "Explore more rooms and tools"
        )}
      </div>
    </section>

    ${renderGetBand({
      heading: "Mask noise all night, screen off.",
      lede: "Noise Lab includes 30 minutes of daily browser playback (separate from Places and Sounds) and stops when your phone locks. Keep brown noise and layered rain running ad-free and offline until morning in Hushfield.",
      placement: "noise_lab_bottom"
    })}
  </main>`;

  const title = "Brown, Pink & White Noise Generator";
  const description =
    "Interactive brown, pink, and white noise generator with a warmth filter, rain layering, and 30 min daily browser playback. Play ad-free or screen-off.";
  const jsonLd = graphSchema(
    {
      "@type": "WebApplication",
      name: title,
      url: `${SITE.domain}/noise-generator/`,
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
      { name: "Noise Lab", path: "/noise-generator/" }
    ])
  );

  return {
    path: "/noise-generator/",
    html: renderLayout({
      title,
      description,
      path: "/noise-generator/",
      overlayHeader: true,
      hasPlayer: true,
      bodyAttrs: 'data-preview-key="hushfield.noise_lab" data-preview-limit="1800"',
      extraScripts: ["/scripts/tools.js"],
      jsonLd,
      content
    })
  };
}

function buildFocusTimerPage() {
  const DEFAULT_PLACE = "empty-office-rain-outside";
  const FEATURED_ROOMS = [
    { id: "empty-office-rain-outside", label: "Empty Office" },
    { id: "corner-table-rain-outside", label: "Corner Café" },
    { id: "below-the-falls", label: "Below the Falls" },
    { id: "top-floor-in-the-rain", label: "Top Floor Rain" },
    { id: "fireside-rain-on-the-glass", label: "Fireside Rain" },
    { id: "room-above-a-wet-street", label: "Wet Street" }
  ];
  const defaultPlaceObj = PLACES.find((p) => p.id === DEFAULT_PLACE) || PLACES[0];

  const placeOpts = PLACES.map(
    (p) =>
      `<option value="place:${p.id}"${p.id === DEFAULT_PLACE ? " selected" : ""}>${escapeHtml(p.name)} (${escapeHtml(p.intent)})</option>`
  ).join("");
  const soundOpts = Object.entries(SOUNDS)
    .map(([id, s]) => `<option value="sound:${id}">${escapeHtml(s.name)}</option>`)
    .join("");

  const quickRooms = FEATURED_ROOMS.map((room) => {
    const p = PLACES.find((item) => item.id === room.id);
    if (!p) return "";
    const active = room.id === DEFAULT_PLACE;
    return `<button class="ft-room-pill${active ? " is-active" : ""}" type="button" data-quick-place="${p.id}" aria-pressed="${active ? "true" : "false"}" aria-label="${escapeHtml(p.name)}: ${escapeHtml(p.short)}" title="${escapeHtml(p.name)}">
      <img src="/assets/places/${p.id}-sm.webp" alt="" width="32" height="32">
      <span>${escapeHtml(room.label)}</span>
    </button>`;
  }).join("");

  const watchStops = Array.from({ length: 26 }, (_, i) => i + 5)
    .map((m) => {
      const major = m % 5 === 0;
      return `<div class="ft-watch__stop${major ? " ft-watch__stop--major" : ""}" role="option" id="dur-opt-${m}" data-value="${m}" aria-label="${m} minutes" aria-selected="${m === 25 ? "true" : "false"}">
        <span class="ft-watch__tick" aria-hidden="true"></span>
        <span class="ft-watch__num">${m}</span>
      </div>`;
    })
    .join("");

  const content = `<main class="ft-main" data-focus-timer data-focus-state="idle">
    <section class="hero ft-stage" id="ft-stage" aria-labelledby="ft-h">
      <div class="hero__art" style="background-image:url(/assets/places/${DEFAULT_PLACE}.webp)"></div>
      <div class="ft-studio">
        <div class="ft-instrument">
          <div class="ft-instrument__bar">
            <h1 id="ft-h" class="ft-title">Ambient Focus Timer</h1>
            <button class="ft-focus-toggle" type="button" data-focus-mode-toggle aria-pressed="false">
              <svg class="ft-ico-expand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
              </svg>
              <svg class="ft-ico-exit" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7"/>
              </svg>
              <span data-focus-mode-label>Focus view</span>
            </button>
          </div>

          <div class="ft-mode-switch" role="group" aria-label="Timer mode" data-mode-switch>
            <button class="ft-mode-btn is-active" type="button" data-timer-mode-btn="single" aria-pressed="true">Single</button>
            <button class="ft-mode-btn" type="button" data-timer-mode-btn="pomodoro" aria-pressed="false">Pomodoro 25/5</button>
          </div>

          <div class="ft-clock" data-clock-wrap>
            <span class="ft-clock__halo" aria-hidden="true"></span>
            <svg class="ft-clock__ring" viewBox="0 0 240 240" aria-hidden="true">
              <circle class="ft-clock__ticks" cx="120" cy="120" r="112" pathLength="60"/>
              <circle class="ft-clock__track" cx="120" cy="120" r="102" pathLength="1"/>
              <circle class="ft-clock__prog prog" cx="120" cy="120" r="102" pathLength="1"/>
            </svg>
            <div class="ft-clock__face">
              <span class="ft-state">
                <span class="ft-state__dot" aria-hidden="true"></span>
                <span data-timer-mode>Ready · 25 min</span>
              </span>
              <div class="timer-display ft-countdown" data-timer-display aria-live="off">25:00</div>
              <p class="ft-clock__sub" data-timer-sub>Audio fades gently at 0:00</p>
            </div>
          </div>

          <div class="ft-duration" data-wheel-group role="group" aria-label="Focus session duration">
            <div class="ft-watch" data-watch-wrap>
              <div class="ft-watch__needle" aria-hidden="true"></div>
              <div class="ft-watch__track" data-wheel-listbox role="listbox" aria-label="Duration in minutes" aria-orientation="horizontal" tabindex="0" aria-activedescendant="dur-opt-25">
                ${watchStops}
              </div>
            </div>
          </div>

          <div class="ft-session-meta" data-session-meta hidden>
            <span data-session-block>25 min block</span>
            <span aria-hidden="true">·</span>
            <span data-session-room>${escapeHtml(defaultPlaceObj.name)}</span>
          </div>

          <div class="ft-controls">
            <button class="btn btn--accent ft-btn-primary" type="button" data-timer-start>
              <svg class="ft-btn-ico ft-btn-ico--play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
              <svg class="ft-btn-ico ft-btn-ico--pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
              <span data-timer-start-label>Start 25m session</span>
            </button>
            <button class="btn ft-btn-reset" type="button" data-timer-skip-break hidden>
              <span>Skip break</span>
            </button>
            <button class="btn ft-btn-reset" type="button" data-timer-end hidden>
              <svg class="ft-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
              <span>Reset</span>
            </button>
          </div>

          <a class="ft-room-jump" href="#ft-sound-panel">
            <img data-ft-room-thumb src="/assets/places/${DEFAULT_PLACE}-sm.webp" alt="" width="28" height="28">
            <span class="ft-room-jump__text"><strong data-ft-room>${escapeHtml(defaultPlaceObj.name)}</strong></span>
            <span class="ft-room-jump__action">Room &amp; Mix <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px"><path d="m6 9 6 6 6-6"/></svg></span>
          </a>

          <div class="ft-done" data-focus-demo-done hidden>
            <p class="ft-done__lead" data-ft-done-lead>Session complete. Take a breath before your next block.</p>
            <div class="ft-done__actions">
              <button class="btn ft-done__btn" type="button" data-ft-restart>Start another block</button>
              <a class="ft-done__link" data-ft-next-room href="/places/fireside-rain-on-the-glass/">Wind down in Fireside, Rain on the Glass →</a>
              <a class="ft-done__link" href="#get">Take this room screen-off on your phone →</a>
            </div>
          </div>

          <p class="ft-keys" aria-hidden="true">
            <span><kbd>Space</kbd> Start / Pause</span>
            <span><kbd>R</kbd> Reset</span>
            <span><kbd>F</kbd> Focus view</span>
          </p>
        </div>

        <aside class="ui sheet ui--wide ft-studio-panel" id="ft-sound-panel" aria-labelledby="ft-room-h">
          <div class="ft-panel-head">
            <div>
              <h2 id="ft-room-h" class="ft-panel-title">Sound Environment</h2>
              <p class="ft-panel-sub" data-ft-room-desc>${escapeHtml(defaultPlaceObj.short)}</p>
            </div>
          </div>

          <div class="ft-rooms" role="group" aria-label="Quick focus rooms">
            ${quickRooms}
          </div>

          <label class="ft-select-field">
            <span class="ft-field-label">All Places &amp; Sounds</span>
            <span class="select-wrap ft-select-wrap">
              <select class="select" data-focus-place>
                <optgroup label="Places">${placeOpts}</optgroup>
                <optgroup label="Individual Sounds">${soundOpts}</optgroup>
              </select>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </span>
          </label>

          <div class="ft-mixer">
            <div class="mixer__head">
              <div>
                <p class="ft-mixer__title"><b data-mix-place>${escapeHtml(defaultPlaceObj.name)}</b></p>
                <p class="ui__sub" data-count>2 of 4 layers</p>
              </div>
              <div class="mixer__actions">
                <button class="text-btn" type="button" data-copy-mix>Copy link</button>
                <button class="text-btn" type="button" data-reset>Reset</button>
              </div>
            </div>
            <ul class="layers" data-layers></ul>
            <details class="ft-add-drawer" data-add-drawer>
              <summary class="ft-add-summary">
                <span>Add a sound layer</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
              </summary>
              <div class="ft-add-body">
                <div class="add" data-add></div>
                <p class="full" data-full hidden>Four layers maximum. Remove one to add another.</p>
              </div>
            </details>
          </div>

          <details class="ft-add-drawer ft-embed-drawer" data-ft-embed-drawer>
            <summary class="ft-add-summary">
              <span>Embed this timer</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <div class="ft-add-body">
              <p class="ft-embed-note">Add this focus room and countdown to Notion, Obsidian, or your site.</p>
              <textarea class="ft-embed-code" data-ft-embed-code readonly rows="3" aria-label="Focus timer embed code"></textarea>
              <div class="ft-embed-actions">
                <button class="btn ft-embed-copy" type="button" data-copy-ft-embed>Copy embed code</button>
              </div>
            </div>
          </details>
        </aside>
      </div>
    </section>

    <section class="ft-get" id="get" aria-labelledby="get-h">
      <div class="ft-get__card">
        <div class="ft-get__copy">
          <h2 id="get-h">Keep your focus room running screen-off.</h2>
          <p>Browser sessions run 5 to 30 minutes with no ads or account. Take every Place offline with saved custom mixes on iOS and Android.</p>
          ${renderLinkRow(
            [
              { href: "/noise-generator/", label: "Noise Lab" },
              { href: "/mix/", label: "Sound Mixer" },
              { href: "/places/", label: "All Places" },
              { href: "/for/concentration/", label: "For Studying" }
            ],
            "Explore more focus rooms and tools"
          )}
          <p class="ft-get__meta">Free to download · No account · No third-party ads · Optional Pro Access · <a href="/privacy/">Privacy</a></p>
        </div>
        <div class="ft-get__actions">
          ${renderStoreButtons("focus_timer_bottom")}
          ${renderQrHandoff("focus_timer_bottom")}
        </div>
      </div>
    </section>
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
      extraStyles: ["/styles/focus-timer.css"],
      extraScripts: ["/scripts/tools.js"],
      jsonLd,
      content
    })
  };
}

function buildMixPage() {
  const DEFAULT_PLACE = "corner-table-rain-outside";
  const defaultPlace = PLACES.find((p) => p.id === DEFAULT_PLACE) || PLACES[0];
  const intentName = (id) => (id === "mask" ? "Mask" : INTENTS.find((i) => i.id === id)?.name || id);

  const presetRows = PLACES.map((p) => {
    const active = p.id === DEFAULT_PLACE;
    return `<li><button class="ed-row${active ? " is-active" : ""}" type="button" data-preset-place="${p.id}" aria-pressed="${active ? "true" : "false"}" aria-label="${escapeHtml(p.name)}: ${escapeHtml(p.short)}">
      <span class="ed-row__lead">${escapeHtml(intentName(p.intent))}</span>
      <span><span class="ed-row__name">${escapeHtml(p.name)}</span><span class="ed-row__meta">${escapeHtml(p.short)}</span></span>
      <span class="ed-row__tag" data-mx-tag${active ? "" : " hidden"}>${active ? "Selected" : ""}</span>
    </button></li>`;
  }).join("");

  const figureArt = PLACES.map((p) => {
    const active = p.id === DEFAULT_PLACE;
    return `<img data-ed-swap data-mx-art="${p.id}" src="/assets/places/${p.id}.webp" alt="" width="1200" height="800" loading="${active ? "eager" : "lazy"}" decoding="async"${active ? ' class="is-cur"' : ""}>`;
  }).join("");

  const content = `<main class="mx">
    <section class="hero ed-hero ed-hero--short" aria-labelledby="mix-page-h">
      <div class="ed-hero__art" style="background-image:url(/assets/places/${DEFAULT_PLACE}.webp)"></div>
      <div class="ed-hero__inner">
        <div class="ed-crumbs">${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Room Preview" }])}</div>
        <p class="ed-eyebrow">Sound Mixer</p>
        <h1 id="mix-page-h" class="ed-hero__title">Custom Ambient Sound Mixer</h1>
        <p class="ed-hero__lede">Preview this custom 4-layer ambient sound room in your browser, adjust the levels, or download Hushfield on iOS and Android for ad-free, screen-off playback.</p>
        <div class="mx-tunerow">
          <button class="ed-tune" type="button" data-toggle-play data-mix-tune aria-pressed="false" aria-label="Preview custom room">
            <svg class="ed-tune__play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
            <svg class="ed-tune__pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
          </button>
          <p class="ed-status" data-mix-status role="status">Sound starts quietly.</p>
        </div>
        <div class="mx-hero__stores">${renderStoreButtons("mix_hero")}</div>
        <div class="mx-actions">
          <button class="ed-textbtn" type="button" data-copy-mix>Copy preview link</button>
          <button class="ed-textbtn" type="button" data-export-card>Download room card</button>
        </div>
      </div>
    </section>

    <section class="ed-section" aria-labelledby="mix-pick-h">
      <div class="ed-head ed-rv">
        <h2 id="mix-pick-h">Start from a place.</h2>
        <p>Pick the room, then change its layers below. The mix you hear here is the mix the link carries.</p>
      </div>
      <div class="mx-stage ed-rv">
        <ol class="ed-index" aria-label="Starter room presets">${presetRows}</ol>
        <figure class="ed-figure mx-figure ed-sticky" data-mx-figure aria-hidden="true">
          <div class="ed-figure__frame">${figureArt}</div>
          <figcaption><b data-mx-art-name>${escapeHtml(defaultPlace.name)}</b><span class="num" data-mx-art-meta>${escapeHtml(`${defaultPlace.layers.length} layers · ${defaultPlace.duration}`)}</span></figcaption>
        </figure>
      </div>
    </section>

    <section class="ed-section" aria-labelledby="mix-ctrl-h">
      <div class="ed-head ed-rv">
        <h2 id="mix-ctrl-h"><span data-mix-place>${escapeHtml(defaultPlace.name)}</span>, mixed.</h2>
        <p>Four layers at most. Raise one, let another in, or take a layer away — the room keeps playing while you change it.</p>
      </div>
      <div class="mx-mix ed-rv">
        <div class="mx-mixhead">
          <p class="mx-count num" data-count>${defaultPlace.layers.length} of 4 layers</p>
          <div class="mx-mixactions">
            <button class="ed-textbtn" type="button" data-copy-mix>Copy preview link</button>
            <button class="ed-textbtn" type="button" data-reset>Reset</button>
          </div>
        </div>
        <ul class="layers mx-layers" data-layers></ul>
        <p class="ed-eyebrow mx-addlabel" id="mx-add-h">Add a layer</p>
        <div class="add mx-add" data-add role="group" aria-labelledby="mx-add-h"></div>
        <p class="mx-full" data-full hidden>Four layers maximum. Remove one to add another.</p>
        <p class="mx-note">Changes stay in this preview. <a href="#get">Save custom mixes on-device in the app →</a></p>
      </div>
      <noscript><p class="ed-lede">Listening here needs JavaScript. Browse the places in the <a href="/places/">catalogue</a> instead — every room is one tap away in the app.</p></noscript>
    </section>

    <section class="ed-section" aria-labelledby="mix-embed-h">
      <div class="ed-split ed-split--even">
        <div class="ed-rv">
          <h2 id="mix-embed-h">Embed this preview</h2>
          <p class="ed-lede">Paste into Notion (<code>/embed</code>), Obsidian, or any HTML page. It follows the mix above.</p>
          <textarea class="mx-embed" data-embed-code aria-label="Embed code" readonly rows="4"></textarea>
          <button class="ed-textbtn" type="button" data-copy-embed>Copy embed code</button>
        </div>
        <div class="ed-rv">
          <h2>More rooms and tools</h2>
          <div class="ed-quiet">${renderLinkRow(
            [
              { href: "/focus-timer/", label: "Focus Timer" },
              { href: "/noise-generator/", label: "Noise Lab" },
              { href: "/places/", label: "Browse Places" },
              { href: "/sounds/", label: "Browse Sounds" },
              { href: "/for/sleep/", label: "For Sleep" },
              { href: "/for/focus/", label: "For Focus" }
            ],
            "Explore more rooms and tools"
          )}</div>
        </div>
      </div>
    </section>

    ${renderGetBand({ mode: "mix", placement: "mix_bottom" })}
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
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD"
      }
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
      extraStyles: ["/styles/mixer.css"],
      extraScripts: ["/scripts/tools.js"],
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
  <script src="/scripts/tools.js" defer></script>
  <script src="/scripts/analytics.js" defer></script>
</head>
<body class="embed-body">
  <div class="embed-card">
    <div class="embed-card__head">
      <div class="embed-card__title">
        <img data-embed-art src="/assets/places/corner-table-rain-outside-sm.webp" alt="" width="40" height="40">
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

function buildEmbedFocusTimerPage() {
  const DEFAULT_PLACE = "empty-office-rain-outside";
  const defaultPlaceObj = PLACES.find((p) => p.id === DEFAULT_PLACE) || PLACES[0];
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Hushfield Focus Timer Embed</title>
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
  <script src="/scripts/tools.js" defer></script>
  <script src="/scripts/analytics.js" defer></script>
</head>
<body class="embed-body" data-focus-session-only="true" data-default-place="${DEFAULT_PLACE}">
  <div class="embed-card embed-ft" data-embed-focus-timer data-focus-state="idle">
    <div class="embed-card__head">
      <div class="embed-card__title">
        <img data-embed-art src="/assets/places/${DEFAULT_PLACE}-sm.webp" alt="" width="40" height="40">
        <div style="min-width:0">
          <b data-mix-place style="display:block;line-height:1.2">${escapeHtml(defaultPlaceObj.name)}</b>
          <span class="eyebrow embed-ft__status" data-embed-ft-status>Ready · 25m</span>
        </div>
      </div>
      <a class="btn embed-ft__brand" href="${SITE.domain}/focus-timer/" target="_blank" rel="noopener">Hushfield ↗</a>
    </div>
    <div class="embed-ft__body">
      <div class="embed-ft__time" data-embed-ft-display aria-live="off">25:00</div>
      <div class="embed-ft__actions">
        <button class="btn btn--accent embed-ft__start" type="button" data-embed-ft-start>Start</button>
        <button class="btn embed-ft__mute" type="button" data-embed-ft-mute aria-pressed="false" aria-label="Mute ambient audio">Audio on</button>
        <button class="btn embed-ft__reset" type="button" data-embed-ft-reset hidden>Reset</button>
      </div>
    </div>
  </div>
</body>
</html>`;

  return {
    path: "/embed/focus-timer/",
    sitemap: false,
    html
  };
}

export function buildToolPages() {
  return [
    buildNoiseGeneratorPage(),
    buildFocusTimerPage(),
    buildMixPage(),
    buildEmbedPage(),
    buildEmbedFocusTimerPage()
  ];
}
