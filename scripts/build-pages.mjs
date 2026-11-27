import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createTemplateEngine } from './lib/template.mjs';
import {
  absoluteUrl,
  loadData,
  loadPages,
  loadSite,
  localeMeta,
  localeUrl,
  localize,
  normalizeBaseUrl,
  normalizePagePath,
  pageOutputFile
} from './lib/site.mjs';
import { socialIcon } from './lib/icons.mjs';
import { makeSocialCard } from './lib/png.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const engine = createTemplateEngine({ templatesRoot: path.join(root, 'src', 'templates') });

function fail(message) {
  console.error(`\nBuild stopped: ${message}\n`);
  process.exit(1);
}

function ensure(condition, message) {
  if (!condition) fail(message);
}

function writeFile(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents, 'utf8');
}

function buildCsp(site) {
  let connect = "'self'";
  let formAction = "'self' https://wa.me";
  const endpoint = site.form && site.form.endpoint;
  if (endpoint) {
    try {
      const origin = new URL(endpoint).origin;
      connect += ` ${origin}`;
      formAction += ` ${origin}`;
    } catch {
      fail(`site.form.endpoint is not a valid URL: ${endpoint}`);
    }
  }
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connect}`,
    "media-src 'self'",
    "manifest-src 'self'",
    "frame-src 'none'",
    "worker-src 'self'",
    `form-action ${formAction}`
  ].join('; ');
}

function ensureUrl(value, label) {
  try {
    const url = new URL(value);
    return url.origin !== 'null';
  } catch {
    fail(`${label} must be an absolute URL (got "${value}")`);
  }
}

function buildJsonLd(source, canonical, locale) {
  if (!source) return '';
  const prepare = (value) => {
    if (!value || typeof value !== 'object') return value;
    const copy = JSON.parse(JSON.stringify(value));
    if (!copy.url) copy.url = canonical;
    if (!copy.inLanguage) copy.inLanguage = locale;
    return copy;
  };
  const data = Array.isArray(source) ? source.map(prepare) : prepare(source);
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function buildFavicon(site) {
  const theme = site.theme || {};
  const brand = theme.brand || '#1f6f5c';
  const paper = theme.paper || '#f7f5f0';
  const glyph = site.brand.faviconGlyph || 'M20 4c6 5 10 10 10 16a10 10 0 1 1-20 0C10 14 14 9 20 4Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${brand}"/><g transform="translate(8 8)"><path d="${glyph}" fill="${paper}" fill-rule="evenodd"/></g></svg>\n`;
}

