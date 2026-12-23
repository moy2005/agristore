// Preferencia de movimiento: la del sistema (prefers-reduced-motion) y la del botón
// "Pausar animaciones" del pie, que se recuerda en este navegador.

import { useSyncExternalStore } from 'react';

const CLAVE = 'agristore.sin-animaciones';
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
const oyentes = new Set();
const avisar = () => oyentes.forEach((f) => f());

// null: sin elección en este sitio, manda la preferencia del sistema
const leer = () => {
  try {
    const valor = localStorage.getItem(CLAVE);
    return valor === null ? null : valor === '1';
  } catch {
    return null;
  }
};
let pausa = leer();

reducido.addEventListener('change', avisar);

export const suscribir = (f) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};

export const sinMovimiento = () => pausa ?? reducido.matches;

const alternar = () => {
  pausa = !sinMovimiento();
  try {
    localStorage.setItem(CLAVE, pausa ? '1' : '0');
  } catch {
    // Sin almacenamiento la elección dura lo que dure la página
  }
  avisar();
};

export const usePausa = () => [useSyncExternalStore(suscribir, sinMovimiento), alternar];
export const useSinMovimiento = () => useSyncExternalStore(suscribir, sinMovimiento);
