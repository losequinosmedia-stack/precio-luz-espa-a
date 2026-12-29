// Una entrada por página indexable. El control SEO comprueba que coincida con los canonical de dist/.
import { RUTAS } from '../secciones.mjs';

export const GET = ({ site }) => new Response(
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${RUTAS.map((r) => `  <url><loc>${new URL(r, site).href}</loc></url>`).join('\n')}\n</urlset>\n`,
  { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
);
