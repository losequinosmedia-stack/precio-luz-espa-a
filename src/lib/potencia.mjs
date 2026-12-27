// Cálculos puros del cambio de potencia contratada. Sin acceso a red ni a archivos.
import { conImpuestosLuz } from './factura.mjs';

const cent = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
const comprobar = (...ps) => {
  if (ps.some((p) => ![p.punta, p.valle].every((v) => Number.isFinite(v) && v >= 0))) throw new RangeError('potencia fuera de rango');
};

/** Coste de un año de potencia contratada, en euros, con impuesto eléctrico e IVA. precio en €/kW y día. */
export function costeAnualPotencia(kw, precio, d) {
  comprobar(kw, precio);
  return cent(conImpuestosLuz(d.diasAnio * (kw.punta * precio.punta + kw.valle * precio.valle), d));
}

/**
 * Lo que puede cobrar la distribuidora por cambiar la potencia, en euros con IVA.
 * Los derechos de extensión y acceso se pagan por cada kW que suba la mayor de las dos potencias;
 * supone que no hay derechos reconocidos por encima de la potencia actual.
 */
export function costeCambioPotencia(actual, nueva, derechos, ivaTipo) {
  comprobar(actual, nueva);
  if (actual.punta === nueva.punta && actual.valle === nueva.valle) return 0;
  const sube = Math.max(0, Math.max(nueva.punta, nueva.valle) - Math.max(actual.punta, actual.valle));
  return cent((sube * (derechos.extensionEurKw + derechos.accesoEurKw) + derechos.engancheEur) * (1 + ivaTipo / 100));
}
