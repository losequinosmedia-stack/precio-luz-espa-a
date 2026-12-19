// Configuración del sitio. No es un dato publicado, por eso no vive en src/data.
export const SITIO = {
  nombre: 'Precio de la luz', // provisional hasta elegir dominio
  idioma: 'es-ES',
  zonaHoraria: 'Europe/Madrid',
};

// El sitio no se indexa hasta que el dueño autorice el lanzamiento.
export const LANZADO = import.meta.env.PUBLIC_LANZADO === 'true';
