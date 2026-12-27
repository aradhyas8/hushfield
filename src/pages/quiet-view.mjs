import { ART_Y, placeArt } from "../data/scenes.mjs";
import { escapeHtml } from "../templates/layout.mjs";

let uid = 0;

// Falling line in scene units: desktop 1440 wide, phone 720 wide, 900 tall.
const LINE_D = "M838 0 C830 180 852 340 842 500 C834 640 820 730 812 800";
const LINE_M = "M430 0 C424 180 438 340 432 500 C428 640 424 730 420 800";

function lineSvg(cls, w, d, gid) {
  const nums = d.match(/-?\d*\.?\d+/g) || [];
  const x = nums[nums.length - 2];
  const y = nums[nums.length - 1];
  return `<svg class="scene__line ${cls}" viewBox="0 0 ${w} 900" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${gid}" gradientUnits="objectBoundingBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff" stop-opacity=".82"/></linearGradient></defs><path class="scene__line-path" d="${d}" fill="none" stroke="url(#${gid})" stroke-width="2" vector-effect="non-scaling-stroke"/><circle class="scene__drop" cx="${x}" cy="${y}" r="6.5"/></svg>`;
}

// renderQuietView({ placeId, heading, quiet, action, small })
// Full-width place picture melting into the night, line with drop near the action.
export function renderQuietView({ placeId, heading, quiet = "", action = "", small = false, headingId = "quiet-h" }) {
  const gid = `qv${uid++}`;
  return `<section class="scene quietview${small ? " quietview--small" : ""}" aria-labelledby="${escapeHtml(headingId)}">
  <img class="quietview__art" src="${placeArt(placeId)}" alt="" fetchpriority="high" style="object-position:50% ${ART_Y[placeId] ?? 50}%">
  ${lineSvg("scene__line--d", 1440, LINE_D, `${gid}d`)}
  ${lineSvg("scene__line--m", 720, LINE_M, `${gid}m`)}
  <div class="quietview__inner">
    <h1 id="${escapeHtml(headingId)}" class="quietview__h">${escapeHtml(heading)}</h1>
    ${quiet ? `<p class="quiet quietview__quiet">${escapeHtml(quiet)}</p>` : ""}
    ${action ? `<div class="quietview__action">${action}</div>` : ""}
  </div>
</section>`;
}
