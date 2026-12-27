import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { USE_CASES, COMPARISONS } from "../data/acquisition.mjs";
import { SITE } from "../data/site.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderAbout, renderBed, renderBlend, renderNames, renderPlay } from "../templates/scene.mjs";
import { renderQuietView } from "./quiet-view.mjs";

const linkList = (items) =>
  `<ul class="about__links">${items
    .map((i) => `<li><a href="${escapeHtml(i.href)}">${escapeHtml(i.label)}</a>${i.note ? ` — ${escapeHtml(i.note)}` : ""}</li>`)
    .join("")}</ul>`;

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

    const blendPlaces = matchedPlaces.filter((p) => p.id !== defaultP.id).slice(0, 3);
    const blendItems = (blendPlaces.length >= 2 ? blendPlaces : matchedPlaces.slice(0, 3)).map((p) => ({
      art: p.id,
      href: `/places/${p.id}/`,
      name: p.name,
      short: p.short
    }));

    const soundIds = [...new Set(matchedPlaces.flatMap((p) => p.layers.map(([id]) => id)))].filter((id) => SOUNDS[id]);

    const faqs = uc.faqs
      .map(
        (f) => `<details class="faq-item">
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>`
      )
      .join("");

    const toolLink =
      uc.slug === "focus" || uc.slug === "concentration"
        ? { href: "/focus-timer/", label: "Open 5 to 30m Focus Timer" }
        : { href: "/noise-generator/", label: "Open Noise Lab" };

    const content = `<main>
      ${renderQuietView({
        placeId: defaultP.id,
        heading: uc.h1,
        quiet: uc.cardSummary,
        action: renderPlay({ label: "Listen here" })
      })}

      <section class="quiet-blend" aria-labelledby="uc-places-h">
        <h2 id="uc-places-h" class="qv-h2">${escapeHtml(uc.placesHeading)}</h2>
        ${renderBlend({ items: blendItems })}
        <p class="quiet-blend__note">${escapeHtml(uc.highlights.map((h) => h).join(" · "))}</p>
      </section>

      <section class="quiet-sounds" aria-label="Sounds in these rooms">
        <div class="quiet-sounds__inner">
          ${renderNames({
            label: "Sounds in these rooms",
            lead: { name: defaultP.name, href: `/places/${defaultP.id}/` },
            names: soundIds.map((id) => ({ name: SOUNDS[id].name, href: `/sounds/${id}/`, short: SOUNDS[id].short }))
          })}
        </div>
      </section>

      ${renderAbout({
        heading: uc.mixerHeading,
        html: `<p>${escapeHtml(uc.intro)}</p>
          ${linkList([
            { href: `/mix/?p=${defaultP.id}`, label: "Customize in Sound Mixer" },
            toolLink,
            { href: "/places/", label: "Browse all Places" },
            { href: "/sounds/", label: "Browse all Sounds" },
            { href: "/", label: "Hushfield home" }
          ])}
          <h3>${escapeHtml(uc.placesHeading)}</h3>
          ${linkList(matchedPlaces.map((p) => ({ href: `/places/${p.id}/`, label: p.name, note: p.short })))}`
      })}

      ${renderAbout({
        heading: "Common questions",
        html: `${faqs}
          <h3>Explore other moments</h3>
          ${linkList(
            USE_CASES.filter((o) => o.id !== uc.id).map((o) => ({
              href: `/for/${o.slug}/`,
              label: o.title,
              note: o.cardSummary || o.metaDesc
            }))
          )}
          <p>Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>`
      })}

      ${renderBed({ heading: uc.mode === "focus" ? "Keep your focus room running." : "Take it to bed.", placement: `for_bottom_${uc.slug}` })}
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
        extraStyles: ["/styles/pages/quiet.css"],
        jsonLd,
        content
      })
    };
  });
}

function buildComparisonPages() {
  return COMPARISONS.map((c) => {
    const defaultP = PLACES.find((p) => p.id === c.defaultPlace) || PLACES[0];

    const rows = c.rows
      .map(
        ([feat, them, us]) => `<div class="cmp__row">
          <h3>${escapeHtml(feat)}</h3>
          <p><span class="cmp__who">${escapeHtml(c.competitor)}</span>${escapeHtml(them)}</p>
          <p class="cmp__us"><span class="cmp__who">Hushfield</span>${escapeHtml(us)}</p>
        </div>`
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
        action: renderPlay({ label: `Try ${defaultP.name}` })
      })}

      <section class="cmp" aria-labelledby="table-h">
        <div class="cmp__inner">
          <h2 id="table-h" class="qv-h2 cmp__h">Hushfield vs ${escapeHtml(c.competitor)}</h2>
          ${rows}
        </div>
      </section>

      ${renderAbout({
        heading: "Preview the 4-layer mixer right here",
        html: `<p>${escapeHtml(c.summary)}</p>
          <h3>Featured Places to preview</h3>
          ${linkList(featuredPlaces.map((p) => ({ href: `/places/${p.id}/`, label: p.name, note: p.short })))}
          <h3>Explore Hushfield tools and rooms</h3>
          ${linkList([
            { href: `/mix/?p=${defaultP.id}`, label: "Customize in Sound Mixer" },
            { href: "/noise-generator/", label: "Noise Lab" },
            { href: "/focus-timer/", label: "Focus Timer" },
            { href: "/places/", label: "Browse Places" },
            { href: "/sounds/", label: "Browse Sounds" },
            { href: "/for/sleep/", label: "For Sleep" },
            { href: "/for/focus/", label: "For Focus" },
            { href: "/", label: "Hushfield home" }
          ])}`
      })}

      ${renderAbout({
        heading: "More comparisons",
        html: `${linkList(
          COMPARISONS.filter((o) => o.slug !== c.slug).map((o) => ({
            href: `/compare/${o.slug}/`,
            label: `Hushfield vs ${o.competitor}`,
            note: o.cardSummary || o.metaDesc
          }))
        )}
          <p>Your listening history and saved mixes stay on your device. <a href="/privacy/">Privacy policy</a></p>`
      })}

      ${renderBed({ heading: c.mode === "focus" ? "Keep your focus room running." : "Take it to bed.", placement: `compare_bottom_${c.slug}` })}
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
        extraStyles: ["/styles/pages/quiet.css"],
        jsonLd,
        content
      })
    };
  });
}

export function buildGuidePages() {
  return [...buildUseCasePages(), ...buildComparisonPages()];
}
