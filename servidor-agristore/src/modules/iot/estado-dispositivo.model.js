import mongoose from "mongoose";

const estadoDispositivoSchema = new mongoose.Schema(
    {
        macAddress: {
            type: String,
            required: true,
            unique: true,
        },
        temperatura: {
            type: Number,
            required: true,
        },
        humedad: {
            type: Number,
            required: true,
        },
        humedadSuelo: {
            type: Number,
            required: true,
        },
        ventanaAbierta: {
            type: Boolean,
            required: true,
        },
        ventiladorActivo: {
            type: Boolean,
            required: true,
        },
        ventiladorVelocidad: {
            type: Number,
            required: true,
        },
        riegoActivo: {
            type: Boolean,
            required: true,
        },
        luz: {
            type: Number,
        },
        // Momento en que se guardó la última lectura en el historial (colección lecturas)
        lastReadingAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.model("EstadoDispositivo", estadoDispositivoSchema);

