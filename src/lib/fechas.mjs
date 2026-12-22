// Fechas en hora peninsular española, sin depender de la zona del servidor.

const ZONA = 'Europe/Madrid';

/** Fecha AAAA-MM-DD en Madrid para un instante dado. */
export function fechaMadrid(instante = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(instante);
}

/** Suma días a una fecha AAAA-MM-DD. */
export function sumarDias(fecha, dias) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-19" -> "sábado, 19 de diciembre de 2026" */
export function fechaLarga(fecha) {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(`${fecha}T12:00:00Z`));
}

/** "2026-12-19" -> "19 de diciembre de 2026" */
export function fechaSinDia(fecha) {
  return fechaLarga(fecha).replace(/^[^,]+, /, '');
}

/** "2026-12-19..." -> "19/12/2026" */
export function fechaCorta(iso) {
  return iso.slice(0, 10).split('-').reverse().join('/');
}
