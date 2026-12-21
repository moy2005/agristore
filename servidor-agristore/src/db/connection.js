// Conexión a MongoDB reutilizable.
// En Vercel cada invocación puede reutilizar el mismo proceso: la promesa de conexión
// se guarda en globalThis para no abrir una conexión nueva por petición.

import mongoose from "mongoose";
import { MONGODB_URI } from "../config/env.js";

const cache = globalThis.__agristoreMongo ?? (globalThis.__agristoreMongo = { promise: null });

export const connectDB = () => {
    if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);

    if (!cache.promise) {
        cache.promise = mongoose
            .connect(MONGODB_URI, {
                serverSelectionTimeoutMS: 10_000,
                maxPoolSize: 10,
            })
            .then((instance) => {
                console.log("MongoDB conectado:", instance.connection.name);
                return instance;
            })
            .catch((error) => {
                // Se limpia la caché para que la siguiente petición vuelva a intentarlo
                cache.promise = null;
                console.error("Error al conectar MongoDB:", error.message);
                throw error;
            });
    }

    return cache.promise;
};

// Middleware: garantiza la conexión antes de atender cada petición
export const ensureDB = async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
};
