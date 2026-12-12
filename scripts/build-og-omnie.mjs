#!/usr/bin/env node
/**
 * The Omnie social cards, one per site, so omnie.dk's card reads omnie.dk and omnie.sh's reads omnie.sh. Renders
 * scripts/og-omnie.html (the glass octopus, src/assets/omnie/omnie-mark.webp) with the installed Chrome and writes
 * src/assets/omnie/og/<domain>.png, which scripts/postbuild.mjs publishes as that site's /og.png:
 *
 *   pnpm og:omnie
 *
 * Kept outside public/, so no other site's build carries them.
 */
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/assets/omnie/og');
const CHROME = process.env.CHROME_BIN
  || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome');
const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp' };

/** Renders the card for `key` ('omnie' or 'omnie-dk') to a PNG buffer. */
export async function renderOmnieOg(browser, origin, key) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  try {
    await page.goto(`${origin}/scripts/og-omnie.html?site=${key}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.ready);
    return await page.screenshot({ type: 'png' });
  } finally { await page.close(); }
}

/** Serves the repository read-only on a local port, for the card's fonts and mark. */
export async function serveRoot() {
  const server = createServer(async (req, res) => {
    try {
      const file = join(ROOT, normalize(decodeURIComponent((req.url || '/').split('?')[0])));
      if (!file.startsWith(ROOT + sep)) throw new Error('outside root');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await mkdir(OUT, { recursive: true });
  const { server, origin } = await serveRoot();
  const browser = await chromium.launch({ executablePath: CHROME });
  try {
    for (const [key, domain] of [['omnie', 'omnie.sh'], ['omnie-dk', 'omnie.dk']]) {
      await writeFile(join(OUT, `${domain}.png`), await renderOmnieOg(browser, origin, key));
      console.log(`→ src/assets/omnie/og/${domain}.png`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}
