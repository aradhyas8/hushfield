import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { PLACES, SOUNDS, INTENTS } from "../src/data/catalog.mjs";

const DIST = path.resolve("dist");

test("catalog integrity: 12 places, 19 sounds, 4 intents, all assets exist", () => {
  assert.equal(PLACES.length, 12);
  assert.equal(Object.keys(SOUNDS).length, 19);
  assert.equal(INTENTS.length, 4);

  for (const place of PLACES) {
    assert.ok(fs.existsSync(path.resolve(`assets/places/${place.id}.webp`)), `Missing ${place.id}.webp`);
    assert.ok(fs.existsSync(path.resolve(`assets/places/${place.id}-sm.webp`)), `Missing ${place.id}-sm.webp`);
    for (const [soundId] of place.layers) {
      assert.ok(SOUNDS[soundId], `Unknown sound ${soundId} in ${place.id}`);
    }
  }

  for (const soundId of Object.keys(SOUNDS)) {
    assert.ok(fs.existsSync(path.resolve(`assets/sounds/${soundId}.m4a`)), `Missing ${soundId}.m4a`);
    assert.ok(fs.existsSync(path.resolve(`assets/sounds/${soundId}.webp`)), `Missing ${soundId}.webp`);
  }
});

test("build outputs valid robots.txt, sitemap.xml, 404.html, and core pages", () => {
  const robots = fs.readFileSync(path.join(DIST, "robots.txt"), "utf8");
  assert.ok(robots.includes("User-agent: *\nAllow: /"));
  assert.ok(!robots.includes("`n"), "robots.txt must not contain PowerShell backtick-n");

  const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
  assert.ok(sitemap.includes("https://hushfield.xyz/"));
  assert.ok(sitemap.includes("https://hushfield.xyz/privacy/"));
  assert.ok(sitemap.includes("https://hushfield.xyz/terms/"));
  assert.ok(sitemap.includes("https://hushfield.xyz/support/"));

  const notFound = fs.readFileSync(path.join(DIST, "404.html"), "utf8");
  assert.ok(notFound.includes('href="/styles/tokens.css"'), "404.html must use root-relative paths");

  const home = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
  assert.ok(home.includes('data-placement="hero"'), "Home must have above-the-fold store CTAs");
  assert.ok(home.includes("/assets/screenshots/corner-table-player.jpeg"), "Home must include app screenshots");

  // PR 2: 12 places + /places/ + 19 sounds + /sounds/ + 5 use-cases + 3 comparisons
  for (const p of PLACES) {
    assert.ok(fs.existsSync(path.join(DIST, "places", p.id, "index.html")), `Missing /places/${p.id}/`);
  }
  for (const s of Object.keys(SOUNDS)) {
    assert.ok(fs.existsSync(path.join(DIST, "sounds", s, "index.html")), `Missing /sounds/${s}/`);
  }
  for (const uc of ["sleep", "focus", "relax", "noise-masking", "concentration"]) {
    assert.ok(fs.existsSync(path.join(DIST, "for", uc, "index.html")), `Missing /for/${uc}/`);
  }
  for (const comp of ["calm-alternative", "noisli-alternative", "portal-alternative"]) {
    assert.ok(fs.existsSync(path.join(DIST, "compare", comp, "index.html")), `Missing /compare/${comp}/`);
  }

  // PR 3: Interactive tools
  for (const tool of ["noise-generator", "focus-timer", "mix", "embed"]) {
    assert.ok(fs.existsSync(path.join(DIST, tool, "index.html")), `Missing /${tool}/`);
  }
});
