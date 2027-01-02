// Fines de semana y festivos en la tarifa 2.0TD. Puro: sin red ni archivos.
import { esLaborable } from './factura.mjs';
import { mediaDiaria, horaLocal } from './precios.mjs';
import { sumarDias } from './fechas.mjs';

/** Los n próximos días con valle las 24 horas, contando desde la fecha dada (incluida). */
export function proximosLibres(fecha, cal, n) {
  const salida = [];
  for (let f = fecha; salida.length < n; f = sumarDias(f, 1)) if (!esLaborable(f, cal)) salida.push(f);
  return salida;
}

/** Día de la semana de una fecha AAAA-MM-DD: 0 = lunes, 6 = domingo. */
export function diaSemana(fecha) {
  return (new Date(`${fecha}T12:00:00Z`).getUTCDay() + 6) % 7;
}

/** Media del PVPC (€/kWh) de unos días, solo con las horas entre desde (incluida) y hasta (sin incluir). null si no hay. */
export function mediaFranja(dias, desde = 0, hasta = 24) {
  const horas = dias.flatMap((d) => d.horas.filter((h) => Number(horaLocal(h.inicio)) >= desde && Number(horaLocal(h.inicio)) < hasta));
  return horas.length ? mediaDiaria(horas) : null;
}
