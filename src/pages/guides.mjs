import { PLACES } from "../data/catalog.mjs";
import { USE_CASES, COMPARISONS } from "../data/acquisition.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderAbout, renderAct, renderBed, renderBlend, renderPlay } from "../templates/scene.mjs";
import { renderAppCopy, renderLinks, renderQuietView, renderRoomMix, renderTimeLeft, soundLayer } from "./quiet-view.mjs";

const STYLES = ["/styles/pages/quiet.css"];
const SCRIPTS = ["/scripts/room-mix.js"];
const MORE_SOUNDS = ["fireplace-crackle", "rainy-window", "soft-wind", "subtle-crickets", "forest-stream", "city-rain-night", "coffee-shop-murmur", "soft-brown-noise", "close-ocean-waves", "distant-thunder"];

const bedHeading = (mode) => (mode === "focus" ? "Keep your focus room running." : "Take it to bed.");
const mixerAct = (place) => ({ icon: "mix", label: "Customize in Sound Mixer", href: `/mix/?p=${place.id}` });
const placeAct = (place) => renderAct({ icon: "drop", label: place.name, href: `/places/${place.id}/` });

// Up to four pictures sit in one row; longer lists melt down into a second row.
function renderPlaces(heading, places) {
  const rows = places.length > 4 ? [places.slice(0, 3), places.slice(3)] : [places];
  const blends = rows
    .map((row) => renderBlend({ items: row.map((p) => ({ art: p.id, href: `/places/${p.id}/`, name: p.name, short: p.short })) }))
    .join("");
  return `<section class="quiet-places" aria-labelledby="places-h">
    <h2 id="places-h" class="quiet-h2">${escapeHtml(heading)}</h2>
    ${blends}
  </section>`;
}

function buildUseCasePages() {
  return USE_CASES.map((uc) => {
    const matchedPlaces = PLACES.filter(
      (p) => uc.intents.includes(p.intent) || p.also.some((a) => uc.intents.includes(a))
    ).sort((a, b) => {
      const aPrimary = uc.intents.includes(a.intent) ? 0 : 1;
      const bPrimary = uc.intents.includes(b.intent) ? 0 : 1;
      return aPrimary - bPrimary;
    });
    const defaultP = PLACES.find((p) => p.id === uc.defaultPlace) || matchedPlaces[0] || PLACES[0];

    const soundIds = [...new Set([defaultP, ...matchedPlaces].flatMap((p) => p.layers.map(([id]) => id)))];

    const faqs = uc.faqs
      .map(
        (f) => `<details class="faq-item">
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>`
      )
      .join("");

    const toolAct =
      uc.slug === "focus" || uc.slug === "concentration"
        ? { icon: "clock", label: "Open 5 to 30m Focus Timer", href: "/focus-timer/" }
        : { icon: "drop", label: "Open Noise Lab", href: "/noise-generator/" };

    const content = `<main>
      ${renderQuietView({
        placeId: defaultP.id,
        heading: uc.h1,
        quiet: uc.cardSummary,
        action: `${renderPlay({ label: "Listen here" })}${placeAct(defaultP)}`,
        note: renderTimeLeft(defaultP)
      })}

      ${renderPlaces(uc.placesHeading, matchedPlaces.filter((p) => p.id !== defaultP.id))}

      ${renderRoomMix({
        heading: uc.mixerHeading,
        lede: `${defaultP.short}.`,
        placeName: defaultP.name,
        layers: defaultP.layers,
        sounds: soundIds.map(soundLayer),
        label: "More sounds in these rooms",
        acts: [mixerAct(defaultP), toolAct]
      })}

      ${renderAbout({
        heading: uc.title,
        html: `<p>${escapeHtml(uc.intro)}</p>
          <ul class="about__facts">${uc.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
          ${renderLinks([
            { href: "/places/", label: "Browse all Places" },
            { href: "/sounds/", label: "Browse all Sounds" },
            { href: "/", label: "Hushfield home" }
          ])}`
      })}

      ${renderAbout({ heading: "Common questions", html: `<div class="faq-list">${faqs}</div>` })}

      ${renderAbout({
        heading: "Explore other moments",
        html: renderLinks(
          USE_CASES.filter((o) => o.id !== uc.id).map((o) => ({
            href: `/for/${o.slug}/`,
            label: o.title,
            note: o.cardSummary || o.metaDesc
          }))
        )
      })}

      ${renderAppCopy({ mode: uc.mode })}
      ${renderBed({ heading: bedHeading(uc.mode), placement: `for_bottom_${uc.slug}` })}
    </main>`;

    const jsonLd = graphSchema(
      {
        "@type": "WebPage",
        name: uc.title,
        description: uc.metaDesc,
        url: `${SITE.domain}/for/${uc.slug}/`
      },
      {
        "@type": "FAQPage",
        mainEntity: uc.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a
          }
        }))
      },
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: uc.title, path: `/for/${uc.slug}/` }
      ])
    );

    return {
      path: `/for/${uc.slug}/`,
      html: renderLayout({
        title: uc.title,
        description: uc.metaDesc,
        path: `/for/${uc.slug}/`,
        ogImage: `${SITE.domain}/assets/places/${defaultP.id}.webp`,
        overlayHeader: true,
        hasPlayer: true,
        defaultPlace: defaultP.id,
        bodyAttrs: `data-atmosphere="${escapeHtml(uc.intents[0] || "sleep")}"`,
        extraStyles: STYLES,
        extraScripts: SCRIPTS,
        jsonLd,
        content
      })
    };
  });
}

