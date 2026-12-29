# Sitio del precio de la luz en España

Sitio estático en Astro, alojado en Cloudflare Pages. Publica el PVPC por horas, calculadoras y guías.
Plan y registro de sesiones: doc "Plan del sitio del precio de la luz en España" del proyecto. Leerlo antes de trabajar y anotar al terminar (qué se hizo, qué sigue, qué datos actualizar, con fecha).

## Reglas que no se rompen
- No lanzar, no comprar, no crear cuentas, no borrar páginas publicadas ni cambiar el dominio sin autorización del dueño.
- Noindex hasta que el dueño autorice el lanzamiento: `PUBLIC_LANZADO` distinto de `true` y `public/_headers` con `X-Robots-Tag: noindex`.
- Claves solo en secretos de GitHub o variables de Cloudflare. Nunca en el código ni por chat.
- Si un dominio está bloqueado, avisar cuál habilitar; no esquivar bloqueos.
- No inventar datos: precios, volúmenes, puntajes. Cada dato lleva fuente, enlace y fecha de revisión.
- Textos propios en español de España, tratando de "tú". Sin exageraciones, relleno ni emojis. No copiar otros sitios.
- Como máximo una mejora grande por día y de 3 a 5 piezas nuevas.
- Enlaces de afiliado: atributo `data-afiliado` y `rel="nofollow sponsored"`.
- Fotos solo con licencia libre, con crédito, y que muestren exactamente lo que dicen.

## Estructura
- `src/data/`: un JSON por dato, siempre con `fuente`, `url` y `revisado`. El PVPC diario vive en `src/data/pvpc/AAAA-MM-DD.json`.
- `src/lib/`: cálculos puros (sin red ni archivos). `precios.mjs`, `fechas.mjs`, `butano.mjs`, `bono-social.mjs`, `factura.mjs`, `coche.mjs`, `gas.mjs`, `seo.mjs`.
- `src/secciones.mjs`: lista única de páginas. Alimenta el pie, las migas, los índices `/calculadoras/`, `/guias/` y `/gas/` y el sitemap. Toda página nueva se añade aquí.
- `src/config.mjs`: nombre del sitio y bandera de lanzamiento (no son datos publicados).
- `scripts/descargar-pvpc.mjs`: baja hoy y mañana desde REData (sin token).
- `scripts/probar.mjs`: corre antes del build; prueba los cálculos y valida fuente, enlace y fecha de cada JSON.
- `scripts/verificar-seo.mjs`: corre después del build; título, description, canonical igual al sitemap, un h1, enlaces y anclas internos, páginas sin enlazar, espacios perdidos junto a enlaces, migas, JSON-LD, alt, noindex, emojis, afiliados, página de error y robots.txt.
- `public/compartir.png`: imagen al compartir (1200 × 630), sin precios. Rehacer si cambia el nombre del sitio.
- `.github/workflows/actualizar-precios.yml`: baja precios cada noche, los guarda y pide reconstrucción tras la medianoche.

- `src/components/AvisoDia.astro`: aviso en las páginas de precios cuando el reloj del visitante ya no es del día generado (entre la medianoche y la reconstrucción). Los elementos con `data-si-manana` cambian su texto en ese caso.

## Datos que se actualizan a mano
- `butano.json`: con cada resolución del BOE (tercer martes de enero, marzo, mayo, julio, septiembre y noviembre). Revisar también el impuesto sobre hidrocarburos.
- `tur-gas.json`: cada trimestre (1 de enero, abril, julio y octubre), añadir la resolución del BOE a `revisiones` con su deuda acumulada si la publica. Revisar IVA e impuesto sobre hidrocarburos.
- `bono-social.json`: cuando venza o se prorrogue el descuento reforzado (campo `hasta`) y si cambia el IPREM.
- `factura-luz.json`: cada enero, peajes (CNMC), cargos y bono social (órdenes TED) y el campo `vigencia`; IVA e impuesto eléctrico si cambia la norma. Pasada la vigencia, el comparador avisa solo.
- `cambios-2027.json`: al publicarse en el BOE los peajes y cargos de 2027, poner las cifras y los enlaces definitivos, `estado: "aprobado"` y la fecha, a la vez que `factura-luz.json` (las pruebas comprueban que coincidan). `antes` guarda los de 2026 y no se toca.
- `periodos-2td.json`: cada otoño, festivos nacionales de fecha fija del año siguiente (calendario laboral del BOE).
- `canarias.json`: tipo del IGIC de la luz, cada enero.
- `cnmc-consumidores.json`: cuando la CNMC publique nuevos informes de cambios de compañía (cada trimestre), consentimiento y reclamaciones (cada año).
- `pvpc-condiciones.json`: cada enero, los pesos de la fórmula y la lista de comercializadoras de referencia.

## Comandos
- `npm run datos`: descarga el PVPC.
- `npm run build`: pruebas, build y control SEO. Si algo falla, no se publica.

## Variables y secretos
- Cloudflare Pages: `SITIO_URL` (dominio definitivo), `PUBLIC_LANZADO` (solo `true` con autorización).
- GitHub: `CF_DEPLOY_HOOK` (URL del deploy hook de Cloudflare Pages). Más adelante, `ESIOS_TOKEN` si se usa ESIOS.

## Pendientes conocidos
- Autorización escrita de Red Eléctrica para uso comercial de sus datos: necesaria antes del lanzamiento.
- REData no da precio separado para Canarias ni Baleares (comprobado el 23/12/2026): ESIOS publica uno común con la península.
- Gasóleo de calefacción: la fuente oficial (Boletín Petrolero de la Comisión Europea, `energy.ec.europa.eu`) está bloqueada en el entorno.
