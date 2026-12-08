export const INTENTS = Object.freeze([
  {
    id: "sleep",
    name: "Sleep",
    short: "Drift into restful, undisturbed quiet",
    description:
      "Sheltered, low-transient atmospheres built for falling asleep and staying asleep—pairable in the mobile app with a 15-minute to 2-hour gradual fade-out timer."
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
    short: "Heavy overhead rain with quiet ventilation",
    desc: "Heavy rain drums across the ceiling of an attic room, supported by the subtle hum of indoor airflow. An enveloping overhead soundscape that keeps outside distractions away.",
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
    short: "Hearth fire with rain against glass",
    desc: "A settled cabin fire glows with low warmth and gentle embers while rain taps against nearby glass. An intimate, sheltering atmosphere for relaxation.",
    intent: "relax",
    also: ["sleep"],
    duration: "1–3 hours / all-night safe",
    layers: [
      ["rainy-window", 0.62],
      ["fireplace-crackle", 0.54]
    ]
  },
  {
    id: "streamside-fire-at-dusk",
    name: "Streamside Fire at Dusk",
    short: "Woodland stream, campfire crackle, and crickets",
    desc: "Fast water ripples over stream pebbles alongside the gentle crackle of an outdoor fire. Subtle evening crickets add depth to a peaceful dusk setting.",
    intent: "relax",
    also: [],
    duration: "30–120 minutes",
    layers: [
      ["forest-stream", 0.62],
      ["fireplace-crackle", 0.44],
      ["subtle-crickets", 0.22]
    ]
  },
  {
    id: "corner-table-rain-outside",
    name: "Corner Table, Rain Outside",
    short: "Café murmur and rain against windows",
    desc: "Indistinct café conversations and soft movement blend with rain falling outside the window. A gentle indoor air hum ties the room into a cozy workspace.",
    intent: "relax",
    also: ["focus"],
    duration: "1–3 hours",
    layers: [
      ["coffee-shop-murmur", 0.58],
      ["city-rain-night", 0.52],
      ["air-conditioner", 0.24]
    ]
  },
  {
    id: "the-waters-edge",
    name: "The Water's Edge",
    short: "Breaking shoreline waves and distant surf",
    desc: "Individual waves crash and foam at the tideline against an unbroken backdrop of distant rolling surf. Two oceanic layers moving in natural harmony.",
    intent: "relax",
    also: [],
    duration: "20–90 minutes",
    layers: [
      ["close-ocean-waves", 0.62],
      ["distant-ocean-surf", 0.46]
    ]
  },
  {
    id: "dunes-after-dark",
    name: "Dunes After Dark",
    short: "Distant ocean swell with night crickets",
    desc: "A soft, continuous ocean swell heard from coastal dunes under the night sky. Rhythmic crickets in the grass provide a delicate foreground texture.",
    intent: "relax",
    also: [],
    duration: "30–120 minutes",
    layers: [
      ["distant-ocean-surf", 0.62],
      ["subtle-crickets", 0.24]
    ]
  },
  {
    id: "storm-on-the-roof",
    name: "Storm on the Roof",
    short: "Overhead rain with distant rolling thunder",
    desc: "Resonant rain drumming across an attic roof, enveloped by ambient city downpour. Distant, gentle thunder rolls through the background without startling transients.",
    intent: "relax",
    also: [],
    duration: "20–45 minutes only",
    layers: [
      ["heavy-rain-on-roof", 0.64],
      ["city-rain", 0.44],
      ["distant-thunder", 0.26]
    ]
  },
  {
    id: "under-the-surface",
    name: "Three Metres Down",
    short: "Submerged freshwater currents and gentle bubbles",
    desc: "A deeply isolated underwater atmosphere where water glides softly over submerged limestone. Surface sounds vanish, leaving muffled currents and faint passing bubbles.",
    intent: "relax",
    also: [],
    duration: "15–30 minutes",
    layers: [["underwater-ambience", 0.7]]
  }
]);

