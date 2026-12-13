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
  renderQrHandoff,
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
    <section class="lstage" id="lstage" aria-labelledby="greet">
      <div class="lstick">
        <div class="llayer llayer--base"><img src="/assets/places/corner-table-rain-outside.webp" srcset="/assets/places/corner-table-rain-outside-sm.webp 480w, /assets/places/corner-table-rain-outside.webp 1200w" sizes="100vw" width="1200" height="1500" alt="Corner Table, Rain Outside — a café table by a rain-streaked window" fetchpriority="high"></div>
        <div class="llayer llayer--fg" data-lpart="fg" aria-hidden="true"></div>
        <div class="llayer llayer--ground" data-lpart="ground" aria-hidden="true"><div class="lapron"></div></div>
        <p class="lbeat lbeat--1" id="lbeat1"><b>Four recordings. One room.</b>Café murmur, city rain, air conditioner — mixed fixed, moved by you in the room below.</p>
        <p class="lbeat lbeat--2" id="lbeat2"><b>Then it stays.</b>Playback continues with the screen off, and a sleep timer fades rather than stops.</p>
        <div class="lcopy" id="lcopy">
          <div class="lcopy__inner">
            <div>
              <p class="eyebrow">Ambient sound, arranged as rooms</p>
              <h1 id="greet">A <span class="hl">room</span>,<br>not a playlist.</h1>
              <p class="lcopy__lede">Places built from layered field recordings, for sleep, focus, or a quieter moment.</p>
              <div class="lactions">
                ${renderPlayDial("Corner Table, Rain Outside", "Play Corner Table, Rain Outside")}
                <a class="btn laction-listen" href="/mix/">Listen in browser · 30 min</a>
              </div>
              ${renderStoreButtons("hero")}
            </div>
          </div>
        </div>
        <p class="lread lread--hint" id="lhint">Scroll ↓</p>
      </div>
    </section>

    <section class="note" aria-labelledby="tune-h">
      <h2 id="tune-h" class="lrv">Then make the room yours.</h2>
      <p class="lrv">Less café, more rain. Add firelight or a low wind. Up to four layers, each at its own level.</p>
      ${renderMixerSheet("Corner Table, Rain Outside", 3, true)}
      <p class="note__aside">Open a dedicated browser tool: <a href="/mix/">Custom Sound Mixer</a> · <a href="/noise-generator/">Noise Lab</a> · <a href="/focus-timer/">Focus Timer</a></p>
    </section>

    <section class="note lnight" id="lnight" aria-labelledby="night-h">
      <h2 id="night-h" class="lrv">A night in Hushfield.</h2>
      <p class="lrv">Three timestamps, one timer — start, settle, fade.</p>
      <div class="lstops">
        <div class="lstop lrv"><time>23:40</time><div><h3>Pick a room</h3><p>Press play in the browser — 30 minutes a day, no account — or take the room screen-off in the app.</p></div></div>
        <div class="lstop lrv"><time>01:15</time><div><h3>Screen off, sound on</h3><p>A sleep timer from 15 minutes to 2 hours fades the room out instead of cutting it.</p></div></div>
        <div class="lstop lrv"><time>06:30</time><div><h3>Nothing left running</h3><p>Your mixes and listening history stay on your device.</p></div></div>
      </div>
    </section>
    <section class="note" aria-labelledby="inside-h">
      <h2 id="inside-h" class="lrv">Inside Hushfield.</h2>
      <p class="lrv">The player, the levels, the rooms that change as you listen.</p>
      <div class="lshots">
        ${[SITE.screenshots[0], SITE.screenshots[2]].map((s) => `<figure class="lshot"><img src="${s.src}" alt="${s.alt}" width="390" height="844" loading="lazy"><figcaption>${s.caption}</figcaption></figure>`).join("")}
      </div>
    </section>

    <section class="note" aria-labelledby="explore-h">
      <h2 id="explore-h" class="lrv">Explore by mood.</h2>
      <p class="lrv">Rooms built for tonight, and the browser tools.</p>
      <nav class="lindex" aria-label="Explore Hushfield by mood and tool">
        <a href="/for/sleep/"><span>For Sleep</span><span aria-hidden="true">→</span></a>
        <a href="/for/focus/"><span>For Focus</span><span aria-hidden="true">→</span></a>
        <a href="/for/concentration/"><span>For Studying</span><span aria-hidden="true">→</span></a>
        <a href="/for/relax/"><span>For Relaxation</span><span aria-hidden="true">→</span></a>
        <a href="/for/noise-masking/"><span>Masking Noise</span><span aria-hidden="true">→</span></a>
        <a href="/places/"><span>All Places</span><span aria-hidden="true">→</span></a>
        <a href="/sounds/"><span>All Sounds</span><span aria-hidden="true">→</span></a>
        <a href="/focus-timer/"><span>Focus Timer</span><span aria-hidden="true">→</span></a>
        <a href="/noise-generator/"><span>Noise Lab</span><span aria-hidden="true">→</span></a>
        <a href="/mix/"><span>Sound Mixer</span><span aria-hidden="true">→</span></a>
      </nav>
    </section>

    <section class="get lget" id="get" aria-labelledby="get-h">
      <h2 id="get-h">Take it to bed.</h2>
      <p class="get__lede">Keep listening ad-free on iPhone or Android — screen off, offline, with the rooms above saved on your device.</p>
      <ul class="lperks">
        <li><b>Screen-off &amp; offline</b><span>Play all night with your phone locked or in airplane mode.</span></li>
        <li><b>Mixes you keep</b><span>Save custom 4-layer rooms on-device and return to them any night.</span></li>
        <li><b>Places that live &amp; grow</b><span>Some Places subtly evolve as you listen, with new rooms arriving over time.</span></li>
      </ul>
      ${renderStoreButtons("get")}
      ${renderQrHandoff("get")}
      <p class="fineprint">Free to download · No account · No third-party ads · Optional Pro Access (3-day free trial on iOS Annual)</p>
      <p class="promise">Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>
    </section>
  </main>`;

  return renderLayout({
    title: "Hushfield · Ad-Free Ambient Sound App for Sleep & Focus",
    description: SITE.description,
    path: "/",
    overlayHeader: true,
    hasPlayer: true,
    extraStyles: ["/styles/landing.css"],
    extraScripts: ["/scripts/landing.js"],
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
