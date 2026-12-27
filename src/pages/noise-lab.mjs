import { SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderAbout, renderActs, renderBed, renderLevel, renderPlay, renderScene, renderSpot } from "../templates/scene.mjs";

const NOISES = [
  {
    id: "synth:white",
    name: "White Noise",
    desc: "Even full-spectrum masking for sharp voices or sudden household sounds.",
    side: "l",
    x: 120,
    y: 300,
    ym: 210
  },
  {
    id: "synth:pink",
    name: "Pink Noise",
    desc: "Balanced natural spectrum, warmer than white noise, lighter than brown.",
    side: "c",
    y: 300,
    ym: 420
  },
  {
    id: "synth:brown",
    name: "Brown Noise",
    desc: "Deep, low-frequency rumble. Ideal for softening traffic and neighbor thuds.",
    side: "r",
    x: 120,
    y: 300,
    ym: 630
  }
];

// Same addable recordings the old mixer sheet offered (player-ui ADDABLE).
const RECORDINGS = [
  "fireplace-crackle",
  "rainy-window",
  "soft-wind",
  "subtle-crickets",
  "forest-stream",
  "city-rain-night",
  "coffee-shop-murmur",
  "soft-brown-noise",
  "close-ocean-waves",
  "distant-thunder"
];

const linkList = (items) =>
  `<ul class="about__links">${items
    .map((i) => `<li><a href="${escapeHtml(i.href)}">${escapeHtml(i.label)}</a>${i.note ? ` — ${escapeHtml(i.note)}` : ""}</li>`)
    .join("")}</ul>`;

function buildNoiseGeneratorPage() {
  const noiseSpots = NOISES.map((n) => {
    const active = n.id === "synth:brown";
    return renderSpot({
      y: n.y,
      ym: n.ym,
      side: n.side,
      x: n.x,
      html: `<button class="nl-noise${active ? " is-active" : ""}" type="button" data-noise-color="${n.id}" aria-pressed="${active}"><span class="nl-noise__name">${escapeHtml(n.name)}</span><span class="nl-noise__desc">${escapeHtml(n.desc)}</span></button>`
    });
  }).join("");

  const toneSpot = renderSpot({
    y: 1060,
    ym: 1010,
    side: "c",
    html: `<div class="nl-tone">
      <div class="nl-tone__top"><label for="nl-tone-input">Warmth (Low-pass filter)</label><span data-tone-val>Open</span></div>
      <input id="nl-tone-input" type="range" min="0" max="100" value="100" step="1" style="--v:100%" data-tone-slider aria-label="Tone warmth filter">
    </div>`
  });

  const soundItems = RECORDINGS.filter((id) => SOUNDS[id])
    .map((id) => {
      const s = SOUNDS[id];
      return `<div class="nl-sound" data-sound-item="${escapeHtml(id)}">
        <button class="nl-sound__name" type="button" data-sound-toggle="${escapeHtml(id)}" aria-pressed="false">${escapeHtml(s.name)}</button>
        <div class="nl-sound__level" data-sound-level="${escapeHtml(id)}" hidden>${renderLevel({ soundId: id, name: s.name, vol: 50 })}</div>
      </div>`;
    })
    .join("");

  const content = `<main data-noise-lab>
    ${renderScene({
      id: "noise",
      line: "M760 0 C750 220 772 420 758 600 C748 740 742 860 744 985",
      lineM: "M390 0 C384 220 398 420 390 600 C384 740 382 840 384 945",
      children: `
      ${noiseSpots}
      ${renderSpot({
        y: 700,
        ym: 730,
        side: "c",
        html: `<h1 id="nl-h" class="nl-h">Brown, Pink &amp; White Noise Generator</h1>`
      })}
      ${renderSpot({
        y: 880,
        ym: 880,
        side: "c",
        html: `${renderPlay({ label: "Play", attrs: "data-lab-play" })}<p class="nl-status quiet" data-lab-status>Ready · 30 min today</p>`
      })}
      ${toneSpot}`
    })}

    <section class="nl-recordings" aria-labelledby="nl-mix-h">
      <h2 id="nl-mix-h" class="nl-recordings__h">Preview real recordings on top</h2>
      <p class="nl-recordings__lede">Blend up to three Hushfield stems, like Rain on the Window or Soft Wind, in this interactive demo, then save mixes on-device in the mobile app.</p>
      <div class="nl-sounds">${soundItems}</div>
      <p class="nl-full" data-full hidden>Four layers maximum. Remove one to add another.</p>
      ${renderActs([
        { icon: "link", label: "Copy preview link", attrs: "data-copy-mix" },
        { icon: "reset", label: "Reset", attrs: "data-reset" }
      ])}
    </section>

    ${renderAbout({
      heading: "Choose a noise profile to preview",
      html: `<p>An interactive 30-minute daily ad-free browser generator for brown, pink, and white noise for sleep, focus, and masking background noise. Blend with rain, wind, or firelight stems below, and play screen-off on iOS and Android.</p>
        <h3>Tone &amp; Preview</h3>
        <p>30-minute daily browser allowance · <a href="#get">15m to 2h sleep timer in app →</a></p>
        <h3>Explore color noise &amp; mood</h3>
        ${linkList([
          { href: "/sounds/pink-noise/", label: "Pink Noise" },
          { href: "/sounds/white-noise/", label: "White Noise" },
          { href: "/sounds/deep-brown-noise/", label: "Deep Brown Noise" },
          { href: "/for/sleep/", label: "For Sleep" },
          { href: "/for/focus/", label: "For Focus" },
          { href: "/for/noise-masking/", label: "For Noise Masking" },
          { href: "/for/concentration/", label: "For Studying" },
          { href: "/", label: "Hushfield home" }
        ])}`
    })}

    ${renderAbout({
      heading: "Explore more rooms and tools",
      html: `<p>Noise Lab includes 30 minutes of daily browser playback (separate from Places and Sounds) and stops when your phone locks. Keep brown noise and layered rain running ad-free and offline until morning in Hushfield.</p>
        ${linkList([
          { href: "/focus-timer/", label: "Focus Timer" },
          { href: "/mix/", label: "Custom Sound Mixer" },
          { href: "/places/", label: "Browse Places" },
          { href: "/sounds/", label: "Browse Sounds" }
        ])}
        <p>Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>`
    })}

    ${renderBed({ heading: "Mask noise all night, screen off.", placement: "noise_lab_bottom" })}
  </main>`;

  const title = "Brown, Pink & White Noise Generator";
  const description =
    "Interactive brown, pink, and white noise generator with a warmth filter, rain layering, and 30 min daily browser playback. Play ad-free or screen-off.";
  const jsonLd = graphSchema(
    {
      "@type": "WebApplication",
      name: title,
      url: `${SITE.domain}/noise-generator/`,
      description,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and Web Audio API",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD"
      }
    },
    breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Noise Lab", path: "/noise-generator/" }
    ])
  );

  return {
    path: "/noise-generator/",
    html: renderLayout({
      title,
      description,
      path: "/noise-generator/",
      overlayHeader: true,
      hasPlayer: true,
      defaultPlace: "below-the-falls",
      bodyAttrs: 'data-preview-key="hushfield.noise_lab" data-preview-limit="1800"',
      extraStyles: ["/styles/pages/noise-lab.css"],
      extraScripts: ["/scripts/noise-lab.js"],
      jsonLd,
      content
    })
  };
}

export function buildNoiseLabPages() {
  return [buildNoiseGeneratorPage()];
}
