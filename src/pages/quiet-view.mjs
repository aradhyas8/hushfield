import { SOUNDS } from "../data/catalog.mjs";
import { ART_Y, placeArt } from "../data/scenes.mjs";
import { escapeHtml } from "../templates/layout.mjs";
import { renderAbout, renderAct, renderActs, renderLevel } from "../templates/scene.mjs";

const MAX_LAYERS = 4;
const ADDED_VOLUME = 0.4;
// Daylight pictures need more dimming behind text on phones.
const BRIGHT_ART = new Set(["below-the-falls", "the-waters-edge", "corner-table-rain-outside"]);

let fallUid = 0;

// Falling line in the left gutter of its row; the drop lands level with the row's middle, beside the button.
// The viewBox starts above zero so that scene.js lets the drop fall all the way as soon as the page opens.
// className picks the sizes it shows at: scene__line--d (desktop), scene__line--m (phone) or both.
export function renderFall(className = "scene__line--d scene__line--m") {
  const gradient = `fall-line-${fallUid++}`;
  return `<svg class="scene__line fall ${className}" viewBox="0 -480 100 960" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${gradient}" gradientUnits="userSpaceOnUse" x1="0" y1="-480" x2="0" y2="480"><stop offset="0" style="stop-color:var(--color-line);stop-opacity:0"/><stop offset=".55" style="stop-color:var(--color-line);stop-opacity:.28"/><stop offset="1" style="stop-color:var(--color-line)"/></linearGradient></defs><path class="scene__line-path" d="M46 -480 C46 -330 70 -250 66 -100 C62 40 34 120 38 260 C40 350 54 400 54 480" fill="none" stroke="url(#${gradient})"/><circle class="scene__drop" cx="54" cy="480" r=".1"/></svg>`;
}

// Marks the first view for player-ui, which shows the dock once this element has scrolled away.
export const FIRST_VIEW_MARK = '<span class="hero first-view-mark" aria-hidden="true"></span>';

// Full-width place picture that melts into the night, with the line falling to the main action.
export function renderQuietView({ placeId, heading, quiet = "", action = "", note = "", small = false }) {
  return `<section class="scene quietview${small ? " quietview--small" : ""}${BRIGHT_ART.has(placeId) ? " quietview--bright" : ""}" aria-labelledby="quiet-h">
  <img class="quietview__art" src="${placeArt(placeId)}" alt="" fetchpriority="high" style="object-position:50% ${ART_Y[placeId]}%">
  <span class="scene__veil" aria-hidden="true"></span>
  ${FIRST_VIEW_MARK}
  <div class="quietview__inner">
    <h1 id="quiet-h" class="quietview__h">${escapeHtml(heading)}</h1>
    ${quiet ? `<p class="quietview__quiet">${escapeHtml(quiet)}</p>` : ""}
    <div class="quietview__action">${renderFall()}${action}</div>
    ${note}
  </div>
</section>`;
}

// Time left today, kept current by player-ui.
export const renderTimeLeft = (place) =>
  `<p class="quietview__left" data-dial-label><b>${escapeHtml(place.name)}</b>Tap to preview</p>`;

export function renderLinks(items) {
  return `<ul class="about__links">${items
    .map(({ href, label, note }) => `<li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a>${note ? `<small>${escapeHtml(note)}</small>` : ""}</li>`)
    .join("")}</ul>`;
}

