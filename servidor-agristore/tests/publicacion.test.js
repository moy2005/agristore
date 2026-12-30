// Lo que solo ocurre con el servidor publicado: la tienda llega a través de Netlify y Vercel detiene el
// proceso entre peticiones.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { crearPublicador } from '../src/libs/mqtt.js';
import { crearIpReal } from '../src/middlewares/ip-real.middleware.js';
import { startServer } from './helpers.js';

const CLAVE = process.env.PROXY_SECRET;

describe('dirección de quien visita', () => {
    let request, stop;
    before(async () => {
        ({ request, stop } = await startServer());
    });
    after(async () => {
        await stop();
        await mongoose.disconnect();
    });

    // El límite general cuenta por IP: lo que queda dice a quién se le contó la petición
    const quedan = async (headers) => {
        const res = await request('GET', '/health', { headers });
        return Number(res.headers.get('ratelimit').match(/r=(\d+)/)[1]);
    };

    it('cada visitante de la tienda tiene su propia cuenta', async () => {
        const ana = { 'x-proxy-clave': CLAVE, 'x-proxy-ip': '203.0.113.10' };
        const luis = { 'x-proxy-clave': CLAVE, 'x-proxy-ip': '2001:db8:1::5' };
        const primera = await quedan(ana);
        assert.equal(await quedan(ana), primera - 1);
        assert.equal(await quedan(luis), primera);
        assert.equal((await request('GET', '/health', { headers: ana })).body.via, 'tienda');
        assert.equal((await request('GET', '/health')).body.via, 'directo');
    });

    it('sin la clave no se puede fingir otra dirección para saltarse los límites', async () => {
        const antes = await quedan({});
        assert.equal(await quedan({ 'x-proxy-ip': '203.0.113.77' }), antes - 1);
        assert.equal(await quedan({ 'x-proxy-ip': '203.0.113.78', 'x-proxy-clave': 'otra' }), antes - 2);
        assert.equal(await quedan({ 'x-proxy-ip': 'no-es-una-ip', 'x-proxy-clave': CLAVE }), antes - 3);
    });

    it('la clave no sigue hacia las rutas ni los registros', () => {
        const req = { headers: { 'x-proxy-clave': 'c', 'x-proxy-ip': '203.0.113.10', 'x-forwarded-for': '198.51.100.1' } };
        crearIpReal({ clave: 'c', env: 'production' })(req, {}, () => {});
        assert.deepEqual(req, { headers: { 'x-forwarded-for': '203.0.113.10' }, porLaTienda: true });
    });

    it('sin clave configurada todo se ignora', () => {
        const req = { headers: { 'x-proxy-clave': '', 'x-proxy-ip': '203.0.113.10', 'x-forwarded-for': '198.51.100.1' } };
        crearIpReal({ clave: '', env: 'development' })(req, {}, () => {});
        assert.deepEqual(req, { headers: { 'x-forwarded-for': '198.51.100.1' }, porLaTienda: false });
    });
});

describe('conexión con el broker', () => {
    // Un broker que confirma, falla o calla, según `modo`
    const preparar = (modo) => {
        const clientes = [];
        let reloj = 0;
        const publicador = crearPublicador({
            esperaMs: 20,
            vigenciaMs: 1000,
            ahora: () => reloj,
            conectar: () => {
                const cliente = {
                    connected: true,
                    cerrado: false,
                    end: () => (cliente.cerrado = true),
                    publish: (topico, mensaje, opciones, listo) => {
                        if (modo.valor !== 'calla') setImmediate(listo, modo.valor === 'falla' ? new Error('sin permiso') : null);
                    },
                };
                clientes.push(cliente);
                return cliente;
            },
        });
        return { publicador, clientes, avanzar: (ms) => (reloj += ms) };
    };

    it('reutiliza la conexión reciente y abre otra después de una pausa', async () => {
        const { publicador, clientes, avanzar } = preparar({ valor: 'confirma' });
        assert.equal(publicador.estado(), 'idle');
        await publicador.publicar('t', '1');
        avanzar(900);
        await publicador.publicar('t', '1');
        assert.equal(clientes.length, 1);
        avanzar(1001);
        await publicador.publicar('t', '1');
        assert.equal(clientes.length, 2);
        assert.equal(clientes[0].cerrado, true);
        assert.equal(publicador.estado(), 'connected');
    });

    it('un comando que falló no puede salir más tarde: la conexión se cierra', async () => {
        for (const valor of ['calla', 'falla']) {
            const modo = { valor };
            const { publicador, clientes } = preparar(modo);
            await assert.rejects(publicador.publicar('t', 'ON'));
            assert.equal(clientes[0].cerrado, true);
            modo.valor = 'confirma';
            await publicador.publicar('t', 'OFF');
            assert.equal(clientes.length, 2);
        }
    });
});
