# PostNL Size & Postage (`nl-postnl-size`)

**Live App**: https://peterkuo.github.io/nl-postnl-size/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable PostNL domestic size & postage estimator for the Netherlands (`NL` region only). Instantly classifies any item by sorted dimensions (`L × W × H` cm) and weight (`g`) across Dutch domestic **Letters (20g / 50g / 350g / 2kg)**, **Brievenbuspakje+ (max 38 × 26.5 × 3.2 cm, 2 kg)**, **Medium Parcels (0–10 kg, max 100 × 50 × 50 cm)**, and **Large Parcels (10–23 kg, max 176 × 78 × 58 cm)**.

> **Disclaimer**: For local estimation reference only — not official postal, legal, or tax advice. Figures reflect 2025–2026 PostNL domestic consumer tariff tiers. Always confirm the final shipping label price on PostNL.nl.

## Features

- **Auto-Rotated Dimension & Slot Fit Check**: Enter length, width, height (`cm`), and weight (`g`) or tap a quick preset (`C5 Letter`, `C4 Doc`, `Mailbox+`, `Box ≤10kg`, `Large ≤23kg`). Dimensions are automatically sorted so you see immediately whether an item fits the Dutch `38 × 26.5 × 3.2 cm` mailbox slot.
- **Visual Mailbox Slot & Weight Tier Diagram**: Pure SVG cross-section comparing your item against the `26.5 × 3.2 cm` letterbox opening alongside a weight-cliff scale (`20g / 50g / 350g / 2kg / 10kg / 23kg`).
- **Threshold Savings Alerts**: Highlights when trimming a few grams or a fraction of a centimeter drops your shipment into a cheaper tier (e.g. `3.3 cm` → `3.2 cm` mailbox fit, or `101 cm` → `100 cm` medium parcel).
- **2026 & 2025 Tariff Switch in Help (`?`)**: Compare 2026 rates against 2025 rates, and toggle between **Online → Home**, **Online → PostNL Point**, and **At PostNL Point** counter pricing.
- **100% Local & Offline**: Preferences and last inputs stay in browser `localStorage`. Zero external runtime CDNs, zero data uploads.
- **Languages**: Supports Dutch (`nl`) and English (`en`) UI in Beta (`NL` region).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/nl-postnl-size/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
