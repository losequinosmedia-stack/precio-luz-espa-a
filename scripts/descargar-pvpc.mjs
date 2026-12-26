// Descarga el PVPC de hoy y de mañana desde la API pública de Red Eléctrica (REData)
// y lo guarda en src/data/pvpc/AAAA-MM-DD.json con fuente, enlace y fecha de revisión.
// Si la API falla, no toca los archivos existentes: el sitio muestra el último dato con su fecha.

import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { fechaMadrid, sumarDias } from '../src/lib/fechas.mjs';

const CARPETA = new URL('../src/data/pvpc/', import.meta.url);
const BASE = 'https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real';

function urlDia(fecha) {
  const q = new URLSearchParams({
    start_date: `${fecha}T00:00`,
    end_date: `${fecha}T23:59`,
    time_trunc: 'hour',
  });
  return `${BASE}?${q}`;
}

async function descargarDia(fecha) {
  const url = urlDia(fecha);
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`REE respondió ${r.status} para ${fecha}`);
  const json = await r.json();
  const pvpc = json.included?.find((x) => x.type === 'PVPC' || x.id === '1001');
  if (!pvpc) return null; // todavía no publicado
  const horas = pvpc.attributes.values
    .filter((v) => v.datetime.startsWith(fecha))
    .map((v) => ({ inicio: v.datetime, eurMWh: v.value }));
  if (horas.length < 23) return null;
  return {
    fuente: 'Red Eléctrica de España, REData (término de facturación de energía activa del PVPC 2.0TD, península)',
    url,
    revisado: new Date().toISOString(),
    actualizadoPorREE: pvpc.attributes['last-update'] ?? null,
    fecha,
    unidad: '€/MWh',
    horas,
  };
}

async function main() {
  await mkdir(CARPETA, { recursive: true });
  const hoy = fechaMadrid();
  // Uso: node scripts/descargar-pvpc.mjs [díasAtrás]  (por defecto, solo hoy y mañana)
  const atras = Math.max(0, Math.min(60, Number(process.argv[2]) || 0));
  const dias = [];
  for (let i = atras; i >= -1; i--) dias.push(sumarDias(hoy, -i));
  let guardados = 0;
  for (const fecha of dias) {
    try {
      const datos = await descargarDia(fecha);
      if (!datos) {
        console.log(`${fecha}: REE todavía no publicó el PVPC`);
        continue;
      }
      const destino = new URL(`${fecha}.json`, CARPETA);
      const previo = await readFile(destino, 'utf8').then(JSON.parse).catch(() => null);
      if (previo && JSON.stringify(previo.horas) === JSON.stringify(datos.horas)) {
        console.log(`${fecha}: sin cambios`);
        continue;
      }
      await writeFile(destino, JSON.stringify(datos, null, 2) + '\n');
      guardados++;
      console.log(`${fecha}: guardadas ${datos.horas.length} horas`);
    } catch (e) {
      console.warn(`${fecha}: no se pudo descargar (${e.message}). Se conservan los datos anteriores.`);
    }
  }
  console.log(`Listo: ${guardados} archivo(s) nuevo(s) o actualizado(s).`);
}

main();
