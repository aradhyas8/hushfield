import fs from "node:fs";
import path from "node:path";
import { SITE } from "../src/data/site.mjs";
import { getClientCatalog } from "../src/data/catalog.mjs";
import { buildHomePage } from "../src/pages/home.mjs";
import { build404Page, buildLegalPages } from "../src/pages/legal.mjs";
import { buildPlacesPages } from "../src/pages/places.mjs";
import { buildSoundsPages } from "../src/pages/sounds.mjs";
import { buildGuidePages } from "../src/pages/guides.mjs";
import { buildNoiseLabPages } from "../src/pages/noise-lab.mjs";
import { buildFocusTimerPages } from "../src/pages/focus-timer.mjs";
import { buildMixPages } from "../src/pages/mix.mjs";
import { buildKitPage } from "../src/pages/kit.mjs";

const DIST = path.resolve(process.env.HF_DIST || "dist");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeRoute(routePath, html) {
  const clean = routePath.replace(/^\/+/, "");
  const outPath = clean.endsWith(".html")
    ? path.join(DIST, clean)
    : path.join(DIST, clean, "index.html");
  ensureDir(path.dirname(outPath));
  fs.writeFileSync(outPath, html, "utf8");
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

export async function buildSite({ loadModules = [] } = {}) {
  fs.rmSync(DIST, { recursive: true, force: true });
  ensureDir(DIST);

  // Copy static assets & root discovery files
  copyDir(path.resolve("assets"), path.join(DIST, "assets"));
  copyDir(path.resolve("src/styles"), path.join(DIST, "styles"));
  copyDir(path.resolve("src/scripts"), path.join(DIST, "scripts"));

  for (const rootFile of ["favicon.svg", "llms.txt", "product.md", ".nojekyll"]) {
    if (fs.existsSync(rootFile)) {
      fs.copyFileSync(path.resolve(rootFile), path.join(DIST, rootFile));
    }
  }

  // Emit single-source-of-truth client catalog.js
  ensureDir(path.join(DIST, "assets", "places"));
  fs.writeFileSync(
    path.join(DIST, "assets", "places", "catalog.js"),
    `// Generated from src/data/catalog.mjs. Do not edit by hand.\nwindow.HUSH_CATALOG = ${JSON.stringify(getClientCatalog(), null, 1)};\n`,
    "utf8"
  );

  const routes = [];
  const register = (routePath, html, includeInSitemap = true) => {
    writeRoute(routePath, html);
    if (includeInSitemap) routes.push(routePath);
  };

  register("/", buildHomePage());
  for (const page of buildLegalPages()) {
    register(page.path, page.html);
    // Old flat URLs (store listings, indexed links) keep working; canonical points at the folder route
    writeRoute(page.path.replace(/\/$/, ".html"), page.html);
  }
  register("/404.html", build404Page(), false);
  if (process.env.HF_KIT === "1") {
    const kit = buildKitPage();
    register(kit.path, kit.html, false);
  }

  for (const mod of loadModules) {
    const pages = await mod();
    for (const p of pages) {
      register(p.path, p.html, p.sitemap !== false);
    }
  }

  // Generate clean robots.txt
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE.domain}/sitemap.xml\n`;
  fs.writeFileSync(path.join(DIST, "robots.txt"), robots, "utf8");

  // Generate sitemap.xml from all registered routes
  const urls = routes
    .map((r) => `  <url><loc>${SITE.domain}${r === "/" ? "/" : r}</loc></url>`)
    .join("\n");
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST, "sitemap.xml"), sitemap, "utf8");

  return { routes, dist: DIST };
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("build.mjs")) {
  const loadModules = [buildPlacesPages, buildSoundsPages, buildGuidePages, buildNoiseLabPages, buildFocusTimerPages, buildMixPages];
  const { routes } = await buildSite({ loadModules });
  console.log(`Built ${routes.length} sitemap routes into dist/`);
}
