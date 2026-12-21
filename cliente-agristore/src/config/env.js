// Variables públicas del cliente. Todo lo que empieza por VITE_ termina dentro del bundle
// y cualquiera puede verlo: aquí nunca deben ir secretos del servidor.
const env = import.meta.env;

const required = ['VITE_API_URL', 'VITE_MQTT_URL', 'VITE_MQTT_USERNAME'];
const missing = required.filter((key) => !env[key]);
if (missing.length) {
    throw new Error(`Faltan variables de entorno: ${missing.join(', ')} (ver .env.example)`);
}

export const API_URL = env.VITE_API_URL;
export const MQTT_URL = env.VITE_MQTT_URL;
export const MQTT_USERNAME = env.VITE_MQTT_USERNAME;
export const MQTT_PASSWORD = env.VITE_MQTT_PASSWORD || ''; // vacío si el broker usa token como usuario

// Clave pública del widget de Cloudflare Turnstile. En desarrollo, si falta, se usa la clave
// de prueba de Cloudflare (siempre aprueba); en un build de producción es obligatoria.
const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';
if (env.PROD && !env.VITE_TURNSTILE_SITE_KEY) {
    throw new Error('Falta VITE_TURNSTILE_SITE_KEY (ver .env.example)');
}
export const TURNSTILE_SITE_KEY = env.VITE_TURNSTILE_SITE_KEY || TURNSTILE_TEST_SITE_KEY;
