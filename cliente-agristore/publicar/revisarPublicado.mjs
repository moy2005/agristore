// Revisa la tienda ya publicada: HTTPS, cabeceras, conexión con el servidor y que nada interno quede a la vista.
//   npm run revisar-publicado -- https://tu-sitio.netlify.app https://tu-servidor.vercel.app
// Solo lee: no crea cuentas ni pedidos.
import { huellaDelCatalogo } from './huella.js';
import { huellaDeGuion } from './cabeceras.js';

const [sitio, servidor] = process.argv.slice(2).map((d) => d.replace(/\/+$/, ''));
if (!sitio || !servidor) {
  console.error('Uso: npm run revisar-publicado -- https://tu-sitio.netlify.app https://tu-servidor.vercel.app');
  process.exit(1);
}

let fallas = 0;
const revisar = async (que, prueba) => {
  let problema;
  try {
    problema = await prueba();
  } catch (error) {
    problema = error.cause?.code ?? error.message;
  }
  if (problema) fallas += 1;
  console.log(problema ? `✖ ${que}\n    ${problema}` : `✔ ${que}`);
};
const pedir = (direccion, opciones) => fetch(direccion, { redirect: 'manual', signal: AbortSignal.timeout(30_000), ...opciones });
const mandar = (origen) =>
  pedir(`${sitio}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origen }, body: '{"email":"revision@agristore.test","password":"x"}' });

console.log(`Tienda: ${sitio}\nServidor: ${servidor}\n`);

await revisar('El servidor responde y tiene base de datos', async () => {
  const respuesta = await pedir(`${servidor}/api/health`);
  if (!respuesta.ok) return `respondió ${respuesta.status}. Revisa las variables y los registros en Vercel, y el acceso por IP en Atlas`;
  return undefined;
});

await revisar('La tienda llega al servidor y manda la dirección de quien visita', async () => {
  const respuesta = await pedir(`${sitio}/api/health`);
  if (!respuesta.ok) return `respondió ${respuesta.status}. Revisa API_ORIGIN en Netlify`;
  return (await respuesta.json()).via === 'tienda' ? undefined : 'PROXY_SECRET no es la misma en Netlify y en Vercel';
});

await revisar('Los formularios aceptan a la tienda y exigen la verificación anti-bots', async () => {
  const { code } = await (await mandar(new URL(sitio).origin)).json();
  if (code === 'CAPTCHA_REQUIRED') return undefined;
  if (code === 'CAPTCHA_UNAVAILABLE') return 'falta TURNSTILE_SECRET_KEY en Vercel';
  return `respondió ${code}. Revisa que FRONTEND_URL en Vercel sea ${new URL(sitio).origin}`;
});

await revisar('El servidor rechaza a otros sitios', async () => {
  const { status } = await mandar('https://otro-sitio.example');
  return status === 403 ? undefined : `respondió ${status} a otro origen`;
});

await revisar('Todo va por HTTPS', async () => {
  for (const direccion of [sitio, servidor]) {
    if (!direccion.startsWith('https:')) return `${direccion} no usa https`;
    const respuesta = await pedir(direccion.replace('https:', 'http:'));
    if (![301, 308].includes(respuesta.status) || !respuesta.headers.get('Location')?.startsWith('https:')) return `${direccion}: http no lleva a https (${respuesta.status})`;
  }
  return undefined;
});

await revisar('Cabeceras de seguridad en todas las páginas', async () => {
  const esperadas = ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy'];
  for (const ruta of ['/', '/catalog', '/login', '/admin', '/no-existe']) {
    const { headers, status } = await pedir(sitio + ruta);
    const faltan = esperadas.filter((nombre) => !headers.has(nombre));
    if (faltan.length) return `${ruta}: falta ${faltan.join(', ')}`;
    if (status !== (ruta === '/no-existe' ? 404 : 200)) return `${ruta} respondió ${status}`;
  }
  return undefined;
});

await revisar('La política de seguridad permite el guion del inicio', async () => {
  const respuesta = await pedir(sitio);
  const reglas = respuesta.headers.get('content-security-policy') ?? '';
  const guiones = [...(await respuesta.text()).matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!guiones.length) return 'el inicio se publicó sin contenido. Revisa API_ORIGIN y vuelve a publicar';
  return guiones.every((guion) => reglas.includes(huellaDeGuion(guion))) ? undefined : 'la huella del guion no coincide';
});

await revisar('No se ven archivos internos', async () => {
  // Un archivo que no existe responde 404 en la tienda y un JSON con 404 en el servidor
  const internos = ['/.env', '/.env.produccion', '/.git/config', '/package.json', '/netlify.toml', '/vercel.json', '/src/config/env.js', '/api/index.js', '/scripts/seed.js'];
  const vistos = await Promise.all([sitio, servidor].flatMap((d) => internos.map(async (ruta) => ((await pedir(d + ruta)).status === 404 ? null : d + ruta))));
  return vistos.filter(Boolean).join(', ') || undefined;
});

await revisar('El mapa del sitio usa la dirección publicada', async () => {
  const primera = (await (await pedir(`${sitio}/sitemap.xml`)).text()).match(/<loc>(.*?)<\/loc>/)?.[1];
  return primera?.startsWith(sitio) ? undefined : `dice ${primera}. Revisa SITE_URL en Netlify`;
});

await revisar('Lo publicado está al día con el catálogo', async () => {
  const publicada = (await (await pedir(`${sitio}/catalogo.txt`)).text()).trim();
  return publicada === (await huellaDelCatalogo((ruta) => pedir(sitio + ruta))) ? undefined : 'cambió algo desde la última publicación: vuelve a publicar en Netlify';
});

console.log(fallas ? `\n${fallas} por corregir.` : '\nTodo en orden.');
process.exitCode = fallas ? 1 : 0;
