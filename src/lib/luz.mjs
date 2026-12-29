// Peajes y cargos según la fecha. Puro: recibe los datos de factura-luz.json, sin acceso a red ni a archivos.

/** Año regulado que se aplica en una fecha AAAA-MM-DD. Pasado el último cargado, devuelve ese último. */
export function reguladoVigente(regulados, fecha) {
  const r = regulados.findLast((x) => x.desde <= fecha);
  if (!r) throw new RangeError(`sin peajes y cargos para ${fecha}`);
  return r;
}

/** Datos de factura-luz.json con los peajes y cargos que tocan en esa fecha y su vigencia. */
export function datosLuz(base, fecha) {
  const { regulados, ...comunes } = base;
  const { anio, desde, hasta, peajes, cargos } = reguladoVigente(regulados, fecha);
  const termino = (x, tipo) => ({ ...x[tipo], norma: x.norma, url: x.url });
  return {
    ...comunes,
    anio,
    vigencia: { desde, hasta },
    peajePotencia: termino(peajes, 'potencia'),
    cargoPotencia: termino(cargos, 'potencia'),
    peajeEnergia: termino(peajes, 'energia'),
    cargoEnergia: termino(cargos, 'energia'),
  };
}
