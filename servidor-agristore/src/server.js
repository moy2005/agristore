// Arranque para desarrollo local. En Vercel se usa api/index.js.
import { setTimeout as esperar } from 'node:timers/promises';
import app from './app.js';
import { connectDB, esErrorDeRed } from './db/connection.js';
import { logger } from './libs/logger.js';

const PORT = process.env.PORT || 4000;
const INTENTOS = 5;
const PAUSA_MS = 3_000;

// Solo se reintentan los fallos de red: una contraseña incorrecta no se arregla esperando
const conectarConReintentos = async () => {
    for (let intento = 1; ; intento++) {
        try {
            return await connectDB();
        } catch (error) {
            if (!esErrorDeRed(error) || intento === INTENTOS) throw error;
            logger.warn(`Sin conexión con MongoDB (intento ${intento} de ${INTENTOS}). Se reintenta en ${PAUSA_MS / 1000} s.`);
            await esperar(PAUSA_MS);
        }
    }
};

try {
    await conectarConReintentos();
    app.listen(PORT, () => {
        logger.info(`Servidor escuchando en http://localhost:${PORT}`);
    });
} catch {
    logger.error('No se pudo iniciar el servidor sin base de datos. Revisa tu conexión, MONGODB_URI y el acceso por IP en Atlas.');
    process.exit(1);
}
