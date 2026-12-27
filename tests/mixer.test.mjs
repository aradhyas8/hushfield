import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SOUNDS, PLACES } from "../src/data/catalog.mjs";
import { SOUND_ART } from "../src/data/sound-art.mjs";

const DIST = path.resolve(process.env.HF_DIST || "dist");

test("mixer page: room scene, level template, dialogs, bed and about copy survive", () => {
  const html = fs.readFileSync(path.join(DIST, "mix", "index.html"), "utf8");
  assert.ok(html.includes('id="mix-level-tpl"'), "renderLevel template present");
  assert.ok(html.includes("data-level="), "server levels present without JS");
  assert.ok(html.includes("Pull a drop closer"), "play label present");
  assert.ok(html.includes('data-open-dialog="mix-sound-dialog"'), "Sound act");
  assert.ok(html.includes('data-open-dialog="mix-place-dialog"'), "Place act");
  assert.ok(html.includes('data-open-dialog="mix-share-dialog"'), "Share act");
  assert.ok(html.includes("data-reset"), "Reset act");
  assert.ok(html.includes("data-copy-mix"), "copy link kept");
  assert.ok(html.includes("data-export-card"), "room card kept");
  assert.ok(html.includes("data-embed-code"), "embed code kept");
  assert.ok(html.includes("data-copy-embed"), "copy embed kept");
  assert.ok(html.includes("Keep this room."), "bed heading");
  assert.match(html, /<h2>Custom Ambient Sound Mixer<\/h2>/, "old h1 text heads the About block");
  assert.equal(html.match(/<h1/g).length, 1, "one h1");
  assert.equal((html.match(/data-placement="mix_bottom"/g) || []).length, 2, "the two store links kept, once, in the bed");
  assert.ok(!html.includes('data-placement="mix_hero"'), "second store links removed from about");
  assert.equal((html.match(/class="about"/g) || []).length, 1, "one about ending");
  assert.ok(html.includes('class="about__links"'), "about link row present");
  assert.ok(!/<details[^>]*\bopen\b/.test(html), "FAQs stay folded");
  assert.ok(html.includes('data-preview-key="hushfield.noise_lab"'), "daily-limit storage key kept");
  assert.ok(html.includes('data-preview-limit="1800"'), "daily limit kept");
  for (const id of Object.keys(SOUNDS)) {
    assert.ok(html.includes(`data-sound-choice="${id}"`), `sound choice ${id}`);
  }
  for (const p of PLACES) {
    assert.ok(html.includes(`data-place-choice="${p.id}"`), `place choice ${p.id}`);
    assert.ok(html.includes(`href="/mix/?p=${p.id}"`), `preset link ${p.id}`);
    assert.ok(html.includes(`<a class="mix-choice" href="/mix/?p=${p.id}" data-place-choice="${p.id}"`), `place choice is the preset link ${p.id}`);
  }
  for (const href of ["/focus-timer/", "/noise-generator/", "/places/", "/sounds/", "/for/sleep/", "/for/focus/", "/privacy/", "#get"]) {
    assert.ok(html.includes(`href="${href}"`), `link ${href} kept`);
  }
});

test("embed page: same room, noindex, no header/footer/about", () => {
  const html = fs.readFileSync(path.join(DIST, "embed", "index.html"), "utf8");
  assert.ok(/<meta\s+name="robots"\s+content="noindex">/i.test(html), "noindex");
  assert.ok(html.includes("data-mix-scene"), "room scene");
  assert.ok(html.includes('id="mix-level-tpl"'), "level template");
  assert.ok(!html.includes("site-head"), "no header");
  assert.ok(!html.includes("site-foot"), "no footer");
  assert.ok(!html.includes("Custom Ambient Sound Mixer"), "no about block");
  assert.ok(html.includes('href="https://hushfield.xyz/#get"'), "app link kept");
  assert.ok(html.includes("data-embed-status"), "status and daily limit line kept");
});

test("noise lab: quiet h1, short lede, one folded ending without the app copy block", () => {
  const html = fs.readFileSync(path.join(DIST, "noise-generator", "index.html"), "utf8");
  assert.match(html, /<h1 class="noiselab__h">Brown, Pink &amp; White Noise Generator<\/h1>/, "small quiet h1");
  assert.ok(html.includes("Preview real recordings on top"), "recordings block kept");
  assert.ok(html.includes('Blend up to three stems, like Rain on the Window or Soft Wind, in this demo.'), "short lede");
  const lede = html.match(/class="roommix__lede">([^<]*)</)[1];
  assert.ok(lede.trim().split(/\s+/).length <= 20, "lede is 20 words at most");
  assert.ok(html.includes('Warmth<span class="sr"> (Low-pass filter)</span>'), "visible Warmth, full label for screen readers");
  assert.equal((html.match(/<section class="about"/g) || []).length, 1, "one about ending");
  assert.ok(html.includes('class="about__links"'), "about link row present");
  assert.ok(!html.includes("In the Hushfield app"), "renderAppCopy removed");
  assert.ok(html.includes('data-placement="noise_lab_bottom"'), "bed kept");
});

test("mixer art table covers every sound and synth id the engine can load", () => {
  const html = fs.readFileSync(path.join(DIST, "mix", "index.html"), "utf8");
  const art = JSON.parse(html.match(/id="mix-art">(.*?)<\/script>/)[1]);
  for (const id of [...Object.keys(SOUNDS), "synth:brown", "synth:pink", "synth:white"]) {
    const [place, x, y, tone] = art[id];
    assert.ok(fs.existsSync(path.join(DIST, "assets", "scenes", `art-${place}.webp`)), `${id} picture`);
    assert.ok([x, y, tone].every(Number.isFinite), `${id} focus and tone`);
  }
  assert.deepEqual(Object.keys(SOUND_ART).sort(), Object.keys(SOUNDS).sort());
});
