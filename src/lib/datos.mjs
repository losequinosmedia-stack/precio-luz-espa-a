// Lectura de los JSON del PVPC en tiempo de build (Astro).
const archivos = import.meta.glob('../data/pvpc/*.json', { eager: true });

/** Todos los días disponibles, del más antiguo al más reciente. */
export function diasPvpc() {
  return Object.values(archivos)
    .map((m) => m.default ?? m)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** El día pedido, o null. */
export function diaPvpc(fecha) {
  return diasPvpc().find((d) => d.fecha === fecha) ?? null;
}
