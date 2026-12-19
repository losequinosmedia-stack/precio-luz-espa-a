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
