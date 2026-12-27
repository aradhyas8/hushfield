import { SITE } from "../data/site.mjs";
import { renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderAbout, renderBed, renderPlay, renderScene } from "../templates/scene.mjs";
import { FIRST_VIEW_MARK, renderFall, renderRoomMix, soundLayer } from "./quiet-view.mjs";

const NOISES = [
  {
    id: "synth:white",
    name: "White Noise",
    desc: "Even full-spectrum masking for sharp voices or sudden household sounds."
  },
  {
    id: "synth:pink",
    name: "Pink Noise",
    desc: "Balanced natural spectrum, warmer than white noise, lighter than brown."
  },
  {
    id: "synth:brown",
    name: "Brown Noise",
    desc: "Deep, low-frequency rumble. Ideal for softening traffic and neighbor thuds."
  }
];
const FIRST_NOISE = "synth:brown";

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

const renderNoise = ({ id, name, desc }) => {
  const active = id === FIRST_NOISE;
  return `<button class="noise${active ? " is-active" : ""}" type="button" data-noise-color="${id}" aria-pressed="${active}"><span class="noise__name">${name}</span><span class="noise__desc">${desc}</span></button>`;
};

function buildNoiseGeneratorPage() {
  const content = `<main data-noise-lab>
    ${renderScene({
      id: "noise",
      line: "M520 130 C536 230 506 320 504 400 S420 500 384 560 S330 620 420 654 S560 672 616 678",
      children: `${FIRST_VIEW_MARK}
      <div class="noiselab">
        <h1 class="noiselab__h">Brown, Pink &amp; White Noise Generator</h1>
        <div class="noiselab__noises" role="group" aria-label="Noise profile">${NOISES.map(renderNoise).join("")}</div>
        <div class="noiselab__play">${renderFall("scene__line--m")}${renderPlay({ label: "Play", attrs: "data-lab-play" })}</div>
        <p class="noiselab__status" data-lab-status>Ready · 30 min today</p>
        <div class="tone">
          <label for="tone-input">Warmth<span class="sr"> (Low-pass filter)</span></label><span data-tone-val>Open</span>
          <input id="tone-input" type="range" min="0" max="100" value="100" step="1" style="--v:100%" data-tone-slider>
        </div>
      </div>`
    })}

    ${renderRoomMix({
      heading: "Preview real recordings on top",
      lede: "Blend up to three stems, like Rain on the Window or Soft Wind, in this demo.",
      placeName: "Noise Lab",
      layers: [[FIRST_NOISE, 0.6]],
      sounds: [...NOISES.map(({ id, name }) => ({ id, name, noAdd: true })), ...RECORDINGS.map(soundLayer)],
      label: "Add a layer"
    })}

    ${renderBed({ heading: "Mask noise all night, screen off.", placement: "noise_lab_bottom" })}

    ${renderAbout({
      heading: "Brown, Pink & White Noise Generator",
      html: `<p>An interactive 30-minute daily ad-free browser generator for brown, pink, and white noise. Blend with rain, wind, or firelight stems, or play screen-off on iOS and Android.</p>
        <p class="about__links">${[
          { href: "/sounds/pink-noise/", label: "Pink Noise" },
          { href: "/sounds/white-noise/", label: "White Noise" },
          { href: "/sounds/deep-brown-noise/", label: "Deep Brown Noise" },
          { href: "/for/sleep/", label: "Sleep" },
          { href: "/for/focus/", label: "Focus" }
        ]
          .map((l) => `<a href="${l.href}">${l.label}</a>`)
          .join("")}</p>`
    })}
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
      bodyAttrs: 'data-preview-key="hushfield.noise_lab" data-preview-limit="1800"',
      extraStyles: ["/styles/pages/quiet.css", "/styles/pages/noise-lab.css"],
      extraScripts: ["/scripts/noise-lab.js", "/scripts/room-mix.js"],
      jsonLd,
      content
    })
  };
}

export function buildNoiseLabPages() {
  return [buildNoiseGeneratorPage()];
}
