// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Rein statische Website: `npm run build` erzeugt den Ordner `dist/`,
// den Netlify oder Cloudflare Pages direkt ausliefern.
export default defineConfig({
  // Adresse der Website. Bei einer eigenen Domain hier und in public/robots.txt ändern.
  site: 'https://schuetzen-website.netlify.app',
  integrations: [
    // Erzeugt bei jedem Build /sitemap-index.xml mit allen Seiten (für Google).
    // Die 404-Seite gehört nicht hinein.
    sitemap({ filter: (seite) => !seite.includes('/404') }),
  ],
});
