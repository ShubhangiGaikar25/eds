#!/usr/bin/env node
/**
 * Weekly UDEX update check.
 * Run by .github/workflows/check-udex.yml (every Wednesday, or with "Run workflow"),
 * or by hand from the repo root:  node tools/udex/check-updates.mjs
 *
 * What it does:
 * 1. Reads the pinned UDEX version from tools/udex/package.json.
 * 2. Asks npm for the latest @sapudex/web-components and @sapudex/design-tokens.
 *    Both packages must exist in the same version (UDEX releases them together).
 * 3. If there is a newer version:
 *    - pins it in tools/udex/package.json and refreshes package-lock.json
 *    - rebuilds the components into scripts/vendor/udex/v<new>/
 *    - copies the tokens, font-face.css and font from the token package into
 *      styles/udex/v<new>/ and styles/fonts/udex/ (no CDN)
 *    - points scripts/udex.js and head.html at the new version
 *    - updates udex-version.json and udex-tokens-snapshot.json
 * 4. Compares old and new tokens: added, removed and changed values, and lists
 *    removed or changed tokens that the site's own code uses.
 * 5. Writes a report for the pull request.
 *
 * It never runs git: the workflow opens the pull request, and a person reviews and merges it.
 * The previous version's folders stay in place, so a rollback is "revert the pull request".
 *
 * Options and settings:
 *   --dry-run            only report whether a new version exists, change nothing
 *   UDEX_REGISTRY        package registry (default: public npm; later SAP's Artifactory)
 *   UDEX_REPORT          where to write the report (default: system temp folder)
 *   GITHUB_OUTPUT        set by GitHub Actions; receives changes / new_version / old_version
 */

import {
  readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync, appendFileSync,
} from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = join(TOOLS, '..', '..');
const REGISTRY = (process.env.UDEX_REGISTRY || 'https://registry.npmjs.org').replace(/\/$/, '');
const REPORT = process.env.UDEX_REPORT || join(tmpdir(), 'udex-update-report.md');
const DRY_RUN = process.argv.includes('--dry-run');
const THEME = 'sap_glow';
const PACKAGES = ['@sapudex/web-components', '@sapudex/design-tokens'];

const path = (...parts) => join(ROOT, ...parts);
const read = (file) => readFileSync(file, 'utf8');
const readJSON = (file) => JSON.parse(read(file));
const writeJSON = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
const log = (msg) => console.log(msg);

function output(values) {
  if (!process.env.GITHUB_OUTPUT) return;
  const lines = Object.entries(values).map(([k, v]) => `${k}=${v}`);
  appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`);
}

function compareVersions(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

async function registryJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
}

const latestVersion = async (name) => (await registryJSON(`${REGISTRY}/${name}/latest`)).version;

async function versionExists(name, version) {
  const res = await fetch(`${REGISTRY}/${name}/${version}`);
  return res.ok;
}

function readTokens(file) {
  if (!existsSync(file)) return new Map();
  const tokens = new Map();
  read(file).replace(/^\s*(--[\w-]+)\s*:\s*([^;]+);/gm, (_, name, value) => {
    tokens.set(name, value.trim());
    return '';
  });
  return tokens;
}

/** Files of the site's own code (not the UDEX build output) */
function siteFiles(dir = ROOT, found = []) {
  const skip = ['node_modules', '.git', 'vendor', 'udex', 'deps'];
  readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skip.includes(entry.name) && !(dir === ROOT && ['tools', 'test'].includes(entry.name))) {
        siteFiles(full, found);
      }
    } else if (/\.(css|js|html)$/.test(entry.name)) {
      found.push(full);
    }
  });
  return found;
}

/** Which of the given tokens the site's own code uses, and where */
function usage(tokenNames) {
  if (!tokenNames.length) return new Map();
  const wanted = new Set(tokenNames);
  const used = new Map();
  siteFiles().forEach((file) => {
    const text = read(file);
    [...text.matchAll(/var\(\s*(--[\w-]+)/g)].forEach(([, name]) => {
      if (!wanted.has(name)) return;
      const files = used.get(name) || new Set();
      files.add(relative(ROOT, file));
      used.set(name, files);
    });
  });
  return used;
}

function run(command, cwd) {
  log(`$ ${command}`);
  execSync(command, { cwd, stdio: 'inherit' });
}

function copyTokenFiles(version) {
  const dist = join(TOOLS, 'node_modules', '@sapudex', 'design-tokens', 'dist');
  const stylesDir = path('styles', 'udex', version);
  const fontsDir = path('styles', 'fonts', 'udex');
  mkdirSync(stylesDir, { recursive: true });
  mkdirSync(fontsDir, { recursive: true });

  copyFileSync(join(dist, 'themes', THEME, 'css_variables.css'), join(stylesDir, 'css_variables.css'));

  // The package's font-face.css points at the UDEX CDN: copy the fonts and point at our own copies
  let fontFace = read(join(dist, 'css', 'font-face.css'));
  [...fontFace.matchAll(/url\(['"]?([^'")]+\.woff2)[^'")]*['"]?\)/g)].forEach(([, url]) => {
    const file = url.split('/').pop();
    copyFileSync(join(dist, 'assets', 'fonts', file), join(fontsDir, file));
    fontFace = fontFace.replace(url, `/styles/fonts/udex/${file}`);
  });
  writeFileSync(join(stylesDir, 'font-face.css'), fontFace);
}

function pointSiteAt(oldVersion, newVersion) {
  const loader = path('scripts', 'udex.js');
  writeFileSync(loader, read(loader).replace(
    /const UDEX_VERSION = '[^']+';/,
    `const UDEX_VERSION = '${newVersion}';`,
  ));
  const head = path('head.html');
  writeFileSync(head, read(head).split(`/styles/udex/${oldVersion}/`).join(`/styles/udex/${newVersion}/`));
}

function list(title, items) {
  if (!items.length) return [];
  return [`**${title} (${items.length})**`, '', '```', ...items, '```', ''];
}

function buildReport({
  oldVersion, newVersion, added, removed, changed, removedInUse, changedInUse,
}) {
  const inUse = (map) => [...map].map(([name, files]) => `${name}  ←  ${[...files].join(', ')}`);
  const blocking = removedInUse.size > 0;
  return [
    `## UDEX update: ${oldVersion} → ${newVersion}`,
    '',
    blocking
      ? `⚠️ **Don't merge yet:** ${removedInUse.size} removed token(s) are still used by the site (list below).`
      : '✅ No removed token is used by the site.',
    '',
    '| | |',
    '|---|---|',
    `| Packages | \`@sapudex/web-components\` and \`@sapudex/design-tokens\` ${newVersion} |`,
    `| Tokens added | ${added.length} |`,
    `| Tokens removed | ${removed.length} |`,
    `| Tokens with a new value | ${changed.length} |`,
    `| Changed tokens the site uses | ${changedInUse.size} |`,
    '',
    ...list('Removed tokens still used by the site — fix before merging', inUse(removedInUse)),
    ...list('Changed tokens the site uses — check these on the preview', inUse(changedInUse)),
    ...list('Added tokens', added),
    ...list('Removed tokens', removed),
    ...list('Changed values (old → new)', changed.map(([n, o, v]) => `${n}: ${o} → ${v}`)),
    '### Before merging',
    '1. Read the UDEX changelog for this version (UDEX docs site → Documentation → Changelog).',
    '2. Open the branch preview of this pull request and check the event pages (header, date picker, video, template styles).',
    '3. A developer and the designer approve; then merge. Rollback = revert this pull request.',
    `4. After a while, remove the old folders \`scripts/vendor/udex/${oldVersion}/\` and \`styles/udex/${oldVersion}/\` in a separate change.`,
    '',
  ].join('\n');
}

