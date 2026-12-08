export const USE_CASES = Object.freeze([
  {
    id: "sleep",
    slug: "sleep",
    title: "Ambient Sounds for Sleep",
    h1: "Ambient places built for quiet nights.",
    metaDesc:
      "Preview rain on glass, gentle ventilation, and deep brown noise in your browser. Take Hushfield to bed on iPhone and Android with a fade-out sleep timer.",
    defaultPlace: "apartment-after-midnight",
    intents: ["sleep"],
    mode: "sleep",
    intro:
      "Sudden volume spikes and obvious audio loops wake light sleepers. Hushfield layers real recordings with softened highs and steady room tone—designed to settle in the background while you drift off.",
    highlights: [
      "Low-transient rain, airflow, and deep brown noise rooms",
      "Gradual 15-minute to 2-hour fade-out timer in the mobile app",
      "Screen-off and offline playback so your phone stays dark"
    ],
    faqs: [
      {
        q: "Does Hushfield work with the screen locked?",
        a: "Mobile browsers pause audio when your screen locks. On iPhone and Android, the Hushfield app keeps playing all night with the screen off and fades out on your schedule."
      },
      {
        q: "Do I need an account to listen?",
        a: "No. Both the interactive browser preview and the iOS and Android app let you start immediately without creating an account."
      }
    ]
  },
  {
    id: "focus",
    slug: "focus",
    title: "Ambient Soundscapes for Focus",
    h1: "Steady rooms for uninterrupted focus.",
    metaDesc:
      "Preview café rain, empty office room tone, and waterfall brown noise in your browser. Built for deep work and reading on iPhone and Android.",
    defaultPlace: "empty-office-rain-outside",
    intents: ["focus"],
    mode: "focus",
    intro:
      "Silence can feel stark, while music with lyrics pulls at verbal attention. Hushfield pairs architectural room tone, distant rain, and soft café murmur to anchor your workspace.",
    highlights: [
      "Zero-lyric acoustic backdrops for writing, coding, and reading",
      "Blend up to four layers—add brown noise or soften café chatter",
      "Try an interactive 5-minute Focus Timer demo in your browser"
    ],
    faqs: [
      {
        q: "Which Place is best for solo desk work?",
        a: "Empty Office, Rain Outside offers clean architectural room tone, while Corner Table, Rain Outside adds gentle café movement."
      },
      {
        q: "Can I save my custom focus mix?",
        a: "Yes—copy a preview link for your mix in the browser, or save custom mixes on-device in the iOS and Android app."
      }
    ]
  },
  {
    id: "relax",
    slug: "relax",
    title: "Relaxing Nature & Fireside Soundscapes",
    h1: "Unwind in a quieter room.",
    metaDesc:
      "Preview hearth firelight, woodland streams, and coastal surf in your browser. Download Hushfield on iOS and Android for offline playback—no ads or account required.",
    defaultPlace: "fireside-rain-on-the-glass",
    intents: ["relax"],
    mode: "sleep",
    intro:
      "Whether you are reading after work or taking twenty minutes away from screens, Hushfield's relaxing Places pair warm foreground textures with calm ambient depth.",
    highlights: [
      "Fireside rain, woodland streams, coastal dunes, and distant thunder",
      "Adjustable layer levels so crackles or surf never overpower the room",
      "Interactive browser preview, plus offline playback in the iOS and Android app"
    ],
    faqs: [
      {
        q: "Are there sudden loud thunderclaps?",
        a: "No. Even Storm on the Roof uses distant, softened thunder designed without startling transients."
      }
    ]
  },
  {
    id: "noise-masking",
    slug: "noise-masking",
    title: "Acoustic Noise Masking for Sleep & Apartments",
    h1: "Soften street traffic and noisy rooms.",
    metaDesc:
      "Preview deep brown noise, waterfall roar, and steady air-conditioner hum in your browser, or run all-night noise masking on iOS and Android.",
    defaultPlace: "below-the-falls",
    intents: ["mask"],
    mode: "sleep",
    intro:
      "Thin walls and wet city streets carry low-frequency rumble that standard white noise struggles to cover. Hushfield combines weighted brown noise, steady ventilation, and dense rainfall to smooth out background disruptions.",
    highlights: [
      "Weighted low-frequency layers (Deep Brown Noise, Waterfall, Air Conditioner)",
      "Customizable 4-layer balance to match the noise in your room",
      "Non-medical acoustic masking with no third-party ads or cross-app tracking"
    ],
    faqs: [
      {
        q: "Why brown noise instead of white noise for apartment noise?",
        a: "Brown noise emphasizes lower frequencies and rolls off harsh high-pitched hiss, making it feel warmer and better suited to masking traffic or muffled footsteps."
      }
    ]
  },
  {
    id: "concentration",
    slug: "concentration",
    title: "Background Noise for Studying & Concentration",
    h1: "Build a study room that holds your attention.",
    metaDesc:
      "Preview study soundscapes combining rain, café ambience, and soft brown noise, plus an interactive 5-minute focus timer demo. Get the full app on iOS and Android.",
    defaultPlace: "corner-table-rain-outside",
    intents: ["focus", "relax"],
    mode: "focus",
    intro:
      "Studying or working from home often swings between distracting chatter and sterile quiet. Hushfield gives you tactile control over four sound layers so you can dial in just enough texture to stay locked in.",
    highlights: [
      "Café murmur, rain on windows, and soft brown noise in one mixer",
      "Shareable preview links for study groups and Notion dashboards",
      "Try alongside the interactive 5-minute Focus Timer demo"
    ],
    faqs: [
      {
        q: "Can I embed a study room preview in Notion?",
        a: "Yes. Any Hushfield room preview can be embedded via /embed/ or opened as a preview link; save mixes on-device in the iOS and Android app."
      }
    ]
  }
]);

