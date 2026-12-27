import { SITE } from "../data/site.mjs";
import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { renderLayout } from "../templates/layout.mjs";
import { graphSchema } from "../templates/schema.mjs";
import { escapeHtml } from "../templates/layout.mjs";
import {
  renderScene,
  renderSpot,
  renderPlay,
  renderAct,
  renderActs,
  renderLevel,
  renderBed,
  renderAbout
} from "../templates/scene.mjs";

const LINE =
  "M1006 452 C1010 520 1002 610 1000 700 S1012 860 990 960 S930 1130 938 1290 S972 1480 950 1640 S690 1790 676 1930 S700 2130 720 2300 S650 2560 664 2760 S700 2960 660 3110 S640 3260 650 3420 S706 3660 700 3900 S664 4100 684 4290 S742 4440 736 4600 S820 4860 830 5060 S790 5420 800 5640 S700 5900 690 6080 S800 6330 780 6540 S560 6780 600 6990 S700 7260 706 7440 S716 7560 716 7628";
// Phone (720 units wide): from the headline's full stop, curve to the left edge, then down it.
const LINE_M =
  "M590 490 C595 650 630 800 615 980 C520 1250 380 1420 300 1520 C180 1650 60 1680 44 1750 S70 2200 48 2800 S58 3400 44 4200 S62 5200 46 6100 S64 7000 48 7628";
const SUNBURST =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.5 6.5l2 2M15.5 15.5l2 2M6.5 17.5l2-2M15.5 8.5l2-2"/></svg>';

const placeById = Object.fromEntries(PLACES.map((p) => [p.id, p]));

function placeSpot({ id, y, x, size }) {
  const place = placeById[id];
  const mid = x > 200 ? " home-mid" : "";
  return renderSpot({
    y,
    ym: y,
    side: "l",
    x,
    className: `home-spot${mid}`,
    html: `<div class="home-place home-place--${size}" data-home-place="${id}">
      <h2 class="home-place__name"><a href="/places/${id}/">${escapeHtml(place.name)}</a></h2>
      <p class="quiet">${escapeHtml(place.short)}</p>
      ${renderAct({ icon: "drop", label: "Stay here", attrs: `data-stay="${id}" aria-pressed="false"` })}
    </div>`
  });
}

