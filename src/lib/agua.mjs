// Cálculos puros del agua caliente con un termo eléctrico. Sin red ni archivos.

const KWH_LITRO_GRADO = 4.1868 / 3600; // calentar 1 litro de agua 1 °C

/** kWh para calentar litros de agua de tFria a tCaliente (°C). Si ya llega caliente, 0. */
export function kwhAgua(litros, tFria, tCaliente) {
  if (!(litros >= 0) || !Number.isFinite(tFria) || !Number.isFinite(tCaliente)) throw new RangeError('valores fuera de rango');
  return litros * Math.max(0, tCaliente - tFria) * KWH_LITRO_GRADO;
}

/**
 * Pérdida diaria (kWh) de un termo que cumple justo la eficiencia mínima de su perfil de carga.
 * Sale de despejar Qelec en la fórmula del Reglamento (UE) 814/2013: η = Qref / (CC·Qelec − k·CC·(Qelec − Qref)).
 */
export function perdidaMaxima({ qrefKwh, eficienciaMinPct, k, cc }) {
  const qelec = (qrefKwh * (100 / (eficienciaMinPct * cc) - k)) / (1 - k);
  return qelec - qrefKwh;
}

/** kWh al día de un termo en cada mes (enero a diciembre), según la temperatura del agua fría de ese mes. */
export function kwhTermoMeses({ personas, litrosPersona, tCaliente, perdida, aguaFria }) {
  if (!(personas > 0) || !(litrosPersona >= 0) || !(perdida >= 0) || aguaFria.length !== 12) throw new RangeError('valores fuera de rango');
  return aguaFria.map((t) => kwhAgua(personas * litrosPersona, t, tCaliente) + perdida);
}

/** kWh al año a partir de los kWh al día de cada mes (año de 365 días). */
export function kwhAnio(porMes) {
  return porMes.reduce((s, v, i) => s + v * [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i], 0);
}
