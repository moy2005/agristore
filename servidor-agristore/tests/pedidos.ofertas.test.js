// Ofertas al comprar. Va aparte de pedidos.test.js porque el límite de pedidos (20 cada 15 minutos)
// se cuenta por proceso.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testName } from './helpers.js';

let request, stop;
const ctx = {};
const direccion = { nombre: 'Ana Pérez', telefono: '5512345678', calle: 'Av. Juárez 120', ciudad: 'Huejutla', estado: 'Hidalgo', cp: '43000' };

before(async () => {
    ({ request, stop } = await startServer());
    ctx.adminToken = await login(request, (await createUserInDb({ role: 'admin' })).email);
    ctx.anaToken = await login(request, (await createUserInDb({ role: 'cliente' })).email);
    ctx.categoria = (await request('POST', '/categories', { token: ctx.adminToken, body: { name: testName('Filtros'), description: 'x' } })).body._id;
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('pedidos con ofertas', () => {
    it('cobra el precio de oferta mientras vale y no crea el pedido si el total que vio el cliente cambió', async () => {
        const offer = { price: 80.5, endsAt: new Date(Date.now() + 86_400_000).toISOString() };
        const { body: p } = await request('POST', '/products', {
            token: ctx.adminToken,
            body: { name: testName('Filtro rebajado'), description: 'Producto de prueba', category: ctx.categoria, price: 100, stock: 9, offer },
        });
        const compra = (totalVisto) => request('POST', '/orders', { token: ctx.anaToken, body: { items: [{ product: p._id, quantity: 2 }], direccion, totalVisto } });

        const conOferta = await compra(311);
        assert.equal(conOferta.status, 201, JSON.stringify(conOferta.body));
        assert.equal(conOferta.body.items[0].unitPrice, 80.5);
        assert.equal(conOferta.body.total, 311);

        // La oferta termina mientras el cliente paga: no se cobra de más ni se aparta la existencia
        await mongoose.model('Product').collection.updateOne({ _id: new mongoose.Types.ObjectId(p._id) }, { $set: { 'offer.endsAt': new Date(0) } });
        const { status, body } = await compra(311);
        assert.equal(status, 409);
        assert.equal(body.code, 'PRICE_CHANGED');
        assert.match(body.message, /\$350\.00/);
        assert.equal((await request('GET', `/products/${p._id}`)).body.stock, 7);
        assert.equal((await compra(350)).status, 201);
    });
});
