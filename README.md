# Manaqeesho — مناقيشو

A finished bilingual static website for **Manaqeesho**, a Levantine stone-oven bakery in Riyadh. The design direction is **warm bakery editorial**: cream paper, olive green, saffron, charcoal type, oven-arch frames, hand-stamped labels and a menu that reads like a printed bakery board.

The site is plain HTML, CSS and a small set of original vanilla-JS modules. Every page exists as a real file in Arabic and English under `/ar/...` and `/en/...`; the root redirects to Arabic.

## Pages

| Page | Arabic | English |
| --- | --- | --- |
| Home | `/ar/` | `/en/` |
| Menu | `/ar/menu/` | `/en/menu/` |
| Branches | `/ar/branches/` | `/en/branches/` |
| About & contact | `/ar/about/` | `/en/about/` |

## What is included

- **Home** — hero with the signature manakish and WhatsApp CTA, category arches, four best sellers, the signature “fresh from the oven” timeline, the brand story, four branch stubs with live open-now status, a guest-book review slider and a closing order band.
- **Menu** — 45 items in 8 categories (manakish, fatayer, saj, sweet pastries, oriental sweets, mezze, hot drinks, cold drinks), with prices, sizes, descriptions and badges. Live search, category filter, badge filter and a printed-board layout.
- **Order basket** — add any item with a size, change quantity, add a note, choose a branch and pickup/delivery, then send a tidy bilingual message to WhatsApp. The basket is saved in `localStorage` inside `try/catch`; no account or server is needed.
- **Branches** — four Riyadh branches with original SVG map cards, seven-day hours, an open-now state calculated in Riyadh time, phone, directions and branch WhatsApp.
- **About & contact** — founder story, values, numbers, milestones, a validated contact form that opens WhatsApp, direct channels, a styled location card and quick answers.
- **Language switch** on every page that keeps the reader on the same page in the other language.
- **Sticky WhatsApp action** on phones.
- **SEO** — unique titles and descriptions, canonical, `hreflang` ar/en/x-default, Open Graph, Twitter card, JSON-LD (Restaurant, Menu, ItemList of branches, AboutPage), sitemap, robots, favicon and a bespoke social card.
- **Security** — strict CSP meta (no inline scripts, no `unsafe-eval`), security headers in `public/_headers`, guarded storage, escaped DOM rendering, honeypot and a minimum-time trap on the contact form.
- **Accessibility** — semantic landmarks, one `h1` per page, labels, visible focus, keyboard controls, native dialogs, reduced-motion support and AA-minded contrast.
- **No third-party runtime** — no CDN, no analytics, no icon pack, no external font request. Lalezar and Tajawal are self-hosted OFL fonts.

## Stack

- Vite 8 and Tailwind CSS 4 (utility reset only; the visual system is hand-written CSS).
- A small in-house template pipeline that writes real HTML pages from JSON.
- Original vanilla-JS modules for the drawer, reveal, slider, form validation, menu filters, basket, branch status and oven timeline.
- No framework, no database, no server code.

## Requirements

- Node 24 (or Node 22.12+) and npm 11.
- No PHP, database or global packages.

## Run

```bash
npm install
npm run dev        # http://localhost:8201
```

```bash
npm run check      # content, page, SEO, asset, basket and bundle checks
npm run build      # writes dist/
npm run preview    # serves dist/ on port 8201
```

The preview server uses port **8201** and clean URLs. For a manual visual review, run `npm run preview`, open `/ar/` and `/en/`, then stop the server.

`npm run visuals` rebuilds the 45 menu illustrations and the four branch maps from the content. It is only needed after changing an item's `art` block; the finished SVG files are committed.

## Project layout

