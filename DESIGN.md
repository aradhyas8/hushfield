# Hushfield Web Design: "Follow the rain"

This file is the contract for every page. If a page needs something that is not here, add it here and to
the shared layer first. Never solve it with a one-off value in a page.

## Idea

Choose a place, not a sound. A page is one unbroken picture you move down through, not a stack of
sections. A single drop falls through it: a hair-thin line with one small bead at its end. Real scenes melt
into each other with torn, soft edges. Words sit directly on the picture.

**Never:** cards, panels, boxes, borders around content, chips, glass, glows or dark halos around letters,
underlined links, gradient text, all-caps labels, decorative numbering. The one filled shape is the play button. **Never** state a total number of places or invent facts.

## Shared layer (one source of truth)

| File | Holds |
|---|---|
| `src/styles/tokens.css` | Every colour, size, weight, space, duration, shadow. No raw hex, px font-size or duration anywhere else |
| `src/styles/base.css` | Reset, page background, focus ring, `.sr` |
| `src/styles/scene.css` | All shared components below |
| `src/templates/icons.mjs` | All icons, 24x24, stroke 1.6, `currentColor` |
| `src/templates/scene.mjs` | Render functions for the shared components |
| `src/templates/layout.mjs` | Document, header, menu, footer, player dock, limit dialog |
| `src/scripts/scene.js` | The falling drop, rain, arrivals, depth; one shared scheduler |
| `src/scripts/levels.js` | Sound volume control, bound to the audio engine |
| `src/data/scenes.mjs` | Generated. Painted scene manifest and art helpers. Do not edit by hand |
| `src/styles/pages/<page>.css` | Only layout that is unique to one page, using tokens |

### Tokens

Scene unit: every position inside a scene is in units of a 1440-unit-wide picture.

```css
--u: max(1px, 100vw / 1440);            /* desktop, tablet */
@media (max-width: 700px) { --u: max(.625px, 100vw / 720); }   /* phone picture is 720 units wide */
```

| Token | Value |
|---|---|
| `--color-night` | `#050c0c` page background, also every scene's end colour |
| `--color-ink` | `#f6eedd` names and headlines |
| `--color-ink-2` | `#d6dbd3` descriptive lines |
| `--color-ink-3` | `#aab5af` quiet copy, footer |
| `--color-gold` | `#efd9ae` category labels and volume numbers only |
| `--color-accent` / `--color-on-accent` | `#cf6c30` / `#170c05`. The play button, its ring, and the small active dot. Nothing else |
| `--color-line` | `rgb(238 244 241 / .82)` line and drop thread |
| `--font-display` | `"Newsreader", Georgia, serif`, self-hosted variable, optical sizing on |
| `--font-body` | `"Figtree", system-ui, sans-serif`, self-hosted variable. Weight 400; 500 only on the play button and inside `<b>` |
| `--weight-display` / `--weight-name` | `300` at 32px and larger / `400` below that |
| `--text-hero` | `clamp(2.9rem, 1.6rem + 5.2vw, 6.5rem)` |
| `--text-lead` | `clamp(2.5rem, 1.8rem + 3vw, 5rem)` one per scene |
| `--text-title` | `clamp(2.1rem, 1.8rem + 1vw, 2.75rem)` closing headings |
| `--text-second` | `clamp(1.3125rem, 1.2rem + .5vw, 1.6875rem)` all other names |
| `--text-body` / `--text-act` | `1.0625rem`–`1.125rem` / `1.0625rem` weight 400 |
| `--text-quiet` / `--text-label` | `1rem` / `1.0625rem` weight 400 gold |
| `--leading-display`, `--tracking-display` | `1.06`, `-0.025em` (`-0.01em` for `--text-second`) |
| `--page-x` | `clamp(1.375rem, 6.6vw, 6rem)` left and right text edge |
| `--head-x` | `clamp(1.375rem, 3.9vw, 3.5rem)` header edge |
| `--play` / `--play-sm` | `4rem` (phone `3.75rem`) / `3.25rem`: height of the play button / the dock button |
| `--text-play` | `1.125rem` weight 500 |
| `--shadow-text` | `0 1px 2px rgb(0 0 0 / .38)`: only sharpens the edge of a letter. Use it once, never stacked |
| `--shade-text` | `rgb(5 12 12 / .58)`: colour of the soft darkening of the picture behind words (`.spot::before`, header) |
| `--level-factor` / `--level-room` | Size of the loudest name (`100px` × factor) / widest a name may get. Pages set the room, never a font size |
| `--ease-out`, `--dur-short`, `--dur-long`, `--dur-scene` | keep current values |

