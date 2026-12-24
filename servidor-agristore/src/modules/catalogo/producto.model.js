import mongoose from "mongoose";

// Con estas o menos, el producto está por agotarse
export const POCAS_EXISTENCIAS = 5;

// Reseña de un cliente. Se guarda el nombre visible (nombre + inicial del apellido)
// para mostrarla sin exponer los datos personales del usuario.
const reviewSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        userName: { type: String, trim: true, maxlength: 60 },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String, required: true, trim: true, maxlength: 1000 },
        createdAt: { type: Date, default: Date.now },
    },
    { _id: true },
);

// Precio rebajado hasta una fecha (ver ofertas.js)
const offerSchema = new mongoose.Schema(
    {
        price: { type: Number, required: true, min: 0 },
        endsAt: { type: Date, required: true },
    },
    { _id: false },
);

const productSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 120 },
        description: { type: String, required: true, trim: true, maxlength: 5000 },
        price: { type: Number, required: true, min: 0 },
        offer: { type: offerSchema, default: null },
        stock: {
            type: Number,
            required: true,
            min: 0,
            validate: { validator: Number.isInteger, message: 'El stock debe ser un número entero' },
        },
        images: { type: [String], default: [] },
        // Ficha técnica: pares etiqueta/valor (composición, presentación, dosis…)
        ficha: {
            type: [
                {
                    _id: false,
                    etiqueta: { type: String, required: true, trim: true, maxlength: 40 },
                    valor: { type: String, required: true, trim: true, maxlength: 200 },
                },
            ],
            default: [],
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: true,
        },
        // Aparece en "Para tu próxima siembra", en el inicio
        featured: { type: Boolean, default: false },
        // Promedio de las reseñas, lo calcula el servidor
        rating: { type: Number, default: 0, min: 0, max: 5 },
        reviews: { type: [reviewSchema], default: [] },
    },
    {
        timestamps: true,
        toJSON: {
            transform: (doc, ret) => {
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Búsqueda por texto (nombre pesa más que la descripción) y filtros del catálogo
productSchema.index({ name: 'text', description: 'text' }, { weights: { name: 5, description: 1 }, default_language: 'spanish', name: 'productos_texto' });
productSchema.index({ category: 1, price: 1 });
productSchema.index({ price: 1 });
productSchema.index({ stock: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ 'offer.endsAt': 1 });

export default mongoose.model('Product', productSchema);
