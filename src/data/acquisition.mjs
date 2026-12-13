export const USE_CASES = Object.freeze([
  {
    id: "sleep",
    slug: "sleep",
    title: "Ambient Sounds for Sleep · Screen-Off",
    placesHeading: "Best Places for Sleep",
    mixerHeading: "Preview your sleep room",
    cardSummary: "Rain on glass, gentle airflow, and deep brown noise.",
    h1: "Ambient soundscapes built for quiet nights.",
    metaDesc:
      "Ad-free ambient sounds for sleep: rain on glass, gentle airflow, and deep brown noise. Play screen-off on iOS and Android with a fade-out sleep timer.",
    defaultPlace: "apartment-after-midnight",
    intents: ["sleep"],
    mode: "sleep",
    intro:
      "Sudden volume spikes and obvious audio loops wake light sleepers. Hushfield layers real recordings with softened highs and steady room tone, designed to settle in the background while you drift off.",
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
    title: "Ambient Soundscapes for Focus & Deep Work",
    placesHeading: "Best Places for Focus",
    mixerHeading: "Preview your focus room",
    cardSummary: "Zero-lyric café rain, quiet office tone, and waterfall brown noise.",
    h1: "Steady ambient rooms for uninterrupted focus.",
    metaDesc:
      "Ad-free ambient soundscapes for focus and deep work. Preview café rain, quiet office tone, and waterfall brown noise in your browser or screen-off app.",
    defaultPlace: "empty-office-rain-outside",
    intents: ["focus"],
    mode: "focus",
    intro:
      "Silence can feel stark, while music with lyrics pulls at verbal attention. Hushfield pairs architectural room tone, distant rain, and soft café murmur to anchor your workspace.",
    highlights: [
      "Zero-lyric acoustic backdrops for writing, coding, and reading",
      "Blend up to four layers, add brown noise or soften café chatter",
      "Pair any room with the 5 to 30 minute Focus Timer in your browser"
    ],
    faqs: [
      {
        q: "Which Place is best for solo desk work?",
        a: "Empty Office, Rain Outside offers clean architectural room tone, while Corner Table, Rain Outside adds gentle café movement."
      },
      {
        q: "Can I save my custom focus mix?",
        a: "Yes. Copy a preview link for your mix in the browser, or save custom mixes on-device in the iOS and Android app."
      }
    ]
  },
  {
    id: "relax",
    slug: "relax",
    title: "Relaxing Nature & Fireside Soundscapes",
    placesHeading: "Best Places for Relaxation",
    mixerHeading: "Preview your relaxation room",
    cardSummary: "Hearth firelight, woodland streams, and coastal surf.",
    h1: "Relaxing soundscapes to unwind quietly.",
    metaDesc:
      "Preview relaxing nature and fireside soundscapes: hearth fire, woodland streams, and coastal surf. Ad-free 30-min daily web listening and offline mobile playback.",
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
    title: "Acoustic Noise Masking for Sleep & Traffic",
    placesHeading: "Best Places for Noise Masking",
    mixerHeading: "Preview your noise-masking room",
    cardSummary: "Deep brown noise, waterfall roar, and steady air-conditioner hum.",
    h1: "Acoustic noise masking for traffic and thin walls.",
    metaDesc:
      "Mask street traffic and noisy neighbors with deep brown noise, waterfall roar, and air-conditioner hum. Ad-free preview and screen-off mobile playback.",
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
    placesHeading: "Best Places for Studying",
    mixerHeading: "Preview your study room",
    cardSummary: "Rain, café ambience, and soft brown noise for study sessions.",
    h1: "Background noise for studying that holds focus.",
    metaDesc:
      "Preview ad-free background noise for studying (rain, café ambience, and soft brown noise) plus a 5 to 30 minute focus timer. No account required.",
    defaultPlace: "corner-table-rain-outside",
    intents: ["focus"],
    mode: "focus",
    intro:
      "Studying or working from home often swings between distracting chatter and sterile quiet. Hushfield gives you tactile control over four sound layers so you can dial in just enough texture to stay locked in.",
    highlights: [
      "Café murmur, rain on windows, and soft brown noise in one mixer",
      "Shareable preview links for study groups and Notion dashboards",
      "Pair with the interactive 5 to 30 minute Focus Timer"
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
    title: "Calm Alternative Without Account Walls",
    cardSummary: "Atmospheric rooms and 4-layer mixing without onboarding walls.",
    h1: "An ad-free Calm alternative with no account.",
    metaDesc:
      "Looking for a Calm alternative without mandatory accounts or courses? Preview Hushfield's ad-free ambient sleep rooms on web, iOS, and Android.",
    defaultPlace: "apartment-after-midnight",
    mode: "sleep",
    summary:
      "Calm centers on guided meditations and sleep stories, with listening tied to an account. Hushfield stays focused on atmospheric rain, brown noise, and a 4-layer sound mixer.",
    rows: [
      ["Getting started", "Account sign-up and onboarding", "No account required"],
      ["Primary focus", "Guided meditation, stories & courses", "Curated ambient Places & 4-layer mixing"],
      ["Interactive browser preview", "Web listening without a layer mixer", "30-min/day interactive 4-layer mixer"],
      ["Listening history & mixes", "Synced to cloud account", "Kept on-device (no account)"],
      ["Platforms", "iOS, Android, Web", "iOS & Android app (plus browser preview)"]
    ]
  },
  {
    slug: "noisli-alternative",
    competitor: "Noisli",
    title: "Noisli Alternative With Mobile Sleep Timer",
    cardSummary: "Illustrated ambient Places and an all-night mobile fade timer.",
    h1: "A calmer Noisli alternative for mobile and web.",
    metaDesc:
      "Compare Hushfield vs Noisli. Step into illustrated ambient Places, blend 4 sound layers, and use a 15m to 2h mobile fade-out timer with screen-off playback.",
    defaultPlace: "corner-table-rain-outside",
    mode: "focus",
    summary:
      "Noisli offers browser soundboards for desk productivity. Hushfield pairs tactile 4-layer mixing with illustrated Places and a mobile sleep timer for iOS and Android.",
    rows: [
      ["Primary experience", "Browser soundboard, with free-plan limits", "iOS & Android app (30 min/day web listening)"],
      ["Sound experience", "Icon grid soundboard", "Illustrated, curated Places + 4-layer mixer"],
      ["Color noise options", "Audio tracks", "Deep & Soft Brown Noise in-app + Noise Lab preview on web"],
      ["Bedtime fade-out timer", "In-browser timer", "15m to 2h gradual fade-out in iOS & Android app"],
      ["Pricing", "Freemium subscription", "Free to download; optional Pro Access (3-day free trial on iOS Annual)"]
    ]
  },
  {
    slug: "portal-alternative",
    competitor: "Portal",
    title: "Portal App Alternative for iOS & Android",
    cardSummary: "Place-based ambient rooms on both iPhone and Android.",
    h1: "A Portal alternative for iOS, Android, and web.",
    metaDesc:
      "Love Portal's place-based escapes but need Android support, 4-layer mixing, or a live browser preview? Try Hushfield free with no account or ads.",
    defaultPlace: "the-waters-edge",
    mode: "sleep",
    summary:
      "Portal brings place-based nature escapes to Apple platforms. Hushfield brings place-based ambient rooms to both iPhone and Android with a live 4-layer browser preview.",
    rows: [
      ["Supported platforms", "Apple platforms", "iOS & Android app (plus browser preview)"],
      ["Try in browser first", "No browser audio preview", "30 min/day audio & 4-layer mixer"],
      ["Custom layer mixing", "Fixed destination mixes", "Blend up to 4 layers at custom levels"],
      ["Brown & color noise", "Nature escapes only", "Deep & Soft Brown Noise in-app + Noise Lab demo on web"],
      ["Custom mixes", "Fixed destination mixes", "Saved on-device in app; shareable preview links on web"]
    ]
  }
]);
