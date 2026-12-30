// Variables públicas del cliente. Todo lo que empieza por VITE_ termina dentro del bundle
// y cualquiera puede verlo: aquí nunca deben ir secretos del servidor.
//
// Cada variable se lee por su nombre (import.meta.env.VITE_X). Si se usara el objeto
// import.meta.env completo, Vite incluiría en el bundle TODAS las VITE_ del .env, se usen o no.

// Por defecto el API está en el mismo origen (/api): Vite lo reenvía en desarrollo y
// Netlify en producción (netlify/edge-functions/api.js). Así las cookies de sesión son de primera parte.
const API_URL = import.meta.env.VITE_API_URL || '/api';

// Clave pública del widget de Cloudflare Turnstile. En desarrollo, si falta, se usa la clave
// de prueba de Cloudflare (siempre aprueba); en un build de producción es obligatoria.
const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';
if (import.meta.env.PROD && !import.meta.env.VITE_TURNSTILE_SITE_KEY) {
    throw new Error('Falta VITE_TURNSTILE_SITE_KEY (ver .env.example)');
}
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || TURNSTILE_TEST_SITE_KEY;

// Cloudflare Web Analytics (opcional): sin él, la tienda no lo carga ni lo menciona. Es público:
// va en la página de cualquier sitio que lo usa
const CLOUDFLARE_ANALYTICS = import.meta.env.VITE_CLOUDFLARE_ANALYTICS_TOKEN || '';

// Dirección pública del sitio, para enlaces completos (buscadores y vistas previas). Sale de SITE_URL
// al compilar; si falta, se usa la que tiene abierta el navegador.
const SITIO = import.meta.env.VITE_SITE_URL || (typeof window === 'undefined' ? '' : window.location.origin);

// El navegador no se conecta al broker MQTT: los comandos IoT pasan por el API.
export { API_URL, CLOUDFLARE_ANALYTICS, SITIO, TURNSTILE_SITE_KEY };
