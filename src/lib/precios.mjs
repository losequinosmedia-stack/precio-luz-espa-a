// Cálculos puros sobre los precios horarios del PVPC. Sin acceso a red ni a archivos.

/** €/MWh a €/kWh, redondeado a 5 decimales. */
export function aKwh(eurMWh) {
  if (typeof eurMWh !== 'number' || !Number.isFinite(eurMWh)) {
    throw new TypeError('precio no numérico');
  }
  return Math.round(eurMWh * 100) / 100000;
}

/** Hora local "HH" a partir de un ISO con desfase, p. ej. 2026-12-19T13:00:00.000+01:00 -> "13". */
export function horaLocal(inicioIso) {
  const m = /T(\d{2}):/.exec(inicioIso);
  if (!m) throw new Error(`fecha sin hora: ${inicioIso}`);
  return m[1];
}

/** "13" -> "13:00 a 14:00" */
export function franjaTexto(hora) {
  const h = Number(hora);
  const sig = String((h + 1) % 24).padStart(2, '0');
  return `${String(h).padStart(2, '0')}:00 a ${sig}:00`;
}

/**
 * Convierte las horas crudas ({inicio, eurMWh}) en filas con €/kWh y nivel
 * (barata, media, cara) según el tercio del día en que cae cada precio.
 * Los días de cambio de hora tienen 23 o 25 horas: se respeta lo que venga.
 */
export function prepararHoras(horas) {
  if (!Array.isArray(horas) || horas.length < 23 || horas.length > 25) {
    throw new Error(`se esperaban 23 a 25 horas y llegaron ${horas?.length}`);
  }
  const filas = horas.map((h) => ({
    inicio: h.inicio,
    hora: horaLocal(h.inicio),
    eurKwh: aKwh(h.eurMWh),
  }));
  const ordenados = [...filas].map((f) => f.eurKwh).sort((a, b) => a - b);
  const n = ordenados.length;
  const corteBajo = ordenados[Math.floor(n / 3) - 1];
  const corteAlto = ordenados[n - Math.floor(n / 3)];
  return filas.map((f) => ({
    ...f,
    nivel: f.eurKwh <= corteBajo ? 'barata' : f.eurKwh >= corteAlto ? 'cara' : 'media',
  }));
}

/** Media, mínimo y máximo del día. */
export function resumenDia(filas) {
  if (!filas.length) throw new Error('día sin horas');
  let min = filas[0];
  let max = filas[0];
  let suma = 0;
  for (const f of filas) {
    suma += f.eurKwh;
    if (f.eurKwh < min.eurKwh) min = f;
    if (f.eurKwh > max.eurKwh) max = f;
  }
  return {
    media: Math.round((suma / filas.length) * 100000) / 100000,
    min,
    max,
  };
}

/** Las n horas más baratas, ordenadas de más barata a más cara. */
export function horasMasBaratas(filas, n = 3) {
  return [...filas].sort((a, b) => a.eurKwh - b.eurKwh).slice(0, n);
}

/** Coste en euros de usar un aparato de potenciaW vatios durante horas, a eurKwh. */
export function costeUso(potenciaW, horas, eurKwh) {
  if (potenciaW < 0 || horas < 0 || eurKwh < 0) throw new RangeError('valores negativos');
  return Math.round((potenciaW / 1000) * horas * eurKwh * 10000) / 10000;
}

