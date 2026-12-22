// Cliente HTTP único. La sesión viaja en cookies httpOnly que el navegador envía solo:
// aquí no se guarda ni se lee ningún token.
//
// Si el servidor responde 401 porque el acceso expiró o no es válido, se renueva una vez con
// POST /session/refresh y se repite la petición. Varias peticiones que fallen a la vez
// comparten la misma renovación. Si la renovación falla, se avisa con el evento
// "sesion:expirada" para que AuthContext cierre la sesión en pantalla.

import axios from 'axios';
import { API_URL } from '../config/env.js';

const instance = axios.create({
    baseURL: API_URL,
    withCredentials: true,
});

// INVALID_TOKEN también: si el secreto del servidor cambia, el refresh (guardado en la base) sigue valiendo
const RENOVABLES = new Set(['NO_TOKEN', 'TOKEN_EXPIRED', 'INVALID_TOKEN']);
// Rutas donde un 401 no se arregla renovando
const SIN_RENOVAR = ['/login', '/session/refresh', '/session/logout'];

let renovacion = null;
const renovar = () => {
    renovacion ??= instance
        .post('/session/refresh', null, { _sinRenovar: true })
        .finally(() => {
            renovacion = null;
        });
    return renovacion;
};

instance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const { config, response } = error;
        const puedeRenovar =
            response?.status === 401 &&
            RENOVABLES.has(response.data?.code) &&
            config &&
            !config._reintento &&
            !config._sinRenovar &&
            !SIN_RENOVAR.some((ruta) => config.url?.startsWith(ruta));

        if (!puedeRenovar) return Promise.reject(error);

        try {
            await renovar();
        } catch (errorRenovacion) {
            window.dispatchEvent(new Event('sesion:expirada'));
            return Promise.reject(errorRenovacion);
        }
        return instance({ ...config, _reintento: true });
    },
);

export default instance;
