// Cliente HTTP único, sobre fetch. La sesión viaja en cookies httpOnly que el navegador envía solo:
// aquí no se guarda ni se lee ningún token.
//
//   api.get('/products', { params, signal })      ->  { data, status, headers }
//   api.post('/orders', datos, { headers })       ->  igual
//
// Si la respuesta no es 2xx se lanza un ErrorHttp con `response: { status, data }`; sin conexión,
// un ErrorHttp sin `response`.
//
// Si el servidor responde 401 porque el acceso expiró o no es válido, se renueva una vez con
// POST /session/refresh y se repite la petición. Varias peticiones que fallen a la vez
// comparten la misma renovación. Si la renovación falla, se avisa con el evento
// "sesion:expirada" para que AuthContext cierre la sesión en pantalla.

import { API_URL } from '../config/env.js';

// INVALID_TOKEN también: si el secreto del servidor cambia, el refresh (guardado en la base) sigue valiendo
const RENOVABLES = new Set(['NO_TOKEN', 'TOKEN_EXPIRED', 'INVALID_TOKEN']);
// Rutas donde un 401 no se arregla renovando
const SIN_RENOVAR = ['/login', '/session/refresh', '/session/logout'];

class ErrorHttp extends Error {
  constructor(mensaje, response) {
    super(mensaje);
    this.name = 'ErrorHttp';
    if (response) this.response = response;
  }
}

const conParametros = (ruta, params) => {
  const usados = Object.entries(params ?? {}).filter(([, valor]) => valor !== undefined && valor !== null);
  return usados.length ? `${ruta}?${new URLSearchParams(usados)}` : ruta;
};

const leerCuerpo = async (respuesta) => {
  const texto = await respuesta.text();
  if (!texto) return undefined;
  try {
    return JSON.parse(texto);
  } catch {
    return texto;
  }
};

const enviar = async (method, ruta, datos, { params, headers, signal } = {}) => {
  let respuesta;
  try {
    respuesta = await fetch(API_URL + conParametros(ruta, params), {
      method,
      credentials: 'include',
      signal,
      headers: { Accept: 'application/json', ...(datos !== undefined && { 'Content-Type': 'application/json' }), ...headers },
      body: datos === undefined ? undefined : JSON.stringify(datos),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ErrorHttp('Sin conexión con el servidor');
  }
  const resultado = { data: await leerCuerpo(respuesta), status: respuesta.status, headers: respuesta.headers };
  if (!respuesta.ok) throw new ErrorHttp(`${method} ${ruta} respondió ${respuesta.status}`, resultado);
  return resultado;
};

let renovacion = null;
const renovar = () => {
  renovacion ??= enviar('POST', '/session/refresh').finally(() => {
    renovacion = null;
  });
  return renovacion;
};

const pedir = async (method, ruta, datos, opciones) => {
  try {
    return await enviar(method, ruta, datos, opciones);
  } catch (error) {
    const { status, data } = error.response ?? {};
    const puedeRenovar = status === 401 && RENOVABLES.has(data?.code) && !SIN_RENOVAR.some((r) => ruta.startsWith(r));
    if (!puedeRenovar) throw error;
  }
  try {
    await renovar();
  } catch (error) {
    window.dispatchEvent(new Event('sesion:expirada'));
    throw error;
  }
  return enviar(method, ruta, datos, opciones);
};

const api = {
  get: (ruta, opciones) => pedir('GET', ruta, undefined, opciones),
  delete: (ruta, opciones) => pedir('DELETE', ruta, undefined, opciones),
  post: (ruta, datos, opciones) => pedir('POST', ruta, datos ?? undefined, opciones),
  put: (ruta, datos, opciones) => pedir('PUT', ruta, datos ?? undefined, opciones),
  patch: (ruta, datos, opciones) => pedir('PATCH', ruta, datos ?? undefined, opciones),
};

export default api;
