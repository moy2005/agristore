// Pruebas de reportes: cortes de mes con la hora de México, cifras que cuadran entre sí,
// lo cancelado no cuenta como venta y solo entra administración.
// Los pedidos se crean en 2019: ningún otro archivo de pruebas usa ese año.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startServer, createUserInDb, login, cleanup, testName } from './helpers.js';
import Pedido from '../src/modules/pedidos/pedido.model.js';
import { mesesComparables, periodoDe } from '../src/modules/reportes/periodos.js';

let request, stop;
const ctx = {};
let folio = 0;

const pedido = (user, fecha, lineas, { estado = 'entregado', envio = 0 } = {}) => {
    const items = lineas.map(([product, quantity, unitPrice]) => ({
        product: new mongoose.Types.ObjectId(String(product._id)),
        name: product.name,
        unitPrice,
        quantity,
        subtotal: quantity * unitPrice,
    }));
    const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
    folio += 1;
    return {
        numero: `${testName('R')}-${folio}`,
        user: new mongoose.Types.ObjectId(user.id),
        items,
        subtotal,
        envio,
        total: subtotal + envio,
        estado,
        createdAt: new Date(fecha),
        updatedAt: new Date(fecha),
    };
};

const reporte = async (periodo = '2019') => {
    const { status, body } = await request('GET', `/reports/summary?periodo=${periodo}`, { token: ctx.adminToken });
    assert.equal(status, 200, JSON.stringify(body));
    return body;
};

