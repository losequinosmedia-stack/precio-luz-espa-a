// Cálculos puros del consumo de aparatos a partir de su etiqueta energética. Sin acceso a red ni a archivos.
// Los consumos de referencia son los de los reglamentos europeos de src/data/etiqueta-energetica.json.

const positivo = (...v) => { if (v.some((x) => !(Number.isFinite(x) && x > 0))) throw new RangeError('valores fuera de rango'); };
const redondeo = (v, d) => Math.round((v + Number.EPSILON) * 10 ** d) / 10 ** d;

/** kWh que gasta un aire acondicionado para dar kwTermicos durante horas, con su rendimiento estacional (SEER o SCOP). */
export function kwhClima(kwTermicos, rendimiento, horas) {
  positivo(kwTermicos, rendimiento);
  if (!(horas >= 0)) throw new RangeError('horas fuera de rango');
  return (kwTermicos * horas) / rendimiento;
}

/** kWh por ciclo de referencia de una lavadora de kg kilos (programa eco 40-60). */
export function refLavadora(kg) {
  positivo(kg);
  return redondeo(-0.0025 * kg ** 2 + 0.0846 * kg + 0.392, 3);
}

/** kWh por ciclo de referencia de un lavavajillas de n cubiertos (programa eco); estrecho = hasta 50 cm de ancho. */
export function refLavavajillas(cubiertos, estrecho = false) {
  positivo(cubiertos);
  return redondeo(cubiertos >= 10 && !estrecho ? 0.025 * cubiertos + 1.35 : 0.09 * cubiertos + 0.45, 3);
}

/** kWh por ciclo de referencia de una secadora de kg kilos, salvo las de ventilación (programa eco). */
export function refSecadora(kg) {
  positivo(kg);
  return redondeo(0.46 * kg ** 0.63, 2);
}

/** kWh por ciclo de referencia de un horno eléctrico de litros de volumen. */
export function refHorno(litros) {
  positivo(litros);
  return redondeo(0.0042 * litros + 0.55, 2);
}

/** Consumo máximo por ciclo (kWh) de una clase, a partir del consumo de referencia y el índice límite de esa clase. */
export function maxClase(referencia, indice) {
  positivo(referencia, indice);
  return (referencia * indice) / 100;
}

/**
 * kWh por uso y al año de un aparato.
 * modo: 'anio' (valor = kWh al año), 'cien' (kWh por 100 ciclos), 'ciclo' (kWh por ciclo) o 'vatios' (W).
 * uso: usos por semana en 'cien' y 'ciclo'; horas al día en 'vatios'; no cuenta en 'anio'.
 * porUso es por ciclo o, en 'vatios', por día; null en 'anio'.
 */
export function consumoAparato(modo, valor, uso = 0) {
  if (!(valor >= 0) || !(uso >= 0)) throw new RangeError('valores fuera de rango');
  switch (modo) {
    case 'anio': return { porUso: null, anio: valor };
    case 'cien': return { porUso: valor / 100, anio: (valor / 100) * uso * (365 / 7) };
    case 'ciclo': return { porUso: valor, anio: valor * uso * (365 / 7) };
    case 'vatios': return { porUso: (valor / 1000) * uso, anio: (valor / 1000) * uso * 365 };
    default: throw new RangeError(`modo no válido: ${modo}`);
  }
}

/** kWh que gasta un deshumidificador por cada litro de agua que recoge, con sus vatios y los litros en 24 horas. */
export function kwhPorLitro(vatios, litrosDia) {
  positivo(vatios, litrosDia);
  return ((vatios / 1000) * 24) / litrosDia;
}
