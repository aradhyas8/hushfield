# Hushfield Website Inventory & SEO Handoff

> **Document scope:** Factual inventory of the actual built Hushfield static website (`dist/`, **53 HTML files** across **50 indexable sitemap routes** + `/404.html` + `/embed/` + `/embed/focus-timer/`) for Release 2.

---

## 1. Shared Navigation, Page Hierarchy & Chrome

### Build & Discovery Files
- **Generator:** `scripts/build.mjs` builds static HTML into `dist/` from `src/pages/{core,acquisition,tools}.mjs`, `src/templates/{layout,components}.mjs`, `src/data/{site,catalog,acquisition}.mjs`, `src/styles/`, and `src/scripts/`.
- **Sitemap (`dist/sitemap.xml`):** 50 canonical URLs (`https://hushfield.xyz/...`). Excludes `/404.html`, `/embed/`, and `/embed/focus-timer/` (all three carry `<meta name="robots" content="noindex">` and no canonical tag).
- **Robots (`dist/robots.txt`):** `User-agent: *`, `Allow: /`, `Sitemap: https://hushfield.xyz/sitemap.xml`.
- **Canonical pattern:** Every indexable route emits `<link rel="canonical" href="https://hushfield.xyz<path>">` and matching `og:url` (e.g., `/mix/?p=...` canonicalizes to `https://hushfield.xyz/mix/`).

### Shared Header (`<header class="site-head">`)
Rendered by `src/templates/layout.mjs` on all 50 non-embed pages + `/404.html` (`overlayHeader: true` on `/`, `/places/<id>/`, `/sounds/<id>/`, `/for/*`, `/compare/*`, `/noise-generator/`, `/focus-timer/`, `/mix/`):
- **Brand link:** `hushfield` (`/`) with `hushfield-symbol.svg`.
- **Desktop primary nav (`.head-nav`, hidden below `52rem`):**
  - `Places` → `/places/`
  - `Sounds` → `/sounds/`
  - `Noise Lab` → `/noise-generator/`
  - `Focus Timer` → `/focus-timer/`
- **Header actions (`.head-actions`):**
  - `Explore` dropdown (`details.nav-menu`, managed globally by `src/scripts/nav.js`):
    - **Rooms & Sounds:** `Ambient Places` (`/places/`), `Ambient Sounds` (`/sounds/`), `For Sleep` (`/for/sleep/`), `For Focus` (`/for/focus/`), `For Studying` (`/for/concentration/`), `For Relaxation` (`/for/relax/`), `Noise Masking` (`/for/noise-masking/`)
    - **Tools:** `Noise Lab` (`/noise-generator/`), `Focus Timer` (`/focus-timer/`), `Sound Mixer` (`/mix/`)
    - **Compare:** `vs Calm` (`/compare/calm-alternative/`), `vs Noisli` (`/compare/noisli-alternative/`), `vs Portal` (`/compare/portal-alternative/`)
  - `Get the app` (`#get`) pill CTA.

### Shared Footer (`<footer class="site-foot">`)
Rendered on all 49 non-embed pages:
- Brand link (`hushfield` → `/`)
- 9 nav links: `Places` (`/places/`), `Sounds` (`/sounds/`), `Noise Lab` (`/noise-generator/`), `Focus Timer` (`/focus-timer/`), `For Sleep` (`/for/sleep/`), `For Focus` (`/for/focus/`), `Privacy` (`/privacy/`), `Terms` (`/terms/`), `Support` (`/support/`)
- Copyright: `© 2026 Hushfield`

### Global Player Chrome (`hasPlayer: true` pages)
- **Mini-player (`.mini`):** Fixed bottom pill appearing when playing and scrolled past the hero (suppressed when capped), linking to `#tune-h` with play/pause toggle and `--prog` progress bar.
- **Preview-finished dialog (`.cap`):** Modal `<dialog>` triggered at the `30-minute` (`1800s`) daily limit with `preview-end` App Store & Google Play badges, a secondary Focus Timer link, and `"Not now"` dismiss button.

### Page Hierarchy
```text
/ (Homepage)
├── /places/ (Places Directory — 12 starter Places)
│   └── /places/<slug>/ (12 Place pages)
├── /sounds/ (Sounds Directory — 21 sound layers: 19 stems + Pink/White synth profiles)
│   └── /sounds/<slug>/ (21 Sound pages)
├── /for/
│   ├── /for/sleep/
│   ├── /for/focus/
│   ├── /for/concentration/
│   ├── /for/relax/
│   └── /for/noise-masking/
├── /compare/
│   ├── /compare/calm-alternative/
│   ├── /compare/noisli-alternative/
│   └── /compare/portal-alternative/
├── Interactive Tools
│   ├── /focus-timer/ (Free 5–30m Focus Timer & Pomodoro 25/5 studio)
│   ├── /noise-generator/ (Noise Lab)
│   ├── /mix/ (Custom 4-layer Room Preview & Embed Builder)
│   ├── /embed/ (noindex iframe audio player)
│   └── /embed/focus-timer/ (noindex iframe Focus Timer player)
└── Legal & Utility
    ├── /privacy/
    ├── /terms/
    ├── /support/
    └── /404.html (noindex)
```

---

## 2. Complete Functionality of Core Experiences

