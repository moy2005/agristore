// Variables públicas del cliente. Todo lo que empieza por VITE_ termina dentro del bundle
// y cualquiera puede verlo: aquí nunca deben ir secretos del servidor.
//
// Cada variable se lee por su nombre (import.meta.env.VITE_X). Si se usara el objeto
// import.meta.env completo, Vite incluiría en el bundle TODAS las VITE_ del .env, se usen o no.

// Por defecto el API está en el mismo origen (/api): Vite lo reenvía en desarrollo y
// Netlify en producción (public/_redirects). Así las cookies de sesión son de primera parte.
const API_URL = import.meta.env.VITE_API_URL || '/api';

// Clave pública del widget de Cloudflare Turnstile. En desarrollo, si falta, se usa la clave
// de prueba de Cloudflare (siempre aprueba); en un build de producción es obligatoria.
const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';
if (import.meta.env.PROD && !import.meta.env.VITE_TURNSTILE_SITE_KEY) {
    throw new Error('Falta VITE_TURNSTILE_SITE_KEY (ver .env.example)');
}
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || TURNSTILE_TEST_SITE_KEY;

// El navegador no se conecta al broker MQTT: los comandos IoT pasan por el API.
export { API_URL, TURNSTILE_SITE_KEY };