function levelSpot({ soundId, y, x, className = "" }) {
  const place = placeById["corner-table-rain-outside"];
  const layer = place.layers.find(([id]) => id === soundId);
  return renderSpot({
    y,
    ym: y,
    side: "l",
    x,
    className: `home-spot home-level ${className}`,
    html: renderLevel({
      soundId,
      name: SOUNDS[soundId].name,
      vol: Math.round((layer ? layer[1] : 0) * 100)
    })
  });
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

  const elsewhere = PLACES.filter(
    (p) =>
      ![
        "storm-on-the-roof",
        "room-above-a-wet-street",
        "corner-table-rain-outside",
        "below-the-falls",
        "streamside-fire-at-dusk",
        "the-waters-edge",
        "under-the-surface"
      ].includes(p.id)
  );

  const shots = SITE.screenshots
    .map(
      (s) => `<figure class="home-shot">
        <img src="${s.src}" alt="${escapeHtml(s.alt)}" width="390" height="844" loading="lazy">
        <figcaption>${escapeHtml(s.caption)}</figcaption>
      </figure>`
    )
    .join("");

  const hero = renderSpot({
    y: 196,
    ym: 300,
    side: "c",
    className: "hero home-hero",
    html: `<h1 class="home-h1">Choose a place,<br>not a sound<span class="home-dot" id="home-dot">.</span></h1>
      <p class="quiet home-hero__lede">Ambient sound for iPhone and Android.</p>
      <div class="home-hero__play">${renderPlay({ label: "Start listening", attrs: "data-home-follow" })}</div>
      ${renderActs([
        { icon: "moon", label: "Sleep", attrs: 'data-intent="sleep"' },
        { icon: "compass", label: "Focus", attrs: 'data-intent="focus"' },
        { icon: "leaf", label: "Relax", attrs: 'data-intent="relax"' },
        { icon: "shield", label: "Mask noise", attrs: 'data-intent="mask"' },
        { icon: SUNBURST, label: "Surprise me", attrs: 'data-intent=""' }
      ])}
      <p class="home-picked" data-picked></p>
      <div class="home-stores">${renderActs([
        { icon: "apple", label: "iPhone", href: SITE.links.appStore, attrs: 'data-link="appStore" data-placement="hero" target="_blank" rel="noopener"' },
        { icon: "googlePlay", label: "Android", href: SITE.links.googlePlay, attrs: 'data-link="googlePlay" data-placement="hero" target="_blank" rel="noopener"' }
      ])}</div>`
  });

  const mixerAct = renderSpot({
    y: 4260,
    ym: 4260,
    side: "l",
    x: 98,
    className: "home-spot",
    html: `<span id="tune-h">${renderAct({ icon: "mix", label: "Open the Sound Mixer", href: "/mix/" })}</span>`
  });

  const hint = renderSpot({
    y: 3785,
    ym: 3785,
    side: "l",
    x: 98,
    className: "home-spot",
    html: `<p class="home-hint">Drag a sound closer.</p>`
  });

  const elsewhereSpot = renderSpot({
    y: 8180,
    ym: 8180,
    side: "c",
    className: "home-elsewhere",
    html: `<p class="label">Elsewhere tonight</p>
      <p class="home-elsewhere__names">${elsewhere
        .map((p) => `<a class="names__name" href="/places/${p.id}/">${escapeHtml(p.name)}</a>`)
        .join("")}</p>`
  });

  const bed = renderSpot({
    y: 8380,
    ym: 8380,
    side: "c",
    className: "home-bed",
    html: renderBed({ heading: "Take it to bed.", placement: "get" })
  });

  const shotsSpot = renderSpot({
    y: 8760,
    ym: 8760,
    side: "c",
    className: "home-shots-spot",
    html: `<p class="quiet home-shots__line">Keep listening ad-free on iPhone or Android with your screen off, offline downloads, and a sleep timer that fades out gently.</p>
      <div class="home-shots">${shots}</div>`
  });

  const scene = renderScene({
    id: "home",
    line: LINE,
    lineM: LINE_M,
    rain: true,
    ripples: true,
    children: [
      hero,
      placeSpot({ id: "storm-on-the-roof", y: 1850, x: 740, size: 1 }),
      placeSpot({ id: "room-above-a-wet-street", y: 3090, x: 700, size: 2 }),
      levelSpot({ soundId: "city-rain-night", y: 3700, x: 96 }),
      hint,
      levelSpot({ soundId: "air-conditioner", y: 3530, x: 1130, className: "home-level--ac" }),
      levelSpot({ soundId: "coffee-shop-murmur", y: 4066, x: 850, className: "home-level--cafe" }),
      mixerAct,
      placeSpot({ id: "corner-table-rain-outside", y: 4390, x: 96, size: 3 }),
      placeSpot({ id: "below-the-falls", y: 5060, x: 96, size: 4 }),
      placeSpot({ id: "streamside-fire-at-dusk", y: 6210, x: 850, size: 5 }),
      placeSpot({ id: "the-waters-edge", y: 7370, x: 860, size: 6 }),
      placeSpot({ id: "under-the-surface", y: 7950, x: 96, size: 7 }),
      elsewhereSpot,
      bed,
      shotsSpot
    ].join("\n")
  });

  const about = renderAbout({
    heading: "Ambient soundscapes for sleep, focus, and quiet.",
    html: `<p data-greet="auto">Still awake?</p>
      <p>Let’s quiet things down. Hushfield is an ad-free ambient sound app for iOS and Android with places you can step into for sleep, focus, or a quieter moment. 30 min daily web listening · No account, no third-party ads.</p>
      <p>Tell it how you want to feel. No browsing needed. Say what tonight is for and Hushfield takes you somewhere that fits.</p>
      <p>Each place is a few real recordings layered into a room. Tap one to step inside, or browse all <a href="/places/">Places</a> and <a href="/sounds/">sound layers</a>.</p>
      <p>Then make the room yours. Less café, more rain. Add firelight or a low wind. Up to four layers, each at its own level. Open a dedicated browser tool: <a href="/mix/">Custom Sound Mixer</a> · <a href="/noise-generator/">Noise Lab</a> · <a href="/focus-timer/">Focus Timer</a>.</p>
      <p>Inside Hushfield. No account walls, no third-party ads, and your saved mixes and listening history stay on your device. Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>
      <p>Explore by mood &amp; tools. Step straight into a room built for tonight, or open a browser tool with no account needed. ${[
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
      ]
        .map((l) => `<a href="${l.href}">${l.label}</a>`)
        .join(" · ")}</p>`
  });

  const content = `<main>${scene}${about}</main>`;

  return renderLayout({
    title: "Hushfield · Ad-Free Ambient Sound App for Sleep & Focus",
    description: SITE.description,
    path: "/",
    overlayHeader: true,
    hasPlayer: true,
    jsonLd,
    extraStyles: ["/styles/pages/home.css"],
    extraScripts: ["/scripts/home.js"],
    content
  });
}