```
content/
  site.json                 brand, logo, contacts, currency, nav, order labels, footer
  pages/                    home.json, menu.json, branches.json, about.json
  data/
    menu.json               8 categories, 45 items, sizes, badges, featured IDs
    branches.json           4 branches, hours, map cards, WhatsApp
public/
  fonts/                    Lalezar and Tajawal woff2 + OFL licences
  visuals/
    hero-oven.svg           hand-drawn hero scene
    story-oven.svg          hand-drawn oven scene
    menu/                   45 item illustrations
    maps/                   4 branch map cards
  _headers                  security headers for static hosts
scripts/
  build-pages.mjs           reads content and writes the ar/en pages + SEO files
  check.mjs                 the project check (assertions and bundle budget)
  make-visuals.mjs          redraws the menu and map artwork
  lib/                      template engine, content helpers, icons, PNG writer
src/
  templates/                base layout, partials, four page templates
  styles/main.css           design tokens, fonts and every component
  js/                       boot file and small behaviour modules
```

## Editing content

Every visible string is stored as a bilingual pair:

```json
{ "ar": "نص عربي", "en": "English text" }
```

The build resolves the active language, so templates use `{{hero.title}}` rather than choosing a language.

### Brand and contacts

- `content/site.json` — brand names, logo mark, favicon glyph, contacts, WhatsApp number, social links, currency, opening-hours labels, footer credit, basket labels and the optional form endpoint.
- `src/styles/main.css` — the `:root` block holds the olive, saffron, cream, charcoal and type tokens. Keep `site.theme` in step so the favicon and social card use the same palette.
- The logo is original inline SVG in `site.json`; the favicon glyph is the same arch idea.

### Pages

- `content/pages/home.json` holds the hero, ribbon, section headings, timeline batches, story, testimonials and closing band.
- `content/pages/menu.json` holds the page masthead, toolbar labels, notes, steps and closing band.
- `content/pages/branches.json` holds the masthead, summary labels, card labels, delivery cards and FAQ.
- `content/pages/about.json` holds the manifesto, story, values, numbers, milestones, contact form, location card and FAQ.

Internal links inside content are written as `/menu/` or `/#contact`; the build adds the active language prefix automatically.

### Menu

`content/data/menu.json` is the single source for the menu and the home best sellers:

```json
{
  "id": "zaatar",
  "name": { "ar": "منقوشة زعتر بلدي", "en": "Za'atar Manakish" },
  "desc": { "ar": "…", "en": "…" },
  "sizes": [
    { "code": "m", "label": { "ar": "وسط", "en": "Medium" }, "price": 12 },
    { "code": "l", "label": { "ar": "كبير", "en": "Large" }, "price": 18 }
  ],
  "badges": ["best", "veg"],
  "art": { "kind": "manakish", "tone": "zaatar" }
}
```

- Use `price` for a single-price item, or `sizes` for two or more options.
- Badge codes are `best`, `new`, `spicy` and `veg`; their labels live in the same file.
- `featured` lists the four IDs used on the home page.
- `art.kind` is one of `manakish`, `fatayer`, `saj`, `pastry`, `oriental`, `mezze`, `hot` or `cold`; `art.tone` changes the topping or drink. Run `npm run visuals` after changing either.

### Replacing an illustration with a photograph

Every image slot is content-driven. Put the photo in `public/visuals/` and point the JSON at it:

```json
"image": {
  "src": "/visuals/menu/zaatar-photo.webp",
  "alt": { "ar": "وصف الصورة", "en": "Image description" },
  "width": 1200,
  "height": 900
}
```

Use JPG, PNG or WebP, keep the intrinsic `width`/`height`, and write a specific alt text in both languages. Menu items inherit the generated illustration when no `image` is set; add an `image` object to an item to override it. The hero and story use their page `image` objects. A category cover can be set with `cover` and `coverAlt`, or with an `image` object like any other slot. Branch maps are set in `branches.json`.

### Branches and hours

`content/data/branches.json` lists the four branches in the order Sunday → Saturday. Each `hours` array must contain seven entries; `24:00` means midnight and a close time after midnight (for example `01:00`) is handled correctly by the open-now module. The map card is an SVG file under `public/visuals/maps/`.

