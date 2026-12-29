// Pruebas de lo legal: aceptación de los términos, datos del responsable, conteo anónimo de lo que
// pasa en la tienda, y que las páginas de privacidad y cookies digan los plazos que cumple el sistema.
// Los conteos se revisan en 2018: ningún otro archivo de pruebas usa ese año.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testEmail, testName, PASSWORD } from './helpers.js';
import * as plazos from '../../cliente-agristore/src/lib/legal.js';
import { COSTO_ENVIO, ENVIO_GRATIS_DESDE } from '../src/modules/pedidos/pedidos.controller.js';
import * as formato from '../../cliente-agristore/src/lib/formato.js';
import Conteo, { EVENTOS } from '../src/modules/medicion/conteo.model.js';
import { diaDe } from '../src/modules/reportes/periodos.js';
import Mensaje from '../src/modules/contacto/mensaje.model.js';
import { LECTURA_RETENCION_DIAS } from '../src/modules/iot/lectura.model.js';
import { ACCESS_MINUTOS, REFRESH_DIAS } from '../src/libs/sesion.js';

let request, stop;
const ctx = {};
const coleccion = (nombre) => mongoose.connection.db.collection(nombre);
const id = (x) => new mongoose.Types.ObjectId(x);

before(async () => {
    ({ request, stop } = await startServer());
    ctx.admin = await createUserInDb({ role: 'admin' });
    ctx.ana = await createUserInDb();
    ctx.adminToken = await login(request, ctx.admin.email);
    ctx.anaToken = await login(request, ctx.ana.email);
});

