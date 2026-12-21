// Pruebas del verificador de Cloudflare Turnstile.
// Las primeras usan un verificador simulado; la última llama a Cloudflare con sus claves de prueba
// oficiales (omítela sin conexión con OFFLINE=1).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTurnstile } from '../src/middlewares/turnstile.middleware.js';

const TEST_PASS = '1x0000000000000000000000000000000AA';
const TEST_FAIL = '2x0000000000000000000000000000000AA';

// Ejecuta el middleware con una petición mínima y devuelve el resultado
const run = async (middleware, token) => {
    const out = { next: false, status: null, body: null };
    const req = { ip: '203.0.113.7', get: (name) => (name === 'cf-turnstile-response' ? token : undefined) };
    const res = {
        status(code) { out.status = code; return this; },
        json(body) { out.body = body; return this; },
    };
    await middleware(req, res, () => { out.next = true; });
    return out;
};

const fakeVerify = (result) => async () => result;

describe('Turnstile con verificador simulado', () => {
    it('sin clave secreta se omite en desarrollo', async () => {
        const out = await run(createTurnstile({ secret: '', env: 'development' })('login'), undefined);
        assert.equal(out.next, true);
    });

    it('sin clave secreta en producción responde 503', async () => {
        const out = await run(createTurnstile({ secret: '', env: 'production' })('login'), 'x');
        assert.equal(out.status, 503);
        assert.equal(out.body.code, 'CAPTCHA_UNAVAILABLE');
    });

    it('sin token responde 400', async () => {
        const out = await run(createTurnstile({ secret: 's', env: 'production', verify: fakeVerify({ success: true, action: 'login' }) })('login'), undefined);
        assert.equal(out.status, 400);
        assert.equal(out.body.code, 'CAPTCHA_REQUIRED');
    });

    it('rechaza tokens enormes sin llamar a Cloudflare', async () => {
        let called = false;
        const verify = async () => { called = true; return { success: true, action: 'login' }; };
        const out = await run(createTurnstile({ secret: 's', env: 'production', verify })('login'), 'x'.repeat(5000));
        assert.equal(out.status, 400);
        assert.equal(called, false);
    });

    it('acepta un token válido con la misma acción', async () => {
        const out = await run(createTurnstile({ secret: 's', env: 'production', verify: fakeVerify({ success: true, action: 'login' }) })('login'), 'tok');
        assert.equal(out.next, true);
    });

    it('rechaza un token de otra página (acción distinta)', async () => {
        const out = await run(createTurnstile({ secret: 's', env: 'production', verify: fakeVerify({ success: true, action: 'login' }) })('register'), 'tok');
        assert.equal(out.status, 403);
        assert.equal(out.body.code, 'CAPTCHA_FAILED');
    });

    it('rechaza un token inválido o ya usado', async () => {
        const out = await run(createTurnstile({ secret: 's', env: 'production', verify: fakeVerify({ success: false, 'error-codes': ['timeout-or-duplicate'] }) })('login'), 'tok');
        assert.equal(out.status, 403);
    });

    it('en producción no acepta resultados de claves de prueba', async () => {
        const result = { success: true, metadata: { result_with_testing_key: true } };
        const prod = await run(createTurnstile({ secret: 's', env: 'production', verify: fakeVerify(result) })('login'), 'tok');
        const dev = await run(createTurnstile({ secret: 's', env: 'development', verify: fakeVerify(result) })('login'), 'tok');
        assert.equal(prod.status, 403);
        assert.equal(dev.next, true);
    });

    it('si Cloudflare no responde, falla cerrado con 503', async () => {
        const verify = async () => { throw new Error('timeout'); };
        const out = await run(createTurnstile({ secret: 's', env: 'production', verify })('login'), 'tok');
        assert.equal(out.status, 503);
    });
});

describe('Turnstile contra Cloudflare (claves de prueba)', { skip: process.env.OFFLINE === '1' }, () => {
    it('la clave que siempre aprueba deja pasar y la que siempre falla bloquea', async () => {
        const ok = await run(createTurnstile({ secret: TEST_PASS, env: 'development' })('login'), 'XXXX.DUMMY.TOKEN.XXXX');
        const ko = await run(createTurnstile({ secret: TEST_FAIL, env: 'development' })('login'), 'XXXX.DUMMY.TOKEN.XXXX');
        assert.equal(ok.next, true);
        assert.equal(ko.status, 403);
    });
});