### Focus Timer (`/focus-timer/`) & Embed (`/embed/focus-timer/`)
- **Purpose:** Standalone distraction-free productivity timer pairing 5–30 minute focus blocks or Pomodoro 25/5 cycles with any Hushfield Place or sound.
- **Engine & State (`src/scripts/hush-engine.js`, `src/scripts/tools.js`):**
  - Enforces `data-focus-session-only="true"` (`FOCUS_DURATIONS = [5, 10, 15, 20, 25, 30]` min, max 30 min). Supports segmented **Single** mode and **Pomodoro 25/5** mode (`.ft-mode-switch`: 25m focus → 5m break cycles with `Skip break` option).
  - Lifecycle: `idle` → `running` (`startFocusSession(minutes)`) → `paused` (`pauseFocusSession()`, freezes `focusRemainingMs`) → `running` (`resumeFocusSession()`) → `completed` (gentle 6s fade-out at `0:00` + chime, revealing `.ft-done` session completion recommendations: `"Start another block"`, next wind-down room link, and `#get` handoff) or `reset` (`endFocusSession()`).
  - **Primary UI:** Circular SVG dial with 60 radial ticks, progress ring, tabular `Hushfield Serif` countdown (`25:00`), status badge, and local end-time readout (`Ends ~...` / `Ends at ...`).
  - **Duration selection:** Horizontal watch-bezel scrubber (`.ft-watch`, supports drag, swipe, wheel, and arrow keys), single-row 6-preset pill rail (`5m`–`30m`), and `−`/`+` steppers (`>= 30rem`).
  - **Sound Environment panel:** 6 quick-switch Place buttons with thumbnails, `<select data-focus-place>` across all 12 Places and 21 Sounds, live 4-layer mixer (`data-layers`, `data-reset`, `data-copy-mix`), collapsible `Add a sound layer` drawer, and collapsible `"Embed this timer"` drawer (`.ft-embed-drawer`) generating a live `<iframe src="https://hushfield.xyz/embed/focus-timer/?..." width="100%" height="220">` snippet.
  - **Embed Player (`/embed/focus-timer/`):** Compact `noindex` iframe card (`.embed-ft`) with room thumbnail, countdown, `Start`/`Pause`, `Audio on`/`Mute` toggle, `Reset`, and `Hushfield ↗` link.
  - **Focus View & Shortcuts:** `Focus view` button (`F` / `Escape`) toggles `body.is-focus-mode`, hiding the mixer panel, `#get` band, and footer; active sessions (`is-focus-running`) dim `.site-head` and `#get`. Keyboard shortcuts: `Space` (Start/Pause/Resume), `R` (Reset), `F` (Focus view).

### Noise Lab (`/noise-generator/`)
- **Purpose:** Browser-based color noise generator with warmth filtering and real-recording layering.
- **Functionality (`src/scripts/tools.js`, `src/scripts/hush-engine.js`):**
  - Real-time Web Audio synthesis for `synth:brown` (Brown Noise), `synth:pink` (Pink Noise), and `synth:white` (White Noise). Switching cards preserves the current `synth:*` layer volume (default `0.6`).
  - **Warmth filter (`[data-tone-slider]`):** `0–100` slider mapped logarithmically to `350–18000 Hz` (`BiquadFilterNode` low-pass) with human-readable labels (`Deep`, `Warm`, `Balanced`, `Open`). Resets to `100` (`18000 Hz`) on `[data-reset]`.
  - **Layering:** Users can blend up to 4 total layers (e.g., adding `Rain on the Window` or `Low Wind`) in the 4-layer mixer below.
  - Subject to a separate `30-minute` (`1800s`) daily browser allowance (`hushfield.noise_lab`) resetting at local midnight.

### Custom Mix (`/mix/`) & Embed (`/embed/`)
- **Purpose:** Shareable 4-layer custom room builder and Notion/blog iframe embedder.
- **Functionality:**
  - Reads/writes URL query parameters `?p=<placeId>&m=<layer1>:<vol>,<layer2>:<vol>...` (`importFromQuery` / `exportMixUrl`). Also resolves `p=sound-<id>` from sound detail pages.
  - Includes a **Starter room preset** `<select data-mix-preset>` (all 12 Places), full 4-layer mixer, **Copy preview link**, **Download room card** (Canvas 2D PNG export), and **Embed this preview** (`<iframe src="https://hushfield.xyz/embed/?..." width="100%" height="120">`).
  - `/embed/` renders a minimal standalone card (`noindex`) with room thumbnail, Play/Pause button, active layer summary, and `Get Hushfield ↗` link to `/`.

### Places (`/places/` & `/places/<slug>/`)
- **Catalog:** 12 curated starter Places (`Sleep`: 2, `Focus`: 2, `Mask`: 1, `Relax`: 7; cross-tagged via `also`).
- **Directory (`/places/`):** Client-side intent filter chips (`All`, `Sleep`, `Focus`, `Relax`, `Mask`) filtering the 4-column card grid.
- **Place Detail (`/places/<slug>/`):** Full-bleed blurred-to-focus room hero with Play Dial, 4-layer interactive mixer (`Copy preview link`, `Reset`, `+` layer chips, up to 4 layers), `Sound layers in this room` cards linking to `/sounds/<id>/`, `Related Places` cards, and contextual `#get` band.

### Sounds (`/sounds/` & `/sounds/<slug>/`)
- **Catalog:** 21 sound layers across 7 categories (`Mechanical & Room`, `Color Noise`, `Rain & Storms`, `Indoor Spaces`, `Water & Coast`, `Fire & Warmth`, `Nature & Night`) — 19 recorded stems plus 2 synthesized Web Audio color noise profiles (`/sounds/pink-noise/` and `/sounds/white-noise/`).
- **Directory (`/sounds/`):** Client-side category filter chips (`All` + 7 categories) filtering the 4-column grid of 21 cards with 40×40 thumbnails/synth icons.
- **Sound Detail (`/sounds/<slug>/`):** Hero with Play Dial (paired with a default Place backdrop), 4-layer `"Build your mix"` mixer, `Places using <Sound>` (or `Where to use Pink/White Noise`) cards, `Related Sounds` cards in the same category, and `#get` band.

---

## 3. Product Limitations & Web-to-Mobile Conversion Strategy

### Web Product Limitations (By Design)
- **30-Minute Daily Allowances (Reset at Local Midnight):**
  - **Shared Places, Sounds & Custom Mix (`hushfield.preview`):** Across `/`, `/places/<id>/`, `/sounds/<id>/`, `/for/*`, `/compare/*`, `/mix/`, and `/embed/`, `hush-engine.js` counts actual playback time in `localStorage` (`1800s` / 30 min per local calendar day, synced across tabs via `storage` events and reset at local midnight).
  - **Noise Lab (`hushfield.noise_lab`):** `/noise-generator/` has a separate `1800s` (30-minute) daily allowance resetting at local midnight.
