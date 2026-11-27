import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  absoluteUrl,
  loadData,
  loadPages,
  loadSite,
  localize,
  localeUrl,
  normalizeBaseUrl,
  pageOutputFile
} from './lib/site.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) errors.push(message);
  return condition;
}

function warn(condition, message) {
  if (!condition) warnings.push(message);
}

function decodeHtml(value) {
  return String(value)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
}

function stripTags(value) {
  return decodeHtml(String(value).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function attribute(tag, name) {
  const match = tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i'));
  return match ? decodeHtml(match[1]) : null;
}

function metaContent(html, key, value) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if (attribute(tag, key) === value) return attribute(tag, 'content');
  }
  return null;
}

function linkTag(html, rel, hreflang = null) {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if ((attribute(tag, 'rel') || '').toLowerCase() !== rel) continue;
    if (hreflang !== null && attribute(tag, 'hreflang') !== hreflang) continue;
    return tag;
  }
  return null;
}

function resolveLocalFile(pathname) {
  let clean = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (clean === '') return path.join(root, 'index.html');
  if (clean.startsWith('src/')) return path.join(root, clean);
  if (clean.startsWith('assets/')) return path.join(root, 'dist', clean);
  return path.join(root, 'public', clean);
}

function isExternal(value) {
  return /^(https?:)?\/\//i.test(value) || /^(mailto|tel|sms|data|blob):/i.test(value) || value.startsWith('#');
}

function pageKeyForPath(pathname) {
  let value = pathname;
  if (value === '') value = '/';
  if (!value.endsWith('/')) value = `${value}/`;
  return value;
}

