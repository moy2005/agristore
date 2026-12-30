// Prepara el sitio para publicarlo. Después de compilar la aplicación:
//
// 1. Escribe como HTML cada página pública (inicio, catálogo, categorías, productos y empresa),
//    con su título, su contenido y sus datos. Así los buscadores y las vistas previas de los enlaces
//    la leen sin ejecutar nada, y quien visita ve el contenido antes de que cargue la aplicación.
// 2. Escribe sitemap.xml y robots.txt.
// 3. Escribe _redirects para Netlify: las páginas sin HTML propio reciben la aplicación y lo que no es
//    una ruta recibe 404.html con estado 404. De /api se encarga netlify/edge-functions/api.js.
// 4. Agrega las cabeceras de seguridad a _headers y guarda la huella del catálogo en catalogo.txt.
//
// Los productos salen del API. Si API_ORIGIN está definido y no responde, la publicación falla: es
// mejor conservar la versión anterior que publicar una tienda vacía.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { cabecerasDeSeguridad, comoReglas } from './cabeceras.js';
import { huellaDelCatalogo } from './huella.js';
import { vistaPrevia } from './vistaPrevia.js';

const POR_LISTADO = 100; // tope del API
const EN_PARALELO = 6;
const ESPERA_LIMITE_S = 60;

// Lo que el API deja leer a los buscadores: sin ello no podrían ver una página que aún no tiene HTML
const API_PUBLICO = ['products', 'categories', 'misiones', 'visiones', 'faqs', 'politicas', 'ubicaciones'];

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapar = (texto) => String(texto).replace(/[&<>"]/g, (c) => ESCAPES[c]);
const comoJson = (datos) => JSON.stringify(datos).replaceAll('<', '\\u003c');

// La verificación de los formularios se descarga de Cloudflare: solo donde hay uno
const CON_VERIFICACION = '<link rel="preconnect" href="https://challenges.cloudflare.com">';

const pausa = (segundos) => new Promise((listo) => setTimeout(listo, segundos * 1000));

// fetch para las páginas: completa la dirección del API y no repite una petición ya hecha
function conectarApi(origen) {
  const directo = globalThis.fetch;
  const hechas = new Map();
  const pedir = async (ruta) => {
    const respuesta = await directo(origen + ruta, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30_000) }).catch((causa) => {
      throw new Error(`No se pudo leer ${origen}${ruta}. Revisa API_ORIGIN y que el servidor esté en línea.`, { cause: causa });
    });
    if (respuesta.status === 429) {
      await pausa(Number(respuesta.headers.get('Retry-After')) || ESPERA_LIMITE_S);
      return pedir(ruta);
    }
    if (!respuesta.ok) throw new Error(`${ruta} respondió ${respuesta.status}`);
    return { texto: await respuesta.text(), headers: respuesta.headers };
  };
  globalThis.fetch = async (ruta) => {
    if (!hechas.has(ruta)) hechas.set(ruta, pedir(ruta));
    const { texto, headers } = await hechas.get(ruta);
    return new Response(texto, { headers });
  };
  return () => {
    globalThis.fetch = directo;
  };
}

async function todosLosProductos() {
  const productos = [];
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await fetch(`/api/products?sort=nombre&page=${pagina}&limit=${POR_LISTADO}`);
    productos.push(...(await respuesta.json()));
    if (productos.length >= Number(respuesta.headers.get('X-Total-Count'))) return productos;
  }
}

// Estilos de las páginas y módulos que conviene ir descargando, según el manifiesto de Vite
function recursosDe(manifiesto, archivos) {
  const [css, js, vistos] = [new Set(), new Set(), new Set()];
  const recorrer = (clave) => {
    if (vistos.has(clave) || !manifiesto[clave]) return;
    vistos.add(clave);
    const { file, css: hojas = [], imports = [] } = manifiesto[clave];
    imports.forEach(recorrer);
    js.add(file);
    hojas.forEach((hoja) => css.add(hoja));
  };
  archivos.forEach((archivo) => recorrer(archivo.replace('./', 'src/')));
  return { css, js };
}