export const COMPARISONS = Object.freeze([
  {
    slug: "calm-alternative",
    competitor: "Calm",
    title: "Calm Alternative Without Account Walls or Course Bloat",
    h1: "A quieter alternative to Calm.",
    metaDesc:
      "Looking for a Calm app alternative for sleep and ambient sounds without mandatory accounts, quizzes, or meditation course bloat? Preview Hushfield in your browser and download on iOS and Android.",
    defaultPlace: "apartment-after-midnight",
    mode: "sleep",
    summary:
      "Calm is a broad mental-wellness platform built around guided meditations, sleep stories, and daily check-ins. If you only want atmospheric rain, brown noise, and a customizable sound mixer without signing up, Hushfield stays focused on the room—free to download on iOS and Android with optional Pro Access (3-day free trial on iOS Annual).",
    rows: [
      ["Account required to start", "Yes (onboarding & profile)", "No account required"],
      ["Primary focus", "Guided meditation, stories & courses", "Curated ambient Places & 4-layer mixing"],
      ["Interactive browser preview", "No 4-layer web mixer preview", "2:30 interactive 4-layer mixer preview"],
      ["Listening history & mixes", "Synced to cloud account", "Kept on-device (no account)"],
      ["Platforms", "iOS, Android, Web", "iOS & Android app (plus browser preview)"]
    ]
  },
  {
    slug: "noisli-alternative",
    competitor: "Noisli",
    title: "Noisli Alternative With Illustrated Places & Mobile Sleep Timer",
    h1: "A calmer alternative to Noisli.",
    metaDesc:
      "Compare Hushfield and Noisli. Illustrated ambient Places, 4-layer mixing, an interactive browser preview, and a native iOS & Android app with a fade-out sleep timer.",
    defaultPlace: "corner-table-rain-outside",
    mode: "focus",
    summary:
      "Noisli focuses on browser soundboards for desk productivity with a utilitarian icon grid. Hushfield is a dedicated iOS and Android ambient app—pairing tactile 4-layer mixing with curated atmospheric Places, an all-night fade-out sleep timer, and an interactive browser preview before you install.",
    rows: [
      ["Primary experience", "Web app (1.5 hours/day on free plan)", "iOS & Android app (with 2:30 browser preview)"],
      ["Sound experience", "Icon grid soundboard", "Illustrated, curated Places + 4-layer mixer"],
      ["Color noise options", "Audio tracks", "Deep & Soft Brown Noise in-app + Noise Lab preview on web"],
      ["Bedtime fade-out timer", "Desktop-oriented timer", "15m–2h gradual fade-out in iOS & Android app"],
      ["Pricing", "Freemium subscription", "Free to download; optional Pro Access (3-day free trial on iOS Annual)"]
    ]
  },
  {
    slug: "portal-alternative",
    competitor: "Portal",
    title: "Portal App Alternative for iOS & Android",
    h1: "Place-based ambience for iOS and Android.",
    metaDesc:
      "Love Portal's place-based escapes but need Android support, custom 4-layer sound mixing, or a live browser preview? Try Hushfield.",
    defaultPlace: "the-waters-edge",
    mode: "sleep",
    summary:
      "Portal offers Apple-only audio-visual nature escapes. Hushfield brings place-based ambient rooms to both iPhone and Android—and lets you preview rooms and customize up to four sound layers in your browser before installing.",
    rows: [
      ["Supported platforms", "Apple-only (iOS/Mac/Vision)", "iOS & Android app (plus browser preview)"],
      ["Try in browser first", "Marketing site only", "Interactive 2:30 audio & 4-layer mixer preview"],
      ["Custom layer mixing", "Fixed destination mixes", "Blend up to 4 layers at custom levels"],
      ["Brown & color noise", "Nature escapes only", "Deep & Soft Brown Noise in-app + Noise Lab demo on web"],
      ["Custom mixes", "Fixed destination mixes", "Saved on-device in app; shareable preview links on web"]
    ]
  }
]);
