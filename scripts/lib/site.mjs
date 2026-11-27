import fs from 'node:fs';
import path from 'node:path';

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function loadSite(root) {
  const file = path.join(root, 'content', 'site.json');
  if (!fs.existsSync(file)) {
    throw new Error(`Missing site content: ${file}`);
  }
  return readJson(file);
}

export function loadData(root) {
  const folder = path.join(root, 'content', 'data');
  if (!fs.existsSync(folder)) return {};
  const data = {};
  for (const name of fs.readdirSync(folder).filter((entry) => entry.endsWith('.json')).sort()) {
    data[path.basename(name, '.json')] = readJson(path.join(folder, name));
  }
  return data;
}

export function loadPages(root) {
  const folder = path.join(root, 'content', 'pages');
  if (!fs.existsSync(folder)) {
    throw new Error(`Missing pages folder: ${folder}`);
  }
  return fs
    .readdirSync(folder)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const page = readJson(path.join(folder, name));
      page.__file = name;
      return page;
    });
}

export function isBilingual(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 2 && keys.includes('ar') && keys.includes('en');
}

/**
 * Collapses every { ar, en } object into the active locale, recursively.
 * Arrays and objects of any depth are supported.
 */
export function localize(value, locale) {
  if (Array.isArray(value)) {
    return value.map((item) => localize(item, locale));
  }
  if (value && typeof value === 'object') {
    if (isBilingual(value)) {
      if (!(locale in value)) {
        throw new Error(`Content does not define the "${locale}" locale`);
      }
      return localize(value[locale], locale);
    }
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = localize(item, locale);
    }
    return result;
  }
  return value;
}

export function normalizeBaseUrl(baseUrl) {
  return String(baseUrl || '').replace(/\/+$/, '');
}

/**
 * Joins a locale and a logical page path (with an optional hash) into a
 * public URL. `/` becomes `/ar/`, `/about/` becomes `/ar/about/`.
 */
export function localeUrl(locale, pathAndHash = '/') {
  const [rawPath, hash] = String(pathAndHash).split('#');
  let pagePath = rawPath || '/';
  if (!pagePath.startsWith('/')) pagePath = `/${pagePath}`;
  if (pagePath !== '/' && !pagePath.endsWith('/')) pagePath = `${pagePath}/`;
  const base = pagePath === '/' ? `/${locale}/` : `/${locale}${pagePath}`;
  return hash ? `${base}#${hash}` : base;
}

export function absoluteUrl(baseUrl, locale, pagePath) {
  return `${normalizeBaseUrl(baseUrl)}${localeUrl(locale, pagePath)}`;
}

export function normalizePagePath(pagePath) {
  let value = String(pagePath || '/');
  if (!value.startsWith('/')) value = `/${value}`;
  if (value !== '/' && !value.endsWith('/')) value = `${value}/`;
  return value;
}

export function pageOutputFile(locale, pagePath) {
  const normalized = normalizePagePath(pagePath);
  if (normalized === '/') {
    return path.join(locale, 'index.html');
  }
  return path.join(locale, normalized.slice(1), 'index.html');
}

export function localeMeta(site, locale) {
  const entry = (site.locales || []).find((item) => item.code === locale);
  if (!entry) throw new Error(`Unknown locale: ${locale}`);
  return entry;
}

