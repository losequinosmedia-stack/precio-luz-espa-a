// Cálculos puros del IVA de la luz. Sin acceso a red ni a archivos.

const cent = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

/** Tramo en vigor en una fecha AAAA-MM-DD (hasta null = sigue vigente), o null si no hay ninguno. */
export function tramoVigente(tramos, fecha) {
  return tramos.find((t) => t.desde <= fecha && (t.hasta === null || fecha <= t.hasta)) ?? null;
}

/** Separa el IVA de un total que ya lo lleva y calcula el total que saldría con otro tipo, en euros. */
export function desglosarIva(total, tipo, otroTipo) {
  if (![total, tipo, otroTipo].every((v) => Number.isFinite(v) && v >= 0)) throw new RangeError('valores fuera de rango');
  const base = total / (1 + tipo / 100);
  const conOtro = base * (1 + otroTipo / 100);
  return { base: cent(base), iva: cent(total - base), conOtro: cent(conOtro), diferencia: cent(total - conOtro) };
}
