import mongoose from "mongoose";

// Esquema de la colección "categories"
const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true, // Asegura que los nombres sean únicos
            trim: true,
            maxlength: 80,
        },
        description: {
            type: String,
            trim: true,
            maxlength: 1000,
        },
        // Ruta /img/… del sitio o URL https. Sin imagen, la tienda muestra el recuadro del logo
        image: { type: String, trim: true, maxlength: 500, default: '' },
        // Posición en la tienda (de menor a mayor) y si aparece en el inicio
        order: { type: Number, default: 100, min: 0 },
        featured: { type: Boolean, default: false },
    },
    {
        timestamps: true, // Añade "createdAt" y "updatedAt"
    }
);

// Exportar modelo
export default mongoose.model('Category', categorySchema);

