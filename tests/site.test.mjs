import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { digestToken, scanTextContent } from '../scripts/desensitize-scan.mjs';

const rootDir = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const distDir = join(rootDir, 'dist');

test('desensitization scanner blocks RFC1918 IPs, host secret paths, private repo links, and hashed tokens', () => {
  const syntheticBlocked = new Set([digestToken('secret-internal.example')]);

  assert.equal(
    scanTextContent('Clean public architectural prose on https://suthree.github.io/', 'ok', syntheticBlocked).length,
    0,
  );
  const samplePrivateIp = ['192', '168', '1', '42'].join('.');
  const sampleSecretPath = ['', 'srv', 'secrets', 'apps', 'demo'].join('/');
  const repoBase = ['github.com', 'suthree'].join('/');

  assert.ok(
    scanTextContent(`Connect to ${samplePrivateIp} for db`, 'ip', syntheticBlocked).some((m) =>
      m.includes('private-ip-or-loopback-port'),
    ),
  );
  assert.ok(
    scanTextContent(`Load env from ${sampleSecretPath}`, 'path', syntheticBlocked).some((m) =>
      m.includes('host-secret-or-ops-path'),
    ),
  );
  for (const name of ['BaiZe', ['project', 'template'].join('-'), 'infra-' + 'example']) {
    assert.ok(
      scanTextContent(`See https://${repoBase}/${name}/issues/1`, 'repo', syntheticBlocked).some((m) =>
        m.includes('private-repo-dead-link'),
      ),
    );
  }
  assert.ok(
    scanTextContent('Visit app.secret-internal.example/api', 'domain', syntheticBlocked).some((m) =>
      m.includes('forbidden OPSEC token fingerprint'),
    ),
  );
});

test('built static site integrity, canonical links, zero external fonts/badges, KaTeX, SVG, and Pagefind index', (t) => {
  if (!existsSync(distDir)) {
    t.skip('dist/ not built yet (--fast mode)');
    return;
  }

  const requiredFiles = [
    'index.html',
    'principles/index.html',
    'cases/wanxiang-baize-quant-spine/index.html',
    'cases/deterministic-agent-control-plane/index.html',
    'cases/lean-multiplatform-matrix/index.html',
    'rss.xml',
    'sitemap.xml',
    'VERSION',
    '.nojekyll',
    '_headers',
    'pagefind/pagefind-entry.json',
    'fonts/jetbrains-mono-latin-400-normal.woff2',
  ];

  for (const rel of requiredFiles) {
    assert.ok(existsSync(join(distDir, rel)), `Expected dist/${rel} to exist`);
  }

  const rootVersion = readFileSync(join(rootDir, 'VERSION'), 'utf8').trim();
  assert.equal(readFileSync(join(distDir, 'VERSION'), 'utf8').trim(), rootVersion);
  assert.ok(
    readFileSync(join(distDir, 'index.html'), 'utf8').includes(rootVersion),
    `Expected dist/index.html footer to display ${rootVersion}`,
  );

  const pfEntry = JSON.parse(readFileSync(join(distDir, 'pagefind/pagefind-entry.json'), 'utf8'));
  const totalIndexed = Object.values(pfEntry.languages).reduce((acc, l) => acc + l.page_count, 0);
  assert.ok(totalIndexed >= 5, `Expected Pagefind to index >= 5 pages, got ${totalIndexed}`);

  // Verify every HTML page
  const htmlFiles = [
    'index.html',
    'principles/index.html',
    'cases/wanxiang-baize-quant-spine/index.html',
    'cases/deterministic-agent-control-plane/index.html',
    'cases/lean-multiplatform-matrix/index.html',
  ];

  const bannedExternalRe = /(?:fonts\.googleapis\.com|fonts\.gstatic\.com|img\.shields\.io|github-readme-stats|cdn\.jsdelivr\.net\/npm\/mermaid)/i;

  for (const rel of htmlFiles) {
    const html = readFileSync(join(distDir, rel), 'utf8');
    assert.match(html, /<link rel="canonical" href="https:\/\/suthree\.github\.io\//, `${rel} missing canonical link`);
    assert.doesNotMatch(html, bannedExternalRe, `${rel} contains banned third-party external dependency`);

    // Check internal links resolve inside dist/
    const hrefs = [...html.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]);
    for (const href of hrefs) {
      const clean = href.replace(/^\/+/, '');
      const candidateA = join(distDir, clean);
      const candidateB = join(distDir, clean, 'index.html');
      assert.ok(
        existsSync(candidateA) || existsSync(candidateB),
        `Broken internal link "${href}" in dist/${rel}`,
      );
    }
  }

  // Verify build-time inline SVG architecture diagrams & build-time KaTeX math rendering
  for (const slug of [
    'wanxiang-baize-quant-spine',
    'deterministic-agent-control-plane',
    'lean-multiplatform-matrix',
  ]) {
    const caseHtml = readFileSync(join(distDir, `cases/${slug}/index.html`), 'utf8');
    assert.match(caseHtml, /<svg[^>]*class="[^"]*arch-diagram/, `${slug} missing build-time architecture SVG`);
    assert.match(caseHtml, /class="katex"/, `${slug} missing build-time rendered KaTeX formula`);
    assert.match(caseHtml, /<table>/, `${slug} missing rendered GFM HTML table`);

    const proseOnly = caseHtml.replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
    assert.doesNotMatch(proseOnly, /\*\*/, `${slug} contains unparsed Markdown bold ** markers`);
    assert.doesNotMatch(proseOnly, /\|\s*---\s*\|/, `${slug} contains unparsed Markdown pipe table syntax`);
  }

  // Verify KaTeX local fonts exist
  const katexFontFiles = readdirSync(join(distDir, 'fonts/katex')).filter((f) => f.endsWith('.woff2'));
  assert.ok(katexFontFiles.length >= 5, 'Expected self-hosted KaTeX WOFF2 fonts in dist/fonts/katex/');
});
