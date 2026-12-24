// Pruebas de lo que usa el panel: categorías (orden, inicio, eliminar), contadores, cuentas, equipos,
// orden de los textos y permiso para subir fotos.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testName, testMac, testEmail, PASSWORD, RUN } from './helpers.js';
import { crearPermiso, firmar } from '../src/modules/imagenes/imagenes.controller.js';

let request, stop;
const ctx = {};
const id = (valor) => new mongoose.Types.ObjectId(valor);
const admin = (metodo, ruta, body) => request(metodo, ruta, { token: ctx.adminToken, body });

const crearCategoria = async (nombre, datos) => {
    const { status, body } = await admin('POST', '/categories', { name: testName(nombre), ...datos });
    assert.equal(status, 201, JSON.stringify(body));
    return body;
};
const crearProducto = async (nombre, category, datos) => {
    const { status, body } = await admin('POST', '/products', { name: testName(nombre), description: 'De prueba', category, price: 100, stock: 10, ...datos });
    assert.equal(status, 201, JSON.stringify(body));
    return body;
};
const listar = async () => (await request('GET', '/categories')).body;

before(async () => {
    ({ request, stop } = await startServer());
    ctx.admin = await createUserInDb({ role: 'admin' });
    ctx.ana = await createUserInDb();
    ctx.beto = await createUserInDb();
    ctx.adminToken = await login(request, ctx.admin.email);
    ctx.anaToken = await login(request, ctx.ana.email);
    ctx.betoToken = await login(request, ctx.beto.email);
});

