<p align="center">
  <a href="https://hushfield.xyz">
    <img src="assets/brand/hushfield-symbol.svg" alt="Hushfield logo" width="88" height="88">
  </a>
</p>

<h1 align="center">Hushfield</h1>

<p align="center">
  A minimal ambient sound app for iOS and Android.<br>
  Mix relaxing sounds for sleep, focus, and relaxation.
</p>

<p align="center">
  <a href="https://apps.apple.com/app/id6802781534">Download on the App Store</a>
  &nbsp;·&nbsp;
  <a href="https://play.google.com/store/apps/details?id=com.inethan18.hushfield">Get it on Google Play</a>
  &nbsp;·&nbsp;
  <a href="https://hushfield.xyz">hushfield.xyz</a>
</p>

## Find a place. Make it yours.

Choose a Place, adjust its sounds, and settle into a quieter moment.

- **Sounds for your day** — Explore atmospheres for sleep, focus, relaxation, and masking noise.
- **Your own mix** — Blend up to four sound layers, adjust their levels, and save your favorites.
- **Sleep timer** — Let your sounds fade away gradually as you drift off.
- **Start listening** — No account required and no third-party advertising. Free to download, with optional in-app purchases.

## A look inside

<p align="center">
  <img src="assets/screenshots/choose-purpose.jpeg" alt="Choose Sleep, Focus, Relax, or Mask Noise in Hushfield" width="220">
  <img src="assets/screenshots/corner-table-player.jpeg" alt="Listen to the Corner Table, Rain Outside atmosphere" width="220">
  <img src="assets/screenshots/adjust-place.jpeg" alt="Adjust the sound levels in your Hushfield mix" width="220">
</p>

## Support & legal

[Help & Support](https://hushfield.xyz/support/) · [Privacy Policy](https://hushfield.xyz/privacy/) · [Terms of Use](https://hushfield.xyz/terms/)

This repository contains Hushfield's product website, brand assets, screenshots, and legal documents.

The legal documents remain in [privacy.html](privacy.html) and [terms.html](terms.html), with published routes at [`privacy/`](privacy/index.html), [`terms/`](terms/index.html), and [`support/`](support/index.html).

## Website development

The static website deploys to GitHub Pages on pushes to `main` through [deploy-pages.yml](.github/workflows/deploy-pages.yml). In repository settings, **Pages → Build and deployment → Source** should be **GitHub Actions**.

Run the site checks with `node tests/site.test.mjs`.

