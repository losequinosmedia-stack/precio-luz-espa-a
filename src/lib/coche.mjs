// Cálculos puros de la recarga de un coche eléctrico en casa. Sin acceso a red ni a archivos.
import { extremosInicio } from './precios.mjs';

/** kWh que salen del enchufe para meter kwhBateria en la batería, con un % de pérdidas sobre lo consumido. */
export function kwhEnchufe(kwhBateria, perdidasPct) {
  if (!(kwhBateria > 0) || !(perdidasPct >= 0 && perdidasPct < 100)) throw new RangeError('valores fuera de rango');
  return kwhBateria / (1 - perdidasPct / 100);
}

/**
 * Mejor y peor hora para empezar una carga seguida, con los precios €/kWh de cada hora.
 * Devuelve { kwh, horas, mejor, peor }; mejor y peor son null si la carga no cabe en la lista.
 */
export function planCarga(precios, { kwhBateria, perdidasPct, kw }) {
  if (!(kw > 0)) throw new RangeError('potencia fuera de rango');
  const kwh = kwhEnchufe(kwhBateria, perdidasPct);
  const horas = kwh / kw;
  return { kwh, horas, ...extremosInicio(precios, kw * 1000, horas) };
}