### Forms

The contact form validates in the browser, then opens WhatsApp with a prepared message. The form action URL (`site.form.endpoint`) is empty by default; set it to a form service later and the build adds that origin to the CSP `connect-src` and `form-action`. A honeypot and a three-second minimum-time trap quietly accept obvious bots. No email is sent by this static site.

The basket is stored under `site.cartKey` in `localStorage`. It falls back to memory when storage is unavailable.

## SEO, performance and security

- Set `site.baseUrl` to the real domain before publishing; canonical, `hreflang`, Open Graph and sitemap URLs use it.
- The build writes `sitemap.xml` and `robots.txt` from the page list.
- `npm run check` verifies the pages, titles, descriptions, canonical and hreflang links, JSON-LD, internal links, every local asset, image alt text, the footer credit, the basket and WhatsApp affordances, menu/branch data integrity and the JS+CSS budget.
- The CSP is a meta tag: `script-src 'self'`, `style-src 'self'`, `object-src 'none'`, form actions limited to the site and WhatsApp. The JSON-LD block is inert data; there are no executable inline scripts.
- `public/_headers` adds `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy` on hosts that read it.
- No analytics is loaded. If a client later needs GA4 or GTM, add it deliberately and update the CSP; the site does not request a third-party script by default.

## Deploying

Upload `dist/` to any static host and keep directory indexes enabled so `/ar/menu/` serves `/ar/menu/index.html`. The root `index.html` redirects to `/ar/`. The included `_headers` works on Netlify and Cloudflare Pages. For nginx:

```nginx
location / {
  try_files $uri $uri/ $uri/index.html =404;
}
```

## Documentation

- `INSTALL.md` — setup, production steps and troubleshooting.
- `TESTING.md` — the final check/build output and browser verification.
- `SECURITY.md` — CSP, headers, forms and known limits.
- `docs/DECISIONS.md` — scope, art direction, data model and why LITE stops where it does.
- `THIRD-PARTY-NOTICES.md` — build tools and font licences.

## Screenshots

No screenshot images are bundled, so the repository stays honest and small. The finished pages were reviewed in a real Chromium build at **375 px** and **1366 px**, with additional checks at 768 and 1024 px. Capture fresh screenshots from the live preview when you add this project to a portfolio.

## Fictional demo data

The phone number (`+966 50 000 0000`), email (`info@example.com`), WhatsApp number and branch addresses are clearly fictional. Addresses are district-level only. Replace them in `content/site.json` and `content/data/branches.json` before handover.

## Licence and ownership

The code, design system, illustrations and written structure are owned by Fedaa Mohamed until handover. See `LICENSE` and `COPYRIGHT.md`. Fonts and tools are listed in `THIRD-PARTY-NOTICES.md`.

---

# دليل عربي

## نظرة عامة

موقع ثنائي اللغة لمخبز **مناقيشو** في الرياض، مبني كموقع ثابت سريع: صفحات HTML حقيقية بالعربية والإنجليزية، وهوية بصرية دافئة مستوحاة من ورق المخبز والفرن الحجري. الألوان: زيتوني، زعفراني، كريمي، وفحمي. الخطوط: Lalezar للعناوين وTajawal للنصوص، وكلها مستضافة محليًا.

## الصفحات

| الصفحة | العربية | الإنجليزية |
| --- | --- | --- |
| الرئيسية | `/ar/` | `/en/` |
| القائمة | `/ar/menu/` | `/en/menu/` |
| الفروع | `/ar/branches/` | `/en/branches/` |
| عن مناقيشو والتواصل | `/ar/about/` | `/en/about/` |

## ما يضمه الموقع