function sitemapXml(site, pages) {
  const base = normalizeBaseUrl(site.baseUrl);
  const defaultLocale = site.defaultLocale;
  const urls = [];

  for (const page of pages) {
    for (const locale of site.locales) {
      const loc = absoluteUrl(base, locale.code, page.path);
      const alternates = site.locales
        .map(
          (entry) =>
            `    <xhtml:link rel="alternate" hreflang="${entry.code}" href="${absoluteUrl(base, entry.code, page.path)}" />`
        )
        .join('\n');
      const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${absoluteUrl(base, defaultLocale, page.path)}" />`;
      urls.push(`  <url>\n    <loc>${loc}</loc>\n${alternates}\n${xDefault}\n  </url>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

function validate(site, pages) {
  ensure(site.brand && site.brand.name, 'content/site.json must define brand.name');
  ensure(site.baseUrl, 'content/site.json must define baseUrl');
  ensureUrl(site.baseUrl, 'site.baseUrl');
  ensure(Array.isArray(site.locales) && site.locales.length === 2, 'site.locales must list exactly two locales');
  const codes = site.locales.map((entry) => entry.code);
  ensure(codes.includes('ar') && codes.includes('en'), 'site.locales must include ar and en');
  ensure(codes.includes(site.defaultLocale), 'site.defaultLocale must be one of the locales');
  ensure(Array.isArray(site.nav) && site.nav.length > 0, 'site.nav must list at least one navigation item');
  ensure(site.contacts && site.contacts.whatsapp, 'site.contacts.whatsapp is required');
  ensure(pages.length > 0, 'content/pages must contain at least one page');

  const keys = new Set();
  const paths = new Set();
  for (const page of pages) {
    ensure(page.key, `A page in ${page.__file} has no key`);
    ensure(!keys.has(page.key), `Duplicate page key: ${page.key}`);
    keys.add(page.key);
    ensure(typeof page.path === 'string', `Page "${page.key}" has no path`);
    page.path = normalizePagePath(page.path);
    ensure(!paths.has(page.path), `Duplicate page path: ${page.path}`);
    paths.add(page.path);
    ensure(page.template, `Page "${page.key}" has no template`);
    ensure(
      fs.existsSync(path.join(root, 'src', 'templates', 'pages', `${page.template}.html`)),
      `Page "${page.key}" points to a missing template: ${page.template}`
    );
    for (const locale of site.locales) {
      const data = page[locale.code];
      ensure(data && typeof data === 'object', `Page "${page.key}" is missing the ${locale.code} content`);
      ensure(data.title, `Page "${page.key}" (${locale.code}) needs a title`);
      ensure(data.description, `Page "${page.key}" (${locale.code}) needs a description`);
    }
  }

  for (const item of site.nav) {
    ensure(item.key && item.path, 'Every navigation item needs a key and a path');
    const basePath = normalizePagePath(item.path.split('#')[0] || '/');
    ensure(
      paths.has(basePath),
      `Navigation item "${item.key}" links to ${basePath}, but no page uses that path`
    );
  }
}

/**
 * Shared content is written once and used by several pages. Two small
 * enrichment passes keep templates free of lookups the tiny engine cannot
 * express (for example, resolving a badge code to its bilingual label).
 */
function prepareShared(source) {
  const data = JSON.parse(JSON.stringify(source || {}));

  if (data.menu) {
    const menu = data.menu;
    const labels = menu.badges || {};
    const allItems = [];
    let categoryIndex = 0;

    for (const category of menu.categories || []) {
      category.number = String(categoryIndex + 1).padStart(2, '0');
      categoryIndex += 1;
      category.nameAr = category.name?.ar || '';
      category.nameEn = category.name?.en || '';
      category.itemCount = (category.items || []).length;
      category.cover =
        category.image?.src ||
        category.cover ||
        (category.items?.[0]
          ? `/visuals/menu/${category.items[0].id}.svg`
          : '/visuals/hero-oven.svg');
      category.coverAlt =
        category.image?.alt ||
        category.coverAlt || {
          ar: `${category.name.ar} — رسم توضيحي`,
          en: `${category.name.en} — illustration`
        };

      for (const item of category.items || []) {
        item.nameAr = item.name?.ar || '';
        item.nameEn = item.name?.en || '';
        item.descAr = item.desc?.ar || '';
        item.descEn = item.desc?.en || '';
        item.categoryName = category.name;
        item.categoryId = category.id;
        item.badgesAttr = (item.badges || []).join(' ');
        item.badgeList = (item.badges || []).map((code) => ({
          code,
          label: labels[code] || { ar: code, en: code }
        }));

        if (Array.isArray(item.sizes) && item.sizes.length > 0) {
          item.hasSizes = true;
          for (const size of item.sizes) {
            size.labelAr = size.label?.ar || '';
            size.labelEn = size.label?.en || '';
          }
          item.priceFrom = Math.min(...item.sizes.map((size) => size.price));
          item.defaultSizeCode = item.sizes[0].code;
          item.defaultSizeLabel = item.sizes[0].label;
          item.defaultSizeLabelAr = item.sizes[0].labelAr;
          item.defaultSizeLabelEn = item.sizes[0].labelEn;
          item.defaultPrice = item.sizes[0].price;
        } else {
          item.hasSizes = false;
          item.priceFrom = item.price;
          item.defaultSizeCode = '';
          item.defaultSizeLabel = '';
          item.defaultSizeLabelAr = '';
          item.defaultSizeLabelEn = '';
          item.defaultPrice = item.price;
        }

        item.sizeOptionsAttr = JSON.stringify(
          (item.sizes || []).map((size) => ({
            code: size.code,
            labelAr: size.labelAr,
            labelEn: size.labelEn,
            price: size.price
          }))
        );

        if (!item.image) {
          item.image = {
            src: `/visuals/menu/${item.id}.svg`,
            alt: {
              ar: `${item.name.ar} — رسم توضيحي`,
              en: `${item.name.en} — illustration`
            },
            width: 600,
            height: 600
          };
        }

        allItems.push(item);
      }
    }

    menu.bestsellers = (menu.featured || [])
      .map((id) => allItems.find((item) => item.id === id))
      .filter(Boolean);
    menu.totalItems = allItems.length;
  }

  return data;
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function formatClock(raw, locale) {
  const [hourPart, minutePart] = String(raw).split(':');
  let hour = Number(hourPart);
  const minute = Number(minutePart || 0);
  let period;

  if (hour === 24 || hour === 0) {
    hour = 12;
    period = locale === 'ar' ? 'ص' : 'am';
  } else if (hour >= 12) {
    hour = hour > 12 ? hour - 12 : 12;
    period = locale === 'ar' ? 'م' : 'pm';
  } else {
    period = locale === 'ar' ? 'ص' : 'am';
  }

  let label = `${hour}:${String(minute).padStart(2, '0')}`;
  if (locale === 'ar') {
    label = label.replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);
  }
  return `${label} ${period}`;
}

function enrichBranches(data, siteData, locale) {
  if (!data.branches || !Array.isArray(data.branches.items)) return data;
  const days = siteData.days || [];
  data.branches.items = data.branches.items.map((branch, branchIndex) => {
    const number = String(branch.whatsapp || '').replace(/[^\d]/g, '');
    const intro = branch.whatsappIntro ? `?text=${encodeURIComponent(branch.whatsappIntro)}` : '';
    const hours = (branch.hours || []).map((day, index) => ({
      ...day,
      day: days[index] || '',
      openLabel: formatClock(day.open, locale),
      closeLabel: formatClock(day.close, locale),
      rangeLabel: `${formatClock(day.open, locale)} – ${formatClock(day.close, locale)}`
    }));
    return {
      ...branch,
      number: String(branchIndex + 1).padStart(2, '0'),
      hours,
      phoneUrl: `tel:${String(branch.phone || '').replace(/[^\d+]/g, '')}`,
      whatsappUrl: `https://wa.me/${number}${intro}`,
      mapsUrl:
        branch.mapsUrl ||
        `https://maps.google.com/?q=${encodeURIComponent(`${branch.lat},${branch.lng}`)}`,
      href: localeUrl(locale, `/branches/#branch-${branch.id}`),
      schedule: hours.map((day) => `${day.open}-${day.close}`).join(',')
    };
  });
  return data;
}

