// Verifica la base de datos: conexión, colecciones, documentos, tamaño e índices.
//
//   npm run db:check                 solo informa
//   npm run db:check -- --sincronizar crea los índices que faltan y borra los que sobran
//
// Atlas M0 permite 512 MB: se avisa al pasar del 80 %.

import { parseArgs } from 'node:util';
import mongoose from 'mongoose';
import { connectDB } from '../src/db/connection.js';
import { modelos } from '../src/db/modelos.js';

const { values } = parseArgs({ options: { sincronizar: { type: 'boolean', default: false } } });
const LIMITE_M0 = 512 * 1024 * 1024;
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

let problemas = 0;

try {
    const inicio = Date.now();
    await connectDB();
    const db = mongoose.connection.db;
    await db.admin().command({ ping: 1 });
    const { version } = await db.admin().command({ buildInfo: 1 });
    console.log(`✔ Conectado a "${db.databaseName}" (MongoDB ${version}) en ${Date.now() - inicio} ms\n`);

    const stats = await db.command({ dbStats: 1 });
    const usado = stats.dataSize + stats.indexSize;
    console.log(`Tamaño: datos ${mb(stats.dataSize)} + índices ${mb(stats.indexSize)} = ${mb(usado)} de 512 MB (${((usado / LIMITE_M0) * 100).toFixed(1)} %)`);
    if (usado > LIMITE_M0 * 0.8) {
        problemas++;
        console.log('⚠ Más del 80 % del límite de Atlas M0');
    }

    console.log('\nColecciones:');
    const colecciones = (await db.listCollections({}, { nameOnly: false }).toArray())
        .filter((c) => !c.name.startsWith('system.'))
        .sort((a, b) => a.name.localeCompare(b.name));
    for (const c of colecciones) {
        const total = await db.collection(c.name).estimatedDocumentCount();
        const tipo = c.type === 'timeseries' ? ' (time series)' : '';
        console.log(`  ${c.name.padEnd(22)} ${String(total).padStart(8)} documentos${tipo}`);
    }

    console.log('\nÍndices declarados en los modelos frente a los de la base:');
    for (const Model of modelos()) {
        await Model.createCollection().catch(() => {});
        const { toCreate, toDrop } = await Model.diffIndexes();
        if (!toCreate.length && !toDrop.length) {
            console.log(`  ✔ ${Model.collection.name}`);
            continue;
        }
        problemas++;
        const faltan = toCreate.map((i) => JSON.stringify(i.key ?? i)).join(', ');
        console.log(`  ⚠ ${Model.collection.name}${faltan ? ` · faltan: ${faltan}` : ''}${toDrop.length ? ` · sobran: ${toDrop.join(', ')}` : ''}`);
        if (values.sincronizar) {
            await Model.syncIndexes();
            console.log('    → sincronizado');
        }
    }

    console.log(problemas ? `\n${problemas} aviso(s).${values.sincronizar ? '' : ' Usa --sincronizar para corregir los índices.'}` : '\nTodo en orden.');
} catch (error) {
    console.error(`✖ ${error.message}`);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
