// Cálculos puros de la factura de la luz con peaje 2.0 TD. Sin acceso a red ni a archivos.

const cent = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
export const PERIODOS = ['punta', 'llano', 'valle'];

/** true si la fecha AAAA-MM-DD es de lunes a viernes y no es festivo nacional de fecha fija. */
export function esLaborable(fecha, cal) {
  const diaSemana = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  return diaSemana !== 0 && diaSemana !== 6 && !cal.festivos.includes(fecha);
}

/** Periodo del término de energía ('punta', 'llano' o 'valle') de una hora "HH" en una fecha AAAA-MM-DD. */
export function periodoEnergia(fecha, hora, cal) {
  if (!esLaborable(fecha, cal)) return 'valle';
  const p = PERIODOS.find((x) => cal.horas[x].includes(Number(hora)));
  if (!p) throw new RangeError(`hora no válida: ${hora}`);
  return p;
}

/** Precio medio del PVPC en cada periodo (€/kWh), con el mismo peso para todas las horas de los días dados. */
export function mediasPorPeriodo(dias, cal) {
  const acum = Object.fromEntries(PERIODOS.map((p) => [p, { suma: 0, n: 0 }]));
  for (const d of dias) {
    for (const h of d.horas) {
      const a = acum[periodoEnergia(d.fecha, h.inicio.slice(11, 13), cal)];
      a.suma += h.eurMWh;
      a.n += 1;
    }
  }
  return Object.fromEntries(PERIODOS.map((p) => {
    if (!acum[p].n) throw new Error(`sin horas de ${p}`);
    return [p, Math.round((acum[p].suma / acum[p].n) * 100) / 100000];
  }));
}

/** Término de potencia del PVPC en €/kW y día: peajes, cargos y, en punta, el margen de comercialización. */
export function potenciaPvpc(d) {
  return {
    punta: (d.peajePotencia.punta + d.cargoPotencia.punta + d.comercializacionPvpc.eurKwAnio) / d.diasAnio,
    valle: (d.peajePotencia.valle + d.cargoPotencia.valle) / d.diasAnio,
  };
}

/** Añade el impuesto eléctrico y el IVA a un importe de energía. */
export function conImpuestosLuz(eur, d, ivaTipo = d.iva.tipo) {
  return eur * (1 + d.impuestoElectrico.tipo / 100) * (1 + ivaTipo / 100);
}

/**
 * Factura completa, en euros.
 * uso: { dias, kw: {punta, valle}, kwh: {punta, llano, valle} }
 * precio: { potencia: {punta, valle} en €/kW y día, energia: {punta, llano, valle} en €/kWh, extrasMes: € al mes sin IVA }
 * El impuesto eléctrico se aplica sobre potencia, energía y financiación del bono social; el IVA, sobre todo.
 */
export function factura(uso, precio, d) {
  const numeros = [uso.dias, uso.kw.punta, uso.kw.valle, ...PERIODOS.flatMap((p) => [uso.kwh[p], precio.energia[p]]), precio.potencia.punta, precio.potencia.valle, precio.extrasMes ?? 0];
  if (numeros.some((v) => typeof v !== 'number' || !Number.isFinite(v) || v < 0) || uso.dias === 0) throw new RangeError('valores fuera de rango');
  const potencia = uso.dias * (uso.kw.punta * precio.potencia.punta + uso.kw.valle * precio.potencia.valle);
  const energia = PERIODOS.reduce((s, p) => s + uso.kwh[p] * precio.energia[p], 0);
  const kwh = PERIODOS.reduce((s, p) => s + uso.kwh[p], 0);
  const bonoSocial = (d.bonoSocial.eurAnio / d.diasAnio) * uso.dias;
  const electrico = Math.max((potencia + energia + bonoSocial) * (d.impuestoElectrico.tipo / 100), kwh * d.impuestoElectrico.minimoEurKwh);
  const contador = ((d.contador.eurMes * 12) / d.diasAnio) * uso.dias;
  const extras = (((precio.extrasMes ?? 0) * 12) / d.diasAnio) * uso.dias;
  const base = potencia + energia + bonoSocial + electrico + contador + extras;
  const iva = base * (d.iva.tipo / 100);
  return {
    potencia: cent(potencia), energia: cent(energia), bonoSocial: cent(bonoSocial), electrico: cent(electrico),
    contador: cent(contador), extras: cent(extras), iva: cent(iva), total: cent(base + iva),
    mediaKwh: kwh > 0 ? energia / kwh : null,
  };
}

/** Reparto porcentual del total de una factura: energía, potencia, impuestos y otros (bono social, contador y extras). */
export function repartoFactura(f) {
  if (!(f.total > 0)) return { energia: 0, potencia: 0, impuestos: 0, otros: 0 };
  const de = (v) => (v / f.total) * 100;
  return { energia: de(f.energia), potencia: de(f.potencia), impuestos: de(f.electrico + f.iva), otros: de(f.bonoSocial + f.contador + f.extras) };
}

/**
 * Ahorro en euros, sobre la misma factura, de tres cambios: bajar 1 kW la potencia (sin pasar de cero),
 * mover a valle el 25 % del consumo en punta y gastar un 10 % menos en todos los periodos.
 * Puede ser negativo si el valle sale más caro que la punta.
 */
export function ahorros(uso, precio, d) {
  const total = (u) => factura({ ...uso, ...u }, precio, d).total;
  const base = total({});
  const { punta, llano, valle } = uso.kwh;
  return {
    potencia: cent(base - total({ kw: { punta: Math.max(0, uso.kw.punta - 1), valle: Math.max(0, uso.kw.valle - 1) } })),
    mover: cent(base - total({ kwh: { punta: punta * 0.75, llano, valle: valle + punta * 0.25 } })),
    gastar: cent(base - total({ kwh: { punta: punta * 0.9, llano: llano * 0.9, valle: valle * 0.9 } })),
  };
}

/**
 * Diferencia de un año al pasar de unos peajes y cargos a otros con el mismo uso, en euros.
 * uso: { kw: {punta, valle}, kwhMes: {punta, llano, valle} }
 * antes y despues: { peajes, cargos }, cada uno con potencia {punta, valle} en €/kW año y energia {punta, llano, valle} en €/kWh.
 * Negativo = se paga menos. total lleva impuesto eléctrico e IVA; peajes y cargos van sin impuestos.
 */
export function cambioRegulado(uso, antes, despues, d) {
  const usos = [uso.kw.punta, uso.kw.valle, ...PERIODOS.map((p) => uso.kwhMes[p])];
  if (usos.some((v) => typeof v !== 'number' || !Number.isFinite(v) || v < 0)) throw new RangeError('valores fuera de rango');
  const coste = (x) => ['punta', 'valle'].reduce((s, p) => s + uso.kw[p] * x.potencia[p], 0) + PERIODOS.reduce((s, p) => s + 12 * uso.kwhMes[p] * x.energia[p], 0);
  const peajes = coste(despues.peajes) - coste(antes.peajes);
  const cargos = coste(despues.cargos) - coste(antes.cargos);
  return { peajes: cent(peajes), cargos: cent(cargos), total: cent(conImpuestosLuz(peajes + cargos, d)) };
}
