import User from '../auth/user.model.js';
import Category from '../catalogo/categoria.model.js';
import Product, { POCAS_EXISTENCIAS } from '../catalogo/producto.model.js';
import Mensaje from '../contacto/mensaje.model.js';
import Conteo, { EVENTOS } from '../medicion/conteo.model.js';
import Pedido from '../pedidos/pedido.model.js';
import { anioDe, mesesComparables, periodoDe, ZONA } from './periodos.js';

const DIAS_DE_RITMO = 90;
const MAX_CLIENTES = 1000;
const EN_LISTA = 3;

const redondear = (n) => Math.round(n * 100) / 100;
const promedio = (ingresos, pedidos) => (pedidos ? redondear(ingresos / pedidos) : 0);
const sumar = (lista, campo) => lista.reduce((total, x) => total + x[campo], 0);
const nombreDe = (user) => (user ? [user.realName, user.lastName].filter(Boolean).join(' ') : 'Cuenta eliminada');

// Un pedido cancelado no es una venta
const ventas = ({ desde, hasta }) => ({ estado: { $ne: 'cancelado' }, createdAt: { $gte: desde, $lte: hasta } });
const MES = { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: ZONA } };

const ingresosEntre = async (rango) => {
    const [suma] = await Pedido.aggregate([{ $match: ventas(rango) }, { $group: { _id: null, ingresos: { $sum: '$total' } } }]);
    return redondear(suma?.ingresos ?? 0);
};

// Un renglón por mes del periodo, también los que no vendieron
const ventasPorMes = async (periodo) => {
    const filas = await Pedido.aggregate([
        { $match: ventas(periodo) },
        {
            $group: {
                _id: MES,
                ingresos: { $sum: '$total' },
                envios: { $sum: '$envio' },
                pedidos: { $sum: 1 },
                articulos: { $sum: { $sum: '$items.quantity' } },
            },
        },
    ]);
    const porMes = new Map(filas.map((f) => [f._id, f]));
    return periodo.meses.map((mes) => {
        const f = porMes.get(mes);
        return { mes, ingresos: redondear(f?.ingresos ?? 0), envios: redondear(f?.envios ?? 0), pedidos: f?.pedidos ?? 0, articulos: f?.articulos ?? 0 };
    });
};

const masVendidos = async (periodo) => {
    const filas = await Pedido.aggregate([
        { $match: ventas(periodo) },
        { $unwind: '$items' },
        { $group: { _id: '$items.product', piezas: { $sum: '$items.quantity' } } },
        { $sort: { piezas: -1, _id: 1 } },
        // Algunos de más: los que ya no están en el catálogo no se muestran
        { $limit: 20 },
    ]);
    const productos = await Product.find({ _id: { $in: filas.map((f) => f._id) } }).select('name images').lean();
    const porId = new Map(productos.map((p) => [String(p._id), p]));
    return filas
        .map((f) => ({ ...porId.get(String(f._id)), piezas: f.piezas }))
        .filter((p) => p._id)
        .slice(0, 5)
        .map((p) => ({ id: p._id, nombre: p.name, imagen: p.images?.[0], piezas: p.piezas }));
};

