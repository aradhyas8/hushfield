import { SITE } from "../data/site.mjs";
import { escapeHtml } from "./layout.mjs";

const APPLE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.7c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.7.8-3.3.8-.7 0-1.7-.8-2.8-.8-1.5 0-2.8.8-3.6 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7s1.7.7 2.8.7c1.2 0 1.9-1 2.6-2.1.8-1.2 1.2-2.3 1.2-2.4-.1 0-2.2-.9-2.2-3.2zM14.2 6.2c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.6-1.1 1.7-.9 2.6 1 .1 2-.5 2.6-1.2z"/></svg>`;
const PLAY_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.3 2.6a1.4 1.4 0 0 0-.5 1.1v16.6c0 .45.18.84.5 1.09l8.9-9.4zM14.5 10.6 6.1 1.9l9.9 5.65zM17.9 12l2.9-1.65c.55-.32.55-1.38 0-1.7L17.9 7l-3.1 3.3zM6.1 22.1l8.4-8.7 1.5 1.6z"/></svg>`;

export function renderStoreButtons(placement = "get") {
  return `<div class="stores">
    <a class="store" data-link="appStore" data-placement="${escapeHtml(placement)}" href="${SITE.links.appStore}" target="_blank" rel="noopener">${APPLE_SVG}<span><small>Download on the</small>App Store</span></a>
    <a class="store" data-link="googlePlay" data-placement="${escapeHtml(placement)}" href="${SITE.links.googlePlay}" target="_blank" rel="noopener">${PLAY_SVG}<span><small>Get it on</small>Google Play</span></a>
  </div>`;
}

export function renderQrHandoff(placement = "get") {
  return `<div class="qr-handoff" data-qr-handoff data-qr-placement="${escapeHtml(placement)}">
    <div class="qr-handoff__code" data-qr-code></div>
    <div class="qr-handoff__meta">
      <p class="qr-handoff__title">Scan to open on your phone</p>
      <div class="qr-handoff__toggle" role="group" aria-label="Choose mobile platform for QR code">
        <button class="qr-handoff__btn is-active" type="button" data-qr-store="appStore" aria-pressed="true">iPhone</button>
        <button class="qr-handoff__btn" type="button" data-qr-store="googlePlay" aria-pressed="false">Android</button>
      </div>
    </div>
  </div>`;
}

export function renderPlayDial(placeName, ariaLabel, extraClass = "") {
  return `<div class="dial${extraClass ? ` ${extraClass}` : ""}">
    <button class="dial__btn" type="button" data-toggle-play aria-pressed="false" aria-label="${escapeHtml(ariaLabel || `Play ${placeName}`)}">
      <span class="dial__halo"></span>
      <svg class="dial__ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle class="track" cx="50" cy="50" r="49" pathLength="1"/>
        <circle class="prog" cx="50" cy="50" r="49" pathLength="1"/>
      </svg>
      <span class="dial__core">
        <svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
        <svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
      </span>
    </button>
    <p class="dial__label" data-dial-label><b>${escapeHtml(placeName)}</b>Tap to preview</p>
  </div>`;
}

export function renderMixerSheet(
  placeName,
  layerCount = 3,
  showShare = true,
  { title = "Adjust this place", wide = false } = {}
) {
  return `<div class="ui sheet${wide ? " ui--wide" : ""}">
    <div class="mixer__head">
      <div>
        <p class="ui__title">${escapeHtml(title)}</p>
        <p class="ui__sub"><b data-mix-place>${escapeHtml(placeName)}</b> · <span data-count>${layerCount} of 4 layers</span></p>
      </div>
      <div class="mixer__actions">
        ${showShare ? `<button class="text-btn" type="button" data-copy-mix>Copy preview link</button>` : ""}
        <button class="text-btn" type="button" data-reset>Reset</button>
      </div>
    </div>
    <ul class="layers" data-layers></ul>
    <p class="ui__label">Add a layer</p>
    <div class="add" data-add></div>
    <p class="full" data-full hidden>Four layers maximum. Remove one to add another.</p>
    <p class="ui__sub" style="margin-top:1rem">Changes stay in this preview. <a href="#get" style="color:var(--color-link)">Save custom mixes on-device in the app →</a></p>
  </div>`;
}

