// Cálculos puros sobre calefacción: consumo de un aparato eléctrico y coste del calor según la fuente. Sin red ni archivos.

const KJ_POR_KCAL = 4.1868;

/** kWh de energía por kg de combustible, a partir de su poder calorífico en kcal/kg. */
export function kwhPorKg(kcalKg) {
  if (!(kcalKg > 0)) throw new RangeError('poder calorífico no válido');
  return (kcalKg * KJ_POR_KCAL) / 3600;
}

/** kWh que gasta un calefactor de vatios durante horas, encendido solo una parte del tiempo (0 a 100 %). */
export function kwhCalefactor(vatios, horas, encendidoPct = 100) {
  if (!(vatios > 0) || !(horas >= 0) || !(encendidoPct >= 0 && encendidoPct <= 100)) throw new RangeError('valores fuera de rango');
  return (vatios / 1000) * horas * (encendidoPct / 100);
}

/** Coste de 1 kWh de calor: precio del kWh de energía entre lo que rinde el aparato (1 = 100 %, 4 = SCOP de 4). */
export function costeCalor(eurKwh, rendimiento) {
  if (!(eurKwh >= 0) || !(rendimiento > 0)) throw new RangeError('valores fuera de rango');
  return eurKwh / rendimiento;
}