- **Focus Timer Exception:** `/focus-timer/` and `/embed/focus-timer/` bypass the daily allowance (`data-focus-session-only="true"`) for single `5–30` minute sessions and optional `25/5` Pomodoro cycles (`hushfield.focus_session`), fading audio out gently when the block ends.
- **No Cloud Accounts or Persistent Saves on Web:** Custom mixes live in the browser session or shareable `?p=...&m=...` URLs; mobile browsers pause audio on screen lock.
- **4-Layer Mixer Ceiling:** Maximum 4 simultaneous layers (`MAX_LAYERS = 4`), matching the iOS/Android app.

### Web-to-Mobile Conversion & Analytics
- **Dual Store Badges (`renderStoreButtons`):** Every conversion surface renders Apple App Store (`id6802781534`) and Google Play (`com.inethan18.hushfield`) badges tagged with `data-link` and `data-placement` for PostHog attribution (`src/scripts/analytics.js`).
- **Desktop QR Handoff (`renderQrHandoff`):** Rendered inside `#get` bands (including `.ft-get__card`) on pointer/desktop viewports (`@media (min-width: 52rem) and (hover: hover)`) with an interactive `iPhone` | `Android` QR toggle; hidden on mobile/touch viewports.
- **Analytics Events (`src/scripts/analytics.js`):** `landing_view` (includes `is_404: true` on 404), `store_click` (`store`, `placement`, `place_id`, `had_played`), `audio_play`, `audio_milestone` (`60`, `300`, `900`, `1500` sec with `bucket`: `shared_web` | `noise_lab`), `focus_milestone` (`60`, `300`, `900` sec), `focus_session_completed` (`minutes`, `place_id`, `mode`: `focus` | `pomodoro` | `preview`, `phase`), and `preview_finished` (`bucket`, `limit_seconds`).
- **Mobile Differentiators Promoted:**
  1. `15-minute to 2-hour` gradual fade-out sleep timer.
  2. Screen-off and offline playback (airplanes, dark bedrooms).
  3. On-device saved mixes without an account.
  4. Living Places that subtly evolve over time, plus an expanding library (no hardcoded total atmosphere count in marketing copy).
  5. Pricing transparency: Free to download with optional Pro Access (3-day free trial on iOS Annual).

---

## 4. Complete Page-by-Page Inventory (All 53 Built HTML Pages)

### A. Core, Tools & Utility Pages

