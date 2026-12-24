import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Pedido, { TRANSICIONES } from './pedido.model.js';
import Product from '../catalogo/producto.model.js';
import { precioVigente } from '../catalogo/ofertas.js';
import User from '../auth/user.model.js';
import { transporter } from '../../libs/mailer.js';
import { logger } from '../../libs/logger.js';
import { GMAIL_USER, CLIENT_URL } from '../../config/env.js';
import { resolverPaginacion, enviarPagina } from '../../libs/paginacion.js';

// Envío: gratis desde ENVIO_GRATIS_DESDE, si no, costo fijo
export const ENVIO_GRATIS_DESDE = 1500;
export const COSTO_ENVIO = 150;

const redondear = (n) => Math.round(n * 100) / 100;

class PedidoError extends Error {
    constructor(status, code, message, extra = {}) {
        super(message);
        Object.assign(this, { status, code, extra });
    }
}

// AG-AAMMDD-XXXXXX: fecha legible y 6 caracteres aleatorios
const generarNumero = () => {
    const fecha = new Date().toISOString().slice(2, 10).replaceAll('-', '');
    return `AG-${fecha}-${crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase()}`;
};

const responderError = (res, error) => {
    if (!(error instanceof PedidoError)) throw error;
    return res.status(error.status).json({ message: error.message, code: error.code, ...error.extra });
};

// Junta cantidades del mismo producto (el carrito podría enviarlo repetido)
const agruparItems = (items) => {
    const porProducto = new Map();
    for (const { product, quantity } of items) {
        porProducto.set(product, (porProducto.get(product) || 0) + quantity);
    }
    return [...porProducto].map(([product, quantity]) => ({ product, quantity }));
};

const fmt = (n) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

// Correo de confirmación. Si falla, el pedido ya existe: se registra el error y se devuelve false.
const enviarConfirmacion = async (pedido, userId) => {
    try {
        const user = await User.findById(userId).select('email realName').lean();
        if (!user) return false;
        const filas = pedido.items
            .map((i) => `<tr><td>${escapeHtml(i.name)}</td><td align="center">${i.quantity}</td><td align="right">${fmt(i.subtotal)}</td></tr>`)
            .join('');
        await transporter.sendMail({
            from: `"AgriStore" <${GMAIL_USER}>`,
            to: user.email,
            subject: `Pedido ${pedido.numero} confirmado`,
            html: `<p>Hola ${escapeHtml(user.realName)}, recibimos tu pedido <strong>${pedido.numero}</strong>.</p>
<table cellpadding="6" style="border-collapse:collapse">${filas}
<tr><td colspan="2">Envío</td><td align="right">${pedido.envio ? fmt(pedido.envio) : 'Gratis'}</td></tr>
<tr><td colspan="2"><strong>Total</strong></td><td align="right"><strong>${fmt(pedido.total)}</strong></td></tr></table>
<p>Puedes seguirlo en <a href="${CLIENT_URL}/cuenta/pedidos/${pedido._id}">Mis pedidos</a>.</p>`,
        });
        return true;
    } catch (error) {
        logger.error({ err: error, pedido: pedido.numero }, 'No se pudo enviar la confirmación del pedido');
        return false;
    }
};

const escapeHtml = (texto = '') =>
    String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Crea el pedido en una transacción: cada producto descuenta su stock solo si alcanza.
