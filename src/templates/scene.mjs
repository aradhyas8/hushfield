import { SCENES, sceneSlice, placeArt, MASKS } from "../data/scenes.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml } from "./layout.mjs";
import { ICONS, icon } from "./icons.mjs";
import { renderQrHandoff } from "./components.mjs";

let uid = 0;

// Last "x y" pair in a path string (paths end at the drop).
function endPoint(d) {
  const nums = String(d).match(/-?\d*\.?\d+/g) || [];
  return nums.length >= 2 ? { x: nums[nums.length - 2], y: nums[nums.length - 1] } : null;
}

// Where the drop rests without motion: the first point of the path.
function startPoint(d) {
  const m = String(d).match(/^\s*M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/);
  return m ? { x: m[1], y: m[2] } : endPoint(d);
}

// The drop at rest, for no-JS and reduced motion: a short line and its bead (JS draws the live one on a canvas).
function restDrop(p, gid, scale = 1) {
  return `<defs><linearGradient id="${gid}r" gradientUnits="userSpaceOnUse" x1="0" y1="-90" x2="0" y2="0"><stop offset="0" stop-color="#fffdf6" stop-opacity="0"/><stop offset="1" stop-color="#fffdf6" stop-opacity=".95"/></linearGradient></defs>
  <g class="scene__rest" transform="translate(${p.x} ${p.y}) scale(${scale})"><path d="M-.75 -90 H.75 V0 H-.75 Z" fill="url(#${gid}r)"/><circle r="3.4" fill="#fffdf6"/></g>`;
}

function ripplesAt(drop, d) {
  const p = drop && typeof drop === "object" ? drop : endPoint(d);
  if (!p) return "";
  const y = +p.y;
  return `<g class="scene__ripples" aria-hidden="true"><ellipse cx="${p.x}" cy="${(y + 4).toFixed(1)}" rx="40" ry="6.5"/><ellipse cx="${p.x}" cy="${(y + 6).toFixed(1)}" rx="94" ry="14"/><ellipse cx="${p.x}" cy="${(y + 8).toFixed(1)}" rx="170" ry="23"/></g>`;
}

function lineSvg(cls, w, h, d, gid, drop, ripples) {
  if (!d) return "";
  const phone = cls.includes("--m");
  const rest = drop === false ? "" : restDrop(startPoint(d), gid, phone ? 1.5 : 1);
  return `<svg class="scene__line ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="scene__line-path" d="${d}" fill="none"/>${rest}${ripples ? ripplesAt(drop, d) : ""}</svg>`;
}

// renderScene({ id, line, lineM, drop, rain, ripples, children })
// line/lineM: SVG path strings in scene units. drop: false | {x,y} | true (path end).
export function renderScene({ id, line = "", lineM = "", drop = true, rain = false, ripples = false, children = "" }) {
  const sc = SCENES[id];
  if (!sc) throw new Error(`Unknown scene "${id}"`);
  const { h, slice, n } = sc;
  const slices = Array.from({ length: n }, (_, k) => {
    const top = k * slice;
    const sh = Math.min(slice, h - top);
    const first = k === 0;
    return `<picture class="scene__slice" style="top:calc(var(--u)*${top});height:calc(var(--u)*${sh} + 1px)" aria-hidden="true"><source media="(max-width: 700px)" srcset="${sceneSlice(id, k, true)}"><img src="${sceneSlice(id, k)}" alt=""${first ? ' fetchpriority="high"' : ' loading="lazy"'}></picture>`;
  }).join("");
  const gid = `ln${uid++}`;
  return `<section class="scene" data-scene="${escapeHtml(id)}" style="--h:${h}">
  <div class="scene__world">${slices}</div>
  <span class="scene__veil" aria-hidden="true"></span>
  ${lineSvg("scene__line--d", 1440, h, line, `${gid}d`, drop, ripples)}
  ${lineSvg("scene__line--m", 720, h, lineM, `${gid}m`, drop, ripples)}
  ${rain ? '<canvas class="scene__rain" data-rain aria-hidden="true"></canvas>' : ""}
  ${children}
</section>`;
}

// renderSpot({ y, ym, side, x, html, className }) — y/ym scene units; x units or page edge.
export function renderSpot({ y, ym, side = "l", x, html = "", className = "" }) {
  const style = [`--y:${y}`, `--ym:${ym ?? y}`];
  if (x !== undefined) style.push(`--x:${x}`);
  return `<div class="spot spot--${side}${className ? ` ${className}` : ""}" style="${style.join(";")}">${html}</div>`;
}

// renderPlay({ label, attrs, size }) — size: "sm" for the small dock-sized button.
export function renderPlay({ label = "Play", attrs = "", size = "" }) {
  const play = ICONS.play.replace("<svg", '<svg class="i-play"');
  const pause = ICONS.pause.replace("<svg", '<svg class="i-pause"');
  return `<span class="playwrap"><button class="play${size === "sm" ? " play--sm" : ""}" type="button" data-toggle-play aria-pressed="false" aria-label="${escapeHtml(label)}" ${attrs}><span class="play__icon">${play}${pause}</span><span class="play__label" aria-hidden="true"><span class="play__label-on">${escapeHtml(label)}</span><span class="play__label-off">Pause</span></span></button></span>`;
}

