import mongoose from 'mongoose';

const ubicacionSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            trim: true,
            default: 'AgriStore',
        },
        // Calle, número y colonia
        direccion: {
            type: String,
            required: true,
            trim: true,
        },
        // Ciudad, estado y código postal
        ciudad: {
            type: String,
            required: true,
            trim: true,
        },
        horario: {
            type: String,
            trim: true,
        },
        telefono: {
            type: String,
            trim: true,
        },
        latitud: {
            type: Number,
            required: true,
        },
        longitud: {
            type: Number,
            required: true,
        },
        orden: {
            type: Number,
            default: 0,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.model('Ubicacion', ubicacionSchema);

