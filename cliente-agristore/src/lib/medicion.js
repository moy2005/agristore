// Medición de la tienda, solo con permiso (lib/cookies.js):
// - contador propio: cuántas veces al día se abre un producto, se agrega al carrito, se confirma un
//   pedido o se crea una cuenta. Va sin cookies y sin decir quién ni qué producto;
// - Cloudflare Web Analytics: páginas vistas y velocidad, si hay VITE_CLOUDFLARE_ANALYTICS_TOKEN.

import { API_URL, CLOUDFLARE_ANALYTICS } from '../config/env';
import { aceptaMedicion } from './cookies';

export const medir = (evento) => {
  if (!aceptaMedicion()) return;
  fetch(`${API_URL}/eventos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ evento }),
    credentials: 'omit',
    keepalive: true, // sale aunque se cambie de página
  }).catch(() => {}); // contar nunca estorba a quien compra
};

const cargado = () => document.querySelector('script[data-cf-beacon]');

// El enlace para cambiar la contraseña lleva una clave en la dirección: si se entró por ahí, no se
// carga en toda la visita, porque Cloudflare lee la dirección de entrada
const entroConClave = () => performance.getEntriesByType('navigation')[0]?.name.includes('/reset-password/');

export const cargarCloudflare = () => {
  if (!CLOUDFLARE_ANALYTICS || cargado() || entroConClave()) return;
  const script = document.createElement('script');
  script.type = 'module';
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.dataset.cfBeacon = JSON.stringify({ token: CLOUDFLARE_ANALYTICS });
  document.head.append(script);
};

// Ya cargado no se puede apagar: al retirar el permiso se vuelve a abrir la página, sin él
export const quitarCloudflare = () => {
  if (cargado()) window.location.reload();
};
