# Decisions

This file records the choices that shape the starter and the reasoning behind them. It is intentionally short.

## Static, not Laravel

The LITE scope is a finished multi-page static site. There is no PHP, database, admin panel or server-side session. Content lives in JSON, the build writes real HTML files, and the only runtime code is a small module bundle. This keeps hosting simple and the public page fast.

## Build-time pages, not a client router

Each page is a real HTML file at `/ar/<path>/index.html` and `/en/<path>/index.html`. There is no client-side router and no JavaScript requirement for navigation. The root `index.html` redirects to the default language with a meta refresh, followed by a normal link.

The pages are written to the project root during the build step rather than kept as source files, because Vite chooses the output directory from the HTML file's location. Keeping the source in `src/templates` and `content` avoids two copies of every page and makes clean URLs line up with the final folder structure. The written folders are ignored by Git.

## A small in-house template engine

A dependency-free engine keeps the starter to three packages and makes the syntax easy to read in plain HTML. It escapes by default, supports the three blocks needed by the demo, and allows compile-time partial includes. Triple braces are reserved for trusted SVG logo markup.

JSON rather than Markdown or a CMS was chosen because every string needs two languages and many strings belong to structured groups (items, filters, tabs, stats). Editors can change a price or a sentence without touching markup.

## Bilingual by construction

Every content object is `{ ar, en }`. The build collapses it for the active language, so a template never has to branch on language. Navigation, contacts, forms, image alt text and footer credit all follow the same rule. The language switch keeps the reader on the same logical page.

Arabic uses the same font family as Latin (Readex Pro supports both). Arabic never receives letter-spacing or uppercase styling; those refinements are scoped to `html[lang="en"]`.

## Logical CSS

Spacing, insets, borders and transforms use logical properties. The drawer starts at the inline start and its slide direction flips with `dir="rtl"`. Chevrons are mirrored for RTL. There is one stylesheet, not two.

## Typography and assets

Readex Pro is self-hosted in two OFL subsets, Arabic and Latin, with `font-display: swap` and a preload for the active language. No external font or script request is made at runtime.

There are no stock photographs. The demo art is original SVG, built from the brand tokens and designed to look intentional at card and hero sizes. Every slot is content-driven, so a real photograph can replace an SVG by changing one JSON object.

The social card is written by a small in-house PNG writer from the theme colours; the favicon is written from the brand glyph. Sites that want a bespoke card can set `assets.ogImage` to their own file.

## Forms without a backend

The default form opens WhatsApp because the demo must submit somewhere real without a server. The message is assembled from labelled fields and the number in `site.contacts`. If `site.form.endpoint` is later filled in, the same form posts `FormData` there and the build adds the endpoint origin to `connect-src`.

A honeypot and a minimum-time trap reduce low-effort spam. They accept silently rather than explaining the trap.

## Cart and storage

The cart module wraps every `localStorage` call in `try/catch`, validates parsed items and falls back to memory. It dispatches a `cart:change` event and exposes the active cart on `window.SiteCarts` so a site-specific cart page can render without another dependency.

## Security

The CSP is delivered in a meta tag because a static starter cannot assume a particular server. It forbids inline scripts, inline styles and `eval`. The JSON-LD block is inert data; it is the one permitted inline `script` element and is explicitly allowed by the check. The `_headers` file supplies the usual security headers for hosts that support it, and the README shows the equivalent server rule for clean URLs.

No analytics is included. A client request to add one is a deliberate change, not a default.

## Demo brand

Nawa is a neutral placeholder with a complete visual system so the starter looks finished, not like a grey wireframe. It is not a client identity. Copy, contacts, art and tokens are all meant to be replaced before a site is shown.

## Verification

`npm run check` is deliberately opinionated: it checks page pairs, titles, descriptions, canonical and hreflang links, all internal links, all local assets, the strict CSP, inline styles, image alt text, the footer credit, sitemap, robots and the root redirect. It fails the build rather than warning, so a content edit cannot quietly leave a dead link behind.

Visual and interaction reviews were done in a real Chromium build at 375 and 1366 pixels, including the drawer, sheet, tabs, filters, slider, lightbox, form validation, WhatsApp success state, cart storage and both languages. The four required widths (375, 768, 1024, 1366) report no horizontal overflow.