/**
 * Content authors write internal links as `/menu/` or `/#contact` without a
 * language prefix. Localise every `href` in the page data so both languages
 * keep pointing at their own copy of the page.
 */
function localizeContentLinks(value, locale) {
  if (Array.isArray(value)) {
    for (const item of value) localizeContentLinks(item, locale);
    return value;
  }
  if (!value || typeof value !== 'object') return value;
  for (const [key, item] of Object.entries(value)) {
    if (
      key === 'href' &&
      typeof item === 'string' &&
      item.startsWith('/') &&
      !item.startsWith('//') &&
      !/^\/(ar|en)(\/|$)/.test(item)
    ) {
      value[key] = localeUrl(locale, item);
    } else {
      localizeContentLinks(item, locale);
    }
  }
  return value;
}

function emailLink(email) {
  return `mailto:${email}`;
}

function phoneLink(phone) {
  return `tel:${String(phone).replace(/[^\d+]/g, '')}`;
}

function buildContext({ site, page, locale, nav, languages, shared }) {
  const base = normalizeBaseUrl(site.baseUrl);
  const siteData = localize(site, locale);
  const pageData = localizeContentLinks(localize(page[locale], locale), locale);
  const sharedData = enrichBranches(localize(shared, locale), siteData, locale);
  pageData.key = page.key;
  pageData.path = page.path;
  pageData.template = page.template;
  const entry = localeMeta(site, locale);
  const canonical = absoluteUrl(base, locale, page.path);
  const otherEntry = localeMeta(site, locale === 'ar' ? 'en' : 'ar');

  const alternates = site.locales.map((item) => ({
    hreflang: item.code,
    href: absoluteUrl(base, item.code, page.path)
  }));
  alternates.push({
    hreflang: 'x-default',
    href: absoluteUrl(base, site.defaultLocale, page.path)
  });

  const contacts = siteData.contacts || {};
  const whatsappNumber = String(site.contacts.whatsapp).replace(/[^\d]/g, '');
  const whatsappIntro = contacts.whatsappIntro || '';
  const whatsappUrl = `https://wa.me/${whatsappNumber}${whatsappIntro ? `?text=${encodeURIComponent(whatsappIntro)}` : ''}`;

  siteData.contacts.phoneUrl = phoneLink(contacts.phoneHref || site.contacts.phoneHref || site.contacts.phoneDisplay);
  siteData.contacts.emailUrl = emailLink(contacts.email);
  siteData.contacts.whatsappUrl = whatsappUrl;
  siteData.contacts.whatsappNumber = whatsappNumber;
  siteData.header = siteData.header || {};
  if (site.header && site.header.cta) {
    siteData.header.ctaHref = localeUrl(locale, site.header.cta.path);
  }
  siteData.header.homeHref = localeUrl(locale, '/');
  siteData.social = (siteData.social || []).map((item) => ({
    ...item,
    iconSvg: socialIcon(item.icon)
  }));
  siteData.cartKey = site.cartKey || 'site-cart';

  const ogImageSetting = (site.assets && site.assets.ogImage) || 'auto';
  const ogImage =
    ogImageSetting === 'auto'
      ? `${base}/og-image.png`
      : ogImageSetting.startsWith('http')
        ? ogImageSetting
        : `${base}${ogImageSetting.startsWith('/') ? '' : '/'}${ogImageSetting}`;

  const faviconSetting = (site.assets && site.assets.favicon) || 'auto';
  const favicon = faviconSetting === 'auto' ? '/favicon.svg' : faviconSetting;

  const navData = nav.map((item) => ({
    ...localize(item, locale),
    href: localeUrl(locale, item.path),
    active: item.key === page.key
  }));

  return {
    ...pageData,
    site: siteData,
    page: pageData,
    data: sharedData,
    nav: navData,
    homeHref: localeUrl(locale, '/'),
    menuHref: localeUrl(locale, '/menu/'),
    branchesHref: localeUrl(locale, '/branches/'),
    aboutHref: localeUrl(locale, '/about/'),
    lang: entry.code,
    dir: entry.dir || (entry.code === 'ar' ? 'rtl' : 'ltr'),
    isRtl: (entry.dir || (entry.code === 'ar' ? 'rtl' : 'ltr')) === 'rtl',
    locale,
    localeName: entry.name,
    canonical,
    alternates,
    ogImage,
    ogTitle: pageData.ogTitle || pageData.title,
    ogDescription: pageData.ogDescription || pageData.description,
    ogImageAlt: (siteData.seo && siteData.seo.ogImageAlt) || siteData.brand.name,
    ogType: pageData.ogType || 'website',
    ogLocale: locale === 'ar' ? 'ar_SA' : 'en_US',
    ogLocaleAlternate: locale === 'ar' ? 'en_US' : 'ar_SA',
    robots: page.noindex || pageData.noindex ? 'noindex,nofollow' : 'index,follow',
    language: {
      current: entry.code,
      currentName: entry.name,
      other: otherEntry.code,
      otherName: languages.find((item) => item.code === otherEntry.code).name,
      url: localeUrl(otherEntry.code, page.path)
    },
    fontPreload:
      locale === 'ar' ? '/fonts/tajawal-arabic-400.woff2' : '/fonts/tajawal-latin-400.woff2',
    displayFontPreload:
      locale === 'ar' ? '/fonts/lalezar-arabic.woff2' : '/fonts/lalezar-latin.woff2',
    csp: buildCsp(site),
    favicon,
    themeColor: (site.theme && site.theme.ink) || '#0f1d2a',
    jsonLdScript: buildJsonLd(pageData.jsonLd, canonical, locale),
    bodyClass: pageData.bodyClass || ''
  };
}

