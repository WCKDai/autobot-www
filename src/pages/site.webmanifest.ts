import { meta, brandKey } from '../data/site';
import { kit } from '../data/kit';

export const GET = () => {
  // Omnie opens on the glass world's light ground; other ink-first sites on their mark's dark one.
  const omnie = brandKey === 'omnie';
  const ground = omnie ? '#EDF1F5' : meta.theme === 'ink' ? kit.brands[brandKey]?.symbol?.paper ?? '#111111' : '#ffffff';
  const manifest = {
    name: meta.title,
    short_name: meta.name,
    description: meta.description,
    start_url: '/',
    display: 'minimal-ui',
    background_color: ground,
    theme_color: ground,
    // Omnie's icons are the app icon (the glass octopus) as PNGs; every other site keeps its kit's vector favicon.
    icons: omnie
      ? [
          { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
          { src: '/favicon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/favicon-512.png', sizes: '512x512', type: 'image/png' },
        ]
      : [
          { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
