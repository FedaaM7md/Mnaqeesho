import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const root = path.dirname(fileURLToPath(import.meta.url));

function listHtmlFiles(folder, prefix = '') {
  if (!fs.existsSync(folder)) return {};
  const entries = fs.readdirSync(folder, { withFileTypes: true });
  const files = {};
  for (const entry of entries) {
    const full = path.join(folder, entry.name);
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      Object.assign(files, listHtmlFiles(full, relative));
    } else if (entry.name.endsWith('.html')) {
      files[relative] = full;
    }
  }
  return files;
}

function cleanUrls() {
  const distRoot = path.join(root, 'dist');

  const resolveRequest = (baseFolder, requestPath) => {
    if (requestPath === '/' || !requestPath.endsWith('/') || /\.[a-z0-9]+$/i.test(requestPath)) {
      return null;
    }
    const clean = requestPath.replace(/^\/+/, '');
    const directoryIndex = path.join(baseFolder, clean, 'index.html');
    if (fs.existsSync(directoryIndex)) return `/${clean}/index.html`;
    return null;
  };

  const middleware = (baseFolder) => (req, res, next) => {
    if (!req.url) return next();
    const url = new URL(req.url, 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/') return next();

    const file = resolveRequest(baseFolder, pathname);
    if (file) {
      req.url = `${file}${url.search}`;
      return next();
    }

    const clean = pathname.replace(/^\/+/, '');
    if (!pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(pathname)) {
      if (fs.existsSync(path.join(baseFolder, clean, 'index.html'))) {
        res.statusCode = 301;
        res.setHeader('Location', `${url.pathname}/${url.search}`);
        res.end();
        return;
      }
    }

    next();
  };

  return {
    name: 'clean-local-urls',
    configureServer(server) {
      server.middlewares.use(middleware(root));
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware(distRoot));
    }
  };
}

const site = JSON.parse(fs.readFileSync(path.join(root, 'content', 'site.json'), 'utf8'));
const pageInputs = {};
for (const entry of site.locales) {
  Object.assign(pageInputs, listHtmlFiles(path.join(root, entry.code), entry.code));
}

const inputs = {
  main: path.join(root, 'index.html'),
  ...Object.fromEntries(
    Object.entries(pageInputs).map(([name, file]) => [name.replace(/\.html$/, ''), file])
  )
};

export default defineConfig({
  appType: 'mpa',
  plugins: [tailwindcss(), cleanUrls()],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    reportCompressedSize: false,
    rollupOptions: { input: inputs }
  },
  server: {
    port: 8201,
    strictPort: true,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()'
    }
  },
  preview: {
    port: 8201,
    strictPort: true,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()'
    }
  }
});
