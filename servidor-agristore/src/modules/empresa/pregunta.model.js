import mongoose from "mongoose";

const faqSchema = new mongoose.Schema(
    {
        pregunta: { type: String, required: true },
        respuesta: { type: String, required: true },
        tema: { type: String, trim: true, default: 'General' }, // agrupa las preguntas en la página
        orden: { type: Number, default: 0 },
        estado: { type: Boolean, default: true } // true = activa, false = inactiva
    },
    {
        timestamps: true, // Crea los campos de createdAt y updatedAt automáticamente
    }
);

export default mongoose.model('FAQ', faqSchema);
