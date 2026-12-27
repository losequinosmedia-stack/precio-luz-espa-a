// Antes del lanzamiento se permite rastrear para que los buscadores lean el noindex; el sitemap solo se anuncia al lanzar.
import { LANZADO } from '../config.mjs';

export const GET = ({ site }) => new Response(
  `User-agent: *\nAllow: /\n${LANZADO ? `\nSitemap: ${new URL('/sitemap.xml', site).href}\n` : ''}`,
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
