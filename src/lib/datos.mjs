// Lectura de los JSON del PVPC en tiempo de build (Astro).
import { sumarDias } from './fechas.mjs';
const archivos = import.meta.glob('../data/pvpc/*.json', { eager: true });

/** Todos los días disponibles, del más antiguo al más reciente. */
export function diasPvpc() {
  return Object.values(archivos)
    .map((m) => m.default ?? m)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** El día pedido, o null. */
export function diaPvpc(fecha) {
  return diasPvpc().find((d) => d.fecha === fecha) ?? null;
}

/**
 * Día que se muestra como "hoy" en la fecha dada (AAAA-MM-DD, hora peninsular):
 * el de esa fecha o, si REE aún no lo publicó, el último anterior disponible.
 * Devuelve también el siguiente y el anterior, si existen.
 */
export function diaReferencia(hoy) {
  const dias = diasPvpc();
  const dia = dias.filter((d) => d.fecha <= hoy).at(-1) ?? dias.at(-1);
  if (!dia) throw new Error('No hay datos del PVPC en src/data/pvpc');
  const idx = dias.indexOf(dia);
  const siguiente = dias[idx + 1]?.fecha === sumarDias(dia.fecha, 1) ? dias[idx + 1] : null;
  const anterior = dias[idx - 1]?.fecha === sumarDias(dia.fecha, -1) ? dias[idx - 1] : null;
  return { dias, dia, esHoy: dia.fecha === hoy, manana: siguiente, anterior };
}
