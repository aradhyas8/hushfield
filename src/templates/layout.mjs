import { SITE } from "../data/site.mjs";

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
  defaultPlace = "corner-table-rain-outside",
  extraScripts = [],
  content = ""
}) {
  const canonical = `${SITE.domain}${path === "/" ? "/" : path}`;
  const fullTitle = title.includes(SITE.name) ? title : `${title} · ${SITE.name}`;

  const navLinks = SITE.nav
    .map(
      (item) =>
        `<a href="${item.href}"${path.startsWith(item.href) ? ' aria-current="page"' : ""}>${escapeHtml(item.label)}</a>`
    )
    .join("");

  const ldScript = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : "";

  const playerScripts = hasPlayer
    ? `<script src="/assets/places/catalog.js" defer></script>
  <script src="/scripts/hush-engine.js" data-assets="/assets/" data-default-place="${escapeHtml(defaultPlace)}" defer></script>
  <script src="/scripts/player-ui.js" data-assets="/assets/" defer></script>`
    : "";

  const moreScripts = extraScripts
    .map((src) => `<script src="${src}" defer></script>`)
    .join("\n  ");

  const playerShell = hasPlayer
    ? `
  <aside class="mini" aria-label="Now playing">
    <img data-mini-art src="/assets/places/${escapeHtml(defaultPlace)}-sm.webp" alt="" width="40" height="40">
    <span><b data-mini-name>Corner Table, Rain Outside</b><small data-mini-sub>Paused</small></span>
    <button class="mini__btn" type="button" data-toggle-play aria-pressed="false" aria-label="Play or pause">
      <svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
      <svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
    </button>
  </aside>
  <aside class="nudge" data-mobile-nudge hidden aria-label="Keep playing with screen off">
    <div>
      <b>Keep listening with your screen off</b>
      <p>Mobile browsers pause audio when your phone locks. Get the Hushfield app for all-night playback and a gentle fade-out timer.</p>
    </div>
    <div style="display:flex;gap:.35rem;flex-shrink:0">
      <a class="btn btn--accent" href="#get">Get app</a>
      <button class="text-btn" type="button" data-nudge-dismiss aria-label="Dismiss">✕</button>
    </div>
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
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="icon" href="/favicon.svg">
  <link rel="apple-touch-icon" href="/assets/brand/hushfield-icon-1024.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE.name}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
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
  ${ldScript}
  ${playerScripts}
  ${moreScripts}
  <script src="/scripts/analytics.js" defer></script>
</head>
<body${bodyAttrs ? ` ${bodyAttrs}` : ""}>
  <div class="amb" aria-hidden="true"></div>
  <div class="amb amb--warm" aria-hidden="true"></div>
  <header class="site-head${overlayHeader ? " site-head--overlay" : ""}">
    <a class="logo" href="/"><img src="/assets/brand/hushfield-symbol.svg" alt="" width="32" height="32">hushfield</a>
    <nav class="site-nav" aria-label="Primary">${navLinks}</nav>
    <div class="head-actions">
      <a class="head-link" href="#get">Get the app</a>
    </div>
  </header>
  ${content}
  <footer class="site-foot">
    <div>
      <a class="logo" href="/"><img src="/assets/brand/hushfield-symbol.svg" alt="" width="28" height="28">hushfield</a>
      <p style="margin-top:.35rem">${escapeHtml(SITE.operator)}</p>
    </div>
    <nav aria-label="Footer">
      <a href="/places/">Places</a>
      <a href="/sounds/">Sounds</a>
      <a href="/noise-generator/">Noise Lab</a>
      <a href="/focus-timer/">Focus Timer</a>
      <a href="/privacy/">Privacy</a>
      <a href="/terms/">Terms</a>
      <a href="/support/">Support</a>
    </nav>
    <span>© 2026 Hushfield</span>
  </footer>${playerShell}
</body>
</html>`;
}
