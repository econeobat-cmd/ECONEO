// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';
import { controlePublication } from './scripts/integration-publication.mjs';

const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const lire = (cle, defaut) => process.env[cle] ?? env[cle] ?? defaut;

// Paramètres de déploiement (voir src/config/site.ts et docs/DEPLOIEMENT.md)
const SITE_URL = lire('SITE_URL', 'https://econeobat.fr'); // À CONFIRMER : substitut
let BASE_PATH = lire('BASE_PATH', '/');
if (!BASE_PATH.startsWith('/')) BASE_PATH = '/' + BASE_PATH;
if (!BASE_PATH.endsWith('/')) BASE_PATH += '/';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  trailingSlash: 'always',
  build: { format: 'directory' },
  output: 'static',
  integrations: [
    controlePublication(lire('PUBLIC_STAGE', 'local')),
    sitemap({
      filter: (page) => !page.includes('/demande/merci/') && !page.includes('/apercu-accueil/'),
    }),
  ],
  image: {
    layout: 'constrained',
  },
  // Scripts toujours en fichiers externes : compatible avec la CSP script-src 'self' (aucun script en ligne).
  vite: {
    build: { assetsInlineLimit: 0 },
    environments: { client: { build: { assetsInlineLimit: 0 } } },
  },
});