// Inicio del panel: cómo va el mes, qué está pendiente y qué se vende más
export const inicio = async (req, res) => {
    const ahora = new Date();
    const anio = periodoDe(String(anioDe(ahora)), ahora);
    const { actual, anterior } = mesesComparables(ahora);
    const porEnviar = { estado: 'pagado' };
    const sinLeer = { leido: false };
    const porAgotarse = { stock: { $lte: POCAS_EXISTENCIAS } };

    const [meses, delAnio, deEsteMes, delAnterior, vendidos, nPedidos, pedidos, nMensajes, mensajes, nProductos, productos] = await Promise.all([
        ventasPorMes(periodoDe('12m', ahora)),
        ventasPorMes(anio),
        ingresosEntre(actual),
        ingresosEntre(anterior),
        masVendidos(anio),
        Pedido.countDocuments(porEnviar),
        // Primero el que lleva más tiempo esperando
        Pedido.find(porEnviar).sort({ createdAt: 1 }).limit(EN_LISTA).select('user total').populate('user', 'realName lastName').lean(),
        Mensaje.countDocuments(sinLeer),
        Mensaje.find(sinLeer).sort({ createdAt: -1 }).limit(EN_LISTA).select('nombre asunto createdAt').lean(),
        Product.countDocuments(porAgotarse),
        Product.find(porAgotarse).sort({ stock: 1, name: 1 }).limit(EN_LISTA).select('name stock').lean(),
    ]);

    const ingresos = redondear(sumar(delAnio, 'ingresos'));
    const cuantos = sumar(delAnio, 'pedidos');
    res.json({
        mes: { ingresos: deEsteMes, anterior: delAnterior },
        anio: { anio: Number(anio.clave), ingresos, pedidos: cuantos, promedio: promedio(ingresos, cuantos) },
        meses: meses.map(({ mes, ingresos: total }) => ({ mes, ingresos: total })),
        pedidos: { total: nPedidos, lista: pedidos.map((p) => ({ id: p._id, nombre: nombreDe(p.user), total: p.total })) },
        mensajes: { total: nMensajes, lista: mensajes.map((m) => ({ id: m._id, nombre: m.nombre, asunto: m.asunto, fecha: m.createdAt })) },
        productos: { total: nProductos, lista: productos.map((p) => ({ id: p._id, nombre: p.name, existencias: p.stock })) },
        masVendidos: vendidos,
    });
};

// De cada producto, lo vendido en cada mes. El pedido guarda su propia copia del nombre y del precio.
const ventasPorProducto = (periodo) =>
    Pedido.aggregate([
        { $match: ventas(periodo) },
        { $unwind: '$items' },
        {
            $group: {
                _id: { producto: '$items.product', mes: MES },
                nombre: { $last: '$items.name' },
                piezas: { $sum: '$items.quantity' },
                ingresos: { $sum: '$items.subtotal' },
            },
        },
    ]);

const cuandoCompran = async (periodo) => {
    const filas = await Pedido.aggregate([
        { $match: ventas(periodo) },
        {
            $group: {
                _id: { dia: { $isoDayOfWeek: { date: '$createdAt', timezone: ZONA } }, hora: { $hour: { date: '$createdAt', timezone: ZONA } } },
                pedidos: { $sum: 1 },
            },
        },
    ]);
    const dias = Array(7).fill(0); // de lunes a domingo
    const horas = Array(24).fill(0);
    filas.forEach(({ _id, pedidos }) => {
        dias[_id.dia - 1] += pedidos;
        horas[_id.hora] += pedidos;
    });
    return { dias, horas };
};

const comprasPorCliente = async (periodo) => {
    const filas = await Pedido.aggregate([
        { $match: ventas(periodo) },
        { $group: { _id: '$user', total: { $sum: '$total' }, pedidos: { $sum: 1 }, ultima: { $max: '$createdAt' } } },
        { $sort: { total: -1, _id: 1 } },
    ]);
    const lista = filas.slice(0, MAX_CLIENTES);
    const usuarios = await User.find({ _id: { $in: lista.map((f) => f._id) } })
        .select('realName lastName')
        .lean();
    const porId = new Map(usuarios.map((u) => [String(u._id), u]));
    return {
        cuantos: filas.length,
        regresaron: filas.filter((f) => f.pedidos > 1).length,
        lista: lista.map((f) => {
            const user = porId.get(String(f._id));
            return { id: user?._id ?? null, nombre: nombreDe(user), total: redondear(f.total), pedidos: f.pedidos, ultima: f.ultima };
        }),
    };
};

// Lo que hicieron quienes aceptaron la medición: { producto: 120, carrito: 30, … }
const conteosDe = async ({ dias: [desde, hasta] }) => {
    const filas = await Conteo.aggregate([{ $match: { dia: { $gte: desde, $lte: hasta } } }, { $group: { _id: '$evento', veces: { $sum: '$veces' } } }]);
    const veces = new Map(filas.map((f) => [f._id, f.veces]));
    return Object.fromEntries(EVENTOS.map((e) => [e, veces.get(e) ?? 0]));
};

const SIN_CATEGORIA = 'Fuera del catálogo';

