import { SITE } from "../data/site.mjs";
import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { graphSchema } from "../templates/schema.mjs";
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

// Everything before the first " S" is the fall from the headline's full stop; home.js replaces it.
const LINE =
  "M961 400 C961 490 1000 460 1000 640 L1000 700 S1012 860 990 960 S930 1130 938 1290 S972 1480 950 1640 S690 1790 676 1930 S700 2130 720 2300 S650 2560 664 2760 S700 2960 660 3110 S640 3260 650 3420 S706 3660 700 3900 S710 4120 745 4290 S776 4440 770 4600 S820 4860 830 5060 S790 5420 800 5640 S700 5900 690 6080 S800 6330 780 6540 S560 6780 600 6990 S700 7260 706 7440 S716 7560 716 7628";
// Phone: units count from the left screen edge (home.css). Down the right edge past the hero, then along the left edge.
const LINE_M =
  "M482 390 C482 450 602 420 602 560 L602 900 C602 1300 19 1160 19 1560 S22 2200 18 2800 S21 3400 17 4200 S22 5200 18 6100 S21 7000 19 7628";

const CORNER_TABLE = "corner-table-rain-outside";
// Positions in scene units; --s is the name size, smaller the deeper you go.
const FALL = [
  { id: "storm-on-the-roof", y: 1850, x: 740, size: 72 },
  { id: "room-above-a-wet-street", y: 3090, x: 700, size: 66 },
  { id: CORNER_TABLE, y: 4390, size: 58 },
  { id: "below-the-falls", y: 5060, size: 54 },
  { id: "streamside-fire-at-dusk", y: 6210, ym: 6400, x: 850, size: 48 },
  { id: "the-waters-edge", y: 7370, x: 860, size: 42 },
  { id: "under-the-surface", y: 7950, size: 38 }
];
const placeById = Object.fromEntries(PLACES.map((p) => [p.id, p]));

function placeSpot({ id, y, ym, x, size }) {
  const place = placeById[id];
  const mixer =
    id === CORNER_TABLE
      ? renderAct({ icon: "mix", label: "Open the Sound Mixer", href: "/mix/", attrs: 'id="tune-h" data-mixer-link' })
      : "";
  return renderSpot({
    y,
    ym,
    x,
    className: x ? "home-mid" : "home-left",
    html: `<div class="home-place" data-home-place="${id}" style="--s:${size}">
      <h2 class="home-place__name"><a href="/places/${id}/">${escapeHtml(place.name)}</a></h2>
      <p class="quiet">${escapeHtml(place.short)}</p>
      <div class="acts">${renderAct({ icon: "drop", label: "Stay here", attrs: `data-stay="${id}" aria-pressed="false"` })}${mixer}</div>
    </div>`
  });
}

