export const SITE = Object.freeze({
  name: "Hushfield",
  domain: "https://hushfield.xyz",
  tagline: "Ambient places for sleep, focus, and quiet",
  description:
    "Hushfield is an ambient sound app for iPhone and Android. Step into a place for sleep, focus, relaxation, or noise masking, blend up to four sound layers, and let a sleep timer fade it out.",
  themeColor: "#0c1418",
  email: "hushfieldapp@protonmail.com",
  operator: "Operated by Aradhya Singh · Ontario, Canada",
  ogImage: "https://hushfield.xyz/assets/screenshots/corner-table-player.jpeg",
  links: Object.freeze({
    appStore: "https://apps.apple.com/app/id6802781534",
    googlePlay: "https://play.google.com/store/apps/details?id=com.inethan18.hushfield",
    privacy: "/privacy/",
    terms: "/terms/",
    support: "/support/"
  }),
  nav: Object.freeze([
    { label: "Places", href: "/places/" },
    { label: "Sounds", href: "/sounds/" },
    { label: "Noise Lab", href: "/noise-generator/" },
    { label: "Focus Timer", href: "/focus-timer/" }
  ]),
  screenshots: Object.freeze([
    {
      src: "/assets/screenshots/choose-purpose.jpeg",
      alt: "Choose Sleep, Focus, Relax, or Mask Noise in Hushfield",
      caption: "Choose a purpose"
    },
    {
      src: "/assets/screenshots/corner-table-player.jpeg",
      alt: "Corner Table, Rain Outside playing in Hushfield",
      caption: "Step into a Place"
    },
    {
      src: "/assets/screenshots/adjust-place.jpeg",
      alt: "Adjust up to four sound layers in Hushfield",
      caption: "Blend four layers"
    },
    {
      src: "/assets/screenshots/places-library.jpeg",
      alt: "Browse curated Places in Hushfield",
      caption: "Curated library"
    }
  ])
});
