// Deja lista la base de producción: datos al día, índices y, solo la primera vez, el catálogo y los
// textos. Después de publicar, los precios y las descripciones se cambian desde el panel: repetir esto
// no los toca.
//
//   npm run produccion:admin -- --email …   (primero: el catálogo necesita un administrador)
//   npm run produccion:preparar

import { spawnSync } from 'node:child_process';
import mongoose from 'mongoose';
import { MONGODB_URI } from '../src/config/env.js';

await mongoose.connect(MONGODB_URI);
const { db } = mongoose.connection;
const conCatalogo = await db.collection('products').findOne({}, { projection: { _id: 1 } });
await mongoose.disconnect();

if (db.databaseName !== 'agristore') {
    console.error(`.env.produccion apunta a la base "${db.databaseName}". La de producción se llama "agristore".`);
    process.exit(1);
}

const pasos = [
    ['Datos al día', 'scripts/migrar.js'],
    !conCatalogo && ['Catálogo y textos', 'scripts/seed.js'],
    ['Índices', 'scripts/db-check.js', '--sincronizar'],
].filter(Boolean);

for (const [titulo, ...orden] of pasos) {
    console.log(`\n── ${titulo}`);
    const { status } = spawnSync(process.execPath, orden, { stdio: 'inherit' });
    if (status !== 0) process.exit(status ?? 1);
}
if (conCatalogo) console.log('\nEl catálogo ya existía y no se tocó.');
