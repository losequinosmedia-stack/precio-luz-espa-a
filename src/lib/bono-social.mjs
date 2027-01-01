// Cálculos puros del bono social eléctrico (Real Decreto 897/2017, artículos 3 y 6). Sin acceso a red ni a archivos.

/** Descuentos en vigor en una fecha AAAA-MM-DD: los extraordinarios mientras duren; después, los ordinarios. */
export function descuentoVigente(descuentos, fecha) {
  const e = descuentos.extraordinario;
  return e.desde <= fecha && fecha <= e.hasta ? { ...e, tipo: 'extraordinario' } : { ...descuentos.ordinario, tipo: 'ordinario' };
}

/**
 * Límite de renta anual del hogar para ser consumidor vulnerable y vulnerable severo, en euros.
 * adultos incluye al titular; circunstancia = alguna de las del artículo 3.3.
 */
export function limitesRenta({ adultos, menores, circunstancia = false }, iprem, m) {
  if (!Number.isInteger(adultos) || adultos < 1 || !Number.isInteger(menores) || menores < 0) {
    throw new RangeError('número de personas no válido');
  }
  const veces = m.base + m.adultoAdicional * (adultos - 1) + m.menor * menores + (circunstancia ? m.circunstancia : 0);
  const vulnerable = Math.round(veces * iprem * 100) / 100;
  return { veces: Math.round(veces * 100) / 100, vulnerable, severo: Math.round(vulnerable * m.severo * 100) / 100 };
}

/**
 * Categoría del hogar según su renta anual: 'severo', 'vulnerable' o null si no cumple.
 * familiaNumerosa, pensionistaMinima e imv dan derecho sin mirar la renta; para ser severo sí se mira.
 */
export function categoria(hogar, renta, iprem, m) {
  if (!(renta >= 0)) throw new RangeError('renta no válida');
  const { familiaNumerosa = false, pensionistaMinima = false, imv = false } = hogar;
  const l = limitesRenta(hogar, iprem, m);
  const esSevero = renta <= l.severo
    || (familiaNumerosa && renta <= m.severoFamiliaNumerosa * iprem)
    || (pensionistaMinima && renta <= m.severoPensionista * iprem);
  if (esSevero) return 'severo';
  return renta <= l.vulnerable || familiaNumerosa || pensionistaMinima || imv ? 'vulnerable' : null;
}
