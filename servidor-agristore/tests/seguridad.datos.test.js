// Pruebas de datos sensibles: qué se guarda con hash y qué nunca sale en las respuestas.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cookiesDe, cleanup, testEmail, testMac, PASSWORD } from './helpers.js';

let request, stop;
const ctx = {};
const SENSITIVE = ['password', 'secretWord', 'verificationCode'];
const assertNoSensitive = (obj, where) => {
    const text = JSON.stringify(obj);
    for (const key of SENSITIVE) assert.ok(!text.includes(`"${key}"`), `${where} expone ${key}`);
};

before(async () => {
    ({ request, stop } = await startServer());
    ctx.email = testEmail('datos');
    const reg = await request('POST', '/register', {
        body: { email: ctx.email, password: PASSWORD, realName: 'Luz', lastName: 'Mora', phoneNumber: '5512345678', terminos: '2026-12-29' },
    });
    ctx.registro = reg;
    assert.equal(reg.status, 201);
    const res = await request('POST', '/login', { body: { email: ctx.email, password: PASSWORD } });
    ctx.loginBody = res.body;
    ctx.token = cookiesDe(res.headers);
    ctx.id = res.body.id;
    ctx.admin = await createUserInDb({ role: 'admin' });
    ctx.adminToken = await login(request, ctx.admin.email);
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('almacenamiento', () => {
    it('la contraseña se guarda con hash bcrypt', async () => {
        const doc = await mongoose.connection.db.collection('users').findOne({ email: ctx.email });
        assert.match(doc.password, /^\$2[aby]\$/);
    });
});

describe('respuestas', () => {
    it('login, perfil, verify y usuarios no devuelven campos sensibles', async () => {
        assertNoSensitive(ctx.registro.body, 'register');
        assertNoSensitive(ctx.loginBody, 'login');
        assert.equal(ctx.loginBody.token, undefined, 'el token no viaja en el cuerpo');
        assertNoSensitive((await request('GET', '/profile', { token: ctx.token })).body, 'profile');
        assertNoSensitive((await request('GET', '/verify', { token: ctx.token })).body, 'verify');
        assertNoSensitive((await request('GET', `/users/${ctx.id}`, { token: ctx.token })).body, 'users/:id');
        assertNoSensitive((await request('GET', '/users', { token: ctx.adminToken })).body, 'users');
    });

    it('los dispositivos con el usuario poblado tampoco exponen datos sensibles', async () => {
        await request('POST', '/dispositivos', { token: ctx.token, body: { macAddress: testMac(), name: 'Sensor' } });
        assertNoSensitive((await request('GET', '/dispositivos', { token: ctx.adminToken })).body, 'dispositivos');
    });
});

describe('registro', () => {
    it('deja la sesión abierta con la cuenta nueva', async () => {
        const { status, body } = await request('GET', '/profile', { token: cookiesDe(ctx.registro.headers) });
        assert.equal(status, 200);
        assert.equal(body.email, ctx.email);
        assert.equal(body.role, 'cliente');
    });
});

describe('palabra secreta retirada', () => {
    it('ya no hay una ruta para recuperar la cuenta con ella', async () => {
        const { status } = await request('POST', '/verify-keyword', { body: { email: ctx.email, secretWord: 'girasol' } });
        assert.equal(status, 404);
    });

    it('si alguien la envía no se guarda, y el hash de una cuenta antigua no sale en las respuestas', async () => {
        const users = mongoose.connection.db.collection('users');
        const id = new mongoose.Types.ObjectId(ctx.id);
        await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { secretWord: 'girasol' } });
        assert.equal((await users.findOne({ _id: id })).secretWord, undefined);

        await users.updateOne({ _id: id }, { $set: { secretWord: '$2b$10$antigua' } });
        assertNoSensitive((await request('GET', `/users/${ctx.id}`, { token: ctx.token })).body, 'users/:id');
        assertNoSensitive((await request('GET', '/users', { token: ctx.adminToken })).body, 'users');
        await users.updateOne({ _id: id }, { $unset: { secretWord: '' } });
    });
});

describe('actualización de perfil', () => {
    it('los campos vacíos del formulario no borran datos', async () => {
        const { status } = await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { realName: 'Luz Elena', phoneNumber: '' } });
        assert.equal(status, 200);
        const { body } = await request('GET', '/profile', { token: ctx.token });
        assert.equal(body.realName, 'Luz Elena');
        assert.equal(body.phoneNumber, '5512345678');
    });

    it('cambiar la contraseña exige la contraseña actual', async () => {
        const correo = await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { email: testEmail('otro') } });
        assert.equal(correo.body.code, 'INVALID_PASSWORD', 'cambiar el correo también la pide');
        assert.equal((await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { email: ctx.email, realName: 'Luz' } })).status, 200, 'el mismo correo no cuenta como cambio');

        const sinActual = await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { newPassword: 'Nueva@2026x' } });
        assert.equal(sinActual.status, 400);
        const malActual = await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { currentPassword: 'Otra@2026x', newPassword: 'Nueva@2026x' } });
        assert.equal(malActual.status, 400);
    });

    it('con la contraseña actual correcta se cambia y se puede iniciar sesión con la nueva', async () => {
        const { status } = await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { currentPassword: PASSWORD, newPassword: 'Nueva@2026x' } });
        assert.equal(status, 200);
        assert.ok(await login(request, ctx.email, 'Nueva@2026x'));
    });

    it('la nueva contraseña debe cumplir la política', async () => {
        const { status } = await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { currentPassword: 'Nueva@2026x', newPassword: 'corta' } });
        assert.equal(status, 400);
    });
});
