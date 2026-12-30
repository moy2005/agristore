// Mide con Lighthouse, como un celular de gama media con red lenta, las páginas que más se visitan:
//   npm run revisar-velocidad -- http://localhost:4173
// Falla si alguna baja del mínimo. Necesita Chrome; Lighthouse lo descarga el propio comando (ver
// package.json) para no cargar con él en cada instalación.
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { delimiter, join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Sin tarjeta gráfica, Chrome la imita con el procesador y esa espera se cuenta como si fuera de la
// página, cosa que no pasa en un celular. Con --disable-gpu no la imita; por eso aquí Inicio se mide
// con su imagen fija, la misma que ve quien no tiene aceleración gráfica.
const CHROME = ['--headless=new', '--no-sandbox', '--disable-gpu'];

// npx deja la carpeta de lo que descargó en el PATH
const descargado = process.env.PATH.split(delimiter).find((d) => existsSync(join(d, '..', 'lighthouse', 'package.json')));
if (!descargado) {
  console.error('Úsalo con: npm run revisar-velocidad -- http://localhost:4173');
  process.exit(1);
}
const traer = (nombre) => import(pathToFileURL(createRequire(join(descargado, '..', 'x.js')).resolve(nombre)));
const { default: lighthouse } = await traer('lighthouse');
const { launch } = await traer('chrome-launcher');
const MINIMOS = { performance: 90, accessibility: 95, 'best-practices': 95, seo: 100 };
const INTENTOS = 3; // la velocidad varía entre mediciones: si no llega, cuenta la de en medio de tres

const base = (process.argv[2] ?? 'http://localhost:4173').replace(/\/+$/, '');
const mapa = await (await fetch(`${base}/sitemap.xml`)).text();
const rutas = [...mapa.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const primera = (inicio) => rutas.find((r) => r.startsWith(inicio)) ?? [];
const paginas = ['/', '/catalog', '/tu-invernadero', '/contact'].concat(primera('/catalog/'), primera('/products/'));

const chrome = await launch({ chromeFlags: CHROME });
const medir = async (ruta, intento = 1) => {
  const opciones = { port: chrome.port, logLevel: 'error', onlyCategories: Object.keys(MINIMOS), disableFullPageScreenshot: true };
  const { lhr } = await lighthouse(base + ruta, opciones);
  if (lhr.runtimeError) {
    // A veces Chrome no alcanza a grabar la carga: ahí no hay nota, ni buena ni mala
    if (intento < INTENTOS) return medir(ruta, intento + 1);
    throw new Error(`Lighthouse no pudo medir ${ruta}: ${lhr.runtimeError.message}`);
  }
  const { categories, audits } = lhr;
  const notas = Object.fromEntries(Object.keys(MINIMOS).map((c) => [c, Math.round(categories[c].score * 100)]));
  const bajas = Object.keys(MINIMOS)
    .filter((c) => c !== 'performance' && notas[c] < MINIMOS[c])
    .flatMap((c) => categories[c].auditRefs.map(({ id }) => audits[id]).filter((a) => a.score !== null && a.score < 1))
    .map((a) => a.title);
  const tiempos = ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift'].map((a) => audits[a].displayValue);
  return { notas, bajas, tiempos };
};

let fallas = 0;
for (const ruta of paginas) {
  const medidas = [await medir(ruta)];
  if (medidas[0].notas.performance < MINIMOS.performance) while (medidas.length < INTENTOS) medidas.push(await medir(ruta));
  const { notas, bajas, tiempos } = medidas.sort((a, b) => a.notas.performance - b.notas.performance)[Math.floor(medidas.length / 2)];
  const bien = Object.entries(MINIMOS).every(([c, minimo]) => notas[c] >= minimo);
  if (!bien) fallas += 1;
  console.log(`${bien ? '✔' : '✘'} ${ruta}\n    velocidad ${notas.performance} · accesibilidad ${notas.accessibility} · buenas prácticas ${notas['best-practices']} · buscadores ${notas.seo}`);
  console.log(`    contenido ${tiempos[0]} · principal ${tiempos[1]} · bloqueo ${tiempos[2]} · saltos ${tiempos[3]}`);
  bajas.forEach((titulo) => console.log(`    - ${titulo}`));
}
chrome.kill();
console.log(fallas ? `\n${fallas} de ${paginas.length} páginas no llegan al mínimo` : `\n${paginas.length} páginas por encima del mínimo`);
process.exit(fallas ? 1 : 0);