async function escribirSitio({ config, sitio, apiOrigin, conMedicion, compartido, temporal }) {
  const avisar = (texto) => config.logger.warn(`\n${texto}`);
  const destino = path.resolve(config.root, config.build.outDir);
  const escribir = async (nombre, texto) => {
    const archivo = path.join(destino, nombre);
    await mkdir(path.dirname(archivo), { recursive: true });
    await writeFile(archivo, texto);
  };

  await build({
    ...compartido,
    root: config.root,
    mode: config.mode,
    configFile: false,
    logLevel: 'warn',
    build: { ssr: 'publicar/servidor.jsx', outDir: temporal, emptyOutDir: true, copyPublicDir: false },
  });
  const servidor = await import(pathToFileURL(path.join(temporal, 'servidor.js')));

  const base = await readFile(path.join(destino, 'index.html'), 'utf8');
  const manifiesto = JSON.parse(await readFile(path.join(destino, '.vite/manifest.json'), 'utf8'));
  await rm(path.join(destino, '.vite'), { recursive: true });

  const conCabeza = (cabeza, extra = '') => {
    const lineas = servidor
      .etiquetas(cabeza)
      .map(([nombre, atributos]) => `<${nombre} ${Object.entries(atributos).map(([clave, valor]) => `${clave}="${escapar(valor)}"`).join(' ')} data-cabeza />`);
    return base
      .replace(/<title>.*<\/title>/, () => `<title>${escapar(servidor.tituloCompleto(cabeza.titulo))}</title>\n    ${lineas.join('\n    ')}`)
      .replace('</head>', () => `${extra}</head>`);
  };

  const rutas = servidor.listaDeRutas();
  const inicio = rutas.find((r) => r.ruta === '/');

  // La aplicación vacía, para lo que no tiene HTML propio
  const general = { titulo: 'AgriStore', descripcion: inicio.descripcion };
  await escribir('app.html', conCabeza(general));
  await escribir('privada.html', conCabeza({ titulo: 'AgriStore', sinIndexar: true }, CON_VERIFICACION));
  await escribir('404.html', conCabeza({ titulo: 'Página no encontrada', sinIndexar: true }));

  const mapa = rutas.filter((r) => r.publica).map((r) => ({ ruta: r.ruta }));
  if (apiOrigin) {
    const desconectar = conectarApi(apiOrigin);
    try {
      const [productos, categorias] = await Promise.all([todosLosProductos(), fetch('/api/categories').then((r) => r.json())]);
      mapa.push(
        ...servidor.conProductos(categorias).map((c) => ({ ruta: servidor.rutaDeCategoria(c), fecha: c.updatedAt })),
        ...productos.map((p) => ({ ruta: servidor.rutaDeProducto(p), fecha: p.updatedAt })),
      );
      // El detalle de cada producto, por adelantado y sin saturar al servidor
      const detalles = productos.map((p) => `/api/products/${p._id}`);
      await Promise.all(
        Array.from({ length: EN_PARALELO }, async () => {
          while (detalles.length) await fetch(detalles.pop());
        }),
      );

      for (const { ruta } of mapa) {
        const { html, cabeza, archivos, datos } = await servidor.dibujarPagina(ruta);
        // React pone al principio las fotos que conviene precargar: su lugar es el <head>
        const precargas = html.match(/^(<link [^>]*>)*/)[0];
        const { css, js } = recursosDe(manifiesto, archivos);
        const propios = (lista) => [...lista].filter((archivo) => !base.includes(archivo));
        const extra = [
          precargas,
          ruta === '/contact' ? CON_VERIFICACION : '',
          ...propios(css).map((archivo) => `<link rel="stylesheet" crossorigin href="/${archivo}">`),
          ...propios(js).map((archivo) => `<link rel="modulepreload" crossorigin href="/${archivo}">`),
          ruta === '/' ? `<script>${servidor.entradaPrevia}</script>` : '',
        ].join('');
        const pagina = conCabeza(cabeza, extra).replace(
          '<div id="root"></div>',
          () => `<div id="root" data-pagina="${escapar(ruta)}">${html.slice(precargas.length)}</div>\n    <script type="application/json" id="datos">${comoJson(datos)}</script>`,
        );
        await escribir(ruta === '/' ? 'index.html' : `${ruta.slice(1)}.html`, pagina);
      }
      await escribir('catalogo.txt', await huellaDelCatalogo(fetch));
    } finally {
      desconectar();
    }
    config.logger.info(`\n${mapa.length} páginas escritas con datos de ${apiOrigin}`);
  } else {
    await escribir('index.html', conCabeza({ ...inicio }));
    avisar('API_ORIGIN no está definido: las páginas salen sin contenido y el sitio publicado no llegará al servidor');
  }

  await escribir(
    'robots.txt',
    ['User-agent: *', 'Disallow: /admin', 'Disallow: /cuenta', 'Disallow: /api/', ...API_PUBLICO.map((r) => `Allow: /api/${r}`), ...(sitio ? ['', `Sitemap: ${sitio}/sitemap.xml`] : []), ''].join('\n'),
  );
  if (sitio) {
    const urls = mapa.map(({ ruta, fecha }) => `  <url><loc>${escapar(sitio + ruta)}</loc>${fecha ? `<lastmod>${fecha.slice(0, 10)}</lastmod>` : ''}</url>`);
    await escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  } else avisar('SITE_URL no está definido: no se escribe sitemap.xml ni las direcciones principales');

  const reglas = rutas
    .filter((r) => !r.ruta.includes('*') && r.ruta !== '/')
    .map((r) => (r.hacia ? `${r.ruta}  ${r.hacia}  301` : `${r.ruta}  /${r.sinIndexar ? 'privada' : 'app'}.html  200`));
  await escribir('_redirects', [...reglas, ''].join('\n'));

  const cabeceras = await readFile(path.join(destino, '_headers'), 'utf8');
  await escribir('_headers', `${cabeceras.trimEnd()}\n${comoReglas(cabecerasDeSeguridad({ guiones: [servidor.entradaPrevia], conMedicion }))}`);
}

export function publicar(opciones) {
  let config;
  return {
    name: 'publicar',
    config: () => ({ build: { manifest: true } }),
    configResolved(resuelta) {
      config = resuelta;
    },
    configurePreviewServer: vistaPrevia,

    async closeBundle() {
      if (config.command !== 'build' || config.build.ssr || this.meta.watchMode) return;
      // Una carpeta por vez: Node no vuelve a leer un módulo que ya cargó
      const temporal = path.join(config.root, `node_modules/.publicar-${Date.now()}`);
      try {
        await escribirSitio({ ...opciones, config, temporal });
      } finally {
        await rm(temporal, { recursive: true, force: true });
      }
    },
  };
}
