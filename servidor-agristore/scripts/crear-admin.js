// Crea el primer administrador (o convierte en administrador una cuenta existente).
// El API nunca crea administradores desde el registro público; este script es la única vía inicial.
//
//   npm run crear-admin -- --email admin@empresa.com --nombre Ana --apellido Pérez --telefono 5512345678
//
// La contraseña y la palabra secreta se piden por consola para que no queden en el historial.

import { parseArgs } from 'node:util';
import readline from 'node:readline';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/db/connection.js';
import User from '../src/modules/auth/user.model.js';
import { registerSchema } from '../src/modules/auth/auth.schema.js';

const { values } = parseArgs({
    options: {
        email: { type: 'string' },
        nombre: { type: 'string' },
        apellido: { type: 'string' },
        telefono: { type: 'string' },
    },
});

if (!values.email) {
    console.error('Uso: npm run crear-admin -- --email correo --nombre Nombre --apellido Apellido --telefono 5512345678');
    process.exit(1);
}

// El iterador se crea al inicio para no perder líneas si la entrada llega antes de preguntar
const rl = readline.createInterface({ input, output, terminal: false });
const lines = rl[Symbol.asyncIterator]();
const ask = async (question) => {
    output.write(question);
    const { value } = await lines.next();
    return (value ?? '').trim();
};

try {
    await connectDB();
    const email = values.email.trim().toLowerCase();
    const existing = await User.findOne({ email });

    if (existing?.role === 'admin') {
        console.log(`${email} ya es administrador. Sin cambios.`);
    } else if (existing) {
        const answer = await ask(`La cuenta ${email} ya existe con rol "${existing.role}". ¿Convertirla en administrador? (s/n) `);
        if (answer.trim().toLowerCase() !== 's') {
            console.log('Sin cambios.');
        } else {
            existing.role = 'admin';
            await existing.save();
            console.log(`Listo: ${email} ahora es administrador.`);
        }
    } else {
        const password = await ask('Contraseña (8+ caracteres, mayúscula, minúscula, número y @$!%*?&): ');
        const secretWord = await ask('Palabra secreta de recuperación: ');

        const parsed = registerSchema.safeParse({
            email,
            password,
            secretWord,
            realName: values.nombre,
            lastName: values.apellido,
            phoneNumber: values.telefono,
        });
        if (!parsed.success) {
            console.error('Datos no válidos:\n- ' + parsed.error.issues.map((issue) => issue.message).join('\n- '));
            process.exitCode = 1;
        } else {
            const data = parsed.data;
            await User.create({
                email: data.email,
                realName: data.realName,
                lastName: data.lastName,
                phoneNumber: data.phoneNumber,
                password: await bcrypt.hash(data.password, 12),
                secretWord: await bcrypt.hash(data.secretWord.trim().toLowerCase(), 12),
                role: 'admin',
                isVerified: true,
            });
            console.log(`Administrador creado: ${email}`);
        }
    }
} finally {
    rl.close();
    await mongoose.disconnect();
    process.exit();
}
