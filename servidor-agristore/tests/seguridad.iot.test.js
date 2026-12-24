// Pruebas del módulo IoT: autenticación del ESP32, validación de telemetría, historial y comandos.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testMac } from './helpers.js';
import { sentMessages } from '../src/libs/mqtt.js';
import { createDeviceAuth } from '../src/modules/iot/autenticar-dispositivo.middleware.js';

let request, stop;
const ctx = {};

const lectura = (mac, extra = {}) => ({
    macAddress: mac,
    temperatura: 24.5,
    humedad: 61,
    humedadSuelo: 47,
    ventanaAbierta: false,
    ventiladorActivo: true,
    ventiladorVelocidad: 180,
    riegoActivo: false,
    ...extra,
});

const crearDispositivo = async (token, name) => {
    const mac = testMac();
    const { body } = await request('POST', '/dispositivos', { token, body: { macAddress: mac, name } });
    return { mac, id: body._id };
};

before(async () => {
    ({ request, stop } = await startServer());
    ctx.ana = await createUserInDb({ role: 'cliente' });
    ctx.beto = await createUserInDb({ role: 'cliente' });
    ctx.anaToken = await login(request, ctx.ana.email);
    ctx.betoToken = await login(request, ctx.beto.email);
    ctx.legacy = await crearDispositivo(ctx.anaToken, 'Invernadero sin clave');
    ctx.conClave = await crearDispositivo(ctx.anaToken, 'Invernadero con clave');
    ctx.otro = await crearDispositivo(ctx.betoToken, 'Invernadero de Beto');
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('clave del dispositivo', () => {
    it('el dueño genera la clave y solo la ve una vez', async () => {
        const { status, body } = await request('POST', `/dispositivos/${ctx.conClave.id}/clave`, { token: ctx.anaToken });
        assert.equal(status, 201);
        assert.match(body.clave, /^agk_[\w-]{32}$/);
        ctx.clave = body.clave;

        const { body: dispositivo } = await request('GET', `/dispositivos/${ctx.conClave.id}`, { token: ctx.anaToken });
        assert.equal(dispositivo.hasKey, true);
        assert.equal(dispositivo.keyPrefix, ctx.clave.slice(0, 8));
        assert.ok(!JSON.stringify(dispositivo).includes(ctx.clave));
        assert.equal(dispositivo.keyHash, undefined);
    });

    it('otro usuario no puede generar ni revocar la clave', async () => {
        assert.equal((await request('POST', `/dispositivos/${ctx.conClave.id}/clave`, { token: ctx.betoToken })).status, 404);
        assert.equal((await request('DELETE', `/dispositivos/${ctx.conClave.id}/clave`, { token: ctx.betoToken })).status, 404);
    });

    it('la clave no se puede escribir por la edición del dispositivo', async () => {
        const { status } = await request('PUT', `/dispositivos/${ctx.legacy.id}`, { token: ctx.anaToken, body: { name: 'Nuevo nombre', keyHash: 'x', keyPrefix: 'agk_hack' } });
        assert.equal(status, 200);
        const { body } = await request('GET', `/dispositivos/${ctx.legacy.id}`, { token: ctx.anaToken });
        assert.equal(body.hasKey, false);
        assert.equal(body.name, 'Nuevo nombre');
    });
});

describe('telemetría del ESP32', () => {
    it('con su clave se acepta y actualiza lastSeenAt', async () => {
        const { status } = await request('POST', '/estado-dispositivo', { headers: { 'X-Device-Key': ctx.clave }, body: lectura(ctx.conClave.mac) });
        assert.equal(status, 201);
        const { body } = await request('GET', `/dispositivos/${ctx.conClave.id}`, { token: ctx.anaToken });
        assert.ok(body.lastSeenAt);
    });

    it('si el dispositivo tiene clave, sin cabecera se rechaza', async () => {
        const { status, body } = await request('POST', '/estado-dispositivo', { body: lectura(ctx.conClave.mac) });
        assert.equal(status, 401);
        assert.equal(body.code, 'DEVICE_KEY_REQUIRED');
    });

    it('una clave no sirve para otra MAC ni una clave inventada', async () => {
        const otraMac = await request('POST', '/estado-dispositivo', { headers: { 'X-Device-Key': ctx.clave }, body: lectura(ctx.otro.mac) });
        const inventada = await request('POST', '/estado-dispositivo', { headers: { 'X-Device-Key': 'agk_inventada' }, body: lectura(ctx.conClave.mac) });
        assert.equal(otraMac.status, 401);
        assert.equal(inventada.status, 401);
    });

    it('firmware sin clave: se acepta un dispositivo registrado y se marca como obsoleto', async () => {
        const { status, headers } = await request('POST', '/estado-dispositivo', { body: lectura(ctx.legacy.mac) });
        assert.equal(status, 201);
        assert.equal(headers.get('deprecation'), 'true');
    });

    it('se rechaza la telemetría de un dispositivo no registrado', async () => {
        const { status, body } = await request('POST', '/estado-dispositivo', { body: lectura(testMac()) });
        assert.equal(status, 403);
        assert.equal(body.code, 'DEVICE_NOT_REGISTERED');
    });

    it('con IOT_REQUIRE_DEVICE_KEY se rechaza el firmware sin clave', async () => {
        const out = { status: null, next: false };
        const req = { body: { macAddress: ctx.legacy.mac }, get: () => undefined };
        const res = { status(code) { out.status = code; return this; }, json() { return this; }, set() {} };
        await createDeviceAuth({ requireKey: true })(req, res, () => { out.next = true; });
        assert.equal(out.status, 401);
        assert.equal(out.next, false);
    });

    it('valida tipos y campos, y acepta números y booleanos enviados como texto', async () => {
        const texto = await request('POST', '/estado-dispositivo', {
            headers: { 'X-Device-Key': ctx.clave },
            body: lectura(ctx.conClave.mac, { temperatura: '25.1', riegoActivo: 'true', ventanaAbierta: 0 }),
        });
        assert.equal(texto.status, 201);

        const invalida = await request('POST', '/estado-dispositivo', { headers: { 'X-Device-Key': ctx.clave }, body: lectura(ctx.conClave.mac, { temperatura: 'caliente' }) });
        const faltante = await request('POST', '/estado-dispositivo', { headers: { 'X-Device-Key': ctx.clave }, body: { macAddress: ctx.conClave.mac } });
        const infinita = await request('POST', '/estado-dispositivo', { headers: { 'X-Device-Key': ctx.clave }, body: lectura(ctx.conClave.mac, { humedad: 1e9 }) });
        assert.equal(invalida.status, 400);
        assert.equal(faltante.status, 400);
        assert.equal(infinita.status, 400);
    });

    it('el historial guarda como máximo una lectura por minuto', async () => {
        const mac = ctx.legacy.mac;
        await request('POST', '/estado-dispositivo', { body: lectura(mac, { temperatura: 30 }) });
        await request('POST', '/estado-dispositivo', { body: lectura(mac, { temperatura: 31 }) });
        const { body: lecturas } = await request('GET', `/estado-dispositivo/${mac}`, { token: ctx.anaToken });
        assert.equal(lecturas.length, 1);
        const { body: ultimo } = await request('GET', `/estado-dispositivo/${mac}/ultimo`, { token: ctx.anaToken });
        assert.equal(ultimo.temperatura, 31);
    });

    it('las estadísticas diarias salen del historial', async () => {
        const { status, body } = await request('GET', `/estado-dispositivo/${ctx.conClave.mac}/estadisticas`, { token: ctx.anaToken });
        assert.equal(status, 200);
        assert.equal(body.length, 1);
        assert.equal(body[0].registros, 1);
        assert.equal(body[0].avgTemperatura, 24.5);
    });

    it('el ESP32 también se autentica para reportar acciones', async () => {
        const accion = { macAddress: ctx.conClave.mac, accion: 'riego', estadoAnterior: 'Inactivo', estadoNuevo: 'Activo' };
        assert.equal((await request('POST', '/historial-acciones', { body: accion })).status, 401);
        assert.equal((await request('POST', '/historial-acciones', { headers: { 'X-Device-Key': ctx.clave }, body: accion })).status, 201);
        assert.equal((await request('POST', '/historial-acciones', { headers: { 'X-Device-Key': ctx.clave }, body: { ...accion, accion: 'puerta' } })).status, 400);
    });
});

describe('datos para el panel', () => {
    it('la gráfica agrupa cada media hora, con mínimo y máximo, y deja vacío lo que el equipo no mide', async () => {
        const mac = ctx.otro.mac;
        const tramo = 30 * 60 * 1000;
        const base = Math.floor((Date.now() - 3 * 60 * 60 * 1000) / tramo) * tramo;
        const punto = (ms, temperatura) => ({ ts: new Date(base + ms), mac, temperatura, humedad: 60, humedadSuelo: 40 });
        await mongoose.model('Lectura').insertMany([
            punto(60_000, 20),
            punto(120_000, 30),
            punto(3 * tramo, 28),
            { ...punto(0, 99), ts: new Date(Date.now() - 30 * 60 * 60 * 1000) }, // de anteayer: no cuenta
        ]);
        const { status, body } = await request('GET', `/estado-dispositivo/${mac}/grafica`, { token: ctx.betoToken });
        assert.equal(status, 200);
        const { temperatura, luz } = body.medidas;
        assert.deepEqual(temperatura.puntos, [[new Date(base).toISOString(), 25], [new Date(base + 3 * tramo).toISOString(), 28]]);
        assert.deepEqual([temperatura.min, temperatura.max], [20, 30]);
        assert.equal(luz, null);
        assert.equal((await request('GET', `/estado-dispositivo/${mac}/grafica`, { token: ctx.anaToken })).status, 404);
    });

    it('un equipo que aún no envía datos responde vacío, no error', async () => {
        const { mac } = await crearDispositivo(ctx.betoToken, 'Recién agregado');
        const ultimo = await request('GET', `/estado-dispositivo/${mac}/ultimo`, { token: ctx.betoToken });
        assert.deepEqual([ultimo.status, ultimo.body], [200, null]);
        const historial = await request('GET', `/historial/${mac}`, { token: ctx.betoToken });
        assert.deepEqual([historial.status, historial.body], [200, []]);
    });

    it('la lista de dispositivos trae el último estado y cuánto hace que reportó', async () => {
        const { body } = await request('GET', `/usuarios/${ctx.ana.id}/dispositivos`, { token: ctx.anaToken });
        const conDatos = body.find((d) => d.macAddress === ctx.legacy.mac);
        assert.equal(conDatos.estado.temperatura, 31);
        assert.ok(conDatos.estado.hace >= 0 && conDatos.estado.hace < 60_000);
        assert.equal((await request('GET', `/usuarios/${ctx.ana.id}/dispositivos`, { token: ctx.betoToken })).status, 403);
    });

    it('un código ya registrado no se puede agregar otra vez', async () => {
        const { status, body } = await request('POST', '/dispositivos', { token: ctx.betoToken, body: { macAddress: ctx.legacy.mac, name: 'Ajeno' } });
        assert.equal(status, 409);
        assert.equal(body.code, 'DEVICE_TAKEN');
    });

    it('al quitar un equipo se borran sus datos: quien lo registre después no los ve', async () => {
        const { mac, id } = await crearDispositivo(ctx.anaToken, 'Se va');
        await request('POST', '/estado-dispositivo', { body: lectura(mac) });
        await request('POST', '/actuadores/control-actuador', { token: ctx.anaToken, body: { macAddress: mac, actuatorType: 'riego', command: 'activar' } });
        assert.equal((await request('DELETE', `/dispositivos/${id}`, { token: ctx.betoToken })).status, 404);
        assert.equal((await request('DELETE', `/dispositivos/${id}`, { token: ctx.anaToken })).status, 204);

        assert.equal((await request('POST', '/dispositivos', { token: ctx.betoToken, body: { macAddress: mac, name: 'De Beto' } })).status, 201);
        assert.equal((await request('GET', `/estado-dispositivo/${mac}/ultimo`, { token: ctx.betoToken })).body, null);
        assert.deepEqual((await request('GET', `/historial/${mac}`, { token: ctx.betoToken })).body, []);
        assert.deepEqual((await request('GET', `/estado-dispositivo/${mac}`, { token: ctx.betoToken })).body, []);
    });
});

describe('comandos desde el panel', () => {
    const enviar = (token, body) => request('POST', '/actuadores/control-actuador', { token, body });

    it('solo acepta los comandos válidos de cada actuador', async () => {
        const mac = ctx.legacy.mac;
        assert.equal((await enviar(ctx.anaToken, { macAddress: mac, actuatorType: 'servo', command: 'girar' })).status, 400);
        assert.equal((await enviar(ctx.anaToken, { macAddress: mac, actuatorType: 'velocidad', command: '300' })).status, 400);
        assert.equal((await enviar(ctx.anaToken, { macAddress: mac, actuatorType: 'velocidad', command: '12.5' })).status, 400);
        assert.equal((await enviar(ctx.anaToken, { macAddress: mac, actuatorType: 'ventilador/speed', command: '10' })).status, 400);
    });

    it('publica en los mismos tópicos que escucha el firmware', async () => {
        const mac = ctx.legacy.mac;
        sentMessages.length = 0;
        assert.equal((await enviar(ctx.anaToken, { macAddress: mac, actuatorType: 'ventilador', command: 'encender' })).status, 200);
        assert.equal((await enviar(ctx.anaToken, { macAddress: mac, actuatorType: 'velocidad', command: 200 })).status, 200);
        assert.deepEqual(sentMessages, [
            { topic: `mi/topico/ventilador1/${mac}`, message: 'encender' },
            { topic: `mi/topico/ventilador2/${mac}`, message: 'encender' },
            { topic: `mi/topico/ventilador/speed/${mac}`, message: '200' },
        ]);
    });

    it('cada comando queda en el historial una sola vez, con el usuario que lo envió', async () => {
        const mac = ctx.legacy.mac;
        await enviar(ctx.anaToken, { macAddress: mac, actuatorType: 'servo', command: 'abrir' });
        const docs = await mongoose.connection.db.collection('historialacciones').find({ macAddress: mac, origen: 'panel' }).toArray();
        const ventana = docs.filter((d) => d.accion === 'ventana');
        assert.equal(ventana.length, 1);
        assert.equal(ventana[0].estadoAnterior, 'Cerrada');
        assert.equal(ventana[0].estadoNuevo, 'abrir');
        assert.equal(String(ventana[0].usuario), ctx.ana.id);
        assert.equal(docs.filter((d) => d.accion === 'ventilador' && d.estadoNuevo === 'encender').length, 1);
    });

    it('el historial se filtra por acción y fecha, y va por páginas', async () => {
        const ver = (consulta) => request('GET', `/historial/${ctx.legacy.mac}${consulta}`, { token: ctx.anaToken });
        const riego = await ver('?accion=ventana');
        assert.deepEqual(riego.body.map((a) => [a.accion, a.estadoNuevo, a.origen]), [['ventana', 'abrir', 'panel']]);
        assert.equal(riego.body[0].usuario, undefined);
        const pagina = await ver('?page=1&limit=2');
        assert.equal(pagina.body.length, 2);
        assert.equal(pagina.headers.get('x-total-count'), '3');
        assert.equal((await ver(`?desde=${new Date(Date.now() + 60_000).toISOString()}`)).body.length, 0);
        assert.equal((await ver('?accion=puerta')).status, 400);
        assert.equal((await ver('?desde=ayer')).status, 400);
    });

    it('responde con la hora del servidor para saber si el equipo cumplió', async () => {
        const { body } = await enviar(ctx.anaToken, { macAddress: ctx.conClave.mac, actuatorType: 'riego', command: 'activar' });
        assert.ok(Math.abs(new Date(body.enviadoEn) - Date.now()) < 5000);
    });

    it('un cliente no envía comandos a un invernadero ajeno', async () => {
        const { status } = await enviar(ctx.anaToken, { macAddress: ctx.otro.mac, actuatorType: 'riego', command: 'activar' });
        assert.equal(status, 404);
    });
});