function buildComparisonPages() {
  return COMPARISONS.map((c) => {
    const defaultP = PLACES.find((p) => p.id === c.defaultPlace) || PLACES[0];

    const layerIds = defaultP.layers.map(([id]) => id);

    const rows = c.rows
      .map(
        ([feature, them, us]) => `<tr role="row">
          <th scope="row" role="rowheader">${escapeHtml(feature)}</th>
          <td role="cell"><span class="cmp__who" aria-hidden="true">${escapeHtml(c.competitor)}</span>${escapeHtml(them)}</td>
          <td role="cell"><span class="cmp__who" aria-hidden="true">Hushfield</span>${escapeHtml(us)}</td>
        </tr>`
      )
      .join("");

    const featuredPlaces = ["apartment-after-midnight", "empty-office-rain-outside", "corner-table-rain-outside"]
      .map((pid) => PLACES.find((p) => p.id === pid))
      .filter(Boolean);

    const content = `<main>
      ${renderQuietView({
        placeId: defaultP.id,
        heading: c.h1,
        quiet: c.summary,
        small: true,
        action: renderPlay({ label: `Try ${defaultP.name}` }),
        note: renderTimeLeft(defaultP)
      })}

      <section class="cmp" aria-labelledby="table-h">
        <h2 id="table-h" class="quiet-h2">Hushfield vs ${escapeHtml(c.competitor)}</h2>
        <table class="cmp__table" role="table" aria-labelledby="table-h">
          <thead role="rowgroup">
            <tr role="row"><th scope="col" role="columnheader">Feature</th><th scope="col" role="columnheader">${escapeHtml(c.competitor)}</th><th scope="col" role="columnheader">Hushfield</th></tr>
          </thead>
          <tbody role="rowgroup">${rows}</tbody>
        </table>
      </section>

      ${renderPlaces("Featured Places to preview", featuredPlaces)}

      ${renderRoomMix({
        heading: "Preview the 4-layer mixer right here",
        placeName: defaultP.name,
        layers: defaultP.layers,
        sounds: [...new Set([...layerIds, ...MORE_SOUNDS])].map(soundLayer),
        label: "Add a layer",
        acts: [mixerAct(defaultP)]
      })}

      ${renderAbout({
        heading: "Explore Hushfield tools and rooms",
        html: renderLinks([
          { href: "/noise-generator/", label: "Noise Lab" },
          { href: "/focus-timer/", label: "Focus Timer" },
          { href: "/places/", label: "Browse Places" },
          { href: "/sounds/", label: "Browse Sounds" },
          { href: "/for/sleep/", label: "For Sleep" },
          { href: "/for/focus/", label: "For Focus" },
          { href: "/", label: "Hushfield home" }
        ])
      })}

      ${renderAbout({
        heading: "More comparisons",
        html: renderLinks(
          COMPARISONS.filter((o) => o.slug !== c.slug).map((o) => ({
            href: `/compare/${o.slug}/`,
            label: `Hushfield vs ${o.competitor}`,
            note: o.cardSummary || o.metaDesc
          }))
        )
      })}

      ${renderAppCopy({ mode: c.mode })}
      ${renderBed({ heading: bedHeading(c.mode), placement: `compare_bottom_${c.slug}` })}
    </main>`;

    const jsonLd = graphSchema(
      {
        "@type": "WebPage",
        name: c.title,
        description: c.metaDesc,
        url: `${SITE.domain}/compare/${c.slug}/`
      },
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: `vs ${c.competitor}`, path: `/compare/${c.slug}/` }
      ])
    );

    return {
      path: `/compare/${c.slug}/`,
      html: renderLayout({
        title: c.title,
        description: c.metaDesc,
        path: `/compare/${c.slug}/`,
        ogImage: `${SITE.domain}/assets/places/${defaultP.id}.webp`,
        overlayHeader: true,
        hasPlayer: true,
        defaultPlace: defaultP.id,
        bodyAttrs: `data-atmosphere="${escapeHtml(c.slug === "noisli-alternative" ? "focus" : defaultP.intent)}"`,
        extraStyles: STYLES,
        extraScripts: SCRIPTS,
        jsonLd,
        content
      })
    };
  });
}

export function buildGuidePages() {
  return [...buildUseCasePages(), ...buildComparisonPages()];
}