// Junta las ventas con el catálogo de hoy: también salen los que no vendieron y los que ya se borraron
const cruzarCatalogo = (filas, recientes, productos, categorias, meses) => {
    const nombreDeCategoria = new Map(categorias.map((c) => [String(c._id), c.name]));
    const ritmo = new Map(recientes.map((r) => [String(r._id), r.piezas]));
    const catalogo = new Map(
        productos.map((p) => [
            String(p._id),
            {
                id: p._id,
                nombre: p.name,
                imagen: p.images?.[0],
                categoria: nombreDeCategoria.get(String(p.category)) ?? SIN_CATEGORIA,
                precio: p.price,
                existencias: p.stock,
                recientes: ritmo.get(String(p._id)) ?? 0,
                piezas: 0,
                ingresos: 0,
            },
        ]),
    );
    const porCategoria = new Map();
    filas.forEach(({ _id, nombre, piezas, ingresos }) => {
        const id = String(_id.producto);
        if (!catalogo.has(id)) catalogo.set(id, { id: null, nombre, categoria: SIN_CATEGORIA, precio: null, existencias: null, recientes: 0, piezas: 0, ingresos: 0 });
        const producto = catalogo.get(id);
        producto.piezas += piezas;
        producto.ingresos = redondear(producto.ingresos + ingresos);

        if (!porCategoria.has(producto.categoria)) porCategoria.set(producto.categoria, { nombre: producto.categoria, total: 0, meses: meses.map(() => 0) });
        const categoria = porCategoria.get(producto.categoria);
        const mes = meses.indexOf(_id.mes);
        categoria.meses[mes] = redondear(categoria.meses[mes] + ingresos);
        categoria.total = redondear(categoria.total + ingresos);
    });
    return {
        productos: [...catalogo.values()].sort((a, b) => b.ingresos - a.ingresos || a.nombre.localeCompare(b.nombre, 'es')),
        categorias: [...porCategoria.values()].sort((a, b) => b.total - a.total),
    };
};

// Reporte completo de un periodo. Con esto se arman las cinco pestañas, el PDF y el Excel.
// Las existencias y el ritmo de venta son siempre los de hoy.
export const reporte = async (req, res) => {
    const ahora = new Date();
    const periodo = periodoDe(req.validatedQuery.periodo, ahora);
    const haceTiempo = { desde: new Date(ahora.getTime() - DIAS_DE_RITMO * 86_400_000), hasta: ahora };

    const [meses, porProducto, horario, estados, clientes, recientes, productos, categorias, primero, visitas] = await Promise.all([
        ventasPorMes(periodo),
        ventasPorProducto(periodo),
        cuandoCompran(periodo),
        Pedido.aggregate([{ $match: { createdAt: { $gte: periodo.desde, $lte: periodo.hasta } } }, { $group: { _id: '$estado', pedidos: { $sum: 1 } } }]),
        comprasPorCliente(periodo),
        Pedido.aggregate([{ $match: ventas(haceTiempo) }, { $unwind: '$items' }, { $group: { _id: '$items.product', piezas: { $sum: '$items.quantity' } } }]),
        Product.find().select('name price stock images category').lean(),
        Category.find().select('name').lean(),
        Pedido.findOne().sort({ createdAt: 1 }).select('createdAt').lean(),
        conteosDe(periodo),
    ]);

    const ingresos = redondear(sumar(meses, 'ingresos'));
    const pedidos = sumar(meses, 'pedidos');
    const esteAnio = anioDe(ahora);
    const primerAnio = primero ? anioDe(primero.createdAt) : esteAnio;
    res.json({
        periodo: { clave: periodo.clave, desde: periodo.dias[0], hasta: periodo.dias[1], enCurso: periodo.enCurso },
        anios: Array.from({ length: esteAnio - primerAnio + 1 }, (_, i) => esteAnio - i),
        totales: {
            ingresos,
            pedidos,
            promedio: promedio(ingresos, pedidos),
            articulos: sumar(meses, 'articulos'),
            envios: redondear(sumar(meses, 'envios')),
            clientes: clientes.cuantos,
            regresaron: clientes.regresaron,
        },
        meses,
        horario,
        estados: Object.fromEntries(estados.map((e) => [e._id, e.pedidos])),
        clientes: clientes.lista,
        visitas,
        ...cruzarCatalogo(porProducto, recientes, productos, categorias, periodo.meses),
        pocas: POCAS_EXISTENCIAS,
        diasDeRitmo: DIAS_DE_RITMO,
    });
};
