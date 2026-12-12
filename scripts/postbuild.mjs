#!/usr/bin/env node
/**
 * Post-build: Cloudflare Pages wants /404.html at the root, and touch icons are
 * easier to rasterise here than in a route. Everything else is already static.
 */
import { copyFile, readFile, writeFile, access, readdir, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KEY = process.env.SITE_KEY || 'autobot';
const DIST = resolve(ROOT, 'dist', KEY);
const BRAND_KEY = KEY === 'omnie-dk' ? 'omnie' : KEY;

// The touch icon is the brand's app icon from the kit (public/brand/<key>/icon.svg, brand/gen.py).
const kitIcon = await readFile(resolve(ROOT, 'public', 'brand', BRAND_KEY in { wckd: 1, sovware: 1, autobot: 1, invincible: 1, omnie: 1, nightfall: 1, tinyrex: 1, trigon: 1 } ? BRAND_KEY : 'autobot', 'icon.svg'), 'utf8');
const iconSvg = kitIcon.replace(/width="1024" height="1024"/, 'width="180" height="180"');
const ogSvg = await readFile(resolve(ROOT, 'public', 'brand', BRAND_KEY in { wckd: 1, sovware: 1, autobot: 1, invincible: 1, omnie: 1, nightfall: 1, tinyrex: 1, trigon: 1 } ? BRAND_KEY : 'autobot', 'og.svg'));

try {
  await access(resolve(DIST, 'index.html'), constants.R_OK);
} catch {
  console.error(`x dist/${KEY}/index.html is missing — run the Astro build first`);
  process.exit(1);
}

// 404.html for Cloudflare Pages (Astro emits it at the root already; older
// directory-format builds put it under 404/).
try {
  await access(resolve(DIST, '404.html'), constants.R_OK);
  console.log('→ 404.html (from the build)');
} catch {
  try {
    const html = await readFile(resolve(DIST, '404/index.html'));
    await writeFile(resolve(DIST, '404.html'), html);
    console.log('→ 404.html (copied)');
  } catch {
    console.warn('! no 404 page found');
  }
}

const OMNIE_SITE = KEY === 'omnie' || KEY === 'omnie-dk';
// The Omnie sites' icons are the app icon itself (src/assets/omnie/app-icon.png, the glass octopus on its white tile from
// the app's repository), trimmed to the tile and drawn at each size. The touch icon is flat on white, as iOS rounds it.
const omnieIcon = () => sharp(resolve(ROOT, 'src/assets/omnie/app-icon.png')).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 });
if (OMNIE_SITE) {
  await omnieIcon().resize(180, 180).flatten({ background: '#ffffff' }).png({ compressionLevel: 9 }).toFile(resolve(DIST, 'apple-touch-icon.png'));
  for (const size of [192, 512]) await omnieIcon().resize(size, size).png({ compressionLevel: 9 }).toFile(resolve(DIST, `favicon-${size}.png`));
  // The kit's SVG favicon is the earlier sharp mark; the Omnie sites no longer publish it.
  await rm(resolve(DIST, 'favicon.svg'), { force: true });
} else {
  await sharp(Buffer.from(iconSvg)).resize(180, 180).png({ compressionLevel: 9 }).toFile(resolve(DIST, 'apple-touch-icon.png'));
}
console.log('→ apple-touch-icon.png (180×180)');

// The Tinyrex learning/media prototype is withdrawn. Keep its source, not its public payload.
await rm(resolve(DIST, 'rex'), { recursive: true, force: true });
if (KEY === 'tinyrex') await rm(resolve(DIST, 'tinyrex'), { recursive: true, force: true });

// omnie.dk and omnie.sh are standalone product sites: their homepage, their 404 and their own files, nothing of the
// family. Astro builds every page in src/pages for every site, so the family's pages (they carry the family footer,
// with links to the other sites) and files (the Autobot/Invincible installer, other sites' cards and kits) go here,
// before anything is published.
const OMNIE_LEAVES_OUT = ['brand', 'guides', 'install', 'privacy', 'releases', 'verify', 'install.sh', 'og', 'projects', 'tinyrex', 'lab.css'];
if (KEY === 'omnie' || KEY === 'omnie-dk') {
  for (const path of OMNIE_LEAVES_OUT) await rm(resolve(DIST, path), { recursive: true, force: true });
  console.log(`→ left the family pages and files out of the Omnie build: ${OMNIE_LEAVES_OUT.join(', ')}`);
}

