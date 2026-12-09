import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const exists = path => access(new URL(path, root)).then(() => true, () => false);
// Every built HTML page under a dist directory, as paths relative to the repository.
const pages = async dir => (await Promise.all((await readdir(new URL(dir, root), { withFileTypes: true })).map(entry =>
  entry.isDirectory() ? pages(`${dir}${entry.name}/`) : entry.name.endsWith('.html') ? [`${dir}${entry.name}`] : []))).flat();
// The only hosts an Omnie page may point to.
const OMNIE_HOSTS = new Set(['omnie.dk', 'omnie.sh', 'e-conomic.omnie.dk']);

for (const [key, domain, language] of [['omnie', 'omnie.sh', 'en'], ['omnie-dk', 'omnie.dk', 'da']]) {
  test(`${domain}: localized, honest e-conomic reporting homepage`, async () => {
    const html = await read(`dist/${key}/index.html`);
    assert.match(html, new RegExp(`<html lang="${language}"`));
    assert.match(html, new RegExp(`rel="canonical" href="https://${domain}/"`));
    assert.match(html, /Omnie Connect/);
    assert.match(html, /e-conomic/);
    assert.match(html, /id="project"/);
    assert.match(html, /id="connect"/);
    assert.match(html, /id="how-it-works"/);
    assert.match(html, /data-report-example/);
    assert.match(html, /Omnie Project/);
    assert.match(html, /href="https:\/\/e-conomic\.omnie\.dk"/);
    assert.match(html, language === 'da' ? /fiktive data/ : /fictional data/);
    assert.match(html, language === 'da' ? /under udvikling/ : /in development/);
    assert.match(html, language === 'da' ? /i pilot/ : /in pilot/);
    assert.match(html, language === 'da' ? /Skriver aldrig/ : /Never writes/);
    assert.match(html, language === 'da' ? /uden login/ : /no login/);
    // The connector is live for the pilot: the page must not call it unbuilt, and must not offer a download.
    assert.doesNotMatch(html, /being built|skal hente|connector-app|connector app|integrationshub|integration hub/i);
    assert.doesNotMatch(html, /\.dmg|\.pkg|download now|hent nu|sign up|tilmeld/i);
    assert.match(html, /<meta name="color-scheme" content="dark">/);
    for (const [lang, host] of [['da', 'omnie.dk'], ['en', 'omnie.sh'], ['x-default', 'omnie.sh']]) {
      assert.match(html, new RegExp(`hreflang="${lang}" href="https://${host}/"`));
    }
    assert.doesNotMatch(html, /omnie-dev|github\.com\/wckdboy\/omnieconnect|App Store|<form/);
    // Standalone product page: no links to unrelated sites or family directory.
    assert.doesNotMatch(html, /href="(?:\/brand\/|https:\/\/(?:creed\.sh|polycore\.dev|autobot\.sh|invincible\.sh|wckd\.ai|sovware\.io|nightfall\.sh|tinyrex\.sh|trigon\.sh))/);
    // JavaScript only where the page needs it: the example's tabs and the FAQ, as first-party islands. The only
    // script tags are Astro's two inline island bootstraps (allowed by the CSP's script-src), none with a source,
    // and none of it reaches the network.
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
    assert(scripts.length <= 2, `${scripts.length} script tags`);
    for (const [, attrs, body] of scripts) {
      assert.equal(attrs.trim(), '', 'no script tag loads from a URL');
      assert.doesNotMatch(body, /fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|https?:/);
    }
    const islands = [...html.matchAll(/<astro-island\b[^>]*component-url="([^"]+)"[^>]*>/g)].map(match => match[0]);
    assert.deepEqual(islands.map(island => island.match(/component-url="\/_astro\/(\w+)\./)?.[1]), ['AppShowcase', 'ProjectExample', 'Faq']);
    // Desktop app mockups: all six first-party WebP captures ship under /_astro/ in the site's language.
    assert.match(html, /data-app-showcase/);
    const mockups = new Set([...html.matchAll(/src="(\/_astro\/[^"]+\.webp)"/g)].map(match => match[1]));
    assert.equal(mockups.size, 6, `expected 6 localized desktop mockup images, got ${mockups.size}`);
    for (const url of mockups) assert(url.includes(`/${language}-`), `${domain} mockup ${url} should match language ${language}`);
    for (const island of islands) {
      assert.match(island, /client="visible"/);
      for (const [, url] of island.matchAll(/(?:component|renderer|before-hydration)-url="([^"]*)"/g)) assert(url === '' || url.startsWith('/_astro/'), url);
    }
    const js = (await readdir(new URL(`dist/${key}/_astro/`, root))).filter(file => file.endsWith('.js'));
    let gzipped = 0;
    for (const file of js) {
      const source = await read(`dist/${key}/_astro/${file}`);
      assert.doesNotMatch(source, /\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket|EventSource/, file);
      gzipped += gzipSync(source).length;
    }
    assert(gzipped < 100 * 1024, `JavaScript is ${Math.round(gzipped / 1024)} KB gzipped`);
    // Every tab panel and every answer is in the HTML, so the page reads the same without JavaScript.
    assert.match(html, /id="months-title"/);
    assert.match(html, language === 'da' ? /Bemandingsplanen sendes aldrig/ : /the crew plan is never sent/);
    const manifest = JSON.parse(await read(`dist/${key}/site.webmanifest`));
    assert.equal(manifest.short_name, 'Omnie');
    assert.match(await read(`dist/${key}/robots.txt`), new RegExp(`https://${domain}/sitemap.xml`));
    // The sitemap lists the homepage alone: the family pages aren't published here.
    assert.deepEqual([...(await read(`dist/${key}/sitemap.xml`)).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]), [`https://${domain}/`]);
    const config = await read(`deploy/${key}.wrangler.jsonc`);
    assert.match(config, new RegExp(`"directory": "../dist/${key}"`));
    assert.match(config, new RegExp(`"pattern": "${domain}"`));
  });
}

for (const key of ['omnie', 'omnie-dk']) {
  test(`${key}: the CSP allows exactly the built inline scripts, by hash, and no other inline script`, async () => {
    const html = async dir => (await Promise.all((await readdir(new URL(dir, root), { withFileTypes: true })).map(entry =>
      entry.isDirectory() ? html(`${dir}${entry.name}/`) : entry.name.endsWith('.html') ? [`${dir}${entry.name}`] : []))).flat();
    const expected = new Set();
    for (const file of await html(`dist/${key}/`)) {
      for (const [, attrs, body] of (await read(file)).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        if (!/(?:^|\s)src\s*=/i.test(attrs)) expected.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
      }
    }
    const csp = (await read(`dist/${key}/_headers`)).match(/^\s*Content-Security-Policy: (.+)$/m)?.[1];
    assert(csp, 'the site sends a Content-Security-Policy');
    const scriptSrc = csp.split(';').map(part => part.trim()).filter(part => part.startsWith('script-src '));
    assert.equal(scriptSrc.length, 1, 'one script-src directive');
    const [, ...sources] = scriptSrc[0].split(/\s+/);
    assert(!sources.includes("'unsafe-inline'"), `script-src allows 'unsafe-inline': ${scriptSrc[0]}`);
    assert.equal(sources[0], "'self'");
    assert.deepEqual(new Set(sources.slice(1)), expected, 'script-src hashes match the inline scripts in the built HTML');
    assert.equal(sources.length - 1, expected.size, 'no duplicate sources');
    assert.match(csp, /style-src 'self' 'unsafe-inline'/, 'style-src is unchanged');
  });
}

test('shadcn/ui, React and Tailwind stay on the Omnie sites', async () => {
  for (const key of ['autobot', 'invincible', 'sovware', 'wckd', 'nightfall', 'tinyrex', 'trigon']) {
    const html = await read(`dist/${key}/index.html`);
    assert.doesNotMatch(html, /astro-island|data-slot=|class="dark"/, key);
    const css = (await readdir(new URL(`dist/${key}/_astro/`, root)).catch(() => [])).filter(file => file.endsWith('.css'));
    for (const file of css) assert.doesNotMatch(await read(`dist/${key}/_astro/${file}`), /tailwindcss|--color-background|data-slot/, `${key} ${file}`);
    assert.equal((await readdir(new URL(`dist/${key}/_astro/`, root)).catch(() => [])).filter(file => file.endsWith('.js')).length, 0, `${key} ships no island JavaScript`);
    assert.equal((await readdir(new URL(`dist/${key}/_astro/`, root)).catch(() => [])).filter(file => file.endsWith('.webp')).length, 0, `${key} ships no Omnie mockups`);
  }
});

test('the Omnie curl is the octopus arm in every generated asset', async () => {
  const curl = JSON.parse(await read('brand/kit.json')).brands.omnie.symbol.curl;
  assert.match(curl.viewBox, /^0 0 \d+ \d+$/);
  for (const file of ['curl-paper.svg', 'curl-ink.svg']) assert((await read(`public/brand/omnie/${file}`)).includes(curl.d), file);
  for (const key of ['omnie', 'omnie-dk']) assert((await read(`dist/${key}/index.html`)).includes(curl.d), `${key} draws the curl`);
});

test('the fictional project example adds up', async () => {
  const data = JSON.parse(await read('src/data/omnie-report.json'));
  assert.equal(data.fictional, true);
  const project = data.projects.find(item => item.id === data.project.id);
  assert(project, 'the shown project is in the project list');
  const booked = Object.values(data.project.costTypes).reduce((sum, value) => sum + value, 0);
  assert.equal(booked, 1312400);
  assert.equal(data.project.months.reduce((sum, month) => sum + month.booked, 0), booked, 'months add up to the booked cost');
  assert.equal(data.project.months.reduce((sum, month) => sum + month.invoiced, 0), data.project.invoiced, 'months add up to the invoicing');
  assert.equal(project.sold - project.forecastCost, 434000, 'expected result');
  assert.equal(project.forecastCost - project.budget, data.project.overBudget.amount, 'the reason accounts for the whole gap');
  assert(data.project.costTypes[data.project.overBudget.costType] > data.project.overBudget.amount);
  for (const item of data.projects) assert(item.sold > item.budget && item.forecastCost > 0, item.id);
});

test('the Omnie mark is the vector octopus in every generated asset', async () => {
  const kit = JSON.parse(await read('brand/kit.json'));
  const symbol = kit.brands.omnie.symbol;
  assert.match(symbol.viewBox, /^0 0 \d+ \d+$/);
  for (const file of ['symbol-paper.svg', 'symbol-ink.svg', 'wordmark-paper.svg', 'wordmark-ink.svg', 'icon.svg', 'favicon.svg', 'og.svg']) {
    const svg = await read(`public/brand/omnie/${file}`);
    assert(svg.includes(symbol.d), `${file} draws the octopus`);
    assert.doesNotMatch(svg, /<rect x=/, `${file} has no pixel cells`);
  }
  for (const key of ['omnie', 'omnie-dk']) {
    const html = await read(`dist/${key}/index.html`);
    assert(html.includes(symbol.d), `${key} header shows the octopus`);
    const favicon = await read(`dist/${key}/favicon.svg`);
    assert(favicon.includes(symbol.d) && favicon.includes(symbol.paper) && favicon.includes(symbol.ink), `${key} favicon`);
  }
});

test('the directory does not advertise an unpublished connector as the earlier IDE', async () => {
  const profile = JSON.parse(await read('src/data/projects.json')).find(project => project.id === 'omnie');
  assert.equal(profile.sourceStatus, 'not-published');
  assert.equal(profile.repo, undefined);
  assert.equal(profile.source, undefined);
  const card = (await read('dist/wckd/index.html')).split('id="project-omnie"')[1]?.split('</li>')[0];
  assert(card?.includes('e-conomic') && card.includes('Omnie Connect'));
  assert.doesNotMatch(card, /github\.com|>Source<|IDE/);
});

for (const [key, domain, language] of [['omnie', 'omnie.sh', 'en'], ['omnie-dk', 'omnie.dk', 'da']]) {
  test(`${domain}: no page links outside omnie.dk, omnie.sh and e-conomic.omnie.dk`, async () => {
    const files = await pages(`dist/${key}/`);
    assert(files.length >= 2, `${files.length} pages`);
    for (const file of files) {
      // SVG namespaces are not links; every other absolute or protocol-relative URL in the page is checked.
      const html = (await read(file)).replace(/\sxmlns(?::\w+)?="http:\/\/www\.w3\.org\/[^"]*"/g, '');
      const urls = [...html.matchAll(/(?:https?:)?\/\/([a-z0-9.-]+\.[a-z]{2,})(?=[\/"'\s?#:)<]|$)/gi)].map(m => m[0]);
      for (const url of urls) {
        const host = url.replace(/^(?:https?:)?\/\//i, '').toLowerCase();
        assert(OMNIE_HOSTS.has(host), `${file} points to ${url}`);
      }
    }
  });

  test(`${domain}: publishes no family pages or files, and nothing but its own pages`, async () => {
    assert.deepEqual((await pages(`dist/${key}/`)).map(file => file.slice(`dist/${key}/`.length)).sort(), ['404.html', 'index.html']);
    for (const path of ['install.sh', 'brand', 'guides', 'install', 'privacy', 'releases', 'verify', 'og', 'projects', 'tinyrex', 'lab.css']) {
      assert.equal(await exists(`dist/${key}/${path}`), false, `dist/${key}/${path} is published`);
    }
  });

  test(`${domain}: its 404 is Omnie's, in ${language === 'da' ? 'Danish' : 'English'}, with a link home`, async () => {
    const html = await read(`dist/${key}/404.html`);
    assert.match(html, new RegExp(`<html lang="${language}"`));
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.doesNotMatch(html, /rel="canonical"/);
    assert.match(html, /data-omnie-404/);
    assert.match(html, language === 'da' ? /<title>Siden findes ikke · Omnie<\/title>/ : /<title>Page not found · Omnie<\/title>/);
    assert.match(html, language === 'da' ? />Siden findes ikke\.<\/h1>/ : />Page not found\.<\/h1>/);
    assert.match(html, language === 'da' ? /<a href="\/" class="[^"]*">Til forsiden<\/a>/ : /<a href="\/" class="[^"]*">Back to the home page<\/a>/);
    // The Omnie layout, not the family's: its header and footer, no family stylesheet or footer.
    assert.match(html, /Omnie Project &amp; Omnie Connect/);
    assert.doesNotMatch(html, /lab\.css|creed\.sh|class="family/);
  });

  test(`${domain}: its social card is its own`, async () => {
    const own = await readFile(new URL(`src/assets/omnie/og/${domain}.png`, root));
    const other = await readFile(new URL(`src/assets/omnie/og/${domain === 'omnie.dk' ? 'omnie.sh' : 'omnie.dk'}.png`, root));
    const published = await readFile(new URL(`dist/${key}/og.png`, root));
    assert(published.equals(own), `dist/${key}/og.png is not src/assets/omnie/og/${domain}.png`);
    assert(!own.equals(other), 'the two sites share one card');
    assert.equal(published.readUInt32BE(16), 1200);
    assert.equal(published.readUInt32BE(20), 630);
    assert.match(await read(`dist/${key}/index.html`), new RegExp(`<meta property="og:image" content="https://${domain}/og.png">`));
    // The card's template draws this site's domain (scripts/omnie-browser.mjs renders it and compares).
    assert.match(await read('scripts/og-omnie.html'), new RegExp(`'${key}': \\{ domain: '${domain}'|${key}: \\{ domain: '${domain}'`));
  });

  test(`${domain}: every showcase view is in the page, and reachable without JavaScript`, async () => {
    const html = await read(`dist/${key}/index.html`);
    assert.equal([...html.matchAll(/role="tabpanel"/g)].length >= 5, true);
    const showcase = html.split('data-app-showcase')[1].split('</astro-island>')[0];
    assert.equal([...showcase.matchAll(/role="tabpanel"/g)].length, 5, 'all five views are rendered');
    // Without JavaScript the layout's <noscript> stylesheet shows the inactive views and hides the tabs.
    const href = html.match(/<noscript><link rel="stylesheet" href="(\/_astro\/omnie-noscript\.[\w-]+\.css)"><\/noscript>/)?.[1];
    assert(href, 'the layout links a <noscript> stylesheet');
    const css = await read(`dist/${key}${href}`);
    assert.match(css, /\[data-app-showcase\] \[role=tablist\]\{display:none\}/);
    assert.match(css, /\[data-app-showcase\] \[role=tabpanel\]\[data-state=inactive\]\{[^}]*display:block/);
    // No inline style was added for it: the only one is Astro's own for its islands.
    assert.deepEqual([...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]), ['astro-island,astro-slot,astro-static-slot{display:contents}']);
  });

  test(`${domain}: every mockup has a responsive srcset and sizes, and the hero opens at full size`, async () => {
    const html = await read(`dist/${key}/index.html`);
    const images = [...html.matchAll(/<img\b[^>]*src="\/_astro\/[^"]+\.webp"[^>]*>/g)].map(m => m[0]);
    assert(images.length >= 11, `${images.length} mockup images`);
    for (const img of images) {
      const srcset = img.match(/srcSet="([^"]+)"/i)?.[1];
      assert(srcset, `no srcset: ${img.slice(0, 80)}`);
      assert.deepEqual(srcset.split(', ').map(item => item.split(' ')[1]), ['480w', '800w', '1200w', '1600w', '1920w']);
      assert.match(img, /sizes="[^"]*calc\(100vw - 2rem\)"/);
    }
    const showcase = html.split('data-app-showcase')[1].split('</astro-island>')[0];
    const links = [...showcase.matchAll(/<a href="(\/_astro\/[^"]+\.webp)"[^>]*><img\b[^>]*src="([^"]+)"/g)];
    assert.equal(links.length, 5, 'each hero view opens at full size');
    for (const [, href, src] of links) assert.equal(href, src);
  });
}
