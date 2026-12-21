import mongoose from 'mongoose';

// Historial de telemetría en una colección time series de MongoDB.
// Se guarda como máximo una lectura por minuto por dispositivo y se borra sola a los 90 días.
export const LECTURA_INTERVALO_MS = 60 * 1000;
export const LECTURA_RETENCION_DIAS = 90;

const lecturaSchema = new mongoose.Schema(
    {
        ts: { type: Date, required: true },
        mac: { type: String, required: true },
        temperatura: Number,
        humedad: Number,
        humedadSuelo: Number,
        luz: Number,
        ventiladorVelocidad: Number,
        ventanaAbierta: Boolean,
        ventiladorActivo: Boolean,
        riegoActivo: Boolean,
    },
    {
        timeseries: { timeField: 'ts', metaField: 'mac', granularity: 'minutes' },
        expireAfterSeconds: LECTURA_RETENCION_DIAS * 24 * 60 * 60,
        versionKey: false,
    },
);

export default mongoose.model('Lectura', lecturaSchema, 'lecturas');