function levelSpot({ soundId, y, ym, x, className, hint = "" }) {
  const [, vol] = placeById[CORNER_TABLE].layers.find(([id]) => id === soundId);
  return renderSpot({
    y,
    ym,
    x,
    className: `home-level ${className}`,
    html: `<div data-home-place="${CORNER_TABLE}">${renderLevel({ soundId, name: SOUNDS[soundId].name, vol })}${hint}</div>`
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

  const elsewhere = PLACES.filter((p) => !FALL.some((f) => f.id === p.id));

  const shots = SITE.screenshots
    .map(
      (s) => `<figure class="home-shot">
        <img src="${s.src}" alt="${escapeHtml(s.alt)}" width="390" height="844" loading="lazy">
        <figcaption>${escapeHtml(s.caption)}</figcaption>
      </figure>`
    )
    .join("");

  // The "hero" class is the hook player-ui.js uses to show the dock once this block has left the screen.
  const hero = renderSpot({
    y: 232,
    side: "c",
    className: "hero home-hero",
    html: `<h1 class="home-h1">Choose a place,<br>not a sound<span id="home-dot">.</span></h1>
      <p class="quiet home-hero__line">Ambient sound for iPhone and Android.</p>
      <div class="home-hero__play">${renderPlay({ label: "Start listening", attrs: "data-home-follow" })}</div>
      ${renderActs([
        { label: "Sleep", attrs: 'data-intent="sleep"' },
        { label: "Focus", attrs: 'data-intent="focus"' },
        { label: "Relax", attrs: 'data-intent="relax"' },
        { label: "Mask noise", attrs: 'data-intent="mask"' },
        { label: "Surprise me", attrs: 'data-intent=""' }
      ])}
      <div class="home-stores">${renderActs([
        { icon: "apple", label: "iPhone", href: SITE.links.appStore, attrs: 'data-link="appStore" data-placement="hero" target="_blank" rel="noopener"' },
        { icon: "googlePlay", label: "Android", href: SITE.links.googlePlay, attrs: 'data-link="googlePlay" data-placement="hero" target="_blank" rel="noopener"' }
      ])}</div>
      <p class="home-picked" data-picked aria-live="polite"></p>`
  });

  const places = Object.fromEntries(FALL.map((f) => [f.id, placeSpot(f)]));

  const levels = [
    levelSpot({ soundId: "air-conditioner", y: 3530, ym: 3440, x: 1130, className: "home-level--ac" }),
    levelSpot({
      soundId: "city-rain-night",
      y: 3700,
      x: 96,
      className: "home-left",
      hint: '<p class="home-hint">Drag a sound closer.</p>'
    }),
    levelSpot({ soundId: "coffee-shop-murmur", y: 4066, x: 850, className: "home-mid" })
  ];

  const elsewhereSpot = renderSpot({
    y: 8190,
    ym: 8230,
    side: "c",
    className: "home-elsewhere",
    html: `<h2 class="label">Elsewhere tonight</h2>
      <div class="home-elsewhere__names">${elsewhere
        .map((p) => `<a class="names__name" href="/places/${p.id}/">${escapeHtml(p.name)}</a>`)
        .join("")}</div>`
  });

  const bed = renderSpot({
    y: 8560,
    ym: 8700,
    side: "c",
    className: "home-bed",
    html: renderBed({ heading: "Take it to bed.", placement: "get" })
  });

  const scene = renderScene({
    id: "home",
    line: LINE,
    lineM: LINE_M,
    rain: true,
    ripples: true,
    children: [
      hero,
      places["storm-on-the-roof"],
      places["room-above-a-wet-street"],
      ...levels,
      places[CORNER_TABLE],
      places["below-the-falls"],
      places["streamside-fire-at-dusk"],
      places["the-waters-edge"],
      places["under-the-surface"],
      elsewhereSpot,
      bed
    ].join("\n")
  });

  const app = `<section class="home-app" aria-label="Hushfield on your phone">
    <p>Keep listening ad-free on iPhone or Android with your screen off, offline downloads, and a sleep timer that fades out gently.</p>
    <div class="home-shots">${shots}</div>
  </section>`;

  const about = renderAbout({
    heading: "Ambient soundscapes for sleep, focus, and quiet.",
    html: `<p data-greet="auto">Still awake?</p>
      <p>Let’s quiet things down. Hushfield is an ad-free ambient sound app for iOS and Android with places you can step into for sleep, focus, or a quieter moment. 30 min daily web listening · No account, no third-party ads. Press play, or choose a place.</p>
      <p>Tell it how you want to feel. No browsing needed. Say what tonight is for and Hushfield takes you somewhere that fits. Sleep: drift into restful, undisturbed quiet. Focus: clear soundscapes for deep concentration. Relax: calm your mind and gently unwind. Mask Noise: shelter from background distractions. Surprise Me: let Hushfield pick a serene escape.</p>
      <p>Each place is a few real recordings layered into a room. Tap one to step inside, or browse all <a href="/places/">Places</a> and <a href="/sounds/">sound layers</a>.</p>
      <p>Then make the room yours. Less café, more rain. Add firelight or a low wind. Up to four layers, each at its own level. Open a dedicated browser tool: <a href="/mix/">Custom Sound Mixer</a> · <a href="/noise-generator/">Noise Lab</a> · <a href="/focus-timer/">Focus Timer</a>.</p>
      <p>Inside Hushfield. No account walls, no third-party ads, and your saved mixes and listening history stay on your device. <a href="/privacy/">Privacy policy</a></p>
      <p>Explore by mood &amp; tools. Step straight into a room built for tonight, or open a browser tool with no account needed.</p>
      <p class="home-links">${[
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
        .join("")}</p>`
  });

  const content = `<main>${scene}${app}${about}</main>`;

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
