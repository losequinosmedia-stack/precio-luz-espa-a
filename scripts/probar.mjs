// Corre antes del build. Prueba los cálculos y revisa que cada dato tenga fuente, enlace y fecha.
// Si algo falla, el build se detiene.

import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  aKwh, horaLocal, franjaTexto, prepararHoras, resumenDia, horasMasBaratas, costeUso, formatoKwh, mejorBloque, costeDesde, extremosInicio, mediaDiaria, mediaPorHora, tramosBaratos, vecesBarata,
} from '../src/lib/precios.mjs';
import { sinImpuestos, conImpuestos, precioVigente, impuestoVigente, siguienteRevision } from '../src/lib/butano.mjs';
import { descuentoVigente, limitesRenta, categoria } from '../src/lib/bono-social.mjs';
import { periodoEnergia, mediasPorPeriodo, potenciaPvpc, conImpuestosLuz, factura, esLaborable, repartoFactura, ahorros, cambioRegulado } from '../src/lib/factura.mjs';
import { datosLuz } from '../src/lib/luz.mjs';
import { kwhEnchufe, planCarga } from '../src/lib/coche.mjs';
import { eurGjAKwh, tramoTur, siguienteTrimestre, costeAnualTur, deudaSalida, variacionPct } from '../src/lib/gas.mjs';
import { kwhClima, refLavadora, refLavavajillas, refSecadora, refHorno, maxClase, consumoAparato, kwhPorLitro } from '../src/lib/aparatos.mjs';
import { kwhPorKg, kwhCalefactor, costeCalor } from '../src/lib/calor.mjs';
import { kwhAgua, perdidaMaxima, kwhTermoMeses, kwhAnio } from '../src/lib/agua.mjs';
import { proximosLibres, diaSemana, mediaFranja } from '../src/lib/findes.mjs';
import { topePenalizacion } from '../src/lib/contrato.mjs';
import { tramoVigente, desglosarIva } from '../src/lib/impuestos.mjs';
import { costeAnualPotencia, costeCambioPotencia } from '../src/lib/potencia.mjs';
import { sumarDias, fechaLarga } from '../src/lib/fechas.mjs';
import { diasDelMes, nombreMes, agruparMeses } from '../src/lib/meses.mjs';

let fallos = 0;
function prueba(nombre, fn) {
  try { fn(); console.log(`ok   ${nombre}`); }
  catch (e) { fallos++; console.error(`FALLA ${nombre}\n     ${e.message}`); }
}

// Día sintético de 24 horas: 100, 110, ..., 330 €/MWh
const horas24 = Array.from({ length: 24 }, (_, i) => ({
  inicio: `2026-12-19T${String(i).padStart(2, '0')}:00:00.000+01:00`,
  eurMWh: 100 + i * 10,
}));

