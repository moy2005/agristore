// `npm run preview` responde como Netlify: primero el HTML de la página, después las reglas de
// _redirects y, si nada coincide, 404.html con estado 404. También aplica _headers y comprime, para
// que la velocidad que se mide aquí sea la que tendrá el sitio publicado.
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

const esArchivo = (archivo) => existsSync(archivo) && statSync(archivo).isFile();
const comoPatron = (ruta) => new RegExp(`^${ruta.replace(/:\w+/g, '[^/]+').replaceAll('*', '.*')}/?$`);

function leerCabeceras(texto) {
  const reglas = [];
  for (const linea of texto.split(/\r?\n/)) {
    if (!linea.trim() || linea.startsWith('#')) continue;
    if (linea.startsWith('/')) reglas.push({ patron: comoPatron(linea.trim()), cabeceras: [] });
    else reglas.at(-1).cabeceras.push([linea.slice(0, linea.indexOf(':')).trim(), linea.slice(linea.indexOf(':') + 1).trim()]);
  }
  return reglas;
}

export function vistaPrevia(servidor) {
  const raiz = path.resolve(servidor.config.root, servidor.config.build.outDir);
  const leer = (nombre) => (esArchivo(path.join(raiz, nombre)) ? readFileSync(path.join(raiz, nombre), 'utf8') : '');
  const leerReglas = () =>
    leer('_redirects')
      .split('\n')
      .filter((linea) => linea && !linea.startsWith('/api/'))
      .map((linea) => linea.split(/\s+/))
      .map(([de, a, estado]) => ({ patron: comoPatron(de), a, estado: Number(estado) }));

  const comprimidos = new Map();
  const comprimir = (archivo) => {
    const clave = `${archivo}|${statSync(archivo).mtimeMs}`;
    if (!comprimidos.has(clave)) comprimidos.set(clave, brotliCompressSync(readFileSync(archivo), { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }));
    return comprimidos.get(clave);
  };

  // Lo que ya viene comprimido (fotos y fuentes) lo entrega Vite
  const enviar = (req, res, next, archivo, estado = 200) => {
    const tipo = TIPOS[path.extname(archivo)];
    if (!tipo) return next();
    const comprime = /\bbr\b/.test(req.headers['accept-encoding'] ?? '');
    const cuerpo = comprime ? comprimir(archivo) : readFileSync(archivo);
    if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-cache');
    res.writeHead(estado, { 'Content-Type': tipo, 'Content-Length': cuerpo.length, Vary: 'Accept-Encoding', ...(comprime && { 'Content-Encoding': 'br' }) });
    return res.end(req.method === 'HEAD' ? undefined : cuerpo);
  };

  servidor.middlewares.use((req, res, next) => {
    const { pathname, search } = new URL(req.url, 'http://localhost');
    if (pathname.startsWith('/api/')) return next();
    for (const { patron, cabeceras } of leerCabeceras(leer('_headers'))) {
      if (patron.test(pathname)) cabeceras.forEach(([nombre, valor]) => res.setHeader(nombre, valor));
    }

    const pedido = path.join(raiz, path.normalize(decodeURIComponent(pathname)));
    const archivo = [pathname === '/' ? path.join(raiz, 'index.html') : pedido, `${pedido.replace(/[\\/]+$/, '')}.html`].find(esArchivo);
    if (archivo) return enviar(req, res, next, archivo);

    const regla = leerReglas().find(({ patron }) => patron.test(pathname));
    if (regla?.estado === 301) {
      res.writeHead(301, { Location: regla.a + search });
      return res.end();
    }
    return regla ? enviar(req, res, next, path.join(raiz, regla.a)) : enviar(req, res, next, path.join(raiz, '404.html'), 404);
  });
}
