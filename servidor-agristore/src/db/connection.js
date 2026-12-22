// Conexión a MongoDB reutilizable.
// En Vercel cada invocación puede reutilizar el mismo proceso: la promesa de conexión
// se guarda en globalThis para no abrir una conexión nueva por petición.

import mongoose from "mongoose";
import { MONGODB_URI, NODE_ENV } from "../config/env.js";
import { logger } from '../libs/logger.js';

const cache = globalThis.__agristoreMongo ?? (globalThis.__agristoreMongo = { promise: null });

export const connectDB = () => {
    if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);

    if (!cache.promise) {
        cache.promise = mongoose
            .connect(MONGODB_URI, {
                // Las pruebas abren una conexión por archivo a la vez: con red lenta 10 s no alcanzan
                serverSelectionTimeoutMS: NODE_ENV === "test" ? 40_000 : 10_000,
                maxPoolSize: 10,
            })
            .then((instance) => {
                logger.info({ db: instance.connection.name }, "MongoDB conectado");
                return instance;
            })
            .catch((error) => {
                // Se limpia la caché para que la siguiente petición vuelva a intentarlo
                cache.promise = null;
                logger.error({ err: error }, "Error al conectar MongoDB");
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
