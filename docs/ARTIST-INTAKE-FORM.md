# COUNTERCULTURE: artist & client intake form

One form per artist or client. Send each person **their own copy** plus their
**own upload folder**. Never one shared doc: people's private contact details
must not be visible to each other.

Fields map to `src/data/artists.ts` and `src/data/shop.ts`, so answers can go
straight onto the site.

---

## Part A: everyone

1. **Name as it should appear on the site** (e.g. `DJ HIJACK`)
2. **You are:** Artist / DJ / MC / Producer / Label / Venue or promoter / Brand or client / Other
3. **Based in** (city, country)
4. **Private contact** (never published): email, phone
5. **Public contact for bookings** (optional, will be published): email or link

## Part B: profile (artists)

6. **Genres** (up to 3)
7. **One-line tagline** (max 80 characters)
8. **Bio** (60–150 words, third person)
9. **Colour for your page** (a hex code like `#ff3366`, or describe it)
10. **Links**
    - SoundCloud
    - Mixcloud
    - YouTube
    - Instagram
    - Bandcamp / Spotify / other
11. **Mixes and tracks to feature** (up to 5): title + link for each.
    SoundCloud, Mixcloud and YouTube links play directly on your page.
12. **Upcoming shows** (date, venue, city, ticket link)

## Part C: files (put these in your upload folder)

13. **Photos:** 2–5 press shots, at least 2000px on the long side, JPG or PNG.
    Name the photographer if they need a credit.
14. **Logo:** PNG with a transparent background, or SVG.
15. **Merch artwork** (if you have a shirt or want one):
    - Print file: PNG, transparent background, 300 dpi, at least 4500 × 5400 px
    - Front and/or back, and where it goes (centre chest, full front, back)
    - Shirt colour(s) you want
16. **Anything else:** flyers, video clips, a press kit.

## Part D: merch (artists with shirts)

17. **Product name(s)** exactly as you want them shown (e.g. `DJ HIJACK - TEE`)
18. **Sizes** (default S–3XL) and colours
19. **Price** (default A$59)
20. **Royalties:** current rate is A$5 per unit sold, paid after the sale
    completes and isn't refunded. Payouts will go through Stripe; we'll send
    you a secure Stripe link to set that up. **Don't put bank details in this
    form.**

## Part E: clients (venues, promoters, brands)

21. **Business name** and website
22. **What you need** (event listing, promo mix, merch run, artwork, booking)
23. **Dates and deadlines**
24. **Brand assets:** logo, colours, fonts, guidelines (into the upload folder)
25. **Budget range** (optional)

## Part F: consent

26. ☐ I own or have permission to use everything I've uploaded, and COUNTERCULTURE
    can use it on counterculture.vip, socials and merch.
27. ☐ I understand my private contact details are never published.
28. **Signed** (name) and **date**

---

## How we run it

- Master folder holds: this form as a template, a **tracker sheet**
  (name, type, sent, received, on site), and one subfolder per person.
- Per person: copy the template into their folder, name it
  `<Name> · intake`, add an `Uploads` subfolder, share the folder with their
  email as **Editor**. Not "anyone with the link".
- When it comes back: copy the answers into `artists.ts` / `shop.ts`, merch
  files to Printful, tick the tracker.
- Never collected here: bank details, tax file numbers, passwords.

## Automated version (11 Dec 2026)

`tools/intake/Code.gs` (Google Apps Script, FAMTEC Drive) builds the form and
files each response into `Artists/<slug>/` or `Clients/<slug>/` in the Drive
folder "COUNTERCULTURE · Artist & client intake": `page.json` (site data),
`Upload here/` (shared with the artist), `Mockups/`, `Marketing & media/`
(final mockups, social, press, video), `Payouts/stripe.json` (Stripe account
ID + status only), `History/`, `_private/contact.json`. Setup steps are at the
top of the file. Next: a sync that reads approved `page.json` files into
`src/data/artists.ts`, and Stripe Connect onboarding links that update
`stripe.json`.