// renderAct({ icon, label, href, attrs }) — icon: ICONS key or raw svg. Link if href, else button.
export function renderAct({ icon: ic = "", label = "", href = "", attrs = "" }) {
  const inner = `${ic ? `<span class="act__icon">${icon(ic)}</span>` : ""}<span>${escapeHtml(label)}</span>`;
  return href
    ? `<a class="act" href="${escapeHtml(href)}" ${attrs}>${inner}</a>`
    : `<button class="act" type="button" ${attrs}>${inner}</button>`;
}

export function renderActs(acts = []) {
  return `<div class="acts">${acts.map((a) => renderAct(a)).join("")}</div>`;
}

// renderLevel({ soundId, name, vol, short, thread }) — vol: 0..1 fraction or 0..100 percent.
export function renderLevel({ soundId, name, vol = 0, short = "", thread = false }) {
  const v = Math.max(0, Math.min(100, Math.round(vol <= 1 ? vol * 100 : vol)));
  return `<div class="level${thread ? " level--thread" : ""}" data-level="${escapeHtml(soundId)}" style="--v:${v};--len:${name.length}">
  ${thread ? '<span class="level__thread" aria-hidden="true"></span>' : ""}
  <label class="level__name"><span class="level__text">${escapeHtml(name)}<sup data-level-num>${v}</sup></span><input class="level__range" type="range" min="0" max="100" step="1" value="${v}" data-level-input="${escapeHtml(soundId)}" aria-label="Volume for ${escapeHtml(name)}"></label>
  ${short ? `<p class="level__short">${escapeHtml(short)}</p>` : ""}
</div>`;
}

// renderBlend({ items, className }) — items: { art (place id or url), x (object-position %), href, name, short }
export function renderBlend({ items = [], className = "" }) {
  const tiles = items.map((it) => {
    const src = String(it.art).startsWith("/") ? it.art : placeArt(it.art, true);
    const pos = it.x ?? 50;
    const inner = `<img src="${src}" alt="" loading="lazy" style="object-position:${pos}% 50%">${it.name ? `<span class="blend__name">${escapeHtml(it.name)}${it.short ? `<small>${escapeHtml(it.short)}</small>` : ""}</span>` : ""}`;
    const style = `style="--mask-x:url(${MASKS.x});--mask-y:url(${MASKS.y})"`;
    return it.href
      ? `<a class="blend__item" href="${escapeHtml(it.href)}" ${style}>${inner}</a>`
      : `<figure class="blend__item" ${style}>${inner}</figure>`;
  }).join("");
  return `<div class="blend${className ? ` ${className}` : ""}">${tiles}</div>`;
}

// renderNames({ label, lead, names }) — lead: string or { name, href }; names: strings or { name, href, short }
export function renderNames({ label = "", lead = "", names = [] }) {
  const leadName = typeof lead === "object" ? lead.name : lead;
  const leadHref = typeof lead === "object" ? lead.href : "";
  const leadHtml = leadHref ? `<a href="${escapeHtml(leadHref)}">${escapeHtml(leadName)}</a>` : escapeHtml(leadName);
  const grid = names.map((n) => {
    const o = typeof n === "string" ? { name: n } : n;
    const inner = `${escapeHtml(o.name)}${o.short ? `<small>${escapeHtml(o.short)}</small>` : ""}`;
    return o.href ? `<a class="names__name" href="${escapeHtml(o.href)}">${inner}</a>` : `<p class="names__name">${inner}</p>`;
  }).join("");
  return `<div class="names">${label ? `<p class="label">${escapeHtml(label)}</p>` : ""}<h2 class="lead">${leadHtml}</h2><div class="names__grid">${grid}</div></div>`;
}

// renderBed({ heading, placement }) — closing block, id="get".
export function renderBed({ heading = "Take it to bed.", placement = "get" } = {}) {
  return `<section class="bed" id="get" aria-labelledby="bed-h">
  <h2 class="bed__h" id="bed-h">${escapeHtml(heading)}</h2>
  ${renderActs([
    { icon: "apple", label: "Get it for iPhone", href: SITE.links.appStore, attrs: `data-link="appStore" data-placement="${escapeHtml(placement)}" target="_blank" rel="noopener"` },
    { icon: "googlePlay", label: "Get it for Android", href: SITE.links.googlePlay, attrs: `data-link="googlePlay" data-placement="${escapeHtml(placement)}" target="_blank" rel="noopener"` }
  ])}
  <div class="bed__qr">${renderQrHandoff(placement)}</div>
  <p class="bed__fine">Free to download · No account · No third-party ads</p>
</section>`;
}

// renderAbout({ heading, html }) — the short ending under the picture. html is trusted markup.
export function renderAbout({ heading = "", html = "" }) {
  return `<section class="about"><div class="about__inner">${heading ? `<h2>${escapeHtml(heading)}</h2>` : ""}${html}</div></section>`;
}