Old token names that legacy pages still use keep working until those pages are migrated. They are then deleted.

### Text levels

1. **Lead**: one large name per scene (`.lead`).
2. **Second**: every other name in that scene, smaller, always visible (`.names`). Never hide names behind an interaction.
3. **Quiet**: one short descriptive line, a gold label, a volume number (`.quiet`, `.label`, `sup`).
4. **Menu**: guides, comparisons, support, legal.
5. **Ending**: after the picture a page ends once and shortly: one heading, one or two sentences (40 words at most), one row
   of links (`.about`). Store links appear once, in `renderBed`. FAQs stay, folded in `<details>`. Long copy lives on `/for/*`.

Headings are balanced (`text-wrap: balance`). Text measure is 34rem at most.

### Components

| Render function | Markup and behaviour |
|---|---|
| `renderScene({ id, line, lineM, drop, rain, ripples, children })` | `<section class="scene" style="--h:…">` with picture slices (`<picture>`, phone source at 700px, first slice eager and `fetchpriority=high`, others lazy, `alt=""`), the drop's path and a static resting drop, then children. Reads size from `SCENES[id]`. `ripples: true` adds landing rings; `rain: true` adds the sky canvas |
| `renderSpot({ y, ym, side: 'l'\|'r'\|'c', x, html, className })` | Absolutely placed text with a soft shade behind it. A spot must fit its text (no fixed `right`), or the shade is off centre. `y` desktop units, `ym` phone units. `x` optional offset in units, otherwise the page edge |
| `renderPlay({ label, attrs, size })` | One orange button that holds the icon and its label. While playing the icon and word change to pause, the button shrinks to fit, and a thin ring breathes around it. Uses the engine's existing `data-toggle-play` contract |
| `renderAct({ icon, label, href, attrs })` | Small stroke icon plus label, link or button. No underline. Hover: icon moves 2px, label to full ink. Minimum 44px touch height |
| `renderActs([...])` | Row of acts, wraps |
| `renderLevel({ soundId, name, vol, short, thread })` | A sound name that is far (small, dim) when quiet and close (large, bright) when loud, always on one line, gold volume number, and a real `<input type="range">` (0 to 100) inside it. `thread: true` hangs it on a line with a dot, and it moves with the hand. Mouse: drag the name or the dot down to bring it closer (louder). Touch: drag sideways. Arrow keys, screen readers: all through the range input. `levels.js` binds it to `Hush.setVolume` |
| `renderBlend({ items, className })` | Two to four place pictures side by side that melt into each other through the torn masks; stacked on phones. Items: `{ art, x, href, name, short }` |
| `renderNames({ label, lead, names })` | Gold category label, lead name, grid of second-level names |
| `renderBed({ heading, placement })` | Closing: heading, iPhone and Android acts (`data-link`, `data-placement` kept), QR hand-off on desktop as a quiet line, small print. Carries `id="get"` |
| `renderAbout({ heading, html })` | The short ending, centred. FAQs are `<details>` without borders. Links: `<p class="about__links">` |

Header: wordmark, Places, Sounds, Noise Lab, Focus Timer, Get the app, Menu. Current page has a small orange
dot. Phone: wordmark, Get the app, Menu. Transparent over every scene.
Menu: full-screen `<dialog>` over a dim dunes picture: Places, Sounds, Sound Mixer, Focus Timer, Noise Lab in
large type; Listen for, Compare, Hushfield as quiet columns; iPhone and Android.
Dock: while audio plays or is paused after playing, bottom right: place name and small orange pause/play.
No box behind it.

## Motion

Motion tokens in `tokens.css` drive every transition: `--dur-press` 90ms, `--dur-answer` 240ms,
`--dur-arrive` 900ms, `--dur-scene` 1600ms, `--dur-breath` 5200ms; curves `--ease-settle`, `--ease-drift`,
`--ease-leave`. Legacy `--dur-micro/short/long` names alias the same values.

