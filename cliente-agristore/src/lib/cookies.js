// Elección sobre la medición de visitas. Mientras no se acepta, no se mide nada: ni el contador
// propio ni Cloudflare. Las cookies de sesión son necesarias y no dependen de esto.

import { useSyncExternalStore } from 'react';

const CLAVE = 'agristore.cookies';
const VERSION = 1; // se sube cuando se mide algo más: vuelve a preguntar
const VIGENCIA_MS = 365 * 24 * 60 * 60 * 1000;

const oyentes = new Set();
const avisar = () => oyentes.forEach((f) => f());

// true o false, lo que se eligió; null, todavía no se elige
const leer = () => {
  try {
    const { version, fecha, medicion } = JSON.parse(localStorage.getItem(CLAVE));
    return version === VERSION && Date.now() - Date.parse(fecha) < VIGENCIA_MS ? medicion === true : null;
  } catch {
    return null;
  }
};

let estado = { eleccion: typeof window === 'undefined' ? null : leer(), configurando: false };
const AL_PUBLICAR = { eleccion: undefined, configurando: false }; // en la página escrita no se sabe: el aviso espera
const cambiar = (nuevo) => {
  estado = { ...estado, ...nuevo };
  avisar();
};

// Si se elige en otra pestaña, aquí también vale
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => e.key === CLAVE && cambiar({ eleccion: leer() }));

const suscribir = (f) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};

export const useCookies = () => useSyncExternalStore(suscribir, () => estado, () => AL_PUBLICAR);
export const aceptaMedicion = () => estado.eleccion === true;
export const configurarCookies = () => cambiar({ configurando: true });
export const cerrarConfiguracion = () => cambiar({ configurando: false });

export const elegirCookies = (medicion) => {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ version: VERSION, medicion, fecha: new Date().toISOString() }));
  } catch {
    // Sin almacenamiento la elección dura lo que dure la página
  }
  cambiar({ eleccion: medicion });
};