const FOCUS_APP = {
  lede: "Browser previews pause at the time limit. Keep your ambient room running all workday, ad-free, screen off, offline, and saved on-device in Hushfield.",
  perks: [
    ["Full-length sessions, screen off", "Keep your workspace room playing without browser tab limits or screen lock cutoffs."],
    ["Offline work & travel", "Download Places for flights, trains, and quiet study anywhere."],
    ["Mixes you keep", "Save custom 4-layer focus rooms on-device and return to them anytime."],
    ["Places that live & grow", "Some Places subtly evolve as you listen, with new rooms arriving over time."]
  ]
};
const SLEEP_APP = {
  lede: "Keep listening ad-free on iPhone or Android with your screen off, offline downloads, and a sleep timer that fades out gently.",
  perks: [
    ["A sleep timer that fades", "Pick 15 minutes to 2 hours and the sound eases out on its own."],
    ["Screen-off & offline", "Keep your room playing all night with your phone locked or in airplane mode."],
    ["Mixes you keep", "Save custom 4-layer rooms on-device and return to them any night."],
    ["Places that live & grow", "Some Places subtly evolve as you listen, with new rooms arriving over time."]
  ]
};

export function renderAppCopy({ mode = "sleep", lede } = {}) {
  const copy = mode === "focus" ? FOCUS_APP : SLEEP_APP;
  return renderAbout({
    heading: "In the Hushfield app",
    html: `<p>${escapeHtml(lede || copy.lede)}</p>
      <ul class="about__perks">${copy.perks.map(([title, text]) => `<li><h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></li>`).join("")}</ul>
      <p>Optional Pro Access (3-day free trial on iOS Annual). Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>`
  });
}

export const soundLayer = (id) => ({ id, name: SOUNDS[id].name, short: SOUNDS[id].short, href: `/sounds/${id}/` });

function renderShort({ short, href }) {
  if (!short) return "";
  return href ? `<a class="roommix__short" href="${escapeHtml(href)}">${escapeHtml(short)}</a>` : `<p class="roommix__short">${escapeHtml(short)}</p>`;
}

// Mixer as words: sounds in the room as levels, the others as names that join when pressed (room-mix.js).
// layers: [[id, volume]] playing at the start. sounds: every sound on offer, see soundLayer().
export function renderRoomMix({ heading, lede = "", placeName, layers, sounds, label, acts = [] }) {
  const volumes = new Map(layers);
  const inRoom = sounds
    .map((s) => `<div class="roommix__layer" data-sound-in="${escapeHtml(s.id)}"${volumes.has(s.id) ? "" : " hidden"}>
        ${renderLevel({ soundId: s.id, name: s.name, vol: volumes.get(s.id) ?? ADDED_VOLUME })}
        <div class="roommix__more">${renderShort(s)}${renderAct({ label: "Remove", attrs: `data-sound-toggle="${escapeHtml(s.id)}" aria-label="Remove ${escapeHtml(s.name)}"` })}</div>
      </div>`)
    .join("");
  const others = sounds
    .filter((s) => !s.noAdd)
    .map((s) => `<div data-sound-out="${escapeHtml(s.id)}"${volumes.has(s.id) ? " hidden" : ""}>
        <button class="names__name roommix__add" type="button" data-sound-toggle="${escapeHtml(s.id)}" aria-label="Add ${escapeHtml(s.name)}">${escapeHtml(s.name)}</button>
        ${renderShort(s)}
      </div>`)
    .join("");
  return `<section class="roommix" data-room-mix aria-labelledby="tune-h">
    <h2 id="tune-h" class="quiet-h2">${escapeHtml(heading)}</h2>
    ${lede ? `<p class="roommix__lede">${escapeHtml(lede)}</p>` : ""}
    <p class="roommix__count"><span data-mix-place>${escapeHtml(placeName)}</span> · <span data-count>${layers.length} of ${MAX_LAYERS} layers</span></p>
    <div class="roommix__in">${inRoom}</div>
    <h3 class="label">${escapeHtml(label)}</h3>
    <div class="names__grid">${others}</div>
    <p class="roommix__full" data-full role="status" hidden>Four layers maximum. Remove one to add another.</p>
    ${renderActs([{ label: "Copy preview link", attrs: "data-copy-mix" }, { icon: "reset", label: "Reset", attrs: "data-reset" }, ...acts])}
    <p class="roommix__fine">Changes stay in this preview. <a href="#get">Save custom mixes on-device in the app →</a></p>
  </section>`;
}