| Page Name & URL | Purpose & Target Audience | Current `<h1>` | Current `<title>` | Current `<meta name="description">` | Page Sections (`<h2>`) & Content | Interactive Features & Tools | Internal Links & App Download Placements |
|---|---|---|---|---|---|---|---|
| **Homepage** (`/`) | Primary landing page & 30-min daily listening room for sleep, focus, and relaxation seekers. | `Ambient soundscapes for sleep, focus, and quiet.` | `Hushfield · Ad-Free Ambient Sound App for Sleep & Focus` | `Ad-free ambient sound app for iPhone and Android. Step into Places for sleep, focus, or quiet, mix 4 layers, and play screen-off with no account.` | Hero; `Tell it how you want to feel.` (intent picker); `Or pick the room yourself.` (12-Place carousel); `Then make the room yours.` (4-layer mixer); `Inside Hushfield.` (4 iPhone app screenshots); `Take it to bed.` (`#get` perks, CTAs & desktop QR). | Hero Play Dial + blur-to-focus; Intent picker (`Sleep`, `Focus`, `Relax`, `Mask`, `Surprise Me`); draggable/button 12-Place carousel; 4-layer mixer; mini-player; cap dialog; QR handoff. | **Links:** `#choose`, `#get`, `/privacy/`. **CTAs:** `hero`, `get`, `preview-end`. |
| **Places Index** (`/places/`) | Browse and filter all 12 starter Places before previewing or installing. | `Ambient Soundscapes & Virtual Rooms` | `Ambient Soundscapes & Virtual Rooms · Hushfield` | `Preview 12 ad-free ambient soundscapes and virtual rooms in your browser with no account. Download Hushfield on iOS and Android for screen-off play.` | Breadcrumbs; intro; intent filter chips; 12 Place cards (`<h2>` per Place); `Take it to bed.` (`#get`). | Client-side intent filter chips (`All`, `Sleep`, `Focus`, `Relax`, `Mask`). | **Links:** `/`, all 12 `/places/<id>/` URLs. **CTAs:** `places_index`. |
| **Sounds Index** (`/sounds/`) | Browse and filter all 21 ambient sound stems & color noise profiles. | `Ambient Sound Layers & Noise Stems` | `Ambient Sound Layers & Noise Stems · Hushfield` | `Preview 21 ambient sound layers and synthesized color noise profiles (rain, pink, white & brown noise, firelight, and ocean surf) in your browser, or mix screen-off in Hushfield.` | Breadcrumbs; intro; category filter chips; 21 Sound cards (`<h2>` per Sound); `Take it to bed.` (`#get`). | Client-side category filter chips (`All` + 7 categories). | **Links:** `/`, all 21 `/sounds/<id>/` URLs. **CTAs:** `sounds_index`. |
| **Focus Timer** (`/focus-timer/`) | Standalone 5–30 min & Pomodoro 25/5 productivity timer with ambient sound pairing. | `Ambient Focus Timer` | `Ambient Focus Timer (5 to 30 min) · Rain & Noise · Hushfield` | `Free 5 to 30 minute ambient focus timer with rain, café murmur, and brown noise. No account or ads. Audio fades gently when your study block ends.` | `#ft-stage` studio (Watch Dial + `Sound Environment` panel); `Keep your focus room running screen-off.` (`#get` with desktop QR). | Single / Pomodoro 25/5 toggle; Watch-bezel duration scrubber + `5m–30m` pills + `−`/`+` steppers; Start/Pause/Skip break/Reset; `.ft-done` completion recommendations; Focus view (`F`); 6 quick Places + full Place/Sound select; 4-layer mixer; add-layer drawer; `"Embed this timer"` drawer. | **Links:** `#ft-sound-panel`, `#get`, `/privacy/`. **CTAs:** `focus_timer_bottom`, `preview-end`. |
| **Noise Lab** (`/noise-generator/`) | Interactive Brown, Pink & White noise generator with warmth filter and real-recording layering. | `Brown, Pink & White Noise Generator` | `Brown, Pink & White Noise Generator · Hushfield` | `Interactive brown, pink, and white noise generator with a warmth filter, rain layering, and 30 min daily browser playback. Play ad-free or screen-off.` | Compact hero + Play Dial; `Choose a noise profile to preview` (3 synth cards + Warmth slider); `Preview real recordings on top` (4-layer mixer); `Mask noise all night, screen off.` (`#get`). | Brown/Pink/White synth cards; logarithmic Warmth low-pass slider (`350–18000 Hz`); inline Play/Pause; 4-layer mixer; separate 30-min daily allowance. | **Links:** `/`, `/sounds/pink-noise/`, `/sounds/white-noise/`, `/sounds/deep-brown-noise/`, `#get`, `/privacy/`. **CTAs:** `noise_lab`, `noise_lab_bottom`, `preview-end`. |
| **Custom Mix** (`/mix/`) | Custom 4-layer room previewer, shareable link builder, PNG card exporter, and embed generator. | `Custom Ambient Sound Mixer` | `Custom Ambient Sound Mixer (4 Layers) · Hushfield` | `Mix up to 4 ambient sound layers (rain, fire, wind, and brown noise) with 30 minutes of daily ad-free web listening. Save custom mixes on-device in Hushfield.` | Compact hero + Play Dial + Copy/Export buttons; `Customize layers` (4-layer mixer, Starter room preset, Embed code box); `Save this custom mix on your device.` (`#get`). | URL `?p=&m=` state sync; Starter room preset `<select>`; 4-layer mixer; PNG room card export; iframe code copy; 30-min daily allowance. | **Links:** `/`, `#get`, `/privacy/`. **CTAs:** `mix_hero`, `mix_bottom`, `preview-end`. |
| **Embed Player** (`/embed/`) | Lightweight iframe audio player for Notion, Obsidian, and blogs (`noindex`). | *(none)* | `Hushfield Interactive Preview Embed` | *(none)* | Single `.embed-card` with room thumb, title, status, Play/Pause button, and `Get Hushfield ↗`. | Play/Pause audio preview from `?p=&m=` query params (30-min daily allowance). | **Links:** `/#get` (`Get Hushfield ↗`). **CTAs:** none. |
| **Focus Timer Embed** (`/embed/focus-timer/`) | Lightweight iframe Focus Timer + ambient audio card (`noindex`). | *(none)* | `Hushfield Focus Timer Embed` | *(none)* | Single `.embed-card.embed-ft` with room thumb, status, `Hushfield ↗`, `25:00` countdown, `Start`, `Audio on`/Mute, and `Reset`. | Focus countdown + ambient audio playback from `?p=&m=&d=` query params. | **Links:** `/focus-timer/` (`Hushfield ↗`). **CTAs:** none. |
| **Privacy Policy** (`/privacy/`) | On-device privacy & analytics disclosure for users and App Store compliance. | `Privacy Policy` | `Privacy Policy · On-Device Data · Hushfield` | `Read the Hushfield privacy policy. Learn how listening history, saved mixes, and preferences stay on-device with no account and no third-party ads.` | Table of contents + 20 legal sections (`Introduction` through `Contact Us`); `#get` band. | Anchor TOC links. | **Links:** `#*` TOC anchors, `/`. **CTAs:** `legal`. |
| **Terms of Use** (`/terms/`) | Terms of Use for Hushfield app, subscriptions, and website. | `Terms of Use` | `Terms of Use · App & Subscriptions · Hushfield` | `Read the Hushfield Terms of Use covering the iOS and Android ambient sound app, optional Pro Access subscriptions, and the hushfield.xyz website.` | Table of contents + 27 legal sections (`Agreement to These Terms` through `Contact Us`); `#get` band. | Anchor TOC links. | **Links:** `#*` TOC anchors, `/`. **CTAs:** `legal`. |
| **Support** (`/support/`) | Help, local data management, and subscription billing instructions. | `Help & Support` | `Help & Support · App & Subscriptions · Hushfield` | `Get Hushfield help and support, contact our team, or learn how to manage on-device listening data and optional Pro Access subscriptions on iOS and Android.` | `Contacting Support`, `Managing Your Local Data`, `Subscriptions & Billing`; `#get` band. | Static support copy + `mailto:hushfieldapp@protonmail.com`. | **Links:** `/`. **CTAs:** `legal`. |
| **404 Page** (`/404.html`) | Error recovery page (`noindex`, no canonical). | `That room isn't here.` | `Page not found · Hushfield` | `Page not found on Hushfield.` | Compact error message + recovery buttons; `#get` band. | None. | **Links:** `/`, `/places/`, `/noise-generator/`. **CTAs:** `404`. |

---

### B. Place Detail Pages (`/places/<slug>/` — 12 Pages)

All 12 Place pages share the same template:
- **Purpose & Audience:** Dedicated landing & interactive preview page for a specific ambient atmosphere, targeting listeners searching for that scene/mood.
- **Page Sections (`<h2>`):** `Preview <Name>` (4-layer mixer), `Sound layers in this room`, `Related Places`, `<Take/Work inside> <Name> to bed.` (`#get` band).
- **Interactive Features:** Hero Play Dial + blur-to-focus room art, 4-layer mixer (`Copy preview link`, `Reset`, layer sliders, addable sound chips), 30-min shared daily allowance, mini-player, cap dialog.
- **App Download Placements:** `place_<id>` (hero), `place_bottom_<id>` (`#get`), `preview-end` (cap dialog).

