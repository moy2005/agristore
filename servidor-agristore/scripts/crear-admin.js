// Crea el primer administrador (o convierte en administrador una cuenta existente).
// El API nunca crea administradores desde el registro público; este script es la única vía inicial.
//
//   npm run crear-admin -- --email admin@empresa.com --nombre Ana --apellido Pérez --telefono 5512345678
//
// La contraseña se pide por consola para que no quede en el historial, y al escribirla solo se ven puntos.

import { parseArgs } from 'node:util';
import readline from 'node:readline';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MONGODB_URI } from '../src/config/env.js';
import User from '../src/modules/auth/user.model.js';
import { adminCreateUserSchema } from '../src/modules/auth/auth.schema.js';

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

const REGLAS = '8 o más caracteres, con mayúscula, minúscula, número y uno de estos: @$!%*?&';

// Sin terminal (por ejemplo, la entrada llega de otro programa) se lee renglón por renglón.
// El iterador se crea al inicio para no perder los que lleguen antes de preguntar.
const interfaz = input.isTTY ? null : readline.createInterface({ input, terminal: false });
const renglones = interfaz?.[Symbol.asyncIterator]();

// En la terminal se lee tecla por tecla: así se puede ocultar lo que se escribe
const leerTeclas = (oculta) =>
    new Promise((resolver, rechazar) => {
        let texto = '';
        const terminar = (fin) => {
            input.off('data', alTeclear);
            input.setRawMode(false);
            input.pause();
            output.write('\n');
            fin();
        };
        const alTeclear = (datos) => {
            // Las teclas especiales, como las flechas, llegan con un código que empieza en ESC
            if (datos.startsWith('\u001b')) return;
            for (const letra of datos) {
                if (letra === '\r' || letra === '\n') return terminar(() => resolver(texto));
                if (letra === '\u0003') return terminar(() => rechazar(new Error('Cancelado')));
                if (letra === '\u007f' || letra === '\b') {
                    if (texto) output.write('\b \b');
                    texto = texto.slice(0, -1);
                } else if (letra >= ' ') {
                    texto += letra;
                    output.write(oculta ? '•' : letra);
                }
            }
        };
        input.setEncoding('utf8');
        input.setRawMode(true);
        input.on('data', alTeclear);
        input.resume();
    });

const preguntar = async (pregunta, { oculta = false } = {}) => {
    output.write(pregunta);
    if (!interfaz) return (await leerTeclas(oculta)).trim();
    const { value } = await renglones.next();
    return (value ?? '').trim();
};

// Pide la contraseña hasta que cumpla las reglas y coincida; sin terminal, una sola vez
async function pedirContrasena() {
    console.log(`Contraseña: ${REGLAS}.`);
    for (;;) {
        const password = await preguntar('Escríbela y presiona Enter: ', { oculta: true });
        const revision = adminCreateUserSchema.shape.password.safeParse(password);
        if (interfaz) return password;
        if (!revision.success) console.log(`No sirve: ${revision.error.issues[0].message}. Inténtalo otra vez.`);
        else if ((await preguntar('Repítela: ', { oculta: true })) !== password) console.log('No coinciden. Inténtalo otra vez.');
        else return password;
    }
}

try {
    // Sin el registro del servidor, que escribe a destiempo sobre las preguntas
    console.log('Conectando con la base de datos...');
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 40_000 });
    const email = values.email.trim().toLowerCase();
    const existing = await User.findOne({ email });

    if (existing?.role === 'admin') {
        console.log(`${email} ya es administrador. Sin cambios.`);
    } else if (existing) {
        const answer = await preguntar(`La cuenta ${email} ya existe con rol "${existing.role}". ¿Convertirla en administrador? (s/n) `);
        if (answer.toLowerCase() !== 's') {
            console.log('Sin cambios.');
        } else {
            existing.role = 'admin';
            await existing.save();
            console.log(`Listo: ${email} ahora es administrador.`);
        }
    } else {
        // Los datos se revisan antes de pedir la contraseña, para no escribirla en vano
        const datos = { email, realName: values.nombre, lastName: values.apellido, phoneNumber: values.telefono };
        const previa = adminCreateUserSchema.safeParse({ ...datos, password: 'Provisional1!' });
        const parsed = previa.success ? adminCreateUserSchema.safeParse({ ...datos, password: await pedirContrasena() }) : previa;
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
                role: 'admin',
                isVerified: true,
            });
            console.log(`Administrador creado: ${email}`);
        }
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    interfaz?.close();
    await mongoose.disconnect();
    process.exit();
}
