// Cálculos puros sobre el contrato de luz. Sin acceso a red ni a archivos.

/**
 * Tope orientativo, en euros sin impuestos, de lo que pueden cobrar por dejar un contrato a precio fijo:
 * un porcentaje de la energía que queda por suministrar, valorada al precio del contrato.
 * Reparte el consumo anual por igual entre los doce meses.
 */
export function topePenalizacion(kwhAnio, eurKwh, mesesRestantes, pct) {
  if (![kwhAnio, eurKwh, mesesRestantes, pct].every((v) => Number.isFinite(v) && v >= 0) || mesesRestantes > 12) {
    throw new RangeError('valores fuera de rango');
  }
  return Math.round(((kwhAnio * mesesRestantes) / 12) * eurKwh * pct + Number.EPSILON) / 100;
}