| URL | `<h1>` | `<title>` | `<meta name="description">` | Internal Links (in `<main>`) |
|---|---|---|---|---|
| `/places/apartment-after-midnight/` | `Apartment After Midnight` | `Apartment After Midnight · Ambient Soundscape · Hushfield` | `Rain on glass with gentle ventilation. Rain trickles against the bedroom window while a low air unit hums steadily in the background. A calm, sheltered late-night atmosphere designed for deep sleep.` | `/`, `/places/`, `#get`, `/sounds/rainy-window/`, `/sounds/air-conditioner/`, `/places/top-floor-in-the-rain/`, `/places/room-above-a-wet-street/`, `/places/below-the-falls/`, `/privacy/` |
| `/places/top-floor-in-the-rain/` | `Top Floor in the Rain` | `Top Floor in the Rain · Ambient Soundscape · Hushfield` | `Heavy overhead rain with quiet ventilation. Heavy rain drums across an attic ceiling, supported by quiet indoor airflow to keep outside distractions away.` | `/`, `/places/`, `#get`, `/sounds/heavy-rain-on-roof/`, `/sounds/air-conditioner/`, `/places/apartment-after-midnight/`, `/places/room-above-a-wet-street/`, `/places/below-the-falls/`, `/privacy/` |
| `/places/room-above-a-wet-street/` | `Room Above a Wet Street` | `Room Above a Wet Street · Ambient Soundscape · Hushfield` | `Rainy street traffic with indoor airflow. Cars sweep across wet asphalt below, their tire spray softened by distance and rain. Inside, a steady air conditioner grounds the room in quiet focus.` | `/`, `/places/`, `#get`, `/sounds/city-traffic-rain/`, `/sounds/air-conditioner/`, `/places/top-floor-in-the-rain/`, `/places/below-the-falls/`, `/privacy/` |
| `/places/empty-office-rain-outside/` | `Empty Office, Rain Outside` | `Empty Office, Rain Outside · Ambient Soundscape · Hushfield` | `Quiet office floor with night rain. A silent workspace late in the evening, filled with muted air ventilation and steady rain against the windows. A clean, spacious backdrop for prolonged focus.` | `/`, `/places/`, `#get`, `/sounds/quiet-office-room/`, `/sounds/city-rain-night/`, `/places/top-floor-in-the-rain/`, `/places/below-the-falls/`, `/places/corner-table-rain-outside/`, `/privacy/` |
| `/places/below-the-falls/` | `Below the Falls` | `Below the Falls · Ambient Soundscape · Hushfield` | `Waterfall roar grounded by deep noise. A continuous canyon waterfall underpinned by weighted sub-bass brown noise. A dense, immovable wall of sound built to mask background disruptions completely.` | `/`, `/places/`, `#get`, `/sounds/distant-waterfall/`, `/sounds/deep-brown-noise/`, `/places/top-floor-in-the-rain/`, `/places/empty-office-rain-outside/`, `/places/corner-table-rain-outside/`, `/privacy/` |
| `/places/fireside-rain-on-the-glass/` | `Fireside, Rain on the Glass` | `Fireside, Rain on the Glass · Ambient Soundscape · Hushfield` | `Hearth fire with rain against glass. A settled cabin fire glows with low warmth and gentle embers while rain taps against nearby glass. An intimate, sheltering atmosphere for relaxation.` | `/`, `/places/`, `#get`, `/sounds/rainy-window/`, `/sounds/fireplace-crackle/`, `/places/apartment-after-midnight/`, `/places/streamside-fire-at-dusk/`, `/places/corner-table-rain-outside/`, `/privacy/` |
| `/places/streamside-fire-at-dusk/` | `Streamside Fire at Dusk` | `Streamside Fire at Dusk · Ambient Soundscape · Hushfield` | `Woodland stream, campfire crackle, and crickets. Fast water ripples over stream pebbles alongside the gentle crackle of an outdoor fire. Subtle evening crickets add depth to a peaceful dusk setting.` | `/`, `/places/`, `#get`, `/sounds/forest-stream/`, `/sounds/fireplace-crackle/`, `/sounds/subtle-crickets/`, `/places/apartment-after-midnight/`, `/places/fireside-rain-on-the-glass/`, `/places/corner-table-rain-outside/`, `/privacy/` |
| `/places/corner-table-rain-outside/` | `Corner Table, Rain Outside` | `Corner Table, Rain Outside · Ambient Soundscape · Hushfield` | `Café murmur and rain against windows. Indistinct café conversations and soft movement blend with rain falling outside the window. A gentle indoor air hum ties the room into a cozy workspace.` | `/`, `/places/`, `#get`, `/sounds/coffee-shop-murmur/`, `/sounds/city-rain-night/`, `/sounds/air-conditioner/`, `/places/apartment-after-midnight/`, `/places/fireside-rain-on-the-glass/`, `/places/streamside-fire-at-dusk/`, `/privacy/` |
| `/places/the-waters-edge/` | `The Water's Edge` | `The Water's Edge · Ambient Soundscape · Hushfield` | `Breaking shoreline waves and distant surf. Individual waves crash and foam at the tideline against an unbroken backdrop of distant rolling surf. Two oceanic layers moving in natural harmony.` | `/`, `/places/`, `#get`, `/sounds/close-ocean-waves/`, `/sounds/distant-ocean-surf/`, `/places/apartment-after-midnight/`, `/places/fireside-rain-on-the-glass/`, `/places/streamside-fire-at-dusk/`, `/privacy/` |
| `/places/dunes-after-dark/` | `Dunes After Dark` | `Dunes After Dark · Ambient Soundscape · Hushfield` | `Distant ocean swell with night crickets. A soft, continuous ocean swell heard from coastal dunes under the night sky. Rhythmic crickets in the grass provide a delicate foreground texture.` | `/`, `/places/`, `#get`, `/sounds/distant-ocean-surf/`, `/sounds/subtle-crickets/`, `/places/apartment-after-midnight/`, `/places/fireside-rain-on-the-glass/`, `/places/streamside-fire-at-dusk/`, `/privacy/` |
| `/places/storm-on-the-roof/` | `Storm on the Roof` | `Storm on the Roof · Ambient Soundscape · Hushfield` | `Overhead rain with distant rolling thunder. Resonant rain across an attic roof, enveloped by city downpour and distant, gentle thunder without startling transients.` | `/`, `/places/`, `#get`, `/sounds/heavy-rain-on-roof/`, `/sounds/city-rain/`, `/sounds/distant-thunder/`, `/places/apartment-after-midnight/`, `/places/fireside-rain-on-the-glass/`, `/places/streamside-fire-at-dusk/`, `/privacy/` |
| `/places/under-the-surface/` | `Three Metres Down` | `Three Metres Down · Ambient Soundscape · Hushfield` | `Submerged freshwater currents and gentle bubbles. An isolated underwater atmosphere where water glides over submerged limestone, leaving muffled currents and faint bubbles.` | `/`, `/places/`, `#get`, `/sounds/underwater-ambience/`, `/places/apartment-after-midnight/`, `/places/fireside-rain-on-the-glass/`, `/places/streamside-fire-at-dusk/`, `/privacy/` |

