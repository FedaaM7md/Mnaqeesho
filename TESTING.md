# Testing

## Environment

- Date: **27 November 2026**
- Windows 11, Node **24.12.0**, npm **11.6.2**
- Google Chrome **158.0.8127.88** (headless, real layout and JavaScript)
- Vite **8.4.0**, Tailwind CSS **4.3.5**

## Project check

Command:

```bash
npm run check
```

Result:

```
> mnaqeesho@1.0.0 check
> node scripts/build-pages.mjs && node scripts/check.mjs

Pages written: 8 HTML files (4 pages × 2 languages).
Wrote: index.html redirect, sitemap.xml, robots.txt, favicon.svg, og-image.png

Check passed: 4 page pair(s), 8 HTML files, 1250 assertions, 0 warning(s).
```

The check covers:

- all four pages in Arabic and English, with the correct `lang` and `dir`;
- unique titles and descriptions, canonical, `hreflang` ar/en/x-default and a working language switch;
- one `h1` per page, no duplicate ids, JSON-LD validity and no unfinished or tool-branded copy;
- every internal link and anchor, every local asset, image alt text and `width`/`height`;
- the footer copyright and credit, the sticky WhatsApp action and the order basket on every page;
- the strict CSP, no inline scripts, no inline style attributes, no `unsafe-eval` and no `unsafe-inline`;
- 8 menu sections, 45 items, unique ids, bilingual names and descriptions, prices/sizes and one illustration per item;
- 4 branches with seven opening rows, a map card, phone and WhatsApp each;
- the JS+CSS bundle budget.

## Production build

Command:

```bash
npm run build
```

Result:

```
✓ 23 modules transformed.
dist/index.html                   2.24 kB
dist/en/about/index.html         47.31 kB
dist/ar/about/index.html         51.86 kB
dist/en/branches/index.html      53.90 kB
dist/ar/branches/index.html      59.33 kB
dist/en/index.html               72.12 kB
dist/ar/index.html               77.79 kB
dist/en/menu/index.html         157.70 kB
dist/ar/menu/index.html         167.75 kB
dist/assets/style-DYQUIjQ9.css   89.17 kB
dist/assets/main-1q2VDYHB.js     24.21 kB
✓ built in 866ms
```

The runtime bundle is **113.38 kB** of CSS + JS before gzip, under the 150 kB target. The menu HTML is larger because all 45 items are real HTML for SEO; the 45 illustrations are lazy-loaded.

## Responsive matrix

All eight page files were loaded at **375, 768, 1024 and 1366 px** (32 combinations). In every case:

```
document.documentElement.scrollWidth === window.innerWidth
document.body.scrollWidth === window.innerWidth
```

So there is no horizontal page overflow at any required width. The mobile menu toolbar sticks directly under the header (`stickyTop: 67`, `headerBottom: 68` after scrolling).

## Functional checks

| Area | Test | Result |
| --- | --- | --- |
| Fonts | `document.fonts.check('16px Lalezar')` and `Tajawal` | both loaded; document status `loaded` |
| Language switch | Arabic menu → English link | `/en/menu/` |
| Language switch | English menu → Arabic link | `/ar/menu/` |
| Menu | render | 45 items, 8 sections, 45 add buttons |
| Menu | best-seller badge filter | 8 visible, live status `8 صنفًا معروضًا` |
| Menu | fatayer category filter | 1 section, 6 items |
| Menu | search for `جبنة` | 6 visible, empty state hidden |
| Menu | size selection | choose Large, price updates from 12 to 18 |
| Basket | add two zaatar + one cheese | 2 stored lines, 3 units, subtotal 39 |
| Basket | open from header | dialog open, subtotal 39 |
| Basket | size select | shows `وسط` / `كبير`, no `[object Object]` |
| Basket | change size | subtotal 18 → 12 |
| Basket | empty submit | name and phone marked invalid, messages shown |
| Basket | send | success panel shown, WhatsApp URL contains both names, sizes, branch, pickup and total; basket cleared |
| Home | add a best seller | count 1, basket line 1, default size `وسط`, subtotal 12 |
| Home | branch statuses | four Arabic `مفتوح الآن` pills at the test time |
| Branches | status + summary | four open; `4 من الفروع مفتوحة الآن`; today row highlighted; FAQ visible |
| Branches | map images | all four loaded (`naturalWidth > 0`) |
| Contact form | empty submit after the time trap | 4 invalid fields, consent error, error summary |
| Contact form | complete submit | success panel shown, form hidden, WhatsApp message includes name, phone, topic and message |
| Timeline | current batch | at 07:30 Riyadh, one `is-now`; status `يُخبز الآن: زعتر الصباح` |
| Timeline | next batch | at 15:30 Riyadh, one `is-next`; status `الدفعة القادمة: حلويات العصر` |
| Branches | after midnight | at 01:30 Riyadh, all closed; summary `كل الفروع مغلقة الآن`; notes `يفتح ٦:٠٠ ص` / `يفتح ٧:٠٠ ص` |
| Drawer | open from phone header | `open: true`, `aria-expanded: true` |
| Images | all home images forced eager | 20 images, 0 broken |
| Console | all tested pages | 0 JavaScript errors, 0 log errors |

## Accessibility spot checks

- Keyboard focus is visible; the skip link appears on focus.
- The drawer and basket use native `<dialog>` elements, so focus is trapped and Escape closes them.
- Size chips expose `aria-pressed`; the basket counter updates its accessible label.
- The menu status is in an `aria-live` region; the timeline status is live as well.
- Every image has a bilingual alt in content and an `alt` attribute in HTML.
- `prefers-reduced-motion` removes the ribbon motion, reveal transition and pulse animation.
- Arabic text has no letter-spacing, uppercase transform or monospace face.

## Notes

- The contact form includes a three-second minimum-time trap. A submit inside that window is accepted silently without sending; the validation test therefore waited 3.4 seconds before clicking.
- The open-now and timeline tests use a controlled page clock to verify morning, afternoon and after-midnight behaviour. In normal use the same logic runs against Riyadh time every minute.
- No test server is left running after the session; `npm run preview` uses port 8201 only.
