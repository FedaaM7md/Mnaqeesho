# Security

## Model

Manaqeesho is a static site. It has no server process, database, sessions, logins or uploads at runtime. The production surface is HTML, CSS, SVG, self-hosted fonts and one small JavaScript bundle.

## Content Security Policy

Every page carries a strict CSP meta tag:

- `default-src 'self'`
- `script-src 'self'` — no inline scripts, no `unsafe-eval`
- `style-src 'self'` — no inline style attributes
- `img-src 'self' data: blob:`
- `font-src 'self'`
- `object-src 'none'`, `frame-src 'none'`
- `form-action 'self' https://wa.me`
- `connect-src 'self'` (plus a form-service origin only if `site.form.endpoint` is set)
- `base-uri 'self'`

The JSON-LD block is inert data and is the only permitted inline `script` element. `npm run check` fails if an executable inline script, an inline style attribute, `unsafe-inline`, `unsafe-eval` or a loose script source appears.

## Response headers

`public/_headers` supplies the headers a static host can apply:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
- `Cross-Origin-Opener-Policy: same-origin`

The same values are used by the Vite dev and preview servers. Apply them on nginx/Apache if the host does not read `_headers`.

## Forms and the basket

- The contact form validates on the client, uses a honeypot and a three-second minimum-time trap, and then opens WhatsApp. It does not send email and does not post to a server by default.
- If a form service is connected later through `site.form.endpoint`, the build adds only that origin to `connect-src` and `form-action`. The service must allow the site origin (CORS).
- Basket data lives in `localStorage` behind `try/catch`. It is treated as untrusted when rendered: text is escaped and image paths must start with `/visuals/` before they are used.
- The site never takes payment and never asks for card data.

## Links and output

- All template values are escaped. Raw HTML is used only for the trusted logo and category icons defined in content.
- Links that open a new tab carry `rel="noopener"`.
- Internal links and assets are checked by the project script.
- Contact data is obviously fictional in the demo.

## Dependencies

The only packages are Vite, Tailwind CSS and the Tailwind Vite plugin, all development dependencies. There is no runtime package, CDN, analytics script or remote font. Keep it that way; a new third-party script requires a deliberate CSP change and a review.

## Known limitations

- Client-side storage can be edited by the visitor; it only affects their own basket.
- The order handoff depends on WhatsApp and the visitor's device.
- The demo contact data must be replaced before a real launch.
- There is no server-side rate limit because there is no server; the honeypot and time trap are the available mitigations for this static scope.

## Reporting

This is a pre-contract demo. Report security concerns to the project owner through the contact channel in the repository records. Do not include secrets in an issue or commit.
