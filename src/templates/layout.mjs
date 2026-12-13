import { SITE } from "../data/site.mjs";
import { PLACES } from "../data/catalog.mjs";
import { renderStoreButtons } from "./components.mjs";

export function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderLayout({
  title,
  description,
  path = "/",
  ogImage = SITE.ogImage,
  jsonLd = null,
  bodyAttrs = "",
  overlayHeader = false,
  hasPlayer = false,
  noindex = false,
  defaultPlace = "corner-table-rain-outside",
  extraStyles = [],
  extraScripts = [],
  content = ""
}) {
  const canonical = noindex ? null : `${SITE.domain}${path === "/" ? "/" : path}`;
  const fullTitle = title.includes(SITE.name) ? title : `${title} · ${SITE.name}`;

  const ldScript = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`
    : "";

  const playerScripts = hasPlayer
    ? `<script src="/assets/places/catalog.js" defer></script>
  <script src="/scripts/hush-engine.js" data-assets="/assets/" data-default-place="${escapeHtml(defaultPlace)}" defer></script>
  <script src="/scripts/player-ui.js" data-assets="/assets/" defer></script>`
    : "";

  const moreStyles = extraStyles
    .map((href) => `<link rel="stylesheet" href="${href}">`)
    .join("\n  ");

  const moreScripts = extraScripts
    .map((src) => `<script src="${src}" defer></script>`)
    .join("\n  ");

  const defaultPlaceObj = PLACES.find((p) => p.id === defaultPlace) || PLACES[0];
  const defaultPlaceName = defaultPlaceObj ? defaultPlaceObj.name : "Corner Table, Rain Outside";

  const playerShell = hasPlayer
    ? `
  <dialog class="cap" data-cap aria-labelledby="cap-h">
    <img class="cap__art" data-cap-art src="/assets/places/${escapeHtml(defaultPlace)}-sm.webp" alt="" width="480" height="270">
    <div class="cap__body">
      <h2 id="cap-h" tabindex="-1">You've reached today's 30-minute limit in <span data-cap-place>${escapeHtml(defaultPlaceName)}</span>.</h2>
      <p>Your free browser allowance resets at midnight. Keep listening without daily limits in the Hushfield app for iPhone and Android, with screen-off playback, a fade-out sleep timer, and saved mixes.</p>
      ${renderStoreButtons("preview-end")}
      <form method="dialog"><button class="text-btn">Not now</button></form>
      <p class="cap__alt">Need a 5 to 30 minute study timer? <a href="/focus-timer/">Try Focus Timer →</a></p>
    </div>
  </dialog>
  <aside class="mini" aria-label="Now playing">
    <a class="mini__info" href="#tune-h">
      <img data-mini-art src="/assets/places/${escapeHtml(defaultPlace)}-sm.webp" alt="" width="48" height="48">
      <span><b data-mini-name>${escapeHtml(defaultPlaceName)}</b><small data-mini-sub>Paused</small></span>
    </a>
    <button class="mini__btn" type="button" data-toggle-play aria-pressed="false" aria-label="Play or pause">
      <svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
      <svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
    </button>
    <span class="mini__bar" aria-hidden="true"></span>
  </aside>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="theme-color" content="${SITE.themeColor}">
  ${noindex ? `<meta name="robots" content="noindex">` : ""}
  ${canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : ""}
  <link rel="icon" href="/favicon.svg">
  <link rel="apple-touch-icon" href="/assets/brand/hushfield-icon-1024.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE.name}">
  ${canonical ? `<meta property="og:url" content="${escapeHtml(canonical)}">` : ""}
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/hushfield-serif.woff2" crossorigin>
  <link rel="stylesheet" href="/styles/tokens.css">
  <link rel="stylesheet" href="/styles/base.css">
  <link rel="stylesheet" href="/styles/components.css">
  <link rel="stylesheet" href="/styles/editorial.css">
  ${moreStyles}
  ${ldScript}
  <script src="/scripts/nav.js" defer></script>
  <script src="/scripts/editorial.js" defer></script>
  ${playerScripts}
  ${moreScripts}
  <script src="/scripts/analytics.js" defer></script>${hasPlayer || content.includes("data-qr-handoff") ? '\n  <script src="/scripts/qr.js" defer></script>' : ""}
</head>
<body${bodyAttrs ? ` ${bodyAttrs}` : ""}>
  <div class="amb" aria-hidden="true"></div>
  <div class="amb amb--warm" aria-hidden="true"></div>
  <header class="site-head${overlayHeader ? " site-head--overlay" : ""}">
    <a class="logo" href="/"><img src="/assets/brand/hushfield-symbol.svg" alt="" width="34" height="34">hushfield</a>
    <nav class="head-nav" aria-label="Primary">
      <a class="head-link" href="/places/">Places</a>
      <a class="head-link" href="/sounds/">Sounds</a>
      <a class="head-link" href="/noise-generator/">Noise Lab</a>
      <a class="head-link" href="/focus-timer/">Focus Timer</a>
    </nav>
    <div class="head-actions">
      <details class="nav-menu">
        <summary class="head-link">Explore <svg class="nav-menu__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
        <nav class="nav-panel" aria-label="Explore Hushfield">
          <div class="nav-group">
            <span>Rooms &amp; Sounds</span>
            <a href="/places/">Ambient Places</a>
            <a href="/sounds/">Ambient Sounds</a>
            <a href="/for/sleep/">For Sleep</a>
            <a href="/for/focus/">For Focus</a>
            <a href="/for/concentration/">For Studying</a>
            <a href="/for/relax/">For Relaxation</a>
            <a href="/for/noise-masking/">Noise Masking</a>
          </div>
          <div class="nav-group">
            <span>Tools</span>
            <a href="/noise-generator/">Noise Lab</a>
            <a href="/focus-timer/">Focus Timer</a>
            <a href="/mix/">Sound Mixer</a>
            <span>Compare</span>
            <a href="/compare/calm-alternative/">vs Calm</a>
            <a href="/compare/noisli-alternative/">vs Noisli</a>
            <a href="/compare/portal-alternative/">vs Portal</a>
          </div>
        </nav>
      </details>
      <a class="head-link head-link--cta" href="#get">Get the app</a>
    </div>
  </header>
  ${content}
  <footer class="site-foot">
    <a class="logo" href="/"><img src="/assets/brand/hushfield-symbol.svg" alt="" width="28" height="28">hushfield</a>
    <nav aria-label="Footer">
      <a href="/places/">Places</a>
      <a href="/sounds/">Sounds</a>
      <a href="/noise-generator/">Noise Lab</a>
      <a href="/focus-timer/">Focus Timer</a>
      <a href="/for/sleep/">For Sleep</a>
      <a href="/for/focus/">For Focus</a>
      <a href="/privacy/">Privacy</a>
      <a href="/terms/">Terms</a>
      <a href="/support/">Support</a>
    </nav>
    <span>© 2026 Hushfield</span>
  </footer>${playerShell}
</body>
</html>`;
}
