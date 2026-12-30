// Pasa /api/* de la tienda al servidor. El navegador ve un solo sitio, y por eso las cookies de sesión
// funcionan sin ser de terceros.
//
// Es una función y no una regla de _redirects por la dirección de quien visita: Vercel descarta la que
// manda un proxy y contaría a todos como uno solo en sus límites. Aquí se manda aparte, con PROXY_SECRET.

const ESPERA_MS = 30_000;

const error = (status, code, message) => Response.json({ message, code }, { status, headers: { 'Cache-Control': 'no-store' } });

export default async function api(peticion, { ip }) {
  const origen = Netlify.env.get('API_ORIGIN')?.replace(/\/+$/, '');
  if (!origen) return error(503, 'API_NOT_CONFIGURED', 'La tienda no está conectada con su servidor');

  const { pathname, search } = new URL(peticion.url);
  const envio = new Request(origen + pathname + search, peticion);
  envio.headers.delete('host');
  envio.headers.set('x-proxy-ip', ip);
  envio.headers.set('x-proxy-clave', Netlify.env.get('PROXY_SECRET') ?? '');

  try {
    return await fetch(envio, { redirect: 'manual', signal: AbortSignal.timeout(ESPERA_MS) });
  } catch (causa) {
    console.error(`${peticion.method} ${pathname}: ${causa}`);
    return error(502, 'SERVER_UNREACHABLE', 'No pudimos comunicarnos con el servidor. Inténtalo de nuevo');
  }
}

export const config = { path: '/api/*' };