export const SOUNDS = Object.freeze({
  "air-conditioner": {
    name: "Air Conditioner",
    short: "Steady wall-unit hum and airflow",
    category: "Mechanical & Room",
    character: "Warm low-mid hum with consistent indoor air texture, ideal for smoothing sudden household sounds."
  },
  "deep-brown-noise": {
    name: "Deep Brown Noise",
    short: "Heavy sub-bass noise with gentle modulation",
    category: "Color Noise",
    character: "Weighted low-frequency rumble with rolled-off highs, built to mask street traffic and low thuds."
  },
  "soft-brown-noise": {
    name: "Soft Brown Noise",
    short: "Gentle brown noise with slow modulation",
    category: "Color Noise",
    character: "A lighter, breathable brown noise curve that softens harsh room silence without feeling heavy."
  },
  "city-rain-night": {
    name: "Midnight City Rain",
    short: "Night rain over quiet city streets",
    category: "Rain & Storms",
    character: "Even, mid-density nocturnal rainfall with soft urban reverb and zero sharp droplets."
  },
  "coffee-shop-murmur": {
    name: "The Corner Café",
    short: "Warm café chatter and gentle movement",
    category: "Indoor Spaces",
    character: "Unintelligible background conversation and subtle porcelain movement that keeps solitary work feeling grounded."
  },
  "distant-ocean-surf": {
    name: "Shoreline in the Distance",
    short: "Continuous ocean surf rolling over pebbles",
    category: "Water & Coast",
    character: "Broad, slow-breathing coastal swell with softened foam and no sudden wave crashes."
  },
  "distant-waterfall": {
    name: "Waterfall Across the Valley",
    short: "Smooth waterfall roar filtered across a canyon",
    category: "Water & Coast",
    character: "Full-spectrum natural rushing water filtered by distance into a steady, grounding blanket."
  },
  "distant-thunder": {
    name: "Storm Beyond the Hills",
    short: "Low thunder rolling across distant hills",
    category: "Rain & Storms",
    character: "Softly rolling low-frequency thunder shaped without startling cracks or sudden peaks."
  },
  "fireplace-crackle": {
    name: "Firelight",
    short: "Settled hearth fire with gentle crackles",
    category: "Fire & Warmth",
    character: "Close, intimate hearth warmth with organic ember pops and a low wooden draft."
  },
  "heavy-rain-on-roof": {
    name: "Rain on the Roof",
    short: "Heavy rain drumming against the roof",
    category: "Rain & Storms",
    character: "Dense overhead rain texture with natural acoustic enclosure, ideal for attic or top-floor rooms."
  },
  "quiet-office-room": {
    name: "Office After Hours",
    short: "Muted room tone of an empty office",
    category: "Indoor Spaces",
    character: "Clean architectural room tone and soft HVAC air movement for structured deep work."
  },
  "subtle-crickets": {
    name: "Crickets After Dusk",
    short: "Delicate evening crickets across a meadow",
    category: "Nature & Night",
    character: "Warm nighttime insect chorus set back in the mix to add outdoor depth without shrillness."
  },
  "underwater-ambience": {
    name: "Below the Surface",
    short: "Muted water currents moving over stone",
    category: "Water & Coast",
    character: "Deeply filtered submerged water flow where high frequencies disappear into quiet weight."
  },
  "city-rain": {
    name: "Rain Across the Rooftops",
    short: "Distant rain softened across rooftops",
    category: "Rain & Storms",
    character: "Wide, airy exterior rainfall that blends seamlessly beneath closer window or roof layers."
  },
  "city-traffic-rain": {
    name: "Traffic in the Rain",
    short: "Wet tires hissing over soaked roads",
    category: "Rain & Storms",
    character: "Distant wet-asphalt tire wash softened by rain—a familiar urban bedtime backdrop."
  },
  "close-ocean-waves": {
    name: "Breaking Waves",
    short: "Waves breaking close with quiet intervals",
    category: "Water & Coast",
    character: "Natural rhythmic surf rising and receding along the shoreline."
  },
  "forest-stream": {
    name: "Stream in the Woods",
    short: "Shallow woodland stream rippling over stones",
    category: "Water & Coast",
    character: "Bright, lively freshwater movement across pebbles, balancing warm fire or night air."
  },
  "rainy-window": {
    name: "Rain on the Window",
    short: "Rain tapping close against window glass",
    category: "Rain & Storms",
    character: "Intimate, close-mic rainfall against glass panes—sheltered, cozy, and unmistakably indoor."
  },
  "soft-wind": {
    name: "Low Wind",
    short: "Deep, low rush of open air",
    category: "Nature & Night",
    character: "Slow-moving low-frequency breeze that adds open-air breath between other layers."
  }
});

export function getClientCatalog() {
  return {
    places: PLACES,
    sounds: Object.fromEntries(
      Object.entries(SOUNDS).map(([id, s]) => [id, { name: s.name, short: s.short }])
    )
  };
}
