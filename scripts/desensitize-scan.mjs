#!/usr/bin/env node
// Zero-plaintext OPSEC & desensitization guard for source tree, git history, dist, and Pagefind index.
import { pbkdf2Sync } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const SALT = 'suthree-public-portfolio-opsec-v1';
const FORBIDDEN_DIGESTS = new Set([
  '81f4eccad093972379bf8b1a5eb95d62',
  '9d54bfeab77d64247d80fca7401b005d',
  '6f56d8e84ffaa53d9fe4052b53451c28',
  '86377b84ff25760790eafb9fbe9b8018',
]);

const EXPLICIT_RULES = [
  {
    id: 'private-ip-or-loopback-port',
    re: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|127\.0\.0\.1:\d{2,5})\b/,
  },
  {
    id: 'host-secret-or-ops-path',
    re: /(?:\/srv\/secrets|\/opt\/apps|\/opt\/[a-z0-9_-]*inbox|\/etc\/agent-caches|\/Users\/agi\d+)/i,
  },
  {
    id: 'private-repo-dead-link',
    re: /github\.com\/suthree\/(?:BaiZe|WanXiang|infra-[a-z0-9_.-]+|project-template|StorySky|JiuWei|TianMa|XingQiu|MeiYa|XiaoCi)\b/i,
  },
  {
    id: 'internal-ticket-id',
    re: /\bSUTH-\d+\b/,
  },
  {
    id: 'plaintext-credential',
    re: /(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{25,}|CLOUDFLARE_API_TOKEN\s*=\s*['"]?[A-Za-z0-9_-]{16,})/,
  },
];

const BINARY_EXTS = new Set([
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.ico',
  '.gif',
  '.wasm',
]);

const SKIP_DIRS = new Set(['.git', 'node_modules', '.astro', 'dist']);

export function digestToken(token, salt = SALT) {
  return pbkdf2Sync(token.toLowerCase(), salt, 10000, 16, 'sha256').toString('hex');
}

export function scanTextContent(text, label, extraDigests = FORBIDDEN_DIGESTS, digestCache = new Map()) {
  const findings = [];
  for (const rule of EXPLICIT_RULES) {
    const match = rule.re.exec(text);
    if (match) {
      findings.push(`${label}: matched rule [${rule.id}] near "${match[0].slice(0, 24)}"`);
    }
  }

  const candidates = new Set();

  // Check dotted domains (plus 3-label suffixes) and IPv4 tokens
  const dottedMatches = text.match(/\b[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?){2,}\b/gi) || [];
  for (const raw of dottedMatches) {
    const lower = raw.toLowerCase();
    candidates.add(lower);
    const parts = lower.split('.');
    if (parts.length > 3) {
      candidates.add(parts.slice(-3).join('.'));
    }
    if (parts.length > 2) {
      candidates.add(parts.slice(-2).join('.'));
    }
  }

  const ipMatches = text.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) || [];
  for (const ip of ipMatches) {
    candidates.add(ip);
  }

  // Check 6..7-char alphabetic words for internal platform/gateway identifiers
  const wordMatches = text.match(/\b[a-zA-Z]{6,7}\b/g) || [];
  for (const w of wordMatches) {
    candidates.add(w.toLowerCase());
  }

  for (const cand of candidates) {
    let hash = digestCache.get(cand);
    if (!hash) {
      hash = digestToken(cand);
      digestCache.set(cand, hash);
    }
    if (extraDigests.has(hash)) {
      findings.push(`${label}: matched forbidden OPSEC token fingerprint (${hash.slice(0, 8)}...)`);
    }
  }

  return findings;
}

function walkFiles(dir, rootDir, includeDist = false) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!includeDist && SKIP_DIRS.has(entry.name)) continue;
    if (entry.name === '.DS_Store' || entry.name === 'pnpm-lock.yaml') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, rootDir, includeDist));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function decodePagefindBuffer(buf) {
  if (buf.subarray(0, 12).toString('utf8') === 'pagefind_dcd') {
    return buf.subarray(12).toString('utf8');
  }
  try {
    const unzipped = gunzipSync(buf);
    if (unzipped.subarray(0, 12).toString('utf8') === 'pagefind_dcd') {
      return unzipped.subarray(12).toString('utf8');
    }
    return unzipped.toString('utf8');
  } catch {
    return buf.toString('utf8');
  }
}

export function runRepoScan(rootDir, { withDist = false } = {}) {
  const findings = [];
  const digestCache = new Map();

  // 1. Source tree scan
  for (const file of walkFiles(rootDir, rootDir, false)) {
    const ext = extname(file).toLowerCase();
    if (BINARY_EXTS.has(ext)) continue;
    const rel = relative(rootDir, file);
    const content = readFileSync(file, 'utf8');
    findings.push(...scanTextContent(content, `source:${rel}`, FORBIDDEN_DIGESTS, digestCache));
  }

  // 2. Full git commit history scan
  if (existsSync(join(rootDir, '.git'))) {
    let hasHead = false;
    try {
      execFileSync('git', ['-C', rootDir, 'rev-parse', '--verify', 'HEAD'], { stdio: 'ignore' });
      hasHead = true;
    } catch {
      hasHead = false;
    }
    if (hasHead) {
      const logPatch = execFileSync(
        'git',
        ['-C', rootDir, 'log', '--all', '-p', '--', '.', ':!pnpm-lock.yaml'],
        { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
      );
      findings.push(...scanTextContent(logPatch, 'git-history', FORBIDDEN_DIGESTS, digestCache));
    }
  }

  // 3. Built dist + Pagefind index scan
  if (withDist) {
    const distDir = join(rootDir, 'dist');
    if (!existsSync(distDir) || !statSync(distDir).isDirectory()) {
      findings.push('dist: missing dist/ directory when --with-dist was requested');
    } else {
      for (const file of walkFiles(distDir, distDir, true)) {
        const ext = extname(file).toLowerCase();
        if (BINARY_EXTS.has(ext)) continue;
        const rel = relative(rootDir, file);
        if (
          ext === '.pf_fragment' ||
          ext === '.pf_index' ||
          ext === '.pf_meta' ||
          ext === '.pf_filter'
        ) {
          const decoded = decodePagefindBuffer(readFileSync(file));
          findings.push(...scanTextContent(decoded, `pagefind:${rel}`, FORBIDDEN_DIGESTS, digestCache));
        } else {
          const content = readFileSync(file, 'utf8');
          findings.push(...scanTextContent(content, `dist:${rel}`, FORBIDDEN_DIGESTS, digestCache));
        }
      }
    }
  }

  return findings;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const withDist = process.argv.includes('--with-dist');
  const rootDir = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  const findings = runRepoScan(rootDir, { withDist });
  if (findings.length > 0) {
    console.error('[desensitize FAIL] Sensitive or non-desensitized patterns detected:');
    for (const f of findings) {
      console.error(`  - ${f}`);
    }
    process.exit(1);
  }
  console.log(`[desensitize PASS] Clean (${withDist ? 'source + git-history + dist + pagefind' : 'source + git-history'})`);
}
