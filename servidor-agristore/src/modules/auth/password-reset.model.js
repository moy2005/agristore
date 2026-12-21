import mongoose from 'mongoose';

// Solicitudes de restablecimiento de contraseña. Se guarda solo el hash del token;
// el documento se borra solo al expirar (índice TTL) y el token sirve una única vez.
const passwordResetSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        tokenHash: { type: String, required: true, unique: true },
        expiresAt: { type: Date, required: true, index: { expires: 0 } },
        usedAt: { type: Date, default: null },
    },
    { timestamps: true },
);

export default mongoose.model('PasswordReset', passwordResetSchema);
