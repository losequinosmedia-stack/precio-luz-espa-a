// Cálculos puros sobre el precio regulado de la bombona de butano. Sin acceso a red ni a archivos.

const cent = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

/** Precio de la bombona antes de impuestos, en euros, a partir de céntimos de euro por kg. */
export function sinImpuestos(ctsKg, kg) {
  if (!(ctsKg > 0) || !(kg > 0)) throw new RangeError('precio y peso deben ser positivos');
  return cent((ctsKg * kg) / 100);
}

/**
 * Precio final de la bombona: el impuesto sobre hidrocarburos (€/tonelada) se suma al precio
 * y el IVA (%) se aplica sobre los dos. Redondea solo al final.
 */
export function conImpuestos(ctsKg, kg, eurTonelada, iva) {
  if (!(ctsKg > 0) || !(kg > 0) || eurTonelada < 0 || iva < 0) throw new RangeError('valores fuera de rango');
  const base = (ctsKg * kg) / 100 + (eurTonelada * kg) / 1000;
  return cent(base * (1 + iva / 100));
}

/** Precio en vigor en una fecha AAAA-MM-DD (lista ordenada por "desde"), o null. */
export function precioVigente(precios, fecha) {
  return precios.filter((p) => p.desde <= fecha).at(-1) ?? null;
}

/** Tipos posibles del impuesto sobre hidrocarburos en una fecha: los del tramo temporal o el general. */
export function impuestoVigente(hidrocarburos, fecha) {
  return hidrocarburos.tramos.find((t) => t.desde <= fecha && fecha <= t.hasta) ?? hidrocarburos.general;
}

/** Tercer martes de un mes (mes de 1 a 12), en AAAA-MM-DD. */
export function tercerMartes(anio, mes) {
  const primero = new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay();
  const dia = 1 + ((2 - primero + 7) % 7) + 14;
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** Siguiente revisión bimestral después de la que entró en vigor en "desde". */
export function siguienteRevision(desde) {
  const [anio, mes] = desde.split('-').map(Number);
  return mes + 2 > 12 ? tercerMartes(anio + 1, mes + 2 - 12) : tercerMartes(anio, mes + 2);
}