---

### C. Sound Layer Detail Pages (`/sounds/<slug>/` — 21 Pages)

All 21 Sound pages share the same template:
- **Purpose & Audience:** Dedicated stem audition & custom-mix entry page for listeners searching for a specific sound (e.g., brown noise, pink noise, white noise, rain on window, fireplace crackle).
- **Page Sections (`<h2>`):** `Preview <Name> with other sounds` (`"Build your mix"` 4-layer mixer), `Places using <Name>` (or `Where to use Pink/White Noise`; omitted on `soft-brown-noise` & `soft-wind`), `Related Sounds` (omitted on `air-conditioner` & `fireplace-crackle`), `Keep <Name> playing, screen off.` (`#get` band).
- **Interactive Features:** Hero Play Dial, 4-layer mixer (`sound-init.js` initializes single-stem mix or `synth:*` profile, preserves place art on share), 30-min shared daily allowance, mini-player, cap dialog.
- **App Download Placements:** `sound_<id>`, `sound_bottom_<id>`, `preview-end`.

| URL | `<h1>` | `<title>` | `<meta name="description">` | Internal Links (in `<main>`) |
|---|---|---|---|---|
| `/sounds/air-conditioner/` | `Air Conditioner` | `Air Conditioner · Ambient Sound Layer · Hushfield` | `Steady wall-unit hum and airflow. Warm low-mid hum with consistent indoor air texture, ideal for smoothing sudden household sounds.` | `/`, `/sounds/`, `#get`, `/places/apartment-after-midnight/`, `/places/top-floor-in-the-rain/`, `/places/room-above-a-wet-street/`, `/places/corner-table-rain-outside/`, `/privacy/` |
| `/sounds/city-rain-night/` | `Midnight City Rain` | `Midnight City Rain · Ambient Sound Layer · Hushfield` | `Night rain over quiet city streets. Even, mid-density nocturnal rainfall with soft urban reverb and zero sharp droplets.` | `/`, `/sounds/`, `#get`, `/places/empty-office-rain-outside/`, `/places/corner-table-rain-outside/`, `/sounds/distant-thunder/`, `/sounds/heavy-rain-on-roof/`, `/sounds/city-rain/`, `/privacy/` |
| `/sounds/city-rain/` | `Rain Across the Rooftops` | `Rain Across the Rooftops · Ambient Sound Layer · Hushfield` | `Distant rain softened across rooftops. Wide, airy exterior rainfall that blends naturally beneath closer window or roof layers.` | `/`, `/sounds/`, `#get`, `/places/storm-on-the-roof/`, `/sounds/city-rain-night/`, `/sounds/distant-thunder/`, `/sounds/heavy-rain-on-roof/`, `/privacy/` |
| `/sounds/city-traffic-rain/` | `Traffic in the Rain` | `Traffic in the Rain · Ambient Sound Layer · Hushfield` | `Wet tires hissing over soaked roads. Distant wet-asphalt tire wash softened by rain, a familiar urban bedtime backdrop.` | `/`, `/sounds/`, `#get`, `/places/room-above-a-wet-street/`, `/sounds/city-rain-night/`, `/sounds/distant-thunder/`, `/sounds/heavy-rain-on-roof/`, `/privacy/` |
| `/sounds/close-ocean-waves/` | `Breaking Waves` | `Breaking Waves · Ambient Sound Layer · Hushfield` | `Waves breaking close with quiet intervals. Natural rhythmic surf rising and receding along the shoreline.` | `/`, `/sounds/`, `#get`, `/places/the-waters-edge/`, `/sounds/distant-ocean-surf/`, `/sounds/distant-waterfall/`, `/sounds/underwater-ambience/`, `/privacy/` |
| `/sounds/coffee-shop-murmur/` | `The Corner Café` | `The Corner Café · Ambient Sound Layer · Hushfield` | `Warm café chatter and gentle movement. Unintelligible background conversation and subtle porcelain movement that keeps solitary work feeling grounded.` | `/`, `/sounds/`, `#get`, `/places/corner-table-rain-outside/`, `/sounds/quiet-office-room/`, `/privacy/` |
| `/sounds/deep-brown-noise/` | `Deep Brown Noise` | `Deep Brown Noise · Ambient Sound Layer · Hushfield` | `Heavy sub-bass noise with gentle modulation. Weighted low-frequency rumble with rolled-off highs, built to mask street traffic and low thuds.` | `/`, `/sounds/`, `#get`, `/places/below-the-falls/`, `/sounds/soft-brown-noise/`, `/privacy/` |
| `/sounds/distant-ocean-surf/` | `Shoreline in the Distance` | `Shoreline in the Distance · Ambient Sound Layer · Hushfield` | `Continuous ocean surf rolling over pebbles. Broad, slow-breathing coastal swell with softened foam and no sudden wave crashes.` | `/`, `/sounds/`, `#get`, `/places/the-waters-edge/`, `/places/dunes-after-dark/`, `/sounds/distant-waterfall/`, `/sounds/underwater-ambience/`, `/sounds/close-ocean-waves/`, `/privacy/` |
| `/sounds/distant-thunder/` | `Storm Beyond the Hills` | `Storm Beyond the Hills · Ambient Sound Layer · Hushfield` | `Low thunder rolling across distant hills. Softly rolling low-frequency thunder shaped without startling cracks or sudden peaks.` | `/`, `/sounds/`, `#get`, `/places/storm-on-the-roof/`, `/sounds/city-rain-night/`, `/sounds/heavy-rain-on-roof/`, `/sounds/city-rain/`, `/privacy/` |
| `/sounds/distant-waterfall/` | `Waterfall Across the Valley` | `Waterfall Across the Valley · Ambient Sound Layer · Hushfield` | `Smooth waterfall roar filtered across a canyon. Full-spectrum natural rushing water filtered by distance into a steady, grounding blanket.` | `/`, `/sounds/`, `#get`, `/places/below-the-falls/`, `/sounds/distant-ocean-surf/`, `/sounds/underwater-ambience/`, `/sounds/close-ocean-waves/`, `/privacy/` |
| `/sounds/fireplace-crackle/` | `Firelight` | `Firelight · Ambient Sound Layer · Hushfield` | `Settled hearth fire with gentle crackles. Close, intimate hearth warmth with organic ember pops and a low wooden draft.` | `/`, `/sounds/`, `#get`, `/places/fireside-rain-on-the-glass/`, `/places/streamside-fire-at-dusk/`, `/privacy/` |
| `/sounds/forest-stream/` | `Stream in the Woods` | `Stream in the Woods · Ambient Sound Layer · Hushfield` | `Shallow woodland stream rippling over stones. Bright, lively freshwater movement across pebbles, balancing warm fire or night air.` | `/`, `/sounds/`, `#get`, `/places/streamside-fire-at-dusk/`, `/sounds/distant-ocean-surf/`, `/sounds/distant-waterfall/`, `/sounds/underwater-ambience/`, `/privacy/` |
| `/sounds/heavy-rain-on-roof/` | `Rain on the Roof` | `Rain on the Roof · Ambient Sound Layer · Hushfield` | `Heavy rain drumming against the roof. Dense overhead rain texture with natural acoustic enclosure, ideal for attic or top-floor rooms.` | `/`, `/sounds/`, `#get`, `/places/top-floor-in-the-rain/`, `/places/storm-on-the-roof/`, `/sounds/city-rain-night/`, `/sounds/distant-thunder/`, `/sounds/city-rain/`, `/privacy/` |
| `/sounds/pink-noise/` | `Pink Noise` | `Pink Noise · Balanced Sleep & Focus Sound · Hushfield` | `Balanced, natural pink noise with softer highs than white noise for sleep, studying, and masking distractions. Listen ad-free for 30 min daily or mix 4 layers.` | `/`, `/sounds/`, `/mix/`, `/noise-generator/`, `/for/noise-masking/`, `/for/sleep/`, `/for/focus/`, `#get`, `/places/top-floor-in-the-rain/`, `/places/room-above-a-wet-street/`, `/places/below-the-falls/`, `/sounds/deep-brown-noise/`, `/sounds/soft-brown-noise/`, `/sounds/white-noise/`, `/privacy/` |
| `/sounds/quiet-office-room/` | `Office After Hours` | `Office After Hours · Ambient Sound Layer · Hushfield` | `Muted room tone of an empty office. Clean architectural room tone and soft HVAC air movement for structured deep work.` | `/`, `/sounds/`, `#get`, `/places/empty-office-rain-outside/`, `/sounds/coffee-shop-murmur/`, `/privacy/` |
| `/sounds/rainy-window/` | `Rain on the Window` | `Rain on the Window · Ambient Sound Layer · Hushfield` | `Rain tapping close against window glass. Intimate, close-mic rainfall against glass panes: sheltered, cozy, and unmistakably indoor.` | `/`, `/sounds/`, `#get`, `/places/apartment-after-midnight/`, `/places/fireside-rain-on-the-glass/`, `/sounds/city-rain-night/`, `/sounds/distant-thunder/`, `/sounds/heavy-rain-on-roof/`, `/privacy/` |
| `/sounds/soft-brown-noise/` | `Soft Brown Noise` | `Soft Brown Noise · Ambient Sound Layer · Hushfield` | `Gentle brown noise with slow modulation. A lighter, breathable brown noise curve that softens harsh room silence without feeling heavy.` | `/`, `/sounds/`, `#get`, `/sounds/deep-brown-noise/`, `/privacy/` |
| `/sounds/soft-wind/` | `Low Wind` | `Low Wind · Ambient Sound Layer · Hushfield` | `Deep, low rush of open air. Slow-moving low-frequency breeze that adds open-air breath between other layers.` | `/`, `/sounds/`, `#get`, `/sounds/subtle-crickets/`, `/privacy/` |
| `/sounds/subtle-crickets/` | `Crickets After Dusk` | `Crickets After Dusk · Ambient Sound Layer · Hushfield` | `Delicate evening crickets across a meadow. Warm nighttime insect chorus set back in the mix to add outdoor depth without shrillness.` | `/`, `/sounds/`, `#get`, `/places/streamside-fire-at-dusk/`, `/places/dunes-after-dark/`, `/sounds/soft-wind/`, `/privacy/` |
| `/sounds/underwater-ambience/` | `Below the Surface` | `Below the Surface · Ambient Sound Layer · Hushfield` | `Muted water currents moving over stone. Deeply filtered submerged water flow where high frequencies disappear into quiet weight.` | `/`, `/sounds/`, `#get`, `/places/under-the-surface/`, `/sounds/distant-ocean-surf/`, `/sounds/distant-waterfall/`, `/sounds/close-ocean-waves/`, `/privacy/` |
| `/sounds/white-noise/` | `White Noise` | `White Noise · Full-Spectrum Masking Sound · Hushfield` | `Crisp, even full-spectrum white noise for masking sudden voices, street noise, and sharp household sounds. Listen ad-free for 30 min daily or use Noise Lab.` | `/`, `/sounds/`, `/mix/`, `/noise-generator/`, `/for/noise-masking/`, `/for/sleep/`, `/for/focus/`, `#get`, `/places/below-the-falls/`, `/places/room-above-a-wet-street/`, `/places/apartment-after-midnight/`, `/sounds/deep-brown-noise/`, `/sounds/soft-brown-noise/`, `/sounds/pink-noise/`, `/privacy/` |

