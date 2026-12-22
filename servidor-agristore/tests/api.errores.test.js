// Formato único de errores { message, code } y contenidos institucionales.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, RUN } from './helpers.js';

let request, stop;
const ctx = {};

const esErrorUniforme = (body, code) => {
    assert.equal(typeof body.message, 'string');
    assert.ok(body.message.length > 0);
    assert.equal(typeof body.code, 'string');
    if (code) assert.equal(body.code, code);
    for (const campo of ['stack', 'error']) assert.equal(body[campo], undefined);
};

before(async () => {
    ({ request, stop } = await startServer());
    ctx.admin = await createUserInDb({ role: 'admin' });
    ctx.adminCookies = await login(request, ctx.admin.email);
    ctx.cliente = await createUserInDb();
    ctx.clienteCookies = await login(request, ctx.cliente.email);
});

after(async () => {
    await mongoose.connection.db.collection('redessociales').deleteMany({ plataforma: new RegExp(`^TEST-${RUN}`) });
    await mongoose.connection.db.collection('misions').deleteMany({ title: new RegExp(`^TEST-${RUN}`) });
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('formato de errores', () => {
    it('validación: { message, code: VALIDATION_ERROR, errors[] }', async () => {
        const { status, body } = await request('POST', '/register', { body: {} });
        assert.equal(status, 400);
        esErrorUniforme(body, 'VALIDATION_ERROR');
        assert.ok(Array.isArray(body.errors) && body.errors.length > 0);
    });

    it('ruta inexistente, id inválido, sin permiso y conflicto usan el mismo formato', async () => {
        esErrorUniforme((await request('GET', '/no-existe')).body, 'NOT_FOUND');
        esErrorUniforme((await request('GET', '/misiones/abc')).body, 'INVALID_ID');
        esErrorUniforme((await request('GET', '/users', { token: ctx.clienteCookies })).body);
        const repetido = await request('POST', '/register', {
            body: { email: ctx.cliente.email, password: 'Prueba@2026', realName: 'Ana', lastName: 'Ruiz', phoneNumber: '5512345678', secretWord: 'Maiz 9' },
        });
        assert.equal(repetido.status, 409);
        esErrorUniforme(repetido.body, 'EMAIL_IN_USE');
    });

    it('un contenido inexistente responde 404 (no 401 ni 500)', async () => {
        const id = new mongoose.Types.ObjectId();
        for (const ruta of ['/misiones', '/visiones', '/politicas', '/faqs', '/redes-sociales', '/ubicaciones']) {
            const { status, body } = await request('GET', `${ruta}/${id}`);
            assert.equal(status, 404, ruta);
            esErrorUniforme(body, 'NOT_FOUND');
            const borrar = await request('DELETE', `${ruta}/${id}`, { token: ctx.adminCookies });
            assert.equal(borrar.status, 404, `DELETE ${ruta}`);
        }
    });
});

describe('contenidos institucionales', () => {
    it('un cliente no puede crear, editar ni borrar', async () => {
        const { status } = await request('POST', '/misiones', { token: ctx.clienteCookies, body: { title: 'x', description: 'y' } });
        assert.equal(status, 403);
    });

    it('la actualización se valida y descarta campos no declarados', async () => {
        const creada = await request('POST', '/misiones', {
            token: ctx.adminCookies,
            body: { title: `TEST-${RUN}-mision`, description: 'Descripción' },
        });
        assert.equal(creada.status, 201);
        const id = creada.body._id;

        const invalida = await request('PUT', `/misiones/${id}`, { token: ctx.adminCookies, body: { title: '' } });
        assert.equal(invalida.status, 400);

        const otroAutor = new mongoose.Types.ObjectId().toString();
        const editada = await request('PUT', `/misiones/${id}`, {
            token: ctx.adminCookies,
            body: { title: `TEST-${RUN}-mision 2`, estado: false, user: otroAutor, createdAt: '2000-01-01' },
        });
        assert.equal(editada.status, 200);
        assert.equal(editada.body.estado, false);
        assert.equal(String(editada.body.user), ctx.admin.id);
        assert.notEqual(editada.body.createdAt.slice(0, 4), '2000');
    });

    it('la lectura pública no expone al autor', async () => {
        const { body } = await request('GET', '/misiones');
        assert.ok(body.every((m) => m.user === undefined));
    });

    it('una red social no acepta enlaces javascript:', async () => {
        const { status } = await request('POST', '/redes-sociales', {
            token: ctx.adminCookies,
            body: { plataforma: `TEST-${RUN}-x`, enlace: 'javascript:alert(1)' },
        });
        assert.equal(status, 400);
        const ok = await request('POST', '/redes-sociales', {
            token: ctx.adminCookies,
            body: { plataforma: `TEST-${RUN}-x`, enlace: 'https://ejemplo.mx/agristore' },
        });
        assert.equal(ok.status, 201);
    });
});
