// El primer administrador solo se puede crear con este script: si se rompe, nadie entra al panel.

import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';
import { cleanup, testEmail, PASSWORD } from './helpers.js';
import { connectDB } from '../src/db/connection.js';

const crear = (email, password) =>
    new Promise((resolver) => {
        const argumentos = ['scripts/crear-admin.js', '--email', email, '--nombre', 'Ana', '--apellido', 'Ruiz', '--telefono', '5512345678'];
        const proceso = spawn(process.execPath, argumentos, { env: process.env });
        let salida = '';
        for (const canal of [proceso.stdout, proceso.stderr]) canal.on('data', (d) => (salida += d));
        proceso.on('close', (codigo) => resolver({ codigo, salida }));
        proceso.stdin.end(`${password}\n`);
    });

const buscar = async (email) => {
    await connectDB();
    return mongoose.connection.db.collection('users').findOne({ email });
};

after(async () => {
    await cleanup();
    await mongoose.disconnect();
});

describe('npm run crear-admin', () => {
    it('crea la cuenta con rol de administrador y la contraseña cifrada', async () => {
        const email = testEmail('admin');
        const { codigo, salida } = await crear(email, PASSWORD);
        assert.equal(codigo, 0, salida);
        const user = await buscar(email);
        assert.equal(user.role, 'admin');
        assert.match(user.password, /^\$2/);
    });

    it('rechaza una contraseña débil', async () => {
        const email = testEmail('admin');
        const { codigo } = await crear(email, '12345678');
        assert.notEqual(codigo, 0);
        assert.equal(await buscar(email), null);
    });
});
