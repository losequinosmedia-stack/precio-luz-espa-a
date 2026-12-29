// Datos estructurados. Solo con información visible en la página.

/** Une varios bloques en un único JSON-LD con @graph. */
export const grafo = (...bloques) => ({ '@context': 'https://schema.org', '@graph': bloques });

export const faqPage = (preguntas) => ({
  '@type': 'FAQPage',
  mainEntity: preguntas.map((q) => ({
    '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r },
  })),
});
