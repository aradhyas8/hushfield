import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve(process.env.HF_DIST || "dist");
const src = (rel) => fs.readFileSync(path.resolve("src", rel), "utf8");
const home = fs.readFileSync(path.join(DIST, "index.html"), "utf8");

test("motion: homepage carries the resting drop, ripples and stacked play label", () => {
  assert.ok(/<body[^>]*data-home/.test(home), "homepage body has data-home");
  const rests = home.match(/class="scene__rest"/g) || [];
  assert.equal(rests.length, 2, "desktop and phone paths each hold a resting drop");
  const ripples = home.match(/class="scene__ripples"/g) || [];
  assert.equal(ripples.length, 2, "desktop and phone landing rings exist");
  assert.equal((home.match(/<ellipse /g) || []).length >= 6, true, "three rings per viewport");
  assert.ok(home.includes('class="play__label-on"') && home.includes('class="play__label-off">Pause<'), "play label has both states");
  assert.ok(!/class="scene__line-path"[^>]*vector-effect/.test(home), "scene line paths scale with the picture");
  assert.ok(!home.includes("vector-effect=\"non-scaling-stroke\""), "no non-scaling scene strokes in the homepage");
});

test("motion: shared CSS keeps the motion contract", () => {
  const base = src("styles/base.css");
  const scene = src("styles/scene.css");
  const tokens = src("styles/tokens.css");
  for (const name of ["--dur-press", "--dur-answer", "--dur-arrive", "--dur-scene", "--dur-breath", "--ease-settle", "--ease-drift", "--ease-leave"]) {
    assert.ok(tokens.includes(name + ":"), `token ${name}`);
  }
  assert.ok(base.includes("@view-transition") && base.includes("navigation: auto"), "cross-document view transitions");
  assert.ok(base.includes("::view-transition-old(root)") && base.includes("::view-transition-new(root)"), "root dissolve styles");
  assert.ok(scene.includes("@starting-style") && scene.includes("allow-discrete"), "dialogs enter and exit with discrete transitions");
  assert.ok(scene.includes("@media (hover: hover) and (pointer: fine)"), "hover only with a pointer");
  assert.ok(scene.includes(".scene__line.fall * { vector-effect: non-scaling-stroke; }"), "gutter line keeps its fixed stroke");
  assert.ok(!/\.scene__line \* \{[^}]*non-scaling-stroke/.test(scene), "scene lines no longer force non-scaling strokes");
  assert.ok(scene.includes("text-decoration: none"), "links are never underlined");
  for (const css of [base, scene, src("styles/pages/home.css")]) {
    assert.ok(!/text-decoration\s*:\s*underline/.test(css), "no underline declaration");
  }
  assert.ok(/prefers-reduced-motion:\s*reduce/.test(scene) && /prefers-reduced-motion:\s*reduce/.test(base), "reduced motion handled in shared CSS");
});

test("motion: drop physics stays a table lookup with one scheduler", () => {
  const js = src("scripts/scene.js");
  assert.ok(js.includes("IntersectionObserver"), "work pauses off screen");
  assert.ok(js.includes("visibilitychange"), "work pauses in hidden tabs");
  assert.ok((js.match(/requestAnimationFrame/g) || []).length <= 4, "one shared rAF scheduler");
  // getPointAtLength is only used to build the lookup table once. Font/phone changes rebuild through one call site.
  assert.equal((js.match(/\.getPointAtLength\(/g) || []).length, 1, "path sampled into a table once");
  assert.ok(js.includes("Math.exp(-dt /"), "frame-rate independent smoothing");
  assert.ok(js.includes("110;") || js.includes("210 + 110"), "trail grows with speed");
  const levels = src("scripts/levels.js");
  assert.ok(levels.includes("setPointerCapture") && levels.includes("Math.exp(-dt /"), "levels track the pointer and settle softly");
  const nav = src("scripts/nav.js");
  assert.ok(nav.includes("viewTransitionName"), "shared element name for place links");
});
