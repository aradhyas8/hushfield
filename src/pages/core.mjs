import fs from "node:fs";
import path from "node:path";
import { SITE } from "../data/site.mjs";
import { renderLayout } from "../templates/layout.mjs";
import {
  renderAppShowcase,
  renderGetBand,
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
  const jsonLd = {
    "@context": "https://schema.org",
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
  };

  const content = `<main>
    <section class="hero" aria-labelledby="hero-h">
      <div class="hero__art" style="background-image:url(/assets/places/corner-table-rain-outside.webp)"></div>
      <div class="hero__inner">
        <div>
          <span class="eyebrow" data-greet="auto">Still awake?</span>
          <h1 id="hero-h">Ambient places for sleep, focus, and quiet.</h1>
          <p class="hero__lede">Step into a curated soundscape, blend up to four real recordings in your browser with no time limit, or take Hushfield to bed on iPhone and Android.</p>
          <div class="hero__ctas">
            ${renderStoreButtons("hero")}
            <p class="hero__meta">Free to download · No account · No ads · <a href="#choose">Browse all 12 Places</a></p>
          </div>
        </div>
        ${renderPlayDial("Corner Table, Rain Outside", "Play Corner Table, Rain Outside")}
      </div>
    </section>

    <section class="section" id="choose" aria-labelledby="choose-h">
      <div class="section__inner">
        <div class="section__head">
          <span class="eyebrow">By intent</span>
          <h2 id="choose-h">Tell it how you want to feel.</h2>
          <p>Say what this moment is for and Hushfield steps into a room that fits.</p>
        </div>
        <div class="ui sheet">
          <p class="ui__title">Take me somewhere</p>
          <p class="ui__sub">Let Hushfield choose a Place for you.</p>
          <div class="rows">
            <button class="row" type="button" data-intent="sleep"><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></span><span><b>Sleep</b><small>Drift into restful, undisturbed quiet</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
            <button class="row" type="button" data-intent="focus"><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg></span><span><b>Focus</b><small>Clear soundscapes for deep concentration</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
            <button class="row" type="button" data-intent="relax"><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4C10 4 5 9 5 19"/><path d="M20 4c0 9-5 14-14 14"/><path d="M5 19l7-7"/></svg></span><span><b>Relax</b><small>Calm your mind and gently unwind</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
            <button class="row" type="button" data-intent="mask"><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/></svg></span><span><b>Mask Noise</b><small>Shelter from background distractions</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
            <button class="row row--accent" type="button" data-intent=""><span class="row__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.5 6.5l2 2M15.5 15.5l2 2M6.5 17.5l2-2M15.5 8.5l2-2"/></svg></span><span><b>Surprise Me</b><small>Let Hushfield pick a serene escape</small></span><span class="row__go"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg></span></button>
          </div>
          <p class="picked" data-picked></p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="places-h">
      <div class="section__inner">
        <div class="section__head">
          <span class="eyebrow">12 Places</span>
          <h2 id="places-h">Or pick the room yourself.</h2>
          <p>Each Place layers real recordings into an atmosphere. Play one here or open its dedicated room.</p>
        </div>
      </div>
      <div class="places-wrap">
        <div class="places" role="region" aria-label="Places"><ul data-places></ul></div>
      </div>
    </section>

    <section class="section" aria-labelledby="tune-h">
      <div class="section__inner">
        <div class="section__head">
          <span class="eyebrow">4-Layer Mixer</span>
          <h2 id="tune-h">Then make the room yours.</h2>
          <p>Less café, more rain. Add firelight or brown noise—up to four layers, shareable by link.</p>
        </div>
        ${renderMixerSheet("Corner Table, Rain Outside", 3, true)}
      </div>
    </section>

    ${renderAppShowcase()}
    ${renderGetBand({ placement: "get" })}
  </main>`;

  return renderLayout({
    title: "Hushfield · Ambient places for sleep and focus",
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
      title: "Privacy Policy",
      description:
        "Learn how Hushfield keeps your listening history, saved mixes, and preferences on-device.",
      source: "privacy/index.html"
    },
    {
      path: "/terms/",
      title: "Terms of Use",
      description:
        "Terms of Use governing the Hushfield mobile application, subscriptions, and website.",
      source: "terms/index.html"
    },
    {
      path: "/support/",
      title: "Help & Support",
      description:
        "Get help, contact support, or learn how to manage your local data and subscriptions in Hushfield.",
      source: "support/index.html"
    }
  ];

  return pages.map((p) => {
    const inner = extractMain(p.source);
    const content = `<main class="section"><div class="section__inner prose">${inner}</div></main>${renderGetBand({
      heading: "Somewhere quieter, on your phone.",
      lede: "Step into a place for sleep, focus, or a quieter moment. Free to download, no account needed.",
      placement: "legal"
    })}`;
    return {
      path: p.path,
      html: renderLayout({
        title: p.title,
        description: p.description,
        path: p.path,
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
      <p>The page you followed doesn't exist or moved. Step back into a Place, explore individual sounds, or open our free Noise Lab.</p>
      <div class="stores" style="margin-top:1.5rem">
        <a class="btn btn--accent" href="/">Back to Hushfield</a>
        <a class="btn" href="/places/">Browse Places</a>
        <a class="btn" href="/noise-generator/">Open Noise Lab</a>
      </div>
    </div>
  </main>${renderGetBand({ placement: "404" })}`;

  return renderLayout({
    title: "Page not found",
    description: "Page not found on Hushfield.",
    path: "/404.html",
    content
  });
}
