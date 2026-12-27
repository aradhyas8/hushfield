import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { renderLayout } from "../templates/layout.mjs";
import { renderScene, renderSpot, renderPlay, renderActs, renderLevel, renderBlend, renderNames, renderBed, renderAbout } from "../templates/scene.mjs";

// Hidden kitchen sink: every shared component once, on the home scene. Built only with HF_KIT=1.
export function buildKitPage() {
  const place = PLACES.find((p) => p.id === "corner-table-rain-outside") || PLACES[0];
  const [l1, l2] = place.layers;
  const level = (layer, thread) =>
    renderLevel({ soundId: layer[0], name: SOUNDS[layer[0]]?.name || layer[0], vol: Math.round(layer[1] * 100), thread });

  const line =
    "M1006 452 C1010 520 1002 610 1000 700 S1012 860 990 960 S930 1130 938 1290 S972 1480 950 1640 S690 1790 676 1930 S700 2130 720 2300 S650 2560 664 2760 S700 2960 660 3110 S640 3260 650 3420 S706 3660 700 3900 S664 4100 684 4290 S742 4440 736 4600 S820 4860 830 5060 S790 5420 800 5640 S700 5900 690 6080 S800 6330 780 6540 S560 6780 600 6990 S700 7260 706 7440 S716 7560 716 7628";
  const lineM =
    "M720 850 C720 950 430 1000 430 1130 S500 1500 480 1900 S560 2600 520 3200 S600 4200 560 5000 S640 6200 600 7000 S680 7628 700 7628";

  const content = `<main>${renderScene({
    id: "home",
    line,
    lineM,
    rain: true,
    ripples: true,
    children: `
    ${renderSpot({
      y: 300, ym: 900, side: "c",
      html: `<h1 style="font:var(--weight-display) var(--text-hero)/var(--leading-display) var(--font-display);letter-spacing:var(--tracking-display);font-optical-sizing:auto;text-wrap:balance">Choose a place,<br>not a sound.</h1><p class="quiet">Ambient sound for iPhone and Android.</p>${renderPlay({ label: "Start listening" })}${renderActs([
        { icon: "moon", label: "Sleep", href: "/for/sleep/" },
        { icon: "compass", label: "Focus", href: "/for/focus/" },
        { icon: "leaf", label: "Relax", href: "/for/relax/" },
        { icon: "shield", label: "Mask noise", href: "/for/noise-masking/" }
      ])}`
    })}
    ${renderSpot({
      y: 1850, ym: 2100, side: "r", x: 96,
      html: renderNames({
        label: "Rain outside",
        lead: { name: "Storm on the Roof", href: "/places/storm-on-the-roof/" },
        names: [
          { name: "Room Above a Wet Street", href: "/places/room-above-a-wet-street/", short: "Rain on the street below" },
          { name: "Corner Table, Rain Outside", href: "/places/corner-table-rain-outside/" },
          { name: "Below the Falls", href: "/places/below-the-falls/" }
        ]
      })
    })}
    ${renderSpot({
      y: 3700, ym: 3600, side: "l", x: 96,
      html: `<p class="quiet">Drag a sound closer.</p>${level(l1)}${level(l2, true)}${renderPlay({ label: "Pull a drop closer", size: "sm" })}`
    })}
    ${renderSpot({
      y: 5200, ym: 5200, side: "l", x: 96,
      html: renderBlend({
        items: [
          { art: "dunes-after-dark", x: 30, href: "/places/dunes-after-dark/", name: "Dunes After Dark", short: "Wind over wet sand" },
          { art: "storm-on-the-roof", x: 60, href: "/places/storm-on-the-roof/", name: "Storm on the Roof" }
        ]
      })
    })}
    ${renderSpot({ y: 8400, ym: 8400, side: "c", html: renderBed({ heading: "Take it to bed.", placement: "kit" }) })}
  `
  })}${renderAbout({
    heading: "About this kit",
    html: `<p>Long quiet copy lives after the picture on plain night. <a href="/places/">Browse places</a> or read the <a href="/privacy/">privacy policy</a>.</p><details><summary>An example question</summary><p>An example answer without borders.</p></details>`
  })}</main>`;

  return {
    path: "/_kit/",
    sitemap: false,
    html: renderLayout({
      title: "Kit",
      description: "Hushfield shared-component kitchen sink.",
      path: "/_kit/",
      noindex: true,
      overlayHeader: true,
      hasPlayer: true,
      content
    })
  };
}
