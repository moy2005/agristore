// Pruebas de autorización: cada rol solo puede hacer lo que le corresponde.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testEmail, testMac, testName, PASSWORD } from './helpers.js';

let request, stop;
const ctx = {};

before(async () => {
    ({ request, stop } = await startServer());
    ctx.admin = await createUserInDb({ role: 'admin' });
    ctx.ana = await createUserInDb({ role: 'cliente' });
    ctx.beto = await createUserInDb({ role: 'cliente' });
    ctx.adminToken = await login(request, ctx.admin.email);
    ctx.anaToken = await login(request, ctx.ana.email);
    ctx.betoToken = await login(request, ctx.beto.email);

    ctx.mac = testMac();
    const { status, body } = await request('POST', '/dispositivos', {
        token: ctx.anaToken,
        body: { macAddress: ctx.mac, name: 'Invernadero de prueba' },
    });
    assert.equal(status, 201);
    ctx.deviceId = body._id;
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('registro y roles', () => {
    it('el registro público ignora role: "admin" y crea un cliente', async () => {
        const email = testEmail('escalada');
        const reg = await request('POST', '/register', {
            body: { email, password: PASSWORD, realName: 'Eva', lastName: 'Lopez', phoneNumber: '5512345678', terminos: '2026-12-29', role: 'admin' },
        });
        assert.equal(reg.status, 201);
        const token = await login(request, email);
        const profile = await request('GET', '/profile', { token });
        assert.equal(profile.body.role, 'cliente');
    });

    it('acepta nombres con acentos y ñ, y rechaza símbolos y etiquetas', async () => {
        const datos = { password: PASSWORD, phoneNumber: '5512345678', terminos: '2026-12-29' };
        const bien = await request('POST', '/register', { body: { ...datos, email: testEmail('acentos'), realName: 'José Ángel', lastName: "Peña O'Farrill" } });
        assert.equal(bien.status, 201, JSON.stringify(bien.body));
        for (const realName of ['<b>Eva</b>', '$ne', '12345', '   ']) {
            const mal = await request('POST', '/register', { body: { ...datos, email: testEmail('simbolos'), realName, lastName: 'Lopez' } });
            assert.equal(mal.status, 400, realName);
        }
    });

    it('un cliente no puede darse el rol de administrador', async () => {
        const { status } = await request('PUT', `/users/${ctx.ana.id}`, { token: ctx.anaToken, body: { role: 'admin' } });
        assert.equal(status, 403);
    });
});

describe('gestión de usuarios', () => {
    it('un cliente no puede listar usuarios', async () => {
        assert.equal((await request('GET', '/users', { token: ctx.anaToken })).status, 403);
    });

    it('un cliente no puede leer ni editar a otro usuario (IDOR)', async () => {
        assert.equal((await request('GET', `/users/${ctx.beto.id}`, { token: ctx.anaToken })).status, 403);
        assert.equal((await request('PUT', `/users/${ctx.beto.id}`, { token: ctx.anaToken, body: { realName: 'X' } })).status, 403);
    });

    it('leer un usuario sin sesión responde 401', async () => {
        assert.equal((await request('GET', `/users/${ctx.ana.id}`)).status, 401);
    });

    it('un cliente no puede eliminar usuarios', async () => {
        assert.equal((await request('DELETE', `/users/${ctx.beto.id}`, { token: ctx.anaToken })).status, 403);
    });

    it('un administrador sí puede listar usuarios', async () => {
        const { status, body } = await request('GET', '/users', { token: ctx.adminToken });
        assert.equal(status, 200);
        assert.ok(Array.isArray(body));
    });
});

describe('contenido administrable', () => {
    it('un cliente no puede crear categorías', async () => {
        const { status } = await request('POST', '/categories', { token: ctx.anaToken, body: { name: testName('cat'), description: 'x' } });
        assert.equal(status, 403);
    });

    it('un cliente no puede crear preguntas frecuentes', async () => {
        const { status } = await request('POST', '/faqs', { token: ctx.anaToken, body: { pregunta: 'x', respuesta: 'y' } });
        assert.equal(status, 403);
    });

    it('un administrador sí puede crear categorías', async () => {
        const { status } = await request('POST', '/categories', { token: ctx.adminToken, body: { name: testName('cat'), description: 'x' } });
        assert.equal(status, 201);
    });
});

describe('dispositivos IoT', () => {
    it('la lista completa de dispositivos es solo para administradores', async () => {
        assert.equal((await request('GET', '/dispositivos')).status, 401);
        assert.equal((await request('GET', '/dispositivos', { token: ctx.anaToken })).status, 403);
        assert.equal((await request('GET', '/dispositivos', { token: ctx.adminToken })).status, 200);
    });

    it('un cliente no ve, edita ni borra dispositivos ajenos', async () => {
        assert.equal((await request('GET', `/dispositivos/${ctx.deviceId}`, { token: ctx.betoToken })).status, 404);
        assert.equal((await request('PUT', `/dispositivos/${ctx.deviceId}`, { token: ctx.betoToken, body: { name: 'robado' } })).status, 404);
        assert.equal((await request('DELETE', `/dispositivos/${ctx.deviceId}`, { token: ctx.betoToken })).status, 404);
    });

    it('un cliente no lee la telemetría ni el historial de un dispositivo ajeno', async () => {
        assert.equal((await request('GET', `/estado-dispositivo/${ctx.mac}/ultimo`, { token: ctx.betoToken })).status, 404);
        assert.equal((await request('GET', `/historial/${ctx.mac}`, { token: ctx.betoToken })).status, 404);
    });

    it('un cliente no lista los dispositivos de otro usuario', async () => {
        assert.equal((await request('GET', `/usuarios/${ctx.ana.id}/dispositivos`, { token: ctx.betoToken })).status, 403);
        assert.equal((await request('GET', `/usuarios/${ctx.ana.id}/dispositivos`, { token: ctx.anaToken })).status, 200);
    });

    it('un cliente no puede reasignarse un dispositivo ajeno ni reasignar el suyo', async () => {
        const { status } = await request('PUT', `/dispositivos/${ctx.deviceId}`, { token: ctx.anaToken, body: { user: ctx.beto.id } });
        assert.equal(status, 403);
    });

    it('los comandos a actuadores requieren sesión, propiedad y un actuador válido', async () => {
        const cmd = { macAddress: ctx.mac, actuatorType: 'riego', command: 'activar' };
        assert.equal((await request('POST', '/actuadores/control-actuador', { body: cmd })).status, 401);
        assert.equal((await request('POST', '/actuadores/control-actuador', { token: ctx.betoToken, body: cmd })).status, 404);
        assert.equal(
            (await request('POST', '/actuadores/control-actuador', { token: ctx.anaToken, body: { ...cmd, actuatorType: '#' } })).status,
            400,
        );
        assert.equal((await request('POST', '/actuadores/control-actuador', { token: ctx.anaToken, body: cmd })).status, 200);
    });

    it('ya no existen rutas para publicar en el broker directamente', async () => {
        for (const path of ['/publish', '/subscribe', '/connect']) {
            assert.equal((await request('POST', path, { token: ctx.anaToken, body: { topic: 'x', message: 'y' } })).status, 404);
        }
    });
});
