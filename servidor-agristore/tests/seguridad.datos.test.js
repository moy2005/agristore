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
        body: { email: ctx.email, password: PASSWORD, realName: 'Luz', lastName: 'Mora', phoneNumber: '5512345678', secretWord: 'Girasol 7' },
    });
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
    it('la contraseña y la palabra secreta se guardan con hash bcrypt', async () => {
        const doc = await mongoose.connection.db.collection('users').findOne({ email: ctx.email });
        assert.match(doc.password, /^\$2[aby]\$/);
        assert.match(doc.secretWord, /^\$2[aby]\$/);
    });
});

describe('respuestas', () => {
    it('login, perfil, verify y usuarios no devuelven campos sensibles', async () => {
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

describe('palabra secreta', () => {
    it('acepta la palabra correcta sin importar mayúsculas ni espacios', async () => {
        const { status } = await request('POST', '/verify-keyword', { body: { email: ctx.email, secretWord: '  girasol 7 ' } });
        assert.equal(status, 200);
    });

    it('rechaza una palabra incorrecta', async () => {
        const { status } = await request('POST', '/verify-keyword', { body: { email: ctx.email, secretWord: 'otra' } });
        assert.equal(status, 401);
    });
});

describe('actualización de perfil', () => {
    it('los campos vacíos del formulario no borran la palabra secreta', async () => {
        const { status } = await request('PUT', `/users/${ctx.id}`, { token: ctx.token, body: { realName: 'Luz Elena', secretWord: '' } });
        assert.equal(status, 200);
        const ok = await request('POST', '/verify-keyword', { body: { email: ctx.email, secretWord: 'Girasol 7' } });
        assert.equal(ok.status, 200);
    });

    it('cambiar la contraseña exige la contraseña actual', async () => {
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