export function renderAppShowcase() {
  const shots = SITE.screenshots
    .map(
      (s) => `<figure class="phone-shot">
        <img src="${s.src}" alt="${escapeHtml(s.alt)}" width="390" height="844">
        <figcaption>${escapeHtml(s.caption)}</figcaption>
      </figure>`
    )
    .join("");

  return `<section aria-labelledby="inside-h">
    <div class="note">
      <h2 id="inside-h">Inside Hushfield.</h2>
      <p>No account walls, no third-party ads, and your saved mixes and listening history stay on your device.</p>
    </div>
    <div class="showcase-grid">${shots}</div>
  </section>`;
}

export function renderGetBand({
  mode = "sleep",
  heading,
  lede,
  placement = "get"
} = {}) {
  const isFocus = mode === "focus";
  const isMix = mode === "mix";

  const finalHeading =
    heading ||
    (isFocus
      ? "Keep your focus room running."
      : isMix
        ? "Save this custom mix on your device."
        : "Take it to bed.");

  const finalLede =
    lede ||
    (isFocus
      ? "Browser previews pause at the time limit. Keep your ambient room running all workday, ad-free, screen off, offline, and saved on-device in Hushfield."
      : isMix
        ? "This browser preview resets when you leave. Save up to four custom sound layers on-device and play them ad-free and screen-off in Hushfield."
        : "Keep listening ad-free on iPhone or Android with your screen off, offline downloads, and a sleep timer that fades out gently.");

  // Editorial band (approved landing #get): plain lines, no perk cards.
  const perks = isFocus
    ? [
        ["Full sessions, screen off.", "No browser tab limits or screen-lock cutoffs."],
        ["Offline.", "Download places for flights, trains and quiet study."],
        ["Mixes you keep.", "Up to four layers, saved on your device."],
        ["Places that drift.", "Some places change a little as you listen."]
      ]
    : [
        ["A sleep timer that fades out,", "from fifteen minutes to two hours."],
        ["Screen off and offline.", "Your place keeps playing with the phone locked."],
        ["Mixes you keep.", "Up to four layers, saved on your device."],
        ["Places that drift.", "Some places change a little as you listen."]
      ];
  const shot = SITE.screenshots[isMix ? 1 : 0];

  return `<section class="ed-section ed-band" id="get" aria-labelledby="get-h">
    <div class="ed-split">
      <div class="ed-rv">
        <h2 id="get-h">${escapeHtml(finalHeading)}</h2>
        <p class="ed-lede">${escapeHtml(finalLede)}</p>
        <ul class="ed-lines">${perks.map(([b, t]) => `<li><b>${escapeHtml(b)}</b> ${escapeHtml(t)}</li>`).join("")}</ul>
        ${renderStoreButtons(placement)}
        ${renderQrHandoff(placement)}
        <p class="ed-band__fine">Free to download. No account, no third-party ads. Optional Pro Access, with a 3-day free trial on iOS Annual. Listening history and saved mixes stay on your device — <a href="/privacy/">privacy policy</a>.</p>
      </div>
      <figure class="ed-band__shot ed-rv">
        <img src="${shot.src}" alt="${escapeHtml(shot.alt)}" width="390" height="844" loading="lazy" decoding="async">
      </figure>
    </div>
  </section>`;
}

export function renderBreadcrumbs(items) {
  const links = items
    .map((item, idx) =>
      idx === items.length - 1
        ? `<span aria-current="page">${escapeHtml(item.label)}</span>`
        : `<a href="${item.href}">${escapeHtml(item.label)}</a>`
    )
    .join('<span aria-hidden="true">/</span>');
  return `<nav class="breadcrumbs" aria-label="Breadcrumb">${links}</nav>`;
}

export function renderLinkRow(links, ariaLabel = "Related pages") {
  const items = links
    .map(
      (l) =>
        `<a class="${l.accent ? "btn btn--accent" : l.btn ? "btn" : "chip"}" href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`
    )
    .join("");
  return `<nav class="link-row" aria-label="${escapeHtml(ariaLabel)}">${items}</nav>`;
}
