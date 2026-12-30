// Configuración central: todas las variables salen de process.env (archivo .env en local,
// panel de Vercel en producción). Nunca escribir secretos en este archivo.
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const required = ['MONGODB_URI', 'TOKEN_SECRET', 'GMAIL_USER', 'GMAIL_PASS', 'MQTT_URL', 'MQTT_USERNAME'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
    throw new Error(`Faltan variables de entorno: ${missing.join(', ')} (ver .env.example)`);
}

// En Vercel siempre es producción: de esto dependen las cookies seguras y la verificación anti-bots
export const NODE_ENV = process.env.VERCEL ? 'production' : process.env.NODE_ENV || 'development';

export const MONGODB_URI = process.env.MONGODB_URI;
export const TOKEN_SECRET = process.env.TOKEN_SECRET;

// Cuenta de Gmail para enviar correos (contraseña de aplicación)
export const GMAIL_USER = process.env.GMAIL_USER;
export const GMAIL_PASS = process.env.GMAIL_PASS;
// Buzón que recibe los mensajes del formulario de contacto (por defecto, la misma cuenta)
export const CONTACT_EMAIL = process.env.CONTACT_EMAIL || process.env.GMAIL_USER;

// Orígenes permitidos por CORS, separados por comas
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
// URL pública del cliente para los enlaces de los correos (una sola URL)
export const CLIENT_URL = process.env.CLIENT_URL || FRONTEND_URL.split(',')[0].trim();

// Clave que comparten la tienda (Netlify) y el servidor: prueba que la IP del visitante la mandó la tienda
export const PROXY_SECRET = process.env.PROXY_SECRET || '';

// Broker MQTT
export const MQTT_URL = process.env.MQTT_URL;
export const MQTT_USERNAME = process.env.MQTT_USERNAME;
export const MQTT_PASSWORD = process.env.MQTT_PASSWORD || ''; // vacío si el broker usa token como usuario

// Cloudflare Turnstile (anti-bots en formularios públicos). Obligatoria en producción.
export const TURNSTILE_SECRET_KEY = process.env.TURNSTILE_SECRET_KEY || '';

// Cloudinary guarda las fotos que se suben desde el panel. Sin las tres variables, la tienda funciona igual
// y el panel avisa que aún no se pueden subir fotos.
const { CLOUDINARY_CLOUD_NAME: nube, CLOUDINARY_API_KEY: clave, CLOUDINARY_API_SECRET: secreto } = process.env;
export const CLOUDINARY = nube && clave && secreto ? { nube, clave, secreto } : null;

// IoT: con true, el API rechaza telemetría sin cabecera X-Device-Key (activar cuando todo el firmware la envíe)
export const IOT_REQUIRE_DEVICE_KEY = process.env.IOT_REQUIRE_DEVICE_KEY === 'true';