/** Formato español: 0,12345 -> "0,1235" (4 decimales, como se suele publicar el €/kWh). */
export function formatoKwh(eurKwh) {
  return eurKwh.toLocaleString('es-ES', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
}

/**
 * Bloque de n horas seguidas con el precio medio más bajo del día
 * (para programar lavadora, lavavajillas o la carga del coche).
 * Devuelve { desde, hasta, media } con horas "HH" (hasta = hora de fin).
 */
export function mejorBloque(filas, n = 2) {
  if (n < 1 || n > filas.length) throw new RangeError('tamaño de bloque inválido');
  let mejor = null;
  for (let i = 0; i + n <= filas.length; i++) {
    const tramo = filas.slice(i, i + n);
    const media = tramo.reduce((s, f) => s + f.eurKwh, 0) / n;
    if (!mejor || media < mejor.media) mejor = { i, media };
  }
  const primero = filas[mejor.i];
  const ultimo = filas[mejor.i + n - 1];
  return {
    desde: primero.hora,
    hasta: String((Number(ultimo.hora) + 1) % 24).padStart(2, '0'),
    media: Math.round(mejor.media * 100000) / 100000,
  };
}

/**
 * Coste en euros de un uso de potenciaW vatios durante horas (admite decimales),
 * empezando en la posición inicio de la lista de precios €/kWh (una por hora).
 * Devuelve null si el uso se sale del día.
 */
export function costeDesde(preciosKwh, inicio, potenciaW, horas) {
  if (potenciaW <= 0 || horas <= 0) throw new RangeError('potencia y horas deben ser positivas');
  if (inicio + horas > preciosKwh.length + 1e-9) return null;
  let restante = horas;
  let i = inicio;
  let kWhCoste = 0;
  while (restante > 1e-9) {
    const tramo = Math.min(1, restante);
    kWhCoste += preciosKwh[i] * tramo;
    restante -= tramo;
    i++;
  }
  return Math.round((potenciaW / 1000) * kWhCoste * 10000) / 10000;
}

/** Hora de inicio más barata y más cara para ese uso dentro del día. */
export function extremosInicio(preciosKwh, potenciaW, horas) {
  let mejor = null;
  let peor = null;
  for (let i = 0; i < preciosKwh.length; i++) {
    const c = costeDesde(preciosKwh, i, potenciaW, horas);
    if (c === null) break;
    if (!mejor || c < mejor.coste) mejor = { inicio: i, coste: c };
    if (!peor || c > peor.coste) peor = { inicio: i, coste: c };
  }
  return { mejor, peor };
}

/** Media diaria en €/kWh a partir de las horas crudas ({eurMWh}). */
export function mediaDiaria(horas) {
  const s = horas.reduce((t, h) => t + h.eurMWh, 0) / horas.length;
  return Math.round(s * 100) / 100000;
}

/**
 * Precio medio de cada hora del día ("00" a "23") a lo largo de varios días.
 * Recibe una lista de días, cada uno con sus horas crudas ({inicio, eurMWh}).
 * Los días de 25 horas aportan dos valores a la hora repetida; los de 23, ninguno a la que falta.
 * Devuelve [{ hora, media (€/kWh), n (valores usados) }] ordenado por hora.
 */
export function mediaPorHora(dias) {
  const acum = new Map();
  for (const d of dias) {
    for (const h of d.horas) {
      const hora = horaLocal(h.inicio);
      const a = acum.get(hora) ?? { suma: 0, n: 0 };
      a.suma += h.eurMWh;
      a.n += 1;
      acum.set(hora, a);
    }
  }
  return [...acum.entries()]
    .sort(([x], [y]) => x.localeCompare(y))
    .map(([hora, a]) => ({ hora, media: Math.round((a.suma / a.n) * 100) / 100000, n: a.n }));
}

/**
 * Agrupa las horas baratas consecutivas de un día ya preparado (prepararHoras).
 * Devuelve [{ desde, hasta, n, media }] en orden, con horas "HH" (hasta = hora de fin).
 */
export function tramosBaratos(filas) {
  const grupos = [];
  filas.forEach((f, i) => {
    if (f.nivel !== 'barata') return;
    if (i > 0 && filas[i - 1].nivel === 'barata') grupos.at(-1).push(f);
    else grupos.push([f]);
  });
  return grupos.map((g) => ({
    desde: g[0].hora,
    hasta: String((Number(g.at(-1).hora) + 1) % 24).padStart(2, '0'),
    n: g.length,
    media: Math.round((g.reduce((s, f) => s + f.eurKwh, 0) / g.length) * 100000) / 100000,
  }));
}

/** En cuántos de los días dados cada hora ("00" a "23") quedó entre las baratas: [{ hora, veces }]. */
export function vecesBarata(dias) {
  const cuenta = new Map(Array.from({ length: 24 }, (_, i) => [String(i).padStart(2, '0'), 0]));
  for (const d of dias) {
    const horas = new Set(prepararHoras(d.horas).filter((f) => f.nivel === 'barata').map((f) => f.hora));
    for (const h of horas) cuenta.set(h, cuenta.get(h) + 1);
  }
  return [...cuenta].map(([hora, veces]) => ({ hora, veces }));
}
