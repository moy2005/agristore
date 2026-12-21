// Restaura un respaldo hecho con npm run db:respaldo.
//
//   npm run db:restaurar -- --carpeta respaldos/agristore-2026-... --confirmar <nombre de la base>
//   (añade --reemplazar para vaciar antes las colecciones que ya tienen datos)
//
// --confirmar debe coincidir con la base de MONGODB_URI, para no restaurar en la base equivocada.
// Sin --reemplazar, las colecciones que ya tienen documentos se omiten.

import { parseArgs } from 'node:util';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDB } from '../src/db/connection.js';
import { modelos } from '../src/db/modelos.js';

const { EJSON } = mongoose.mongo.BSON;
const LOTE = 1000;

const { values } = parseArgs({
    options: {
        carpeta: { type: 'string' },
        confirmar: { type: 'string' },
        reemplazar: { type: 'boolean', default: false },
    },
});

if (!values.carpeta) {
    console.error('Uso: npm run db:restaurar -- --carpeta <ruta del respaldo> --confirmar <nombre de la base> [--reemplazar]');
    process.exit(1);
}

try {
    await connectDB();
    const db = mongoose.connection.db;
    if (values.confirmar !== db.databaseName) {
        throw new Error(`La base de MONGODB_URI es "${db.databaseName}". Repite con --confirmar ${db.databaseName} si es la correcta.`);
    }

    const carpeta = path.resolve(values.carpeta);
    const manifiesto = JSON.parse(await readFile(path.join(carpeta, 'manifiesto.json'), 'utf8'));

    // Crea colecciones (incluida la time series) e índices tal como los declaran los modelos
    for (const Model of modelos()) await Model.init();

    for (const [name, info] of Object.entries(manifiesto.colecciones)) {
        const coleccion = db.collection(name);
        const existentes = await coleccion.countDocuments({}, { limit: 1 });
        if (existentes && !values.reemplazar) {
            console.log(`  ${name.padEnd(22)} omitida (ya tiene datos; usa --reemplazar)`);
            continue;
        }
        if (existentes) await coleccion.deleteMany({});
        if (info.timeseries && !(await db.listCollections({ name }).hasNext())) {
            await db.createCollection(name, { timeseries: info.timeseries });
        }

        let lote = [];
        let total = 0;
        const lineas = createInterface({ input: createReadStream(path.join(carpeta, `${name}.ndjson`)), crlfDelay: Infinity });
        for await (const linea of lineas) {
            if (!linea.trim()) continue;
            lote.push(EJSON.parse(linea, { relaxed: false }));
            if (lote.length === LOTE) {
                await coleccion.insertMany(lote, { ordered: false });
                total += lote.length;
                lote = [];
            }
        }
        if (lote.length) {
            await coleccion.insertMany(lote, { ordered: false });
            total += lote.length;
        }
        console.log(`  ${name.padEnd(22)} ${String(total).padStart(8)} documentos`);
    }

    console.log(`\n✔ Restaurado en "${db.databaseName}"`);
} catch (error) {
    console.error(`✖ ${error.message}`);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
