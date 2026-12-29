import mongoose from 'mongoose';

// Quién responde por la tienda ante la ley: sale en Términos, Privacidad y en los formularios.
// Se guarda uno solo.
const datosLegalesSchema = new mongoose.Schema(
    {
        // Persona o empresa, como aparece en su registro fiscal
        nombre: { type: String, required: true, trim: true },
        domicilio: { type: String, required: true, trim: true },
        correo: { type: String, required: true, trim: true, lowercase: true },
        telefono: { type: String, required: true, trim: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    },
    { timestamps: true, collection: 'datoslegales' },
);

export default mongoose.model('DatosLegales', datosLegalesSchema);
