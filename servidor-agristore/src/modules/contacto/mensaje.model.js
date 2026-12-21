import mongoose from 'mongoose';

// Mensajes del formulario de contacto. Se borran solos al año.
const mensajeSchema = new mongoose.Schema(
    {
        nombre: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
        telefono: { type: String, trim: true, maxlength: 20 },
        asunto: { type: String, required: true, trim: true, maxlength: 120 },
        mensaje: { type: String, required: true, trim: true, maxlength: 3000 },
        leido: { type: Boolean, default: false },
    },
    { timestamps: true },
);

mensajeSchema.index({ createdAt: -1 });
mensajeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60, name: 'retencion_1_anio' });

mensajeSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.__v;
        return ret;
    },
});

export default mongoose.model('Mensaje', mensajeSchema);
