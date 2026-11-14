// robots.txt : indexation autorisée en production seulement ; préproduction et local fermés aux robots.
import type { APIRoute } from 'astro';
import { EST_PRODUCTION, lien } from '../config/site';

export const GET: APIRoute = ({ site }) => {
  const plan = new URL(lien('/sitemap-index.xml'), site).href;
  const corps = EST_PRODUCTION
    ? `User-agent: *\nAllow: /\nDisallow: /demande/merci/\n\nSitemap: ${plan}\n`
    : `# Version ${import.meta.env.PUBLIC_STAGE || 'local'} : non indexable\nUser-agent: *\nDisallow: /\n`;
  return new Response(corps, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