prueba('aKwh convierte €/MWh a €/kWh', () => {
  assert.equal(aKwh(161.16), 0.16116);
  assert.equal(aKwh(0), 0);
  assert.throws(() => aKwh('12'));
});
prueba('horaLocal lee la hora del ISO', () => assert.equal(horaLocal('2026-12-19T07:00:00.000+01:00'), '07'));
prueba('franjaTexto cruza la medianoche', () => {
  assert.equal(franjaTexto('23'), '23:00 a 00:00');
  assert.equal(franjaTexto('09'), '09:00 a 10:00');
});
prueba('prepararHoras reparte tercios', () => {
  const f = prepararHoras(horas24);
  assert.equal(f.filter((x) => x.nivel === 'barata').length, 8);
  assert.equal(f.filter((x) => x.nivel === 'cara').length, 8);
  assert.equal(f[0].nivel, 'barata');
  assert.equal(f[23].nivel, 'cara');
});
prueba('prepararHoras acepta días de 23 y 25 horas y rechaza otros', () => {
  assert.equal(prepararHoras(horas24.slice(0, 23)).length, 23);
  assert.equal(prepararHoras([...horas24, horas24[0]]).length, 25);
  assert.throws(() => prepararHoras(horas24.slice(0, 10)));
});
prueba('resumenDia calcula media, mínimo y máximo', () => {
  const r = resumenDia(prepararHoras(horas24));
  assert.equal(r.media, 0.215);
  assert.equal(r.min.hora, '00');
  assert.equal(r.max.hora, '23');
});
prueba('horasMasBaratas ordena de menor a mayor', () => {
  assert.deepEqual(horasMasBaratas(prepararHoras(horas24), 3).map((f) => f.hora), ['00', '01', '02']);
});
prueba('costeUso: 2000 W durante 1,5 h a 0,15 €/kWh = 0,45 €', () => {
  assert.equal(costeUso(2000, 1.5, 0.15), 0.45);
  assert.throws(() => costeUso(-1, 1, 1));
});
prueba('mejorBloque encuentra las horas seguidas más baratas', () => {
  const f = prepararHoras(horas24.map((h, i) => ({ ...h, eurMWh: [5, 6, 7].includes(i) ? 10 : 200 })));
  assert.deepEqual(mejorBloque(f, 3), { desde: '05', hasta: '08', media: 0.01 });
  assert.equal(mejorBloque(f, 1).desde, '05');
  assert.throws(() => mejorBloque(f, 0));
});
prueba('costeDesde suma horas enteras y fracciones', () => {
  const p = [0.1, 0.2, 0.3];
  assert.equal(costeDesde(p, 0, 1000, 2), 0.3);
  assert.equal(costeDesde(p, 1, 2000, 1.5), 0.7);
  assert.equal(costeDesde(p, 2, 1000, 2), null);
  assert.throws(() => costeDesde(p, 0, 0, 1));
});
prueba('extremosInicio encuentra el inicio más barato y el más caro', () => {
  const r = extremosInicio([0.3, 0.1, 0.1, 0.4], 1000, 2);
  assert.deepEqual(r.mejor, { inicio: 1, coste: 0.2 });
  assert.deepEqual(r.peor, { inicio: 2, coste: 0.5 });
});
prueba('mediaDiaria en €/kWh', () => assert.equal(mediaDiaria([{ eurMWh: 100 }, { eurMWh: 200 }]), 0.15));
prueba('mediaPorHora promedia cada hora entre días', () => {
  const d1 = { horas: horas24 };
  const d2 = { horas: horas24.map((h) => ({ ...h, eurMWh: h.eurMWh + 100 })) };
  const r = mediaPorHora([d1, d2]);
  assert.equal(r.length, 24);
  assert.deepEqual(r[0], { hora: '00', media: 0.15, n: 2 });
  assert.equal(r[23].media, 0.38);
  const corto = mediaPorHora([{ horas: horas24.slice(0, 23) }, d1]);
  assert.equal(corto[23].n, 1);
});
prueba('formatoKwh usa coma decimal y 4 decimales', () => assert.equal(formatoKwh(0.16116), '0,1612'));
prueba('sumarDias cruza fin de año', () => assert.equal(sumarDias('2026-12-31', 1), '2027-01-01'));
prueba('fechaLarga en español', () => assert.equal(fechaLarga('2026-12-19'), 'sábado, 19 de diciembre de 2026'));

