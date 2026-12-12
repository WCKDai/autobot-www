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
    // The app's glass world: light by default, dark beside it under prefers-color-scheme; no script, no class switch.
    assert.match(html, /<meta name="color-scheme" content="light dark">/);
    assert.doesNotMatch(html, /<html[^>]*class="dark"/);
    // What the product does today, in this site's language (CHANGELOG.md of the app, v0.13.0 and Unreleased).
    for (const word of language === 'da'
      ? ['Budgetark', 'Betalingsplan', 'Timer', 'Tidslinje', 'Bemanding', 'Excel', 'CSV', 'signerede opdateringer', 'signeret og notariseret', 'Windows i test', 'Webversion på vej', 'på jeres egen computer']
      : ['Budgetark', 'Betalingsplan', 'Timer', 'timeline', 'Bemanding', 'Excel', 'CSV', 'signed updates', 'signed and notarized', 'Windows in testing', 'Web version on the way', 'on your own computer']) {
      assert(html.toLowerCase().includes(word.toLowerCase()), `${key} says "${word}"`);
    }
    // The web version is promised as nothing more than that it is on the way, with no date and no feature.
    assert.match(html, language === 'da' ? /Webversion på vej\. Den er ikke tilgængelig endnu, og der er ingen dato\./ : /A web version is on the way\. It isn’t available yet, and there’s no date\./);
    assert.doesNotMatch(html, /gemt i jeres browser|kept in your browser/);
    // Phases are merged but not released (CHANGELOG Unreleased): the page says they are coming, never that they exist.
    assert.match(html, language === 'da' ? /Faser fra tilbud til garanti kommer i næste version/ : /Project phases, from quote to warranty, are coming in the next version/);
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
    assert.deepEqual(islands.map(island => island.match(/component-url="\/_astro\/(\w+)\./)?.[1]), ['ProjectExample', 'Faq']);
    // No screenshots of the app and no mockups: the one image is the glass octopus (the mark, standing alone), and the
    // one image file shipped is that mark.
    assert.doesNotMatch(html, /data-app-showcase|<noscript>/);
    const images = [...html.matchAll(/<img\b[^>]*>/g)].map(match => match[0]);
    assert(images.length > 0, 'the page shows the glass octopus');
    for (const image of images) assert.match(image, /^<img src="\/_astro\/omnie-mark\.[\w-]+\.webp"[^>]* data-omnie-mark=""/, `only the mark is an image: ${image}`);
    assert.doesNotMatch(html, /background(?:-image)?:\s*url\(/);
    const shipped = (await readdir(new URL(`dist/${key}/_astro/`, root))).filter(file => /\.(webp|png|jpe?g|avif|gif|svg)$/.test(file));
    assert.equal(shipped.length, 1, `${key} ships one image: ${shipped}`);
    assert.match(shipped[0], /^omnie-mark\.[\w-]+\.webp$/);
    assert((await readFile(new URL(`dist/${key}/_astro/${shipped[0]}`, root))).equals(await readFile(new URL('src/assets/omnie/omnie-mark.webp', root))), 'the shipped mark is the app\'s omnie.webp');
    // Nothing on the page points at a customer's trade or name: no balconies, in either language.
    assert.doesNotMatch(html, /altan|balcon/i);
    // The glass is drawn by the built stylesheet, with its fallbacks: blur only where supported, and opaque where the
    // person asks for less transparency, and the dark theme beside the light one.
    const css = (await Promise.all((await readdir(new URL(`dist/${key}/_astro/`, root))).filter(file => file.endsWith('.css')).map(file => read(`dist/${key}/_astro/${file}`)))).join('\n');
    assert.match(css, /backdrop-filter/);
    assert.match(css, /@supports not/);
    assert.match(css, /prefers-reduced-transparency:\s*reduce/);
    assert.match(css, /prefers-reduced-motion:\s*reduce/);
    assert.match(css, /prefers-color-scheme:\s*dark/);
    assert.match(css, /--background:\s*#edf1f5/i);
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

test('the earlier sharp mark and its curl are not on the Omnie pages', async () => {
  const { symbol } = JSON.parse(await read('brand/kit.json')).brands.omnie;
  for (const key of ['omnie', 'omnie-dk']) {
    for (const file of ['index.html', '404.html']) {
      const html = await read(`dist/${key}/${file}`);
      assert(!html.includes(symbol.d), `${key}/${file} draws the earlier sharp octopus`);
      assert(!html.includes(symbol.curl.d), `${key}/${file} draws the earlier curl`);
      assert(html.includes('data-omnie-mark'), `${key}/${file} shows the glass octopus`);
    }
  }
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

test('the kit still draws its vector octopus for the family directory, which the Omnie pages no longer use', async () => {
  const symbol = JSON.parse(await read('brand/kit.json')).brands.omnie.symbol;
  assert.match(symbol.viewBox, /^0 0 \d+ \d+$/);
  for (const file of ['symbol-paper.svg', 'symbol-ink.svg', 'wordmark-paper.svg', 'wordmark-ink.svg', 'icon.svg', 'favicon.svg', 'og.svg']) {
    const svg = await read(`public/brand/omnie/${file}`);
    assert(svg.includes(symbol.d), `${file} draws the octopus`);
  }
});

for (const key of ['omnie', 'omnie-dk']) {
  test(`${key}: the favicons and touch icon are the app icon, as PNGs`, async () => {
    const dist = `dist/${key}/`;
    assert.equal(await exists(`${dist}favicon.svg`), false, 'no vector favicon of the earlier mark');
    const png = async name => { const bytes = await readFile(new URL(`${dist}${name}`, root)); assert.equal(bytes.subarray(1, 4).toString(), 'PNG', name); return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]; };
    assert.deepEqual(await png('favicon-32.png'), [32, 32]);
    assert.deepEqual(await png('favicon-192.png'), [192, 192]);
    assert.deepEqual(await png('favicon-512.png'), [512, 512]);
    assert.deepEqual(await png('apple-touch-icon.png'), [180, 180]);
    const html = await read(`${dist}index.html`);
    assert.match(html, /<link rel="icon" href="\/favicon-32\.png" type="image\/png" sizes="32x32">/);
    assert.match(html, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/);
    assert.doesNotMatch(html, /favicon\.svg/);
    const manifest = JSON.parse(await read(`${dist}site.webmanifest`));
    assert.deepEqual(manifest.icons.map(icon => icon.src), ['/apple-touch-icon.png', '/favicon-192.png', '/favicon-512.png']);
    assert.equal(manifest.theme_color, '#EDF1F5');
    const icon = await readFile(new URL('src/assets/omnie/app-icon.png', root));
    assert.deepEqual([icon.readUInt32BE(16), icon.readUInt32BE(20)], [512, 512], 'the app icon, 512 px');
  });
}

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

  test(`${domain}: only Astro's own inline style`, async () => {
    const html = await read(`dist/${key}/index.html`);
    assert.deepEqual([...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]), ['astro-island,astro-slot,astro-static-slot{display:contents}']);
  });
}
