// Primer script de la página: si se entra directo a un formulario protegido, la verificación
// de Cloudflare se descarga a la vez que la aplicación y no después.
import { precargarTurnstile } from './lib/turnstile.js';

const CON_VERIFICACION = ['/login', '/register', '/forgot-password', '/contact'];

if (CON_VERIFICACION.includes(window.location.pathname.replace(/\/+$/, ''))) precargarTurnstile();
