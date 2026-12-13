# Hushfield Web Design

<!-- impeccable:design-schema 1 -->

## Visual World

**THESIS:** A nocturnal listening room where the real Hushfield sound library emerges from quiet darkness, not a generic SaaS dashboard.
**OWN-WORLD:** Deep mineral green-black fields, warm cream type, muted brass and teal lines, and soft amber pools of light; editorial serif display paired with a precise sans-serif.
**STORY:** Visitors understand that Hushfield is a mobile ambient sound app, preview the real Places and Sounds in the browser, then choose a store.
**FIRST VIEWPORT:** A blurred Place photograph sits behind a large serif promise and store actions on the left, with the play dial and the current Place name on the right. The header is a quiet wordmark, four section links, an Explore menu and one cream "Get the app" control.
**FORM:** An editorial listening catalogue. Places are large landscape cards, Sounds are compact thumb rows, and every product page opens the same four-layer preview before the store band.

## Tokens

All tokens live in [`src/styles/tokens.css`](src/styles/tokens.css) and are the single source of
truth. Build output copies `src/styles`; the root-level `tokens.css`, `styles.css`, `home.css` and
`marketing.css` are legacy files and are not part of the current build. Add a token first, then
reference it.

- Background, raised surfaces, rules and ink are OKLCH values in `tokens.css`; do not inline a
  new colour in a component.
- Display type: self-hosted **Hushfield Serif** (`assets/fonts/hushfield-serif.woff2`). UI type:
  **Geist** (400/500/600) with a system sans fallback. Two families, no third.
- Type scale: `--text-2xs` 11px, `--text-xs` 12px, `--text-sm` 14px, `--text-base` 16px,
  `--text-md` 17px, `--text-lg` 20–24px, `--text-xl` 24–36px, `--text-display` 38–58px.
  Display type is roman; tracking is `-0.025em`. Body measure is 34rem; legal prose uses the
  same measure.
- Spacing is a 4pt scale (`--space-2xs` … `--space-3xl`). Sections use `--section-space`
  (56–88px). Page width is `--max-width: 76rem`, gutter `clamp(1rem, 4vw, 3.5rem)`.
- Borders are warm, low-contrast hairlines. Content surfaces are flat; shadows are reserved for
  floating chrome (nav panel, mini player, dialog), never for cards.
- Cards use `--radius-card: 14px`; panels use `--radius-md: 18px`. The play dial and the focused
  start/play actions are the only true accent-orange elements. Selection states (filters, noise
  profiles, room pills) use teal.

## Layout

- Header, hero, section content and footer share one 76rem frame and the same inner gutter, so
  text edges line up across page types.
- Section heads at desktop are two columns: eyebrow and heading left, lede right, baseline
  aligned. Section heads that contain an H1 stay stacked.
- Places use a 4-column grid at ≥1200px, 3 columns at 1024–1199px, 2 at 640–1023px, 1 below.
  Sounds use 3 columns at desktop (33 tiles fit 11 clean rows), 2 on tablet, 1 on mobile.
  Curated 3–5 item groups centre their final row; a two-card row stays left-aligned.
- Hero mobile order is always breadcrumb → pill or eyebrow → H1 → lede → store actions → dial.
  The home page follows the same order; the dial is never hoisted above the promise.
- Tool pages keep their functional layouts but share the type scale, panel radius, section
  spacing and cream primary nav control. The Focus Timer is an instrument page and keeps its
  centred clock; Noise Lab and the Mixer keep their atmospheric hero art.

## Logo

- The mark is `assets/brand/hushfield-symbol.svg` — the white *h* on dark mineral. It is used
  as-is; do not recolour, redraw, or restack it.
- Web tiles round the square so the mark reads as an app icon in browser chrome.
- Header and footer pair the mark with the wordmark set in Hushfield Serif.
- The same mark is the favicon and drives the legal/support pages' `.brand-logo-mark`.

## Motion

- Motion is limited to: the hero's staggered load reveal, the mini player's slide, the play
  dial's progress ring, a 120 ms play/pause glyph crossfade, and press/hover feedback on controls.
- State changes that move neighbouring content — filter results, mixer layers, the intent
  confirmation, session completion — bridge the gap in 220 ms; moves over ~400 px stay instant.
- Content reveals never re-run on scroll. All of it collapses under `prefers-reduced-motion`.
- Headings are always roman. Emphasis is carried by scale, the brass accent or a hairline,
  never by italics or gradient text.

## Copy rules

Every number and product name on the page is taken from the real app or catalogue — the four
intents, the four-layer mix ceiling, the 62/38/26/72 % slider values, and the named atmospheres.
**Do not add a metric the app does not show, and do not state a total atmosphere count — the
library grows over time.** If a proof slot has no real number, cut the slot.

## Verified viewports

Run `node scripts/build.mjs`, serve `dist/`, then check 320 / 375 / 414 / 768 / 1024 / 1200 / 1440
px for horizontal overflow, clipped text, two-line clickable text and sub-44px hit targets.
`node tests/site.test.mjs` and `node --test tests/` cover link integrity and build output.

## Editorial system (from the approved landing, Concept B)

The landing (`/`, PR #23) is the visual reference for every route. Its generic parts live in
[`src/styles/editorial.css`](src/styles/editorial.css) and
[`src/scripts/editorial.js`](src/scripts/editorial.js), both loaded on every page by `renderLayout`.
Templates compose these classes; they do not copy them into page CSS.

| Class | Use |
| --- | --- |
| `.ed-hero` (+ `__art`, `__inner`, `__title`, `__lede`, `--short`, `--bare`) | Full-bleed place art, type anchored bottom-left. `--short` for directories, guides and tools; `--bare` for text-only heads (legal, 404). Add `.hero` too only where `player-ui.js` must drive blur-to-sharp. |
| `.ed-section`, `.ed-head`, `.ed-lede` | 86rem frame, vertical rhythm, serif H2, two-column head with lede. |
| `.ed-index` / `.ed-row` (+ `__lead`, `__name`, `__meta`, `__tag`, `.is-active`) | Typographic lists instead of card grids. `.ed-index--plain` drops the lead column. |
| `.ed-figure`, `.ed-sticky` | Unframed art with caption; `data-ed-swap` + `.is-cur` crossfades stacked images. |
| `.ed-split`, `.ed-steps`, `.ed-lines`, `.ed-quiet` | Two-column composition, numbered steps, plain benefit lines, quiet text-link rows. |
| `.ed-tune`, `.ed-status`, `.ed-textbtn`, `.ed-link`, `.ed-range` | Accent play button with listening ring, polite status line, underline-on-hover text control, accent-underlined link, refined slider (`--v` fill kept in sync by `editorial.js`). |
| `.ed-prose` | Long-form copy: guides, comparisons, legal. |
| `.ed-rv` | One-shot reveal. Visible without JS; never re-runs; off under reduced motion. Call `HushEditorial.observe()` after inserting rows client-side. |
| `renderGetBand()` | Shared editorial app band (`#get`); same arguments, store links, QR handoff and analytics placements. |

Rules carried over: no divider lines, no cards, no pills or badges, no glass, no gradients beyond a
hero legibility scrim. One accent (`--color-accent-hi`) marks live state and the primary action.
Screenshots: `node scripts/screenshot.mjs http://127.0.0.1:<port>/ <outDir> <route>...` writes
desktop (1440) and mobile (390 @2x) full-page PNGs and exits 2 on horizontal overflow
(in Git Bash prefix `MSYS_NO_PATHCONV=1`).
