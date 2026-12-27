import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { PLACES, SOUNDS, INTENTS } from "../src/data/catalog.mjs";

const DIST = path.resolve(process.env.HF_DIST || "dist");

test("catalog integrity: 12 places, 33 sounds (all with .m4a + .webp), 4 intents, all assets exist", () => {
  assert.equal(PLACES.length, 12);
  assert.equal(Object.keys(SOUNDS).length, 33);
  assert.equal(INTENTS.length, 4);

  for (const place of PLACES) {
    assert.ok(fs.existsSync(path.resolve(`assets/places/${place.id}.webp`)), `Missing ${place.id}.webp`);
    assert.ok(fs.existsSync(path.resolve(`assets/places/${place.id}-sm.webp`)), `Missing ${place.id}-sm.webp`);
    for (const [soundId] of place.layers) {
      assert.ok(SOUNDS[soundId], `Unknown sound ${soundId} in ${place.id}`);
    }
  }

  for (const [soundId, sound] of Object.entries(SOUNDS)) {
    if (sound.synth) {
      assert.ok(sound.thumb, `Missing thumb for synth sound ${soundId}`);
      assert.ok(fs.existsSync(path.resolve(sound.thumb.replace(/^\/+/, ""))), `Missing ${sound.thumb}`);
    } else {
      assert.ok(fs.existsSync(path.resolve(`assets/sounds/${soundId}.m4a`)), `Missing ${soundId}.m4a`);
      assert.ok(fs.existsSync(path.resolve(`assets/sounds/${soundId}.webp`)), `Missing ${soundId}.webp`);
    }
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

  // PR 2: 12 places + /places/ + 33 sounds + /sounds/ + 5 use-cases + 3 comparisons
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
  assert.ok(
    fs.existsSync(path.join(DIST, "embed", "focus-timer", "index.html")),
    "Missing /embed/focus-timer/"
  );
});

test("technical SEO: sitemap, canonicals, robots/noindex, unique metadata, and valid JSON-LD", () => {
  const robots = fs.readFileSync(path.join(DIST, "robots.txt"), "utf8");
  assert.ok(robots.includes("User-agent: *"));
  assert.ok(robots.includes("Allow: /"));
  assert.ok(robots.includes("Sitemap: https://hushfield.xyz/sitemap.xml"));

  const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
  const locMatches = [...sitemap.matchAll(/<loc>(https:\/\/hushfield\.xyz([^<]*))<\/loc>/g)];
  assert.equal(locMatches.length, 62, `Expected 62 sitemap URLs, got ${locMatches.length}`);
  assert.ok(!sitemap.includes("/404.html"), "sitemap.xml must exclude /404.html");
  assert.ok(!sitemap.includes("/embed/"), "sitemap.xml must exclude /embed/");
  assert.ok(!sitemap.includes("/embed/focus-timer/"), "sitemap.xml must exclude /embed/focus-timer/");

  const titles = new Map();
  const descriptions = new Map();
  const h1s = new Map();

  for (const [, fullUrl, routePath] of locMatches) {
    const filePath =
      routePath === "/"
        ? path.join(DIST, "index.html")
        : path.join(DIST, routePath.replace(/^\/+/, ""), "index.html");
    assert.ok(fs.existsSync(filePath), `Missing built file for ${routePath}`);
    const html = fs.readFileSync(filePath, "utf8");

    // No noindex on indexable pages
    assert.ok(!/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html), `Unexpected noindex on ${routePath}`);

    // Self-referencing canonical & matching og:url
    const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
    assert.ok(canonicalMatch, `Missing canonical on ${routePath}`);
    assert.equal(canonicalMatch[1], fullUrl, `Canonical mismatch on ${routePath}`);

    const ogUrlMatch = html.match(/<meta\s+property="og:url"\s+content="([^"]+)"/i);
    assert.ok(ogUrlMatch, `Missing og:url on ${routePath}`);
    assert.equal(ogUrlMatch[1], fullUrl, `og:url mismatch on ${routePath}`);

    // Unique <title>, <meta name="description">, and <h1>
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    assert.ok(titleMatch, `Missing <title> on ${routePath}`);
    const title = titleMatch[1].trim();
    assert.ok(!titles.has(title), `Duplicate <title> "${title}" on ${routePath} and ${titles.get(title)}`);
    titles.set(title, routePath);

    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    assert.ok(descMatch, `Missing meta description on ${routePath}`);
    const desc = descMatch[1].trim();
    assert.ok(
      !descriptions.has(desc),
      `Duplicate meta description "${desc}" on ${routePath} and ${descriptions.get(desc)}`
    );
    descriptions.set(desc, routePath);

    const h1Match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    assert.ok(h1Match, `Missing <h1> on ${routePath}`);
    const h1 = h1Match[1].replace(/<[^>]+>/g, "").trim();
    assert.ok(h1.length > 0, `Empty <h1> on ${routePath}`);
    assert.ok(!h1s.has(h1), `Duplicate <h1> "${h1}" on ${routePath} and ${h1s.get(h1)}`);
    h1s.set(h1, routePath);

    // Valid JSON-LD
    const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
    assert.ok(ldMatch, `Missing JSON-LD on ${routePath}`);
    assert.ok(!ldMatch[1].includes("</script>"), `Unescaped </script> in JSON-LD on ${routePath}`);

    const parsed = JSON.parse(ldMatch[1]);
    assert.equal(parsed["@context"], "https://schema.org", `Invalid @context on ${routePath}`);
    assert.ok(Array.isArray(parsed["@graph"]) && parsed["@graph"].length >= 2, `Expected @graph on ${routePath}`);

    const rawLd = ldMatch[1];
    assert.ok(!rawLd.includes("aggregateRating"), `Forbidden aggregateRating on ${routePath}`);
    assert.ok(!rawLd.includes("reviewCount"), `Forbidden reviewCount on ${routePath}`);

    const types = new Set(parsed["@graph"].map((n) => n["@type"]));
    if (routePath === "/") {
      assert.ok(types.has("Organization") && types.has("WebSite") && types.has("SoftwareApplication"));
    } else if (routePath === "/places/" || routePath === "/sounds/") {
      assert.ok(types.has("CollectionPage") && types.has("BreadcrumbList"));
    } else if (routePath.startsWith("/places/") || routePath.startsWith("/sounds/")) {
      assert.ok(types.has("AudioObject") && types.has("BreadcrumbList"));
    } else if (routePath.startsWith("/for/")) {
      assert.ok(types.has("WebPage") && types.has("FAQPage") && types.has("BreadcrumbList"));
      const faqNode = parsed["@graph"].find((n) => n["@type"] === "FAQPage");
      const visibleFaqs = [...html.matchAll(/<details\s+class="faq-item">/g)].length;
      assert.equal(faqNode.mainEntity.length, visibleFaqs, `FAQPage count must match visible FAQs on ${routePath}`);
    } else if (routePath.startsWith("/compare/")) {
      assert.ok(types.has("WebPage") && types.has("BreadcrumbList"));
    } else if (["/focus-timer/", "/noise-generator/", "/mix/"].includes(routePath)) {
      assert.ok(types.has("WebApplication") && types.has("BreadcrumbList"));
    } else if (["/privacy/", "/terms/", "/support/"].includes(routePath)) {
      assert.ok(types.has("WebPage") && types.has("BreadcrumbList"));
    }
  }

  // Non-indexable pages: /404.html, /embed/, and /embed/focus-timer/
  for (const rel of ["404.html", path.join("embed", "index.html"), path.join("embed", "focus-timer", "index.html")]) {
    const html = fs.readFileSync(path.join(DIST, rel), "utf8");
    assert.ok(/<meta\s+name="robots"\s+content="noindex">/i.test(html), `Missing noindex on ${rel}`);
    assert.ok(!/<link\s+rel="canonical"/i.test(html), `Unexpected canonical on ${rel}`);
    assert.ok(!/<meta\s+property="og:url"/i.test(html), `Unexpected og:url on ${rel}`);
  }

  // Daily 30-minute allowance checks: Noise Lab separation, 1800s default, no stale 2:30 copy
  const noiseLabHtml = fs.readFileSync(path.join(DIST, "noise-generator", "index.html"), "utf8");
  assert.ok(noiseLabHtml.includes('data-preview-key="hushfield.noise_lab"'), "Noise Lab must use separate storage key");
  assert.ok(noiseLabHtml.includes('data-preview-limit="1800"'), "Noise Lab must have 1800s daily limit");

  const engineJs = fs.readFileSync(path.join(DIST, "scripts", "hush-engine.js"), "utf8");
  assert.ok(engineJs.includes("DEFAULT_PREVIEW = 1800"), "Engine must enforce 1800s (30m) daily limit");
  assert.ok(engineJs.includes("localDayKey"), "Engine must reset at local midnight");

  for (const [, , routePath] of locMatches) {
    const fp = routePath === "/" ? path.join(DIST, "index.html") : path.join(DIST, routePath.replace(/^\/+/, ""), "index.html");
    const html = fs.readFileSync(fp, "utf8");
    assert.ok(!html.includes("2:30"), `Stale 2:30 copy found on ${routePath}`);
  }
});
