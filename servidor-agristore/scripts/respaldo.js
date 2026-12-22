// Respaldo de la base de datos (Atlas M0 no tiene respaldos automáticos).
//
//   npm run db:respaldo                       todas las colecciones
//   npm run db:respaldo -- --salida D:\respaldos
//
// Crea una carpeta <base>-<fecha>/ con un archivo .ndjson por colección, en Extended JSON
// canónico (conserva ObjectId, fechas y números tal cual). No incluye las sesiones.
// El respaldo contiene correos y hashes de contraseñas: guárdalo en un lugar privado.

import { parseArgs } from 'node:util';
import { createWriteStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { once } from 'node:events';
import mongoose from 'mongoose';
import { connectDB } from '../src/db/connection.js';

const { EJSON } = mongoose.mongo.BSON;
// Sesiones: datos temporales que no tiene sentido restaurar
const OMITIR = new Set(['sessions', 'sesiones']);

const { values } = parseArgs({ options: { salida: { type: 'string', default: 'respaldos' } } });

try {
    await connectDB();
    const db = mongoose.connection.db;
    const fecha = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const carpeta = path.resolve(values.salida, `${db.databaseName}-${fecha}`);
    await mkdir(carpeta, { recursive: true });

    const colecciones = (await db.listCollections().toArray()).filter((c) => !c.name.startsWith('system.') && !OMITIR.has(c.name));
    const manifiesto = { base: db.databaseName, fecha: new Date().toISOString(), colecciones: {} };

    for (const { name, type, options } of colecciones) {
        const archivo = createWriteStream(path.join(carpeta, `${name}.ndjson`));
        let total = 0;
        for await (const doc of db.collection(name).find({})) {
            if (!archivo.write(`${EJSON.stringify(doc, { relaxed: false })}\n`)) await once(archivo, 'drain');
            total++;
        }
        archivo.end();
        await once(archivo, 'finish');
        manifiesto.colecciones[name] = { documentos: total, ...(type === 'timeseries' && { timeseries: options.timeseries }) };
        console.log(`  ${name.padEnd(22)} ${String(total).padStart(8)} documentos`);
    }

    await writeFile(path.join(carpeta, 'manifiesto.json'), JSON.stringify(manifiesto, null, 2));
    console.log(`\n✔ Respaldo en ${carpeta}`);
} catch (error) {
    console.error(`✖ ${error.message}`);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