---

### D. Use-Case Pages (`/for/*` — 5 Pages)

All 5 Use-Case pages feature a contextual hero + Play Dial, recommended Place cards (sorted with primary `intent` first), an interactive 4-layer mixer, FAQ accordion (`Common questions`), `Explore other moments` cross-links, and `#get` band.

| URL | `<h1>` | `<title>` | `<meta name="description">` | Page Sections (`<h2>`) | Internal Links & Placements |
|---|---|---|---|---|---|
| `/for/sleep/` | `Ambient places built for quiet nights.` | `Ambient Sounds for Sleep · Hushfield` | `Preview rain on glass, gentle ventilation, and deep brown noise in your browser. Take Hushfield to bed on iPhone and Android with a fade-out sleep timer.` | `Best Places for Sleep`, `Preview your sleep room`, `Common questions`, `Explore other moments`, `Take it to bed.` | **Links:** `/`, 5 `/places/*`, `#get`, 4 `/for/*`, `/privacy/`. **CTAs:** `for_sleep`, `for_bottom_sleep`, `preview-end`. |
| `/for/focus/` | `Steady rooms for uninterrupted focus.` | `Ambient Soundscapes for Focus · Hushfield` | `Preview café rain, empty office room tone, and waterfall brown noise in your browser. Built for deep work and reading on iPhone and Android.` | `Best Places for Focus`, `Preview your focus room`, `Common questions`, `Explore other moments`, `Keep your focus room running.` | **Links:** `/`, 4 `/places/*`, `#get`, 4 `/for/*`, `/privacy/`. **CTAs:** `for_focus`, `for_bottom_focus`, `preview-end`. |
| `/for/concentration/` | `Build a study room that holds your attention.` | `Background Noise for Studying & Concentration · Hushfield` | `Preview study soundscapes with rain, café ambience, and soft brown noise, plus a 5 to 30 minute focus timer. Get Hushfield on iOS and Android.` | `Best Places for Studying`, `Preview your study room`, `Common questions`, `Explore other moments`, `Keep your focus room running.` | **Links:** `/`, 4 `/places/*`, `#get`, 4 `/for/*`, `/privacy/`. **CTAs:** `for_concentration`, `for_bottom_concentration`, `preview-end`. |
| `/for/relax/` | `Unwind in a quieter room.` | `Relaxing Nature & Fireside Soundscapes · Hushfield` | `Preview hearth firelight, woodland streams, and coastal surf in your browser. Download Hushfield on iOS and Android for offline, ad-free playback.` | `Best Places for Relaxation`, `Preview your relaxation room`, `Common questions`, `Explore other moments`, `Take it to bed.` | **Links:** `/`, 8 `/places/*`, `#get`, 4 `/for/*`, `/privacy/`. **CTAs:** `for_relax`, `for_bottom_relax`, `preview-end`. |
| `/for/noise-masking/` | `Soften street traffic and noisy rooms.` | `Acoustic Noise Masking for Sleep & Apartments · Hushfield` | `Preview deep brown noise, waterfall roar, and steady air-conditioner hum in your browser, or run all-night noise masking on iOS and Android.` | `Best Places for Noise Masking`, `Preview your noise-masking room`, `Common questions`, `Explore other moments`, `Take it to bed.` | **Links:** `/`, 3 `/places/*`, `#get`, 4 `/for/*`, `/privacy/`. **CTAs:** `for_noise-masking`, `for_bottom_noise-masking`, `preview-end`. |

