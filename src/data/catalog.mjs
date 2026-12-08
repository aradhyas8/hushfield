export const INTENTS = Object.freeze([
  {
    id: "sleep",
    name: "Sleep",
    short: "Drift into restful, undisturbed quiet",
    description:
      "Sheltered, low-transient atmospheres built for falling asleep and staying asleep, pairable in the mobile app with a 15-minute to 2-hour gradual fade-out timer."
  },
  {
    id: "focus",
    name: "Focus",
    short: "Clear soundscapes for deep concentration",
    description:
      "Steady, non-intrusive rooms and rain-washed workspaces that hold attention without lyrics or sudden shifts."
  },
  {
    id: "relax",
    name: "Relax",
    short: "Calm your mind and gently unwind",
    description:
      "Warm fireside rooms, coastal surf, and woodland streams designed for reading, winding down, or taking a quiet pause."
  },
  {
    id: "mask",
    name: "Mask Noise",
    short: "Shelter from background distractions",
    description:
      "Weighted brown noise, steady ventilation, and rain on glass tuned to soften street traffic, voices, and household noise."
  }
]);

export const PLACES = Object.freeze([
  {
    id: "apartment-after-midnight",
    name: "Apartment After Midnight",
    seoTitle: "Apartment After Midnight · Bedroom Rain & AC",
    metaDesc:
      "Bedroom rain on window glass with steady air conditioner hum. Listen ad-free for 30 min daily in browser, or play screen-off on iOS and Android.",
    short: "Rain on glass with gentle ventilation",
    desc: "Rain trickles against the bedroom window while a low air unit hums steadily in the background. A calm, sheltered late-night atmosphere designed for deep sleep.",
    intent: "sleep",
    also: ["relax"],
    duration: "All-night safe",
    layers: [
      ["rainy-window", 0.64],
      ["air-conditioner", 0.28]
    ]
  },
  {
    id: "top-floor-in-the-rain",
    name: "Top Floor in the Rain",
    seoTitle: "Top Floor in the Rain · Attic Rain Soundscape",
    metaDesc:
      "Heavy attic rain drumming overhead with quiet indoor airflow. Preview this sheltered sleep and masking room ad-free, or play screen-off in Hushfield.",
    short: "Heavy overhead rain with quiet ventilation",
    desc: "Heavy rain drums across an attic ceiling, supported by quiet indoor airflow to keep outside distractions away.",
    intent: "sleep",
    also: ["mask", "focus"],
    duration: "All-night safe",
    layers: [
      ["heavy-rain-on-roof", 0.68],
      ["air-conditioner", 0.26]
    ]
  },
  {
    id: "room-above-a-wet-street",
    name: "Room Above a Wet Street",
    seoTitle: "Room Above a Wet Street · City Rain & Traffic",
    metaDesc:
      "Wet city street rain and distant tire wash balanced with indoor AC airflow. Preview this ad-free ambient room for focus or sleep on web, iOS, and Android.",
    short: "Rainy street traffic with indoor airflow",
    desc: "Cars sweep across wet asphalt below, their tire spray softened by distance and rain. Inside, a steady air conditioner grounds the room in quiet focus.",
    intent: "mask",
    also: ["sleep"],
    duration: "Workday / all-night",
    layers: [
      ["city-traffic-rain", 0.56],
      ["air-conditioner", 0.48]
    ]
  },
  {
    id: "empty-office-rain-outside",
    name: "Empty Office, Rain Outside",
    seoTitle: "Empty Office, Rain Outside · Focus Ambience",
    metaDesc:
      "Quiet empty office room tone paired with steady night rain on the windows. Preview this ad-free focus soundscape in your browser or screen-off mobile app.",
    short: "Quiet office floor with night rain",
    desc: "A silent workspace late in the evening, filled with muted air ventilation and steady rain against the windows. A clean, spacious backdrop for prolonged focus.",
    intent: "focus",
    also: [],
    duration: "Full workday",
    layers: [
      ["quiet-office-room", 0.56],
      ["city-rain-night", 0.5]
    ]
  },
  {
    id: "below-the-falls",
    name: "Below the Falls",
    seoTitle: "Below the Falls · Waterfall & Brown Noise",
    metaDesc:
      "Canyon waterfall roar grounded by deep brown noise for dense acoustic masking. Preview ad-free in your browser or run screen-off on iOS and Android.",
    short: "Waterfall roar grounded by deep noise",
    desc: "A continuous canyon waterfall underpinned by weighted sub-bass brown noise. A dense, immovable wall of sound built to mask background disruptions completely.",
    intent: "focus",
    also: ["mask", "sleep"],
    duration: "Full workday / all-night",
    layers: [
      ["distant-waterfall", 0.68],
      ["deep-brown-noise", 0.3]
    ]
  },
  {
    id: "fireside-rain-on-the-glass",
    name: "Fireside, Rain on the Glass",
    seoTitle: "Fireside, Rain on the Glass · Cabin Ambience",
    metaDesc:
      "Cozy cabin fireplace crackle with gentle rain tapping on window glass. Preview this ad-free relaxation room in your browser or screen-off in Hushfield.",
    short: "Hearth fire with rain against glass",
    desc: "A settled cabin fire glows with low warmth and gentle embers while rain taps against nearby glass. An intimate, sheltering atmosphere for relaxation.",
    intent: "relax",
    also: ["sleep"],
    duration: "1 to 3 hours / all-night safe",
    layers: [
      ["rainy-window", 0.62],
      ["fireplace-crackle", 0.54]
    ]
  },
  {
    id: "streamside-fire-at-dusk",
    name: "Streamside Fire at Dusk",
    seoTitle: "Streamside Fire at Dusk · Stream & Campfire",
    metaDesc:
      "Woodland stream over pebbles with campfire crackle and evening crickets. Preview this ad-free nature soundscape in browser or offline in Hushfield.",
    short: "Woodland stream, campfire crackle, and crickets",
    desc: "Fast water ripples over stream pebbles alongside the gentle crackle of an outdoor fire. Subtle evening crickets add depth to a peaceful dusk setting.",
    intent: "relax",
    also: [],
    duration: "30 to 120 minutes",
    layers: [
      ["forest-stream", 0.62],
      ["fireplace-crackle", 0.44],
      ["subtle-crickets", 0.22]
    ]
  },
  {
    id: "corner-table-rain-outside",
    name: "Corner Table, Rain Outside",
    seoTitle: "Corner Table, Rain Outside · Rainy Café Room",
    metaDesc:
      "Rainy coffee shop murmur with night rain on windows and soft indoor airflow. Preview this ad-free study and focus room in browser or screen-off app.",
    short: "Café murmur and rain against windows",
    desc: "Indistinct café conversations and soft movement blend with rain falling outside the window. A gentle indoor air hum ties the room into a cozy workspace.",
    intent: "relax",
    also: ["focus"],
    duration: "1 to 3 hours",
    layers: [
      ["coffee-shop-murmur", 0.58],
      ["city-rain-night", 0.52],
      ["air-conditioner", 0.24]
    ]
  },
  {
    id: "the-waters-edge",
    name: "The Water's Edge",
    seoTitle: "The Water's Edge · Breaking Ocean Waves",
    metaDesc:
      "Breaking ocean waves at the shoreline layered over distant rolling surf. Listen ad-free for 30 min daily in browser or play screen-off in Hushfield.",
    short: "Breaking shoreline waves and distant surf",
    desc: "Individual waves crash and foam at the tideline against an unbroken backdrop of distant rolling surf. Two oceanic layers moving in natural harmony.",
    intent: "relax",
    also: [],
    duration: "20 to 90 minutes",
    layers: [
      ["close-ocean-waves", 0.62],
      ["distant-ocean-surf", 0.46]
    ]
  },
  {
    id: "dunes-after-dark",
    name: "Dunes After Dark",
    seoTitle: "Dunes After Dark · Night Surf & Crickets",
    metaDesc:
      "Coastal dunes at night with distant ocean swell and delicate meadow crickets. Preview this ad-free evening soundscape in browser or screen-off mobile app.",
    short: "Distant ocean swell with night crickets",
    desc: "A soft, continuous ocean swell heard from coastal dunes under the night sky. Rhythmic crickets in the grass provide a delicate foreground texture.",
    intent: "relax",
    also: [],
    duration: "30 to 120 minutes",
    layers: [
      ["distant-ocean-surf", 0.62],
      ["subtle-crickets", 0.24]
    ]
  },
  {
    id: "storm-on-the-roof",
    name: "Storm on the Roof",
    seoTitle: "Storm on the Roof · Rain & Distant Thunder",
    metaDesc:
      "Heavy rain on an attic roof with soft, distant rolling thunder and zero harsh claps. Preview ad-free in your browser or play screen-off in Hushfield.",
    short: "Overhead rain with distant rolling thunder",
    desc: "Resonant rain across an attic roof, enveloped by city downpour and distant, gentle thunder without startling transients.",
    intent: "relax",
    also: [],
    duration: "20 to 45 minutes only",
    layers: [
      ["heavy-rain-on-roof", 0.64],
      ["city-rain", 0.44],
      ["distant-thunder", 0.26]
    ]
  },
  {
    id: "under-the-surface",
    name: "Three Metres Down",
    seoTitle: "Three Metres Down · Underwater Currents",
    metaDesc:
      "Submerged freshwater currents gliding over stone with muffled depth and faint bubbles. Preview this ad-free underwater soundscape in browser or mobile app.",
    short: "Submerged freshwater currents and gentle bubbles",
    desc: "An isolated underwater atmosphere where water glides over submerged limestone, leaving muffled currents and faint bubbles.",
    intent: "relax",
    also: [],
    duration: "15 to 30 minutes",
    layers: [["underwater-ambience", 0.7]]
  }
]);

