# Counterculture garment onboarding kit
**Mandatory from 31 December 2026.** Rob's catalogue presentation standard; all Counterculture garments, not automatically AURA/Daily Grace.

## One garment, one source of truth

1. Confirm artist/brand identity and permission for the exact artwork, front/back composition, placement and colours. Preserve the actual artwork, approved proof, original high-res files, checksums and artist approval privately. Do not redraw a logo, recolour an approved print, invent a model or use a previous version.
2. Select the exact Printful garment/blank and real colourways/sizes. Use native supplier mockups from the approved template with the actual print file IDs. Keep supplier template, store and product IDs, variant/SKU mapping, stock and regional availability in the private manifest. Verify print dimensions/DPI and chest/sleeve/back placement; no duplicate product record.
3. In Printful, **My products → Product templates → exact approved template → Download mockups → Basic mockups → Flat mockups → front + back → PNG (transparent background)**. Generate and download both, not JPG. Keep original 2000×2000 RGBA PNGs; verify truly empty corners and genuine opaque garment. Never use a screenshot, white/black matte, JPG posing as transparency, AI-generated human model or fabricated garment.
4. Use the existing charcoal studio background and soft opposite-contrast silhouette glow with `displayAlpha: true` and a verified `displayHalo` RGB value. Start with `229,229,229` for black fabric and tune to the actual contrasting silhouette, not the print. Reuse the established CSS box, spacing, desktop 12px/mobile 7px drop shadow. No white rectangles, tinted flat background, neon border or fake print glow.
5. Exactly three views per colour, always in this order: **flat Front**, **flat Back**, **Front + back mockup detail**. The third shows both sides together and close-ups of the actual prints, laid out on restrained dark neutral panels. Crop/compose the verified native files without repainting, changing colours or inventing detail. Do not add model/lifestyle shots. Even a plain rear needs a real flat rear view. Match the existing Lickweed, Resolution and Jangala catalogue style; preview the paired image, not just the print file.
6. Copy the product and exact same colour/size options into the website's source and browser data in lockstep. Use a verified product URL, real retail price and truthful garment description (no fake foil, organic, stock, shipping or international claims). Artist names without generic DJ/MC prefixes; approved original handles/logos unchanged.
7. Commercial gate: exact artist approval, fully synced per-size supplier files, stock/region, actual customer delivery quote, price/fees/net proceeds and approved split, sufficient fulfillment funding, working primary or explicitly truthful fallback checkout, no live charges or payouts in a test. Keep the item private/hidden when a gate is unverified. Product gallery QA never changes an existing payment or fulfillment configuration.
8. Release QA: `npm run check:garments` and build pass; verify all 3 views per colour at phone/desktop widths, no white background, no clipped sleeves, correct print, swipe/toggle and exact availability. Confirm the canonical site, shop host and actual guest cart (no order/payment). Record both reviewers' evidence and publish only the approved product. Do not call a draft or synced supplier record live.

## Reusable asset layout (one folder per product and colour)

- `front-native-transparent.png` and `back-native-transparent.png`: original supplier 2000×2000 RGBA.
- `paired-transparent-detail.svg` (or equivalent paired 2000px layout): exact front/back and close-up crops on the charcoal stage.
- Private-only: `ARTIST_APPROVAL`, source artwork, native mockup ZIP, production identifiers and SHA-256, `VARIANTS.csv`, quote + margin evidence, desktop/mobile proof, verification receipt. Do not publish artist email, payment details, contractual terms, or raw credentials.

Catalogue example (Black):
```json
[
  {"label":"Black / Front","path":"/assets/shop/<product>/front-native-transparent.png","displayAlpha":true,"displayHalo":"229,229,229"},
  {"label":"Black / Back","path":"/assets/shop/<product>/back-native-transparent.png","displayAlpha":true,"displayHalo":"229,229,229"},
  {"label":"Black / Front + back mockup detail","path":"/assets/shop/<product>/paired-transparent-detail.svg"}
]
```

Duplicate this trio for **each** verified colour, not each size. Supply the exact verified supplier photo source in `verifiedPhotoSource`.

## Automated rule

The build calls `tools/validate-garment-onboarding.mjs` before publishing. It checks synchronized catalogue data, ordered views and local files, real RGBA transparency, 2000px square PNGs, halo metadata, no model labels and matching colour groups. Existing older IDs are grandfathered only while their gallery/colourways/garment metadata remain unchanged; new or altered garments must pass. Do not change the baseline to suppress a failure. Machine checks cannot establish artistic rights, visual truth or real buyer checkout: both human/agent reviewers still verify the release checklist.

**Reference implementation:** Ziggy/LSD Black Staple Tee. Actual native transparent front and back, paired layout and close-up crops, no model imagery.
