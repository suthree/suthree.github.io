#!/usr/bin/env node
// Unified post-build pipeline shared by GitHub Pages & Cloudflare Pages:
// 1. Copy self-hosted JetBrains Mono Latin WOFF2 & KaTeX WOFF2 fonts into dist/ (zero external font CDN)
// 2. Build Pagefind static search index into dist/pagefind/
// 3. Generate deterministic dist/sitemap.xml against canonical PUBLIC_SITE_URL
// 4. Enforce X-Robots-Tag: noindex on Cloudflare Pages preview branches
// 5. Run full OPSEC desensitization scan across source, git history, dist, and Pagefind binary index
import { execFileSync } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runRepoScan } from '../scripts/desensitize-scan.mjs';

const rootDir = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const distDir = join(rootDir, 'dist');
const siteUrl = (process.env.PUBLIC_SITE_URL || 'https://suthree.github.io').replace(/\/+$/, '');

if (!existsSync(distDir)) {
  console.error('[postbuild FAIL] dist/ does not exist. Run astro build first.');
  process.exit(1);
}

// 1. Self-host JetBrains Mono Latin 400/600 WOFF2 + KaTeX WOFF2 fonts so zero external font requests happen
const fontsOut = join(distDir, 'fonts');
mkdirSync(fontsOut, { recursive: true });

const jbMonoDir = join(rootDir, 'node_modules/@fontsource/jetbrains-mono/files');
for (const file of ['jetbrains-mono-latin-400-normal.woff2', 'jetbrains-mono-latin-600-normal.woff2']) {
  const src = join(jbMonoDir, file);
  if (existsSync(src)) {
    copyFileSync(src, join(fontsOut, file));
  }
}

const katexFontsSrc = join(rootDir, 'node_modules/katex/dist/fonts');
const katexFontsOut = join(distDir, 'fonts/katex');
if (existsSync(katexFontsSrc)) {
  mkdirSync(katexFontsOut, { recursive: true });
  for (const f of readdirSync(katexFontsSrc)) {
    if (f.endsWith('.woff2')) {
      copyFileSync(join(katexFontsSrc, f), join(katexFontsOut, f));
    }
  }
}

// 2. Run Pagefind static indexing
const pagefindBin = join(rootDir, 'node_modules/.bin/pagefind');
execFileSync(pagefindBin, ['--site', distDir], { stdio: 'inherit' });

// 3. Collect all HTML routes in dist/ and generate deterministic sitemap.xml
function collectHtmlRoutes(dir) {
  const routes = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'pagefind' || entry.name === '_astro' || entry.name === 'fonts') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      routes.push(...collectHtmlRoutes(full));
    } else if (entry.isFile() && entry.name === 'index.html') {
      const relDir = relative(distDir, dir).replace(/\\/g, '/');
      routes.push(relDir ? `/${relDir}/` : '/');
    }
  }
  return routes.sort();
}

const routes = collectHtmlRoutes(distDir).filter((r) => r !== '/404/');
const buildDate = new Date().toISOString().slice(0, 10);
const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...routes.map(
    (route) =>
      `  <url><loc>${siteUrl}${route}</loc><lastmod>${buildDate}</lastmod></url>`,
  ),
  '</urlset>',
  '',
].join('\n');

writeFileSync(join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

// 3b. Stamp immutable release metadata (VERSION + RELEASE_COMMIT) into dist/
copyFileSync(join(rootDir, 'VERSION'), join(distDir, 'VERSION'));
try {
  const headSha = execFileSync('git', ['-C', rootDir, 'rev-parse', '--verify', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  if (/^[0-9a-f]{40}$/.test(headSha)) {
    writeFileSync(join(distDir, 'RELEASE_COMMIT'), `${headSha}\n`, 'utf8');
  }
} catch {
  // Uncommitted initial worktree fallback
}

// 4. Cloudflare Pages Preview isolation: force noindex header on non-main preview branches
const isCfPreview =
  process.env.CF_PAGES === '1' &&
  Boolean(process.env.CF_PAGES_BRANCH) &&
  process.env.CF_PAGES_BRANCH !== 'main';

if (isCfPreview) {
  const headersPath = join(distDir, '_headers');
  appendFileSync(headersPath, '\n/*\n  X-Robots-Tag: noindex, nofollow\n', 'utf8');
  console.log(`[postbuild] Cloudflare preview branch (${process.env.CF_PAGES_BRANCH}) marked noindex.`);
}

// 5. Full OPSEC desensitization gate across source + git history + dist + Pagefind index
const findings = runRepoScan(rootDir, { withDist: true });
if (findings.length > 0) {
  console.error('[postbuild FAIL] Desensitization check failed:');
  for (const f of findings) {
    console.error(`  - ${f}`);
  }
  process.exit(1);
}

const pfEntry = join(distDir, 'pagefind/pagefind-entry.json');
if (!existsSync(pfEntry) || !statSync(pfEntry).isFile()) {
  console.error('[postbuild FAIL] Pagefind entry manifest missing.');
  process.exit(1);
}

console.log(`[postbuild PASS] ${routes.length} canonical routes indexed, fonts bundled, OPSEC scan green.`);
