import { meta, brandKey } from '../data/site';
import { kit } from '../data/kit';

export const GET = () => {
  // An ink-first site (Omnie) opens on its mark's dark ground.
  const ground = meta.theme === 'ink' ? kit.brands[brandKey]?.symbol?.paper ?? '#111111' : '#ffffff';
  const manifest = {
    name: meta.title,
    short_name: meta.name,
    description: meta.description,
    start_url: '/',
    display: 'minimal-ui',
    background_color: ground,
    theme_color: ground,
    icons: [
      { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
