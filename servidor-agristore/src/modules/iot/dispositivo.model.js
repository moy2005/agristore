import mongoose from "mongoose";

const dispositivoSchema = new mongoose.Schema(
    {
        macAddress: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        // Clave del dispositivo (cabecera X-Device-Key). Solo se guarda su SHA-256;
        // el prefijo sirve para reconocerla en el panel sin mostrarla completa.
        keyHash: { type: String, select: false, index: { unique: true, sparse: true } },
        keyPrefix: { type: String, default: null },
        keyCreatedAt: { type: Date, default: null },
        // Última vez que el dispositivo envió telemetría
        lastSeenAt: { type: Date, default: null },
    },
    {
        timestamps: true,
        toJSON: {
            transform: (doc, ret) => {
                delete ret.keyHash;
                delete ret.__v;
                ret.hasKey = Boolean(ret.keyPrefix);
                return ret;
            },
        },
    }
);

export default mongoose.model("Dispositivo", dispositivoSchema);
