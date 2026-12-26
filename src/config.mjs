// Configuración del sitio. No es un dato publicado, por eso no vive en src/data.
export const SITIO = {
  nombre: 'Precio de la luz', // provisional hasta elegir dominio
  idioma: 'es-ES',
  zonaHoraria: 'Europe/Madrid',
};

// El sitio no se indexa hasta que el dueño autorice el lanzamiento.
export const LANZADO = import.meta.env.PUBLIC_LANZADO === 'true';

// Solo en vistas previas: muestra recuadros donde irán los anuncios y los bloques de afiliados.
export const MOSTRAR_ESPACIOS = import.meta.env.PUBLIC_MOSTRAR_ESPACIOS === 'true';

// Titular del sitio (LSSI, art. 10). Lo completa el dueño en el repo antes del lanzamiento; no se envía por chat.
// Mientras falte algún campo, las páginas legales lo indican y el control SEO no deja lanzar.
export const TITULAR = {
  nombre: '', // nombre y apellidos o razón social
  nif: '',
  domicilio: '',
  correo: '', // correo de contacto público del sitio
};
export const TITULAR_COMPLETO = Object.values(TITULAR).every((v) => typeof v === 'string' && v.trim() !== '');
