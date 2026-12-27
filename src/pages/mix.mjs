import { PLACES, SOUNDS } from "../data/catalog.mjs";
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

function buildMixPage() {
  const presetOpts = PLACES.map(
    (p) => `<option value="${p.id}"${p.id === "corner-table-rain-outside" ? " selected" : ""}>${escapeHtml(p.name)} (${escapeHtml(p.intent)})</option>`
  ).join("");

  const content = `<main>
    <section class="hero hero--compact hero--tool" aria-labelledby="mix-page-h">
      <div class="hero__art" style="background-image:url(/assets/places/corner-table-rain-outside.webp)"></div>
      <div class="hero__inner">
        <div>
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Room Preview" }])}
          <p class="eyebrow">Sound Mixer</p>
          <h1 id="mix-page-h">Custom Ambient Sound Mixer</h1>
          <p class="hero__lede">Preview this custom 4-layer ambient sound room in your browser, adjust the levels, or download Hushfield on iOS and Android for ad-free, screen-off playback.</p>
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
        <div class="tool-split">
          ${renderMixerSheet("Corner Table, Rain Outside", 3, false).replace('class="ui sheet"', 'class="ui sheet ui--wide"')}
          <div style="display:grid;gap:var(--space-md)">
            <div class="ui sheet ui--wide">
              <p class="ui__title">Starter room preset</p>
              <p class="ui__sub" style="margin-bottom:.75rem">Switch the starting Place before customizing layers.</p>
              <span class="select-wrap">
                <select class="select" data-mix-preset aria-label="Starter room preset">
                  ${presetOpts}
                </select>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
              </span>
            </div>
            <div class="ui sheet ui--wide">
              <p class="ui__title">Embed this preview</p>
              <p class="ui__sub">Paste into Notion (<code>/embed</code>), Obsidian, or any HTML page.</p>
              <textarea data-embed-code aria-label="Embed code" readonly rows="3" style="width:100%;margin-top:.75rem;padding:.75rem;border-radius:10px;background:var(--color-paper);color:var(--color-ink-2);border:1px solid var(--color-rule);font-family:monospace;font-size:.82rem"></textarea>
              <div style="margin-top:.75rem">
                <button class="btn" type="button" data-copy-embed>Copy embed code</button>
              </div>
            </div>
          </div>
        </div>
        ${renderLinkRow(
          [
            { href: "/focus-timer/", label: "Focus Timer" },
            { href: "/noise-generator/", label: "Noise Lab" },
            { href: "/places/", label: "Browse Places" },
            { href: "/sounds/", label: "Browse Sounds" },
            { href: "/for/sleep/", label: "For Sleep" },
            { href: "/for/focus/", label: "For Focus" }
          ],
          "Explore more rooms and tools"
        )}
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
  <script src="/scripts/mix.js" defer></script>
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


export function buildMixPages() {
  return [buildMixPage(), buildEmbedPage()];
}
