import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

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
    assert.doesNotMatch(html, /omnie-dev|github\.com\/wckdboy\/omnieconnect|App Store|<script|<form/);
    const manifest = JSON.parse(await read(`dist/${key}/site.webmanifest`));
    assert.equal(manifest.short_name, 'Omnie');
    assert.match(await read(`dist/${key}/robots.txt`), new RegExp(`https://${domain}/sitemap.xml`));
    assert.match(await read(`dist/${key}/sitemap.xml`), new RegExp(`<loc>https://${domain}/</loc>`));
    const config = await read(`deploy/${key}.wrangler.jsonc`);
    assert.match(config, new RegExp(`"directory": "../dist/${key}"`));
    assert.match(config, new RegExp(`"pattern": "${domain}"`));
  });
}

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
