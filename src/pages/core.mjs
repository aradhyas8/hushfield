import fs from "node:fs";
import path from "node:path";
import { SITE } from "../data/site.mjs";
import { PLACES, SOUNDS } from "../data/catalog.mjs";
import { SCHEDULE, TONIGHT_HOURS, SHIFTS, HOUR_PLACE_ID, HOUR_ORDER, HOUR_MINUTES } from "../data/running-order.mjs";
import { escapeHtml, renderLayout } from "../templates/layout.mjs";
import { breadcrumbSchema, graphSchema } from "../templates/schema.mjs";
import { renderGetBand, renderLinkRow, renderStoreButtons } from "../templates/components.mjs";

function extractMain(relPath) {
  const raw = fs.readFileSync(path.resolve(relPath), "utf8");
  const match = raw.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (!match) throw new Error(`Could not extract <main> from ${relPath}`);
  return match[1].replace(/href="\.\.\//g, 'href="/');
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

  // Concept B "The Running Order": on-now place set to the visitor's clock.
  // Server renders the full schedule (crawlable, no-JS links to every Place);
  // running-order.js personalises hero/try to the local hour and wires playback.
  const byId = Object.fromEntries(PLACES.map((p) => [p.id, p]));
  for (const [, id] of SCHEDULE) if (!byId[id]) throw new Error(`Running order references unknown place: ${id}`);
  const defaultPlace = byId[HOUR_PLACE_ID];
  const fmtH = (h) => `${String(h).padStart(2, "0")}:00`;
  const sorted = [...SCHEDULE].sort((a, b) => a[0] - b[0]);
  const hourShifts = HOUR_ORDER.map((sid) => SHIFTS[HOUR_PLACE_ID].find((s) => s.id === sid)).filter(Boolean);

  const layerRowsSSR = defaultPlace.layers
    .map(([id, vol]) => {
      const pct = Math.round(vol * 100);
      return `<div class="ro-layer" data-ro-layer="${escapeHtml(id)}">
        <a class="ro-layer__name" href="/sounds/${escapeHtml(id)}/">${escapeHtml(SOUNDS[id]?.name || id)}</a>
        <input class="ro-range" type="range" min="0" max="100" value="${pct}" disabled style="--v:${pct}%" aria-label="${escapeHtml(SOUNDS[id]?.name || id)} level">
        <span class="ro-layer__val" data-ro-val aria-hidden="true">${pct}%</span>
      </div>`;
    })
    .join("");

  const content = `<main class="page ro">
    <section class="hero ro-hero" aria-labelledby="ro-now-h">
      <div class="ro-hero__art" data-ro-hero-art style="background-image:url(/assets/places/${defaultPlace.id}.webp)"></div>
      <div class="ro-hero__inner">
        <p class="ro-hero__clock num" aria-hidden="true"><span data-ro-clock>16:00</span></p>
        <h1 id="ro-now-h" class="ro-hero__title"><span data-ro-now-name>${escapeHtml(defaultPlace.name)}</span> <span class="ro-hero__ison">is on.</span></h1>
        <p class="ro-hero__lede">Hushfield keeps a running order of ambient places for sleep, focus, and quiet, set to your clock. This is the one for now — an ad-free app for iPhone and Android, with 30 minutes of listening a day here in the browser.</p>
        <div class="ro-tunerow">
          <button class="ro-tune" type="button" data-ro-tune aria-label="Play ${escapeHtml(defaultPlace.name)}">
            <svg class="ro-tune__play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
            <svg class="ro-tune__pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
          </button>
          <p class="ro-status" data-ro-status role="status">Sound starts quietly.</p>
          <button class="ro-textbtn" type="button" data-ro-follow aria-pressed="false">Let the sound follow as you scroll</button>
        </div>
        <p class="ro-capline" data-ro-capline hidden>Today’s listening here has ended. <a href="#get">Keep listening in the app</a> — listening here returns tomorrow.</p>
        <div class="ro-hero__stores">
          ${renderStoreButtons("hero")}
        </div>
      </div>
    </section>

    <section class="ro-section" id="order" aria-labelledby="ro-order-h">
      <div class="ro-head ro-rv">
        <h2 id="ro-order-h">The running order</h2>
        <p>Set to your clock: a place for every two hours, day and night. Choose one to step inside, or tune in above and let the sound follow as you scroll.</p>
      </div>
      <div class="ro-schedule">
        <ol class="ro-slots">
          ${sorted
            .map(([hour, id]) => {
              const p = byId[id];
              return `<li><a class="ro-slot" href="/places/${p.id}/" data-ro-slot="${p.id}" data-ro-hour="${hour}">
            <span class="ro-slot__time num">${fmtH(hour)}</span>
            <span class="ro-slot__body"><span class="ro-slot__name">${escapeHtml(p.name)}</span><span class="ro-slot__short">${escapeHtml(p.short)}</span></span>
            <span class="ro-slot__now" data-ro-now-tag hidden>on now</span>
          </a></li>`;
            })
            .join("")}
        </ol>
        <div class="ro-art" data-ro-artwrap aria-hidden="true">
          <div class="ro-art__frame">
            ${sorted.map(([, id]) => `<img data-ro-art="${id}" src="/assets/places/${id}.webp" alt="" loading="lazy" decoding="async">`).join("")}
          </div>
          <p class="ro-art__cap"><b data-ro-art-name>${escapeHtml(defaultPlace.name)}</b><span class="num" data-ro-art-meta>${fmtH(16)} · ${escapeHtml(defaultPlace.duration)}</span></p>
        </div>
      </div>
    </section>

    <section class="ro-section" id="try" aria-labelledby="ro-try-h">
      <h2 id="ro-try-h" class="ro-rv">Same place.<br>Try a change.</h2>
      <p class="ro-lede ro-rv">Shifts move the sounds already in <span data-ro-now-name>${escapeHtml(defaultPlace.name)}</span>, or let one more in. It is still the place you tuned in to.</p>
      <div class="ro-rv">
        <script type="application/json" data-ro-shifts-data>${JSON.stringify(SHIFTS).replace(/</g, "\\u003c")}</script>
        <div class="ro-shifts" role="group" aria-label="Shift this place" data-ro-shifts></div>
        <p class="ro-still" data-ro-still aria-live="polite"></p>
        <div class="ro-layers" data-ro-layers>${layerRowsSSR}</div>
        <p class="ro-rv"><a class="ro-playlink" data-ro-now-link href="/places/${defaultPlace.id}/">Step inside <span data-ro-now-name>${escapeHtml(defaultPlace.name)}</span></a></p>
        <noscript><p class="ro-lede">Listening here needs JavaScript. The app does not — <a href="/places/${defaultPlace.id}/">${escapeHtml(defaultPlace.name)}</a> and every other place are one tap away on your phone.</p></noscript>
      </div>
    </section>

    <section class="ro-section" id="tonight" aria-labelledby="ro-tonight-h">
      <h2 id="ro-tonight-h" class="ro-rv">Tonight, from six.</h2>
      <div class="ro-tonight ro-rv">
        ${TONIGHT_HOURS.map((hour) => {
          const id = SCHEDULE.find(([h]) => h === hour)[1];
          const p = byId[id];
          return `<a class="ro-tstep" href="/places/${p.id}/" data-ro-tonight="${p.id}">
            <span class="ro-tstep__time num">${fmtH(hour)}</span>
            <span class="ro-tstep__now" data-ro-tonight-tag hidden>on now</span>
            <span class="ro-tstep__name">${escapeHtml(p.name)}</span>
          </a>`;
        }).join("")}
      </div>
      <p class="ro-tonight__end ro-rv">First light.</p>
    </section>

    <section class="ro-section" id="hour" aria-labelledby="ro-hour-h">
      <h2 id="ro-hour-h" class="ro-rv">In the app, places drift a little while you listen. An hour at ${escapeHtml(defaultPlace.name)} might go like this.</h2>
      <div class="ro-hourline ro-rv">
        <div class="ro-hourstep">
          <span class="ro-hourstep__min num">0 min</span>
          <p class="ro-hourstep__what">${escapeHtml(defaultPlace.name)}</p>
          <p class="ro-hourstep__note">As it is. ${escapeHtml(defaultPlace.short)}.</p>
        </div>
        ${hourShifts
          .map((s, i) => `<div class="ro-hourstep">
            <span class="ro-hourstep__min num">${HOUR_MINUTES[i]} min</span>
            <p class="ro-hourstep__what">${escapeHtml(s.label)}</p>
            <p class="ro-hourstep__note">${escapeHtml(defaultPlace.name.split(",")[0])} takes over.</p>
          </div>`)
          .join("")}
      </div>
      <p class="ro-rv"><button class="ro-playlink" type="button" data-ro-play-place="${defaultPlace.id}">Tune in to ${escapeHtml(defaultPlace.name)}</button></p>
    </section>

    <section class="ro-section ro-app" id="get" aria-labelledby="ro-app-h">
      <div class="ro-app__grid">
        <div class="ro-rv">
          <h2 id="ro-app-h">The browser plays half an hour a day.<br>The app plays all night.</h2>
          <ul class="ro-applines">
            <li>Screen off, in the background.</li>
            <li>A sleep timer that fades out, from fifteen minutes to two hours.</li>
            <li>Up to four sounds in a place, saved on your device.</li>
            <li>No account. No ads.</li>
          </ul>
          ${renderStoreButtons("app")}
          <div class="ro-explore">${renderLinkRow(
            [
              { href: "/places/", label: "All Places" },
              { href: "/sounds/", label: "All Sounds" },
              { href: "/for/sleep/", label: "For Sleep" },
              { href: "/for/focus/", label: "For Focus" },
              { href: "/for/noise-masking/", label: "Noise Masking" },
              { href: "/focus-timer/", label: "Focus Timer" },
              { href: "/noise-generator/", label: "Noise Lab" },
              { href: "/mix/", label: "Sound Mixer" }
            ],
            "Explore Hushfield"
          )}</div>
        </div>
        <figure class="ro-app__shot ro-rv">
          <img src="/assets/screenshots/corner-table-player.jpeg" alt="Corner Table, Rain Outside playing with the session fade timer in the Hushfield app" width="390" height="844" loading="lazy">
        </figure>
      </div>
    </section>
  </main>`;

  return renderLayout({
    title: "Hushfield · Ad-Free Ambient Sound App for Sleep & Focus",
    description: SITE.description,
    path: "/",
    overlayHeader: true,
    hasPlayer: true,
    jsonLd,
    extraStyles: ["/styles/running-order.css"],
    extraScripts: ["/scripts/running-order.js"],
    content
  });
}

export function buildLegalPages() {
  const pages = [
    {
      path: "/privacy/",
      breadcrumb: "Privacy Policy",
      title: "Privacy Policy · On-Device Data",
      description:
        "Read the Hushfield privacy policy. Learn how listening history, saved mixes, and preferences stay on-device with no account and no third-party ads.",
      source: "privacy/index.html"
    },
    {
      path: "/terms/",
      breadcrumb: "Terms of Use",
      title: "Terms of Use · App & Subscriptions",
      description:
        "Read the Hushfield Terms of Use covering the iOS and Android ambient sound app, optional Pro Access subscriptions, and the hushfield.xyz website.",
      source: "terms/index.html"
    },
    {
      path: "/support/",
      breadcrumb: "Help & Support",
      title: "Help & Support · App & Subscriptions",
      description:
        "Get Hushfield help and support, contact our team, or learn how to manage on-device listening data and optional Pro Access subscriptions on iOS and Android.",
      source: "support/index.html"
    }
  ];

  return pages.map((p) => {
    const inner = extractMain(p.source);
    const legalFooter = p.path === "/support/" ? `<p class="fineprint">${SITE.operator}</p>` : "";
    const legalLinks =
      p.path === "/support/"
        ? renderLinkRow(
            [
              { href: "/places/", label: "Browse Places" },
              { href: "/sounds/", label: "Browse Sounds" },
              { href: "/focus-timer/", label: "Focus Timer" },
              { href: "/noise-generator/", label: "Noise Lab" },
              { href: "/privacy/", label: "Privacy Policy" },
              { href: "/terms/", label: "Terms of Use" }
            ],
            "Helpful Hushfield pages"
          )
        : renderLinkRow(
            [
              { href: "/support/", label: "Help & Support" },
              { href: "/places/", label: "Browse Places" },
              { href: "/focus-timer/", label: "Focus Timer" }
            ],
            "Helpful Hushfield pages"
          );
    const content = `<main class="section"><div class="section__inner"><div class="prose">${inner}${legalFooter}${legalLinks}</div></div></main>${renderGetBand({
      heading: "Somewhere quieter, on your phone.",
      lede: "Step into an ambient place for sleep, focus, or a quieter moment. Ad-free, screen-off playback with no account needed.",
      placement: "legal"
    })}`;
    const jsonLd = graphSchema(
      {
        "@type": "WebPage",
        name: p.title,
        description: p.description,
        url: `${SITE.domain}${p.path}`
      },
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: p.breadcrumb, path: p.path }
      ])
    );
    return {
      path: p.path,
      html: renderLayout({
        title: p.title,
        description: p.description,
        path: p.path,
        jsonLd,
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
      <p>The page you followed doesn't exist or moved. Step back into a Place, explore individual sounds, or try our Noise Lab preview.</p>
      <div class="stores" style="margin-top:1.5rem">
        <a class="btn btn--accent" href="/">Back to Hushfield</a>
        <a class="btn" href="/places/">Browse Places</a>
        <a class="btn" href="/noise-generator/">Preview Noise Lab</a>
      </div>
    </div>
  </main>${renderGetBand({ placement: "404" })}`;

  return renderLayout({
    title: "Page not found",
    description: "Page not found on Hushfield.",
    path: "/404.html",
    bodyAttrs: 'data-is-404="true"',
    noindex: true,
    content
  });
}
