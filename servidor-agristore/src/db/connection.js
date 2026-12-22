// Conexión a MongoDB reutilizable.
// En Vercel cada invocación puede reutilizar el mismo proceso: la promesa de conexión
// se guarda en globalThis para no abrir una conexión nueva por petición.

import mongoose from "mongoose";
import { MONGODB_URI, NODE_ENV } from "../config/env.js";
import { logger } from '../libs/logger.js';

// En Vercel conviene fallar pronto; en local y en las pruebas, una red lenta necesita más margen
const ESPERA_MS = NODE_ENV === "production" ? 10_000 : 40_000;

export const esErrorDeRed = (error) => error?.name === "MongooseServerSelectionError";

// El error de selección trae la topología completa (cientos de líneas): basta el estado de cada nodo
const resumir = (error) => {
    if (!esErrorDeRed(error)) return { err: error };
    const nodos = [...(error.reason?.servers?.values() ?? [])].map(
        ({ address, type, error: causa }) => `${address}: ${causa?.message ?? type}`,
    );
    return { motivo: error.message, nodos };
};

const cache = globalThis.__agristoreMongo ?? (globalThis.__agristoreMongo = { promise: null });

export const connectDB = () => {
    if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);

    if (!cache.promise) {
        cache.promise = mongoose
            .connect(MONGODB_URI, {
                serverSelectionTimeoutMS: ESPERA_MS,
                maxPoolSize: 10,
            })
            .then((instance) => {
                logger.info({ db: instance.connection.name }, "MongoDB conectado");
                return instance;
            })
            .catch((error) => {
                // Se limpia la caché para que la siguiente petición vuelva a intentarlo
                cache.promise = null;
                logger.error(resumir(error), "Error al conectar MongoDB");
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
