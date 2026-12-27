import fs from "node:fs";
import path from "node:path";
import { SITE } from "../data/site.mjs";
import { renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderAbout, renderActs, renderBed } from "../templates/scene.mjs";
import { renderQuietView } from "./quiet-view.mjs";

function extractMain(relPath) {
  const raw = fs.readFileSync(path.resolve(relPath), "utf8");
  const match = raw.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (!match) throw new Error(`Could not extract <main> from ${relPath}`);
  return match[1].replace(/href="\.\.\//g, 'href="/');
}

// The first view carries the page's own h1 and opening line; the rest of the text stays verbatim.
function splitLegalText(inner) {
  const body = inner.replace(/<span class="eyebrow">[^<]*<\/span>/i, "").replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/i, "");
  const opening = body.match(/^\s*<p\b[^>]*>([\s\S]*?)<\/p>/i);
  return { opening: opening[1].replace(/<[^>]+>/g, ""), text: body.slice(opening[0].length) };
}

const HELPFUL_LINKS = [
  { icon: "compass", label: "Browse Places", href: "/places/" },
  { icon: "clock", label: "Focus Timer", href: "/focus-timer/" }
];
const SUPPORT_LINK = { icon: "link", label: "Help & Support", href: "/support/" };

export function buildLegalPages() {
  const pages = [
    {
      path: "/privacy/",
      breadcrumb: "Privacy Policy",
      title: "Privacy Policy · On-Device Data",
      description:
        "Read the Hushfield privacy policy. Learn how listening history, saved mixes, and preferences stay on-device with no account and no third-party ads.",
      source: "privacy/index.html",
      action: SUPPORT_LINK,
      links: [SUPPORT_LINK, ...HELPFUL_LINKS]
    },
    {
      path: "/terms/",
      breadcrumb: "Terms of Use",
      title: "Terms of Use · App & Subscriptions",
      description:
        "Read the Hushfield Terms of Use covering the iOS and Android ambient sound app, optional Pro Access subscriptions, and the hushfield.xyz website.",
      source: "terms/index.html",
      action: SUPPORT_LINK,
      links: [SUPPORT_LINK, ...HELPFUL_LINKS]
    },
    {
      path: "/support/",
      breadcrumb: "Help & Support",
      title: "Help & Support · App & Subscriptions",
      description:
        "Get Hushfield help and support, contact our team, or learn how to manage on-device listening data and optional Pro Access subscriptions on iOS and Android.",
      source: "support/index.html",
      action: { icon: "shield", label: "Privacy Policy", href: "/privacy/" },
      links: [
        ...HELPFUL_LINKS,
        { icon: "drop", label: "Browse Sounds", href: "/sounds/" },
        { icon: "mix", label: "Noise Lab", href: "/noise-generator/" },
        { icon: "shield", label: "Privacy Policy", href: "/privacy/" },
        { icon: "link", label: "Terms of Use", href: "/terms/" }
      ]
    }
  ];

  return pages.map((p) => {
    const { opening, text } = splitLegalText(extractMain(p.source));
    const legalFooter = p.path === "/support/" ? `<p class="fineprint">${SITE.operator}</p>` : "";
    const content = `<main>
      ${renderQuietView({
        placeId: "dunes-after-dark",
        heading: p.breadcrumb,
        quiet: opening,
        small: true,
        action: renderActs([p.action])
      })}
      <section class="legal" aria-label="${p.breadcrumb}">
        <div class="legal__inner">${text}${legalFooter}
          <nav class="legal__links" aria-label="Helpful Hushfield pages">${renderActs(p.links)}</nav>
        </div>
      </section>
      ${renderAbout({ html: "<p>Step into an ambient place for sleep, focus, or a quieter moment. Ad-free, screen-off playback with no account needed.</p>" })}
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
      quiet: "The page you followed doesn't exist or moved. Step back into a Place, explore individual sounds, or try our Noise Lab preview.",
      small: true,
      action: renderActs([
        { icon: "drop", label: "Back to Hushfield", href: "/" },
        { icon: "compass", label: "Browse Places", href: "/places/" },
        { icon: "mix", label: "Preview Noise Lab", href: "/noise-generator/" }
      ])
    })}
    ${renderBed({ placement: "404" })}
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
