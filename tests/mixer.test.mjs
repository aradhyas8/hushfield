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
  for (const placement of ["mix_hero", "mix_bottom"]) assert.ok(html.includes(`data-placement="${placement}"`), `${placement} store links kept`);
  assert.ok(html.includes('data-preview-key="hushfield.noise_lab"'), "daily-limit storage key kept");
  assert.ok(html.includes('data-preview-limit="1800"'), "daily limit kept");
  for (const id of Object.keys(SOUNDS)) {
    assert.ok(html.includes(`data-sound-choice="${id}"`), `sound choice ${id}`);
  }
  for (const p of PLACES) {
    assert.ok(html.includes(`data-place-choice="${p.id}"`), `place choice ${p.id}`);
    assert.ok(html.includes(`href="/mix/?p=${p.id}"`), `preset link ${p.id}`);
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
