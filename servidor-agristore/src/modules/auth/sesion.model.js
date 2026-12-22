import mongoose from 'mongoose';

// Sesión de un dispositivo: guarda solo el hash del refresh token.
// Cada renovación marca el token como usado y emite otro de la misma familia;
// si un token usado vuelve a llegar (posible robo), se revoca toda la familia.
const sesionSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        tokenHash: { type: String, required: true, unique: true },
        familia: { type: String, required: true, index: true },
        expiresAt: { type: Date, required: true },
        usadoAt: { type: Date, default: null },
        revocadaAt: { type: Date, default: null },
        userAgent: { type: String, maxlength: 200 },
        ip: { type: String, maxlength: 64 },
    },
    { timestamps: true },
);

// MongoDB borra la sesión al expirar
sesionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Sesion', sesionSchema, 'sesiones');
