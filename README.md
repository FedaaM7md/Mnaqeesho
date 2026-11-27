# Bilingual static site starter

A small, fast foundation for a finished bilingual marketing site: Arabic and English, real HTML pages, Vite, Tailwind CSS 4 and a handful of original vanilla-JS modules. No framework, no runtime dependencies, no CDN and no server code.

The demo brand in `content/site.json` is **Nawa / نواة** — a neutral placeholder used to prove the layout, translations and modules. Replace it with the client's identity; the rest of the starter does not depend on it.

## What is included

- Static multi-page build with clean URLs: `/ar/...`, `/en/...`, and a root redirect to the default language.
- One page pair for the demo home page, with real Arabic and English copy.
- A tiny template engine with `{{value}}`, `{{#if}}`, `{{#unless}}`, `{{#each}}`, `{{else}}` and `{{> partial}}`.
- Shared head, header, mobile drawer, footer, sticky WhatsApp button, lightbox and toast region.
- SEO per page and per language: title, description, canonical, `hreflang` ar/en/x-default, Open Graph, Twitter card, JSON-LD, favicon, sitemap and robots.
- A strict CSP meta tag, no executable inline scripts and no inline style attributes. The JSON-LD data block is the only inline `script` element.
- Self-hosted Readex Pro (OFL) with Arabic and Latin subsets, preloaded through the shared head.
- Original JS modules: drawer, dialogs and bottom sheet, tabs, filters and search, scroll-snap slider, lightbox with swipe, toast, form validation with a WhatsApp submit builder, safe `localStorage` cart, reveal on scroll.
- Design tokens for colour, radius, shadow, spacing and easing. Logical CSS throughout, so RTL and LTR share one stylesheet.
- A project check (`npm run check`) that guards the details that are easy to break when content changes.

## Requirements

- Node 24 (or Node 22.12+) and npm 11.
- No global packages, no database and no PHP.

## Run

```bash
npm install
npm run dev
```

Open the printed local address. The dev server maps `/ar/` and `/en/` to the HTML files written from `content/`, and falls back to a 404 for unknown paths.

```bash
npm run build     # write dist/ and a single CSS + JS bundle
npm run preview   # serve dist/ with the clean-URL middleware
npm run check     # page, SEO, asset, footer and placeholder checks
```

`npm run check` reads the pages currently written by the build step. Run it before or after `npm run build`; both orders work.

## Demo pages

The committed demo has one page pair: `/ar/` and `/en/`, both rendering `content/pages/home.json` through `src/templates/pages/home.html`. Add the client pages with the workflow below; the starter does not ship empty placeholders.

## Layout

```
content/
  site.json                 brand, contacts, navigation, tokens, social, footer
  pages/home.json           one page pair: { ar: {...}, en: {...} }
src/
  templates/
    layouts/base.html       document shell
    partials/               head, header, drawer, footer, whatsapp, lightbox
    pages/home.html         page content
    root-redirect.html      the small root page
  styles/main.css           tokens, fonts and all component styles
  js/
    main.js                 boot
    modules/                one small module per behaviour
scripts/
  build-pages.mjs           reads content, writes ar/ and en/ pages and SEO files
  check.mjs                 project checks
  lib/                      template engine, content helpers, icons, PNG writer
public/
  fonts/                    Readex Pro woff2 + OFL licence
  visuals/                  original SVG art
  _headers                  security headers for static hosts that support them
```

The build writes `ar/`, `en/` and `index.html` at the project root; these output folders and the sitemap/robots files in `public/` are ignored by Git. The favicon and social card are tracked assets, so a custom file can be committed and kept by setting the matching `assets` value. Templates and content are the source of truth.

## Customising a site

### 1. Brand and design tokens

There are two places to edit, deliberately:

- `content/site.json` — brand name and tagline, logo markup, favicon glyph, theme colours used for the favicon and social card, contacts, navigation, social links, footer copy, demo cart text.
- `src/styles/main.css` — the `:root` block at the top. Change colour, radius, shadow, spacing and font tokens; every component reads from them. The `@theme inline` block exposes the same values to Tailwind utilities.

Keep the colour values in `site.json` (`theme`) in step with `:root` so the favicon and social card match the site. Both are written by the build from those values.

The demo uses Readex Pro for Arabic and Latin. To change the type pairing, add the licensed font files under `public/fonts/`, update the two `@font-face` blocks and the preload path in `localeMeta`/`buildContext` in `scripts/build-pages.mjs`. Never use a CDN at runtime.

### 2. Content model

Every translatable string is an object with exactly `ar` and `en`:

```json
{ "ar": "نص عربي", "en": "English text" }
```

The build collapses those objects for the active language, so templates use `{{brand.name}}` rather than choosing a language. Arrays and nested objects work at any depth.

`content/pages/*.json` holds:

- `key` — unique key used by navigation.
- `path` — logical path such as `/` or `/about/`; it is always normalised with a trailing slash.
- `template` — the filename in `src/templates/pages/` without `.html`.
- `order` — optional sitemap order.
- `ar` and `en` — page content. Each needs at least `title` and `description`; add `ogType`, `jsonLd`, `noindex` or any section data the template needs.