// Butano. El BOE da 19,55 € para 127,7838 cts. €/kg con 15 €/t e IVA del 21 % (preámbulo del RDL 25/2026).
const leer = async (n) => JSON.parse(await readFile(new URL(`../src/data/${n}`, import.meta.url), 'utf8'));
const butano = await leer('butano.json');
const bono = await leer('bono-social.json');
prueba('conImpuestos reproduce los 19,55 € del BOE', () => {
  assert.equal(conImpuestos(127.7838, 12.5, 15, 21), 19.55);
  assert.equal(conImpuestos(127.7838, 12.5, 0, 21), 19.33);
  assert.equal(sinImpuestos(127.7838, 12.5), 15.97);
  assert.throws(() => conImpuestos(0, 12.5, 15, 21));
});
prueba('siguienteRevision: tercer martes, cada dos meses', () => {
  assert.equal(siguienteRevision('2026-11-17'), '2027-01-19');
  assert.equal(siguienteRevision('2026-09-15'), '2026-11-17');
});
prueba('butano.json: fechas en orden y cada una es la revisión que toca', () => {
  butano.precios.forEach((p, i) => {
    assert.ok(p.ctsKg > 50 && p.ctsKg < 300 && /^https:\/\/www\.boe\.es\//.test(p.url), p.desde);
    if (i) assert.equal(siguienteRevision(butano.precios[i - 1].desde), p.desde);
  });
});
prueba('butano: precio e impuesto en vigor según la fecha', () => {
  assert.equal(precioVigente(butano.precios, '2026-11-16').desde, '2026-09-15');
  assert.equal(precioVigente(butano.precios, '2026-11-17').desde, '2026-11-17');
  assert.equal(precioVigente(butano.precios, '2020-01-01'), null);
  assert.deepEqual(impuestoVigente(butano.hidrocarburos, '2027-01-10').eurTonelada, [0]);
  assert.deepEqual(impuestoVigente(butano.hidrocarburos, '2027-02-01').eurTonelada, [15]);
});

// Bono social. Los límites de renta son los ejemplos que publica el MITECO en sus preguntas frecuentes.
const limites = (h) => { const l = limitesRenta(h, bono.iprem14.eurAnuales, bono.multiplicadores); return [l.vulnerable, l.severo]; };
prueba('limitesRenta coincide con los ejemplos del MITECO', () => {
  assert.deepEqual(limites({ adultos: 1, menores: 0 }), [12600, 6300]);
  assert.deepEqual(limites({ adultos: 2, menores: 1 }), [19320, 9660]);
  assert.deepEqual(limites({ adultos: 2, menores: 2 }), [23520, 11760]);
  assert.deepEqual(limites({ adultos: 1, menores: 0, circunstancia: true }), [21000, 10500]);
  assert.deepEqual(limites({ adultos: 2, menores: 1, circunstancia: true }), [27720, 13860]);
  assert.deepEqual(limites({ adultos: 2, menores: 2, circunstancia: true }), [31920, 15960]);
  assert.throws(() => limites({ adultos: 0, menores: 1 }));
});
prueba('categoria del bono social', () => {
  const c = (h, renta) => categoria({ adultos: 1, menores: 0, ...h }, renta, bono.iprem14.eurAnuales, bono.multiplicadores);
  assert.equal(c({}, 12600), 'vulnerable');
  assert.equal(c({}, 12601), null);
  assert.equal(c({}, 6300), 'severo');
  assert.equal(c({ familiaNumerosa: true }, 90000), 'vulnerable');
  assert.equal(c({ familiaNumerosa: true }, 16800), 'severo');
  assert.equal(c({ pensionistaMinima: true }, 8400), 'severo');
  assert.equal(c({ imv: true }, 20000), 'vulnerable');
});
prueba('descuentoVigente vuelve al ordinario al terminar la prórroga', () => {
  assert.equal(descuentoVigente(bono.descuentos, '2027-01-31').vulnerable, 42.5);
  assert.equal(descuentoVigente(bono.descuentos, '2027-02-01').vulnerable, 35);
});

// Factura 2.0 TD. Periodos cotejados con el peaje por hora que publica ESIOS (archivo 70) los días 5, 8 y 23/12/2026.
const luzBase = await leer('factura-luz.json');
const luz = datosLuz(luzBase, '2026-12-23'); // las pruebas de factura usan los precios de 2026
const cal = await leer('periodos-2td.json');
const casi = (a, b, margen = 1e-6) => assert.ok(Math.abs(a - b) < margen, `${a} no es ${b}`);
prueba('periodoEnergia: laborable, fin de semana y festivo nacional', () => {
  assert.equal(periodoEnergia('2026-12-23', '07', cal), 'valle');
  assert.equal(periodoEnergia('2026-12-23', '08', cal), 'llano');
  assert.equal(periodoEnergia('2026-12-23', '10', cal), 'punta');
  assert.equal(periodoEnergia('2026-12-23', '14', cal), 'llano');
  assert.equal(periodoEnergia('2026-12-23', '21', cal), 'punta');
  assert.equal(periodoEnergia('2026-12-23', '22', cal), 'llano');
  assert.equal(periodoEnergia('2026-12-05', '12', cal), 'valle');
  assert.equal(periodoEnergia('2026-12-08', '12', cal), 'valle');
  assert.equal(periodoEnergia('2026-12-07', '12', cal), 'punta');
  assert.equal(new Set(Object.values(cal.horas).flat()).size, 24);
});
prueba('mediasPorPeriodo separa las horas de cada periodo', () => {
  // Miércoles con 100 + 10·hora €/MWh. Punta y llano suman 124 horas de reloj entre 8: 255 €/MWh de media; valle, 135.
  // Se añaden 50 €/MWh a las 8, 9, 14 a 17, 22 y 23 h para distinguir el llano: 305.
  const llano = [8, 9, 14, 15, 16, 17, 22, 23];
  const horas = horas24.map((h, i) => ({ inicio: h.inicio.replace('2026-12-19', '2026-12-23'), eurMWh: h.eurMWh + (llano.includes(i) ? 50 : 0) }));
  assert.deepEqual(mediasPorPeriodo([{ fecha: '2026-12-23', horas }], cal), { punta: 0.255, llano: 0.305, valle: 0.135 });
});
prueba('potenciaPvpc suma peajes, cargos y comercialización', () => {
  const p = potenciaPvpc(luz);
  casi(p.punta * 365, 30.817413);
  casi(p.valle * 365, 0.725423);
});
prueba('factura: ejemplo hecho a mano', () => {
  // 30 días, 4 kW a 0,10 y 0,05 €/kW día = 18 €; 100+50+50 kWh a 0,20/0,15/0,10 = 32,50 €; bono social 0,740654 €.
  // Impuesto eléctrico: 51,240654 × 5,11269632 % = 2,619779. Contador 0,798904. Extras 5 €/mes = 4,931507.
  // Base 59,590844; IVA 12,514077; total 72,104922.
  const uso = { dias: 30, kw: { punta: 4, valle: 4 }, kwh: { punta: 100, llano: 50, valle: 50 } };
  const oferta = { potencia: { punta: 0.1, valle: 0.05 }, energia: { punta: 0.2, llano: 0.15, valle: 0.1 }, extrasMes: 5 };
  const f = factura(uso, oferta, luz);
  assert.deepEqual([f.potencia, f.energia, f.bonoSocial, f.electrico, f.contador, f.extras, f.iva, f.total], [18, 32.5, 0.74, 2.62, 0.8, 4.93, 12.51, 72.1]);
  casi(f.mediaKwh, 0.1625);
  assert.throws(() => factura({ ...uso, dias: 0 }, oferta, luz));
  assert.throws(() => factura({ ...uso, kwh: { ...uso.kwh, valle: NaN } }, oferta, luz));
});
prueba('factura sin consumo no divide entre cero', () => {
  const f = factura({ dias: 30, kw: { punta: 1, valle: 1 }, kwh: { punta: 0, llano: 0, valle: 0 } }, { potencia: { punta: 0.1, valle: 0.1 }, energia: { punta: 0.2, llano: 0.2, valle: 0.2 } }, luz);
  assert.equal(f.energia, 0);
  assert.equal(f.mediaKwh, null);
});
prueba('conImpuestosLuz con IVA y con IGIC cero', () => {
  casi(conImpuestosLuz(10, luz), 12.718636, 1e-5);
  casi(conImpuestosLuz(10, luz, 0), 10.51127, 1e-5);
});
prueba('planCarga: 9 kWh con un 10 % de pérdidas a 5 kW son 2 horas', () => {
  casi(kwhEnchufe(9, 10), 10);
  const p = planCarga([0.3, 0.1, 0.1, 0.4], { kwhBateria: 9, perdidasPct: 10, kw: 5 });
  assert.equal(p.horas, 2);
  assert.deepEqual(p.mejor, { inicio: 1, coste: 1 });
  assert.deepEqual(p.peor, { inicio: 2, coste: 2.5 });
  assert.equal(planCarga([0.1], { kwhBateria: 9, perdidasPct: 10, kw: 5 }).mejor, null);
  assert.throws(() => kwhEnchufe(9, 100));
});

prueba('esLaborable: jueves sí; Navidad y sábado no', () => {
  assert.equal(esLaborable('2026-12-24', cal), true);
  assert.equal(esLaborable('2026-12-25', cal), false);
  assert.equal(esLaborable('2026-12-26', cal), false);
});
prueba('repartoFactura suma 100 y ahorros coincide con la cuenta a mano', () => {
  // 1 kW menos: 30 días × 0,15 € = 4,50 €; con impuestos × 1,0511269632 × 1,21 = 5,72 €.
  // 25 % de 100 kWh de punta a valle: 25 × 0,10 = 2,50 € → 3,18 €. 10 % menos: 3,25 € → 4,13 €.
  const uso = { dias: 30, kw: { punta: 4, valle: 4 }, kwh: { punta: 100, llano: 50, valle: 50 } };
  const precio = { potencia: { punta: 0.1, valle: 0.05 }, energia: { punta: 0.2, llano: 0.15, valle: 0.1 } };
  casi(Object.values(repartoFactura(factura(uso, precio, luz))).reduce((a, b) => a + b, 0), 100, 0.05);
  const a = ahorros(uso, precio, luz);
  casi(a.potencia, 5.72, 0.011); casi(a.mover, 3.18, 0.011); casi(a.gastar, 4.13, 0.011);
  assert.equal(ahorros({ ...uso, kw: { punta: 0, valle: 0 } }, precio, luz).potencia, 0);
});

// Horas baratas
prueba('tramosBaratos agrupa horas seguidas', () => {
  const f = prepararHoras(horas24.map((h, i) => ({ ...h, eurMWh: [0, 1, 2, 13, 14, 15, 22, 23].includes(i) ? 50 : 200 + i })));
  assert.deepEqual(tramosBaratos(f), [
    { desde: '00', hasta: '03', n: 3, media: 0.05 }, { desde: '13', hasta: '16', n: 3, media: 0.05 }, { desde: '22', hasta: '00', n: 2, media: 0.05 },
  ]);
});
prueba('vecesBarata cuenta días por hora', () => {
  const v = vecesBarata([{ horas: horas24 }, { horas: horas24 }]);
  assert.equal(v.length, 24);
  assert.deepEqual([v[0].veces, v[7].veces, v[8].veces], [2, 2, 0]);
});

// TUR de gas
const tur = await leer('tur-gas.json');
prueba('TUR: tramos, trimestres y conversión de gigajulios', () => {
  assert.deepEqual([0, 5000, 5001, 15000, 50000, 50001].map((k) => tramoTur(k, tur.tramos)), [0, 0, 1, 1, 2, -1]);
  assert.throws(() => tramoTur(NaN, tur.tramos));
  assert.equal(siguienteTrimestre('2026-10-01'), '2027-01-01');
  assert.equal(siguienteTrimestre('2026-01-01'), '2026-04-01');
  casi(eurGjAKwh(0.65), 0.00234);
});
prueba('TUR: 8.000 kWh con la tarifa de octubre de 2026, hecho a mano', () => {
  // Fijo 98,04; gas 403,42096; hidrocarburos 18,72; base 520,18096; IVA 109,238; total 629,42.
  const c = costeAnualTur(8000, 1, tur.revisiones.find((r) => r.desde === '2026-10-01'), 0.65, 21);
  assert.deepEqual(c, { fijo: 98.04, variable: 403.42, hidrocarburos: 18.72, iva: 109.24, total: 629.42 });
  assert.equal(deudaSalida([3000], [2.051412], 21), 74.47);
});
prueba('TUR: 8.000 kWh con la tarifa de enero de 2027 y salida con dos trimestres, hecho a mano', () => {
  // Fijo 97,80; gas 446,58776; hidrocarburos 18,72; base 563,10776; IVA 118,25263; total 681,36.
  const c = costeAnualTur(8000, 1, tur.revisiones.find((r) => r.desde === '2027-01-01'), 0.65, 21);
  assert.deepEqual(c, { fijo: 97.8, variable: 446.59, hidrocarburos: 18.72, iva: 118.25, total: 681.36 });
  // (1.000 × 2,0677 + 2.000 × 1,757138) / 100 = 55,81976; con IVA, 67,54.
  assert.equal(deudaSalida([1000, 2000], [2.0677, 1.757138], 21), 67.54);
  assert.throws(() => deudaSalida([1000], [2.0677, 1.757138], 21));
  assert.throws(() => deudaSalida([NaN], [2.0677], 21));
  casi(variacionPct(5.042762, 5.582347), 10.7002, 1e-3);
});
prueba('tur-gas.json: revisiones trimestrales, en orden y completas', () => {
  tur.revisiones.forEach((r, i) => {
    assert.ok(/^https:\/\/www\.boe\.es\//.test(r.url), r.desde);
    assert.equal(r.fijoEurMes.length, tur.tramos.length);
    assert.equal(r.variableCtsKwh.length, tur.tramos.length);
    assert.ok(r.variableCtsKwh.every((v) => v > 1 && v < 30), r.desde);
    if (i) assert.equal(siguienteTrimestre(tur.revisiones[i - 1].desde), r.desde);
    if (r.deuda) {
      // El último trimestre es el de la propia revisión, y su deuda es lo que falta para llegar a la fórmula.
      const { trimestres } = r.deuda;
      trimestres.forEach((t, j) => { if (j) assert.equal(siguienteTrimestre(trimestres[j - 1].desde), t.desde); });
      assert.equal(trimestres.at(-1).desde, r.desde);
      casi(r.materiaPrima.formula - r.materiaPrima.aplicado, trimestres.at(-1).ctsKwh);
    }
  });
  // El coste del gas de enero de 2027 sube justo el máximo permitido.
  const [oct, ene] = ['2026-10-01', '2027-01-01'].map((f) => tur.revisiones.find((r) => r.desde === f).materiaPrima.aplicado);
  casi(variacionPct(oct, ene), tur.limiteMateriaPrima.eneroPct, 1e-4);
});

// Aparatos y etiqueta energética
prueba('kwhClima: 3,5 kW con SEER 6,1 durante 350 horas', () => {
  casi(kwhClima(3.5, 6.1, 350), 200.82, 0.01);
  assert.throws(() => kwhClima(3.5, 0, 1));
  assert.throws(() => kwhClima(3.5, 6, NaN));
});
prueba('consumos de referencia de la etiqueta, hechos a mano', () => {
  assert.equal(refLavadora(8), 0.909); // -0,16 + 0,6768 + 0,392
  assert.equal(refLavavajillas(14), 1.7);
  assert.equal(refLavavajillas(9), 1.26);
  assert.equal(refLavavajillas(10, true), 1.35);
  assert.equal(refSecadora(8), 1.70); // 8^0,63 = 3,7064
  assert.equal(refHorno(70), 0.84);
  casi(maxClase(1.7, 50), 0.85);
});
prueba('consumoAparato en los cuatro modos', () => {
  assert.deepEqual(consumoAparato('anio', 200), { porUso: null, anio: 200 });
  casi(consumoAparato('cien', 50, 7).anio, 182.5);
  casi(consumoAparato('ciclo', 0.8, 7).anio, 292);
  assert.deepEqual(consumoAparato('vatios', 500, 2), { porUso: 1, anio: 365 });
  assert.throws(() => consumoAparato('otro', 1, 1));
  assert.throws(() => consumoAparato('cien', NaN, 1));
});
const etiqueta = await leer('etiqueta-energetica.json');
prueba('etiqueta-energetica.json: límites en orden', () => {
  for (const k of ['lavadora', 'lavavajillas', 'secadora', 'horno']) {
    const v = Object.values(etiqueta[k].limites);
    assert.ok(v.every((x, i) => i === 0 || x > v[i - 1]), k);
  }
  const c = etiqueta.aireAcondicionado.clases;
  assert.ok(c.every((x, i) => i === 0 || (x.seer < c[i - 1].seer && x.scop < c[i - 1].scop)));
});
prueba('topePenalizacion: 3.000 kWh al año, 6 meses, 0,12 €/kWh y 5 %', () => {
  assert.equal(topePenalizacion(3000, 0.12, 6, 5), 9);
  assert.equal(topePenalizacion(3000, 0.12, 0, 5), 0);
  assert.throws(() => topePenalizacion(3000, 0.12, 13, 5));
});

// Calefacción
prueba('calor: butano, calefactor y coste del kWh de calor, hechos a mano', () => {
  casi(kwhPorKg(10700), 12.444, 0.001); // 10.700 × 4,1868 = 44.798,76 kJ
  casi(kwhCalefactor(2000, 5), 10);
  casi(kwhCalefactor(1500, 4, 50), 3);
  assert.equal(kwhCalefactor(1000, 0), 0);
  casi(costeCalor(0.24, 4), 0.06);
  casi(costeCalor(0.086, 0.86), 0.1);
  assert.throws(() => kwhCalefactor(2000, 5, 101));
  assert.throws(() => kwhCalefactor(NaN, 5));
  assert.throws(() => costeCalor(0.2, 0));
  assert.throws(() => kwhPorKg(0));
});

// IVA de la luz
const ivaLuz = await leer('iva-luz.json');
prueba('iva-luz.json: tramos seguidos, sin huecos, y el último coincide con factura-luz.json', () => {
  ivaLuz.tramos.forEach((t, i) => {
    assert.ok(/^https:\/\/www\.boe\.es\//.test(t.url), t.desde);
    if (i) assert.equal(sumarDias(ivaLuz.tramos[i - 1].hasta, 1), t.desde);
  });
  const u = ivaLuz.tramos.at(-1);
  assert.equal(u.hasta, null);
  assert.deepEqual([u.iva, u.electrico], [luz.iva.tipo, luz.impuestoElectrico.tipo]);
});
prueba('tramoVigente en los cambios de 2026', () => {
  const t = (f) => tramoVigente(ivaLuz.tramos, f)?.iva;
  assert.deepEqual(['2026-03-21', '2026-03-22', '2026-05-31', '2026-06-01', '2027-01-15'].map(t), [21, 10, 10, 21, 21]);
  assert.equal(tramoVigente(ivaLuz.tramos, '2020-01-01'), null);
});
prueba('desglosarIva: 121 € al 21 % son 100 + 21, y 110 al 10 %', () => {
  assert.deepEqual(desglosarIva(121, 21, 10), { base: 100, iva: 21, conOtro: 110, diferencia: 11 });
  assert.throws(() => desglosarIva(NaN, 21, 10));
});

// Potencia contratada
const potencia = await leer('potencia.json');
prueba('costeAnualPotencia: 1 kW en punta y en valle, hecho a mano', () => {
  // Punta: 30,817413 € al año × 1,0511269632 × 1,21 = 39,20 €. Valle: 0,725423 € → 0,92 €.
  const p = potenciaPvpc(luz);
  assert.equal(costeAnualPotencia({ punta: 1, valle: 0 }, p, luz), 39.2);
  assert.equal(costeAnualPotencia({ punta: 0, valle: 1 }, p, luz), 0.92);
  assert.throws(() => costeAnualPotencia({ punta: NaN, valle: 1 }, p, luz));
});
prueba('costeCambioPotencia: bajar, subir 1 kW, subir solo un periodo y no cambiar', () => {
  // Enganche 9,04476 × 1,21 = 10,94 €. Subir 1 kW: (17,374714 + 19,703137 + 9,04476) × 1,21 = 55,81 €.
  const c = (a, n) => costeCambioPotencia({ punta: a[0], valle: a[1] }, { punta: n[0], valle: n[1] }, potencia.derechos, 21);
  assert.equal(c([5, 5], [3, 3]), 10.94);
  assert.equal(c([3, 3], [4, 4]), 55.81);
  assert.equal(c([3, 5], [4, 5]), 10.94);
  assert.equal(c([3, 3], [3, 4]), 55.81);
  assert.equal(c([3, 3], [3, 3]), 0);
});

// Cada JSON de src/data lleva fuente, url (https) y revisado (fecha ISO).
async function jsonsDe(dir) {
  const salida = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) salida.push(...(await jsonsDe(ruta)));
    else if (e.name.endsWith('.json')) salida.push(ruta);
  }
  return salida;
}
prueba('cambioRegulado suma un año de potencia y energía y separa peajes de cargos', () => {
  const cero = { potencia: { punta: 0, valle: 0 }, energia: { punta: 0, llano: 0, valle: 0 } };
  const antes = { peajes: { potencia: { punta: 20, valle: 1 }, energia: { punta: 0.03, llano: 0.02, valle: 0.01 } }, cargos: { potencia: { punta: 4, valle: 0 }, energia: { punta: 0.06, llano: 0.01, valle: 0 } } };
  const uso = { kw: { punta: 4, valle: 5 }, kwhMes: { punta: 100, llano: 50, valle: 10 } };
  const sinImp = { impuestoElectrico: { tipo: 0 }, iva: { tipo: 0 } };
  // Peajes: 4*20 + 5*1 + 12*(3 + 1 + 0,1) = 134,2. Cargos: 4*4 + 12*(6 + 0,5) = 94.
  assert.deepEqual(cambioRegulado(uso, antes, { peajes: cero, cargos: cero }, sinImp), { peajes: -134.2, cargos: -94, total: -228.2 });
  assert.equal(cambioRegulado(uso, antes, antes, sinImp).total, 0);
  assert.equal(cambioRegulado(uso, antes, { peajes: cero, cargos: cero }, { impuestoElectrico: { tipo: 0 }, iva: { tipo: 10 } }).total, -251.02);
  assert.throws(() => cambioRegulado({ ...uso, kw: { punta: -1, valle: 0 } }, antes, antes, sinImp));
});
prueba('regulados de factura-luz.json: años seguidos, completos y con enlace al BOE', () => {
  luzBase.regulados.forEach((r, i) => {
    assert.deepEqual([r.desde, r.hasta], [`${r.anio}-01-01`, `${r.anio}-12-31`]);
    if (i) assert.equal(sumarDias(luzBase.regulados[i - 1].hasta, 1), r.desde);
    for (const x of [r.peajes, r.cargos]) {
      assert.ok(/^https:\/\/www\.boe\.es\//.test(x.url), `${r.anio}`);
      assert.ok(x.potencia.punta > x.potencia.valle && x.potencia.valle > 0, `${r.anio}, potencia`);
      assert.ok(x.energia.punta > x.energia.llano && x.energia.llano > x.energia.valle && x.energia.valle > 0, `${r.anio}, energía`);
    }
  });
});
prueba('datosLuz cambia de peajes y cargos el 1 de enero', () => {
  const a = datosLuz(luzBase, '2026-12-31');
  const b = datosLuz(luzBase, '2027-01-01');
  assert.deepEqual([a.anio, b.anio, datosLuz(luzBase, '2028-01-05').anio], [2026, 2027, 2027]);
  // 2027, sumado a mano con el BOE: 23,054645 + 4,194775 y 0,030961 + 0,061581.
  casi(b.peajePotencia.punta + b.cargoPotencia.punta, 27.24942);
  casi(b.peajeEnergia.punta + b.cargoEnergia.punta, 0.092542);
  casi(a.peajePotencia.punta + a.cargoPotencia.punta, 27.704413);
  assert.throws(() => datosLuz(luzBase, '2025-12-31'));
});
prueba('de 2026 a 2027 con 4 kW y 250 kWh al mes, hecho a mano', () => {
  // Peajes: 4 × (−0,270307 − 0,012482) + 12 × (70 × −0,0023 + 60 × −0,001212 + 120 × −0,000006) = −3,944436.
  // Cargos: 4 × (−0,184686 − 0,011878) + 12 × (70 × −0,002711 + 60 × −0,000542 + 120 × −0,000136) = −3,649576.
  const [a, b] = luzBase.regulados;
  const r = cambioRegulado({ kw: { punta: 4, valle: 4 }, kwhMes: { punta: 70, llano: 60, valle: 120 } }, a, b, luzBase);
  assert.deepEqual([r.peajes, r.cargos], [-3.94, -3.65]);
});
prueba('diasDelMes y nombreMes', () => {
  assert.deepEqual(['2026-12', '2026-11', '2027-02', '2028-02'].map(diasDelMes), [31, 30, 28, 29]);
  assert.equal(nombreMes('2026-12'), 'diciembre de 2026');
});
prueba('agruparMeses: medias, extremos y meses incompletos, hecho a mano', () => {
  const dia = (fecha, precios) => ({ fecha, horas: precios.map((eurMWh, i) => ({ inicio: `${fecha}T${String(i).padStart(2, '0')}:00:00.000+01:00`, eurMWh })) });
  const plano = (v) => Array(24).fill(v);
  const conPico = plano(100); conPico[20] = 340; // media 110
  const enero = Array.from({ length: 31 }, (_, i) => dia(`2027-01-${String(i + 1).padStart(2, '0')}`, plano(200)));
  const [dic, ene] = agruparMeses([dia('2026-12-30', conPico), dia('2026-12-31', plano(50)), ...enero]);
  assert.deepEqual([dic.mes, dic.completo, dic.total, dic.media], ['2026-12', false, 31, 0.08]); // (110 + 50) / 2
  assert.deepEqual([dic.diaBarato.fecha, dic.diaCaro.fecha, dic.diaCaro.media], ['2026-12-31', '2026-12-30', 0.11]);
  assert.deepEqual(dic.horaCara, { fecha: '2026-12-30', hora: '20', eurKwh: 0.34 });
  assert.equal(dic.horaBarata.fecha, '2026-12-31');
  assert.deepEqual([ene.completo, ene.media, ene.resumen.length], [true, 0.2, 31]);
  // Un día de 25 horas pesa 25/49: (25 × 100 + 24 × 198) / 49 = 148.
  assert.equal(agruparMeses([dia('2026-10-25', [...plano(100), 100]), dia('2026-10-26', plano(198))])[0].media, 0.148);
});
const termo = JSON.parse(await readFile(new URL('../src/data/termo-electrico.json', import.meta.url), 'utf8'));
const cal2td = JSON.parse(await readFile(new URL('../src/data/periodos-2td.json', import.meta.url), 'utf8'));
prueba('agua caliente: calor, pérdida y año, hecho a mano', () => {
  // 84 litros de 8 a 60 °C: 84 × 52 × 4,1868 / 3600 = 5,0800 kWh.
  casi(kwhAgua(84, 8, 60), 5.079984);
  assert.equal(kwhAgua(50, 45, 40), 0);
  assert.throws(() => kwhAgua(-1, 10, 60));
  // Perfil M con 36 %: Qelec = 5,845 × (1/0,9 − 0,23) / 0,77 = 6,688428; menos 5,845 = 0,843434.
  const p = perdidaMaxima(termo.perfil);
  assert.ok(Math.abs(p - 0.843434) < 1e-5, `pérdida ${p}`);
  // Comprobación inversa con la fórmula del reglamento.
  const { qrefKwh: q, k, cc } = termo.perfil;
  casi(q / (cc * (q + p) - k * cc * p), 0.36);
  const meses = kwhTermoMeses({ personas: 1, litrosPersona: 0, tCaliente: 60, perdida: 2, aguaFria: Array(12).fill(10) });
  assert.equal(kwhAnio(meses), 730);
});
prueba('agua fría: 52 ciudades con 12 meses creíbles', () => {
  const c = Object.values(termo.aguaFria.capitales);
  assert.equal(c.length, 52);
  for (const v of c) assert.ok(v.length === 12 && v.every((t) => t >= 3 && t <= 25));
  assert.deepEqual(termo.aguaFria.capitales.Madrid, [8, 8, 10, 12, 14, 17, 20, 19, 17, 13, 10, 8]);
});
prueba('kwhPorLitro de un deshumidificador', () => {
  casi(kwhPorLitro(500, 20), 0.6);
  assert.throws(() => kwhPorLitro(500, 0));
});
prueba('fines de semana y festivos', () => {
  assert.deepEqual(proximosLibres('2027-01-02', cal2td, 5), ['2027-01-02', '2027-01-03', '2027-01-06', '2027-01-09', '2027-01-10']);
  assert.deepEqual(['2027-01-04', '2027-01-02', '2027-01-03'].map(diaSemana), [0, 5, 6]);
  const d = [{ horas: horas24 }];
  assert.equal(mediaFranja(d), 0.215);
  assert.equal(mediaFranja(d, 0, 8), 0.135);
  assert.equal(mediaFranja([], 0, 8), null);
});
const archivos = await jsonsDe(new URL('../src/data/', import.meta.url).pathname);
const contenidos = new Map(await Promise.all(archivos.map(async (a) => [a, await readFile(a, 'utf8')])));
prueba('hay al menos un día de PVPC', () => assert.ok(archivos.some((a) => a.includes('/pvpc/'))));
for (const a of archivos) {
  const nombre = a.split('/src/data/')[1];
  prueba(`${nombre}: fuente, enlace y fecha de revisión`, () => {
    const d = JSON.parse(contenidos.get(a));
    assert.ok(typeof d.fuente === 'string' && d.fuente.length > 5, 'falta fuente');
    assert.ok(/^https:\/\//.test(d.url), 'falta url https');
    assert.ok(!Number.isNaN(Date.parse(d.revisado)), 'falta revisado');
    if (nombre.startsWith('pvpc/')) {
      assert.equal(`pvpc/${d.fecha}.json`, nombre, 'el nombre no coincide con la fecha');
      prepararHoras(d.horas);
      for (const h of d.horas) {
        assert.ok(h.inicio.startsWith(d.fecha), `hora de otro día: ${h.inicio}`);
        assert.ok(h.eurMWh > -500 && h.eurMWh < 3000, `precio fuera de rango: ${h.eurMWh}`);
      }
    }
  });
}
if (fallos) {
  console.error(`\n${fallos} prueba(s) fallaron. Build detenido.`);
  process.exit(1);
}
console.log('\nTodas las pruebas pasaron.');
