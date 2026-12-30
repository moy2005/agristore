// Cabeceras de seguridad de la tienda. El build las agrega a dist/_headers; las respuestas de /api traen
// las suyas (helmet, en el servidor).
import { createHash } from 'node:crypto';

const TURNSTILE = 'https://challenges.cloudflare.com';
const FOTOS = 'https://res.cloudinary.com';

export const huellaDeGuion = (guion) => `'sha256-${createHash('sha256').update(guion).digest('base64')}'`;

// Solo se ejecuta lo que sale de la tienda y de los servicios que usa. Un servicio nuevo se agrega aquí.
// `guiones`: los que van escritos dentro del HTML. `conMedicion`: si se usa Cloudflare Web Analytics.
export const politica = ({ guiones = [], conMedicion = false } = {}) =>
  Object.entries({
    'default-src': ["'self'"],
    'script-src': ["'self'", ...guiones.map(huellaDeGuion), TURNSTILE, conMedicion && 'https://static.cloudflareinsights.com'],
    // Hojas de estilo solo propias; el HTML escrito al publicar lleva atributos style (alturas, colores)
    'style-src': ["'self'"],
    'style-src-attr': ["'unsafe-inline'"],
    // data: iconos y marcas del mapa. blob: la foto que se recorta antes de subirla
    'img-src': ["'self'", 'data:', 'blob:', FOTOS],
    'font-src': ["'self'"],
    'connect-src': ["'self'", 'https://tiles.openfreemap.org', 'https://api.cloudinary.com', conMedicion && 'https://cloudflareinsights.com'],
    'worker-src': ["'self'"],
    'frame-src': [TURNSTILE],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  })
    .map(([regla, valores]) => [regla, ...valores.filter(Boolean)].join(' '))
    .join('; ');

export const cabecerasDeSeguridad = (opciones) => ({
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': politica(opciones),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  // La ubicación la usa el mapa de la administración para marcar la tienda
  'Permissions-Policy': 'camera=(), microphone=(), payment=(), usb=(), geolocation=(self)',
});

export const comoReglas = (cabeceras) => ['/*', ...Object.entries(cabeceras).map(([nombre, valor]) => `  ${nombre}: ${valor}`), ''].join('\n');
