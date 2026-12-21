// Corre después del build. Revisa cada página de dist/ y frena si algo no cumple.

import { readdir, readFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const LANZADO = process.env.PUBLIC_LANZADO === 'true';
const SITIO_URL = process.env.SITIO_URL || '';
const errores = [];
const err = (pagina, msg) => errores.push(`${pagina}: ${msg}`);

async function htmls(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const r = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmls(r)));
    else if (e.name.endsWith('.html')) out.push(r);
  }
  return out;
}
const existe = (r) => access(r).then(() => true, () => false);
const uno = (html, re) => (re.exec(html) || [])[1];

// Cabecera del hosting: noindex hasta el lanzamiento.
const headers = await readFile(join(DIST, '_headers'), 'utf8').catch(() => '');
const headerNoindex = /X-Robots-Tag:\s*noindex/i.test(headers);
if (!LANZADO && !headerNoindex) err('_headers', 'falta X-Robots-Tag: noindex antes del lanzamiento');
if (LANZADO && headerNoindex) err('_headers', 'sigue el noindex y el sitio está marcado como lanzado');
if (LANZADO && !SITIO_URL) err('config', 'lanzado sin SITIO_URL: los canonical apuntarían a un dominio provisional');

const titulos = new Map();
for (const ruta of await htmls(DIST)) {
  const pagina = ruta.slice(DIST.length - 1);
  const html = await readFile(ruta, 'utf8');

  if (!/<html[^>]*lang="es-ES"/.test(html)) err(pagina, 'falta lang="es-ES"');

  const titulo = uno(html, /<title>([^<]*)<\/title>/);
  if (!titulo) err(pagina, 'sin <title>');
  else {
    if (titulo.length < 15 || titulo.length > 70) err(pagina, `título de ${titulo.length} caracteres (15 a 70)`);
    if (titulos.has(titulo)) err(pagina, `título repetido con ${titulos.get(titulo)}`);
    titulos.set(titulo, pagina);
  }

  const desc = uno(html, /<meta name="description" content="([^"]*)"/);
  if (!desc) err(pagina, 'sin meta description');
  else if (desc.length < 50 || desc.length > 170) err(pagina, `description de ${desc.length} caracteres (50 a 170)`);

  const canonical = uno(html, /<link rel="canonical" href="([^"]*)"/);
  if (!canonical || !/^https:\/\//.test(canonical)) err(pagina, 'canonical ausente o no absoluto');

  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) err(pagina, `${h1} h1 (debe haber uno)`);

  const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
  if (!LANZADO && !noindex) err(pagina, 'falta noindex antes del lanzamiento');
  if (LANZADO && noindex) err(pagina, 'tiene noindex y el sitio está lanzado');

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { err(pagina, 'JSON-LD inválido'); }
  }

  // Las páginas legales dicen que no hay cookies ni terceros: ningún script, iframe ni hoja de estilo externa sin actualizarlas antes.
  for (const m of html.matchAll(/<(script|iframe|link)\s[^>]*(?:src|href)="(https?:)?\/\/([^"\/]+)/g)) {
    if (m[1] === 'link' && !/rel="(stylesheet|preload|preconnect)"/.test(m[0])) continue;
    err(pagina, `recurso externo ${m[1]} de ${m[3]}: revisar privacidad y cookies antes de añadirlo`);
  }

  // No se lanza con los datos del titular sin completar.
  if (LANZADO && /Datos del titular pendientes/.test(html)) err(pagina, 'faltan los datos del titular (TITULAR en src/config.mjs)');

  // Sin emojis en el texto.
  const texto = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ');
  if (/\p{Extended_Pictographic}/u.test(texto)) err(pagina, 'contiene emojis');

  // Enlaces internos que existan; afiliados con rel="nofollow sponsored".
  for (const m of html.matchAll(/<a\s([^>]*)>/g)) {
    const attrs = m[1];
    const href = uno(attrs, /href="([^"]*)"/);
    if (!href) continue;
    if (/data-afiliado/.test(attrs) && !/rel="[^"]*nofollow[^"]*sponsored|rel="[^"]*sponsored[^"]*nofollow/.test(attrs)) {
      err(pagina, `enlace de afiliado sin rel="nofollow sponsored": ${href}`);
    }
    if (href.startsWith('/') && !href.startsWith('//')) {
      const limpio = href.split(/[?#]/)[0];
      const destino = limpio.endsWith('/') ? join(DIST, limpio, 'index.html') : join(DIST, limpio);
      if (!(await existe(destino))) err(pagina, `enlace roto: ${href}`);
    }
  }
}

if (errores.length) {
  console.error(`Control SEO: ${errores.length} problema(s)\n- ${errores.join('\n- ')}`);
  process.exit(1);
}
console.log(`Control SEO: ${titulos.size} página(s) revisadas, sin problemas. Modo ${LANZADO ? 'lanzado' : 'noindex'}.`);
