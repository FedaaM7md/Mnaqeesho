# Decisions

This file records the choices behind the Manaqeesho site and the boundaries of the LITE scope.

## A static site, not a managed platform

The owner's LITE decision makes this a polished multi-page static site: home, menu, branches and about/contact in Arabic and English. There is no PHP, database, admin panel, login, orders inbox or accounting. Content lives in JSON and the build writes real HTML files.

The wider brief in `mnaqeesho.md` mentions a database save for each order and an accounting module. Those parts are intentionally out of scope here. In this version the basket is a client-side convenience and WhatsApp is the handoff. Full accounting — VAT invoices, inventory, manual daily sales, expenses, per-branch profit and loss — remains phase 2, together with menu CRUD and an orders inbox. Adding it later would not change the public URLs or the content shape.

## Build-time pages instead of a client router

Every page is a real file at `/ar/<path>/index.html` and `/en/<path>/index.html`. Navigation works without JavaScript, every page has its own title, description, canonical and hreflang, and the sitemap lists the same URLs. The root `index.html` redirects to `/ar/` with a meta refresh and a normal link.

The written `ar/`, `en/` and `dist/` folders are build output and are ignored by Git. The source of truth is `content/` plus `src/templates/`.

## Warm bakery editorial

The art direction comes from the client's palette and the brief's "warm bakery editorial" idea. Olive is the main colour, saffron the accent, cream the paper and charcoal the text. Oven arches, stamped circles, dashed price tickets, a printed menu board and a subtle sesame-dot paper texture carry the identity through every page.

The layout grammar is a bakery broadsheet rather than a generic hero-and-cards template:

- An editorial hero with a large arch scene and a hand-stamped "since 2014" mark.
- Category arches that open the menu at the right section.
- A dark oven section for the signature timeline.
- A guest-book slider on paper cards with tape strips.
- A four-column menu row with dotted leaders, ticketed prices and small plate illustrations.

No two sections repeat the same card grid.

## Type

Lalezar is the display face (rounded, warm, available in Arabic and Latin) and Tajawal is the text face. Both are OFL, self-hosted as woff2, loaded with `font-display: swap`, and preloaded for the active language. There is no CDN and no external font request.

Arabic gets no letter-spacing, uppercase transform or monospace treatment. English-only tracking is scoped to `[lang="en"]`.

## Shared menu data and generated illustrations

`content/data/menu.json` holds the categories, 45 items, sizes, badges and the four featured IDs. The build enriches it into the shape templates need: bilingual alt text, a badge list, a default size, a price floor and a JSON-safe size-options attribute for the basket. The home best sellers are selected by ID from the same source, so a price change happens once.

The 45 menu illustrations and four branch map cards are original SVG artwork. They are drawn by `scripts/make-visuals.mjs` from each item's `art.kind` and `art.tone`, which keeps the linework, palette and framing consistent while still giving every item its own plate. The script is committed and can be rerun with `npm run visuals`; the finished SVG files are also committed so a normal build never redraws them.

Every image remains replaceable from content. An item, category, the hero, the story or a branch can point at a real photograph by setting an `image` object with `src`, bilingual `alt`, `width` and `height`.

## The signature “fresh from the oven” timeline

The timeline is the memorable section asked for in the art direction: 6:00 za'atar, 8:30 Akkawi cheese, 11:00 beef and pine nuts, 1:00 saj and 4:00 sweets. Each batch has a time, a plate illustration and a short note.

A small module reads Riyadh time (UTC+3, no daylight saving) and marks the batch in a two-hour window as "now", otherwise the next batch, otherwise the closing message. This is presentation logic only; the oven does not claim live operational data.

## Branches and maps

The four branches are district-level only: Al Yasmin, Al Malqa, Al Narjis and Hittin. Every branch has seven opening rows, an original map card and a Google Maps link that opens only on click. There is no embedded Google Maps script, which keeps the CSP strict and avoids a third-party request.

Open-now is calculated in the browser with Riyadh time. The logic handles hours that pass midnight (for example 06:30–01:00) and highlights today's row. A page reload after midnight naturally uses the new day.

## Basket and WhatsApp

The basket is the one piece of stateful UI. It stores `{sku, name, both language names, price, size, size labels, quantity, note, image}` under `site.cartKey`. All storage reads and writes are guarded with `try/catch` and fall back to memory.

The customer can change size, quantity and note per line, choose a branch and pickup or delivery. The send action builds a bilingual message with both item names, sizes, quantities, notes, the items total and the delivery note, then opens `wa.me`. No payment is taken and no order is stored on a server in this scope.

The contact form follows the same idea: browser validation, honeypot, a minimum-time trap and a WhatsApp handoff. `site.form.endpoint` is empty by default; if a form service is connected later, the same form posts `FormData` and the build adds that origin to the CSP.

## Language and SEO

Every string is `{ "ar": "…", "en": "…" }`. Internal links in content are written without a language prefix and the build adds it, so an editor cannot accidentally send an Arabic reader to an English page.

Canonical, hreflang (ar, en and x-default), Open Graph, Twitter card and sitemap URLs use `site.baseUrl`. That value is a placeholder (`https://mnaqeesho.example.com`) and must be changed before publishing. JSON-LD is written per page: Restaurant on home, Menu on the menu, an ItemList of four Restaurant entries on branches and AboutPage on about.

The social card is drawn in-house as a PNG from the same palette: a cream field, an olive oven arch, a saffron sun and a sesame-flecked manakish. The favicon uses the arch glyph.

## Security and privacy

The CSP is delivered in a meta tag because a static site cannot assume a particular server. It allows scripts and styles only from the origin, forbids `object-src`, forbids inline scripts and `unsafe-eval`, and limits form actions to the site and WhatsApp. The JSON-LD block is inert data and is the only permitted inline `script` element.

`public/_headers` supplies the usual security headers for hosts that read it. The project contains no secrets and no `.env`; contact data is clearly fictional.

There is no analytics. The LITE scope forbids third-party runtime scripts, so a GA4/GTM request would be a deliberate later change with a CSP update.

## Accessibility and motion

The site uses native buttons, links, dialogs, `details`/`summary` and form controls. Focus is visible, dialogs trap focus through the platform, tabs are not needed, the slider uses a native scroll container, and the language switch carries `hreflang` and `lang`. Motion is limited to reveal-on-scroll, hover states, the ribbon and the oven pulse; `prefers-reduced-motion` disables all of it. The four required widths report no horizontal page overflow.

## Verification

`npm run check` is the project test. It builds the pages, then asserts page existence, language and direction, unique titles and descriptions, canonical and hreflang, JSON-LD, CSP, inline-script/style absence, internal links and anchors, local assets, alt text, footer credit, the sticky WhatsApp action, the basket, the language switch, menu data (8 categories / 45 items / unique ids / bilingual names and descriptions / prices / illustrations), branch data (4 branches / 7 hour rows / maps), and a 150 KB JS+CSS budget. The final run is recorded in `TESTING.md`.

Interactive checks were run in a real Chromium build at 375, 768, 1024 and 1366 pixels: filters, search, size selection, basket persistence, WhatsApp message generation, form validation, form success, drawer, branch status, timeline status and both languages.

## Ownership

Fedaa Mohamed owns the code, design system, illustrations and written structure until handover. The typefaces are used under the SIL Open Font License. See `LICENSE`, `COPYRIGHT.md` and `THIRD-PARTY-NOTICES.md`.
