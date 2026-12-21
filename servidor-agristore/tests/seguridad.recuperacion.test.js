// Pruebas de recuperación de contraseña: enlaces de un solo uso y respuestas que no revelan cuentas.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testEmail } from './helpers.js';

let request, stop;
const ctx = {};

const tokenFromUrl = (url) => url.split('/reset-password/')[1];

before(async () => {
    ({ request, stop } = await startServer());
    ctx.user = await createUserInDb({ role: 'cliente' });
    ctx.sessionToken = await login(request, ctx.user.email);
});

after(async () => {
    await cleanup();
    await mongoose.disconnect();
    await stop();
});

describe('respuestas sin enumeración de cuentas', () => {
    it('forgot-password responde igual exista o no la cuenta', async () => {
        const existe = await request('POST', '/forgot-password', { body: { email: ctx.user.email } });
        const noExiste = await request('POST', '/forgot-password', { body: { email: testEmail('fantasma') } });
        assert.equal(existe.status, 200);
        assert.equal(noExiste.status, 200);
        assert.equal(existe.body.message, noExiste.body.message);
    });

    it('verify-keyword responde igual si la cuenta no existe o la palabra es incorrecta', async () => {
        const noExiste = await request('POST', '/verify-keyword', { body: { email: testEmail('fantasma'), secretWord: 'palabra secreta' } });
        const incorrecta = await request('POST', '/verify-keyword', { body: { email: ctx.user.email, secretWord: 'otra palabra' } });
        assert.equal(noExiste.status, 401);
        assert.equal(incorrecta.status, 401);
        assert.equal(noExiste.body.message, incorrecta.body.message);
    });
});

describe('enlace de restablecimiento', () => {
    it('un token de sesión no sirve como enlace de restablecimiento', async () => {
        assert.equal((await request('GET', `/verifyToken/${ctx.sessionToken}`)).status, 400);
        const { status } = await request('POST', '/reset-password', { body: { token: ctx.sessionToken, newPassword: 'Robada@2026x' } });
        assert.equal(status, 400);
    });

    it('el enlace funciona una sola vez y no sirve como token de sesión', async () => {
        const { body } = await request('POST', '/verify-keyword', { body: { email: ctx.user.email, secretWord: 'Palabra Secreta' } });
        const token = tokenFromUrl(body.URL);

        assert.equal((await request('GET', `/verifyToken/${token}`)).status, 200);
        assert.equal((await request('GET', '/profile', { token })).status, 401);

        const primero = await request('POST', '/reset-password', { body: { token, newPassword: 'Nueva@2026x' } });
        assert.equal(primero.status, 200);
        assert.ok(await login(request, ctx.user.email, 'Nueva@2026x'));

        const segundo = await request('POST', '/reset-password', { body: { token, newPassword: 'Otra@2026xx' } });
        assert.equal(segundo.status, 400);
        assert.equal((await request('GET', `/verifyToken/${token}`)).status, 400);
    });

    it('pedir un enlace nuevo invalida el anterior', async () => {
        const a = await request('POST', '/verify-keyword', { body: { email: ctx.user.email, secretWord: 'palabra secreta' } });
        const b = await request('POST', '/verify-keyword', { body: { email: ctx.user.email, secretWord: 'palabra secreta' } });
        assert.equal((await request('GET', `/verifyToken/${tokenFromUrl(a.body.URL)}`)).status, 400);
        assert.equal((await request('GET', `/verifyToken/${tokenFromUrl(b.body.URL)}`)).status, 200);
    });

    it('en la base solo se guarda el hash del token', async () => {
        const { body } = await request('POST', '/verify-keyword', { body: { email: ctx.user.email, secretWord: 'palabra secreta' } });
        const token = tokenFromUrl(body.URL);
        const found = await mongoose.connection.db.collection('passwordresets').findOne({ tokenHash: token });
        assert.equal(found, null);
    });
});
