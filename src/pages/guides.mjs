import { PLACES, SOUNDS, INTENTS } from "../data/catalog.mjs";
import { USE_CASES, COMPARISONS } from "../data/acquisition.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import {
  renderBreadcrumbs,
  renderGetBand,
  renderLinkRow,
  renderMixerSheet,
  renderPlayDial,
  renderStoreButtons
} from "../templates/components.mjs";

import { INTENT_USE_CASE, COMPLEMENTARY_SOUNDS, renderSoundCard, renderPlaceCard, renderFilterScript } from "./shared.mjs";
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

    const faqs = uc.faqs
      .map(
        (f) => `<details class="faq-item">
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>`
      )
      .join("");

    const otherUses = USE_CASES.filter((o) => o.id !== uc.id)
      .map(
        (o) => `<article class="card">
        <div class="card__body">
          <span class="eyebrow">Use case</span>
          <h3><a class="card__link" href="/for/${o.slug}/">${escapeHtml(o.title)}</a></h3>
          <p>${escapeHtml(o.cardSummary || o.metaDesc)}</p>
        </div>
      </article>`
      )
      .join("");

    const content = `<main>
      <section class="hero hero--compact" aria-labelledby="uc-h">
        <div class="hero__art" style="background-image:url(/assets/places/${defaultP.id}.webp)"></div>
        <div class="hero__inner">
          <div>
            ${renderBreadcrumbs([
              { label: "Home", href: "/" },
              { label: uc.title }
            ])}
            <h1 id="uc-h">${escapeHtml(uc.h1)}</h1>
            <p class="hero__lede">${escapeHtml(uc.intro)}</p>
            <div class="hero__ctas">${renderStoreButtons(`for_${uc.slug}`)}</div>
          </div>
          ${renderPlayDial(defaultP.name, `Play ${defaultP.name}`)}
        </div>
      </section>

      <section class="section" aria-labelledby="uc-places-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Recommended rooms</span>
            <h2 id="uc-places-h">${escapeHtml(uc.placesHeading)}</h2>
            <p>${uc.highlights.map(escapeHtml).join(" · ")}</p>
          </div>
          <div class="card-grid card-grid--curated">${matchedPlaces.map((p) => renderPlaceCard(p)).join("")}</div>
        </div>
      </section>

      <section class="section" aria-labelledby="uc-mix-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Interactive preview</span>
            <h2 id="uc-mix-h">${escapeHtml(uc.mixerHeading)}</h2>
          </div>
          ${renderMixerSheet(defaultP.name, defaultP.layers.length, true, { wide: true })}
          ${renderLinkRow(
            [
              { href: `/mix/?p=${defaultP.id}`, label: "Customize in Sound Mixer", btn: true },
              ...(uc.slug === "focus" || uc.slug === "concentration"
                ? [{ href: "/focus-timer/", label: "Open 5 to 30m Focus Timer", btn: true }]
                : [{ href: "/noise-generator/", label: "Open Noise Lab", btn: true }]),
              { href: "/places/", label: "Browse all Places" },
              { href: "/sounds/", label: "Browse all Sounds" }
            ],
            "Interactive tools and catalogs"
          )}
        </div>
      </section>

      <section class="section" aria-labelledby="uc-faq-h">
        <div class="section__inner">
          <div class="section__head"><h2 id="uc-faq-h">Common questions</h2></div>
          <div class="faq-list">${faqs}</div>
        </div>
      </section>

      <section class="section" aria-labelledby="uc-more-h">
        <div class="section__inner">
          <div class="section__head"><h2 id="uc-more-h">Explore other moments</h2></div>
          <div class="card-grid">${otherUses}</div>
        </div>
      </section>

      ${renderGetBand({ mode: uc.mode || "sleep", placement: `for_bottom_${uc.slug}` })}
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
        jsonLd,
        content
      })
    };
  });
}

function buildComparisonPages() {
  return COMPARISONS.map((c) => {
    const defaultP = PLACES.find((p) => p.id === c.defaultPlace) || PLACES[0];
    const tableRows = c.rows
      .map(
        ([feat, them, us]) => `<tr>
          <td><b>${escapeHtml(feat)}</b></td>
          <td>${escapeHtml(them)}</td>
          <td>${escapeHtml(us)}</td>
        </tr>`
      )
      .join("");

    const otherComps = COMPARISONS.filter((o) => o.slug !== c.slug)
      .map(
        (o) => `<article class="card">
        <div class="card__body">
          <span class="eyebrow">Comparison</span>
          <h3><a class="card__link" href="/compare/${o.slug}/">Hushfield vs ${escapeHtml(o.competitor)}</a></h3>
          <p>${escapeHtml(o.cardSummary || o.metaDesc)}</p>
        </div>
      </article>`
      )
      .join("");

    const featuredPlaces = [
      "apartment-after-midnight",
      "empty-office-rain-outside",
      "corner-table-rain-outside"
    ]
      .map((pid) => PLACES.find((p) => p.id === pid))
      .filter(Boolean)
      .map((p) => renderPlaceCard(p))
      .join("");

    const content = `<main>
      <section class="hero hero--compact" aria-labelledby="comp-h">
        <div class="hero__art" style="background-image:url(/assets/places/${defaultP.id}.webp)"></div>
        <div class="hero__inner">
          <div>
            ${renderBreadcrumbs([
              { label: "Home", href: "/" },
              { label: `vs ${c.competitor}` }
            ])}
            <h1 id="comp-h">${escapeHtml(c.h1)}</h1>
            <p class="hero__lede">${escapeHtml(c.summary)}</p>
            <div class="hero__ctas">${renderStoreButtons(`compare_${c.slug}`)}</div>
          </div>
          ${renderPlayDial(defaultP.name, `Try ${defaultP.name}`)}
        </div>
      </section>

      <section class="section" aria-labelledby="table-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Side by side</span>
            <h2 id="table-h">Hushfield vs ${escapeHtml(c.competitor)}</h2>
          </div>
          <div class="compare-wrap">
            <table class="compare-table">
              <thead>
                <tr><th>Feature</th><th>${escapeHtml(c.competitor)}</th><th>Hushfield</th></tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="section" aria-labelledby="comp-try-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Interactive preview</span>
            <h2 id="comp-try-h">Preview the 4-layer mixer right here</h2>
          </div>
          ${renderMixerSheet(defaultP.name, defaultP.layers.length, true, { wide: true })}
          ${renderLinkRow(
            [
              { href: `/mix/?p=${defaultP.id}`, label: "Customize in Sound Mixer", btn: true },
              { href: "/noise-generator/", label: "Noise Lab" },
              { href: "/focus-timer/", label: "Focus Timer" },
              { href: "/places/", label: "Browse Places" },
              { href: "/sounds/", label: "Browse Sounds" },
              { href: "/for/sleep/", label: "For Sleep" },
              { href: "/for/focus/", label: "For Focus" }
            ],
            "Explore Hushfield tools and rooms"
          )}
        </div>
      </section>

      <section class="section" aria-labelledby="comp-places-h">
        <div class="section__inner">
          <div class="section__head">
            <span class="eyebrow">Listen before you install</span>
            <h2 id="comp-places-h">Featured Places to preview</h2>
          </div>
          <div class="card-grid card-grid--curated">${featuredPlaces}</div>
        </div>
      </section>

      <section class="section" aria-labelledby="comp-more-h">
        <div class="section__inner">
          <div class="section__head"><h2 id="comp-more-h">More comparisons</h2></div>
          <div class="card-grid card-grid--curated">${otherComps}</div>
        </div>
      </section>

      ${renderGetBand({ mode: c.mode || "sleep", placement: `compare_bottom_${c.slug}` })}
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
        jsonLd,
        content
      })
    };
  });
}


export function buildGuidePages() {
  return [...buildUseCasePages(), ...buildComparisonPages()];
}
