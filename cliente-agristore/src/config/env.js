// Variables públicas del cliente. Todo lo que empieza por VITE_ termina dentro del bundle
// y cualquiera puede verlo: aquí nunca deben ir secretos del servidor.
//
// Cada variable se lee por su nombre (import.meta.env.VITE_X). Si se usara el objeto
// import.meta.env completo, Vite incluiría en el bundle TODAS las VITE_ del .env, se usen o no.

const API_URL = import.meta.env.VITE_API_URL;
const MQTT_URL = import.meta.env.VITE_MQTT_URL;
const MQTT_USERNAME = import.meta.env.VITE_MQTT_USERNAME;
const MQTT_PASSWORD = import.meta.env.VITE_MQTT_PASSWORD || ''; // vacío si el broker usa token como usuario

const missing = Object.entries({ VITE_API_URL: API_URL, VITE_MQTT_URL: MQTT_URL, VITE_MQTT_USERNAME: MQTT_USERNAME })
    .filter(([, value]) => !value)
    .map(([key]) => key);
if (missing.length) {
    throw new Error(`Faltan variables de entorno: ${missing.join(', ')} (ver .env.example)`);
}

// Clave pública del widget de Cloudflare Turnstile. En desarrollo, si falta, se usa la clave
// de prueba de Cloudflare (siempre aprueba); en un build de producción es obligatoria.
const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';
if (import.meta.env.PROD && !import.meta.env.VITE_TURNSTILE_SITE_KEY) {
    throw new Error('Falta VITE_TURNSTILE_SITE_KEY (ver .env.example)');
}
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || TURNSTILE_TEST_SITE_KEY;

export { API_URL, MQTT_URL, MQTT_USERNAME, MQTT_PASSWORD, TURNSTILE_SITE_KEY };