- **The drop.** A line 1.5 units wide with a bead of about 7 units at its end. The line follows the path, is
  240 units long at rest and up to 380 while scrolling fast, and fades out upward; the bead gets longer with
  speed. No lens, no glow, no light pool: only a faint dark edge so it reads on bright water. Drawn on one
  small canvas per scene (`scene.js`); the path is a lookup table built once (no `getPointAtLength` per
  frame) and speed is smoothed frame-rate independently.
- **Landing.** At the end of its path the drop fades out and two or three thin rings spread over about 2.3 s.
  Scrolling back up lifts the drop out again. Pass `ripples: true` to `renderScene` to mark the landing
  surface (homepage and sounds have it).
- **Homepage.** The headline's full stop is the drop. At rest (`scrollY <= 8`) the live drop is hidden and
  the full stop stands in; on scrolling the drop lets go from it, hangs on the eye line (56% of the
  viewport) and follows the path. The path falls plumb and drifts sideways only between scenes, never
  across words; on phones it runs down the left edge in the gutter beside the text.
- **Arrival.** Blocks inside `.spot` below the first view fade up from the dark once (14 units of rise,
  900 ms, 70 ms apart) when they cross 78% of the viewport. Text already in the first view or scrolled past
  is never hidden; focus reveals at once. Without JavaScript nothing is hidden. The homepage headline has
  one short rise in transform only, so the largest paint is not delayed.
- **Depth.** While scrolling, words move up to 1.8% of the viewport height faster than the picture (at most
  about 16 px). The painted slices do not move, so seams never open and words stay on their dark pools.
- **Sound is felt.** While audio plays a warm veil rises slowly over the picture (`.scene__veil`,
  5.2 s) and a thin ring around `.play` / `.mini__btn` breathes once every 5.2 s. Press answers at once.
- **Levels.** Dragging follows the pointer exactly (down on mouse, sideways on touch); `--v` is fractional,
  so size and weight move smoothly. Keys and engine changes settle with a short ease. The number lives in
  a fixed 3ch tabular cell and never shifts the layout.
- **Rain.** Only in the sky canvas at the top of the homepage: three depths, time-based, slight wind, DPR
  capped at 2, batched strokes. Stops when off screen, when the tab is hidden, and with reduced motion.
- **Between pages.** Native cross-document View Transitions: a dark slow dissolve (old 240 ms, new 720 ms
  from 170 ms). A clicked place name is named `place-name` and `#place-h` / `.place-hero__name` carries the
  same name, so the name becomes the title. Unsupported browsers just navigate; reduced motion skips it.
- **Menu and dialogs.** `dialog.menu` and `dialog.cap` enter and leave with `@starting-style` and
  `allow-discrete`; the scrim dims, menu links and columns arrive in order (45–220 ms steps). Focus lands
  at once and never waits for motion.
- **Hover.** Only under `@media (hover: hover) and (pointer: fine)`: quiet colour and a 2px icon move. No
  link is ever underlined.
- **Limits.** One shared rAF scheduler in `scene.js`; work is queued only while it moves, and stops off
  screen or when hidden. Only transform, opacity, SVG and canvas move; the play label's width is the one exception.
- **Reduced motion.** Complete and still: no trail, no line, no rain, no parallax, no reveals. The
  drop rests as static SVG at the start of its path (or as the homepage's full stop). Dialogs and page
  transitions fall back to short fades.

## Accessibility and speed

- Contrast: at least 4.5:1 for text under 24px and 3:1 above, measured on the picture. Painted scenes already
  have dark pools behind text positions. If a name moves, the shade behind its spot moves with it. Never a box.
- Every control is a native button, link or input, 44px touch target, visible focus ring (`--color-focus`).
- Reading order in the HTML equals the visual order.
- No layout shift: scenes reserve their height through `--h`.
- No new dependencies. No build step beyond `node scripts/build.mjs`.

## Scene geometry

- `home` 9280 units, `sounds` 5700. Text positions: see the page files.
- Place scenes: hero 0 to 860, then one close-up per sound layer in catalogue order, 880 units each. Hero name sits at
  y 600, layer `k` (from 0) at y 1490 + 880k, alternating sides, starting on the hero's side. Dark pools are painted there.
  Hero on the right: Storm on the Roof, Room Above a Wet Street, Fireside, The Water's Edge. All others left.
- Repaint: `python scripts/scenes/paint.py <folder with 3840x4800 art> [scene ids]`. Needs torch, runs on the GPU.