after(async () => {
    await mongoose.connection.db.collection('faqs').deleteMany({ pregunta: new RegExp(`^TEST-${RUN}-`) });
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('categorías', () => {
    it('guarda descripción e imagen, y la lista dice cuántos productos tiene cada una', async () => {
        const c = await crearCategoria('Con foto', { description: 'Texto', image: 'https://res.cloudinary.com/x/image/upload/a.webp' });
        await crearProducto('Uno', c._id);
        await crearProducto('Dos', c._id);
        const guardada = (await listar()).find((x) => x._id === c._id);
        assert.equal(guardada.productos, 2);
        assert.equal(guardada.image, 'https://res.cloudinary.com/x/image/upload/a.webp');
        // Se puede vaciar la descripción y quitar la foto
        const { body } = await admin('PUT', `/categories/${c._id}`, { description: '', image: '' });
        assert.deepEqual([body.description, body.image, body.name], ['', '', c.name]);
    });

    it('solo acepta imágenes https o del propio sitio, y no guarda campos ajenos', async () => {
        for (const image of ['javascript:alert(1)', 'http://sitio.com/a.jpg', '/img/../secreto.png', 'data:image/svg+xml,<svg/>']) {
            assert.equal((await admin('POST', '/categories', { name: testName('Mala'), image })).status, 400, image);
        }
        const c = await crearCategoria('Limpia', { order: -5, productos: 99, _id: '0'.repeat(24) });
        assert.ok(c.order > 0);
        assert.notEqual(c._id, '0'.repeat(24));
    });

    it('un nombre repetido se rechaza aunque cambien mayúsculas o acentos', async () => {
        const c = await crearCategoria('Hidroponía');
        const { status, body } = await admin('POST', '/categories', { name: testName('HIDROPONIA') });
        assert.deepEqual([status, body.code], [409, 'CATEGORY_EXISTS']);
        // Su propio nombre no cuenta como repetido
        assert.equal((await admin('PUT', `/categories/${c._id}`, { name: testName('hidroponia') })).status, 200);
    });

    it('un id mal escrito es un error del pedido, no del servidor', async () => {
        for (const metodo of ['GET', 'PUT', 'DELETE']) {
            assert.equal((await admin(metodo, '/categories/no-es-un-id', metodo === 'PUT' ? { name: 'Algo' } : undefined)).status, 400, metodo);
            assert.equal((await admin(metodo, `/categories/${'a'.repeat(24)}`, metodo === 'PUT' ? { name: testName('Algo') } : undefined)).status, 404, metodo);
        }
    });

    it('lo nuevo entra al final y se puede cambiar el orden', async () => {
        const [a, b, c] = [await crearCategoria('Orden A'), await crearCategoria('Orden B'), await crearCategoria('Orden C')];
        const orden = async () => (await listar()).map((x) => x._id).filter((x) => [a._id, b._id, c._id].includes(x));
        assert.deepEqual(await orden(), [a._id, b._id, c._id]);
        assert.equal((await admin('PATCH', '/categories/order', { ids: [c._id, a._id, b._id] })).status, 204);
        assert.deepEqual(await orden(), [c._id, a._id, b._id]);
        assert.equal((await admin('PATCH', '/categories/order', { ids: [a._id, a._id] })).status, 400);
        assert.equal((await admin('PATCH', '/categories/order', { ids: [{ $ne: 1 }] })).status, 400);
    });

    it('en el inicio caben ocho', async () => {
        const creadas = [];
        let ultima;
        for (let i = 0; i < 9; i += 1) {
            ultima = await admin('POST', '/categories', { name: testName(`Inicio ${i}`), featured: true });
            if (ultima.status !== 201) break;
            creadas.push(ultima.body);
        }
        assert.deepEqual([ultima.status, ultima.body.code], [409, 'HOME_FULL']);
        const apagada = await crearCategoria('Apagada');
        assert.equal((await admin('PUT', `/categories/${apagada._id}`, { featured: true })).body.code, 'HOME_FULL');
        // Guardar una que ya está en el inicio sí se puede
        if (creadas[0]) assert.equal((await admin('PUT', `/categories/${creadas[0]._id}`, { featured: true, description: 'x' })).status, 200);
        await mongoose.connection.db.collection('categories').deleteMany({ _id: { $in: creadas.map((c) => id(c._id)) } });
    });

    it('con productos, no se elimina sin decir a cuál pasan; ninguno se pierde', async () => {
        const vieja = await crearCategoria('Se va');
        const destino = await crearCategoria('Se queda');
        const p = await crearProducto('Mudado', vieja._id);

        const sinDestino = await admin('DELETE', `/categories/${vieja._id}`);
        assert.deepEqual([sinDestino.status, sinDestino.body.code, sinDestino.body.productos], [409, 'CATEGORY_HAS_PRODUCTS', 1]);
        assert.equal((await admin('DELETE', `/categories/${vieja._id}?moverA=${vieja._id}`)).status, 400);
        assert.equal((await admin('DELETE', `/categories/${vieja._id}?moverA=${'b'.repeat(24)}`)).body.code, 'TARGET_NOT_FOUND');
        assert.equal((await request('GET', `/products/${p._id}`)).body.category._id, vieja._id);

        assert.equal((await admin('DELETE', `/categories/${vieja._id}?moverA=${destino._id}`)).status, 204);
        assert.equal((await request('GET', `/products/${p._id}`)).body.category._id, destino._id);
        assert.equal((await request('GET', `/categories/${vieja._id}`)).status, 404);
    });

    it('vacía se elimina sin más', async () => {
        const c = await crearCategoria('Vacía');
        assert.equal((await admin('DELETE', `/categories/${c._id}`)).status, 204);
    });
});

describe('productos por agotarse', () => {
    it('lowStock trae los de cinco o menos, de menos a más', async () => {
        const c = await crearCategoria('Existencias');
        const [seis, cinco, cero] = [await crearProducto('Seis', c._id, { stock: 6 }), await crearProducto('Cinco', c._id, { stock: 5 }), await crearProducto('Cero', c._id, { stock: 0 })];
        const pedir = async (q) => (await request('GET', `/products?category=${c._id}&sort=existencias&${q}`)).body.map((p) => p._id);
        assert.deepEqual(await pedir('lowStock=true'), [cero._id, cinco._id]);
        assert.deepEqual(await pedir('lowStock=true&inStock=true'), [cinco._id]);
        assert.deepEqual(await pedir(''), [cero._id, cinco._id, seis._id]);
    });
});

describe('contadores del menú', () => {
    it('cuenta pedidos por enviar, mensajes sin leer y productos por agotarse', async () => {
        const db = mongoose.connection.db;
        const antes = (await admin('GET', '/admin/pending')).body;
        await db.collection('mensajes').insertOne({ nombre: 'Prueba', email: testEmail('contacto'), asunto: 'Hola', mensaje: 'Texto de prueba', leido: false, createdAt: new Date() });
        const despues = (await admin('GET', '/admin/pending')).body;
        // Otras pruebas corren a la vez sobre la misma base: solo se asegura que el mensaje cuenta
        assert.ok(despues.mensajes >= 1);
        for (const clave of ['pedidos', 'mensajes', 'porAgotarse']) assert.ok(Number.isInteger(antes[clave]), clave);
    });
});

describe('solo para administradores', () => {
    it('un cliente no puede usar nada de esto; sin sesión tampoco', async () => {
        const rutas = [
            ['GET', '/admin/pending'],
            ['POST', '/images/permission', { carpeta: 'productos' }],
            ['PATCH', '/categories/order', { ids: ['a'.repeat(24)] }],
            ['PUT', `/categories/${'a'.repeat(24)}`, { name: 'Robada' }],
            ['DELETE', `/categories/${'a'.repeat(24)}`],
            ['PATCH', '/faqs/orden', { ids: ['a'.repeat(24)] }],
        ];
        for (const [metodo, ruta, body] of rutas) {
            assert.equal((await request(metodo, ruta, { token: ctx.anaToken, body })).status, 403, `${metodo} ${ruta}`);
            assert.equal((await request(metodo, ruta, { body })).status, 401, `${metodo} ${ruta} sin sesión`);
        }
    });
});

describe('subida de fotos', () => {
    const cuenta = { nube: 'tienda', clave: '123', secreto: 'muy-secreto' };

    it('la firma es la que pide Cloudinary', () => {
        // Ejemplo de su documentación
        assert.equal(firmar({ timestamp: 1315060510, public_id: 'sample_image', eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop' }, 'abcd'), 'bfd09f95f331f558cbd1320e67aa8d488770583e');
    });

    it('el permiso es para un archivo, no lleva la clave secreta y no permite reemplazar otro', () => {
        const ahora = Date.UTC(2026, 11, 23);
        const { url, campos } = crearPermiso(cuenta, 'categorias', ahora);
        assert.equal(url, 'https://api.cloudinary.com/v1_1/tienda/image/upload');
        assert.match(campos.public_id, /^agristore\/categorias\/[\da-f-]{36}$/);
        assert.equal(campos.asset_folder, 'agristore/categorias');
        assert.equal(crearPermiso(cuenta, 'productos', ahora).campos.asset_folder, 'agristore/productos');
        assert.equal(campos.overwrite, 'false');
        assert.equal(campos.timestamp, String(ahora / 1000));
        assert.ok(!JSON.stringify(campos).includes(cuenta.secreto));
        const { signature, api_key: _clave, ...firmados } = campos;
        const texto = `allowed_formats=${firmados.allowed_formats}&asset_folder=agristore/categorias&overwrite=false&public_id=${firmados.public_id}&timestamp=${firmados.timestamp}${cuenta.secreto}`;
        assert.equal(signature, crypto.createHash('sha1').update(texto).digest('hex'));
        assert.notEqual(campos.public_id, crearPermiso(cuenta, 'categorias', ahora).campos.public_id);
    });

    it('la carpeta no se puede inventar', async () => {
        assert.equal((await admin('POST', '/images/permission', { carpeta: '../otra' })).status, 400);
    });
});

describe('cuentas', () => {
    it('el correo se guarda en minúsculas y no se repite', async () => {
        const email = testEmail('Nueva.Persona');
        const datos = { realName: 'Nueva', lastName: 'Persona', phoneNumber: '2220000000', password: PASSWORD, role: 'cliente' };
        const { status, body } = await admin('POST', '/users', { ...datos, email: `  ${email.toUpperCase()} ` });
        assert.equal(status, 201);
        assert.equal(body.email, email.toLowerCase());
        assert.equal(body.password, undefined);
        assert.equal((await admin('POST', '/users', { ...datos, email: email.toUpperCase() })).body.code, 'EMAIL_IN_USE');
        assert.ok(await login(request, email.toLowerCase()));
    });

    it('nadie se quita a sí mismo el permiso de administrar', async () => {
        const { status, body } = await admin('PUT', `/users/${ctx.admin.id}`, { role: 'cliente' });
        assert.deepEqual([status, body.code], [400, 'SELF_ROLE']);
        assert.equal((await admin('PUT', `/users/${ctx.admin.id}`, { role: 'admin', realName: 'Mismo' })).status, 200);
    });

    it('al eliminar una cuenta, su equipo queda sin dueño y otra persona lo puede registrar sin ver sus datos', async () => {
        const clara = await createUserInDb();
        const claraToken = await login(request, clara.email);
        const mac = testMac();
        assert.equal((await request('POST', '/dispositivos', { token: claraToken, body: { macAddress: mac, name: 'Vivero' } })).status, 201);
        await request('POST', '/estado-dispositivo', {
            body: { macAddress: mac, temperatura: 25, humedad: 50, humedadSuelo: 40, ventanaAbierta: false, ventiladorActivo: false, ventiladorVelocidad: 0, riegoActivo: false },
        });
        assert.equal((await admin('DELETE', `/users/${clara.id}`)).status, 204);

        const equipo = (await admin('GET', '/dispositivos')).body.find((d) => d.macAddress === mac);
        assert.equal(equipo.user, null);
        assert.equal(equipo.estado.temperatura, 25);

        assert.equal((await request('POST', '/dispositivos', { token: ctx.anaToken, body: { macAddress: mac, name: 'De Ana' } })).status, 201);
        assert.equal((await request('GET', `/estado-dispositivo/${mac}/ultimo`, { token: ctx.anaToken })).body, null);
        assert.equal((await request('POST', '/dispositivos', { token: ctx.betoToken, body: { macAddress: mac, name: 'De Beto' } })).body.code, 'DEVICE_TAKEN');
    });

    it('la lista de equipos dice de quién son, sin datos de más', async () => {
        const equipo = (await admin('GET', '/dispositivos')).body.find((d) => d.user?._id === ctx.ana.id);
        assert.deepEqual(Object.keys(equipo.user).sort(), ['_id', 'email', 'lastName', 'realName']);
    });

    it('el pedido de una cuenta eliminada se conserva: lo ve la administración y nadie más', async () => {
        const { insertedId } = await mongoose.connection.db.collection('pedidos').insertOne({
            numero: testName('PEDIDO'),
            user: id(ctx.beto.id),
            items: [{ product: id('c'.repeat(24)), name: 'Algo', unitPrice: 10, quantity: 1, subtotal: 10 }],
            subtotal: 10,
            envio: 150,
            total: 160,
            direccion: { nombre: 'Beto', telefono: '2220000000', calle: 'Calle 1', ciudad: 'Puebla', estado: 'Puebla', cp: '72000' },
            estado: 'pagado',
            historial: [{ estado: 'pagado', fecha: new Date() }],
            createdAt: new Date(),
        });
        assert.equal((await admin('DELETE', `/users/${ctx.beto.id}`)).status, 204);
        const visto = await admin('GET', `/orders/${insertedId}`);
        assert.deepEqual([visto.status, visto.body.user], [200, null]);
        assert.equal((await request('GET', `/orders/${insertedId}`, { token: ctx.anaToken })).status, 404);
        await mongoose.connection.db.collection('pedidos').deleteOne({ _id: insertedId });
    });
});

describe('orden de los textos', () => {
    it('una pregunta nueva entra al final y la lista se puede reordenar', async () => {
        const crear = async (n) => (await admin('POST', '/faqs', { pregunta: testName(n), respuesta: 'Respuesta', tema: 'Prueba' })).body;
        const [a, b] = [await crear('¿Primera?'), await crear('¿Segunda?')];
        assert.ok(b.orden > a.orden);
        const orden = async () => (await admin('GET', '/faqs/todos')).body.map((p) => p._id).filter((x) => [a._id, b._id].includes(x));
        assert.deepEqual(await orden(), [a._id, b._id]);
        assert.equal((await admin('PATCH', '/faqs/orden', { ids: [b._id, a._id] })).status, 204);
        assert.deepEqual(await orden(), [b._id, a._id]);
        assert.equal((await admin('PATCH', '/faqs/orden', { ids: ['d'.repeat(24)] })).status, 404);
    });
});
