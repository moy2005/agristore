// Revisa un sitio ya publicado (o `npm run preview`) como lo hace un buscador, sin ejecutar JavaScript:
//   npm run revisar-seo -- http://localhost:4173
// Comprueba que cada página del mapa responda, con título, descripción y dirección principal propios,
// un solo <h1>, datos estructurados válidos, imagen para compartir y enlaces internos sin romper.
const base = (process.argv[2] ?? 'http://localhost:4173').replace(/\/+$/, '');
const EN_PARALELO = 8;
const PRIVADAS = ['/login', '/register', '/cart', '/admin', '/cuenta/pedidos', '/reset-password/x'];
const REDIRIGEN = ['/about', '/mapa'];

const fallas = [];
const falla = (donde, que) => fallas.push(`${donde}: ${que}`);
const pedir = (ruta, opciones) => fetch(base + ruta, { redirect: 'manual', ...opciones });
const enParalelo = async (lista, tarea) => {
  const cola = [...lista];
  await Promise.all(
    Array.from({ length: EN_PARALELO }, async () => {
      while (cola.length) await tarea(cola.shift());
    }),
  );
};
const contenido = (html, patron) => html.match(patron)?.[1];

const mapa = await (await pedir('/sitemap.xml')).text();
const direcciones = [...mapa.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]));
if (direcciones.length === 0) falla('/sitemap.xml', 'está vacío');
const robots = await (await pedir('/robots.txt')).text();
for (const linea of ['Disallow: /admin', 'Disallow: /cuenta', 'Disallow: /api/', 'Sitemap: ']) if (!robots.includes(linea)) falla('/robots.txt', `falta «${linea}»`);

const [vistos, enlaces, imagenes, tipos] = [new Map(), new Set(), new Set(), {}];
await enParalelo(direcciones, async ({ href, pathname, origin }) => {
  const respuesta = await pedir(pathname);
  if (respuesta.status !== 200) return falla(pathname, `respondió ${respuesta.status}`);
  const html = await respuesta.text();
  const titulo = contenido(html, /<title>(.*?)<\/title>/);
  const descripcion = contenido(html, /<meta name="description" content="(.*?)"/);
  for (const [que, valor] of Object.entries({ título: titulo, descripción: descripcion })) {
    if (!valor) falla(pathname, `sin ${que}`);
    else if (vistos.has(valor)) falla(pathname, `misma ${que} que ${vistos.get(valor)}`);
    vistos.set(valor, pathname);
  }
  if (contenido(html, /<link rel="canonical" href="(.*?)"/)?.replace(/\/$/, '') !== href.replace(/\/$/, '')) falla(pathname, 'la dirección principal no es la del mapa');
  if (/name="robots" content="noindex/.test(html)) falla(pathname, 'está en el mapa y pide no indexarse');
  const principales = html.match(/<h1[ >]/g)?.length ?? 0;
  if (principales !== 1) falla(pathname, `${principales} encabezados <h1>`);
  if (/aria-busy="true"|class="cargando/.test(html)) falla(pathname, 'se escribió a medio cargar');
  const imagen = contenido(html, /property="og:image" content="(.*?)"/);
  if (!imagen) falla(pathname, 'sin imagen para compartir');
  else if (imagen.startsWith(origin)) imagenes.add(new URL(imagen).pathname);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try {
      for (const dato of JSON.parse(json)['@graph']) tipos[dato['@type']] = (tipos[dato['@type']] ?? 0) + 1;
    } catch {
      falla(pathname, 'datos estructurados mal escritos');
    }
  }
  for (const [, ruta] of html.matchAll(/<a [^>]*href="(\/[^"#]*)/g)) enlaces.add(ruta.replaceAll('&amp;', '&'));
  return undefined;
});

await enParalelo([...enlaces, ...imagenes], async (ruta) => {
  const { status } = await pedir(ruta, { method: 'HEAD' });
  if (status !== 200) falla(ruta, `enlace o imagen que responde ${status}`);
});
for (const ruta of PRIVADAS) {
  const respuesta = await pedir(ruta);
  if (respuesta.status !== 200 || !(await respuesta.text()).includes('content="noindex"')) falla(ruta, 'debe responder 200 con noindex');
}
for (const ruta of REDIRIGEN) if ((await pedir(ruta)).status !== 301) falla(ruta, 'debe redirigir con 301');
const perdida = await pedir('/esta-pagina-no-existe');
if (perdida.status !== 404) falla('página inexistente', `respondió ${perdida.status}`);

const resumen = Object.entries(tipos).map(([tipo, n]) => `${tipo} ${n}`).join(', ');
process.stdout.write(`${direcciones.length} páginas, ${enlaces.size} enlaces y ${imagenes.size} imágenes revisadas. Datos: ${resumen}\n`);
if (fallas.length) {
  process.stdout.write(`${fallas.length} fallas:\n  ${fallas.join('\n  ')}\n`);
  process.exitCode = 1;
}
