// All shared icons: 24x24, stroke 1.6, currentColor. Filled marks set fill only.
const stroke = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const fill = (d) =>
  `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">${d}</svg>`;

export const ICONS = {
  play: fill('<path d="M7.5 5.6c0-1 1.1-1.6 1.9-1.1l9.6 6.3c.8.5.8 1.7 0 2.2l-9.6 6.4c-.8.5-1.9 0-1.9-1.1z"/>'),
  pause: fill('<path d="M6 4h4.4v16H6zM13.6 4H18v16h-4.4z"/>'),
  drop: stroke('<path d="M12 3.5c3.6 4.3 5.8 7.4 5.8 10.6a5.8 5.8 0 0 1-11.6 0c0-3.2 2.2-6.3 5.8-10.6z"/>'),
  mix: stroke('<path d="M6 3v7M6 16v5M12 3v3M12 12v9M18 3v10M18 19v2"/><circle cx="6" cy="13" r="2.6"/><circle cx="12" cy="9" r="2.6"/><circle cx="18" cy="16" r="2.6"/>'),
  clock: stroke('<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>'),
  link: stroke('<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>'),
  download: stroke('<path d="M12 4v11M7.5 11 12 15.5 16.500 11M5 20h14"/>'),
  embed: stroke('<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>'),
  reset: stroke('<path d="M4 11a8 8 0 1 1 1.500 6M4 5v6h6"/>'),
  plus: stroke('<path d="M12 5v14M5 12h14"/>'),
  expand: stroke('<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>'),
  moon: stroke('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  compass: stroke('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'),
  leaf: stroke('<path d="M20 4C10 4 5 9 5 19"/><path d="M20 4c0 9-5 14-14 14"/><path d="M5 19l7-7"/>'),
  shield: stroke('<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/>'),
  apple: fill('<path d="M16.4 12.7c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.7.8-3.3.8-.7 0-1.5-.7-2.8-.7-1.1 0-1.5-.7-2.8-.7s-1.7.7-2.8.7c-1.3 0-2.3.8-2.9 2.1-1.2 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.2 0 1.9-1 2.6-2.1.8-1.2 1.2-2.3 1.2-2.4-.1 0-2.2-.9-2.2-3.2zM14.2 6.2c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.6-1.1 1.7-.9 2.6 1 .1 2-.5 2.6-1.2z"/>'),
  googlePlay: fill('<path d="M4.500 2.800v18.400L20 12z"/>')
};

// icon(name): ICONS entry by key, or a raw svg string passed through unchanged.
export function icon(name) {
  if (!name) return "";
  return ICONS[name] || name;
}
