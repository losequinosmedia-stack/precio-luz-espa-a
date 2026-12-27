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
const descripciones = new Map();
const canonicals = new Map(); // ruta pública -> canonical
const enlazadas = new Set();
const ids = new Map(); // ruta pública -> ids de la página, para comprobar las anclas
const anclas = [];
for (const ruta of await htmls(DIST)) {
  const pagina = ruta.slice(DIST.length - 1);
  const html = await readFile(ruta, 'utf8');
  const esError = pagina === '/404.html';
  const publica = pagina.replace(/index\.html$/, '');
  ids.set(publica, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));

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

  if (desc && descripciones.has(desc)) err(pagina, `description repetida con ${descripciones.get(desc)}`);
  descripciones.set(desc, pagina);

  const canonical = uno(html, /<link rel="canonical" href="([^"]*)"/);
  if (esError) {
    if (canonical) err(pagina, 'la página de error no debe llevar canonical');
  } else if (!canonical || !/^https:\/\//.test(canonical)) err(pagina, 'canonical ausente o no absoluto');
  else {
    if (new URL(canonical).pathname !== publica) err(pagina, `canonical apunta a otra ruta: ${canonical}`);
    canonicals.set(publica, canonical);
  }

  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) err(pagina, `${h1} h1 (debe haber uno)`);

  const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
  if (!LANZADO && !noindex) err(pagina, 'falta noindex antes del lanzamiento');
  if (esError && !noindex) err(pagina, 'la página de error debe llevar noindex');
  if (LANZADO && noindex && !esError) err(pagina, 'tiene noindex y el sitio está lanzado');

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { err(pagina, 'JSON-LD inválido'); }
  }

  if (publica !== '/' && !esError && !html.includes('"@type":"BreadcrumbList"')) err(pagina, 'sin migas: falta en src/secciones.mjs');
  for (const m of html.matchAll(/<img\s[^>]*>/g)) if (!/\salt="/.test(m[0])) err(pagina, 'imagen sin alt');

  // Espacios perdidos junto a un enlace, un fallo habitual al partir líneas en Astro.
  const cuerpo = html.replace(/<script[\s\S]*?<\/script>/g, '');
  for (const m of cuerpo.matchAll(/.{0,25}[\p{L}\d,;:.)]<a\s|<\/a>[\p{L}\d(].{0,25}/gu)) err(pagina, `falta un espacio junto a un enlace: "${m[0]}"`);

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
      if (limpio !== publica) enlazadas.add(limpio);
    }
    const ancla = /^(\/[^/#?][^#?]*|\/)?#(.+)$/.exec(href);
    if (ancla) anclas.push({ pagina, destino: ancla[1] ?? publica, id: ancla[2], href });
  }
}

for (const a of anclas) if (!ids.get(a.destino)?.has(a.id)) err(a.pagina, `ancla rota: ${a.href}`);
for (const p of canonicals.keys()) if (!enlazadas.has(p)) err(p, 'ninguna otra página la enlaza');

// Página de error propia: sin ella, Cloudflare Pages responde con la portada a cualquier dirección.
if (!(await existe(join(DIST, '404.html')))) err('404.html', 'falta la página de error');

// El sitemap lista exactamente las páginas publicadas, con la misma URL que su canonical.
const sitemap = await readFile(join(DIST, 'sitemap.xml'), 'utf8').catch(() => '');
const enSitemap = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const publicadas = new Set(canonicals.values());
for (const u of enSitemap) if (!publicadas.has(u)) err('sitemap.xml', `URL sin página: ${u}`);
for (const u of publicadas) if (!enSitemap.includes(u)) err('sitemap.xml', `falta ${u}`);
if (new Set(enSitemap).size !== enSitemap.length) err('sitemap.xml', 'URL repetidas');

const robots = await readFile(join(DIST, 'robots.txt'), 'utf8').catch(() => '');
if (!robots) err('robots.txt', 'falta');
if (/^Disallow:\s*\/\s*$/m.test(robots)) err('robots.txt', 'bloquea todo el sitio');
if (LANZADO !== /^Sitemap: https:\/\//m.test(robots)) err('robots.txt', 'el sitemap se anuncia solo con el sitio lanzado');

if (errores.length) {
  console.error(`Control SEO: ${errores.length} problema(s)\n- ${errores.join('\n- ')}`);
  process.exit(1);
}
console.log(`Control SEO: ${titulos.size} página(s) revisadas, sin problemas. Modo ${LANZADO ? 'lanzado' : 'noindex'}.`);
