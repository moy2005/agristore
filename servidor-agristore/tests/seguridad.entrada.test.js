// Pruebas de la capa de entrada: inyección NoSQL, tamaño del cuerpo, cabeceras y límite de intentos.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, testEmail } from './helpers.js';

let request, stop;

before(async () => {
    ({ request, stop } = await startServer());
});

after(async () => {
    await stop();
    await mongoose.disconnect();
});

describe('inyección NoSQL', () => {
    for (const body of [
        { email: { $ne: null }, password: { $ne: null } },
        { email: { $gt: '' }, password: { $gt: '' } },
        { email: 'a@b.com', password: 'x', 'perfil.role': 'admin' },
    ]) {
        it(`rechaza ${JSON.stringify(body)}`, async () => {
            const { status, body: res } = await request('POST', '/login', { body });
            assert.equal(status, 400);
            assert.equal(res.code, 'INVALID_INPUT');
        });
    }

    it('los tipos incorrectos no llegan a la base de datos', async () => {
        const { status } = await request('POST', '/forgot-password', { body: { email: ['a@b.com'] } });
        assert.equal(status, 400);
    });
});

describe('cuerpo y cabeceras', () => {
    it('rechaza cuerpos de más de 100 KB', async () => {
        const { status, body } = await request('POST', '/login', { body: { email: 'x'.repeat(200_000) } });
        assert.equal(status, 413);
        assert.equal(body.code, 'PAYLOAD_TOO_LARGE');
    });

    it('envía cabeceras de seguridad y oculta X-Powered-By', async () => {
        const { headers } = await request('GET', '/health');
        assert.equal(headers.get('x-powered-by'), null);
        assert.equal(headers.get('x-content-type-options'), 'nosniff');
        assert.equal(headers.get('x-robots-tag'), 'noindex');
        assert.match(headers.get('strict-transport-security') ?? '', /max-age=\d+/);
        assert.ok(headers.get('content-security-policy'));
    });
});

describe('límite de intentos', () => {
    it('bloquea el inicio de sesión tras 10 intentos fallidos', async () => {
        const body = { email: testEmail('fuerza-bruta'), password: 'Incorrecta@1' };
        for (let i = 0; i < 10; i++) {
            assert.equal((await request('POST', '/login', { body })).status, 401);
        }
        const bloqueado = await request('POST', '/login', { body });
        assert.equal(bloqueado.status, 429);
        assert.equal(bloqueado.body.code, 'RATE_LIMITED');
    });
});
