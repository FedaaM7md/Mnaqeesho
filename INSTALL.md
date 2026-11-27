# Install

## Requirements

- Node.js 24 (or 22.12+) and npm 11.
- No PHP, database, web server or global package is required for local work.

## Local setup

```bash
cd C:\Projects\fedaa-clients\mnaqeesho
npm install
npm run dev
```

Open `http://localhost:8201/`. The dev server writes the Arabic and English pages from `content/` before it starts.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Build the pages, then start Vite on port 8201 |
| `npm run check` | Build the pages and run every content, SEO, asset, basket and bundle assertion |
| `npm run build` | Write the production site to `dist/` |
| `npm run preview` | Serve `dist/` on port 8201 with clean URLs |
| `npm run visuals` | Redraw the menu illustrations and branch maps from content |

## Production

1. Set `baseUrl` in `content/site.json` to the public domain.
2. Replace the fictional phone, email, WhatsApp number and district addresses in `content/site.json` and `content/data/branches.json`.
3. Run `npm run check` and `npm run build`.
4. Upload the contents of `dist/` to a static host.
5. Keep directory indexes enabled so `/ar/menu/` serves `/ar/menu/index.html`.
6. Apply `public/_headers` on hosts that support it (Netlify, Cloudflare Pages), or copy the same headers into nginx/Apache.

The root `index.html` redirects to `/ar/`. No server rewrite is required beyond resolving directory indexes.

## Changing the brand

- `content/site.json` — name, tagline, logo SVG, favicon glyph, contacts, currency, nav, footer and basket labels.
- `src/styles/main.css` — the `:root` tokens for olive, saffron, cream, charcoal, type, radius and spacing. Keep the values in `site.theme` aligned for the favicon and social card.

## Changing content

- Pages: `content/pages/*.json`.
- Menu: `content/data/menu.json`.
- Branches: `content/data/branches.json`.
- Images: put a JPG/PNG/WebP in `public/visuals/` and add an `image` object to the relevant item or page content with `src`, `alt` (Arabic and English), `width` and `height`.

Every string must be a bilingual pair: `{ "ar": "…", "en": "…" }`.

## Troubleshooting

- **Port 8201 is busy** — stop the other process; the preview is configured with `strictPort`.
- **A page looks unstyled** — run `npm run build`; `preview` serves `dist/`, not the source folder.
- **A new menu item has no picture** — add `art` fields and run `npm run visuals`, or set an explicit `image`.
- **Canonical URLs point at example.com** — set `site.baseUrl` before publishing.