// Si uno falla, no se descuenta nada ni se crea el pedido. Precios, ofertas y envío los calcula el servidor.
export const crearPedido = async (req, res) => {
    const items = agruparItems(req.body.items);
    const ahora = new Date();
    let pedido;
    try {
        await mongoose.connection.transaction(async (session) => {
            const lineas = [];
            for (const { product: id, quantity } of items) {
                const product = await Product.findOneAndUpdate(
                    { _id: id, stock: { $gte: quantity } },
                    { $inc: { stock: -quantity } },
                    { returnDocument: 'after', session, projection: { name: 1, price: 1, offer: 1, images: 1, stock: 1 } },
                );
                if (!product) {
                    const existente = await Product.findById(id).select('name stock').session(session).lean();
                    throw existente
                        ? new PedidoError(409, 'OUT_OF_STOCK', `Solo quedan ${existente.stock} de "${existente.name}"`, {
                              product: id,
                              disponible: existente.stock,
                          })
                        : new PedidoError(404, 'PRODUCT_NOT_FOUND', 'Un producto del carrito ya no existe', { product: id });
                }
                const unitPrice = precioVigente(product, ahora);
                lineas.push({
                    product: product._id,
                    name: product.name,
                    image: product.images?.[0],
                    unitPrice,
                    quantity,
                    subtotal: redondear(unitPrice * quantity),
                });
            }

            const subtotal = redondear(lineas.reduce((s, l) => s + l.subtotal, 0));
            const envio = subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO;
            const total = redondear(subtotal + envio);
            // Un precio cambió (por ejemplo, terminó una oferta): se avisa antes de cobrar otra cantidad
            if (req.body.totalVisto !== undefined && redondear(req.body.totalVisto) !== total) {
                throw new PedidoError(409, 'PRICE_CHANGED', `El precio de tu carrito cambió: ahora el total es ${fmt(total)}. Revísalo y confirma de nuevo`);
            }
            [pedido] = await Pedido.create(
                [
                    {
                        numero: generarNumero(),
                        user: req.user.id,
                        items: lineas,
                        subtotal,
                        envio,
                        total,
                        direccion: req.body.direccion,
                        pago: { metodo: 'simulado', referencia: `SIM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, fecha: ahora },
                        historial: [{ estado: 'pagado', fecha: ahora, por: req.user.id }],
                    },
                ],
                { session },
            );
        });
    } catch (error) {
        return responderError(res, error);
    }

    const correoEnviado = await enviarConfirmacion(pedido, req.user.id);
    res.status(201).json({ ...pedido.toJSON(), correoEnviado });
};

export const misPedidos = async (req, res) => {
    const pag = resolverPaginacion(req.validatedQuery, { porDefecto: 10 });
    const filtro = { user: req.user.id };
    const [items, total] = await Promise.all([
        Pedido.find(filtro).sort({ createdAt: -1 }).skip(pag.skip).limit(pag.limit).lean(),
        Pedido.countDocuments(filtro),
    ]);
    // Del historial, la lista solo necesita desde cuándo está en su estado actual
    const resumidos = items.map(({ historial, ...pedido }) => ({ ...pedido, estadoDesde: historial?.at(-1)?.fecha ?? pedido.createdAt }));
    enviarPagina(res, resumidos, total, pag);
};

// Un cliente solo ve sus pedidos; el administrador ve todos. Si no es suyo, 404 (no revela que existe).
const cargarPedido = async (req) => {
    const pedido = await Pedido.findById(req.params.id).populate('user', 'realName lastName email phoneNumber');
    if (!pedido) return null;
    if (req.user.role !== 'admin' && String(pedido.user?._id) !== req.user.id) return null;
    return pedido;
};

export const obtenerPedido = async (req, res) => {
    const pedido = await cargarPedido(req);
    if (!pedido) return res.status(404).json({ message: 'Pedido no encontrado', code: 'ORDER_NOT_FOUND' });
    const json = pedido.toJSON();
    // El cliente no necesita su propio perfil completo en la respuesta
    if (req.user.role !== 'admin') json.user = json.user._id;
    res.json(json);
};

// Cambia el estado y, si se cancela, devuelve el stock, todo en la misma transacción.
// La condición sobre el estado actual evita que dos peticiones simultáneas cancelen dos veces.
const aplicarEstado = async (pedidoId, desde, hacia, { por, nota }) => {
    let actualizado;
    await mongoose.connection.transaction(async (session) => {
        actualizado = await Pedido.findOneAndUpdate(
            { _id: pedidoId, estado: desde },
            { $set: { estado: hacia }, $push: { historial: { estado: hacia, fecha: new Date(), por, nota } } },
            { returnDocument: 'after', session },
        );
        if (!actualizado) throw new PedidoError(409, 'ORDER_CHANGED', 'El pedido cambió mientras tanto. Recarga la página');
        if (hacia === 'cancelado') {
            await Product.bulkWrite(
                actualizado.items.map((i) => ({ updateOne: { filter: { _id: i.product }, update: { $inc: { stock: i.quantity } } } })),
                { session },
            );
        }
    });
    return actualizado;
};

export const cambiarEstado = async (req, res) => {
    const pedido = await Pedido.findById(req.params.id).select('estado').lean();
    if (!pedido) return res.status(404).json({ message: 'Pedido no encontrado', code: 'ORDER_NOT_FOUND' });
    const { estado } = req.body;
    if (!TRANSICIONES[pedido.estado].includes(estado)) {
        return res.status(409).json({ message: `Un pedido ${pedido.estado} no puede pasar a ${estado}`, code: 'INVALID_TRANSITION' });
    }
    try {
        res.json(await aplicarEstado(pedido._id, pedido.estado, estado, { por: req.user.id, nota: req.body.nota }));
    } catch (error) {
        responderError(res, error);
    }
};

// El cliente puede cancelar su pedido mientras no se haya enviado
export const cancelarPedido = async (req, res) => {
    const pedido = await cargarPedido(req);
    if (!pedido) return res.status(404).json({ message: 'Pedido no encontrado', code: 'ORDER_NOT_FOUND' });
    if (pedido.estado !== 'pagado') {
        return res.status(409).json({ message: 'Solo se puede cancelar un pedido que aún no se ha enviado', code: 'INVALID_TRANSITION' });
    }
    try {
        const actualizado = await aplicarEstado(pedido._id, 'pagado', 'cancelado', { por: req.user.id });
        res.json(actualizado);
    } catch (error) {
        responderError(res, error);
    }
};

const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listarPedidos = async (req, res) => {
    const { estado, q } = req.validatedQuery;
    const filtro = {};
    if (estado) filtro.estado = estado;
    if (q) filtro.numero = new RegExp(escaparRegex(q.toUpperCase()));
    const pag = resolverPaginacion(req.validatedQuery);
    const [items, total] = await Promise.all([
        Pedido.find(filtro)
            .sort({ createdAt: -1 })
            .skip(pag.skip)
            .limit(pag.limit)
            .select('-historial')
            .populate('user', 'realName lastName email')
            .lean(),
        Pedido.countDocuments(filtro),
    ]);
    enviarPagina(res, items, total, pag);
};

// Resumen para el panel: los pedidos cancelados no cuentan como venta
export const resumen = async (req, res) => {
    const { meses, umbralStock } = req.validatedQuery;
    const desde = new Date();
    desde.setUTCDate(1);
    desde.setUTCHours(0, 0, 0, 0);
    desde.setUTCMonth(desde.getUTCMonth() - (meses - 1));
    const zona = 'America/Mexico_City';
    const vendidos = { estado: { $ne: 'cancelado' } };

    const [totales, porMes, masVendidos, porEstado, stockBajo] = await Promise.all([
        Pedido.aggregate([
            { $match: vendidos },
            { $group: { _id: null, pedidos: { $sum: 1 }, ingresos: { $sum: '$total' }, unidades: { $sum: { $sum: '$items.quantity' } } } },
        ]),
        Pedido.aggregate([
            { $match: { ...vendidos, createdAt: { $gte: desde } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: zona } },
                    pedidos: { $sum: 1 },
                    ingresos: { $sum: '$total' },
                },
            },
            { $sort: { _id: 1 } },
        ]),
        Pedido.aggregate([
            { $match: vendidos },
            { $unwind: '$items' },
            { $group: { _id: '$items.product', name: { $last: '$items.name' }, unidades: { $sum: '$items.quantity' }, ingresos: { $sum: '$items.subtotal' } } },
            { $sort: { unidades: -1 } },
            { $limit: 10 },
        ]),
        Pedido.aggregate([{ $group: { _id: '$estado', pedidos: { $sum: 1 } } }]),
        Product.find({ stock: { $lte: umbralStock } }).sort({ stock: 1, name: 1 }).limit(20).select('name stock price').lean(),
    ]);

    const t = totales[0] || { pedidos: 0, ingresos: 0, unidades: 0 };
    res.json({
        totales: {
            pedidos: t.pedidos,
            ingresos: redondear(t.ingresos),
            unidades: t.unidades,
            ticketPromedio: t.pedidos ? redondear(t.ingresos / t.pedidos) : 0,
        },
        porMes: porMes.map((m) => ({ mes: m._id, pedidos: m.pedidos, ingresos: redondear(m.ingresos) })),
        masVendidos: masVendidos.map((p) => ({ product: p._id, name: p.name, unidades: p.unidades, ingresos: redondear(p.ingresos) })),
        porEstado: Object.fromEntries(porEstado.map((e) => [e._id, e.pedidos])),
        stockBajo,
    });
};
