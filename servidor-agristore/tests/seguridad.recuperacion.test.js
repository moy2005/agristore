// Pruebas de recuperación de contraseña: enlaces de un solo uso y respuestas que no revelan cuentas.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { transporter } from '../src/libs/mailer.js';
import { startServer, createUserInDb, login, cleanup, testEmail } from './helpers.js';

let request, stop;
const ctx = {};

// El enlace solo llega por correo: se lee del último mensaje enviado
const correos = [];
const enviar = transporter.sendMail.bind(transporter);
transporter.sendMail = (mensaje) => {
    correos.push(mensaje);
    return enviar(mensaje);
};
// Ojo con el límite de 5 correos por hora al agregar pruebas
const pedirEnlace = async () => {
    const { status, body } = await request('POST', '/forgot-password', { body: { email: ctx.user.email } });
    assert.equal(status, 200);
    const mensaje = correos.at(-1);
    assert.equal(mensaje.to, ctx.user.email);
    const token = mensaje.html.match(/\/reset-password\/([\w-]+)"/)[1];
    assert.ok(!JSON.stringify(body).includes(token), 'el enlace no viaja en la respuesta');
    return token;
};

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
});

describe('enlace de restablecimiento', () => {
    it('un token de sesión no sirve como enlace de restablecimiento', async () => {
        assert.equal((await request('GET', `/verifyToken/${ctx.sessionToken}`)).status, 400);
        const { status } = await request('POST', '/reset-password', { body: { token: ctx.sessionToken, newPassword: 'Robada@2026x' } });
        assert.equal(status, 400);
    });

    it('el enlace funciona una sola vez y no sirve como token de sesión', async () => {
        const token = await pedirEnlace();
        // En la base solo queda el hash del token
        assert.equal(await mongoose.connection.db.collection('passwordresets').findOne({ tokenHash: token }), null);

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
        const anterior = await pedirEnlace();
        const nuevo = await pedirEnlace();
        assert.equal((await request('GET', `/verifyToken/${anterior}`)).status, 400);
        assert.equal((await request('GET', `/verifyToken/${nuevo}`)).status, 200);
    });
});