after(async () => {
    await coleccion('datoslegales').deleteMany({ user: id(ctx.admin.id) });
    await coleccion('conteos').deleteMany({ dia: /^2018-/ });
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('aceptación de los términos', () => {
    const datos = () => ({ email: testEmail('terminos'), password: PASSWORD, realName: 'Eva', lastName: 'Lopez', phoneNumber: '5512345678' });

    it('sin aceptarlos no se crea la cuenta', async () => {
        for (const terminos of [undefined, '', true, false, 'sí', '2026-12-29; drop', '29/12/2026']) {
            const cuenta = datos();
            const { status, body } = await request('POST', '/register', { body: { ...cuenta, terminos } });
            assert.deepEqual([status, body.code], [400, 'VALIDATION_ERROR'], String(terminos));
            assert.equal(await coleccion('users').countDocuments({ email: cuenta.email }), 0);
        }
    });

    it('guarda la versión que se aceptó y cuándo, con la hora del servidor', async () => {
        const cuenta = datos();
        const antes = Date.now();
        const { status, body } = await request('POST', '/register', { body: { ...cuenta, terminos: '2026-12-29', fecha: '2001-01-01' } });
        assert.equal(status, 201);
        assert.equal(body.terminos, undefined);
        const { terminos } = await coleccion('users').findOne({ email: cuenta.email });
        assert.equal(terminos.version, '2026-12-29');
        assert.ok(terminos.fecha.getTime() >= antes - 1000 && terminos.fecha.getTime() <= Date.now());
    });

    it('nadie cambia después lo que aceptó, ni un administrador lo acepta por otra persona', async () => {
        await request('PUT', `/users/${ctx.ana.id}`, { token: ctx.anaToken, body: { terminos: { version: '2030-01-01' }, realName: 'Anabel' } });
        const email = testEmail('alta');
        const alta = await request('POST', '/users', { token: ctx.adminToken, body: { ...datos(), email, terminos: '2026-12-29' } });
        assert.equal(alta.status, 201);
        for (const filtro of [{ _id: id(ctx.ana.id) }, { email }]) assert.equal((await coleccion('users').findOne(filtro)).terminos, undefined);
    });
});

describe('datos del responsable', () => {
    const datos = { nombre: 'Agro Pruebas SA de CV', domicilio: 'Calle 1, Centro, 72000 Puebla, Pue.', correo: 'LEGAL@agristore.test', telefono: '222 000 0000' };

    it('solo administración los escribe', async () => {
        assert.equal((await request('POST', '/datos-legales', { body: datos })).status, 401);
        assert.equal((await request('POST', '/datos-legales', { token: ctx.anaToken, body: datos })).status, 403);
    });

    it('no se guardan incompletos ni con un correo o teléfono que no sirven', async () => {
        for (const mal of [{ nombre: '' }, { domicilio: undefined }, { correo: 'legal' }, { telefono: '' }, { telefono: '123' }, { nombre: 'x'.repeat(161) }]) {
            const { status } = await request('POST', '/datos-legales', { token: ctx.adminToken, body: { ...datos, ...mal } });
            assert.equal(status, 400, JSON.stringify(mal));
        }
    });

    it('cualquiera los lee, sin saber quién los guardó', async () => {
        const creado = await request('POST', '/datos-legales', { token: ctx.adminToken, body: datos });
        assert.equal(creado.status, 201, JSON.stringify(creado.body));
        const { body } = await request('GET', '/datos-legales');
        const mio = body.find((d) => d._id === creado.body._id);
        assert.equal(mio.correo, 'legal@agristore.test');
        assert.equal(mio.user, undefined);
    });
});

describe('conteo de la tienda', () => {
    it('cuenta sin guardar nada de quien lo envía', async () => {
        const hoy = { dia: diaDe(new Date()), evento: 'carrito' };
        const antes = (await Conteo.findOne(hoy).lean())?.veces ?? 0;
        // Varios a la vez no se pisan
        const respuestas = await Promise.all(
            Array.from({ length: 8 }, () => request('POST', '/eventos', { token: ctx.anaToken, body: { evento: 'carrito', user: ctx.ana.id, producto: 'x', veces: 500 } })),
        );
        assert.deepEqual(new Set(respuestas.map((r) => r.status)), new Set([204]));
        const guardado = await Conteo.findOne(hoy).lean();
        assert.equal(guardado.veces, antes + 8);
        assert.deepEqual(Object.keys(guardado).sort(), ['__v', '_id', 'dia', 'evento', 'veces'].filter((k) => k in guardado).sort());
        assert.equal(await Conteo.countDocuments(hoy), 1);
        await Conteo.updateOne(hoy, { $inc: { veces: -8 } });
    });

    it('rechaza lo que no se cuenta', async () => {
        for (const evento of [undefined, '', 'compra', { $ne: null }, ['carrito']]) {
            assert.equal((await request('POST', '/eventos', { body: { evento } })).status, 400, JSON.stringify(evento));
        }
    });

    it('el reporte suma solo los días del periodo', async () => {
        await Conteo.insertMany([
            { dia: '2018-01-01', evento: 'producto', veces: 40 },
            { dia: '2018-12-31', evento: 'producto', veces: 2 },
            { dia: '2018-06-10', evento: 'pedido', veces: 3 },
        ]);
        const { body } = await request('GET', '/reports/summary?periodo=2018', { token: ctx.adminToken });
        assert.deepEqual(body.visitas, { producto: 42, carrito: 0, pedido: 3, registro: 0 });
        const siguiente = await request('GET', '/reports/summary?periodo=2017', { token: ctx.adminToken });
        assert.deepEqual(siguiente.body.visitas, Object.fromEntries(EVENTOS.map((e) => [e, 0])));
    });
});

describe('cancelación de una cuenta', () => {
    it('sus reseñas quedan sin su nombre y las demás no cambian', async () => {
        const clara = await createUserInDb();
        const { insertedId } = await coleccion('products').insertOne({
            name: testName('reseñado'),
            price: 10,
            stock: 1,
            reviews: [clara.id, ctx.ana.id].map((user, i) => ({ _id: id(), user: id(user), userName: `Persona ${i}.`, rating: 5, comment: 'Bueno' })),
        });
        assert.equal((await request('DELETE', `/users/${clara.id}`, { token: ctx.adminToken })).status, 204);
        const { reviews } = await coleccion('products').findOne({ _id: insertedId });
        assert.deepEqual(reviews.map((r) => r.userName), [undefined, 'Persona 1.']);
        assert.equal(reviews[0].comment, 'Bueno');
    });
});

describe('las páginas legales dicen lo que hace el sistema', () => {
    it('plazos de conservación y costo de envío', () => {
        const mensajes = Mensaje.schema.indexes().find(([, o]) => o.expireAfterSeconds)[1].expireAfterSeconds / 86_400;
        assert.deepEqual(
            [plazos.DIAS_SESION, plazos.MINUTOS_ACCESO, plazos.DIAS_LECTURAS, plazos.DIAS_MENSAJES],
            [REFRESH_DIAS, ACCESS_MINUTOS, LECTURA_RETENCION_DIAS, mensajes],
        );
        assert.deepEqual([formato.COSTO_ENVIO, formato.ENVIO_GRATIS_DESDE], [COSTO_ENVIO, ENVIO_GRATIS_DESDE]);
    });
});
