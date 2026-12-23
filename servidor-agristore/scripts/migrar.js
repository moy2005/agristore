// Pone al día los datos creados con versiones anteriores. Se puede repetir sin riesgo.
//
//   npm run db:migrar
//
// Conviene hacer antes un respaldo: npm run db:respaldo

import mongoose from 'mongoose';
import { MONGODB_URI } from '../src/config/env.js';

await mongoose.connect(MONGODB_URI);
const { db } = mongoose.connection;

try {
    console.log(`Base: ${db.databaseName}`);
    // La recuperación ya solo es por correo: se retira el hash de la palabra secreta
    const { modifiedCount } = await db.collection('users').updateMany({ secretWord: { $exists: true } }, { $unset: { secretWord: '' } });
    console.log(`Cuentas sin palabra secreta: ${modifiedCount} actualizadas`);
} finally {
    await mongoose.disconnect();
}
