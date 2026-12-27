import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import {
  renderBreadcrumbs,
  renderGetBand,
  renderLinkRow,
  renderMixerSheet,
  renderPlayDial,
  renderQrHandoff,
  renderStoreButtons
} from "../templates/components.mjs";

function buildNoiseGeneratorPage() {
  const content = `<main data-noise-lab>
    <section class="hero hero--compact hero--tool" aria-labelledby="nl-h">
      <div class="hero__art" style="background-image:url(/assets/places/below-the-falls.webp)"></div>
      <div class="hero__inner">
        <div>
          ${renderBreadcrumbs([{ label: "Home", href: "/" }, { label: "Noise Lab" }])}
          <p class="eyebrow">Noise Lab</p>
          <h1 id="nl-h">Brown, Pink &amp; White Noise Generator</h1>
          <p class="hero__lede">An interactive 30-minute daily ad-free browser generator for brown, pink, and white noise for sleep, focus, and masking background noise. Blend with rain, wind, or firelight stems below, and play screen-off on iOS and Android.</p>
          <div class="hero__ctas">${renderStoreButtons("noise_lab")}</div>
        </div>
        ${renderPlayDial("Synthesized Brown Noise", "Preview Brown Noise")}
      </div>
    </section>

    <section class="section" aria-labelledby="nl-pick-h">
      <div class="section__inner tool-panel">
        <div class="section__head">
          <h2 id="nl-pick-h">Choose a noise profile to preview</h2>
        </div>
        <div class="noise-cards">
          <button class="noise-card is-active" type="button" data-noise-color="synth:brown">
            <b>Brown Noise</b>
            <p style="font-size:var(--text-sm);color:var(--color-ink-2);margin-top:.35rem">Deep, low-frequency rumble. Ideal for softening traffic and neighbor thuds.</p>
          </button>
          <button class="noise-card" type="button" data-noise-color="synth:pink">
            <b>Pink Noise</b>
            <p style="font-size:var(--text-sm);color:var(--color-ink-2);margin-top:.35rem">Balanced natural spectrum, warmer than white noise, lighter than brown.</p>
          </button>
          <button class="noise-card" type="button" data-noise-color="synth:white">
            <b>White Noise</b>
            <p style="font-size:var(--text-sm);color:var(--color-ink-2);margin-top:.35rem">Even full-spectrum masking for sharp voices or sudden household sounds.</p>
          </button>
        </div>

        <div class="ui sheet ui--wide">
          <div class="mixer__head">
            <div>
              <p class="ui__title">Tone &amp; Preview</p>
              <p class="ui__sub">30-minute daily browser allowance · <a href="#get" style="color:var(--color-link)">15m to 2h sleep timer in app →</a></p>
            </div>
            <div class="mixer__actions" style="align-items:center">
              <span class="eyebrow" data-lab-status style="margin:0;letter-spacing:.04em">Ready · 30 min today</span>
              <button class="btn btn--accent" type="button" data-toggle-play data-lab-play aria-pressed="false" style="padding:0 1.1rem">Play</button>
            </div>
          </div>
          <div class="layer" style="grid-template-columns:1fr;margin-top:1rem">
            <div class="layer__top"><b>Warmth (Low-pass filter)</b><span data-tone-val>Open</span></div>
            <input type="range" min="0" max="100" value="100" step="1" style="--v:100%" data-tone-slider aria-label="Tone warmth filter">
          </div>
        </div>
        ${renderLinkRow(
          [
            { href: "/sounds/pink-noise/", label: "Pink Noise" },
            { href: "/sounds/white-noise/", label: "White Noise" },
            { href: "/sounds/deep-brown-noise/", label: "Deep Brown Noise" },
            { href: "/for/sleep/", label: "For Sleep" },
            { href: "/for/focus/", label: "For Focus" },
            { href: "/for/noise-masking/", label: "For Noise Masking" },
            { href: "/for/concentration/", label: "For Studying" }
          ],
          "Explore color noise & mood"
        )}
      </div>
    </section>

    <section class="section" aria-labelledby="nl-mix-h">
      <div class="section__inner tool-panel">
        <div class="section__head">
          <h2 id="nl-mix-h">Preview real recordings on top</h2>
          <p>Blend up to three Hushfield stems, like Rain on the Window or Soft Wind, in this interactive demo, then save mixes on-device in the mobile app.</p>
        </div>
        ${renderMixerSheet("Noise Lab", 1, true).replace('class="ui sheet"', 'class="ui sheet ui--wide"')}
        ${renderLinkRow(
          [
            { href: "/focus-timer/", label: "Focus Timer" },
            { href: "/mix/", label: "Custom Sound Mixer" },
            { href: "/places/", label: "Browse Places" },
            { href: "/sounds/", label: "Browse Sounds" }
          ],
          "Explore more rooms and tools"
        )}
      </div>
    </section>

    ${renderGetBand({
      heading: "Mask noise all night, screen off.",
      lede: "Noise Lab includes 30 minutes of daily browser playback (separate from Places and Sounds) and stops when your phone locks. Keep brown noise and layered rain running ad-free and offline until morning in Hushfield.",
      placement: "noise_lab_bottom"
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
      extraScripts: ["/scripts/noise-lab.js"],
      jsonLd,
      content
    })
  };
}


export function buildNoiseLabPages() {
  return [buildNoiseGeneratorPage()];
}
