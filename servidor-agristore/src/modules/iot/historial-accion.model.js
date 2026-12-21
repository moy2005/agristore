import mongoose from 'mongoose';

const historialAccionesSchema = new mongoose.Schema({
    macAddress: {
        type: String,
        required: true,
    },
    accion: {
        type: String,
        required: true,
        enum: ['ventilador', 'ventana', 'riego'], // Tipos de acciones permitidas
    },
    estadoAnterior: {
        type: String,
        required: true,
    },
    estadoNuevo: {
        type: String,
        required: true,
    },
    // panel: comando enviado desde la web (queda el usuario); dispositivo: reportado por el ESP32
    origen: {
        type: String,
        enum: ['panel', 'dispositivo'],
        default: 'dispositivo',
    },
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

// Consultas del panel: acciones de un dispositivo, de la más reciente a la más antigua
historialAccionesSchema.index({ macAddress: 1, createdAt: -1 });

const HistorialAcciones = mongoose.model('HistorialAcciones', historialAccionesSchema);

export default HistorialAcciones;

