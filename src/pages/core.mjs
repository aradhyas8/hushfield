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
    <section class="lstage" id="lstage" aria-labelledby="greet">
      <div class="lstick">
        <div class="llayer llayer--base"><img src="/assets/places/corner-table-rain-outside.webp" srcset="/assets/places/corner-table-rain-outside-sm.webp 480w, /assets/places/corner-table-rain-outside.webp 1200w" sizes="100vw" width="1200" height="1500" alt="Corner Table, Rain Outside — a café table by a rain-streaked window" fetchpriority="high"></div>
        <div class="llayer llayer--l" data-lpart="l"><img src="/assets/places/room-above-a-wet-street.webp" srcset="/assets/places/room-above-a-wet-street-sm.webp 480w, /assets/places/room-above-a-wet-street.webp 1200w" sizes="(max-width: 767px) 44vw, 32vw" width="1200" height="1500" decoding="async" alt="" aria-hidden="true"></div>
        <div class="llayer llayer--r" data-lpart="r"><img src="/assets/places/fireside-rain-on-the-glass.webp" srcset="/assets/places/fireside-rain-on-the-glass-sm.webp 480w, /assets/places/fireside-rain-on-the-glass.webp 1200w" sizes="(max-width: 767px) 42vw, 28vw" width="1200" height="1500" decoding="async" alt="" aria-hidden="true"></div>
        <div class="llayer llayer--t" data-lpart="t"><img src="/assets/places/storm-on-the-roof.webp" srcset="/assets/places/storm-on-the-roof-sm.webp 480w, /assets/places/storm-on-the-roof.webp 1200w" sizes="(max-width: 767px) 74vw, 38vw" width="1200" height="1500" decoding="async" alt="" aria-hidden="true"></div>
        <div class="llayer llayer--fg" data-lpart="fg" aria-hidden="true"></div>
        <div class="llayer llayer--ground" data-lpart="ground" aria-hidden="true"><div class="lapron"></div></div>
        <div class="lrail" aria-hidden="true"><i id="lrailfill"></i></div>
        <p class="lread lread--count" aria-hidden="true"><b id="lcount">01</b> / 03</p>
        <p class="lread lread--tr" id="lreadtr">Rain · City · Room tone<br><span data-clock>23:47</span> · screen off</p>
        <p class="lbeat lbeat--1" id="lbeat1"><b>Four recordings. One room.</b>Café murmur, city rain, air conditioner — mixed fixed, moved by you in the room below.</p>
        <p class="lbeat lbeat--2" id="lbeat2"><b>Then it stays.</b>Playback continues with the screen off, and a sleep timer fades rather than stops.</p>
        <div class="lcopy" id="lcopy">
          <div class="lcopy__inner">
            <div>
              <p class="eyebrow">Ambient sound, arranged as rooms</p>
              <h1 id="greet">A <span class="hl">room</span>,<br>not a playlist.</h1>
              <p class="lcopy__lede">Places built from layered field recordings, for sleep, focus, or a quieter moment. Ad-free in the app on iOS and Android — or listen here, 30 minutes a day.</p>
              ${renderStoreButtons("hero")}
              <p class="lcopy__hint">No account · No third-party ads · <a href="/mix/">Listen in your browser</a></p>
            </div>
            ${renderPlayDial("Corner Table, Rain Outside", "Play Corner Table, Rain Outside")}
          </div>
        </div>
        <p class="lread lread--hint" id="lhint">Scroll — the room opens ↓</p>
      </div>
    </section>

    <section class="note" id="choose" aria-labelledby="choose-h">
      <h2 id="choose-h" class="lrv">Tell it how you want to feel.</h2>
      <p class="lrv">No browsing needed. Say what tonight is for and Hushfield takes you somewhere that fits.</p>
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
      <h2 id="places-h" class="lrv">Or pick the room yourself.</h2>
      <p class="lrv">Each place is a few real recordings layered into a room. Tap one to step inside, or browse all <a href="/places/">Places</a> and <a href="/sounds/">sound layers</a>.</p>
    </section>
    <div class="places" role="region" aria-label="Places"><ul data-places></ul>
      <div class="places__controls">
        <button class="icon-btn" type="button" data-places-prev aria-label="Previous place"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
        <p class="places__hint" aria-hidden="true"><span class="hint-fine">Drag or browse places</span><span class="hint-touch">Swipe or tap a place</span></p>
        <button class="icon-btn" type="button" data-places-next aria-label="Next place"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
      </div>
    </div>

    <section class="note" aria-labelledby="tune-h">
      <h2 id="tune-h" class="lrv">Then make the room yours.</h2>
      <p class="lrv">Less café, more rain. Add firelight or a low wind. Up to four layers, each at its own level.</p>
      ${renderMixerSheet("Corner Table, Rain Outside", 3, true)}
      <p class="note__aside">Open a dedicated browser tool: <a href="/mix/">Custom Sound Mixer</a> · <a href="/noise-generator/">Noise Lab</a> · <a href="/focus-timer/">Focus Timer</a></p>
    </section>

    <section class="note lnight" id="lnight" aria-labelledby="night-h">
      <h2 id="night-h" class="lrv">A night in Hushfield.</h2>
      <p class="lrv">Three timestamps, one timer. The route draws as you scroll — the same way a session runs: start, settle, fade.</p>
      <svg id="lroutesvg" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
        <path id="lroutepath" d="M10,130 C260,30 420,150 620,80 C820,10 980,120 1190,50"/>
      </svg>
      <div class="lstops">
        <div class="lstop lrv"><h3><time>23:40</time></h3><p>Pick a room and press play — 30 minutes a day in the browser with no account, or screen-off in the app.</p></div>
        <div class="lstop lrv"><h3><time>01:15</time></h3><p>Screen off, sound on. A sleep timer from 15 minutes to 2 hours fades the room out instead of cutting it.</p></div>
        <div class="lstop lrv"><h3><time>06:30</time></h3><p>Nothing left running. No account, no third-party ads, and saved mixes stay on your device.</p></div>
      </div>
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
