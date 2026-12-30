// Cálculos puros sobre la tarifa de último recurso (TUR) de gas natural. Sin acceso a red ni a archivos.

const cent = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

/** Un gigajulio son 277,78 kWh: €/GJ a €/kWh. */
export const eurGjAKwh = (eurGj) => eurGj * 0.0036;

/** Posición del tramo de la TUR para un consumo anual en kWh, o -1 si supera el último. */
export function tramoTur(kwhAnio, tramos) {
  if (!Number.isFinite(kwhAnio) || kwhAnio < 0) throw new RangeError('consumo no válido');
  return tramos.findIndex((t) => kwhAnio <= t.hastaKwh);
}

/** Primer día del trimestre siguiente a una fecha AAAA-MM-DD: cuándo toca la próxima revisión. */
export function siguienteTrimestre(fecha) {
  const [anio, mes] = fecha.split('-').map(Number);
  const m = Math.floor((mes - 1) / 3) * 3 + 4;
  return m > 12 ? `${anio + 1}-01-01` : `${anio}-${String(m).padStart(2, '0')}-01`;
}

/** Coste de un año con los precios de una revisión, en euros. El IVA se aplica sobre todo lo demás. */
export function costeAnualTur(kwhAnio, i, revision, eurGj, iva) {
  const fijo = revision.fijoEurMes[i] * 12;
  const variable = (kwhAnio * revision.variableCtsKwh[i]) / 100;
  const hidrocarburos = kwhAnio * eurGjAKwh(eurGj);
  const base = fijo + variable + hidrocarburos;
  return { fijo: cent(fijo), variable: cent(variable), hidrocarburos: cent(hidrocarburos), iva: cent((base * iva) / 100), total: cent(base * (1 + iva / 100)) };
}

/** Variación en % de un precio respecto a otro. */
export const variacionPct = (antes, despues) => (despues / antes - 1) * 100;

/**
 * Lo aplazado que se paga al dejar la TUR, con IVA. Cada trimestre tiene su deuda por kWh:
 * kwh y ctsKwh son listas en el mismo orden.
 */
export function deudaSalida(kwh, ctsKwh, iva) {
  if (kwh.length !== ctsKwh.length || kwh.some((v) => !Number.isFinite(v) || v < 0)) throw new RangeError('consumo no válido');
  const base = kwh.reduce((s, v, i) => s + (v * ctsKwh[i]) / 100, 0);
  return cent(base * (1 + iva / 100));
}
