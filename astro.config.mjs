import { defineConfig } from 'astro/config';

// Dominio definitivo: se carga en la variable SITIO_URL del hosting cuando exista.
export default defineConfig({
  site: process.env.SITIO_URL || 'https://precio-luz-espa-a.pages.dev',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
