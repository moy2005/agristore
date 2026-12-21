// Pruebas de catálogo, reseñas y ventas: precios del servidor, stock atómico y datos expuestos.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testName } from './helpers.js';

let request, stop;
const ctx = {};

const crearProducto = async (datos) => {
    const { status, body } = await request('POST', '/products', {
        token: ctx.adminToken,
        body: { description: 'Producto de prueba', category: ctx.categoria, marca: ctx.marca, price: 100, stock: 10, ...datos },
    });
    assert.equal(status, 201, JSON.stringify(body));
    return body;
};

before(async () => {
    ({ request, stop } = await startServer());
    ctx.admin = await createUserInDb({ role: 'admin' });
    ctx.ana = await createUserInDb({ role: 'cliente' });
    ctx.beto = await createUserInDb({ role: 'cliente' });
    ctx.adminToken = await login(request, ctx.admin.email);
    ctx.anaToken = await login(request, ctx.ana.email);
    ctx.betoToken = await login(request, ctx.beto.email);

    ctx.categoria = (await request('POST', '/categories', { token: ctx.adminToken, body: { name: testName('Fertilizantes'), description: 'x' } })).body._id;
    ctx.categoria2 = (await request('POST', '/categories', { token: ctx.adminToken, body: { name: testName('Semillas'), description: 'x' } })).body._id;
    ctx.marca = (await request('POST', '/marcas', { token: ctx.adminToken, body: { name: testName('Marca'), description: 'x' } })).body._id;

    ctx.urea = await crearProducto({ name: testName('Urea granulada 46%'), description: 'Fertilizante nitrogenado de alta concentración', price: 450, stock: 3 });
    ctx.tomate = await crearProducto({ name: testName('Semilla de tomate saladette'), category: ctx.categoria2, price: 89.9, stock: 0 });
    ctx.sustrato = await crearProducto({ name: testName('Sustrato de coco'), price: 210, stock: 50 });
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('productos', () => {
    it('no se pueden escribir rating ni reseñas al crear o editar', async () => {
        const { body } = await request('PUT', `/products/${ctx.sustrato._id}`, {
            token: ctx.adminToken,
            body: { rating: 5, reviews: [{ user: ctx.ana.id, rating: 5, comment: 'falsa' }], price: 220 },
        });
        assert.equal(body.price, 220);
        assert.equal(body.rating, 0);
        assert.equal(body.reviews.length, 0);
    });

    it('acepta lo que envían los formularios del panel: casillas de imagen vacías y referencias pobladas', async () => {
        const creado = await crearProducto({ name: testName('Con imagen'), images: ['https://example.com/a.webp', '', ''] });
        assert.deepEqual(creado.images, ['https://example.com/a.webp']);

        const { body: cargado } = await request('GET', `/products/${creado._id}`);
        const { status, body } = await request('PUT', `/products/${creado._id}`, {
            token: ctx.adminToken,
            body: { ...cargado, category: { _id: ctx.categoria2, name: 'Semillas' }, price: '99.5', stock: '7' },
        });
        assert.equal(status, 200);
        assert.equal(body.category._id, ctx.categoria2);
        assert.equal(body.price, 99.5);
        assert.equal(body.stock, 7);
        assert.equal(body.user, ctx.admin.id);

        // No debe afectar a los conteos de las demás pruebas
        assert.equal((await request('DELETE', `/products/${creado._id}`, { token: ctx.adminToken })).status, 204);
    });

    it('rechaza precios negativos, stock decimal e ids mal formados', async () => {
        const base = { name: testName('Malo'), description: 'x', category: ctx.categoria, marca: ctx.marca };
        assert.equal((await request('POST', '/products', { token: ctx.adminToken, body: { ...base, price: -1, stock: 1 } })).status, 400);
        assert.equal((await request('POST', '/products', { token: ctx.adminToken, body: { ...base, price: 1, stock: 1.5 } })).status, 400);
        assert.equal((await request('POST', '/products', { token: ctx.adminToken, body: { ...base, category: 'abc', price: 1, stock: 1 } })).status, 400);
        assert.equal((await request('GET', '/products/no-es-un-id')).status, 400);
    });

    it('filtra por categoría, precio y disponibilidad, y ordena', async () => {
        const { body } = await request('GET', `/products?category=${ctx.categoria}&minPrice=200&sort=precio_desc`);
        assert.deepEqual(body.map((p) => p.name), [ctx.urea.name, ctx.sustrato.name]);

        const disponibles = await request('GET', `/products?category=${ctx.categoria2}&inStock=true`);
        assert.equal(disponibles.body.length, 0);
    });

    it('busca por texto en nombre y descripción', async () => {
        const { body } = await request('GET', `/products?q=nitrogenado&category=${ctx.categoria}`);
        assert.equal(body.length, 1);
        assert.equal(body[0].name, ctx.urea.name);
    });

    it('pagina con page y limit e informa el total en X-Total-Count', async () => {
        const { body, headers } = await request('GET', `/products?category=${ctx.categoria}&sort=nombre&page=2&limit=1`);
        assert.equal(headers.get('x-total-count'), '2');
        assert.equal(headers.get('x-page'), '2');
        assert.equal(body.length, 1);
        assert.equal(body[0].name, ctx.urea.name);
        assert.equal((await request('GET', '/products?limit=1000')).status, 400);
        assert.equal((await request('GET', '/products?sort=$where')).status, 400);
    });

    it('la marca y la categoría pobladas solo traen nombre y descripción', async () => {
        const { body } = await request('GET', `/products/${ctx.urea._id}`);
        assert.deepEqual(Object.keys(body.category).sort(), ['_id', 'description', 'name']);
    });
});

describe('reseñas', () => {
    it('una reseña por cliente: la segunda actualiza la primera y el promedio se recalcula', async () => {
        const url = `/products/${ctx.urea._id}/reviews`;
        assert.equal((await request('POST', url, { token: ctx.anaToken, body: { rating: 5, comment: 'Excelente rendimiento' } })).status, 201);
        assert.equal((await request('POST', url, { token: ctx.betoToken, body: { rating: 2, comment: 'Llegó tarde' } })).status, 201);
        const { status, body } = await request('POST', url, { token: ctx.anaToken, body: { rating: 4, comment: 'Bueno, aunque caro' } });
        assert.equal(status, 200);
        assert.equal(body.reviews.length, 2);
        assert.equal(body.rating, 3);
    });

    it('las reseñas no exponen datos personales de quien las escribe', async () => {
        const { body } = await request('GET', `/products/${ctx.urea._id}`);
        const texto = JSON.stringify(body);
        assert.ok(!texto.includes(ctx.ana.email));
        assert.ok(!texto.includes('phoneNumber'));
        assert.match(body.reviews[0].userName, /^\S+ \S\.$/);
    });

    it('valida la calificación y el comentario', async () => {
        const url = `/products/${ctx.sustrato._id}/reviews`;
        assert.equal((await request('POST', url, { token: ctx.anaToken, body: { rating: 6, comment: 'demasiado' } })).status, 400);
        assert.equal((await request('POST', url, { token: ctx.anaToken, body: { rating: 3, comment: '' } })).status, 400);
        assert.equal((await request('POST', url, { token: ctx.adminToken, body: { rating: 3, comment: 'Soy admin' } })).status, 403);
    });
});

describe('ventas', () => {
    const comprar = (token, id, body) => request('POST', `/products/${id}/purchase`, { token, body });

    it('el precio lo calcula el servidor aunque el cliente envíe otro', async () => {
        const { status, body } = await comprar(ctx.anaToken, ctx.sustrato._id, { quantity: 2, totalPrice: 1 });
        assert.equal(status, 201);
        assert.equal(body.sale.unitPrice, 220);
        assert.equal(body.sale.totalPrice, 440);
    });

    it('rechaza cantidades negativas, cero, decimales o excesivas', async () => {
        for (const quantity of [-5, 0, 1.5, 101, 'muchos']) {
            assert.equal((await comprar(ctx.anaToken, ctx.sustrato._id, { quantity })).status, 400, `cantidad ${quantity}`);
        }
        const { body } = await request('GET', `/products/${ctx.sustrato._id}`);
        assert.equal(body.stock, 48);
    });

    it('sin stock responde 409 y un producto inexistente 404', async () => {
        assert.equal((await comprar(ctx.anaToken, ctx.tomate._id, { quantity: 1 })).status, 409);
        assert.equal((await comprar(ctx.anaToken, new mongoose.Types.ObjectId().toString(), { quantity: 1 })).status, 404);
    });

    it('compras simultáneas nunca dejan el stock negativo', async () => {
        // Stock 3: de 6 compras de 1 unidad al mismo tiempo, solo 3 pueden completarse
        const resultados = await Promise.all(Array.from({ length: 6 }, (_, i) => comprar(i % 2 ? ctx.anaToken : ctx.betoToken, ctx.urea._id, { quantity: 1 })));
        const estados = resultados.map((r) => r.status).sort();
        assert.deepEqual(estados, [201, 201, 201, 409, 409, 409]);

        const { body } = await request('GET', `/products/${ctx.urea._id}`);
        assert.equal(body.stock, 0);
        const ventas = await mongoose.connection.db.collection('ventas').countDocuments({ product: new mongoose.Types.ObjectId(ctx.urea._id) });
        assert.equal(ventas, 3);
    });

    it('comprar requiere sesión', async () => {
        assert.equal((await comprar(undefined, ctx.sustrato._id, { quantity: 1 })).status, 401);
    });
});

describe('usuarios (administración)', () => {
    it('lista paginada con búsqueda por correo', async () => {
        const { status, body, headers } = await request('GET', `/users?q=${encodeURIComponent(ctx.ana.email)}&limit=5`, { token: ctx.adminToken });
        assert.equal(status, 200);
        assert.equal(body.length, 1);
        assert.equal(headers.get('x-total-count'), '1');
        assert.equal((await request('GET', '/users?role=root', { token: ctx.adminToken })).status, 400);
    });
});
