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

export function buildHomePage() {
  const orgId = `${SITE.domain}/#organization`;
  const jsonLd = graphSchema(
    {
      "@type": "Organization",
      "@id": orgId,
      name: SITE.name,
      url: `${SITE.domain}/`,
      logo: `${SITE.domain}/assets/brand/hushfield-icon-1024.png`,
      email: SITE.email
    },
    {
      "@type": "WebSite",
      "@id": `${SITE.domain}/#website`,
      name: SITE.name,
      url: `${SITE.domain}/`,
      publisher: { "@id": orgId }
    },
    {
      "@type": "SoftwareApplication",
      name: SITE.name,
      url: `${SITE.domain}/`,
      operatingSystem: "iOS, Android",
      applicationCategory: "HealthApplication",
      image: SITE.ogImage,
      downloadUrl: [SITE.links.appStore, SITE.links.googlePlay],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD"
      },
      description: SITE.description
    }
  );

  const content = `<main class="page">
    <section class="hero hero--home" aria-labelledby="greet">
      <div class="hero__art" style="background-image:url(/assets/places/corner-table-rain-outside.webp)"></div>
      <div class="hero__inner">
        <div>
          <p class="eyebrow reveal" style="--i:0" data-greet="auto">Still awake?</p>
          <h1 id="greet" class="reveal" style="--i:1">Ambient soundscapes for sleep, focus, and quiet.</h1>
          <p class="hero__lede reveal" style="--i:2">Let’s quiet things down. Hushfield is an ad-free ambient sound app for iOS and Android with places you can step into for sleep, focus, or a quieter moment.</p>
          <div class="reveal" style="--i:3">
            ${renderStoreButtons("hero")}
            <p class="hero__hint">30 min daily web listening · No account, no third-party ads. Press play, or <a href="#choose">choose a place</a>.</p>
          </div>
        </div>
        ${renderPlayDial("Corner Table, Rain Outside", "Play Corner Table, Rain Outside", "reveal")}
      </div>
    </section>

    <section class="note" id="choose" aria-labelledby="choose-h">
      <h2 id="choose-h">Tell it how you want to feel.</h2>
      <p>No browsing needed. Say what tonight is for and Hushfield takes you somewhere that fits.</p>
      <div class="ui sheet">
        <p class="ui__title">Take me somewhere</p>
        <p class="ui__sub">Let Hushfield choose a place for you.</p>
        <div class="rows">
          <button class="row" type="button" data-intent="sleep"><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></span><span><b>Sleep</b><small>Drift into restful, undisturbed quiet</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
          <button class="row" type="button" data-intent="focus"><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg></span><span><b>Focus</b><small>Clear soundscapes for deep concentration</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
          <button class="row" type="button" data-intent="relax"><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4C10 4 5 9 5 19"/><path d="M20 4c0 9-5 14-14 14"/><path d="M5 19l7-7"/></svg></span><span><b>Relax</b><small>Calm your mind and gently unwind</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
          <button class="row" type="button" data-intent="mask"><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/></svg></span><span><b>Mask Noise</b><small>Shelter from background distractions</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
          <button class="row row--accent" type="button" data-intent=""><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.5 6.5l2 2M15.5 15.5l2 2M6.5 17.5l2-2M15.5 8.5l2-2"/></svg></span><span><b>Surprise Me</b><small>Let Hushfield pick a serene escape</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
        </div>
        <p class="picked" data-picked></p>
      </div>
    </section>

    <section class="note" aria-labelledby="places-h">
      <h2 id="places-h">Or pick the room yourself.</h2>
      <p>Each place is a few real recordings layered into a room. Tap one to step inside, or browse all <a href="/places/" style="color:var(--color-link)">Places</a> and <a href="/sounds/" style="color:var(--color-link)">sound layers</a>.</p>
    </section>
    <div class="places" role="region" aria-label="Places"><ul data-places></ul>
      <div class="places__controls">
        <button class="icon-btn" type="button" data-places-prev aria-label="Previous place"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
        <p class="places__hint" aria-hidden="true"><span class="hint-fine">Drag or browse places</span><span class="hint-touch">Swipe or tap a place</span></p>
        <button class="icon-btn" type="button" data-places-next aria-label="Next place"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
      </div>
    </div>

    <section class="note" aria-labelledby="tune-h">
      <h2 id="tune-h">Then make the room yours.</h2>
      <p>Less café, more rain. Add firelight or a low wind. Up to four layers, each at its own level.</p>
      ${renderMixerSheet("Corner Table, Rain Outside", 3, true)}
      <p style="margin-top:var(--space-md);color:var(--color-ink-2);font-size:var(--text-sm)">Open a dedicated browser tool: <a href="/mix/" style="color:var(--color-link)">Custom Sound Mixer</a> · <a href="/noise-generator/" style="color:var(--color-link)">Noise Lab</a> · <a href="/focus-timer/" style="color:var(--color-link)">Focus Timer</a></p>
    </section>

    ${renderAppShowcase()}
    <section class="note" aria-labelledby="explore-h">
      <h2 id="explore-h">Explore by mood &amp; tools.</h2>
      <p>Step straight into a room built for tonight, or open a browser tool with no account needed.</p>
      ${renderLinkRow(
        [
          { href: "/for/sleep/", label: "For Sleep" },
          { href: "/for/focus/", label: "For Focus" },
          { href: "/for/concentration/", label: "For Studying" },
          { href: "/for/relax/", label: "For Relaxation" },
          { href: "/for/noise-masking/", label: "Noise Masking" },
          { href: "/places/", label: "All Places" },
          { href: "/sounds/", label: "All Sounds" },
          { href: "/focus-timer/", label: "Focus Timer" },
          { href: "/noise-generator/", label: "Noise Lab" },
          { href: "/mix/", label: "Sound Mixer" }
        ],
        "Explore Hushfield by mood and tool"
      )}
    </section>
    ${renderGetBand({ placement: "get" })}
  </main>`;

  return renderLayout({
    title: "Hushfield · Ad-Free Ambient Sound App for Sleep & Focus",
    description: SITE.description,
    path: "/",
    overlayHeader: true,
    hasPlayer: true,
    jsonLd,
    content
  });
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
