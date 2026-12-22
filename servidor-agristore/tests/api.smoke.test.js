// Pruebas de humo de la API. Levantan la app en un puerto aleatorio y usan la base
// configurada en .env (usar siempre la base de desarrollo, nunca la de producción).
//   npm test

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import app from '../src/app.js';

let server;
let base;

before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
});

const request = async (method, path, { body, headers } = {}) => {
    const res = await fetch(base + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body,
    });
    return { status: res.status, body: await res.json().catch(() => null) };
};

describe('salud del servicio', () => {
    it('GET /health informa la API y la base de datos', async () => {
        const { status, body } = await request('GET', '/health');
        assert.equal(status, 200);
        assert.equal(body.status, 'ok');
        assert.equal(body.db, 'conectada');
        assert.ok(['en espera', 'conectado', 'conectando'].includes(body.mqtt));
    });
});

describe('manejo de errores', () => {
    it('una ruta inexistente responde 404 en JSON', async () => {
        const { status, body } = await request('GET', '/no-existe');
        assert.equal(status, 404);
        assert.equal(body.code, 'NOT_FOUND');
    });

    it('un JSON mal formado responde 400', async () => {
        const { status, body } = await request('POST', '/login', { body: '{mal json' });
        assert.equal(status, 400);
        assert.equal(body.code, 'INVALID_JSON');
    });

    it('un origen no permitido por CORS responde 403', async () => {
        const { status, body } = await request('GET', '/products', {
            headers: { Origin: 'https://origen-no-permitido.example' },
        });
        assert.equal(status, 403);
        assert.equal(body.code, 'CORS_NOT_ALLOWED');
    });

    it('la ruta comodín PUT /api/:id ya no existe', async () => {
        const { status } = await request('PUT', '/cualquier-cosa', { body: '{}' });
        assert.equal(status, 404);
    });
});

describe('rutas públicas', () => {
    for (const path of ['/products', '/categories', '/marcas', '/faqs', '/misiones', '/visiones', '/politicas']) {
        it(`GET ${path} responde una lista`, async () => {
            const { status, body } = await request('GET', path);
            assert.equal(status, 200);
            assert.ok(Array.isArray(body));
        });
    }
});

describe('validación y autenticación', () => {
    it('el registro sin datos devuelve los mensajes de validación en español', async () => {
        const { status, body } = await request('POST', '/register', { body: '{}' });
        assert.equal(status, 400);
        assert.equal(body.code, 'VALIDATION_ERROR');
        assert.ok(body.errors.includes('El correo es requerido'));
    });

    it('una ruta protegida sin token responde 401', async () => {
        const { status, body } = await request('GET', '/profile');
        assert.equal(status, 401);
        assert.equal(body.code, 'NO_TOKEN');
    });

    it('un token alterado responde 401', async () => {
        const { status, body } = await request('GET', '/profile', {
            headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6IjEifQ.firma-falsa' },
        });
        assert.equal(status, 401);
        assert.equal(body.code, 'INVALID_TOKEN');
    });

    it('/api/actuadores solo expone control-actuador', async () => {
        const { status } = await request('GET', '/actuadores/dispositivos');
        assert.equal(status, 404);
    });
});
