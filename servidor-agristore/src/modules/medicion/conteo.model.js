import mongoose from 'mongoose';

// Lo que se cuenta en la tienda, en el orden en que ocurre una compra
export const EVENTOS = ['producto', 'carrito', 'pedido', 'registro'];

// Cuántas veces pasó cada cosa en un día. No guarda quién, desde dónde ni qué producto.
const conteoSchema = new mongoose.Schema({
    dia: { type: String, required: true }, // 2026-12-29, hora del centro de México
    evento: { type: String, enum: EVENTOS, required: true },
    veces: { type: Number, default: 0 },
});

conteoSchema.index({ dia: 1, evento: 1 }, { unique: true });

export default mongoose.model('Conteo', conteoSchema);
