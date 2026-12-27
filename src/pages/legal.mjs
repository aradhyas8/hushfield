import fs from "node:fs";
import path from "node:path";
import { SITE } from "../data/site.mjs";
import { renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderActs, renderBed } from "../templates/scene.mjs";
import { renderQuietView } from "./quiet-view.mjs";

function extractMain(relPath) {
  const raw = fs.readFileSync(path.resolve(relPath), "utf8");
  const match = raw.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (!match) throw new Error(`Could not extract <main> from ${relPath}`);
  return match[1].replace(/href="\.\.\//g, 'href="/');
}

// Verbatim legal text, with its own h1 demoted: the first view carries the page h1.
function legalText(inner) {
  return inner
    .replace(/<span class="eyebrow">[^<]*<\/span>\s*/i, "")
    .replace(/<h1(\s[^>]*)?>/i, '<h2 class="legal__title">')
    .replace(/<\/h1>/i, "</h2>");
}

export function buildLegalPages() {
  const pages = [
    {
      path: "/privacy/",
      breadcrumb: "Privacy Policy",
      title: "Privacy Policy · On-Device Data",
      description:
        "Read the Hushfield privacy policy. Learn how listening history, saved mixes, and preferences stay on-device with no account and no third-party ads.",
      source: "privacy/index.html",
      action: { icon: "link", label: "Help & Support", href: "/support/" },
      links: [
        { icon: "link", label: "Help & Support", href: "/support/" },
        { icon: "compass", label: "Browse Places", href: "/places/" },
        { icon: "clock", label: "Focus Timer", href: "/focus-timer/" }
      ]
    },
    {
      path: "/terms/",
      breadcrumb: "Terms of Use",
      title: "Terms of Use · App & Subscriptions",
      description:
        "Read the Hushfield Terms of Use covering the iOS and Android ambient sound app, optional Pro Access subscriptions, and the hushfield.xyz website.",
      source: "terms/index.html",
      action: { icon: "link", label: "Help & Support", href: "/support/" },
      links: [
        { icon: "link", label: "Help & Support", href: "/support/" },
        { icon: "compass", label: "Browse Places", href: "/places/" },
        { icon: "clock", label: "Focus Timer", href: "/focus-timer/" }
      ]
    },
    {
      path: "/support/",
      breadcrumb: "Help & Support",
      title: "Help & Support · App & Subscriptions",
      description:
        "Get Hushfield help and support, contact our team, or learn how to manage on-device listening data and optional Pro Access subscriptions on iOS and Android.",
      source: "support/index.html",
      action: { icon: "compass", label: "Browse Places", href: "/places/" },
      links: [
        { icon: "compass", label: "Browse Places", href: "/places/" },
        { icon: "drop", label: "Browse Sounds", href: "/sounds/" },
        { icon: "clock", label: "Focus Timer", href: "/focus-timer/" },
        { icon: "mix", label: "Noise Lab", href: "/noise-generator/" },
        { icon: "shield", label: "Privacy Policy", href: "/privacy/" },
        { icon: "link", label: "Terms of Use", href: "/terms/" }
      ]
    }
  ];

  return pages.map((p) => {
    const inner = legalText(extractMain(p.source));
    const legalFooter = p.path === "/support/" ? `<p class="fineprint">${SITE.operator}</p>` : "";
    const content = `<main>
      ${renderQuietView({
        placeId: "dunes-after-dark",
        heading: p.breadcrumb,
        quiet: p.description,
        small: true,
        action: renderActs([p.action])
      })}
      <section class="legal" aria-label="${p.breadcrumb}">
        <div class="legal__inner">${inner}${legalFooter}
          <nav class="legal__links" aria-label="Helpful Hushfield pages">${renderActs(p.links)}</nav>
        </div>
      </section>
      ${renderBed({ heading: "Somewhere quieter, on your phone.", placement: "legal" })}
    </main>`;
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
        overlayHeader: true,
        extraStyles: ["/styles/pages/quiet.css"],
        jsonLd,
        content
      })
    };
  });
}

export function build404Page() {
  const content = `<main>
    ${renderQuietView({
      placeId: "storm-on-the-roof",
      heading: "That room isn't here.",
      quiet: "The page you followed doesn't exist or moved.",
      small: true,
      action: renderActs([
        { icon: "drop", label: "Back to Hushfield", href: "/" },
        { icon: "compass", label: "Browse Places", href: "/places/" },
        { icon: "mix", label: "Preview Noise Lab", href: "/noise-generator/" }
      ])
    })}
  </main>`;

  return renderLayout({
    title: "Page not found",
    description: "Page not found on Hushfield.",
    path: "/404.html",
    bodyAttrs: 'data-is-404="true"',
    noindex: true,
    overlayHeader: true,
    extraStyles: ["/styles/pages/quiet.css"],
    content
  });
}
