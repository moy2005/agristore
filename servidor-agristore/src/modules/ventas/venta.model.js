import mongoose from 'mongoose';

// Venta de un producto. El precio unitario y el total los calcula el servidor al comprar.
const saleSchema = new mongoose.Schema(
    {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        quantity: {
            type: Number,
            required: true,
            min: 1,
            validate: { validator: Number.isInteger, message: 'La cantidad debe ser entera' },
        },
        unitPrice: { type: Number, required: true, min: 0 },
        totalPrice: { type: Number, required: true, min: 0 },
        saleDate: { type: Date, default: Date.now },
    },
    { timestamps: true },
);

// Historial de compras de cada usuario, del más reciente al más antiguo
saleSchema.index({ user: 1, createdAt: -1 });
saleSchema.index({ product: 1 });

export default mongoose.model('Ventas', saleSchema);
