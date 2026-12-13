// The Running Order (Concept B): editorial schedule keyed to the visitor's local clock.
// Place facts come from catalog.mjs; ids here must exist there (build validates).
export const SCHEDULE = Object.freeze([
  [6, "the-waters-edge"],
  [8, "empty-office-rain-outside"],
  [10, "below-the-falls"],
  [12, "room-above-a-wet-street"],
  [14, "under-the-surface"],
  [16, "corner-table-rain-outside"],
  [18, "streamside-fire-at-dusk"],
  [20, "fireside-rain-on-the-glass"],
  [22, "storm-on-the-roof"],
  [0, "apartment-after-midnight"],
  [2, "top-floor-in-the-rain"],
  [4, "dunes-after-dark"]
]);

export const TONIGHT_HOURS = Object.freeze([18, 20, 22, 0, 2, 4, 6]);

// Shifts from the app's place-shifts, converted to 0-1. `add` shifts are stackable.
export const SHIFTS = Object.freeze({
  "apartment-after-midnight": [
    { id: "heavier-rain", label: "Heavier rain", rules: [{ id: "rainy-window", delta: 0.24, max: 0.95 }] },
    { id: "steadier", label: "Steadier", rules: [{ id: "air-conditioner", delta: 0.25 }, { id: "rainy-window", delta: -0.15 }] },
    { id: "more-distant", label: "More distant", rules: [{ id: "rainy-window", mul: 0.65 }, { id: "air-conditioner", mul: 0.75 }] },
    { id: "distant-city", label: "Distant city", add: { id: "distant-night-city-hum", vol: 0.35 } }
  ],
  "top-floor-in-the-rain": [
    { id: "heavier-rain", label: "Heavier rain", rules: [{ id: "heavy-rain-on-roof", delta: 0.22, max: 0.95 }] },
    { id: "steadier", label: "Steadier", rules: [{ id: "air-conditioner", delta: 0.28 }, { id: "heavy-rain-on-roof", delta: -0.16 }] },
    { id: "more-distant", label: "More distant", rules: [{ id: "heavy-rain-on-roof", mul: 0.65 }, { id: "air-conditioner", mul: 0.75 }] },
    { id: "add-thunder", label: "Distant thunder", add: { id: "distant-thunder", vol: 0.35 } }
  ],
  "room-above-a-wet-street": [
    { id: "less-traffic", label: "Less traffic", rules: [{ id: "city-traffic-rain", delta: -0.26, min: 0.15 }] },
    { id: "heavier-masking", label: "Heavier masking", rules: [{ id: "air-conditioner", delta: 0.25 }] },
    { id: "more-distant", label: "More distant", rules: [{ id: "city-traffic-rain", mul: 0.6 }, { id: "air-conditioner", mul: 0.75 }] },
    { id: "window-rain", label: "Window rain", add: { id: "rainy-window", vol: 0.5 } }
  ],
  "empty-office-rain-outside": [
    { id: "heavier-rain", label: "Heavier rain", rules: [{ id: "city-rain-night", delta: 0.25 }] },
    { id: "steadier", label: "Steadier", rules: [{ id: "quiet-office-room", delta: 0.2 }, { id: "city-rain-night", delta: -0.15 }] },
    { id: "more-distant", label: "More distant", rules: [{ id: "city-rain-night", mul: 0.6 }, { id: "quiet-office-room", mul: 0.7 }] }
  ],
  "below-the-falls": [
    { id: "heavier-masking", label: "Heavier masking", rules: [{ id: "deep-brown-noise", delta: 0.35 }] },
    { id: "more-distant", label: "More distant", rules: [{ id: "distant-waterfall", mul: 0.65 }, { id: "deep-brown-noise", mul: 0.8 }] },
    { id: "stream-only", label: "Stream only", rules: [{ id: "deep-brown-noise", to: 0 }, { id: "distant-waterfall", delta: 0.12 }] }
  ],
  "fireside-rain-on-the-glass": [
    { id: "cozier-fire", label: "Cozier fire", rules: [{ id: "fireplace-crackle", delta: 0.22 }, { id: "rainy-window", delta: -0.14 }] },
    { id: "heavier-rain", label: "Heavier rain", rules: [{ id: "rainy-window", delta: 0.24 }, { id: "fireplace-crackle", delta: -0.12 }] },
    { id: "gentler-fire", label: "Gentler fire", rules: [{ id: "fireplace-crackle", delta: -0.24 }] },
    { id: "night-crickets", label: "Night crickets", add: { id: "subtle-crickets", vol: 0.28 } }
  ],
  "streamside-fire-at-dusk": [
    { id: "stream-only", label: "Stream only", rules: [{ id: "fireplace-crackle", to: 0 }, { id: "subtle-crickets", to: 0 }, { id: "forest-stream", delta: 0.15 }] },
    { id: "more-crickets", label: "More crickets", rules: [{ id: "subtle-crickets", delta: 0.32 }] },
    { id: "gentler-fire", label: "Gentler fire", rules: [{ id: "fireplace-crackle", delta: -0.24 }] }
  ],
  "corner-table-rain-outside": [
    { id: "less-chatter", label: "Less chatter", rules: [{ id: "coffee-shop-murmur", delta: -0.3, min: 0.15 }] },
    { id: "heavier-rain", label: "Heavier rain", rules: [{ id: "city-rain-night", delta: 0.26 }] },
    { id: "steadier", label: "Steadier", rules: [{ id: "air-conditioner", delta: 0.3 }, { id: "coffee-shop-murmur", delta: -0.2 }] }
  ],
  "the-waters-edge": [
    { id: "more-distant", label: "More distant", rules: [{ id: "close-ocean-waves", delta: -0.3 }, { id: "distant-ocean-surf", delta: 0.2 }] },
    { id: "less-detail", label: "Less detail", rules: [{ id: "close-ocean-waves", delta: -0.26 }] },
    { id: "closer-waves", label: "Closer waves", rules: [{ id: "close-ocean-waves", delta: 0.22 }, { id: "distant-ocean-surf", delta: -0.16 }] }
  ],
  "dunes-after-dark": [
    { id: "surf-only", label: "Surf only", rules: [{ id: "subtle-crickets", to: 0 }, { id: "distant-ocean-surf", delta: 0.15 }] },
    { id: "more-crickets", label: "More crickets", rules: [{ id: "subtle-crickets", delta: 0.3 }] },
    { id: "more-distant", label: "More distant", rules: [{ id: "distant-ocean-surf", mul: 0.65 }, { id: "subtle-crickets", mul: 0.75 }] }
  ],
  "storm-on-the-roof": [
    { id: "no-thunder", label: "No thunder", rules: [{ id: "distant-thunder", to: 0 }] },
    { id: "heavier-rain", label: "Heavier rain", rules: [{ id: "heavy-rain-on-roof", delta: 0.22 }, { id: "city-rain", delta: 0.18 }] },
    { id: "more-distant", label: "More distant", rules: [{ id: "heavy-rain-on-roof", mul: 0.65 }, { id: "city-rain", mul: 0.75 }, { id: "distant-thunder", mul: 0.5 }] }
  ],
  "under-the-surface": [
    { id: "deeper", label: "Deeper", rules: [{ id: "underwater-ambience", mul: 0.75 }] },
    { id: "clearer", label: "Clearer currents", rules: [{ id: "underwater-ambience", delta: 0.2, max: 0.95 }] },
    { id: "more-distant", label: "More distant", rules: [{ id: "underwater-ambience", mul: 0.6 }] }
  ]
});

// "An hour at Corner Table" — minutes after the hour, from the prototype's hourOrder.
export const HOUR_PLACE_ID = "corner-table-rain-outside";
export const HOUR_ORDER = Object.freeze(["heavier-rain", "less-chatter", "steadier"]);
export const HOUR_MINUTES = Object.freeze([25, 65, 100]);
export const WEATHER_WORD = Object.freeze({
  "under-the-surface": "water",
  "the-waters-edge": "water",
  "below-the-falls": "water"
});
