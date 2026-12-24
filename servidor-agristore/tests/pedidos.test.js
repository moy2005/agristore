// Pruebas de pedidos: precios y envío del servidor, stock atómico, cancelación,
// acceso solo a los pedidos propios, transiciones de estado y reportes.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testName, testEmail } from './helpers.js';

let request, stop;
const ctx = {};

const direccion = {
    nombre: 'Ana Pérez',
    telefono: '5512345678',
    calle: 'Av. Juárez 120',
    colonia: 'Centro',
    ciudad: 'Huejutla',
    estado: 'Hidalgo',
    cp: '43000',
};

const crearProducto = async (datos) => {
    const { status, body } = await request('POST', '/products', {
        token: ctx.adminToken,
        body: { description: 'Producto de prueba', category: ctx.categoria, ...datos },
    });
    assert.equal(status, 201, JSON.stringify(body));
    return body;
};

const stockDe = async (id) => (await request('GET', `/products/${id}`)).body.stock;
const pedir = (token, items, extra = {}) => request('POST', '/orders', { token, body: { items, direccion, ...extra } });

before(async () => {
    ({ request, stop } = await startServer());
    ctx.admin = await createUserInDb({ role: 'admin' });
    ctx.ana = await createUserInDb({ role: 'cliente' });
    ctx.beto = await createUserInDb({ role: 'cliente' });
    ctx.adminToken = await login(request, ctx.admin.email);
    ctx.anaToken = await login(request, ctx.ana.email);
    ctx.betoToken = await login(request, ctx.beto.email);

    ctx.categoria = (await request('POST', '/categories', { token: ctx.adminToken, body: { name: testName('Riego'), description: 'x' } })).body._id;

    ctx.cinta = await crearProducto({ name: testName('Cinta de goteo'), price: 899.5, stock: 10 });
    ctx.gotero = await crearProducto({ name: testName('Gotero autocompensado'), price: 12.25, stock: 100 });
    ctx.escaso = await crearProducto({ name: testName('Timer de riego'), price: 300, stock: 3 });
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('crear pedido', () => {
    it('precios, subtotal y envío los calcula el servidor aunque el cliente envíe otros', async () => {
        const { status, body } = await pedir(ctx.anaToken, [{ product: ctx.gotero._id, quantity: 4, unitPrice: 0.01 }], { total: 1, envio: 0 });
        assert.equal(status, 201, JSON.stringify(body));
        assert.match(body.numero, /^AG-\d{6}-[0-9A-F]{6}$/);
        assert.equal(body.items[0].unitPrice, 12.25);
        assert.equal(body.subtotal, 49);
        assert.equal(body.envio, 150);
        assert.equal(body.total, 199);
        assert.equal(body.estado, 'pagado');
        assert.equal(body.pago.metodo, 'simulado');
        ctx.pedidoAna = body;
    });

    it('envío gratis desde $1,500 y agrupa el mismo producto repetido', async () => {
        const { status, body } = await pedir(ctx.anaToken, [
            { product: ctx.cinta._id, quantity: 1 },
            { product: ctx.cinta._id, quantity: 1 },
        ]);
        assert.equal(status, 201);
        assert.equal(body.items.length, 1);
        assert.equal(body.items[0].quantity, 2);
        assert.equal(body.subtotal, 1799);
        assert.equal(body.envio, 0);
        assert.equal(await stockDe(ctx.cinta._id), 8);
    });

    it('si un producto no alcanza, no se descuenta nada ni se crea el pedido', async () => {
        const antes = await stockDe(ctx.gotero._id);
        const { status, body } = await pedir(ctx.anaToken, [
            { product: ctx.gotero._id, quantity: 5 },
            { product: ctx.escaso._id, quantity: 4 },
        ]);
        assert.equal(status, 409);
        assert.equal(body.code, 'OUT_OF_STOCK');
        assert.equal(body.disponible, 3);
        assert.equal(await stockDe(ctx.gotero._id), antes);
    });

    it('rechaza producto inexistente, cantidades inválidas, carrito vacío y dirección incompleta', async () => {
        assert.equal((await pedir(ctx.anaToken, [{ product: new mongoose.Types.ObjectId().toString(), quantity: 1 }])).status, 404);
        for (const quantity of [0, -2, 1.5, 101]) {
            assert.equal((await pedir(ctx.anaToken, [{ product: ctx.gotero._id, quantity }])).status, 400, `cantidad ${quantity}`);
        }
        assert.equal((await pedir(ctx.anaToken, [])).status, 400);
        const sinCp = { ...direccion, cp: '4300' };
        assert.equal((await request('POST', '/orders', { token: ctx.anaToken, body: { items: [{ product: ctx.gotero._id, quantity: 1 }], direccion: sinCp } })).status, 400);
        const conSalto = { ...direccion, nombre: 'Ana\r\nBcc: x@y.com' };
        assert.equal((await request('POST', '/orders', { token: ctx.anaToken, body: { items: [{ product: ctx.gotero._id, quantity: 1 }], direccion: conSalto } })).status, 400);
    });

    it('requiere sesión de cliente', async () => {
        assert.equal((await pedir(undefined, [{ product: ctx.gotero._id, quantity: 1 }])).status, 401);
        assert.equal((await pedir(ctx.adminToken, [{ product: ctx.gotero._id, quantity: 1 }])).status, 403);
    });

    it('pedidos simultáneos nunca dejan el stock negativo', async () => {
        const resultados = await Promise.all(
            Array.from({ length: 6 }, (_, i) => pedir(i % 2 ? ctx.anaToken : ctx.betoToken, [{ product: ctx.escaso._id, quantity: 1 }])),
        );
        assert.deepEqual(resultados.map((r) => r.status).sort(), [201, 201, 201, 409, 409, 409]);
        assert.equal(await stockDe(ctx.escaso._id), 0);
    });

    it('el pedido conserva nombre y precio aunque el producto cambie después', async () => {
        await request('PUT', `/products/${ctx.gotero._id}`, { token: ctx.adminToken, body: { price: 99 } });
        const { body } = await request('GET', `/orders/${ctx.pedidoAna._id}`, { token: ctx.anaToken });
        assert.equal(body.items[0].unitPrice, 12.25);
        assert.equal(body.total, 199);
    });
});

describe('consultar pedidos', () => {
    it('cada cliente ve solo los suyos', async () => {
        const mios = await request('GET', '/orders/mine?limit=50', { token: ctx.betoToken });
        assert.ok(mios.body.every((p) => p.user === ctx.beto.id));
        assert.equal((await request('GET', `/orders/${ctx.pedidoAna._id}`, { token: ctx.betoToken })).status, 404);
        assert.equal((await request('POST', `/orders/${ctx.pedidoAna._id}/cancel`, { token: ctx.betoToken })).status, 404);
    });

    it('el cliente no recibe su perfil completo dentro del pedido', async () => {
        const { body } = await request('GET', `/orders/${ctx.pedidoAna._id}`, { token: ctx.anaToken });
        assert.equal(body.user, ctx.ana.id);
    });

    it('la lista y el resumen de administración están cerrados a clientes', async () => {
        assert.equal((await request('GET', '/orders', { token: ctx.anaToken })).status, 403);
        assert.equal((await request('GET', '/reports/summary', { token: ctx.anaToken })).status, 403);
        assert.equal((await request('PATCH', `/orders/${ctx.pedidoAna._id}/status`, { token: ctx.anaToken, body: { estado: 'entregado' } })).status, 403);
    });

    it('el administrador busca por número', async () => {
        const { status, body, headers } = await request('GET', `/orders?q=${ctx.pedidoAna.numero.slice(-6)}`, { token: ctx.adminToken });
        assert.equal(status, 200);
        assert.equal(body[0].numero, ctx.pedidoAna.numero);
        assert.equal(body[0].user.email, ctx.ana.email);
        assert.ok(Number(headers.get('x-total-count')) >= 1);
    });
});

describe('estados y cancelación', () => {
    it('el cliente cancela un pedido no enviado y el stock vuelve', async () => {
        const { body: pedido } = await pedir(ctx.anaToken, [{ product: ctx.cinta._id, quantity: 3 }]);
        assert.equal(await stockDe(ctx.cinta._id), 5);

        const [a, b] = await Promise.all([
            request('POST', `/orders/${pedido._id}/cancel`, { token: ctx.anaToken }),
            request('POST', `/orders/${pedido._id}/cancel`, { token: ctx.anaToken }),
        ]);
        assert.deepEqual([a.status, b.status].sort(), [200, 409]);
        assert.equal(await stockDe(ctx.cinta._id), 8, 'el stock se devuelve una sola vez');
    });

    it('solo se permiten las transiciones válidas', async () => {
        const id = ctx.pedidoAna._id;
        const cambiar = (estado) => request('PATCH', `/orders/${id}/status`, { token: ctx.adminToken, body: { estado } });
        assert.equal((await cambiar('entregado')).status, 409);
        assert.equal((await cambiar('enviado')).status, 200);
        assert.equal((await request('POST', `/orders/${id}/cancel`, { token: ctx.anaToken })).status, 409);
        const { body } = await cambiar('entregado');
        assert.equal(body.estado, 'entregado');
        assert.deepEqual(body.historial.map((h) => h.estado), ['pagado', 'enviado', 'entregado']);
        assert.equal((await cambiar('cancelado')).status, 409);
        assert.equal((await cambiar('perdido')).status, 400);

        // La lista del cliente dice desde cuándo está así, sin mandar todo el historial
        const { body: mios } = await request('GET', '/orders/mine', { token: ctx.anaToken });
        const enLista = mios.find((p) => p._id === id);
        assert.equal(enLista.estadoDesde, body.historial.at(-1).fecha);
        assert.equal(enLista.historial, undefined);
    });

    it('al cancelar, el cliente no escribe notas en el historial', async () => {
        const { body: pedido } = await pedir(ctx.anaToken, [{ product: ctx.gotero._id, quantity: 1 }]);
        assert.equal(typeof pedido.correoEnviado, 'boolean');
        const { status, body } = await request('POST', `/orders/${pedido._id}/cancel`, { token: ctx.anaToken, body: { nota: 'x'.repeat(5000) } });
        assert.equal(status, 200);
        assert.equal(body.historial.at(-1).nota, undefined);
    });
});

describe('reportes', () => {
    it('resume ventas sin contar cancelados e informa stock bajo', async () => {
        const { status, body } = await request('GET', '/reports/summary?umbralStock=0', { token: ctx.adminToken });
        assert.equal(status, 200);
        assert.ok(body.totales.pedidos >= 5);
        assert.ok(body.porMes.length >= 1);
        assert.match(body.porMes.at(-1).mes, /^\d{4}-\d{2}$/);
        assert.ok(body.stockBajo.some((p) => p.name === ctx.escaso.name));
        assert.ok(body.masVendidos.length >= 1);
        assert.ok(body.porEstado.cancelado >= 1);
        assert.equal((await request('GET', '/reports/summary?meses=99', { token: ctx.adminToken })).status, 400);
    });
});

describe('contacto', () => {
    const mensaje = (extra = {}) => ({
        nombre: 'Laura Gómez',
        email: testEmail('contacto'),
        asunto: 'Cotización de riego',
        mensaje: 'Me interesa una cotización para 2 hectáreas.',
        ...extra,
    });

    it('guarda el mensaje y el administrador lo ve y lo marca como leído', async () => {
        const datos = mensaje();
        assert.equal((await request('POST', '/contact', { body: datos })).status, 201);
        const { body } = await request('GET', '/contact?leido=false&limit=100', { token: ctx.adminToken });
        const guardado = body.find((m) => m.email === datos.email);
        assert.ok(guardado);
        const marcado = await request('PATCH', `/contact/${guardado._id}`, { token: ctx.adminToken, body: { leido: true } });
        assert.equal(marcado.body.leido, true);
        assert.equal((await request('GET', '/contact', { token: ctx.anaToken })).status, 403);
    });

    it('el campo trampa responde igual pero no guarda nada', async () => {
        const datos = mensaje({ sitio_web: 'http://spam.example' });
        assert.equal((await request('POST', '/contact', { body: datos })).status, 201);
        const guardados = await mongoose.connection.db.collection('mensajes').countDocuments({ email: datos.email });
        assert.equal(guardados, 0);
    });

    it('rechaza saltos de línea en el asunto, correos inválidos y mensajes vacíos', async () => {
        assert.equal((await request('POST', '/contact', { body: mensaje({ asunto: 'Hola\r\nBcc: victima@x.com' }) })).status, 400);
        assert.equal((await request('POST', '/contact', { body: mensaje({ email: 'no-es-correo' }) })).status, 400);
        assert.equal((await request('POST', '/contact', { body: mensaje({ mensaje: '' }) })).status, 400);
    });
});
