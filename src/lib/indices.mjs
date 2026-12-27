// Datos estructurados de un índice de sección: la misma lista de enlaces que se ve en la página.
export const listaDePaginas = (nombre, paginas, sitio) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: nombre,
  itemListElement: paginas.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.texto, url: new URL(p.href, sitio).href })),
});
