// Lo que corre en Netlify: el paso de /api al servidor, el aviso de cambios y las cabeceras.
//   npm test
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import actualizar from '../netlify/functions/actualizar.js';
import api from '../netlify/edge-functions/api.js';
import { huellaDeGuion, politica } from '../publicar/cabeceras.js';
import { huellaDelCatalogo } from '../publicar/huella.js';

const IP = '203.0.113.10';

// Un servidor que anota lo que recibe y responde lo que diga `responder`
const levantar = async (responder) => {
  const recibidas = [];
  const servidor = createServer(async (req, res) => {
    const partes = [];
    for await (const parte of req) partes.push(parte);
    recibidas.push({ metodo: req.method, ruta: req.url, cabeceras: req.headers, cuerpo: Buffer.concat(partes).toString() });
    responder(req, res);
  });
  await new Promise((listo) => servidor.listen(0, '127.0.0.1', listo));
  return { origen: `http://127.0.0.1:${servidor.address().port}`, recibidas, cerrar: () => servidor.close() };
};

describe('paso de /api al servidor', () => {
  let servidor, variables;
  before(async () => {
    servidor = await levantar((req, res) => {
      res.setHeader('Set-Cookie', ['access=a; HttpOnly; Path=/api', 'refresh=r; HttpOnly; Path=/api/session']);
      if (req.url.includes('redirige')) return res.writeHead(302, { Location: 'https://otro.example/' }).end();
      return res.writeHead(req.url.includes('falla') ? 422 : 200, { 'Content-Type': 'application/json' }).end('{"ok":true}');
    });
    globalThis.Netlify = { env: { get: (nombre) => variables[nombre] } };
  });
  beforeEach(() => {
    variables = { API_ORIGIN: `${servidor.origen}/`, PROXY_SECRET: 'clave' };
    servidor.recibidas.length = 0;
  });
  after(() => {
    servidor.cerrar();
    delete globalThis.Netlify;
  });
  const llamar = (ruta, opciones) => api(new Request(`https://tienda.example${ruta}`, opciones), { ip: IP });

  it('pasa método, ruta, cuerpo y cookies, y devuelve las dos cookies de sesión', async () => {
    const respuesta = await llamar('/api/login?a=1&b=%C3%B1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: 'sesion=1', Origin: 'https://tienda.example' },
      body: '{"email":"a@b.mx"}',
    });
    const [{ metodo, ruta, cabeceras, cuerpo }] = servidor.recibidas;
    assert.deepEqual([metodo, ruta, cuerpo], ['POST', '/api/login?a=1&b=%C3%B1', '{"email":"a@b.mx"}']);
    assert.equal(cabeceras.cookie, 'sesion=1');
    assert.equal(cabeceras.origin, 'https://tienda.example');
    assert.equal(cabeceras.host, new URL(servidor.origen).host);
    assert.equal(respuesta.headers.getSetCookie().length, 2);
    assert.deepEqual(await respuesta.json(), { ok: true });
  });

  it('manda la dirección verdadera aunque la visita escriba otra', async () => {
    await llamar('/api/health', { headers: { 'x-proxy-ip': '1.1.1.1', 'x-proxy-clave': 'adivinada' } });
    const { cabeceras } = servidor.recibidas[0];
    assert.equal(cabeceras['x-proxy-ip'], IP);
    assert.equal(cabeceras['x-proxy-clave'], 'clave');
  });

  it('conserva los estados y no sigue redirecciones', async () => {
    assert.equal((await llamar('/api/falla')).status, 422);
    assert.equal((await llamar('/api/redirige')).status, 302);
  });

  it('sin servidor responde un error que la tienda sabe mostrar', async () => {
    variables.API_ORIGIN = 'http://127.0.0.1:1';
    const { mock } = await import('node:test');
    const consola = mock.method(console, 'error', () => {});
    const caido = await llamar('/api/health');
    consola.mock.restore();
    assert.equal(caido.status, 502);
    assert.equal((await caido.json()).code, 'SERVER_UNREACHABLE');
    variables.API_ORIGIN = undefined;
    assert.equal((await llamar('/api/health')).status, 503);
  });
});

describe('aviso de cambios en el catálogo', () => {
  const PRODUCTO = { _id: '1', name: 'Semilla', price: 50, stock: 8, updatedAt: 'ayer' };
  let producto, publicado, sitio, consola;
  before(async () => {
    sitio = await levantar((req, res) => {
      if (req.method === 'POST') return res.end();
      if (req.url === '/catalogo.txt') return publicado ? res.end(publicado) : res.writeHead(404).end();
      const lista = req.url.startsWith('/api/products') ? [producto] : [];
      return res.writeHead(200, { 'X-Total-Count': lista.length }).end(JSON.stringify(lista));
    });
  });
  beforeEach(async (t) => {
    producto = { ...PRODUCTO };
    publicado = await huellaDelCatalogo((ruta) => fetch(sitio.origen + ruta));
    sitio.recibidas.length = 0;
    consola = t.mock?.method(console, 'log', () => {});
    process.env.URL = sitio.origen;
    process.env.AVISO_PUBLICAR = `${sitio.origen}/aviso`;
  });
  afterEach(() => consola?.mock.restore());
  after(() => {
    sitio.cerrar();
    delete process.env.URL;
    delete process.env.AVISO_PUBLICAR;
  });
  const avisos = async () => {
    await actualizar();
    return sitio.recibidas.filter((r) => r.metodo === 'POST').length;
  };

  it('no publica si nada cambió, ni por vender una pieza', async () => {
    producto.stock = 7;
    producto.updatedAt = 'hoy';
    assert.equal(await avisos(), 0);
  });

  it('publica si cambia el precio, se agota o es la primera vez', async () => {
    producto.price = 60;
    assert.equal(await avisos(), 1);
    producto = { ...PRODUCTO, stock: 0 };
    assert.equal(await avisos(), 2);
    producto = { ...PRODUCTO };
    publicado = '';
    assert.equal(await avisos(), 3);
  });

  it('sin AVISO_PUBLICAR no hace nada', async () => {
    delete process.env.AVISO_PUBLICAR;
    assert.equal(await avisos(), 0);
  });
});

describe('política de seguridad', () => {
  it('permite el guion del inicio por su huella y ningún otro escrito en la página', () => {
    const reglas = Object.fromEntries(politica({ guiones: ['alert(1)'] }).split('; ').map((r) => r.split(/ (.*)/s)));
    assert.equal(huellaDeGuion('alert(1)'), "'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='");
    assert.ok(reglas['script-src'].includes(huellaDeGuion('alert(1)')));
    assert.ok(!/unsafe|\*|https:(\s|$)/.test(reglas['script-src']));
    assert.equal(reglas['frame-ancestors'], "'none'");
  });

  it('Cloudflare Web Analytics solo aparece si se usa', () => {
    assert.ok(!politica().includes('insights'));
    assert.ok(politica({ conMedicion: true }).includes('https://static.cloudflareinsights.com'));
  });
});
