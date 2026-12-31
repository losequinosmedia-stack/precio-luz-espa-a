// Agrupación del PVPC por meses naturales. Puro: sin acceso a red ni a archivos.
import { mediaDiaria, horaLocal, aKwh } from './precios.mjs';

/** Número de días de un mes AAAA-MM. */
export function diasDelMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** "2026-12" -> "diciembre de 2026" */
export function nombreMes(mes) {
  return new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${mes}-15T12:00:00Z`));
}

/** Media de cada día y sus horas más barata y más cara, en €/kWh. En un empate gana la primera hora. */
export function resumenDiario(d) {
  const extremo = (mejor) => d.horas.reduce((a, h) => (mejor(h.eurMWh, a.eurMWh) ? h : a));
  const punto = (h) => ({ fecha: d.fecha, hora: horaLocal(h.inicio), eurKwh: aKwh(h.eurMWh) });
  return { fecha: d.fecha, media: mediaDiaria(d.horas), min: punto(extremo((a, b) => a < b)), max: punto(extremo((a, b) => a > b)) };
}

/**
 * Agrupa los días (ordenados, con sus horas crudas) por mes natural.
 * media: todas las horas pesan lo mismo. completo: están todos los días del mes.
 * Devuelve [{ mes, total, completo, dias, resumen, media, diaBarato, diaCaro, horaBarata, horaCara }] del más antiguo al más reciente.
 */
export function agruparMeses(dias) {
  const grupos = new Map();
  for (const d of dias) {
    const mes = d.fecha.slice(0, 7);
    if (!grupos.has(mes)) grupos.set(mes, []);
    grupos.get(mes).push(d);
  }
  return [...grupos].sort(([a], [b]) => a.localeCompare(b)).map(([mes, ds]) => {
    const resumen = ds.map(resumenDiario);
    const total = diasDelMes(mes);
    return {
      mes, total, completo: ds.length === total, dias: ds, resumen,
      media: mediaDiaria(ds.flatMap((d) => d.horas)),
      diaBarato: resumen.reduce((a, r) => (r.media < a.media ? r : a)),
      diaCaro: resumen.reduce((a, r) => (r.media > a.media ? r : a)),
      horaBarata: resumen.map((r) => r.min).reduce((a, h) => (h.eurKwh < a.eurKwh ? h : a)),
      horaCara: resumen.map((r) => r.max).reduce((a, h) => (h.eurKwh > a.eurKwh ? h : a)),
    };
  });
}
