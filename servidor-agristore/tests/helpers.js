// Utilidades compartidas por las pruebas: servidor en puerto aleatorio, peticiones y datos temporales.
// Todos los datos de prueba usan el dominio @agristore.test y el prefijo TEST- para poder limpiarlos.

import http from 'node:http';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { connectDB } from '../src/db/connection.js';

export const PASSWORD = 'Prueba@2026';

export const startServer = async () => {
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const base = `http://127.0.0.1:${server.address().port}/api`;

    // `token` es la cabecera Cookie con la sesión que devuelve login() (access y refresh)
    const request = async (method, path, { body, token, headers } = {}) => {
        const res = await fetch(base + path, {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Cookie: token } : {}),
                ...headers,
            },
            body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
        });
        return { status: res.status, headers: res.headers, body: await res.json().catch(() => null) };
    };

    const stop = async () => {
        await new Promise((resolve) => server.close(resolve));
    };

    return { request, stop };
};

// Cada archivo de pruebas corre en su propio proceso y en paralelo: los datos llevan una marca
// de ejecución para que la limpieza de un archivo no borre los datos de otro.
export const RUN = Math.random().toString(36).slice(2, 8);

const uid = () => `${Date.now()}${Math.random().toString(16).slice(2, 6)}`;

export const testEmail = (name) => `${name}.${RUN}.${uid()}@agristore.test`;

export const testMac = () => `TEST-${RUN}-${uid()}`;

export const testName = (name) => `TEST-${RUN}-${name}`;

// Crea un usuario directamente en la base (para administradores, que no se registran por API)
export const createUserInDb = async ({ role = 'cliente', email = testEmail(role) } = {}) => {
    await connectDB();
    const { insertedId } = await mongoose.connection.db.collection('users').insertOne({
        realName: 'Prueba',
        lastName: 'Automatizada',
        email,
        phoneNumber: '5500000000',
        password: await bcrypt.hash(PASSWORD, 10),
        secretWord: await bcrypt.hash('palabra secreta', 10),
        role,
        isVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
    });
    return { id: insertedId.toString(), email };
};

// Convierte las Set-Cookie de una respuesta en una cabecera Cookie ("access=…; refresh=…")
export const cookiesDe = (headers) =>
    headers
        .getSetCookie()
        .map((c) => c.split(';')[0])
        .filter((c) => !c.endsWith('='))
        .join('; ');

export const login = async (request, email, password = PASSWORD) => {
    const { status, headers } = await request('POST', '/login', { body: { email, password } });
    return status === 200 ? cookiesDe(headers) : undefined;
};

export const cleanup = async () => {
    await connectDB();
    const db = mongoose.connection.db;
    const users = { email: new RegExp(`\\.${RUN}\\..*@agristore\\.test$`) };
    const ids = (await db.collection('users').find(users).project({ _id: 1 }).toArray()).map((u) => u._id);
    await db.collection('passwordresets').deleteMany({ user: { $in: ids } });
    await db.collection('sesiones').deleteMany({ user: { $in: ids } });
    await db.collection('users').deleteMany(users);
    const macs = new RegExp(`^TEST-${RUN}-`);
    await db.collection('dispositivos').deleteMany({ macAddress: macs });
    await db.collection('estadodispositivos').deleteMany({ macAddress: macs });
    await db.collection('historialacciones').deleteMany({ macAddress: macs });
    await db.collection('lecturas').deleteMany({ mac: macs });
    const nombres = new RegExp(`^TEST-${RUN}-`);
    await db.collection('pedidos').deleteMany({ user: { $in: ids } });
    await db.collection('mensajes').deleteMany({ email: users.email });
    await db.collection('products').deleteMany({ name: nombres });
    await db.collection('marcas').deleteMany({ name: nombres });
    await db.collection('categories').deleteMany({ name: nombres });
};
