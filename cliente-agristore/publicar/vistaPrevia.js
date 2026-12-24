// `npm run preview` responde como Netlify: primero el HTML de la página, después las reglas de
// _redirects y, si nada coincide, 404.html con estado 404.
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const esArchivo = (archivo) => existsSync(archivo) && statSync(archivo).isFile();
const comoPatron = (ruta) => new RegExp(`^${ruta.replace(/:\w+/g, '[^/]+').replaceAll('*', '.*')}/?$`);

export function vistaPrevia(servidor) {
  const raiz = path.resolve(servidor.config.root, servidor.config.build.outDir);
  const leerReglas = () =>
    readFileSync(path.join(raiz, '_redirects'), 'utf8')
      .split('\n')
      .filter((linea) => linea && !linea.startsWith('/api/'))
      .map((linea) => linea.split(/\s+/))
      .map(([de, a, estado]) => ({ patron: comoPatron(de), a, estado: Number(estado) }));

  servidor.middlewares.use((req, res, next) => {
    const { pathname, search } = new URL(req.url, 'http://localhost');
    if (pathname === '/' || pathname.startsWith('/api/')) return next();
    const archivo = path.join(raiz, path.normalize(decodeURIComponent(pathname)));
    if (esArchivo(archivo) || esArchivo(`${archivo.replace(/[\\/]+$/, '')}.html`)) return next();

    const regla = leerReglas().find(({ patron }) => patron.test(pathname));
    if (regla?.estado === 301) {
      res.writeHead(301, { Location: regla.a + search });
      return res.end();
    }
    if (regla) {
      req.url = regla.a;
      return next();
    }
    res.writeHead(404, { 'Content-Type': 'text/html' });
    return res.end(readFileSync(path.join(raiz, '404.html')));
  });
}
