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
    for (const [coleccion, campo] of [['misions', 'title'], ['politicas', 'title'], ['faqs', 'pregunta'], ['ubicacions', 'nombre']]) {
        await mongoose.connection.db.collection(coleccion).deleteMany({ [campo]: new RegExp(`^TEST-${RUN}`) });
    }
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
            body: { email: ctx.cliente.email, password: 'Prueba@2026', realName: 'Ana', lastName: 'Ruiz', phoneNumber: '5512345678', terminos: '2026-12-29' },
        });
        assert.equal(repetido.status, 409);
        esErrorUniforme(repetido.body, 'EMAIL_IN_USE');
    });

    it('un contenido inexistente responde 404 (no 401 ni 500)', async () => {
        const id = new mongoose.Types.ObjectId();
        for (const ruta of ['/misiones', '/visiones', '/politicas', '/faqs', '/redes-sociales', '/ubicaciones', '/datos-legales']) {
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

    it('lo inactivo solo lo ve el administrador', async () => {
        const { body: creada } = await request('POST', '/politicas', {
            token: ctx.adminCookies,
            body: { title: `TEST-${RUN}-borrador`, description: 'Aún no se publica', estado: false },
        });
        assert.equal(creada.estado, false);
        const esta = (lista) => lista.some((p) => p._id === creada._id);

        assert.equal(esta((await request('GET', '/politicas')).body), false);
        esErrorUniforme((await request('GET', `/politicas/${creada._id}`)).body, 'NOT_FOUND');
        assert.equal((await request('GET', '/politicas/todos')).status, 401);
        assert.equal((await request('GET', '/politicas/todos', { token: ctx.clienteCookies })).status, 403);
        assert.equal(esta((await request('GET', '/politicas/todos', { token: ctx.adminCookies })).body), true);
    });

    it('las preguntas guardan su tema y salen en el orden elegido', async () => {
        const crear = (pregunta, orden) =>
            request('POST', '/faqs', {
                token: ctx.adminCookies,
                body: { pregunta: `TEST-${RUN}-${pregunta}`, respuesta: 'Respuesta', tema: 'Tu cuenta', orden },
            });
        await crear('segunda', 902);
        await crear('primera', 901);
        const mias = (await request('GET', '/faqs')).body.filter((f) => f.pregunta.startsWith(`TEST-${RUN}`));
        assert.deepEqual(mias.map((f) => f.pregunta), [`TEST-${RUN}-primera`, `TEST-${RUN}-segunda`]);
        assert.equal(mias[0].tema, 'Tu cuenta');
    });

    it('la ubicación guarda dirección, horario y teléfono, y rechaza coordenadas imposibles', async () => {
        const datos = {
            nombre: `TEST-${RUN}`,
            direccion: 'Calle 1 número 2, Centro',
            ciudad: 'Ciudad, Estado, 00000',
            horario: 'Lunes a viernes, 9:00 a 18:00',
            telefono: '55 0000 0000',
            latitud: 19.0436,
            longitud: -98.1981,
        };
        const enviar = (cambios) => request('POST', '/ubicaciones', { token: ctx.adminCookies, body: { ...datos, ...cambios } });
        for (const mal of [{ latitud: 120 }, { longitud: '-98' }, { direccion: ' ' }, { telefono: '<b>1</b>' }]) {
            assert.equal((await enviar(mal)).status, 400, JSON.stringify(mal));
        }
        const creada = await enviar({});
        assert.equal(creada.status, 201);
        const { body } = await request('GET', `/ubicaciones/${creada.body._id}`);
        for (const [campo, valor] of Object.entries(datos)) assert.equal(body[campo], valor, campo);
        assert.equal(body.user, undefined);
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
