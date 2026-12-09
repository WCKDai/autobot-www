import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

const KEY = process.env.SITE_KEY || 'autobot';

const ORIGIN = {
  autobot: 'https://autobot.sh',
  invincible: 'https://invincible.sh',
  sovware: 'https://sovware.io',
  wckd: 'https://wckd.ai',
  omnie: 'https://omnie.sh',
  'omnie-dk': 'https://omnie.dk',
  nightfall: 'https://nightfall.sh',
  tinyrex: 'https://tinyrex.sh',
  trigon: 'https://trigon.sh',
};

if (!ORIGIN[KEY]) {
  throw new Error(`SITE_KEY must be one of ${Object.keys(ORIGIN).join(', ')} (got "${KEY}")`);
}

// shadcn/ui (React, Tailwind CSS) is for the Omnie sites only. Every other build swaps the Omnie views (the homepage
// and the 404) for an empty one, so neither Tailwind's preflight nor React nor the views' styles reach its pages.
const OMNIE = KEY === 'omnie' || KEY === 'omnie-dk';
const omnieOff = fileURLToPath(new URL('./src/views/OmnieOff.astro', import.meta.url));
const omnieShots = fileURLToPath(new URL(KEY === 'omnie-dk' ? './src/data/omnie-shots-da.ts' : './src/data/omnie-shots-en.ts', import.meta.url));

export default defineConfig({
  site: ORIGIN[KEY],
  outDir: `./dist/${KEY}`,
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  devToolbar: { enabled: false },
  integrations: OMNIE ? [react()] : [],
  vite: {
    plugins: OMNIE ? [tailwindcss()] : [],
    resolve: {
      alias: OMNIE
        ? [{ find: /^.*\/data\/omnie-shots$/, replacement: omnieShots }]
        : [{ find: /^.*\/views\/Omnie(?:Lab|NotFound)\.astro$/, replacement: omnieOff }],
    },
    build: {
      assetsInlineLimit: 2048,
    },
  },
});
