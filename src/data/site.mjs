export const SITE = Object.freeze({
  name: "Hushfield",
  domain: "https://hushfield.xyz",
  tagline: "Ambient places for sleep, focus, and quiet",
  description:
    "Hushfield is an ambient sound app for iPhone and Android. Step into a place for sleep, focus, relaxation, or noise masking, blend up to four sound layers, and let a sleep timer fade it out. Free to download with optional Pro Access.",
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
      src: "/assets/screenshots/corner-table-player.jpeg",
      alt: "Corner Table, Rain Outside playing with Session fade timer in Hushfield",
      caption: "Screen-off player & fade timer"
    },
    {
      src: "/assets/screenshots/adjust-place.jpeg",
      alt: "Adjust up to four sound layers and save on-device in Hushfield",
      caption: "Quick Changes & save on-device"
    },
    {
      src: "/assets/screenshots/corner-table-detail.jpeg",
      alt: "Living Place that subtly evolves as you listen in Hushfield",
      caption: "Living Places that evolve"
    },
    {
      src: "/assets/screenshots/home.jpeg",
      alt: "On-device Continue Listening suggestions in Hushfield",
      caption: "On-device recommendations"
    }
  ])
});