export const SOUNDS = Object.freeze({
  "air-conditioner": {
    name: "Air Conditioner",
    seoTitle: "Air Conditioner Hum Sound · Ambient Layer",
    metaDesc:
      "Steady air conditioner hum and indoor airflow to smooth household noise. Listen ad-free for 30 min daily, mix 4 stems, or play screen-off.",
    short: "Steady wall-unit hum and airflow",
    category: "Mechanical & Room",
    calDb: -8,
    character: "Warm low-mid hum with consistent indoor air texture, ideal for smoothing sudden household sounds."
  },
  "deep-brown-noise": {
    name: "Deep Brown Noise",
    seoTitle: "Deep Brown Noise · Sub-Bass Masking Sound",
    metaDesc:
      "Heavy sub-bass brown noise with rolled-off highs to mask traffic and low thuds. Preview ad-free in your browser, mix with rain, or play screen-off.",
    short: "Heavy sub-bass noise with gentle modulation",
    category: "Color Noise",
    calDb: -9.9,
    character: "Weighted low-frequency rumble with rolled-off highs, built to mask street traffic and low thuds."
  },
  "soft-brown-noise": {
    name: "Soft Brown Noise",
    seoTitle: "Soft Brown Noise · Gentle Ambient Layer",
    metaDesc:
      "Gentle, breathable brown noise with slow modulation that softens room silence. Preview ad-free in your browser, layer with rain, or play screen-off.",
    short: "Gentle brown noise with slow modulation",
    category: "Color Noise",
    calDb: -9.9,
    character: "A lighter, breathable brown noise curve that softens harsh room silence without feeling heavy."
  },
  "pink-noise": {
    name: "Pink Noise",
    seoTitle: "Pink Noise · Balanced Sleep & Focus Sound",
    metaDesc:
      "Balanced, natural pink noise with softer highs than white noise for sleep, studying, and masking distractions. Listen ad-free for 30 min daily or mix 4 layers.",
    short: "Warm, balanced full-spectrum noise bed",
    category: "Color Noise",
    calDb: -7.5,
    character:
      "An even noise profile with balanced energy across all frequencies and subtle analogue warmth. Smooth and immersive with no harsh high-end bite."
  },
  "white-noise": {
    name: "White Noise",
    seoTitle: "White Noise · Full-Spectrum Masking Sound",
    metaDesc:
      "Crisp, even full-spectrum white noise for masking sudden voices, street noise, and sharp household sounds. Listen ad-free for 30 min daily or use Noise Lab.",
    short: "Crisp, bright full-frequency static",
    category: "Color Noise",
    calDb: -7.2,
    character:
      "A bright, open static with smooth energy extending through the high frequencies. Sourced from analog receiver static for a natural, airy masking texture."
  },
  "city-rain-night": {
    name: "Midnight City Rain",
    seoTitle: "Midnight City Rain Sound · Nocturnal Rain",
    metaDesc:
      "Even, nocturnal city rain with soft urban reverb and zero sharp droplets. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Night rain over quiet city streets",
    category: "Rain & Storms",
    calDb: -4.1,
    character: "Even, mid-density nocturnal rainfall with soft urban reverb and zero sharp droplets."
  },
  "coffee-shop-murmur": {
    name: "The Corner Café",
    seoTitle: "The Corner Café · Coffee Shop Murmur Sound",
    metaDesc:
      "Warm coffee shop murmur with indistinct chatter and soft porcelain movement for solo focus. Preview ad-free in browser, mix 4 layers, or play screen-off.",
    short: "Warm café chatter and gentle movement",
    category: "Indoor Spaces",
    calDb: -4.4,
    character: "Unintelligible background conversation and subtle porcelain movement that keeps solitary work feeling grounded."
  },
  "distant-ocean-surf": {
    name: "Shoreline in the Distance",
    seoTitle: "Shoreline in the Distance · Distant Ocean Surf",
    metaDesc:
      "Continuous distant ocean surf rolling over pebbles with softened foam. Listen ad-free for 30 min daily, mix 4 sounds, or play screen-off.",
    short: "Continuous ocean surf rolling over pebbles",
    category: "Water & Coast",
    calDb: -4.3,
    character: "Broad, slow-breathing coastal swell with softened foam and no sudden wave crashes."
  },
  "distant-waterfall": {
    name: "Waterfall Across the Valley",
    seoTitle: "Waterfall Across the Valley · Waterfall Sound",
    metaDesc:
      "Smooth canyon waterfall roar as a natural alternative to white noise. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Smooth waterfall roar filtered across a canyon",
    category: "Water & Coast",
    calDb: -7.9,
    character: "Full-spectrum natural rushing water filtered by distance into a steady, grounding blanket."
  },
  "distant-thunder": {
    name: "Storm Beyond the Hills",
    seoTitle: "Storm Beyond the Hills · Distant Thunder Sound",
    metaDesc:
      "Low, distant rolling thunder shaped without startling cracks or sudden peaks. Preview this ad-free storm layer, blend with rain, or play screen-off.",
    short: "Low thunder rolling across distant hills",
    category: "Rain & Storms",
    calDb: -6.6,
    character: "Softly rolling low-frequency thunder shaped without startling cracks or sudden peaks."
  },
  "fireplace-crackle": {
    name: "Firelight",
    seoTitle: "Firelight · Hearth Fireplace Crackle Sound",
    metaDesc:
      "Close hearth fireplace crackle with gentle ember pops and low wooden draft. Listen ad-free for 30 min daily, mix with rain, or play screen-off.",
    short: "Settled hearth fire with gentle crackles",
    category: "Fire & Warmth",
    calDb: -8.6,
    character: "Close, intimate hearth warmth with organic ember pops and a low wooden draft."
  },
  "heavy-rain-on-roof": {
    name: "Rain on the Roof",
    seoTitle: "Rain on the Roof · Heavy Roof Rain Sound",
    metaDesc:
      "Dense heavy rain drumming against an attic roof with natural enclosure. Listen ad-free for 30 min daily, mix 4 sounds, or play screen-off.",
    short: "Heavy rain drumming against the roof",
    category: "Rain & Storms",
    calDb: -5.7,
    character: "Dense overhead rain texture with natural acoustic enclosure, ideal for attic or top-floor rooms."
  },
  "quiet-office-room": {
    name: "Office After Hours",
    seoTitle: "Office After Hours · Quiet Office Room Tone",
    metaDesc:
      "Clean architectural office room tone and soft HVAC airflow for structured deep work. Preview ad-free in browser, layer with rain, or play screen-off.",
    short: "Muted room tone of an empty office",
    category: "Indoor Spaces",
    calDb: -8,
    character: "Clean architectural room tone and soft HVAC air movement for structured deep work."
  },
  "subtle-crickets": {
    name: "Crickets After Dusk",
    seoTitle: "Crickets After Dusk · Evening Crickets Sound",
    metaDesc:
      "Delicate evening crickets across a meadow, set back in the mix without shrillness. Listen ad-free for 30 min daily, or play screen-off.",
    short: "Delicate evening crickets across a meadow",
    category: "Nature & Night",
    calDb: -7.9,
    character: "Warm nighttime insect chorus set back in the mix to add outdoor depth without shrillness."
  },
  "underwater-ambience": {
    name: "Below the Surface",
    seoTitle: "Below the Surface · Underwater Ambience Sound",
    metaDesc:
      "Deeply filtered underwater ambience with muted currents gliding over stone. Listen ad-free for 30 min daily, mix 4 stems, or play screen-off.",
    short: "Muted water currents moving over stone",
    category: "Water & Coast",
    calDb: -8,
    character: "Deeply filtered submerged water flow where high frequencies disappear into quiet weight."
  },
  "city-rain": {
    name: "Rain Across the Rooftops",
    seoTitle: "Rain Across the Rooftops · Exterior Rain Sound",
    metaDesc:
      "Wide, airy rain softened across city rooftops that blends naturally beneath window layers. Preview ad-free in browser, mix 4 stems, or play screen-off.",
    short: "Distant rain softened across rooftops",
    category: "Rain & Storms",
    calDb: -1.4,
    character: "Wide, airy exterior rainfall that blends naturally beneath closer window or roof layers."
  },
  "city-traffic-rain": {
    name: "Traffic in the Rain",
    seoTitle: "Traffic in the Rain · Wet Tires Rain Sound",
    metaDesc:
      "Distant wet-asphalt tire wash softened by steady rainfall for a familiar urban backdrop. Preview ad-free in browser, mix 4 layers, or play screen-off.",
    short: "Wet tires hissing over soaked roads",
    category: "Rain & Storms",
    calDb: -7.9,
    character: "Distant wet-asphalt tire wash softened by rain, a familiar urban bedtime backdrop."
  },
  "close-ocean-waves": {
    name: "Breaking Waves",
    seoTitle: "Breaking Waves · Close Ocean Waves Sound",
    metaDesc:
      "Natural breaking ocean waves rising and receding along the shoreline with quiet intervals. Preview ad-free in browser, mix 4 layers, or play screen-off.",
    short: "Waves breaking close with quiet intervals",
    category: "Water & Coast",
    calDb: -0.9,
    character: "Natural rhythmic surf rising and receding along the shoreline."
  },
  "forest-stream": {
    name: "Stream in the Woods",
    seoTitle: "Stream in the Woods · Woodland Stream Sound",
    metaDesc:
      "Shallow woodland stream rippling over stones and pebbles to balance fire or night air. Preview ad-free in browser, mix 4 layers, or play screen-off.",
    short: "Shallow woodland stream rippling over stones",
    category: "Water & Coast",
    calDb: -1,
    character: "Bright, lively freshwater movement across pebbles, balancing warm fire or night air."
  },
  "rainy-window": {
    name: "Rain on the Window",
    seoTitle: "Rain on the Window · Rain on Glass Sound",
    metaDesc:
      "Intimate close-mic rain tapping against window glass for a sheltered indoor backdrop. Preview ad-free in browser, mix 4 layers, or play screen-off.",
    short: "Rain tapping close against window glass",
    category: "Rain & Storms",
    calDb: -5.1,
    character: "Intimate, close-mic rainfall against glass panes: sheltered, cozy, and unmistakably indoor."
  },
  "soft-wind": {
    name: "Low Wind",
    seoTitle: "Low Wind · Deep Open-Air Breeze Sound",
    metaDesc:
      "Slow-moving low-frequency wind that adds open-air breath between rain, fire, or noise layers. Preview ad-free in browser, mix 4 stems, or play screen-off.",
    short: "Deep, low rush of open air",
    category: "Nature & Night",
    calDb: -8,
    character: "Slow-moving low-frequency breeze that adds open-air breath between other layers."
  },
  "box-fan": {
    name: "Box Fan",
    seoTitle: "Box Fan Sound · Steady Airflow & Motor Hum",
    metaDesc:
      "Continuous box fan airflow with low motor hum and subtle housing vibration for sleep and focus. Listen ad-free for 30 min daily or mix 4 layers.",
    short: "Steady box fan airflow and hum",
    category: "Mechanical & Room",
    calDb: -9.4,
    character: "A continuous wash of air with a low motor hum and subtle housing vibration. Close and mechanical, with small physical irregularities throughout."
  },
  "oscillating-fan": {
    name: "Oscillating Fan",
    seoTitle: "Oscillating Fan Sound · Rhythmic Bedroom Airflow",
    metaDesc:
      "Rhythmic oscillating fan breeze sweeping across the room with gentle mechanical turns. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Periodic fan breeze sweeping back and forth",
    category: "Mechanical & Room",
    calDb: -8.8,
    character: "A rhythmic wash of air that swells and fades as the fan head sweeps across the room. Subtle mechanical clicks mark each turn point within the quiet room tone."
  },
  "night-train": {
    name: "Night Train",
    seoTitle: "Night Train Sound · Rhythmic Rail Rumble",
    metaDesc:
      "Deep hypnotic night train carriage roll and steady rail-joint rhythm for sleep and focus. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Rhythmic train rumble over rail joints",
    category: "Mechanical & Room",
    calDb: -5.7,
    character: "A deep, hypnotic carriage roll marked by the steady click-clack of rail joints beneath the floor. A low-frequency mechanical rhythm with no sudden stops or sounds."
  },
  "crowd-murmur": {
    name: "A Room Full of Voices",
    seoTitle: "A Room Full of Voices · Diffused Crowd Murmur",
    metaDesc:
      "Diffused crowd murmur smoothed by high-arched hall acoustics for grounded solo focus. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Diffused crowd murmur in a grand hall",
    category: "Indoor Spaces",
    calDb: -7.7,
    character: "A vast, continuous hum of voices smoothed together by high arched architecture. Footsteps and distant movement diffuse into an even, comforting acoustic texture."
  },
  "quiet-library": {
    name: "The Reading Room",
    seoTitle: "The Reading Room · Quiet Library Ambience",
    metaDesc:
      "Hushed library reading room tone with subtle page turns and long natural decay for deep study. Listen ad-free for 30 min daily or play screen-off.",
    short: "Still reading room with subtle movement",
    category: "Indoor Spaces",
    calDb: -1.1,
    character: "An expansive, hushed room tone with long natural decay. Occasional delicate sounds—a turning page, a distant step—drift across the deep, quiet interior."
  },
  "distant-night-city-hum": {
    name: "City Beyond the Window",
    seoTitle: "City Beyond the Window · Distant Night City Hum",
    metaDesc:
      "Distant low-frequency night city atmosphere with faint trains and thinned traffic. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Soft urban hum after dark",
    category: "Indoor Spaces",
    calDb: -8.5,
    character: "A distant, low-frequency city atmosphere recorded from a rooftop late at night. Faint trains and thinned traffic merge into a continuous, unobtrusive drone."
  },
  "forest-after-rain": {
    name: "Canopy After Rain",
    seoTitle: "Canopy After Rain · Woodland Water Droplets",
    metaDesc:
      "Clear rainwater droplets falling from forest leaves onto wet ground after a storm. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Rainwater dripping slowly from tree canopy",
    category: "Rain & Storms",
    calDb: -3.6,
    character: "Clear water droplets falling from leaves onto wet forest ground after a storm has passed. Each drop lands cleanly against open, quiet woodland air."
  },
  "heavy-rain": {
    name: "Downpour",
    seoTitle: "Downpour · Dense Heavy Rain Soundscape",
    metaDesc:
      "Continuous heavy rain downpour with rich low-end body for sleep and noise masking. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Dense, roaring downpour with heavy body",
    category: "Rain & Storms",
    calDb: -2.6,
    character: "A continuous, immersive deluge where individual drops blend into a unified roar. The heavy low-end body surges and recedes with the intensity of the storm."
  },
  "soft-rain": {
    name: "Rain on Flagstone",
    seoTitle: "Rain on Flagstone · Gentle Garden Rain Sound",
    metaDesc:
      "Gentle spring rain falling onto garden flagstones and grass in calm air. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Light rain on garden stones and grass",
    category: "Rain & Storms",
    calDb: -1,
    character: "A gentle spring shower falling onto cottage flagstones and garden grass. Crisp stone impacts mingle with soft, absorbed patters in steady calm air."
  },
  "forest-at-night": {
    name: "Forest After Dark",
    seoTitle: "Forest After Dark · Nighttime Woods Ambience",
    metaDesc:
      "Peaceful old-growth forest floor at night with light breeze and distant owl calls. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Quiet nighttime woods with distant wildlife",
    category: "Nature & Night",
    calDb: -8,
    character: "A peaceful old-growth forest floor late at night. Light breezes stir undergrowth between sparse canopy drips and distant, isolated owl calls."
  },
  "wind-through-trees": {
    name: "Wind in the Canopy",
    seoTitle: "Wind in the Canopy · Breeze Through Trees",
    metaDesc:
      "Steady atmospheric breeze moving gently through hillside trees for calm relaxation. Listen ad-free for 30 min daily, mix 4 layers, or play screen-off.",
    short: "Breeze moving gently through hillside trees",
    category: "Nature & Night",
    calDb: -9.6,
    character: "A steady, atmospheric movement of air through a grove of hillside trees. Low air currents carry a soft, continuous rustle through the branches."
  },
  "soft-synth-pad": {
    name: "Soft Tone",
    seoTitle: "Soft Tone · Warm Ambient Synthesizer Sustain",
    metaDesc:
      "Breathy, low-filtered analog synthesizer sustain held in warm reverb for calm focus and sleep. Listen ad-free for 30 min daily or play screen-off.",
    short: "Slow, warm ambient synthesizer sustain",
    category: "Ambient & Tonal",
    calDb: -8,
    character: "A breathy, low-filtered analog synthesizer tone held within an expansive reverb. Warm, continuous, and free of sharp edges or harmonic movement."
  }
});

export function getClientCatalog() {
  return {
    places: PLACES,
    sounds: Object.fromEntries(
      Object.entries(SOUNDS).map(([id, s]) => [
        id,
        {
          name: s.name,
          short: s.short,
          ...(s.synth ? { synth: s.synth } : {}),
          ...(s.thumb ? { thumb: s.thumb } : {}),
          ...(Number.isFinite(s.calDb) ? { calDb: s.calDb } : {})
        }
      ])
    )
  };
}