// A tiny 32px PNG for clients that dislike SVG favicons.
if (OMNIE_SITE) await omnieIcon().resize(32, 32).png({ compressionLevel: 9 }).toFile(resolve(DIST, 'favicon-32.png'));
else await sharp(Buffer.from(iconSvg)).resize(32, 32).png({ compressionLevel: 9 }).toFile(resolve(DIST, 'favicon-32.png'));
// Each Omnie site has its own card, with its own domain (pnpm og:omnie); every other site rasterizes its kit's og.svg.
if (KEY === 'omnie' || KEY === 'omnie-dk') {
  await copyFile(resolve(ROOT, 'src/assets/omnie/og', `${KEY === 'omnie-dk' ? 'omnie.dk' : 'omnie.sh'}.png`), resolve(DIST, 'og.png'));
} else {
  await sharp(ogSvg).png({ compressionLevel: 9 }).toFile(resolve(DIST, 'og.png'));
}
console.log('→ og.png (1200×630)');
console.log('→ favicon-32.png');

// Every built HTML file under a directory.
const walk = async (dir) => {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(p)));
    else if (entry.name.endsWith('.html')) out.push(p);
  }
  return out;
};

// The Autobot site is on the new lab stylesheet. Strip the old Astro/riso
// bundle and Astro scope attributes from its HTML so the output is genuinely
// plain, zero-JS HTML with one stylesheet.
if (KEY === 'autobot') {
  for (const file of await walk(DIST)) {
    let html = await readFile(file, 'utf8');
    html = html
      .replace(/<link rel="stylesheet" href="\/_astro\/[^"]+\.css">/g, '')
      .replace(/<script[^>]+src="\/_astro\/[^"]+"[^>]*><\/script>/g, '')
      .replace(/ data-astro-cid-[a-z0-9]+(?:="[^"]*")?/gi, '');
    await writeFile(file, html);
  }
  console.log('→ stripped the old stylesheet from Autobot HTML');
  await rm(resolve(DIST, '_astro'), { recursive: true, force: true });
  await rm(resolve(DIST, 'fonts/antonio-latin.woff2'), { force: true });
  await rm(resolve(DIST, 'fonts/antonio-latin-ext.woff2'), { force: true });
  await rm(resolve(DIST, 'fonts/jetbrains-mono-latin.woff2'), { force: true });
  await rm(resolve(DIST, 'fonts/jetbrains-mono-latin-ext.woff2'), { force: true });
  await rm(resolve(DIST, 'og/autobot.png'), { force: true });
  await rm(resolve(DIST, 'og/invincible.png'), { force: true });
  await rm(resolve(DIST, 'og/sovware.png'), { force: true });
  await rm(resolve(DIST, 'install.sh'), { force: true });
  console.log('→ removed unused assets from the Autobot build');
}

await copyFile(resolve(ROOT, 'public/_headers'), resolve(DIST, '_headers')).catch(() => {});

// The Autobot build has no scripts at all; tighten its CSP accordingly.
if (KEY === 'autobot') {
  const headersPath = resolve(DIST, '_headers');
  const headers = await readFile(headersPath, 'utf8');
  await writeFile(headersPath, headers.replace("script-src 'self' 'unsafe-inline'", "script-src 'none'"));
  console.log("→ tightened the Autobot CSP to script-src 'none'");
}

// The Omnie sites run only Astro's inline island bootstraps. Allow exactly those, by hash, computed from this
// build so they follow Astro's output; with no inline script at all, only first-party files may run.
if (KEY === 'omnie' || KEY === 'omnie-dk') {
  const hashes = new Set();
  for (const file of await walk(DIST)) {
    for (const [, attrs, body] of (await readFile(file, 'utf8')).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (!/(?:^|\s)src\s*=/i.test(attrs)) hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
    }
  }
  const scriptSrc = ["script-src 'self'", ...[...hashes].sort()].join(' ');
  const headersPath = resolve(DIST, '_headers');
  const headers = await readFile(headersPath, 'utf8');
  if (!headers.includes("script-src 'self' 'unsafe-inline'")) throw new Error(`dist/${KEY}/_headers has no script-src 'self' 'unsafe-inline' to tighten`);
  await writeFile(headersPath, headers.replace("script-src 'self' 'unsafe-inline'", scriptSrc));
  console.log(`→ tightened the Omnie CSP to ${scriptSrc}`);
}
console.log(`✓ dist/${KEY} ready`);
