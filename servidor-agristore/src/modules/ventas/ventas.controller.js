import mongoose from 'mongoose';
import Sale from './venta.model.js';
import Product from '../catalogo/producto.model.js';

class CompraError extends Error {
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

// Compra de un producto en una transacción: el stock se descuenta solo si alcanza
// (condición stock >= cantidad en la misma operación) y la venta se registra junto con él.
// Si algo falla, no queda ni el descuento ni la venta. El precio lo pone el servidor.
export const purchaseProduct = async (req, res) => {
    const { id } = req.params;
    const { quantity } = req.body;

    let sale;
    try {
        await mongoose.connection.transaction(async (session) => {
            const product = await Product.findOneAndUpdate(
                { _id: id, stock: { $gte: quantity } },
                { $inc: { stock: -quantity } },
                { new: true, session },
            );

            if (!product) {
                const existe = await Product.exists({ _id: id }).session(session);
                throw existe
                    ? new CompraError(409, 'OUT_OF_STOCK', 'Stock insuficiente')
                    : new CompraError(404, 'PRODUCT_NOT_FOUND', 'Producto no encontrado');
            }

            const totalPrice = Math.round(product.price * quantity * 100) / 100;
            [sale] = await Sale.create(
                [{ product: product._id, user: req.user.id, quantity, unitPrice: product.price, totalPrice }],
                { session },
            );
        });
    } catch (error) {
        if (error instanceof CompraError) {
            return res.status(error.status).json({ message: error.message, code: error.code });
        }
        throw error;
    }

    res.status(201).json({ message: 'Venta registrada exitosamente', sale });
};
