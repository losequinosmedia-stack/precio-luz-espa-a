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
- `src/lib/`: cálculos puros (sin red ni archivos). `precios.mjs`, `fechas.mjs`, `butano.mjs`, `bono-social.mjs`, `factura.mjs`, `luz.mjs`, `coche.mjs`, `gas.mjs`, `meses.mjs`, `calor.mjs`, `agua.mjs`, `findes.mjs`, `seo.mjs`.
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
- `tur-gas.json`: cada trimestre (1 de enero, abril, julio y octubre), añadir la resolución del BOE a `revisiones` sin borrar las anteriores; se puede cargar antes de que entre en vigor y la página la anuncia sola. Si la publica, añadir también el coste de la materia prima y la deuda por trimestre (`deuda.trimestres`). Revisar IVA e impuesto sobre hidrocarburos.
- `bono-social.json`: cuando venza o se prorrogue el descuento reforzado (campo `hasta`) y si cambia el IPREM.
- `factura-luz.json`: cada diciembre, cuando salgan en el BOE, añadir a `regulados` los peajes (CNMC) y cargos (orden TED) del año siguiente sin borrar los anteriores. `src/lib/luz.mjs` elige los del día, así que se pueden cargar antes del 1 de enero. Revisar también bono social, IVA e impuesto eléctrico. Pasado el último año cargado, las páginas avisan solas.
- `cambios-2027.json`: fechas y contexto de la guía de enero de 2027 (las cifras están en `factura-luz.json`).
- `periodos-2td.json`: cada otoño, festivos nacionales de fecha fija del año siguiente (calendario laboral del BOE).
- `canarias.json`: tipo del IGIC de la luz, cada enero.
- `cnmc-consumidores.json`: cuando la CNMC publique nuevos informes de cambios de compañía (cada trimestre), consentimiento y reclamaciones (cada año).
- `calefaccion.json`: si cambian los reglamentos europeos de diseño ecológico o la norma del butano. Los precios salen de `tur-gas.json`, `butano.json` y el PVPC.
- `termo-electrico.json`: si cambian el DB-HE del Código Técnico o el Reglamento (UE) 814/2013 (eficiencia mínima de los termos).
- `humedad-interior.json`: si cambia el RITE o la ficha del modelo que se cita como ejemplo.
- `pvpc-condiciones.json`: cada enero, los pesos de la fórmula y la lista de comercializadoras de referencia.

## Comandos
- `npm run datos`: descarga el PVPC.
- `npm run build`: pruebas, build y control SEO. Si algo falla, no se publica.

## Variables y secretos
- Cloudflare Pages: `SITIO_URL` (dominio definitivo), `PUBLIC_LANZADO` (solo `true` con autorización).
- GitHub: `CF_DEPLOY_HOOK` (URL del deploy hook de Cloudflare Pages). Más adelante, `ESIOS_TOKEN` si se usa ESIOS.

## Pendientes conocidos
- Archivo histórico: `/precio-luz-por-meses/` detalla el último mes con todos sus días y suma los nuevos sola. Hay precios desde el 19/11/2026; REData rechaza las consultas de varios días desde el entorno (30/12/2026). No insistir: los meses anteriores dependen de la autorización de REE o del token de ESIOS.
- Autorización escrita de Red Eléctrica para uso comercial de sus datos: necesaria antes del lanzamiento.
- REData no da precio separado para Canarias ni Baleares (comprobado el 23/12/2026): ESIOS publica uno común con la península.
- Gasóleo de calefacción: la fuente oficial (Boletín Petrolero de la Comisión Europea, `energy.ec.europa.eu`) está bloqueada en el entorno.
