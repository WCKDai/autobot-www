import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { renderOmnieOg, serveRoot } from './build-og-omnie.mjs';

const executablePath = process.env.CHROME_BIN || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(existsSync);
assert(executablePath, 'Set CHROME_BIN to an installed browser');
// Launch before opening a server, so a missing browser cannot retain a listening process.
const browser = await chromium.launch({ executablePath, headless: true });
const shots = process.env.WCKD_QA_SHOTS;
try {
  if (shots) await mkdir(shots, { recursive: true });
  for (const [key, domain, lang] of [['omnie', 'omnie.sh', 'en'], ['omnie-dk', 'omnie.dk', 'da']]) {
    const root = resolve(fileURLToPath(new URL(`../dist/${key}/`, import.meta.url)));
    // Serve with the site's own Content-Security-Policy, so the islands are proven to run under it.
    const csp = (await readFile(resolve(root, '_headers'), 'utf8')).match(/^\s*Content-Security-Policy: (.+)$/m)[1];
    const server = createServer(async (request, response) => {
      try {
        let path = resolve(root, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
        assert(path === root || path.startsWith(root + sep));
        if ((await stat(path)).isDirectory()) path = resolve(path, 'index.html');
        const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
        response.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Content-Security-Policy': csp });
        response.end(await readFile(path));
      } catch { response.writeHead(404); response.end('Not found'); }
    });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const origin = `http://127.0.0.1:${server.address().port}`;
    try {
      for (const [width, colorScheme] of [[1440, 'light'], [768, 'light'], [390, 'light'], [320, 'light'], [1440, 'dark']]) {
        const context = await browser.newContext({ viewport: { width, height: 1000 }, colorScheme, reducedMotion: 'reduce' });
        try {
          const page = await context.newPage();
          const failures = [];
          page.on('pageerror', error => failures.push(error.message));
          // A CSP violation or a hydration mismatch is a console error.
          page.on('console', message => { if (message.type() === 'error') failures.push(`console: ${message.text()}`); });
          page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
          page.on('requestfailed', request => failures.push(request.failure()?.errorText));
          page.on('request', request => {
            if (!request.url().startsWith(origin + '/')) failures.push(`External request: ${request.url()}`);
            if (['fetch', 'xhr', 'websocket', 'eventsource'].includes(request.resourceType())) failures.push(`API call: ${request.url()}`);
          });
          assert((await page.goto(origin, { waitUntil: 'networkidle' })).ok());
          await page.evaluate(() => document.fonts.ready);
          assert.equal(await page.locator('html').getAttribute('lang'), lang);
          assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), `https://${domain}/`);
          assert.equal(await page.locator('h1').count(), 1);
          assert.equal(await page.locator('form').count(), 0, 'No onboarding or sign-in');
          assert.equal(await page.locator('script[src]').count(), 0, 'No script loads from a URL; islands load first-party modules from /_astro/');
          // An island is ready when React has attached its handlers to the control (Astro drops `ssr` when it starts).
          const hydrate = async (island, control) => {
            await page.locator(`${island} ${control}`).first().scrollIntoViewIfNeeded();
            await page.waitForFunction(s => { const element = document.querySelector(s); return element && Object.keys(element).some(k => k.startsWith('__reactProps')); }, `${island} ${control}`);
          };
          const ringed = locator => locator.evaluate(element => { const style = getComputedStyle(element); return style.boxShadow !== 'none' || style.outlineStyle !== 'none'; });
          assert((await page.locator('[data-report-example]').innerText()).includes(lang === 'da' ? 'fiktive data' : 'fictional data'));
          await page.keyboard.press('Tab');
          assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), '#main', 'Skip link is first keyboard stop');
          assert((await page.locator('a[href="#main"]').boundingBox()).width > 40, 'The skip link shows when focused');
          await page.getByRole('link', { name: lang === 'da' ? 'Se Omnie Project' : 'See Omnie Project', exact: true }).click();
          assert(page.url().endsWith('#project'));
          // The hero desktop app showcase: keyboard arrow keys switch between all five views and images load cleanly.
          await hydrate('#app-preview astro-island', '[role="tab"]');
          const showcaseTabs = page.locator('[data-app-showcase] [role="tab"]');
          assert.equal(await showcaseTabs.count(), 5, 'Five desktop app views in the hero showcase');
          const firstImg = page.locator('[data-app-showcase] img').first();
          assert(await firstImg.evaluate(img => img.complete && img.naturalWidth > 0), 'First desktop mockup image loads');
          // The mockups below the hero load lazily: bring each into view, then it must load (from its srcset).
          const visible = page.locator('main img:visible');
          for (let i = 0; i < await visible.count(); i += 1) {
            await visible.nth(i).scrollIntoViewIfNeeded();
            await visible.nth(i).evaluate(img => img.complete || new Promise(done => { img.onload = img.onerror = done; }));
          }
          const visibleImgs = await visible.evaluateAll(imgs => imgs.map(img => ({ src: img.currentSrc, ok: img.complete && img.naturalWidth > 0 })));
          assert(visibleImgs.length >= 6 && visibleImgs.every(item => item.ok), `Visible mockup images failed to load: ${JSON.stringify(visibleImgs.filter(i => !i.ok))}`);
          // The hero view opens at full size: the link is the 1920 px capture itself, and says so on a phone.
          const enlarge = page.locator('[data-app-showcase] [role="tabpanel"]:visible a').first();
          assert.equal(await enlarge.getAttribute('href'), await enlarge.locator('img').getAttribute('src'));
          if (width < 768) assert(await enlarge.getByText(lang === 'da' ? 'Åbn i fuld størrelse' : 'Open full size').isVisible(), 'the full-size hint shows on a phone');
          await page.evaluate(() => scrollTo(0, 0));
          await showcaseTabs.first().focus();
          for (const index of [1, 2, 3, 4]) {
            await page.keyboard.press('ArrowRight');
            await page.waitForFunction(i => document.querySelectorAll('[data-app-showcase] [role="tab"]')[i]?.getAttribute('aria-selected') === 'true', index, { timeout: 2000 })
              .catch(() => assert.fail(`Showcase ArrowRight does not reach tab ${index + 1}`));
          }
          assert.equal(await page.locator('[data-app-showcase] [role="tabpanel"]:visible').count(), 1, 'One showcase view at a time');
          await showcaseTabs.first().click();
          // The example's tabs, by keyboard: arrow keys move between views, and the months table stays scrollable.
          await hydrate('[data-report-example] astro-island', '[role="tab"]');
          const tabs = page.locator('[data-report-example] [role="tab"]');
          assert.equal(await tabs.count(), 3);
          await tabs.first().focus();
          // Radix moves focus on the next tick, so each step waits for the tab it lands on.
          for (const index of [1, 2]) {
            await page.keyboard.press('ArrowRight');
            await page.waitForFunction(i => document.querySelectorAll('[data-report-example] [role="tab"]')[i]?.getAttribute('aria-selected') === 'true', index, { timeout: 2000 })
              .catch(() => assert.fail(`ArrowRight does not reach tab ${index + 1}`));
          }
          assert.equal(await tabs.nth(2).evaluate(element => document.activeElement === element), true, 'Tabs move with the arrow keys');
          assert(await ringed(tabs.nth(2)), 'A focused tab shows its ring');
          const tableRegion = page.locator('[data-report-example] .table-wrap').first();
          assert(await tableRegion.isVisible(), 'The months view shows');
          assert.equal(await tableRegion.getAttribute('tabindex'), '0', 'Narrow tables remain keyboard-scrollable');
          await tableRegion.focus();
          assert.equal(await tableRegion.evaluate(element => document.activeElement === element), true);
          assert.equal(await page.locator('[data-report-example] [role="tabpanel"]:visible').count(), 1, 'One view at a time');
          const connectLink = page.getByRole('navigation', { name: lang === 'da' ? 'Hovednavigation' : 'Primary' }).locator('a[href="/#connect"]');
          await connectLink.focus();
          await page.keyboard.press('Enter');
          await page.waitForURL(/#connect$/);
          assert(await page.locator('#connect').isVisible(), 'Omnie Connect section is reachable from the keyboard');
          assert.equal(await page.locator('#connect a[href="https://e-conomic.omnie.dk"]').count(), 1);
          // Ink-first in every browser scheme, with AA contrast for every visible piece of text, the example included,
          // against the surface it actually sits on (cards and translucent bars composited over the ground).
          const contrast = await page.evaluate(() => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const context = canvas.getContext('2d', { willReadFrequently: true });
            const rgba = color => { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
            const over = ([r, g, b, a], [R, G, B]) => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)];
            const lum = ([r, g, b]) => [r, g, b].map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
            const surface = element => {
              const layers = [];
              for (let node = element; node; node = node.parentElement) layers.push(rgba(getComputedStyle(node).backgroundColor));
              return layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255]);
            };
            const texts = [...document.querySelectorAll('main *, header *, footer *')].filter(element =>
              [...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim()) && element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
            let worst = { ratio: Infinity };
            for (const element of texts) {
              const ground = surface(element);
              const ink = over(rgba(getComputedStyle(element).color), ground);
              const [a, b] = [lum(ink), lum(ground)];
              const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
              if (ratio < worst.ratio) worst = { ratio, text: element.textContent.trim().slice(0, 40) };
            }
            return { ground: getComputedStyle(document.body).backgroundColor, count: texts.length, worst };
          });
          assert.equal(contrast.ground, 'rgb(14, 14, 16)', 'Omnie is ink-first');
          assert(contrast.count > 100, `checked ${contrast.count} text elements`);
          assert(contrast.worst.ratio >= 4.5, `text contrast ${contrast.worst.ratio.toFixed(2)} is below AA: "${contrast.worst.text}"`);
          // The FAQ, by keyboard: Enter opens an answer and closes it again.
          await hydrate('#questions astro-island', '[data-slot="accordion-trigger"]');
          const trigger = page.locator('#questions [data-slot="accordion-trigger"]').first();
          const answer = page.locator('#questions [data-slot="accordion-content"]').first();
          assert.equal(await answer.isVisible(), false, 'Answers start closed');
          assert.match(await answer.textContent(), lang === 'da' ? /uden login/ : /no login/, 'A closed answer is still in the page');
          await trigger.focus();
          assert(await ringed(trigger), 'A focused question shows its ring');
          await page.keyboard.press('Enter');
          assert.equal(await trigger.getAttribute('aria-expanded'), 'true', 'FAQ opens with the keyboard');
          await answer.waitFor({ state: 'visible', timeout: 2000 }).catch(() => assert.fail('The answer shows'));
          await page.keyboard.press('Enter');
          assert.equal(await trigger.getAttribute('aria-expanded'), 'false', 'FAQ closes with the keyboard');
          // Reduced motion: no transitions or animations to speak of.
          assert(parseFloat(await trigger.evaluate(element => getComputedStyle(element).transitionDuration)) < 0.001, 'prefers-reduced-motion stops transitions');
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'No horizontal document overflow');
          assert.deepEqual(failures, [], `${key}/${width}/${colorScheme}`);
          await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); });
          if (shots) {
            await page.screenshot({ path: resolve(shots, `${key}-${width}-${colorScheme}.png`) });
            if (width === 1440 && colorScheme === 'light') await page.screenshot({ path: resolve(shots, `${key}-full.png`), fullPage: true });
          }
          console.log(`PASS ${domain}: ${width}px/${colorScheme}, locale, keyboard (skip link, tabs, FAQ, focus rings), project example, Connect section, AA contrast (${contrast.count} texts, worst ${contrast.worst.ratio.toFixed(2)}), CSP, first-party assets, no API calls, reduced motion, no overflow`);
        } finally { await context.close(); }
      }
      // Without JavaScript every showcase view is reachable: all five show, one under the other, and the tabs that
      // can't switch are hidden. The 404 is Omnie's, in the site's language, with a way home.
      const context = await browser.newContext({ viewport: { width: 390, height: 1000 }, javaScriptEnabled: false, reducedMotion: 'reduce' });
      try {
        const page = await context.newPage();
        const failures = [];
        page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
        assert((await page.goto(origin, { waitUntil: 'networkidle' })).ok());
        const panels = page.locator('[data-app-showcase] [role="tabpanel"]');
        assert.equal(await panels.count(), 5);
        assert.equal(await page.locator('[data-app-showcase] [role="tablist"]').isVisible(), false, 'Tabs that need JavaScript are hidden without it');
        for (let i = 0; i < 5; i += 1) {
          const img = panels.nth(i).locator('img');
          assert(await panels.nth(i).isVisible(), `Showcase view ${i + 1} is reachable without JavaScript`);
          await img.scrollIntoViewIfNeeded();
          await img.evaluate(element => element.complete || new Promise(done => { element.onload = element.onerror = done; }));
          assert(await img.evaluate(element => element.complete && element.naturalWidth > 0), `Showcase view ${i + 1} loads without JavaScript`);
        }
        assert((await page.goto(`${origin}/404.html`, { waitUntil: 'networkidle' })).ok());
        assert.equal(await page.locator('html').getAttribute('lang'), lang);
        assert.equal(await page.locator('h1').innerText(), lang === 'da' ? 'Siden findes ikke.' : 'Page not found.');
        assert.equal(await page.locator('main a[href^="http"]').count(), 0, 'The 404 links nowhere else');
        assert((await page.locator('[data-omnie-404] svg').first().boundingBox()).width <= 64, 'The 404 is styled (its mark at size-12)');
        await page.getByRole('link', { name: lang === 'da' ? 'Til forsiden' : 'Back to the home page' }).click();
        await page.waitForURL(`${origin}/`);
        assert.equal(await page.locator('[data-app-showcase]').count(), 1, 'The 404 leads home');
        if (shots) {
          await page.goto(`${origin}/404.html`);
          await page.screenshot({ path: resolve(shots, `${key}-404-390.png`) });
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, 'No horizontal overflow on the 404');
        assert.deepEqual(failures, [], `${key}/no-js`);
        console.log(`PASS ${domain}: without JavaScript, all five showcase views show and load; the Omnie 404 in ${lang} leads home`);
      } finally { await context.close(); }
    } finally { await new Promise(done => server.close(done)); }
  }
  // Each site's social card is its own: the published og.png is closer to what the card template draws for that
  // site's domain than to the other site's. Relative, not pixel-exact: the template is re-drawn with this machine's
  // fonts, which differ between macOS and the Linux CI (omnie.test.mjs checks the bytes against the committed cards).
  const { server, origin } = await serveRoot();
  try {
    const pixels = async png => (await sharp(png).raw().toBuffer({ resolveWithObject: true }));
    const drawn = {};
    for (const key of ['omnie', 'omnie-dk']) drawn[key] = await pixels(await renderOmnieOg(browser, origin, key));
    const distance = (a, b) => {
      let differ = 0;
      for (let i = 0; i < a.data.length; i += 1) if (Math.abs(a.data[i] - b.data[i]) > 8) differ += 1;
      return differ;
    };
    for (const [key, other, domain] of [['omnie', 'omnie-dk', 'omnie.sh'], ['omnie-dk', 'omnie', 'omnie.dk']]) {
      const got = await pixels(await readFile(resolve(fileURLToPath(new URL(`../dist/${key}/og.png`, import.meta.url)))));
      assert.deepEqual([got.info.width, got.info.height], [1200, 630]);
      const own = distance(got, drawn[key]);
      const theirs = distance(got, drawn[other]);
      assert(own < theirs, `dist/${key}/og.png is not the ${domain} card (${own} channels from its own, ${theirs} from the other)`);
      console.log(`PASS ${domain}: og.png is its own card (${own} vs ${theirs} channels)`);
    }
  } finally { server.close(); }
} finally { await browser.close(); }
