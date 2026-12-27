import fs from "node:fs";
import path from "node:path";
import { SITE } from "../data/site.mjs";
import { renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import {
  renderAppShowcase,
  renderGetBand,
  renderLinkRow,
  renderMixerSheet,
  renderPlayDial,
  renderStoreButtons
} from "../templates/components.mjs";

function extractMain(relPath) {
  const raw = fs.readFileSync(path.resolve(relPath), "utf8");
  const match = raw.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (!match) throw new Error(`Could not extract <main> from ${relPath}`);
  return match[1].replace(/href="\.\.\//g, 'href="/');
}

export function buildLegalPages() {
  const pages = [
    {
      path: "/privacy/",
      breadcrumb: "Privacy Policy",
      title: "Privacy Policy · On-Device Data",
      description:
        "Read the Hushfield privacy policy. Learn how listening history, saved mixes, and preferences stay on-device with no account and no third-party ads.",
      source: "privacy/index.html"
    },
    {
      path: "/terms/",
      breadcrumb: "Terms of Use",
      title: "Terms of Use · App & Subscriptions",
      description:
        "Read the Hushfield Terms of Use covering the iOS and Android ambient sound app, optional Pro Access subscriptions, and the hushfield.xyz website.",
      source: "terms/index.html"
    },
    {
      path: "/support/",
      breadcrumb: "Help & Support",
      title: "Help & Support · App & Subscriptions",
      description:
        "Get Hushfield help and support, contact our team, or learn how to manage on-device listening data and optional Pro Access subscriptions on iOS and Android.",
      source: "support/index.html"
    }
  ];

  return pages.map((p) => {
    const inner = extractMain(p.source);
    const legalFooter = p.path === "/support/" ? `<p class="fineprint">${SITE.operator}</p>` : "";
    const legalLinks =
      p.path === "/support/"
        ? renderLinkRow(
            [
              { href: "/places/", label: "Browse Places" },
              { href: "/sounds/", label: "Browse Sounds" },
              { href: "/focus-timer/", label: "Focus Timer" },
              { href: "/noise-generator/", label: "Noise Lab" },
              { href: "/privacy/", label: "Privacy Policy" },
              { href: "/terms/", label: "Terms of Use" }
            ],
            "Helpful Hushfield pages"
          )
        : renderLinkRow(
            [
              { href: "/support/", label: "Help & Support" },
              { href: "/places/", label: "Browse Places" },
              { href: "/focus-timer/", label: "Focus Timer" }
            ],
            "Helpful Hushfield pages"
          );
    const content = `<main class="section"><div class="section__inner"><div class="prose">${inner}${legalFooter}${legalLinks}</div></div></main>${renderGetBand({
      heading: "Somewhere quieter, on your phone.",
      lede: "Step into an ambient place for sleep, focus, or a quieter moment. Ad-free, screen-off playback with no account needed.",
      placement: "legal"
    })}`;
    const jsonLd = graphSchema(
      {
        "@type": "WebPage",
        name: p.title,
        description: p.description,
        url: `${SITE.domain}${p.path}`
      },
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: p.breadcrumb, path: p.path }
      ])
    );
    return {
      path: p.path,
      html: renderLayout({
        title: p.title,
        description: p.description,
        path: p.path,
        jsonLd,
        content
      })
    };
  });
}

export function build404Page() {
  const content = `<main class="section">
    <div class="section__inner prose">
      <span class="eyebrow">404</span>
      <h1>That room isn't here.</h1>
      <p>The page you followed doesn't exist or moved. Step back into a Place, explore individual sounds, or try our Noise Lab preview.</p>
      <div class="stores" style="margin-top:1.5rem">
        <a class="btn btn--accent" href="/">Back to Hushfield</a>
        <a class="btn" href="/places/">Browse Places</a>
        <a class="btn" href="/noise-generator/">Preview Noise Lab</a>
      </div>
    </div>
  </main>${renderGetBand({ placement: "404" })}`;

  return renderLayout({
    title: "Page not found",
    description: "Page not found on Hushfield.",
    path: "/404.html",
    bodyAttrs: 'data-is-404="true"',
    noindex: true,
    content
  });
}