function main() {
  const site = loadSite(root);
  const pages = loadPages(root);
  const shared = prepareShared(loadData(root));
  validate(site, pages);

  const languages = site.locales.map((entry) => ({ code: entry.code, name: entry.name }));
  const orderedPages = [...pages].sort((a, b) => (a.order || 0) - (b.order || 0) || a.path.localeCompare(b.path));

  let rendered = 0;
  for (const page of pages) {
    for (const entry of site.locales) {
      const context = buildContext({
        site,
        page,
        locale: entry.code,
        nav: site.nav,
        languages,
        shared
      });
      context.body = engine.render(`pages/${page.template}.html`, context);
      const html = engine.render('layouts/base.html', context);
      const output = path.join(root, pageOutputFile(entry.code, page.path));
      writeFile(output, html);
      rendered += 1;
    }
  }

  const defaultEntry = localeMeta(site, site.defaultLocale);
  const redirectContext = {
    site: localize(site, site.defaultLocale),
    lang: defaultEntry.code,
    dir: defaultEntry.dir,
    language: {
      current: defaultEntry.code,
      currentName: defaultEntry.name,
      other: defaultEntry.code === 'ar' ? 'en' : 'ar',
      otherName: languages.find((item) => item.code !== defaultEntry.code).name,
      url: localeUrl(site.defaultLocale, '/')
    },
    csp: buildCsp(site),
    favicon: (site.assets && site.assets.favicon !== 'auto' && site.assets.favicon) || '/favicon.svg',
    themeColor: (site.theme && site.theme.ink) || '#0f1d2a',
    description: localize(site.brand.tagline, site.defaultLocale),
    target: localeUrl(site.defaultLocale, '/'),
    fontPreload:
      site.defaultLocale === 'ar' ? '/fonts/tajawal-arabic-400.woff2' : '/fonts/tajawal-latin-400.woff2'
  };
  writeFile(path.join(root, 'index.html'), engine.render('root-redirect.html', redirectContext));

  writeFile(path.join(root, 'public', 'sitemap.xml'), sitemapXml(site, orderedPages));

  const robots = [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${normalizeBaseUrl(site.baseUrl)}/sitemap.xml`,
    ''
  ].join('\n');
  writeFile(path.join(root, 'public', 'robots.txt'), robots);

  const assets = site.assets || {};
  if (!assets.favicon || assets.favicon === 'auto') {
    writeFile(path.join(root, 'public', 'favicon.svg'), buildFavicon(site));
  }
  if (!assets.ogImage || assets.ogImage === 'auto') {
    fs.writeFileSync(path.join(root, 'public', 'og-image.png'), makeSocialCard(site.theme || {}));
  }

  console.log(`Pages written: ${rendered} HTML files (${pages.length} page${pages.length === 1 ? '' : 's'} × ${site.locales.length} languages).`);
  console.log('Wrote: index.html redirect, sitemap.xml, robots.txt, favicon.svg, og-image.png');
}

main();
