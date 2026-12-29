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

    // Privacidad y cookies ahora son páginas fijas: se apagan los textos iniciales, solo si nadie los cambió
    const iniciales = [
        { title: 'Privacidad', resumen: 'Usamos tus datos para entregar tus pedidos, responderte y mostrarte tu invernadero.' },
        { title: 'Cookies', resumen: 'Solo usamos las necesarias para que puedas entrar a tu cuenta.' },
    ];
    const apagadas = await db.collection('politicas').updateMany({ $or: iniciales, estado: { $ne: false } }, { $set: { estado: false } });
    console.log(`Políticas que pasaron a ser páginas fijas: ${apagadas.modifiedCount} apagadas`);
} finally {
    await mongoose.disconnect();
}