Keep demo phone numbers, emails and WhatsApp links fictional. `site.contacts` drives the header, drawer, footer, sticky button and WhatsApp form target.

### 3. Add a page

1. Add a template in `src/templates/pages/`, for example `about.html`.
2. Add `content/pages/about.json` with `key`, `path`, `template`, and both locales.
3. Add the item to `site.nav` in `content/site.json` (use the same `path` or an anchor such as `/about/#team`).
4. Run `npm run dev` or `npm run build`. The page is written to `/ar/about/` and `/en/about/`, added to the sitemap, and gets canonical plus hreflang links automatically.

Anchors in navigation are localised as well: `/about/#team` becomes `/ar/about/#team` and `/en/about/#team`.

### 4. Templates

The engine is intentionally small and escapes values by default.

```html
{{page.title}}                 escaped value
{{{site.brand.logoMark}}}      trusted raw HTML (logo markup only)
{{#if active}}...{{else}}...{{/if}}
{{#unless first}}...{{/unless}}
{{#each items}}{{this}} {{@index}}{{/each}}
{{@root.site.brand.name}}
{{> footer}}
```

Lookup walks the current item, then its parents, then the page and site data, so an item inside `{{#each}}` can still read `{{site.contacts.phoneDisplay}}`. Use `{{@index}}`, `{{@key}}`, `{{@first}}` and `{{@last}}` inside loops. Do not put user data in triple braces.

The shared head reads `page.title`, `page.description`, `page.ogTitle`, `page.ogDescription`, `page.jsonLd`, `robots`, `canonical`, `alternates`, `ogImage`, `favicon` and `fontPreload`. Page templates only need to provide the body sections.

### 5. Visuals and photographs

There are no stock photographs. The demo uses original SVG art in `public/visuals/`, referenced from the page content with `src`, `alt`, `width` and `height`. Every image slot is content-driven, so a client photograph can replace the SVG without touching a template:

```json
"image": {
  "src": "/visuals/bayt-al-rumman.webp",
  "alt": { "ar": "وصف الصورة", "en": "Image description" },
  "width": 1600,
  "height": 1200
}
```

Use JPG, PNG or WebP for photographs, keep the intrinsic `width`/`height`, and write a specific alt text in both languages. Images below the fold get `loading="lazy"` and `decoding="async"`; the hero uses `fetchpriority="high"`. Lightbox triggers also carry `data-full`, `data-alt` and `data-caption`.

### 6. Forms

The demo contact form validates in the browser and submits to WhatsApp; no email is sent and no server is needed.

- Empty `site.form.endpoint` → a tidy message is built from every field with `data-wa-label` and opened at `https://wa.me/<number>`; the success panel shows a fallback link.
- A non-empty endpoint → the same form posts `FormData` to that URL with `Accept: application/json`. Point it at a form service later; the build adds that origin to `connect-src` automatically. The service must allow the site origin (CORS).
- Honeypot (`data-honeypot`) and a minimum-time trap (`data-min-seconds`) quietly accept obvious bots without sending anything.
- Error strings live in `contact.form.errors` so both languages stay editable. Validation covers required fields, email shape, minimum length and consent.

### 7. Cart

The demo has no shop, but the starter ships a safe cart for the shop projects:

```js
import { createCart } from './modules/cart.js';
const cart = createCart('client-cart', { currency: 'SAR' });
cart.add({ id: 'sku-1', name: '...', price: 120 }, 2);
cart.subscribe((items) => render(items));
```

`createCart` guards every `localStorage` read and write with `try/catch` and falls back to memory. It dispatches `cart:change` and exposes the active cart as `window.SiteCarts[key]` for page-level code. Declarative buttons use `data-cart-add` with `data-cart-id`, `data-cart-name`, `data-cart-price`, `data-cart-qty`, `data-cart-variant` and `data-cart-image`; remove buttons use `data-cart-remove` with `data-cart-id`. Badges use `data-cart-count`.

### 8. SEO

- Every page needs a unique title and description in both languages; the check fails on duplicates.
- Canonical and hreflang use `site.baseUrl`; set it to the real domain before publishing.
- `sitemap.xml` and `robots.txt` are written from the page list.
- JSON-LD is supplied per page in `jsonLd`; the build adds `url` and `inLanguage`.
- `site.assets.ogImage` and `site.assets.favicon` are `auto` by default. For custom artwork, put the file in `public/` and set the value to its path.
- No analytics is loaded. If a client asks for one, add it deliberately and update the CSP; do not paste a third-party snippet.

### 9. Security and accessibility

