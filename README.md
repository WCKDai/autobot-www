# WCKD — public sites

<picture><source media="(prefers-color-scheme: dark)" srcset="public/brand/wckd/wordmark-ink.svg"><img src="public/brand/wckd/wordmark-paper.svg" height="44" alt="wckd"></picture>

WCKD web v5 keeps the monochrome frame, mono type and lowercase pixel marks, with a distinct
signal for every product. The authority is `brand/kit.json` and `brand/web.css`; regenerate with
`uv run --with fonttools --with brotli python brand/gen.py`. Run `python3 -m unittest discover -s brand`.

[Creed](https://creed.sh) is the engineering guide; [creed.md](https://creed.sh/creed.md) is the
agent handoff. [PolyCore](https://polycore.dev) is the current 3D-kernel project. Nightfall is archived.

Sync public styles and README wordmarks to explicitly selected sibling repos with
`python3 scripts/sync-brand.py <projects> --logos --write`; omit `--write` for a drift check.
This does not regenerate native app-icon formats or change application themes.

Browser QA: `WCKD_QA_SHOTS=<directory> node scripts/family-browser.mjs <manifest.json>` takes an
explicit array of `{ "name": "wckd", "directory": "/absolute/path/to/dist/wckd" }` sites, checks
desktop/mobile/narrow/dark layouts, and exercises the Creed skill dialog. Existing project-directory
privacy, keyboard and first-party-resource checks remain in `scripts/projects-browser.mjs`.

The eight shared-site names also select their canonical brand-page and install-manifest checks.
An explicit `brandKey` preserves that selection when a shared-site preview uses another name.
Explicit empty, unknown or non-string keys are errors, never an opt-out from verification.
Independent sibling sites without this guide/manifest contract are explicitly reported as layout-only.

The public sites for the WCKD lab and its brands, built with Astro and a shared
pixel brand kit. The repository builds `autobot`, `invincible`, `sovware`, `wckd`,
`omnie`, `omnie-dk`, `nightfall`, `tinyrex` and `trigon` into separate `dist/<site>` directories. Niobium, Axit and
Polykrom maintain their product sites in their own repositories.

## WCKD project directory

[wckd.ai](https://wckd.ai) is the project homepage; the shared design guide remains
at [/brand/](https://wckd.ai/brand/). The directory covers Autobot, Invincible,
Niobium, Omnie, Polykrom, Nightfall, Axit, OpenEndo and Sovware, plus the earlier Omnie
apps and other lab tools. Omnie's current focus is e-conomic reporting; the older apps are
separate projects, not connector capability claims. Descriptions come from public repositories and product
sites. Beta, preview and development status are stated separately from releases.

`src/data/projects.json` holds reviewed profiles. `src/data/public-repos.json` is
a complete build-time snapshot of the public repositories, including components,
integrations and forks. Fork attribution is preserved. The refresh script accepts
only explicitly public records from the expected GitHub owner and atomically
replaces the snapshot after every page succeeds. A fetch failure preserves the
prior file. Tokens and private metadata never enter the catalog.
Omnie's source is not published: its reviewed profile explicitly omits source links,
rather than pointing to the earlier IDE. That marker cannot carry a repository or source URL.

The six-hour refresh workflow includes the public catalog. Deployment follows the
Wrangler workflow below; the date on the directory identifies its baked snapshot.
The browser makes no GitHub requests and the WCKD directory ships no client scripts.

## Develop and check

```sh
pnpm install
pnpm dev                    # Autobot development server
pnpm projects:data          # public catalog refresh; token optional
pnpm data                   # release metadata refresh
pnpm sync:install           # mirror Invincible's installer and its SHA-256
pnpm build:all              # build all eight sites
pnpm verify:links           # links and fragments in all eight built outputs, and that
                            # invincible.sh/verify runs install.sh's signature check
pnpm projects:check         # catalog/privacy/failure tests and rendered directory
pnpm projects:browser       # desktop, tablet, mobile, dark mode and keyboard checks
pnpm omnie:check            # localized copy, metadata, report arithmetic and deployment mappings
pnpm omnie:browser          # both locales: responsive, dark, keyboard and first-party-only requests
```

Individual builds use `pnpm build:<site>` (for example, `pnpm build:wckd`).
Browser checks use an installed Chrome/Chromium and `playwright-core`; no browser
download is required. `WCKD_QA_URL=https://wckd.ai/ pnpm projects:browser` checks the
live directory; `WCKD_QA_SHOTS=/path/to/output` optionally saves screenshots.

The catalog tests cover private and unspecified visibility, malformed/duplicate
records, incorrect owner URLs, fork attribution, multi-page failures, fetch limits,
atomic replacement and percent/hash fragment handling. Browser checks cover
1440, 768, 390 and 320 px layouts plus dark mode, loaded fonts/images, overflow,
keyboard operation of the source catalog and first-party assets.

Both PR workflows run all eight builds, link checks, catalog tests and browser
checks. PRs do not deploy. CI on `main` (and after each release refresh) deploys Autobot, Invincible, Sovware, WCKD,
Nightfall, Tinyrex, Trigon, the www redirects and polycore.dev when the repository's Cloudflare secrets are configured; without them it
reports a warning. Omnie, Nightfall, TinyRex and Trigon have separate Wrangler configs for explicit
local deployments. Tinyrex is intentionally a hyper-minimal holding page: its pixel mark/name,
one short description, and source/WCKD links. No scripts, illustrations, simulations, quizzes,
marketing sections or shared family footer are rendered. The previous learning prototype is
withdrawn; its source is retained but not imported by the homepage. Its lesson modules and historical
robot media are excluded from the Tinyrex deployment by postbuild.
Tinyrex shares Polykrom's electric lime (`#CCFF00`) because it is Polykrom's flagship demo; the
holding-page layout and neutral text are unchanged.

After building, run the site and family regressions:

```sh
python3 -m unittest discover -s brand -p 'test_*.py'
node --test scripts/tinyrex-models.test.mjs scripts/browser-tools.test.mjs
node scripts/tinyrex-browser.mjs
node scripts/family-browser.mjs
```

Both workflows also run these checks. Browser checks use an installed Chrome/Chromium (or
`CHROME_BIN`); `TINYREX_SHOTS` sets the learning screenshots directory. The family check verifies
all eight homepages, brand pages and manifest identities at desktop/mobile/320px/dark profiles.
The previous implementation is recorded in [`docs/tinyrex-learning.md`](docs/tinyrex-learning.md).

## Omnie: budgets and e-conomic in one overview

`omnie.dk` is Danish and primary (`pnpm build:omnie-dk`, `dist/omnie-dk`); `omnie.sh` is English
(`pnpm build:omnie`, `dist/omnie`). Each has its own canonical origin, sitemap and deployment
config. Reciprocal `hreflang` links connect the homepages. Both use the same Omnie brand; the
shared brand guide remains English.

Omnie is for Danish contractors (balcony, facade, elevator and installation firms). It brings their
Budgetark spreadsheets and their e-conomic figures into one overview of every project. The flow is
e-conomic → Omnie Connect → Omnie Project. Omnie Project is the desktop app for Mac, in pilot with
a first customer and in development; the budget sheets and the crew plan stay on the user's computer,
and Ask AI sends a project's figures only to the AI provider the user chose, when they ask and have
consented (the crew plan is never sent). Omnie
Connect (https://e-conomic.omnie.dk) is the bridge: a company connects its e-conomic agreement from
inside Omnie Project through e-conomic's consent page; it only reads, reads only when asked, keeps
no accounting data, and each organization has its own revocable access key. The earlier IDE/editing
apps (Omnie Dev and others) are no longer developed as Omnie.

The site is ink-first and its mark is the app icon's octopus (`brand/kit.json` `symbol`, see
`BRAND.md`); the octopus's curl (`symbol.curl`) is its one motif. The Omnie homepage alone is built
with shadcn/ui (`components.json`, `src/components/ui/`) on Tailwind CSS v4 and React, in
`src/views/OmnieLab.astro` and `src/layouts/Omnie.astro`. It renders on the server and hydrates only
the project example's tabs and the FAQ (`client:visible`). `astro.config.mjs` loads React and
Tailwind only for `SITE_KEY` omnie and omnie-dk and swaps the Omnie view for an empty one in every
other build, so no other site gets its CSS or JavaScript. The project example uses only `src/data/omnie-report.json`, an explicitly fictional
dataset. The site itself has no login, does not connect to e-conomic, collects no credentials,
processes no customer data and offers no public download. No signup or contact endpoint is invented.

Publication requires explicit approval. The existing `main` workflow can redeploy Autobot,
Invincible, Sovware and WCKD; merging is therefore not a build-only operation.
Omnie deployments remain separate: `deploy/omnie.wrangler.jsonc` and
`deploy/omnie-dk.wrangler.jsonc`. A build or merged PR is not proof either domain is live;
verify DNS, TLS and the actual pages after approved publication. Rollback is to redeploy the
previous Worker version. Keep the Danish Worker separate from the existing `omnie-site` identity.

## Hosting

Sites use Cloudflare Workers Static Assets. The configuration files in `deploy/`
define each Worker's domains and output directory. The `wckd-redirect` Worker
retains its historical name and now serves static WCKD assets on both `wckd.ai`
and `www.wckd.ai`. The separate `www-redirect` Worker handles other configured
`www` redirects.

```sh
npx wrangler login           # once, for local deployments
pnpm build:wckd
npx wrangler deploy --config deploy/wckd.wrangler.jsonc
```

Use the matching `deploy/<site>.wrangler.jsonc` for each site that changed. Refresh
release data and the installer before product-site releases. The root `AGENTS.md`
requires matching product README and Plane updates alongside site changes.

## Brand and content

The brand source is [`brand/kit.json`](brand/kit.json); `pnpm brand` generates the
assets. See [BRAND.md](BRAND.md) and each site's `/brand/` guide. Keep product claims
aligned with verified behavior, and state current limits explicitly.

The lab design uses lowercase pixel marks, monochrome type, brand accents, ruled
sections, local fonts and system dark mode. There is no analytics or third-party
font request. `public/_headers` supplies the security and caching headers. Builds
include a real 404 page, sitemap, robots file, favicon and social image.

## Latest WCKD deployment

The complete directory shipped in [PR #2](https://github.com/wckdboy/autobot-www/pull/2),
with the shared crawler-origin fix in [PR #3](https://github.com/wckdboy/autobot-www/pull/3).
Production source: `c49252e74a3fc40a12618c684daa07e3d4b90c2b`.
Wrangler deployment: `d09b279c-e94a-4a0a-bed7-71ed8ff4064d` (2026-10-25).

[Project CI](https://github.com/wckdboy/autobot-www/actions/runs/40204308600) and
[crawler-fix CI](https://github.com/wckdboy/autobot-www/actions/runs/40204709443)
passed. All six sites built, internal links and anchors resolved, six catalog/link
tests passed, and the five browser variants passed locally and on production.
Both production hosts matched the merged build byte-for-byte for the homepage,
robots file, sitemap, brand guide and added project marks. CodeRabbit findings
were fixed; the completed focused fragment review reported no remaining findings.

## Layout

```text
brand/kit.json             shared brand source
public/                    styles, local fonts, brand marks, headers and assets
src/data/                  reviewed profiles, public catalog, releases and installer metadata
src/views/                 product pages, WCKD directory and shared brand guide
src/layouts/               page shells
src/pages/                 routes, sitemap and robots generation
scripts/                   metadata refresh, build checks, browser QA and deployment helpers
deploy/                    Worker configurations and redirect code
```
