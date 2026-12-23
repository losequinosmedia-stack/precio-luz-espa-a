// Cálculos puros de la factura de la luz con peaje 2.0 TD. Sin acceso a red ni a archivos.

const cent = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
export const PERIODOS = ['punta', 'llano', 'valle'];

/** Periodo del término de energía ('punta', 'llano' o 'valle') de una hora "HH" en una fecha AAAA-MM-DD. */
export function periodoEnergia(fecha, hora, cal) {
  const diaSemana = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  if (diaSemana === 0 || diaSemana === 6 || cal.festivos.includes(fecha)) return 'valle';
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
