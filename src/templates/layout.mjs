import { SITE } from "../data/site.mjs";
import { PLACES } from "../data/catalog.mjs";
import { placeArt } from "../data/scenes.mjs";
import { renderStoreButtons } from "./components.mjs";
import { ICONS } from "./icons.mjs";

const MENU_BIG = [
  { label: "Places", href: "/places/" },
  { label: "Sounds", href: "/sounds/" },
  { label: "Sound Mixer", href: "/mix/" },
  { label: "Focus Timer", href: "/focus-timer/" },
  { label: "Noise Lab", href: "/noise-generator/" }
];
const MENU_COLS = [
  {
    label: "Listen for",
    links: [
      { label: "Sleep", href: "/for/sleep/" },
      { label: "Focus", href: "/for/focus/" },
      { label: "Studying", href: "/for/concentration/" },
      { label: "Relaxing", href: "/for/relax/" },
      { label: "Masking noise", href: "/for/noise-masking/" }
    ]
  },
  {
    label: "Compare",
    links: [
      { label: "Calm", href: "/compare/calm-alternative/" },
      { label: "Noisli", href: "/compare/noisli-alternative/" },
      { label: "Portal", href: "/compare/portal-alternative/" }
    ]
  },
  {
    label: "Hushfield",
    links: [
      { label: "Support", href: "/support/" },
      { label: "Privacy", href: "/privacy/" },
      { label: "Terms", href: "/terms/" }
    ]
  }
];
const FOOTER_LINKS = [
  ...MENU_BIG.map((l) => ({ label: l.label === "Sound Mixer" ? "Sound Mixer" : l.label, href: l.href })),
  { label: "For Sleep", href: "/for/sleep/" },
  { label: "For Focus", href: "/for/focus/" },
  { label: "Privacy", href: "/privacy/" },
  { label: "Terms", href: "/terms/" },
  { label: "Support", href: "/support/" }
];

function renderMenuDialog() {
  const big = MENU_BIG.map((l) => `<a href="${l.href}">${escapeHtml(l.label)}</a>`).join("");
  const cols = MENU_COLS.map(
    (c) => `<div class="menu__col"><span>${escapeHtml(c.label)}</span>${c.links.map((l) => `<a href="${l.href}">${escapeHtml(l.label)}</a>`).join("")}</div>`
  ).join("");
  return `<dialog class="menu" data-menu aria-label="Menu" style="background-image:url(${placeArt("dunes-after-dark")})">
  <div class="menu__inner">
    <div class="menu__bar">
      <a class="menu__word" href="/">hushfield</a>
      <form method="dialog"><button class="menu__close" type="submit">Close</button></form>
    </div>
    <div class="menu__body">
      <nav class="menu__big" aria-label="Explore Hushfield">${big}</nav>
      <div class="menu__cols">${cols}</div>
    </div>
    <div class="menu__stores acts">
      <a class="act" href="${SITE.links.appStore}" data-link="appStore" data-placement="menu" target="_blank" rel="noopener"><span class="act__icon">${ICONS.apple}</span><span>iPhone</span></a>
      <a class="act" href="${SITE.links.googlePlay}" data-link="googlePlay" data-placement="menu" target="_blank" rel="noopener"><span class="act__icon">${ICONS.googlePlay}</span><span>Android</span></a>
    </div>
  </div>
</dialog>`;
}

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
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/newsreader.woff2" crossorigin>
  <link rel="stylesheet" href="/styles/tokens.css">
  <link rel="stylesheet" href="/styles/base.css">
  <link rel="stylesheet" href="/styles/components.css">
  <link rel="stylesheet" href="/styles/scene.css">
  ${moreStyles}
  ${ldScript}
  <script src="/scripts/nav.js" defer></script>
  ${playerScripts}
  ${moreScripts}
  <script src="/scripts/analytics.js" defer></script>${hasPlayer || content.includes("data-qr-handoff") ? '\n  <script src="/scripts/qr.js" defer></script>' : ""}
  <script src="/scripts/scene.js" defer></script>${content.includes("data-level") ? '\n  <script src="/scripts/levels.js" defer></script>' : ""}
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
      <a class="head-link head-link--cta" href="#get">Get the app</a>
      <a class="head-link" href="#site-foot" data-menu-open>Menu</a>
    </div>
  </header>
  ${content}
  <footer class="site-foot" id="site-foot">
    <a class="logo" href="/"><img src="/assets/brand/hushfield-symbol.svg" alt="" width="28" height="28">hushfield</a>
    <nav aria-label="Footer">
${FOOTER_LINKS.map((l) => `      <a href="${l.href}">${escapeHtml(l.label)}</a>`).join("\n")}
    </nav>
    <span>&copy; 2026 Hushfield</span>
  </footer>
  ${renderMenuDialog()}${playerShell}
</body>
</html>`;
}