---

### E. Comparison Pages (`/compare/*` — 3 Pages)

All 3 Comparison pages feature a hero + Play Dial, a 5-row comparison table (highlighting the Hushfield column), an interactive 4-layer mixer, `More comparisons` cross-links, and `#get` band.

| URL | `<h1>` | `<title>` | `<meta name="description">` | Page Sections (`<h2>`) | Internal Links & Placements |
|---|---|---|---|---|---|
| `/compare/calm-alternative/` | `A quieter alternative to Calm.` | `Calm Alternative Without Account Walls · Hushfield` | `Looking for a Calm alternative without mandatory accounts or meditation courses? Preview Hushfield's sleep soundscapes free on iOS, Android, and web.` | `Hushfield vs Calm`, `Preview the 4-layer mixer right here`, `More comparisons`, `Take it to bed.` | **Links:** `/`, `#get`, `/compare/noisli-alternative/`, `/compare/portal-alternative/`, `/privacy/`. **CTAs:** `compare_calm-alternative`, `compare_bottom_calm-alternative`, `preview-end`. |
| `/compare/noisli-alternative/` | `A calmer alternative to Noisli.` | `Noisli Alternative With Mobile Sleep Timer · Hushfield` | `Compare Hushfield vs Noisli. Step into illustrated ambient Places, blend 4 sound layers, and get a mobile app with an all-night fade-out timer.` | `Hushfield vs Noisli`, `Preview the 4-layer mixer right here`, `More comparisons`, `Keep your focus room running.` | **Links:** `/`, `#get`, `/compare/calm-alternative/`, `/compare/portal-alternative/`, `/privacy/`. **CTAs:** `compare_noisli-alternative`, `compare_bottom_noisli-alternative`, `preview-end`. |
| `/compare/portal-alternative/` | `Place-based ambience for iOS and Android.` | `Portal App Alternative for iOS & Android · Hushfield` | `Love Portal's place-based escapes but need Android support, custom 4-layer sound mixing, or a live browser preview? Try Hushfield.` | `Hushfield vs Portal`, `Preview the 4-layer mixer right here`, `More comparisons`, `Take it to bed.` | **Links:** `/`, `#get`, `/compare/calm-alternative/`, `/compare/noisli-alternative/`, `/privacy/`. **CTAs:** `compare_portal-alternative`, `compare_bottom_portal-alternative`, `preview-end`. |