async function main() {
  const pkgFile = join(TOOLS, 'package.json');
  const pkg = readJSON(pkgFile);
  const pinned = pkg.dependencies['@sapudex/web-components'];
  const oldVersion = `v${pinned}`;
  log(`Pinned UDEX version: ${pinned}`);

  const [latestComponents, latestTokens] = await Promise.all(PACKAGES.map(latestVersion));
  log(`Latest on ${REGISTRY}: web-components ${latestComponents}, design-tokens ${latestTokens}`);

  const target = latestComponents;
  if (compareVersions(target, pinned) <= 0) {
    log('UDEX is up to date. Nothing to do.');
    output({ changes: 'false' });
    return;
  }
  if (!(await versionExists(PACKAGES[1], target))) {
    log(`design-tokens ${target} isn't published yet; both packages must match. Trying again next week.`);
    output({ changes: 'false' });
    return;
  }

  const newVersion = `v${target}`;
  log(`New UDEX version: ${pinned} → ${target}`);
  if (DRY_RUN) {
    log('Dry run: nothing changed.');
    output({ changes: 'false', new_version: newVersion });
    return;
  }

  const oldTokens = readTokens(path('styles', 'udex', oldVersion, 'css_variables.css'));

  // 1. Pin the new version and rebuild the components
  PACKAGES.forEach((name) => { pkg.dependencies[name] = target; });
  writeJSON(pkgFile, pkg);
  run('npm install --no-audit --no-fund', TOOLS);
  run('npm run build', TOOLS);
  if (!existsSync(path('scripts', 'vendor', 'udex', newVersion, 'udex-config.js'))) {
    throw new Error(`The build didn't produce scripts/vendor/udex/${newVersion}/`);
  }

  // 2. Tokens and font from the token package, then point the site at the new version
  copyTokenFiles(newVersion);
  pointSiteAt(oldVersion, newVersion);

  // 3. Compare old and new tokens
  const newTokens = readTokens(path('styles', 'udex', newVersion, 'css_variables.css'));
  const added = [...newTokens.keys()].filter((name) => !oldTokens.has(name));
  const removed = [...oldTokens.keys()].filter((name) => !newTokens.has(name));
  const changed = [...newTokens]
    .filter(([name, value]) => oldTokens.has(name) && oldTokens.get(name) !== value)
    .map(([name, value]) => [name, oldTokens.get(name), value]);
  const removedInUse = usage(removed);
  const changedInUse = usage(changed.map(([name]) => name));

  writeJSON(path('udex-version.json'), { version: newVersion, lastChecked: new Date().toISOString() });
  writeJSON(path('udex-tokens-snapshot.json'), { version: newVersion, tokens: [...newTokens.keys()] });

  const report = buildReport({
    oldVersion, newVersion, added, removed, changed, removedInUse, changedInUse,
  });
  writeFileSync(REPORT, report);
  log(`\n${report}`);
  log(`Report written to ${REPORT}`);
  output({
    changes: 'true', new_version: newVersion, old_version: oldVersion, removed_in_use: removedInUse.size,
  });
}

main().catch((err) => {
  console.error(`UDEX update check failed: ${err.message}`);
  process.exit(1);
});