before(async () => {
    ({ request, stop } = await startServer());
    ctx.admin = await createUserInDb({ role: 'admin' });
    ctx.ana = await createUserInDb();
    ctx.beto = await createUserInDb();
    ctx.adminToken = await login(request, ctx.admin.email);
    ctx.anaToken = await login(request, ctx.ana.email);

    const crear = async (ruta, datos) => {
        const { status, body } = await request('POST', ruta, { token: ctx.adminToken, body: { description: 'Artículo de prueba', ...datos } });
        assert.equal(status, 201, JSON.stringify(body));
        return body;
    };
    ctx.riego = await crear('/categories', { name: testName('Riego') });
    ctx.semillas = await crear('/categories', { name: testName('Semillas') });
    ctx.gotero = await crear('/products', { name: testName('Gotero'), category: ctx.riego._id, price: 10, stock: 4 });
    ctx.maiz = await crear('/products', { name: testName('Maíz'), category: ctx.semillas._id, price: 100, stock: 50 });
    ctx.quieto = await crear('/products', { name: testName('Sin ventas'), category: ctx.riego._id, price: 5, stock: 9 });
    const borrado = { _id: new mongoose.Types.ObjectId(), name: testName('Descontinuado') };

    await Pedido.collection.insertMany([
        // 31 de enero, 8 de la noche en México: en UTC ya es febrero
        pedido(ctx.ana, '2019-02-01T02:00:00Z', [[ctx.gotero, 3, 10]], { envio: 150 }),
        pedido(ctx.ana, '2019-03-09T18:30:00Z', [[ctx.maiz, 2, 90], [ctx.gotero, 1, 12]]),
        pedido(ctx.beto, '2019-03-10T18:30:00Z', [[borrado, 1, 40]]),
        pedido(ctx.beto, '2019-03-11T18:30:00Z', [[ctx.maiz, 50, 100]], { estado: 'cancelado' }),
        // 31 de diciembre de 2018 a las 11:59 de la noche: no es de 2019
        pedido(ctx.beto, '2019-01-01T05:59:00Z', [[ctx.maiz, 1, 100]]),
        pedido(ctx.beto, new Date(Date.now() - 60_000), [[ctx.gotero, 6, 10]], { estado: 'pagado' }),
    ]);
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('periodos con la hora de México', () => {
    it('un año en curso llega hasta el mes actual y uno pasado tiene 12', () => {
        const ahora = new Date('2026-05-01T03:00:00Z'); // 30 de abril, 9 de la noche
        const actual = periodoDe('2026', ahora);
        assert.deepEqual(actual.meses, ['2026-01', '2026-02', '2026-03', '2026-04']);
        assert.deepEqual(actual.dias, ['2026-01-01', '2026-04-30']);
        const pasado = periodoDe('2025', ahora);
        assert.equal(pasado.meses.length, 12);
        assert.deepEqual(pasado.dias, ['2025-01-01', '2025-12-31']);
        assert.equal(pasado.hasta.toISOString(), '2026-01-01T05:59:59.999Z');
    });

    it('sin elegir periodo: el año, y al empezar el año los últimos 12 meses', () => {
        assert.equal(periodoDe(undefined, new Date('2026-12-23T18:00:00Z')).clave, '2026');
        const enero = periodoDe(undefined, new Date('2027-01-10T18:00:00Z'));
        assert.equal(enero.clave, '12m');
        assert.equal(enero.meses[0], '2026-02');
        assert.equal(enero.meses.at(-1), '2027-01');
    });

    it('compara con el mes anterior hasta el mismo día y hora, aunque ese mes sea más corto', () => {
        const { actual, anterior } = mesesComparables(new Date('2026-12-22T17:30:00Z'));
        assert.equal(actual.desde.toISOString(), '2026-12-01T06:00:00.000Z');
        assert.equal(anterior.desde.toISOString(), '2026-11-01T06:00:00.000Z');
        assert.equal(anterior.hasta.toISOString(), '2026-11-22T17:30:00.000Z');
        const marzo = mesesComparables(new Date('2026-03-31T17:30:00Z'));
        assert.equal(marzo.anterior.hasta.toISOString(), '2026-03-01T05:59:59.999Z');
        const enero = mesesComparables(new Date('2027-01-05T17:30:00Z'));
        assert.equal(enero.anterior.desde.toISOString(), '2026-12-01T06:00:00.000Z');
    });
});

describe('reporte de un periodo', () => {
    it('cada venta cae en su mes y lo cancelado no suma', async () => {
        const { meses, totales, periodo, estados } = await reporte();
        assert.deepEqual(periodo, { clave: '2019', desde: '2019-01-01', hasta: '2019-12-31', enCurso: false });
        assert.equal(meses.length, 12);
        assert.deepEqual(meses[0], { mes: '2019-01', ingresos: 180, envios: 150, pedidos: 1, articulos: 3 });
        assert.equal(meses[1].pedidos, 0);
        assert.deepEqual(meses[2], { mes: '2019-03', ingresos: 232, envios: 0, pedidos: 2, articulos: 4 });
        assert.deepEqual(totales, { ingresos: 412, pedidos: 3, promedio: 137.33, articulos: 7, envios: 150, clientes: 2, regresaron: 1 });
        assert.deepEqual(estados, { entregado: 3, cancelado: 1 });
    });

    it('meses, categorías, productos, clientes y horarios cuadran con el total', async () => {
        const r = await reporte();
        const suma = (lista, campo) => lista.reduce((s, x) => s + x[campo], 0);
        const sinEnvios = r.totales.ingresos - r.totales.envios;
        assert.equal(suma(r.meses, 'ingresos'), r.totales.ingresos);
        assert.equal(suma(r.categorias, 'total'), sinEnvios);
        assert.equal(suma(r.productos, 'ingresos'), sinEnvios);
        assert.equal(suma(r.productos, 'piezas'), r.totales.articulos);
        assert.equal(suma(r.clientes, 'total'), r.totales.ingresos);
        assert.equal(r.horario.dias.reduce((a, b) => a + b), r.totales.pedidos);
        assert.equal(r.horario.horas.reduce((a, b) => a + b), r.totales.pedidos);
        // Jueves 31 de enero a las 20 h, sábado y domingo a las 12 h
        assert.deepEqual(r.horario.dias, [0, 0, 0, 1, 0, 1, 1]);
        assert.equal(r.horario.horas[20], 1);
        assert.equal(r.horario.horas[12], 2);
    });

    it('productos: los que no vendieron, lo cobrado de verdad y los que ya se borraron', async () => {
        const { productos, categorias } = await reporte();
        const de = (nombre) => productos.find((p) => p.nombre === testName(nombre));
        assert.equal(de('Gotero').ingresos, 42, 'con el precio de cada pedido, no con el de hoy');
        assert.equal(de('Gotero').categoria, testName('Riego'));
        assert.equal(de('Gotero').existencias, 4);
        assert.ok(de('Gotero').recientes >= 6, 'el ritmo de venta es el de los últimos 90 días');
        assert.equal(de('Sin ventas').piezas, 0);
        assert.equal(de('Descontinuado').id, null);
        assert.equal(de('Descontinuado').existencias, null);
        assert.ok(categorias.some((c) => c.nombre === 'Fuera del catálogo' && c.meses[2] === 40));
        assert.deepEqual(categorias.map((c) => c.total), categorias.map((c) => c.total).sort((a, b) => b - a));
    });

    it('un cliente eliminado conserva sus compras, sin su nombre', async () => {
        const otro = await createUserInDb();
        await Pedido.collection.insertOne(pedido(otro, '2018-06-01T18:00:00Z', [[ctx.gotero, 1, 10]]));
        await mongoose.connection.db.collection('users').deleteOne({ _id: new mongoose.Types.ObjectId(otro.id) });
        const { clientes } = await reporte('2018');
        const el = clientes.find((c) => c.nombre === 'Cuenta eliminada');
        assert.equal(el.id, null);
        assert.equal(el.total, 10);
        await Pedido.collection.deleteMany({ user: new mongoose.Types.ObjectId(otro.id) });
    });

    it('no entrega correos ni teléfonos de clientes', async () => {
        const texto = JSON.stringify(await reporte());
        assert.ok(!texto.includes(ctx.ana.email));
        assert.ok(!texto.includes('5500000000'));
    });

    it('los años van del actual al de la primera venta', async () => {
        const { anios } = await reporte();
        assert.ok(anios[0] >= 2026);
        assert.ok(anios.includes(2019) && anios.includes(2018));
    });

    it('un periodo inválido se rechaza', async () => {
        for (const periodo of ['99', '1999', '2026-01', '12m; drop', '$ne']) {
            const { status } = await request('GET', `/reports/summary?periodo=${encodeURIComponent(periodo)}`, { token: ctx.adminToken });
            assert.equal(status, 400, periodo);
        }
    });
});

describe('inicio del panel', () => {
    it('resume el mes, el año y lo pendiente', async () => {
        const { status, body } = await request('GET', '/reports/home', { token: ctx.adminToken });
        assert.equal(status, 200, JSON.stringify(body));
        assert.ok(body.mes.ingresos >= 60);
        assert.ok(body.anio.pedidos >= 1);
        assert.equal(body.meses.length, 12);
        assert.equal(body.meses.at(-1).ingresos, body.mes.ingresos);
        assert.ok(body.pedidos.total >= 1 && body.pedidos.lista.length <= 3);
        assert.ok(body.productos.lista.every((p) => p.existencias <= 5));
        assert.ok(body.masVendidos.length <= 5);
        assert.ok(!JSON.stringify(body).includes('@'), 'sin correos');
    });
});

describe('acceso', () => {
    it('solo administración ve las ventas', async () => {
        for (const ruta of ['/reports/home', '/reports/summary']) {
            assert.equal((await request('GET', ruta)).status, 401, ruta);
            assert.equal((await request('GET', ruta, { token: ctx.anaToken })).status, 403, ruta);
        }
    });
});
