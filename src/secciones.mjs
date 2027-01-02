// Lista única de páginas del sitio. De aquí salen el pie, las migas y los índices de sección.
// Al crear una página, añádela: el control SEO falla si falta.

export const SECCIONES = {
  calculadoras: { href: '/calculadoras/', texto: 'Calculadoras' },
  guias: { href: '/guias/', texto: 'Guías' },
  gas: { href: '/gas/', texto: 'Gas y butano' },
};

/** seccion: índice del que cuelga (null = cuelga de la portada). bloque: fila del pie. */
export const PAGINAS = [
  { href: '/precio-luz-manana/', texto: 'Precio de mañana', seccion: null, bloque: 'precio' },
  { href: '/precio-luz-por-horas/', texto: 'Precio por horas', seccion: null, bloque: 'precio' },
  { href: '/horas-mas-baratas-luz/', texto: 'Horas más baratas', seccion: null, bloque: 'precio' },
  { href: '/precio-luz-fin-de-semana/', texto: 'Fines de semana y festivos', seccion: null, bloque: 'precio' },
  { href: '/precio-kwh-hoy/', texto: 'Precio del kWh', seccion: null, bloque: 'precio' },
  { href: '/pvpc/', texto: 'PVPC', seccion: null, bloque: 'precio' },
  { href: '/precio-luz-por-meses/', texto: 'Precio por meses', seccion: null, bloque: 'precio' },
  { href: '/precio-luz-canarias/', texto: 'Canarias', seccion: null, bloque: 'precio' },

  { href: '/calculadoras/factura-luz/', texto: 'Factura de la luz', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'recibo',
    resumen: 'Tu recibo línea a línea con el PVPC y qué cambio te ahorra más.', necesitas: 'Potencia y kWh de punta, llano y valle' },
  { href: '/calculadoras/comparador-tarifas-luz/', texto: 'Comparador de tarifas', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'recibo',
    resumen: 'Enfrenta una oferta con la tarifa regulada, con impuestos.', necesitas: 'Tu factura y los precios de la oferta' },
  { href: '/calculadoras/potencia-contratada/', texto: 'Potencia contratada', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'recibo',
    resumen: 'Lo que ahorras al año si la bajas y lo que cuesta el cambio.', necesitas: 'Los kW que tienes y los que te planteas' },
  { href: '/calculadoras/consumo-electrodomesticos/', texto: 'Electrodomésticos', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'aparatos',
    resumen: 'Nevera, lavadora, lavavajillas, secadora, horno y otros, por uso y al año.', necesitas: 'El consumo de la etiqueta energética' },
  { href: '/calculadoras/consumo-aire-acondicionado/', texto: 'Aire acondicionado', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'aparatos',
    resumen: 'Consumo por hora y al mes, en frío y en calor.', necesitas: 'Los kW y el SEER o SCOP de la etiqueta' },
  { href: '/calculadoras/consumo-calefaccion-electrica/', texto: 'Calefacción eléctrica', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'aparatos',
    resumen: 'Radiador, calefactor o estufa: coste por hora y al mes, frente a bomba de calor, gas y butano.', necesitas: 'Los vatios del aparato y las horas que lo usas' },
  { href: '/calculadoras/consumo-termo-electrico/', texto: 'Termo eléctrico', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'aparatos',
    resumen: 'Consumo al día, al mes y al año según cuántos sois y tu ciudad, y lo que cuesta una ducha.', necesitas: 'Cuántas personas sois en casa' },
  { href: '/calculadoras/consumo-deshumidificador/', texto: 'Deshumidificador', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'aparatos',
    resumen: 'Coste por hora, al mes y por cada litro de agua que recoge.', necesitas: 'Los vatios y los litros al día de la ficha' },
  { href: '/calculadoras/cargar-coche-electrico/', texto: 'Coche eléctrico', seccion: 'calculadoras', bloque: 'calculadoras', grupo: 'aparatos',
    resumen: 'Coste de la carga en casa y la mejor hora para empezar.', necesitas: 'Los kWh que quieres cargar y la potencia del cargador' },

  { href: '/guias/bono-social/', texto: 'Bono social', seccion: 'guias', bloque: 'guias',
    pregunta: '¿Me corresponde un descuento?', resumen: 'Límites de renta según tu hogar, cuánto descuenta, hasta cuántos kWh y cómo pedirlo.' },
  { href: '/guias/factura-luz-enero-2027/', texto: 'Cambios de enero de 2027', seccion: 'guias', bloque: 'guias',
    pregunta: '¿Qué cambia en mi factura en enero de 2027?', resumen: 'Peajes, cargos, impuestos, bono social y gas: las cifras aprobadas y cuánto se nota en tu recibo.' },
  { href: '/guias/tarifa-2-0td/', texto: 'Tarifa 2.0TD', seccion: 'guias', bloque: 'guias',
    pregunta: '¿Qué horas son punta, llano y valle?', resumen: 'Los horarios, los peajes y cargos de cada periodo y en qué se diferencia del PVPC.' },
  { href: '/guias/iva-luz/', texto: 'IVA de la luz', seccion: 'guias', bloque: 'guias',
    pregunta: '¿Cuántos impuestos pago?', resumen: 'El tipo vigente, sobre qué se calcula y cómo ha cambiado desde 2021.' },
  { href: '/guias/mejor-compania-de-luz/', texto: 'Mejor compañía de luz', seccion: 'guias', bloque: 'guias',
    pregunta: '¿Qué oferta me conviene?', resumen: 'El precio que tiene que mejorar una oferta, los tipos de contrato y qué preguntar antes de firmar.' },
  { href: '/guias/cambiar-de-compania-de-luz/', texto: 'Cambiar de compañía', seccion: 'guias', bloque: 'guias',
    pregunta: '¿Cómo me cambio y cuánto cuesta?', resumen: 'Los pasos, los plazos, cuándo pueden cobrarte por irte y qué hacer si te cambian sin permiso.' },

  { href: '/gas/bombona-butano/', texto: 'Bombona de butano', seccion: 'gas', bloque: 'gas' },
  { href: '/gas/tarifa-tur-gas/', texto: 'TUR de gas natural', seccion: 'gas', bloque: 'gas' },

  { href: '/como-trabajamos/', texto: 'Cómo trabajamos', seccion: null, bloque: 'legal' },
  { href: '/aviso-afiliados/', texto: 'Afiliados y publicidad', seccion: null, bloque: 'legal' },
  { href: '/privacidad/', texto: 'Privacidad', seccion: null, bloque: 'legal' },
  { href: '/cookies/', texto: 'Cookies', seccion: null, bloque: 'legal' },
];

/** Migas de una ruta: [{ href, texto }] desde la portada hasta la página. Vacío en la portada o si no se conoce. */
export function migas(ruta) {
  const inicio = { href: '/', texto: 'Inicio' };
  const indice = Object.values(SECCIONES).find((s) => s.href === ruta);
  if (indice) return [inicio, indice];
  const p = PAGINAS.find((x) => x.href === ruta);
  if (!p) return [];
  return [inicio, ...(p.seccion ? [SECCIONES[p.seccion]] : []), { href: p.href, texto: p.texto }];
}

/** Todas las rutas indexables, para el sitemap. */
export const RUTAS = ['/', ...Object.values(SECCIONES).map((s) => s.href), ...PAGINAS.map((p) => p.href)];