- الرئيسية: واجهة المنقوشة، أقسام القائمة، أربعة أصناف الأكثر طلبًا، خط «طازج من الفرن» بتوقيت الرياض، حكاية العلامة، لمحة عن الفروع، آراء الضيوف، ودعوة للطلب.
- القائمة: ٤٥ صنفًا في ٨ أقسام، مع الأسعار والأحجام والشارات. بحث فوري، وتصفية بالقسم أو بالشارة.
- سلة الطلب: إضافة الصنف بحجمه، تعديل الكمية، ملاحظة، اختيار الفرع وطريقة الاستلام، ثم إرسال رسالة منسقة عبر واتساب. تُحفظ السلة في `localStorage` داخل `try/catch`.
- الفروع: أربعة فروع، خريطة SVG أصلية لكل فرع، ساعات الأسبوع، حالة «مفتوح الآن» بتوقيت الرياض، الهاتف والاتجاهات وواتساب الفرع.
- عن مناقيشو: الحكاية والقيم والأرقام والمحطات، ونموذج تواصل يتحقق في المتصفح ثم يفتح واتساب، مع قنوات مباشرة وبطاقة موقع.
- تبديل اللغة في كل صفحة، مع البقاء في الصفحة نفسها.
- زر واتساب ثابت على الهاتف.
- SEO: عناوين وأوصاف فريدة، canonical، hreflang، Open Graph، JSON-LD، خريطة موقع، robots، وأيقونة و بطاقة مشاركة.
- الخصوصية والأمان: CSP صارمة، رؤوس أمان، تعقيم المخرجات، مصيدة روبوتات، وحد زمني أدنى للنموذج.
- لا توجد أي خدمات خارجية وقت التشغيل، ولا خطوط من CDN.

## التشغيل

```bash
npm install
npm run dev        # http://localhost:8201
npm run check
npm run build
npm run preview
npm run visuals    # إعادة رسم صور القائمة والفروع بعد تعديل بياناتها
```

## تعديل المحتوى

- كل نص في الموقع مكتوب كزوج لغوي: `{ "ar": "…", "en": "…" }`.
- الهوية وجهات الاتصال والعملة وروابط التواصل: `content/site.json`.
- نصوص الصفحات: `content/pages/*.json`.
- القائمة: `content/data/menu.json`، وفيها الأقسام والأصناف والأحجام والشارات وقائمة الأصناف المميزة في الرئيسية.
- الفروع: `content/data/branches.json`، وترتيب ساعات الأسبوع من الأحد إلى السبت (سبعة صفوف لكل فرع).
- استبدال رسم بصورة: ضع الصورة في `public/visuals/` وأضف كائن `image` مع `src` و`alt` بالعربية والإنجليزية و`width` و`height`. كل الأصناف تقبل صورة خاصة، ويمكن الإبقاء على الرسم الافتراضي.
- الروابط الداخلية تُكتب من دون بادئة اللغة (`/menu/`)، والبناء يضيف `/ar/` أو `/en/`.
- نموذج التواصل يفتح واتساب. اترك `site.form.endpoint` فارغًا، أو ضع رابط خدمة نماذج لاحقًا.
- لا توجد قاعدة بيانات ولا لوحة تحكم في نسخة LITE؛ الطلبات تُرسل عبر واتساب ولا تُخزَّن على الخادم.

## النشر

ارفع مجلد `dist/` إلى أي استضافة ثابتة، وفعّل `index.html` للمجلدات. الجذر يحوّل إلى `/ar/`. ملف `_headers` يعمل على Netlify وCloudflare Pages، ويمكن تطبيق الرؤوس نفسها على nginx.

## حقوق الملكية

الكود والتصميم والرسومات مملوكة لفداء محمد حتى التسليم للعميل. راجع `LICENSE` و`COPYRIGHT.md`، وقائمة الأدوات والخطوط في `THIRD-PARTY-NOTICES.md`.

بيانات الاتصال في العرض التوضيحي وهمية بوضوح، والعناوين على مستوى الحي فقط.
