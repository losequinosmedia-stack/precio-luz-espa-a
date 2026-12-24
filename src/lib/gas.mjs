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

/** Lo aplazado que se paga al dejar la TUR, con IVA y sin el coste financiero. */
export function deudaSalida(kwh, deudaCtsKwh, iva) {
  if (!Number.isFinite(kwh) || kwh < 0) throw new RangeError('consumo no válido');
  return cent(((kwh * deudaCtsKwh) / 100) * (1 + iva / 100));
}
