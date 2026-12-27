# Hushfield Web Design: "Follow the rain"

This file is the contract for every page. If a page needs something that is not here, add it here and to
the shared layer first. Never solve it with a one-off value in a page.

## Idea

Choose a place, not a sound. A page is one unbroken picture you move down through, not a stack of
sections. A white drop on a thin line falls through it and leads the eye. Real scenes melt into each other
with torn, soft edges. Words sit directly on the picture.

**Never:** cards, panels, boxes, borders around content, pills, chips, glass, glows, underlined links,
gradient text, all-caps labels, decorative numbering. **Never** state a total number of places or invent facts.

## Shared layer (one source of truth)

| File | Holds |
|---|---|
| `src/styles/tokens.css` | Every colour, size, weight, space, duration, shadow. No raw hex, px font-size or duration anywhere else |
| `src/styles/base.css` | Reset, page background, focus ring, `.sr` |
| `src/styles/scene.css` | All shared components below |
| `src/templates/icons.mjs` | All icons, 24x24, stroke 1.6, `currentColor` |
| `src/templates/scene.mjs` | Render functions for the shared components |
| `src/templates/layout.mjs` | Document, header, menu, footer, player dock, limit dialog |
| `src/scripts/scene.js` | Falling drop, rain, dock state |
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
| `--color-accent` / `--color-on-accent` | `#cf6c30` / `#170c05`. Play and pause, and the small active dot. Nothing else |
| `--color-line` | `rgb(238 244 241 / .82)` line and drop thread |
| `--font-display` | `"Newsreader", Georgia, serif`, self-hosted variable, optical sizing on |
| `--font-body` | `"Geist", system-ui, sans-serif`, self-hosted variable |
| `--weight-display` / `--weight-name` | `300` at 32px and larger / `400` below that |
| `--text-hero` | `clamp(2.9rem, 1.6rem + 5.2vw, 6.5rem)` |
| `--text-lead` | `clamp(2.5rem, 1.8rem + 3vw, 5rem)` one per scene |
| `--text-title` | `clamp(2.1rem, 1.8rem + 1vw, 2.75rem)` closing headings |
| `--text-second` | `clamp(1.3125rem, 1.2rem + .5vw, 1.6875rem)` all other names |
| `--text-body` / `--text-act` | `1.0625rem`–`1.125rem` / `1.0625rem` weight 500 |
| `--text-quiet` / `--text-label` | `1rem` / `1.0625rem` weight 500 gold |
| `--leading-display`, `--tracking-display` | `1.06`, `-0.025em` (`-0.01em` for `--text-second`) |
| `--page-x` | `clamp(1.375rem, 6.6vw, 6rem)` left and right text edge |
| `--head-x` | `clamp(1.375rem, 3.9vw, 3.5rem)` header edge |
| `--play` / `--play-sm` | `4.75rem` (phone `4.125rem`) / `3.75rem` |
| `--shadow-text` | `0 0 8px rgb(0 0 0 / .7), 0 0 22px rgb(0 0 0 / .65)` on words over pictures |
| `--ease-out`, `--dur-short`, `--dur-long`, `--dur-scene` | keep current values |

Old token names that legacy pages still use keep working until those pages are migrated. They are then deleted.

### Text levels

1. **Lead**: one large name per scene (`.lead`).
2. **Second**: every other name in that scene, smaller, always visible (`.names`). Never hide names behind an interaction.
3. **Quiet**: one short descriptive line, a gold label, a volume number (`.quiet`, `.label`, `sup`).
4. **Menu**: guides, comparisons, support, legal.
5. **About**: long search copy and FAQs, below the picture on plain night background (`.about`). Kept, never deleted.

Headings are balanced (`text-wrap: balance`). Text measure is 34rem at most.

### Components

| Render function | Markup and behaviour |
|---|---|
| `renderScene({ id, line, lineM, drop, rain, ripples, children })` | `<section class="scene" style="--h:…">` with picture slices (`<picture>`, phone source at 700px, first slice eager and `fetchpriority=high`, others lazy, `alt=""`), the SVG line, then children. Reads size from `SCENES[id]` |
| `renderSpot({ y, ym, side: 'l'\|'r'\|'c', x, html, className })` | Absolutely placed text. `y` desktop units, `ym` phone units. `x` optional offset in units, otherwise the page edge |
| `renderPlay({ label, attrs, size })` | Orange circle button with play and pause icon and a visible text label. Uses the engine's existing `data-toggle-play` contract |
| `renderAct({ icon, label, href, attrs })` | Small stroke icon plus label, link or button. No underline. Hover: icon moves 2px, label to full ink. Minimum 44px touch height |
| `renderActs([...])` | Row of acts, wraps |
| `renderLevel({ soundId, name, vol, short, thread })` | A sound name whose size follows its volume, gold volume number, and a real `<input type="range">` (0 to 100) inside it. Mouse: drag down to bring it closer (louder). Touch: drag sideways. Arrow keys, screen readers: all through the range input. `levels.js` binds it to `Hush.setVolume` |
| `renderBlend({ items, className })` | Two to four place pictures side by side that melt into each other through the torn masks; stacked on phones. Items: `{ art, x, href, name, short }` |
| `renderNames({ label, lead, names })` | Gold category label, lead name, grid of second-level names |
| `renderBed({ heading, placement })` | Closing: heading, iPhone and Android acts (`data-link`, `data-placement` kept), QR hand-off on desktop as a quiet line, small print. Carries `id="get"` |
| `renderAbout({ heading, html })` | Quiet long copy after the picture. FAQs are `<details>` without borders |

Header: wordmark, Places, Sounds, Noise Lab, Focus Timer, Get the app, Menu. Current page has a small orange
dot. Phone: wordmark, Get the app, Menu. Transparent over every scene.
Menu: full-screen `<dialog>` over a dim dunes picture: Places, Sounds, Sound Mixer, Focus Timer, Noise Lab in
large type; Listen for, Compare, Hushfield as quiet columns; iPhone and Android.
Dock: while audio plays or is paused after playing, bottom right: place name and small orange pause/play.
No box behind it.

## Motion

- The line draws and the drop falls with scroll. It never pulls the scroll position.
- Rain is drawn only in the sky at the top of the homepage.
- Pictures blend with opacity only. Nothing else moves by itself.
- `prefers-reduced-motion`: full line shown, drop at its end, no rain, no fades. Without JavaScript the page is
  complete and readable, with the full line.

## Accessibility and speed

- Contrast: at least 4.5:1 for text under 24px and 3:1 above, measured on the picture. Painted scenes already
  have dark pools behind text positions. If a name moves, use the shared text shadow, never a box.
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