function main() {
  const site = loadSite(root);
  const pages = loadPages(root);
  const base = normalizeBaseUrl(site.baseUrl);
  const locales = site.locales.map((entry) => entry.code);
  const defaultLocale = site.defaultLocale;

  const pageUrls = new Map();
  for (const page of pages) {
    for (const locale of locales) pageUrls.set(localeUrl(locale, page.path), page);
  }

  const titles = new Map();
  const descriptions = new Map();
  const htmlCache = new Map();

  const htmlFor = (file) => {
    if (!htmlCache.has(file)) {
      htmlCache.set(file, fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
    }
    return htmlCache.get(file);
  };

  const pageFileForUrl = (url) => {
    const match = url.match(/^\/([a-z]{2})\//);
    if (!match) return null;
    const page = pageUrls.get(url);
    if (!page) return null;
    return path.join(root, pageOutputFile(match[1], page.path));
  };

  for (const page of pages) {
    for (const locale of locales) {
      const output = pageOutputFile(locale, page.path);
      const file = path.join(root, output);
      if (!check(fs.existsSync(file), `Missing page: ${output}`)) continue;
      const html = htmlFor(file);
      const text = decodeHtml(html);
      const entry = site.locales.find((item) => item.code === locale);

      check(
        new RegExp(`<html[^>]*lang="${locale}"[^>]*dir="${entry.dir}"`, 'i').test(html),
        `${output}: <html lang="${locale}" dir="${entry.dir}"> is missing`
      );

      const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
      check(title.length > 0, `${output}: missing <title>`);
      const description = metaContent(html, 'name', 'description') || '';
      check(description.length > 0, `${output}: missing meta description`);
      check(description.length <= 180, `${output}: meta description is longer than 180 characters`);
      check(!titles.has(`${locale}:${title}`), `${output}: duplicate title "${title}"`);
      check(!descriptions.has(`${locale}:${description}`), `${output}: duplicate description`);
      titles.set(`${locale}:${title}`, output);
      descriptions.set(`${locale}:${description}`, output);

      const canonicalTag = linkTag(html, 'canonical');
      const canonical = canonicalTag ? attribute(canonicalTag, 'href') : null;
      const expectedCanonical = absoluteUrl(base, locale, page.path);
      check(canonical === expectedCanonical, `${output}: canonical should be ${expectedCanonical}`);

      for (const code of locales) {
        const tag = linkTag(html, 'alternate', code);
        const href = tag ? attribute(tag, 'href') : null;
        const expected = absoluteUrl(base, code, page.path);
        check(href === expected, `${output}: hreflang="${code}" should point to ${expected}`);
      }
      const xDefault = linkTag(html, 'alternate', 'x-default');
      check(
        xDefault && attribute(xDefault, 'href') === absoluteUrl(base, defaultLocale, page.path),
        `${output}: hreflang="x-default" is missing or wrong`
      );

      const ogTitle = metaContent(html, 'property', 'og:title');
      const ogImage = metaContent(html, 'property', 'og:image');
      check(Boolean(ogTitle), `${output}: missing og:title`);
      check(Boolean(ogImage), `${output}: missing og:image`);
      if (ogImage) {
        try {
          const asset = resolveLocalFile(new URL(ogImage).pathname);
          check(fs.existsSync(asset), `${output}: og:image file is missing (${ogImage})`);
        } catch {
          errors.push(`${output}: og:image is not a valid URL (${ogImage})`);
        }
      }

      const csp = metaContent(html, 'http-equiv', 'Content-Security-Policy') || '';
      check(csp.includes("script-src 'self'"), `${output}: CSP must allow scripts only from self`);
      check(!csp.includes("'unsafe-inline'"), `${output}: CSP must not allow unsafe-inline`);
      check(!csp.includes("'unsafe-eval'"), `${output}: CSP must not allow unsafe-eval`);
      check(csp.includes("style-src 'self'"), `${output}: CSP must restrict styles to self`);
      check(csp.includes("object-src 'none'"), `${output}: CSP must disable object-src`);

      const inlineScripts = (html.match(/<script\b[^>]*>/gi) || []).filter((tag) => {
        if (/\bsrc\s*=/.test(tag)) return false;
        return !/type\s*=\s*"application\/ld\+json"/i.test(tag);
      });
      check(inlineScripts.length === 0, `${output}: inline script found (CSP forbids it)`);
      check(!/\sstyle\s*=/i.test(html), `${output}: inline style attribute found (CSP forbids it)`);
      check(!/lorem/i.test(text), `${output}: "lorem" placeholder text found`);

      const headings = html.match(/<h1\b/gi) || [];
      check(headings.length === 1, `${output}: expected exactly one <h1>, found ${headings.length}`);
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
      const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
      check(duplicateIds.length === 0, `${output}: duplicate id(s): ${[...new Set(duplicateIds)].join(', ')}`);

      for (const match of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
        try {
          const data = JSON.parse(decodeHtml(match[1]));
          check(Boolean(data['@context']), `${output}: JSON-LD is missing @context`);
          check(Boolean(data['@type']), `${output}: JSON-LD is missing @type`);
          check(Boolean(data.url), `${output}: JSON-LD is missing url`);
          check(Boolean(data.inLanguage), `${output}: JSON-LD is missing inLanguage`);
        } catch {
          errors.push(`${output}: JSON-LD is not valid JSON`);
        }
      }

      const footerCopy = localize(site.footer.copyright, locale);
      const credit = localize(site.footer.creditLabel, locale);
      check(text.includes(footerCopy), `${output}: footer copyright is missing`);
      check(text.includes(credit), `${output}: footer credit line is missing`);
      check(html.includes('https://fedaamohamed.com'), `${output}: footer credit link is missing`);
      const creditTag = (html.match(/<a\b[^>]*fedaamohamed\.com[^>]*>/gi) || [])[0] || '';
      check(/rel="[^"]*noopener[^"]*"/i.test(creditTag), `${output}: footer credit link needs rel="noopener"`);

      check(html.includes('data-basket'), `${output}: the order basket dialog is missing`);
      const waFloat = (html.match(/<a[^>]*class="[^"]*wa-float[^"]*"[^>]*>/i) || [])[0] || '';
      check(Boolean(waFloat), `${output}: the sticky WhatsApp button is missing`);
      check(waFloat.includes('wa.me/'), `${output}: the sticky WhatsApp button has no wa.me link`);
      check(/rel="[^"]*noopener[^"]*"/i.test(waFloat), `${output}: the sticky WhatsApp button needs rel="noopener"`);

      const langTag = (html.match(/<a[^>]*class="lang-link"[^>]*>/i) || [])[0] || '';
      const otherLocale = locale === 'ar' ? 'en' : 'ar';
      check(
        attribute(langTag, 'href') === localeUrl(otherLocale, page.path),
        `${output}: language switch should point to ${localeUrl(otherLocale, page.path)}`
      );

      const forbidden = /(coming soon|قريبًا|قريبا|OpenCode|ChatGPT|DeepSeek|Claude|artificial intelligence|generated by|تم إنشاؤه بواسطة)/i;
      check(!forbidden.test(text), `${output}: unfinished or tool-branded copy was found`);

      if (page.key === 'home') {
        check((html.match(/data-bake-slot/g) || []).length === 5, `${output}: the oven timeline should have five batches`);
        check((html.match(/data-add-item/g) || []).length === 4, `${output}: the home page should offer four best sellers`);
      }

      if (page.key === 'menu') {
        check((html.match(/data-menu-item/g) || []).length === 45, `${output}: the menu should render 45 items`);
        check((html.match(/data-add-item/g) || []).length === 45, `${output}: every menu item needs an add button`);
        check((html.match(/data-menu-section/g) || []).length === 8, `${output}: the menu should have eight sections`);
      }

      if (page.key === 'branches') {
        check((html.match(/data-branch-card/g) || []).length === 4, `${output}: the branches page should have four branches`);
      }

      const images = html.match(/<img\b[^>]*>/gi) || [];
      for (const image of images) {
        check(/\balt\s*=/.test(image), `${output}: an <img> has no alt attribute`);
        warn(/\bwidth\s*=/.test(image) && /\bheight\s*=/.test(image), `${output}: an <img> should declare width and height`);
        warn(/\bloading\s*=/.test(image) || /\bfetchpriority\s*=/.test(image), `${output}: an <img> should declare loading or fetchpriority`);
      }

      const anchors = html.match(/<a\b[^>]*>/gi) || [];
      for (const anchor of anchors) {
        if (attribute(anchor, 'target') === '_blank') {
          const rel = attribute(anchor, 'rel') || '';
          check(/\bnoopener\b/.test(rel), `${output}: target="_blank" link without rel="noopener"`);
        }
      }

      const assets = html.match(/(?:href|src)\s*=\s*"([^"]+)"/gi) || [];
      for (const raw of assets) {
        const value = decodeHtml(raw.replace(/^(?:href|src)\s*=\s*"/i, '').replace(/"$/, ''));
        if (value === '') continue;

        if (value.startsWith('#')) {
          const anchor = decodeURIComponent(value.slice(1));
          check(html.includes(`id="${anchor}"`), `${output}: missing anchor target ${value}`);
          continue;
        }

        if (isExternal(value)) continue;
        let url;
        try {
          url = new URL(value, 'https://local.test');
        } catch {
          errors.push(`${output}: invalid URL ${value}`);
          continue;
        }
        const pathname = url.pathname;
        const isPageLike = !/\.[a-z0-9]+$/i.test(pathname) && !pathname.startsWith('/assets/');
        if (isPageLike) {
          const target = pageKeyForPath(pathname);
          check(pageUrls.has(target), `${output}: broken internal link ${value}`);
          if (url.hash) {
            const anchor = decodeURIComponent(url.hash.slice(1));
            const targetFile = pageFileForUrl(target);
            check(
              Boolean(targetFile) && htmlFor(targetFile).includes(`id="${anchor}"`),
              `${output}: missing anchor target ${value}`
            );
          }
        } else {
          check(fs.existsSync(resolveLocalFile(pathname)), `${output}: missing asset ${value}`);
        }
      }
    }
  }

  const data = loadData(root);
  const menu = data.menu;
  if (check(Boolean(menu), 'content/data/menu.json is missing')) {
    const categories = Array.isArray(menu.categories) ? menu.categories : [];
    check(categories.length === 8, `menu: expected 8 categories, found ${categories.length}`);
    check(
      categories.some((category) => category.id === 'oriental-sweets'),
      'menu: the oriental sweets category is missing'
    );
    const allItems = categories.flatMap((category) => category.items || []);
    check(allItems.length === 45, `menu: expected 45 items, found ${allItems.length}`);
    const ids = new Set();
    let unique = true;
    for (const item of allItems) {
      if (!item.id || ids.has(item.id)) unique = false;
      ids.add(item.id);
      check(Boolean(item.name?.ar && item.name?.en), `menu: ${item.id} needs a name in both languages`);
      check(Boolean(item.desc?.ar && item.desc?.en), `menu: ${item.id} needs a description in both languages`);
      const hasPrice =
        Array.isArray(item.sizes) && item.sizes.length > 0
          ? item.sizes.every((size) => Number(size.price) > 0 && size.label?.ar && size.label?.en)
          : Number(item.price) > 0;
      check(hasPrice, `menu: ${item.id} needs a valid price or size prices`);
      check(
        fs.existsSync(resolveLocalFile(`/visuals/menu/${item.id}.svg`)),
        `menu: illustration missing for ${item.id}`
      );
    }
    check(unique, 'menu: item ids must be unique');
    check(Array.isArray(menu.featured) && menu.featured.length === 4, 'menu: four featured items are required');
  }

  const branches = data.branches;
  if (check(Boolean(branches), 'content/data/branches.json is missing')) {
    check(Array.isArray(branches.items) && branches.items.length === 4, 'branches: expected four branches');
    for (const branch of branches.items || []) {
      check(Boolean(branch.name?.ar && branch.name?.en), `branches: ${branch.id} needs a bilingual name`);
      check(Array.isArray(branch.hours) && branch.hours.length === 7, `branches: ${branch.id} needs seven opening-hour rows`);
      check(Boolean(branch.map), `branches: ${branch.id} needs a map card`);
      check(fs.existsSync(resolveLocalFile(branch.map)), `branches: map missing for ${branch.id}`);
      check(Boolean(branch.whatsapp && branch.phone), `branches: ${branch.id} needs phone and WhatsApp`);
    }
  }

  const cssFile = path.join(root, 'src', 'styles', 'main.css');
  if (fs.existsSync(cssFile)) {
    const css = fs.readFileSync(cssFile, 'utf8');
    for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      const value = match[1].trim();
      if (/^(data:|https?:)/i.test(value)) continue;
      check(fs.existsSync(resolveLocalFile(value)), `CSS references a missing asset: ${value}`);
    }
  } else {
    errors.push('src/styles/main.css is missing');
  }

  const redirectFile = path.join(root, 'index.html');
  if (check(fs.existsSync(redirectFile), 'index.html redirect is missing')) {
    const html = fs.readFileSync(redirectFile, 'utf8');
    const refresh = metaContent(html, 'http-equiv', 'refresh') || '';
    check(refresh.includes(`url=/ar/`) || refresh.includes(`url=/en/`), 'index.html: meta refresh is missing');
    check(html.includes(`href="/${defaultLocale}/"`), 'index.html: link to the default locale is missing');
    check((html.match(/lorem/i) || []).length === 0, 'index.html: "lorem" found');
  }

  const sitemapFile = path.join(root, 'public', 'sitemap.xml');
  if (check(fs.existsSync(sitemapFile), 'public/sitemap.xml is missing')) {
    const xml = fs.readFileSync(sitemapFile, 'utf8');
    for (const url of pageUrls.keys()) {
      check(xml.includes(`<loc>${base}${url}</loc>`), `sitemap.xml: missing ${url}`);
    }
    check(xml.includes('hreflang="x-default"'), 'sitemap.xml: missing x-default alternates');
  }

  const robotsFile = path.join(root, 'public', 'robots.txt');
  if (check(fs.existsSync(robotsFile), 'public/robots.txt is missing')) {
    const robots = fs.readFileSync(robotsFile, 'utf8');
    check(robots.includes(`Sitemap: ${base}/sitemap.xml`), 'robots.txt: sitemap URL is missing');
  }

  const faviconSetting = (site.assets && site.assets.favicon) || 'auto';
  const favicon =
    faviconSetting === 'auto'
      ? path.join(root, 'public', 'favicon.svg')
      : path.join(root, 'public', faviconSetting.replace(/^\/+/, ''));
  check(fs.existsSync(favicon), 'Favicon file is missing');

  const distAssets = path.join(root, 'dist', 'assets');
  if (fs.existsSync(distAssets)) {
    const bundleBytes = fs
      .readdirSync(distAssets)
      .filter((name) => name.endsWith('.css') || name.endsWith('.js'))
      .reduce((total, name) => total + fs.statSync(path.join(distAssets, name)).size, 0);
    check(
      bundleBytes > 0 && bundleBytes < 150 * 1024,
      `dist bundle is ${Math.round(bundleBytes / 1024)} KB; the target is under 150 KB of JS+CSS`
    );
  }

  console.log('');
  for (const warning of warnings) console.log(`Warning: ${warning}`);
  if (errors.length > 0) {
    console.error('');
    for (const error of errors) console.error(`Error: ${error}`);
    console.error(`\nCheck failed: ${errors.length} error(s), ${warnings.length} warning(s), ${checks} assertions.`);
    process.exit(1);
  }

  console.log(`Check passed: ${pages.length} page pair(s), ${pages.length * locales.length} HTML files, ${checks} assertions, ${warnings.length} warning(s).`);
}

main();
