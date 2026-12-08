export const USE_CASES = Object.freeze([
  {
    id: "sleep",
    slug: "sleep",
    title: "Ambient Sounds for Sleep",
    h1: "Ambient places built for quiet nights.",
    metaDesc:
      "Listen to rain on glass, gentle ventilation, and deep brown noise in your browser. Take Hushfield to bed on iPhone and Android with a fade-out sleep timer.",
    defaultPlace: "apartment-after-midnight",
    intents: ["sleep"],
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
        a: "No. Both the web player and the mobile app let you start listening immediately without creating an account."
      }
    ]
  },
  {
    id: "focus",
    slug: "focus",
    title: "Ambient Soundscapes for Focus",
    h1: "Steady rooms for uninterrupted focus.",
    metaDesc:
      "Play café rain, empty office room tone, and waterfall brown noise online with no account or ads. Built for deep work and reading.",
    defaultPlace: "empty-office-rain-outside",
    intents: ["focus"],
    intro:
      "Silence can feel stark, while music with lyrics pulls at verbal attention. Hushfield pairs architectural room tone, distant rain, and soft café murmur to anchor your workspace.",
    highlights: [
      "Zero-lyric acoustic backdrops for writing, coding, and reading",
      "Blend up to four layers—add brown noise or soften café chatter",
      "Pair with our free Pomodoro Focus Timer right in your browser"
    ],
    faqs: [
      {
        q: "Which Place is best for solo desk work?",
        a: "Empty Office, Rain Outside offers clean architectural room tone, while Corner Table, Rain Outside adds gentle café movement."
      },
      {
        q: "Can I save my custom focus mix?",
        a: "Yes—copy a shareable room link in your browser, or save custom mixes on-device in the iOS and Android app."
      }
    ]
  },
  {
    id: "relax",
    slug: "relax",
    title: "Relaxing Nature & Fireside Soundscapes",
    h1: "Unwind in a quieter room.",
    metaDesc:
      "Step into hearth firelight, woodland streams, and coastal surf in your browser. No ads, no account, and no time limit.",
    defaultPlace: "fireside-rain-on-the-glass",
    intents: ["relax"],
    intro:
      "Whether you are reading after work or taking twenty minutes away from screens, Hushfield's relaxing Places pair warm foreground textures with calm ambient depth.",
    highlights: [
      "Fireside rain, woodland streams, coastal dunes, and distant thunder",
      "Adjustable layer levels so crackles or surf never overpower the room",
      "Free to play in-browser or offline on mobile"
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
      "Mask street traffic, hallway footsteps, and household noise using deep brown noise, waterfall roar, and steady air-conditioner hum.",
    defaultPlace: "below-the-falls",
    intents: ["mask"],
    intro:
      "Thin walls and wet city streets carry low-frequency rumble that standard white noise struggles to cover. Hushfield combines weighted brown noise, steady ventilation, and dense rainfall to smooth out background disruptions.",
    highlights: [
      "Weighted low-frequency layers (Deep Brown Noise, Waterfall, Air Conditioner)",
      "Customizable 4-layer balance to match the noise in your room",
      "Non-medical acoustic masking with zero tracking or ads"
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
      "Free study soundscapes combining rain, café ambience, and soft brown noise. No login, no ads, plus a built-in focus timer.",
    defaultPlace: "corner-table-rain-outside",
    intents: ["focus", "relax"],
    intro:
      "Studying or working from home often swings between distracting chatter and sterile quiet. Hushfield gives you tactile control over four sound layers so you can dial in just enough texture to stay locked in.",
    highlights: [
      "Café murmur, rain on windows, and soft brown noise in one mixer",
      "Shareable mix links for study groups and Notion dashboards",
      "Pair directly with the Hushfield Focus Timer"
    ],
    faqs: [
      {
        q: "Can I embed a study room in Notion?",
        a: "Yes. Any Hushfield mix can be embedded via our clean /embed/ player or opened as a distraction-free room link."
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
      "Looking for a Calm app alternative for sleep and ambient sounds without mandatory accounts, quizzes, or meditation course bloat? Try Hushfield free in your browser.",
    defaultPlace: "apartment-after-midnight",
    summary:
      "Calm is a broad mental-wellness platform built around guided meditations, celebrity sleep stories, and daily check-ins. If you only want atmospheric rain, brown noise, and a customizable sound mixer without signing up, Hushfield stays focused on the room.",
    rows: [
      ["Account required to start", "Yes (onboarding & profile)", "No account required"],
      ["Primary focus", "Guided meditation, stories & courses", "Curated ambient Places & 4-layer mixing"],
      ["Interactive browser mixer", "No full 4-layer web mixer", "Free, unlimited 4-layer web mixer"],
      ["Listening history & mixes", "Synced to cloud account", "Kept on-device (no account)"],
      ["Platforms", "iOS, Android, Web", "iOS, Android, Web"]
    ]
  },
  {
    slug: "noisli-alternative",
    competitor: "Noisli",
    title: "Noisli Alternative With Illustrated Places & Mobile Sleep Timer",
    h1: "A calmer alternative to Noisli.",
    metaDesc:
      "Compare Hushfield and Noisli. Unlimited free browser mixing, illustrated ambient Places, and a native iOS & Android sleep timer with no daily streaming cap.",
    defaultPlace: "corner-table-rain-outside",
    summary:
      "Noisli pioneered browser sound mixing for desk productivity, but caps free listening to 1.5 hours per day and uses a utilitarian icon grid. Hushfield pairs tactile 4-layer mixing with curated atmospheric Places and an all-night mobile sleep timer.",
    rows: [
      ["Free web listening limit", "1.5 hours/day on free plan", "Unlimited browser listening"],
      ["Sound experience", "Icon grid soundboard", "Illustrated, curated Places + 4-layer mixer"],
      ["Real-time noise synthesis", "Limited to audio tracks", "0 KB Brown/Pink/White Noise Lab + real stems"],
      ["Bedtime fade-out timer", "Desktop-oriented timer", "15m–2h gradual fade-out in iOS & Android app"],
      ["Account needed", "Required for free tier", "No account required"]
    ]
  },
  {
    slug: "portal-alternative",
    competitor: "Portal",
    title: "Portal App Alternative for Android, iOS & Web",
    h1: "Place-based ambience on iOS, Android, and Web.",
    metaDesc:
      "Love Portal's place-based escapes but need Android support, custom 4-layer sound mixing, or a live browser preview? Try Hushfield.",
    defaultPlace: "the-waters-edge",
    summary:
      "Portal offers beautiful Apple-only audio-visual nature escapes. Hushfield brings place-based ambient rooms to both iPhone and Android—and lets you customize up to four sound layers or preview every room in your browser before installing.",
    rows: [
      ["Android support", "Apple-only (iOS/Mac/Vision)", "iOS, Android, and Web"],
      ["Try in browser first", "Marketing site only", "Full interactive audio player & mixer on web"],
      ["Custom layer mixing", "Fixed destination mixes", "Blend up to 4 layers at custom levels"],
      ["Color noise synthesis", "Nature escapes only", "Built-in Brown, Pink & White Noise Lab"],
      ["Shareable custom rooms", "No", "Stateless shareable mix URLs & embeds"]
    ]
  }
]);