- The CSP meta uses `script-src 'self'`, `style-src 'self'`, `object-src 'none'` and a form action limited to the site and WhatsApp. The JSON-LD block is data, not an executed script.
- There are no executable inline scripts and no inline `style` attributes; `npm run check` enforces both. The JSON-LD block is inert data and is the single permitted inline `script` element.
- `public/_headers` carries `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy` for hosts that read that file. Add the same headers on nginx/Apache.
- Forms use a honeypot, a time trap and clear error messages. Links opening a new tab carry `rel="noopener"`.
- All interactive elements are native buttons, links, dialogs and form controls; focus styles are visible, dialogs trap focus, tabs support arrow keys, and motion respects `prefers-reduced-motion`.
- No secrets belong in this project. `.env` is ignored; this starter does not need one.

### 10. Deploying

Upload `dist/` to any static host. Keep directory indexes enabled so `/ar/` serves `/ar/index.html`; `vite preview` does this through the configured middleware. For nginx:

```nginx
location / {
  try_files $uri $uri/ $uri/index.html =404;
}
```

For Netlify or Cloudflare Pages, `public/_headers` is copied into `dist/_headers` and applied automatically. Set the real domain in `site.baseUrl` before the final build. No redirects other than the root `index.html` are needed.

## Checks

`npm run check` verifies that:

- every page exists in both languages, with correct `lang`/`dir`;
- each page has a title, description, canonical and all three hreflang links;
- canonical, hreflang, Open Graph image and sitemap URLs point at existing targets;
- every internal link resolves to a page, and every local asset exists;
- the CSP is strict, there are no executable inline scripts or style attributes, and images have alt text;
- no `lorem` placeholder remains;
- the footer copyright and the credit line are present, and the credit link carries `rel="noopener"`;
- `robots.txt` and the root redirect are in place.

## Screenshots

No screenshot images are bundled, so the starter stays neutral and small. After replacing the demo brand, run `npm run preview`, capture the finished pages at 375 px and 1366 px, and add the real captures to your project README.

## Licence and ownership

The code and design are owned by Fedaa Mohamed until handover. See `LICENSE` and `COPYRIGHT.md`. Fonts and build tools are listed in `THIRD-PARTY-NOTICES.md`.

---

# دليل عربي مختصر

## نظرة عامة

هذا أساس لموقع تعريفي ثنائي اللغة، عربي وإنجليزي، مبني بملفات HTML حقيقية وVite وTailwind CSS 4 وجافاسكربت صغير مكتوب خصيصًا للمشروع. لا يوجد إطار عمل ولا قاعدة بيانات ولا كود على الخادم.

العلامة التجارية في العرض التوضيحي هي **نواة**، وهي اسم مؤقت لاختبار القالب. استبدلها بعلامة العميل؛ بقية الملفات لا تعتمد عليها.

## التشغيل

```bash
npm install
npm run dev
npm run build
npm run preview
npm run check
```

يفتح `dev` مسارات `/ar/` و`/en/`، ويكتب `build` مجلد `dist/` مع ملف واحد لكل لغة. يتحقق `check` من الصفحات والوسوم والروابط والصور والتذييل قبل النشر.

## تعديل الموقع

- الهوية: `content/site.json` للاسم والشعار وجهات الاتصال والتنقل، و`:root` في `src/styles/main.css` للألوان والمسافات والظلال والخطوط.
- المحتوى: كل نص في `content/pages/*.json` مكتوب على شكل `{ "ar": "...", "en": "..." }`. لا تكتب نصًا مباشرًا داخل القوالب.
- الصفحات: أضف قالبًا في `src/templates/pages/`، وملف محتوى في `content/pages/`، وعنصرًا في `site.nav`. يكتب البناء الصفحة في اللغتين ويضيفها إلى `sitemap.xml` مع canonical وhreflang.
- القوالب: تدعم `{{value}}` و`{{#if}}` و`{{#unless}}` و`{{#each}}` و`{{else}}` و`{{> partial}}`، مع تهريب القيم افتراضيًا. استخدم `{{{...}}}` لشعار SVG الموثوق فقط.
- الصور: استبدل ملفات `public/visuals/` بصور حقيقية بصيغة JPG أو PNG أو WebP، وحدّث `src` و`alt` و`width` و`height` في ملف المحتوى. لكل صورة وصف بالعربية والإنجليزية.
- النماذج: تتحقق في المتصفح ثم تفتح واتساب برسالة منسقة. اترك `site.form.endpoint` فارغًا للعرض، أو ضع رابط خدمة نماذج لاحقًا؛ يضيف البناء نطاقها إلى سياسة الأمان.
- السلة: وحدة `cart.js` تحفظ في `localStorage` داخل `try/catch`، وتوفر `createCart` وأحداث `cart:change` وأزرارًا جاهزة عبر `data-cart-add`.
- الأمان والوصول: لا سكربتات أو أنماط مضمّنة، وCSP صارمة، وتركيز واضح، ودعم لوحة المفاتيح، واحترام `prefers-reduced-motion`.
- الخصوصية: بيانات الاتصال في العرض التوضيحي وهمية، ولا تُرسل رسائل بريد من الموقع.

## حقوق الملكية

الكود والتصميم مملوكان لفداء محمد حتى التسليم للعميل. راجع `LICENSE` و`COPYRIGHT.md`، وقائمة الخطوط والأدوات في `THIRD-PARTY-NOTICES.md`.
