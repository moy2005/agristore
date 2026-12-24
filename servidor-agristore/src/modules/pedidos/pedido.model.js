import mongoose from 'mongoose';

// Estados de un pedido. El pago es simulado: el pedido nace pagado y no se guarda
// ningún dato de tarjeta.
export const ESTADOS = ['pagado', 'enviado', 'entregado', 'cancelado'];

// Cambios de estado permitidos desde el panel
export const TRANSICIONES = {
    pagado: ['enviado', 'cancelado'],
    enviado: ['entregado'],
    entregado: [],
    cancelado: [],
};

// Copia del producto al momento de la compra: el pedido no cambia si después
// se edita o se borra el producto.
const itemSchema = new mongoose.Schema(
    {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true, maxlength: 120 },
        image: { type: String, maxlength: 500 },
        unitPrice: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
        subtotal: { type: Number, required: true, min: 0 },
    },
    { _id: false },
);

const direccionSchema = new mongoose.Schema(
    {
        nombre: { type: String, required: true, trim: true, maxlength: 120 },
        telefono: { type: String, required: true, trim: true, maxlength: 20 },
        calle: { type: String, required: true, trim: true, maxlength: 200 },
        colonia: { type: String, trim: true, maxlength: 120 },
        ciudad: { type: String, required: true, trim: true, maxlength: 120 },
        estado: { type: String, required: true, trim: true, maxlength: 80 },
        cp: { type: String, required: true, trim: true, maxlength: 10 },
        referencias: { type: String, trim: true, maxlength: 300 },
    },
    { _id: false },
);

const pedidoSchema = new mongoose.Schema(
    {
        numero: { type: String, required: true, unique: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        items: {
            type: [itemSchema],
            validate: { validator: (items) => items.length > 0, message: 'El pedido no tiene productos' },
        },
        subtotal: { type: Number, required: true, min: 0 },
        envio: { type: Number, required: true, min: 0 },
        total: { type: Number, required: true, min: 0 },
        direccion: { type: direccionSchema, required: true },
        estado: { type: String, enum: ESTADOS, default: 'pagado' },
        pago: {
            metodo: { type: String, enum: ['simulado'], default: 'simulado' },
            referencia: String,
            fecha: Date,
        },
        historial: [
            {
                _id: false,
                estado: { type: String, enum: ESTADOS, required: true },
                fecha: { type: Date, default: Date.now },
                por: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
                nota: { type: String, maxlength: 300 },
            },
        ],
    },
    {
        timestamps: true,
        toJSON: {
            transform: (doc, ret) => {
                delete ret.__v;
                return ret;
            },
        },
    },
);

pedidoSchema.index({ user: 1, createdAt: -1 });
pedidoSchema.index({ estado: 1, createdAt: -1 });
pedidoSchema.index({ createdAt: -1 });
pedidoSchema.index({ 'items.product': 1 });

export default mongoose.model('Pedido', pedidoSchema);
