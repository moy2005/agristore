// Arranque para desarrollo local. En Vercel se usa api/index.js.
import app from './app.js';
import { connectDB } from './db/connection.js';
import { logger } from './libs/logger.js';

const PORT = process.env.PORT || 4000;

try {
    await connectDB();
    app.listen(PORT, () => {
        logger.info(`Servidor escuchando en http://localhost:${PORT}`);
    });
} catch {
    logger.error('No se pudo iniciar el servidor sin base de datos.');
    process.exit(1);
}
