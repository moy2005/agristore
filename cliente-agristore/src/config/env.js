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
