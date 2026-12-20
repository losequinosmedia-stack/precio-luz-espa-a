// Corre antes del build. Prueba los cálculos y revisa que cada dato tenga fuente, enlace y fecha.
// Si algo falla, el build se detiene.

import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  aKwh, horaLocal, franjaTexto, prepararHoras, resumenDia, horasMasBaratas, costeUso, formatoKwh, mejorBloque, costeDesde, extremosInicio, mediaDiaria, mediaPorHora,
} from '../src/lib/precios.mjs';
import { sumarDias, fechaLarga } from '../src/lib/fechas.mjs';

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
